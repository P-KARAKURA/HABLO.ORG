# HABLO

**Learn. Progress. Succeed.** HABLO teaches English through HABLO's own fables, with a 45-second speaking test and progress tracking. It is built to work well on low-cost Android phones.

## What is in the app

- **Opening screen** and **welcome** page
- **Sign in with Google**, **create an account** (name, email, password), **log in**, **forgot password**
- **First-time setup**: the learner picks a goal
- **Home**: "continue where you stopped", lessons done, quiz average, speaking tests
- **Courses**:
  - **Starter: Foundations** (INT-01): Lesson 1 *The Deer and the Tiger*, Lesson 2 *The Weaverbird and the Monkey*, then the course review and final test
  - **HABLO Academy**: the 16 modules and 45 lessons of the grammar map, shown as "coming soon"
- **Lessons** in 7 steps: warm-up, story, words, grammar, practice, quiz, 45-second speaking test. A step opens when the one before is done. Practice and quiz need 75%. Speaking passes at 12 out of 20.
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

### Known limit

Google blocks its sign-in page inside apps' built-in browsers. In the Android app, Google sign-in shows "coming soon" for now and learners use email. Fixing it needs a deep link back to the app (next step for Developer C).

## Two modes: device mode and server mode

**Device mode (default).** With no server keys, everything works on one device: accounts and progress are saved in the browser. Good for building and testing. Google sign-in shows a message that it needs the server.

**Server mode (Supabase).** Turns on Google sign-in, real email accounts, password reset emails, and progress saved online so a learner can change phones. The free Supabase plan is enough to start.

### Turning on server mode

1. Create a free project at [supabase.com](https://supabase.com).
2. In **Project Settings > API**, copy the Project URL and the `anon` public key. Copy `.env.example` to `.env.local` and paste them in. Never commit `.env.local`.
3. In **SQL Editor**, run this once to create the progress table:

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

4. **Google sign-in.** In Google Cloud Console, create an OAuth client (type: Web application) and add the redirect URL that Supabase shows in **Authentication > Providers > Google**. Paste the client ID and secret into that Supabase page and turn Google on.
5. In **Authentication > URL Configuration**, set the Site URL to where the app runs (for example `http://localhost:5173` while testing, then the real address) and add it under Redirect URLs.
6. Restart `npm run dev`. The "Device mode" notes disappear when the keys are set.

The Supabase library is only downloaded when the keys are set, so device mode stays small.

## How the code is organised

```
src/
  App.jsx                 opening screen, sign-in check, and which screen to show
  content/                everything learners read (written by Patrick)
    index.js              courses, the 7 lesson steps, pass mark
    int-01/lesson-1.json  The Deer and the Tiger
    int-01/lesson-2.json  The Weaverbird and the Monkey
    int-01/final.json     course review and final test
    modules.json          the 16 HABLO Academy modules (coming soon)
    goals.js              learning goals
  lib/
    auth.jsx              sign-in (Google, email), device mode or Supabase
    backend.js            Supabase connection and progress sync
    progress.jsx          learner progress, saved per learner
    progressRules.js      what is open, done and next; scores
    answers.js            answer checking and option shuffling
    useHashRoute.js       tiny router (#/courses, #/lesson/<id>/<step>, ...)
  screens/                one file per screen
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
