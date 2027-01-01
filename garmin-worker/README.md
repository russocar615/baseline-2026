# Garmin bridge (Cloudflare Worker, free plan)

This Worker holds your Garmin Connect Personal API key. It swaps the key for a
24-hour token, reads today's HRV, resting heart rate, steps, sleep and SpO2, and
returns one JSON object the Baseline 2026 dashboard can read.

The key never goes to the browser. The page sends only the bridge password.

## 1. Get your Garmin key

1. Log in to Garmin Connect and open <https://connect.garmin.com/app/settings/personalApiToken>.
2. Select **Create Key**, accept the terms, pick a length (30 days to 1 year), and create it.
3. Copy the key now. Garmin shows it one time only. Keep it private.

## 2. Deploy the Worker

You need a free Cloudflare account. In a terminal, from the repo folder:

```bash
cd garmin-worker
npx wrangler login
npx wrangler deploy
```

Wrangler prints your Worker URL, for example:

```
https://baseline-garmin-bridge.your-name.workers.dev
```

## 3. Add the secrets

Pick a long random password for the bridge (for example 32 random letters and numbers).
Do **not** use your Garmin key here.

```bash
npx wrangler secret put GARMIN_API_KEY
npx wrangler secret put BRIDGE_TOKEN
```

Paste the Garmin key when asked for `GARMIN_API_KEY`, and your new bridge password
when asked for `BRIDGE_TOKEN`.

## 4. Connect the dashboard

1. Open the dashboard and select the avatar menu, then **Garmin API**.
2. **Garmin API URL**: your Worker URL, for example
   `https://baseline-garmin-bridge.your-name.workers.dev`
3. **Bridge password**: the `BRIDGE_TOKEN` you set.
4. Select **Save and sync**.

The dashboard then shows Garmin values for HRV, resting heart rate, steps, sleep
and SpO2 on the Today page. Readiness is calculated from those values because
Garmin's Personal API does not send a readiness score.

## Optional: lock the Worker to your site

By default any site can call the Worker if it has the bridge password. To allow
only your dashboard, add a variable in `wrangler.toml` and deploy again:

```toml
[vars]
ALLOWED_ORIGIN = "https://russocar615.github.io"
```

## Test a day by hand

```bash
curl -H "Authorization: Bearer YOUR_BRIDGE_TOKEN" \
  "https://baseline-garmin-bridge.your-name.workers.dev/?date=2027-01-01"
```

A reply looks like this. Missing values are left out.

```json
{
  "date": "2027-01-01",
  "source": "Garmin Connect",
  "hrv": 64,
  "restingHeartRate": 52,
  "steps": 8420,
  "stepsGoal": 10000,
  "sleepMinutes": 442,
  "deepMinutes": 78,
  "remMinutes": 96,
  "oxygen": 96
}
```

## Notes

- The Worker reads these Garmin Personal API paths: `hrv-service/hrv`, `wellness-service/wellness/dailyHeartRate`,
  `usersummary-service/stats/steps/daily`, `sleep-service/sleep/dailySleep`, and
  `wellness-service/wellness/daily/spo2acclimation`.
- The access token is cached in Worker memory for 24 hours. The token is renewed
  when needed, and once more if Garmin answers 401.
- Garmin's Personal API key expires after the length you chose. Make a new key
  and run `npx wrangler secret put GARMIN_API_KEY` again before it expires.
- Do not commit your Garmin key, bridge password or a `.dev.vars` file.
- For local tests, run `npx wrangler dev` and put both values in a local `.dev.vars` file.
