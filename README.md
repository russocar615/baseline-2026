# Baseline 2026

A health and life planner dashboard. It runs fully in the browser and saves your data in `localStorage` on your device.

**Live site:** https://russocar615.github.io/baseline-2026/

## Views

- **Today** — vitals, steps, daily check-in, plan, recovery effect and HRV.
- **Training** — muscle recovery body map, weekly load, sessions and fitness trend.
- **Routes** — route map, splits and elevation for recent runs.
- **Planner** — monthly training calendar, distance card, session card and shared to-dos.
- **Log** — water, protein, caffeine curve, sleep, temperature and energy.
- **Food** — add food in plain words, per-meal list, calories and macros, weekly trend, grocery list and dinner ideas.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3002.

## Build

```bash
npm run build
```

The build uses relative asset paths, so it also works from a sub-path such as GitHub Pages.

## Deploy

A push to `main` runs `.github/workflows/deploy.yml`, builds the app and publishes `dist/` to GitHub Pages.

## Notes

- Sample data is set in December 2026. "Today" comes from your device clock.
- Your name, tasks, check-ins, units, food log, grocery list and planner marks stay in this browser only.
- Use the avatar menu → "Reset demo data" to restore the sample values.
