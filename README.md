# HABLO

**Learn. Progress. Succeed.** HABLO teaches English through authentic Aesop fables (public-domain Joseph Jacobs translation, 1894), with a 45-second speaking test and progress tracking. It is built to work well on low-cost Android phones.

## What is in the app

- **Opening screen** and **welcome** page
- **Sign in with Google**, **create an account** (name, email, password), **log in**, **forgot password**
- **First-time setup**: the learner picks a goal
- **Home**: "continue where you stopped", lessons done, quiz average, speaking tests
- **Courses**:
  - **Starter: Foundations** (INT-01): Lesson 1 *The Lion, the Fox, and the Beasts*, Lesson 2 *The Ant and the Grasshopper*, then the course review and final test
  - **HABLO Academy**: the 16 modules and 45 lessons of the grammar map, shown as "coming soon"
- **Lessons** in 7 steps: warm-up, story, words, practice, grammar, quiz, 45-second speaking test. Practice comes before the grammar notes (learners are intermediate: they try first, with the notes one tap away). A step opens when the one before is done. Practice and quiz need 75%. Speaking passes at 12 out of 20.
- **Final test**: review paragraph, 20-question written test (75%), 45-second speaking task
- **Certificate** when the course is finished (print or save as PDF)
- **My progress**: scores for every lesson
- **Profile**: name, goal, start again, log out

## Run it in VS Code

You need Node.js 20 or newer.

```bash
npm install
npm run dev      # open the link it prints; use the browser's phone view (F12, then the phone icon)
npm run build    # production build in dist/
npm run lint
```

## The desktop app (Ubuntu, Windows, Mac)

The same app runs as a desktop program with [Electron](https://www.electronjs.org) (`electron/main.cjs`).

```bash
npm run desktop          # open HABLO in its own window (for testing)
npm run desktop:dir      # build the app folder release/linux-unpacked (no installing needed)
npm run desktop:linux    # build release/hablo_<version>_amd64.deb and an AppImage
sudo apt install ./release/hablo_0.1.0_amd64.deb   # install on Ubuntu; HABLO appears in the app menu
```

For Windows, run `npx electron-builder --win` on a Windows computer.

## The Android app

HABLO is also an Android app, made from this same code with [Capacitor](https://capacitorjs.com). The `android/` folder is the Android project. Microphone permission for the speaking test is already in it.

### Get the APK without installing anything (recommended)

Every push to GitHub builds the APK automatically (`.github/workflows/android-apk.yml`).

1. Push your code to GitHub.
2. On GitHub, open the repository, then **Actions** > **Android APK** > the latest run (green tick).
3. Under **Artifacts**, download **hablo-android-apk**. Unzip it to get `app-debug.apk`.
4. Send `app-debug.apk` to an Android phone (USB cable, Google Drive or WhatsApp) and open it. Allow "install unknown apps" when the phone asks.

This is a test build. For the Play Store the team will later make a signed release build (`./gradlew bundleRelease` with a signing key).

### Build the APK on your own computer (optional)

Needs Android Studio (it brings the Android SDK) and Java 21. Then:

```bash
npm run android:apk
# the APK is at android/app/build/outputs/apk/debug/app-debug.apk
```

After changing the web code, run `npm run android:sync` to copy it into the Android project, or open it in Android Studio with `npx cap open android`.

### Install from the website (PWA)

Once the web app is online (for example on Cloudflare Pages), learners can open it in Chrome and tap **Install app** or **Add to Home screen**. It then opens like an app and keeps working with weak internet.

## Two modes: device mode and server mode

**Device mode (default).** With no server keys, everything works on one device: accounts and progress are saved in the browser. Good for building and testing. Google sign-in shows a message that it needs the server.

**Server mode (Supabase).** Turns on Google sign-in, real email accounts, password reset emails, and progress saved online so a learner can change phones. The free Supabase plan is enough to start.

### Turning on server mode

Full step-by-step guide: see the "Connect Supabase" message in the HABLO project. In short:

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run this once to create the progress table:

   ```sql
   create table public.progress (
     user_id uuid primary key references auth.users (id) on delete cascade,
     data jsonb not null,
     updated_at timestamptz not null default now()
   );
   alter table public.progress enable row level security;
   create policy "Learners read their own progress" on public.progress
     for select using (auth.uid() = user_id);
   create policy "Learners save their own progress" on public.progress
     for insert with check (auth.uid() = user_id);
   create policy "Learners update their own progress" on public.progress
     for update using (auth.uid() = user_id);
   ```

3. **Authentication > Sign In / Providers > Email**: turn off "Confirm email" (the apps cannot open confirmation links yet).
4. **Authentication > URL Configuration**: Site URL `http://localhost:5173`. Redirect URLs, one per line:
   - `http://localhost:5173/**` (website while developing; add the real website address later)
   - `http://127.0.0.1:47321/**` (desktop app)
   - `org.hablo.app://auth-callback` (Android app)
5. **Google**: in Google Cloud Console make an OAuth client (Web application) whose redirect URI is the Callback URL shown on Supabase's Google provider page. Paste its Client ID and secret into **Authentication > Sign In / Providers > Google** and turn it on.
6. Copy the Project URL and the anon (publishable) key into `.env.local` (copy `.env.example`). Never commit `.env.local`.
7. For the Android APK built on GitHub, add the same two values as repository secrets named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Settings > Secrets and variables > Actions).

How Google sign-in works in each version:

- **Website**: the page goes to Google and comes back.
- **Desktop app**: the app serves itself at `http://127.0.0.1:47321`, opens Google in the computer's browser, and Google sends the browser back to `/auth/callback` on that address, which hands the code to the app.
- **Android app**: opens Google in the phone's browser; Google sends it back to `org.hablo.app://auth-callback`, which opens the app.

The Supabase library is only downloaded when the keys are set, so device mode stays small.

## Teacher dashboard (website only)

**Classes of 25 and roll numbers (automatic).** Every new learner account is placed in the first class with a free seat and gets a roll number straight away, like `HC-01-07` (class 01, seat 07). When all classes are full, "Group N+1" opens by itself. The learner sees the roll number right after creating the account, and on Home and Profile. Teachers can also open classes by hand; each class has a 6-letter code.

**Attendance.** While a learner has HABLOCLASS open, the app tells the server about once a minute. The dashboard shows days and minutes per learner (last 7 and 30 days) and the last visit.

**Ratings and best performers.** Teachers rate writing and speaking (out of 20). Each class page shows the top 3 in speaking, writing and overall, and a table of all learners by roll number.

**Facilitators (volunteers).** A facilitator signs up on the website like a learner. A teacher adds the facilitator's email to a class; the facilitator then sees that class only, follows up its learners by roll number, and rates their writing and speaking. The owner/teacher prepares the courses, gives the interviews and opens the next course.

**Direct sessions (for jobs).** Without taking a course, a learner can do **Job interview practice** (record answers to interview questions) or the **English level exam** (20 written + 2 speaking questions), then ask for a 5-minute phone call. Teachers see the requests under "Direct sessions", listen, call, and give a level. Questions are in `src/content/direct/direct.json` (first draft, to be checked by Patrick). They are on the opening screen and at the top of Home and Courses for everyone.

**Timed tests** (Tests tab): the Cognitive test (20 questions), the English test (26 questions), the English listening test (opens when its recording is added) and three Critical thinking tests (10 questions each). A countdown shows the time left at the top of the screen; when it reaches 0 the answers are sent automatically. The clock keeps running if the learner leaves or refreshes the page. After sending, the learner sees each right answer and why. Pass mark 75%. Questions are in `src/content/tests/*.json`. Teachers change each test's time limit and see every learner's latest result under **Tests** in the teacher dashboard (table `test_settings` in `supabase/teacher-dashboard.sql`). To add the listening recording: save it as `public/audio/listening-1.mp3` and set `"audio": "./audio/listening-1.mp3"` in `src/content/tests/english-listening.json` (the script to record is in the same file).

**No copy and paste** in the learner app's lessons and tests (copy, cut, paste, right-click and drag are blocked).

**Teacher check after each course.** After a course, a teacher checks each learner and records their level and score (no course is locked):

1. The learner passes the final 45-second speaking test. The recording is sent to the teacher (private Supabase Storage bucket `speaking`).
2. The teacher opens **<website>/#/teacher** in any browser (computer or phone), listens, and scores the speaking test with the course rubric.
3. The teacher has a **5-minute interview** with the learner, ticks it, gives an interview score and a speaking level (A1 to C2), and writes a short message.
4. **Passed: save the level**, or **Ask for more practice** (the learner records the speaking test again and resends it).

The dashboard is not in the Android or desktop apps. Without the server (device mode) there is no teacher check and finishing a course is enough.

Setup: run `supabase/teacher-dashboard.sql` once in Supabase's SQL Editor (safe to run again). Give an account teacher access (the person must have signed up first):

```sql
insert into public.teachers (user_id) select id from auth.users where lower(email) = lower('teacher@example.com') on conflict do nothing;
```

Remove it with `delete from public.teachers where user_id = (select id from auth.users where lower(email) = lower('teacher@example.com'));`

Learners' recordings, names and scores live only in Supabase. Never copy them into this repository: it is public.

## How the code is organised

```
src/
  App.jsx                 opening screen, sign-in check, and which screen to show
  content/                everything learners read (written by Patrick)
    index.js              courses, the 7 lesson steps, pass mark
    int-01/lesson-1.json  The Lion, the Fox, and the Beasts
    int-01/lesson-2.json  The Ant and the Grasshopper
    int-01/final.json     course review and final test
    modules.json          the 16 HABLO Academy modules (coming soon)
    goals.js              learning goals
  lib/
    auth.jsx              sign-in (Google, email), device mode or Supabase
    backend.js            Supabase connection and progress sync
    progress.jsx          learner progress, saved per learner
    progressRules.js      what is open, done and next; scores; teacher check
    teacher.js            recordings to the teacher, learner list, teacher checks
    answers.js            answer checking and option shuffling
    useHashRoute.js       tiny router (#/courses, #/lesson/<id>/<step>, ...)
  screens/                one file per screen
    teacher/              teacher dashboard (website only, #/teacher)
  components/
    ui.jsx                buttons, cards, fields, progress bar
    steps/                one file per lesson step
```

## Adding a lesson

1. Copy `src/content/int-01/lesson-1.json` and change the text. Keep the same shape. Practice exercises can be `fill`, `choose`, `correct` (fix the mistake) or `rewrite` (write a sentence from words).
2. Import it in `src/content/index.js` and add it to a course's `units`.

No other code changes are needed. Vocabulary items can take an optional `"rw"` field for the Kinyarwanda meaning.

## Rules for the team

- Every change goes through a pull request that another developer reviews.
- Test on a real low-cost Android phone (2 GB RAM, slow internet) before merging anything big.
- Keep the app small: today it is about 95 KB gzipped. Stay under 200 KB.
- This repository is public. Never commit learner names, emails, recordings or keys.

## Next steps

See the [v1 build plan](https://claude.ai/artifact/8oduEqQjVE4o8uJQBVknW5).

- Upload speaking-test recordings to Supabase Storage, and a teacher page to give the real score.
- Make the app installable and work offline (PWA).
- Deploy (for example Cloudflare Pages) and test with a HABLOCLASS group.
