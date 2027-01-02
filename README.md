# Baseline 2026

A daily readiness, training and recovery dashboard. Sign in with email and password to save the same data to your own free Firebase project and use it on more than one device.

## Pages

- **Today** – readiness score with sleep and HRV detail, training load, sleep, heart, fuel macros and today's schedule.
- **Training** – 7-day muscle load, body map with weekly streak and the next session.
- **Routes** – route map, statistics and splits for sample routes or an imported GPX file.
- **Planner** – monthly calendar with sessions, completions and an upcoming list.
- **Food** – meal log, macro totals and the grocery list.

## Cloud sync setup (one time)

Sign-in and sync use Firebase Authentication and Firestore. The app has no server of its own. The web config is public app config, not a secret key.

1. Go to the [Firebase console](https://console.firebase.google.com/) and create a free project.
2. Open **Authentication → Sign-in method**, enable **Email/Password**.
3. Open **Authentication → Settings → Authorized domains** and add `russocar615.github.io` (Firebase may already list it).
4. Open **Firestore Database**, create a database in **Production mode**, go to the **Rules** tab, paste the contents of [`firestore.rules`](firestore.rules) and press **Publish**. These rules let each signed-in user read and write only their own data.
5. Open **Project settings → Your apps**, add a **Web app** (`</>`), and copy the `firebaseConfig` object.
6. In GitHub open **Settings → Secrets and variables → Actions → New repository secret**. Name it `VITE_FIREBASE_CONFIG` and paste either the whole `firebaseConfig` snippet or the JSON object. The `Deploy to GitHub Pages` workflow passes it to the build. The individual names `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` and `VITE_FIREBASE_APP_ID` also work.
7. Re-run **Actions → Deploy to GitHub Pages** or push a commit. Open the site, click **Sign in**, then **Create account**.

For local builds, copy those values into an untracked `.env.local` file.

## How sync works

- The **Sign in** button in the top bar opens the account panel in the profile menu.
- When you sign in, the app merges data from this browser and your account. The newest copy of each value wins. Data that exists only on one side is kept.
- After that, saved changes upload straight away, and changes from other devices load when the page is open.
- Signed-in data includes your name, look, foods, groceries, pantry, planner and daily log, imported route, Garmin bridge URL and password, and Garmin readings.
- **Reset demo data** resets the data in this browser and in your account.
- **Sign out** stops sync and keeps your data in this browser.

## Garmin bridge

The Garmin key stays in a Cloudflare Worker. See [`garmin-worker/README.md`](garmin-worker/README.md). In the profile menu, add the Worker URL and the bridge password. When signed in, those two values sync to your account.

## Local development

```bash
npm install
npm run dev
```

Build with `npm run build`.
