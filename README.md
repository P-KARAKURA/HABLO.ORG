# HABLO

**Learn. Progress. Succeed.** HABLO teaches English through HABLO's own fables, with a 45-second speaking test and progress tracking. It is built to work well on low-cost Android phones.

Version 1 has one course, **INT-01** (intermediate: simple present, modal verbs, personal pronouns), with Lesson 1, *The Deer and the Tiger*. Lesson 2, *The Weaverbird and the Monkey*, is next.

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run dev      # open the link it prints; use your browser's phone view
npm run build    # production build in dist/
npm run lint
```

## How the app is organised

```
src/
  content/              lesson content (written by Patrick)
    index.js            list of courses and lessons, the 7 lesson steps, pass mark (75%)
    int-01/lesson-1.json
  lib/
    progress.js         learner progress, saved on the phone (localStorage)
    answers.js          answer checking and option shuffling
    useHashRoute.js     tiny router (#/ and #/lesson/<id>/<step>)
  components/
    Home.jsx            course and lesson list with progress bars
    LessonPage.jsx      step bar and the current step
    ui.jsx              shared buttons, cards, progress bar
    steps/              one file per lesson step
```

Every lesson has the same 7 steps: warm-up, story, words, grammar, practice, quiz and the 45-second speaking test. A step opens when the one before it is done. Practice and quiz need 75% to continue. The speaking test passes at 12 out of 20.

## Adding a lesson

1. Copy `src/content/int-01/lesson-1.json` and change the text. Keep the same shape.
2. Import it in `src/content/index.js` and put it in the course's `lessons` list.

No other code changes are needed. Vocabulary items can take an optional `"rw"` field for the Kinyarwanda meaning.

## Rules for the team

- Every change goes through a pull request that another developer reviews.
- Test on a real low-cost Android phone (2 GB RAM, slow internet) before merging anything big.
- Keep the app small: today the code is about 80 KB gzipped. Stay under 200 KB.
- This repository is public. Never commit learner names, phone numbers, recordings or keys.

## What comes next

See the [v1 build plan](https://claude.ai/artifact/8oduEqQjVE4o8uJQBVknW5) for the 4-week plan and who owns what.

- **Lessons (Developer A):** Lesson 2 content, a nicer story screen, audio for the story.
- **Speaking and phones (Developer B):** installable app that works offline (PWA), recording upload with retry, tests on real phones.
- **Data and backend (Developer C):** Supabase sign-in (phone number + PIN), progress sync, recording storage, teacher marking page, deployment.
