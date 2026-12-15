-- HABLO teacher dashboard: teachers, the learner list, speaking recordings and teacher checks.
-- Safe to run more than once (Supabase > SQL Editor, or the setup script).
-- No learner data lives in this file: it only creates empty tables and the rules that protect them.

-- ---------- Teachers ----------
create table if not exists public.teachers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.teachers enable row level security;
-- No policies: nobody can read or change this table from the app. Add teachers in the SQL Editor:
--   insert into public.teachers (user_id) select id from auth.users where lower(email) = lower('teacher@example.com') on conflict do nothing;

create or replace function public.is_teacher()
returns boolean
language sql stable security definer
set search_path = public
as $$ select exists (select 1 from public.teachers where user_id = auth.uid()) $$;
revoke execute on function public.is_teacher() from public, anon;
grant execute on function public.is_teacher() to authenticated;

-- ---------- Learner list (name + email, so teachers know who is who) ----------
create table if not exists public.students (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text,
  email text,
  updated_at timestamptz not null default now()
);
alter table public.students enable row level security;
drop policy if exists "Learners and teachers read learners" on public.students;
drop policy if exists "Learners add themselves" on public.students;
drop policy if exists "Learners update themselves" on public.students;
create policy "Learners and teachers read learners" on public.students for select to authenticated using (user_id = auth.uid() or public.is_teacher());
create policy "Learners add themselves" on public.students for insert to authenticated with check (user_id = auth.uid());
create policy "Learners update themselves" on public.students for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- Speaking test recordings ----------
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
alter table public.speaking_submissions enable row level security;
drop policy if exists "Learners and teachers read recordings" on public.speaking_submissions;
drop policy if exists "Learners send their own recordings" on public.speaking_submissions;
create policy "Learners and teachers read recordings" on public.speaking_submissions for select to authenticated using (user_id = auth.uid() or public.is_teacher());
create policy "Learners send their own recordings" on public.speaking_submissions for insert to authenticated
  with check (user_id = auth.uid() and audio_path like auth.uid()::text || '/%');

-- ---------- Teacher check: speaking level + 5-minute interview, then the next course opens ----------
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
  -- The next course only opens after the interview.
  constraint approved_needs_interview check (decision <> 'approved' or interview_done)
);
alter table public.course_reviews enable row level security;
drop policy if exists "Learners and teachers read checks" on public.course_reviews;
drop policy if exists "Teachers add checks" on public.course_reviews;
drop policy if exists "Teachers change checks" on public.course_reviews;
create policy "Learners and teachers read checks" on public.course_reviews for select to authenticated using (student_id = auth.uid() or public.is_teacher());
create policy "Teachers add checks" on public.course_reviews for insert to authenticated with check (public.is_teacher());
create policy "Teachers change checks" on public.course_reviews for update to authenticated using (public.is_teacher()) with check (public.is_teacher());

-- ---------- Teachers can read learners' progress (lessons, quiz scores) ----------
drop policy if exists "Teachers read progress" on public.progress;
create policy "Teachers read progress" on public.progress for select to authenticated using (public.is_teacher());

-- ---------- Audio files: private bucket, one folder per learner ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('speaking', 'speaking', false, 5242880)
on conflict (id) do update set public = false, file_size_limit = 5242880;
drop policy if exists "Learners upload their own recordings" on storage.objects;
drop policy if exists "Learners and teachers listen to recordings" on storage.objects;
create policy "Learners upload their own recordings" on storage.objects for insert to authenticated
  with check (bucket_id = 'speaking' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Learners and teachers listen to recordings" on storage.objects for select to authenticated
  using (bucket_id = 'speaking' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_teacher()));
