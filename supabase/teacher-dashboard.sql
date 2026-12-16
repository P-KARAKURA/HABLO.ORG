-- HABLO teacher dashboard: teachers and volunteers, class groups of 25 with join codes,
-- attendance, roll numbers, speaking recordings, teacher ratings and teacher checks.
-- Safe to run more than once (Supabase > SQL Editor, or the setup script).
-- No learner data lives in this file: it only creates empty tables and the rules that protect them.

-- =====================================================================
-- Tables
-- =====================================================================

-- Teachers: full access. Added only here in SQL (never from the app):
--   insert into public.teachers (user_id) select id from auth.users where lower(email) = lower('teacher@example.com') on conflict do nothing;
create table if not exists public.teachers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

-- Learner list (name + email, so teachers know who is who).
create table if not exists public.students (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text,
  email text,
  updated_at timestamptz not null default now()
);
-- Phone number, asked at sign-up (or on the first screen for Google accounts).
alter table public.students add column if not exists phone text check (char_length(phone) <= 30);

-- Class groups of 25. Learners join with the group's code.
create table if not exists public.class_groups (
  id uuid primary key default gen_random_uuid(),
  number serial unique,
  name text not null,
  join_code text not null unique,
  capacity integer not null default 25 check (capacity between 1 and 500),
  created_at timestamptz not null default now()
);

-- One group per learner. The roll number comes at formal registration (after 3 classes).
create table if not exists public.group_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  group_id uuid not null references public.class_groups (id) on delete cascade,
  joined_at timestamptz not null default now(),
  roll_number text unique,
  registered_at timestamptz
);
create index if not exists group_members_group_idx on public.group_members (group_id);

-- Volunteers follow up the groups they are given (teachers give them from the dashboard).
create table if not exists public.volunteer_groups (
  user_id uuid not null references auth.users (id) on delete cascade,
  group_id uuid not null references public.class_groups (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (user_id, group_id)
);

-- Attendance: one row per learner per day (Kigali time), with minutes spent learning.
create table if not exists public.activity (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  minutes integer not null default 0,
  primary key (user_id, day)
);

-- Speaking test recordings (audio in the private Storage bucket "speaking").
create table if not exists public.speaking_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  course_id text not null,
  unit_id text not null,
  audio_path text not null,
  seconds integer,
  self_score integer,
  created_at timestamptz not null default now()
);
create index if not exists speaking_submissions_user_idx on public.speaking_submissions (user_id, created_at desc);

-- Teacher ratings for writing and speaking (out of 20). The best-performer board uses them.
create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('writing', 'speaking')),
  score integer not null check (score between 0 and 20),
  unit_id text,
  note text,
  teacher_id uuid default auth.uid() references auth.users (id) on delete set null,
  teacher_name text,
  created_at timestamptz not null default now()
);
create index if not exists ratings_student_idx on public.ratings (student_id);

-- Direct sessions (for jobs, without the course): the learner asks the owner for a live
-- interview practice or the exam interview, by phone call.
create table if not exists public.session_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('interview', 'exam')),
  phone text check (char_length(phone) <= 30),
  written_correct integer,
  written_total integer,
  created_at timestamptz not null default now()
);
create index if not exists session_requests_user_idx on public.session_requests (user_id, created_at desc);

-- Teacher check after each course: speaking level + 5-minute interview (live call), then the next course opens.
create table if not exists public.course_reviews (
  student_id uuid not null references auth.users (id) on delete cascade,
  course_id text not null,
  speaking_score integer check (speaking_score between 0 and 20),
  interview_done boolean not null default false,
  interview_score integer check (interview_score between 0 and 20),
  level text check (level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  decision text not null check (decision in ('approved', 'practice')),
  feedback text,
  teacher_id uuid default auth.uid() references auth.users (id) on delete set null,
  teacher_name text,
  reviewed_at timestamptz not null default now(),
  primary key (student_id, course_id),
  constraint approved_needs_interview check (decision <> 'approved' or interview_done)
);

-- =====================================================================
-- Who may see what
-- =====================================================================

create or replace function public.is_teacher()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.teachers where user_id = auth.uid()) $$;

-- 'teacher', 'volunteer' or null: which dashboard this account gets.
create or replace function public.staff_role()
returns text language sql stable security definer set search_path = public
as $$
  select case
    when exists (select 1 from public.teachers where user_id = auth.uid()) then 'teacher'
    when exists (select 1 from public.volunteer_groups where user_id = auth.uid()) then 'volunteer'
  end
$$;

-- Teachers follow every learner; a volunteer follows the learners in their groups.
create or replace function public.can_follow(student uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.teachers where user_id = auth.uid())
      or exists (
        select 1 from public.volunteer_groups v join public.group_members m on m.group_id = v.group_id
        where v.user_id = auth.uid() and m.user_id = student
      )
$$;

create or replace function public.can_see_group(g uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.teachers where user_id = auth.uid())
      or exists (select 1 from public.volunteer_groups where user_id = auth.uid() and group_id = g)
      or exists (select 1 from public.group_members where user_id = auth.uid() and group_id = g)
$$;

-- Same, for a Storage folder name (the learner's id).
create or replace function public.can_follow_folder(folder text)
returns boolean language plpgsql stable security definer set search_path = public
as $$
begin
  if folder is null or folder !~ '^[0-9a-fA-F-]{36}$' then return false; end if;
  return public.can_follow(folder::uuid);
end $$;

alter table public.teachers enable row level security;
alter table public.students enable row level security;
alter table public.class_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.volunteer_groups enable row level security;
alter table public.activity enable row level security;
alter table public.speaking_submissions enable row level security;
alter table public.ratings enable row level security;
alter table public.course_reviews enable row level security;
alter table public.session_requests enable row level security;

drop policy if exists "Learners and teachers read learners" on public.students;
drop policy if exists "Learners add themselves" on public.students;
drop policy if exists "Learners update themselves" on public.students;
create policy "Learners and teachers read learners" on public.students for select to authenticated using (user_id = auth.uid() or public.can_follow(user_id));
create policy "Learners add themselves" on public.students for insert to authenticated with check (user_id = auth.uid());
create policy "Learners update themselves" on public.students for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "See own groups" on public.class_groups;
drop policy if exists "Teachers change groups" on public.class_groups;
create policy "See own groups" on public.class_groups for select to authenticated using (public.can_see_group(id));
create policy "Teachers change groups" on public.class_groups for update to authenticated using (public.is_teacher()) with check (public.is_teacher());

drop policy if exists "See group members" on public.group_members;
drop policy if exists "Teachers remove group members" on public.group_members;
create policy "See group members" on public.group_members for select to authenticated using (user_id = auth.uid() or public.can_follow(user_id));
create policy "Teachers remove group members" on public.group_members for delete to authenticated using (public.is_teacher());

drop policy if exists "See volunteer groups" on public.volunteer_groups;
create policy "See volunteer groups" on public.volunteer_groups for select to authenticated using (user_id = auth.uid() or public.is_teacher());

drop policy if exists "See attendance" on public.activity;
create policy "See attendance" on public.activity for select to authenticated using (user_id = auth.uid() or public.can_follow(user_id));

drop policy if exists "Learners and teachers read recordings" on public.speaking_submissions;
drop policy if exists "Learners send their own recordings" on public.speaking_submissions;
create policy "Learners and teachers read recordings" on public.speaking_submissions for select to authenticated using (user_id = auth.uid() or public.can_follow(user_id));
create policy "Learners send their own recordings" on public.speaking_submissions for insert to authenticated
  with check (user_id = auth.uid() and audio_path like auth.uid()::text || '/%');

-- Teachers rate anyone; facilitators (volunteers) rate the learners of their classes.
drop policy if exists "See ratings" on public.ratings;
drop policy if exists "Teachers rate" on public.ratings;
drop policy if exists "Teachers delete ratings" on public.ratings;
create policy "See ratings" on public.ratings for select to authenticated using (student_id = auth.uid() or public.can_follow(student_id));
create policy "Teachers rate" on public.ratings for insert to authenticated with check (public.can_follow(student_id) and teacher_id = auth.uid());
create policy "Teachers delete ratings" on public.ratings for delete to authenticated using (public.is_teacher() or teacher_id = auth.uid());

drop policy if exists "See direct session requests" on public.session_requests;
drop policy if exists "Learners ask for a direct session" on public.session_requests;
create policy "See direct session requests" on public.session_requests for select to authenticated using (user_id = auth.uid() or public.can_follow(user_id));
create policy "Learners ask for a direct session" on public.session_requests for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "Learners and teachers read checks" on public.course_reviews;
drop policy if exists "Teachers add checks" on public.course_reviews;
drop policy if exists "Teachers change checks" on public.course_reviews;
create policy "Learners and teachers read checks" on public.course_reviews for select to authenticated using (student_id = auth.uid() or public.can_follow(student_id));
create policy "Teachers add checks" on public.course_reviews for insert to authenticated with check (public.is_teacher());
create policy "Teachers change checks" on public.course_reviews for update to authenticated using (public.is_teacher()) with check (public.is_teacher());

drop policy if exists "Teachers read progress" on public.progress;
create policy "Teachers read progress" on public.progress for select to authenticated using (public.can_follow(user_id));

-- Newer Supabase projects do not give the app's signed-in role access to new tables automatically
-- ("permission denied for table ..."). Give exactly what the app needs; row-level security above
-- still decides which rows each person sees.
grant select, insert, update on public.students to authenticated;
grant select on public.class_groups to authenticated;
grant update (name, capacity) on public.class_groups to authenticated;
grant select, delete on public.group_members to authenticated;
grant select on public.volunteer_groups to authenticated;
grant select on public.activity to authenticated;
grant select, insert on public.speaking_submissions to authenticated;
grant select, insert, delete on public.ratings to authenticated;
grant select, insert, update on public.course_reviews to authenticated;
grant select, insert on public.session_requests to authenticated;
grant select, insert, update on public.progress to authenticated;
revoke all on public.teachers from anon, authenticated;

-- =====================================================================
-- Actions (run on the server so the rules cannot be skipped)
-- =====================================================================

-- A learner joins a group with its code. Full groups (25) refuse; registered learners cannot move.
create or replace function public.join_group(code text)
returns json language plpgsql security definer set search_path = public
as $$
declare
  g public.class_groups;
  current_member public.group_members;
  taken integer;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into g from public.class_groups where join_code = upper(regexp_replace(coalesce(code, ''), '\s', '', 'g'));
  if not found then raise exception 'code_not_found'; end if;
  select * into current_member from public.group_members where user_id = auth.uid();
  if found and current_member.group_id = g.id then return json_build_object('id', g.id, 'name', g.name); end if;
  if found and current_member.roll_number is not null then raise exception 'already_registered'; end if;
  perform 1 from public.class_groups where id = g.id for update;
  select count(*) into taken from public.group_members where group_id = g.id;
  if taken >= g.capacity then raise exception 'group_full'; end if;
  insert into public.group_members (user_id, group_id) values (auth.uid(), g.id)
    on conflict (user_id) do update set group_id = excluded.group_id, joined_at = now();
  perform public.claim_roll_number();
  return json_build_object('id', g.id, 'name', g.name);
end $$;

-- The app calls this about once a minute while a learner is using it.
create or replace function public.log_activity()
returns void language plpgsql security definer set search_path = public
as $$
declare today date := (now() at time zone 'Africa/Kigali')::date;
begin
  if auth.uid() is null then return; end if;
  insert into public.activity (user_id, day) values (auth.uid(), today)
  on conflict (user_id, day) do update set
    minutes = public.activity.minutes + case when now() - public.activity.last_seen between interval '50 seconds' and interval '5 minutes' then 1 else 0 end,
    last_seen = case when now() - public.activity.last_seen >= interval '50 seconds' then now() else public.activity.last_seen end;
end $$;

-- A new, unused 6-letter class code.
create or replace function public.new_join_code()
returns text language plpgsql volatile security definer set search_path = public
as $$
declare
  new_code text;
  letters constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  loop
    new_code := '';
    for i in 1..6 loop new_code := new_code || substr(letters, 1 + floor(random() * length(letters))::int, 1); end loop;
    exit when not exists (select 1 from public.class_groups where join_code = new_code);
  end loop;
  return new_code;
end $$;

-- Teachers open a new group: "Group N" with a 6-letter code.
create or replace function public.create_group(group_name text default null, group_capacity integer default 25)
returns public.class_groups language plpgsql security definer set search_path = public
as $$
declare
  g public.class_groups;
begin
  if not public.is_teacher() then raise exception 'teachers_only'; end if;
  insert into public.class_groups (name, join_code, capacity) values (coalesce(nullif(trim(group_name), ''), 'New group'), public.new_join_code(), group_capacity) returning * into g;
  if nullif(trim(group_name), '') is null then
    update public.class_groups set name = 'Group ' || g.number where id = g.id returning * into g;
  end if;
  return g;
end $$;

-- Formal registration: the next roll number in the learner's group, like HC-03-07.
-- Internal: called by claim_roll_number (automatic, after 3 lessons) and register_student (teacher).
create or replace function public.assign_roll_number(student uuid)
returns text language plpgsql security definer set search_path = public
as $$
declare
  m public.group_members;
  g public.class_groups;
  n integer;
  roll text;
begin
  select * into m from public.group_members where user_id = student for update;
  if not found then return null; end if;
  if m.roll_number is not null then return m.roll_number; end if;
  select * into g from public.class_groups where id = m.group_id for update;
  select count(*) + 1 into n from public.group_members where group_id = g.id and roll_number is not null;
  loop
    roll := 'HC-' || lpad(g.number::text, 2, '0') || '-' || lpad(n::text, 2, '0');
    exit when not exists (select 1 from public.group_members where roll_number = roll);
    n := n + 1;
  end loop;
  update public.group_members set roll_number = roll, registered_at = now() where user_id = student;
  return roll;
end $$;

-- Lessons the learner has finished (the speaking test is the last step of every lesson and test).
create or replace function public.lessons_finished(student uuid)
returns integer language sql stable security definer set search_path = public
as $$
  select count(*)::int from public.progress p, jsonb_each(coalesce(p.data -> 'units', '{}'::jsonb)) u
  where p.user_id = student and coalesce(u.value -> 'done', '[]'::jsonb) ? 'speaking'
$$;

-- Automatic registration (Patrick, Dec 16): every new learner account is placed in the first class
-- with a free seat (a new class of 25 opens by itself when all are full) and gets a roll number
-- straight away, like HC-03-07. Teachers and facilitators are not placed.
create or replace function public.place_in_class(student uuid)
returns text language plpgsql security definer set search_path = public
as $$
declare
  g public.class_groups;
begin
  if student is null then return null; end if;
  if exists (select 1 from public.teachers where user_id = student)
     or exists (select 1 from public.volunteer_groups where user_id = student) then
    return null;
  end if;
  perform pg_advisory_xact_lock(4242001);  -- one placement at a time, so classes never pass 25
  if not exists (select 1 from public.group_members where user_id = student) then
    select c.* into g from public.class_groups c
    where (select count(*) from public.group_members m where m.group_id = c.id) < c.capacity
    order by c.number limit 1;
    if not found then
      insert into public.class_groups (name, join_code) values ('New group', public.new_join_code()) returning * into g;
      update public.class_groups set name = 'Group ' || g.number where id = g.id returning * into g;
    end if;
    insert into public.group_members (user_id, group_id) values (student, g.id);
  end if;
  return public.assign_roll_number(student);
end $$;

-- The app asks once after sign-in, in case the account was made before this was set up.
create or replace function public.claim_roll_number()
returns text language plpgsql security definer set search_path = public
as $$
begin
  return public.place_in_class(auth.uid());
end $$;

-- Runs for every new account. Never blocks a sign-up: on a problem the app places the learner later.
create or replace function public.on_new_account()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  begin
    perform public.place_in_class(new.id);
  exception when others then
    raise warning 'HABLO: could not place new account %: %', new.id, sqlerrm;
  end;
  return new;
end $$;
drop trigger if exists hablo_new_account on auth.users;
create trigger hablo_new_account after insert on auth.users for each row execute function public.on_new_account();

-- Teachers and facilitators do not take a learner's seat.
create or replace function public.free_staff_seat()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  delete from public.group_members where user_id = new.user_id;
  return new;
end $$;
drop trigger if exists hablo_teacher_seat on public.teachers;
create trigger hablo_teacher_seat after insert on public.teachers for each row execute function public.free_staff_seat();
drop trigger if exists hablo_volunteer_seat on public.volunteer_groups;
create trigger hablo_volunteer_seat after insert on public.volunteer_groups for each row execute function public.free_staff_seat();

-- Teachers can also register a learner by hand.
create or replace function public.register_student(student uuid)
returns text language plpgsql security definer set search_path = public
as $$
declare roll text;
begin
  if not public.is_teacher() then raise exception 'teachers_only'; end if;
  roll := public.assign_roll_number(student);
  if roll is null then raise exception 'not_in_a_group'; end if;
  return roll;
end $$;

-- Teachers give a volunteer a group by email (the volunteer must have signed up first).
create or replace function public.add_volunteer(volunteer_email text, g uuid)
returns boolean language plpgsql security definer set search_path = public
as $$
declare v uuid;
begin
  if not public.is_teacher() then raise exception 'teachers_only'; end if;
  select id into v from auth.users where lower(email) = lower(trim(volunteer_email));
  if v is null then return false; end if;
  insert into public.volunteer_groups (user_id, group_id) values (v, g) on conflict do nothing;
  return true;
end $$;

create or replace function public.remove_volunteer(v uuid, g uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_teacher() then raise exception 'teachers_only'; end if;
  delete from public.volunteer_groups where user_id = v and group_id = g;
end $$;

-- Volunteers and their groups, with emails (teachers only).
create or replace function public.list_volunteers()
returns table (user_id uuid, email text, group_id uuid) language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_teacher() then raise exception 'teachers_only'; end if;
  return query select v.user_id, u.email::text, v.group_id from public.volunteer_groups v join auth.users u on u.id = v.user_id;
end $$;

revoke execute on function public.is_teacher(), public.staff_role(), public.can_follow(uuid), public.can_follow_folder(text), public.can_see_group(uuid),
  public.join_group(text), public.log_activity(), public.create_group(text, integer), public.register_student(uuid), public.claim_roll_number(), public.lessons_finished(uuid),
  public.add_volunteer(text, uuid), public.remove_volunteer(uuid, uuid), public.list_volunteers() from public, anon;
grant execute on function public.is_teacher(), public.staff_role(), public.can_follow(uuid), public.can_follow_folder(text), public.can_see_group(uuid),
  public.join_group(text), public.log_activity(), public.create_group(text, integer), public.register_student(uuid), public.claim_roll_number(), public.lessons_finished(uuid),
  public.add_volunteer(text, uuid), public.remove_volunteer(uuid, uuid), public.list_volunteers() to authenticated;
-- Internal only (no direct calls from the app).
revoke execute on function public.assign_roll_number(uuid), public.place_in_class(uuid), public.new_join_code(),
  public.on_new_account(), public.free_staff_seat() from public, anon, authenticated;

-- Learners who signed up before this: a class and a roll number each, oldest account first.
select public.place_in_class(u.id) from auth.users u
where not exists (select 1 from public.group_members m where m.user_id = u.id)
order by u.created_at;

-- =====================================================================
-- Audio files: private bucket, one folder per learner
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit)
values ('speaking', 'speaking', false, 5242880)
on conflict (id) do update set public = false, file_size_limit = 5242880;
drop policy if exists "Learners upload their own recordings" on storage.objects;
drop policy if exists "Learners and teachers listen to recordings" on storage.objects;
create policy "Learners upload their own recordings" on storage.objects for insert to authenticated
  with check (bucket_id = 'speaking' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Learners and teachers listen to recordings" on storage.objects for select to authenticated
  using (bucket_id = 'speaking' and ((storage.foldername(name))[1] = auth.uid()::text or public.can_follow_folder((storage.foldername(name))[1])));

-- =====================================================================
-- Timed tests: the time limit of each test (the teacher can change it)
-- =====================================================================
create table if not exists public.test_settings (
  test_id text primary key,
  minutes integer not null check (minutes between 1 and 240),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
alter table public.test_settings enable row level security;
drop policy if exists "Everyone signed in reads test times" on public.test_settings;
drop policy if exists "Teachers add test times" on public.test_settings;
drop policy if exists "Teachers change test times" on public.test_settings;
create policy "Everyone signed in reads test times" on public.test_settings for select to authenticated using (true);
create policy "Teachers add test times" on public.test_settings for insert to authenticated with check (public.is_teacher());
create policy "Teachers change test times" on public.test_settings for update to authenticated using (public.is_teacher()) with check (public.is_teacher());
grant select, insert, update on public.test_settings to authenticated;
