/**
 * Baseline 2026 — Garmin bridge (Cloudflare Worker).
 *
 * Holds your Garmin Connect Personal API key as a Worker secret, swaps it for
 * a 24-hour access token, reads today's HRV, resting heart rate, steps, sleep
 * and SpO2, and returns one small JSON object for the dashboard.
 *
 * Worker secrets:
 *   GARMIN_API_KEY  Your Garmin Connect Personal API key (never sent to the browser)
 *   BRIDGE_TOKEN    A password you make up; the dashboard sends it as a Bearer token
 *
 * Optional variable:
 *   ALLOWED_ORIGIN  Site allowed to call this worker (default "*")
 *
 * Query: ?date=YYYY-MM-DD to read another day. Default: today in your Garmin time zone.
 */

const GARMIN_BASE = 'https://personal.connectapi.garmin.com';
const TOKEN_PATH = '/personalapitoken-service/personal-api/personal-api-key/token';

let tokenCache = { key: '', token: '', expiresAt: 0 };

class BridgeError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function corsHeaders(env) {
  const origin = (env.ALLOWED_ORIGIN || '*').trim() || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(body, status, env) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(env),
    },
  });
}

function sameSecret(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function num(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return undefined;
}

function toMinutes(seconds) {
  const value = num(seconds);
  return value === undefined ? undefined : Math.round(value / 60);
}

/** Read the exp claim (ms) from a JWT. Returns 0 when it cannot be read. */
function jwtExpiry(token) {
  try {
    const part = token.split('.')[1];
    if (!part) return 0;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

/** Swap the Personal API key for an access token. Cache it for about 24 hours. */
async function getToken(env, force = false) {
  const key = (env.GARMIN_API_KEY || '').trim();
  if (!key) {
    throw new BridgeError(500, 'The worker has no GARMIN_API_KEY secret. Run: npx wrangler secret put GARMIN_API_KEY');
  }
  if (!force && tokenCache.key === key && tokenCache.token && tokenCache.expiresAt - 60_000 > Date.now()) {
    return tokenCache.token;
  }
  let response;
  try {
    response = await fetch(`${GARMIN_BASE}${TOKEN_PATH}`, {
      method: 'POST',
      headers: { Authorization: `ApiKey ${key}` },
    });
  } catch {
    throw new BridgeError(502, 'Could not reach Garmin. Try again in a moment.');
  }
  const text = (await response.text()).trim();
  if (!response.ok) {
    throw new BridgeError(
      502,
      `Garmin refused the API key (status ${response.status}). Check that the key is valid and has not expired.`,
    );
  }
  // Garmin sends the JWT as plain text. Accept a JSON access_token too, just in case.
  let token = text;
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed.access_token === 'string') token = parsed.access_token;
  } catch {
    /* plain JWT text */
  }
  if (!token) throw new BridgeError(502, 'Garmin did not send an access token.');
  tokenCache = { key, token, expiresAt: jwtExpiry(token) || Date.now() + 23 * 60 * 60 * 1000 };
  return token;
}

/** GET a Garmin Personal API path. Returns parsed JSON, or null for an empty day. */
async function garminGet(env, path, params) {
  const url = new URL(`${GARMIN_BASE}${path}`);
  if (params) {
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  }
  const call = (token) =>
    fetch(url.toString(), {
      headers: { Authorization: `Bearer ${token}`, Accept: '*/*' },
    });

  let response = await call(await getToken(env));
  if (response.status === 401) {
    // Token revoked or expired early: get a new one and try once more.
    response = await call(await getToken(env, true));
  }
  if (response.status === 204) return null;
  if (!response.ok) throw new Error(`Garmin replied with status ${response.status} for ${path}`);
  const text = await response.text();
  if (!text.trim()) return null;
  return JSON.parse(text);
}

/** Read one Garmin path. A missing metric returns null; a key error still throws. */
async function safe(promise) {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof BridgeError) throw error;
    console.log('Garmin read failed:', error && error.message ? error.message : error);
    return null;
  }
}

function dateInZone(timeZone, when = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(when);
    const get = (type) => parts.find((part) => part.type === type)?.value;
    const year = get('year');
    const month = get('month');
    const day = get('day');
    if (year && month && day) return `${year}-${month}-${day}`;
  } catch {
    /* unknown zone: fall back to UTC */
  }
  return when.toISOString().slice(0, 10);
}

async function readDay(env, requestedDate) {
  let date = requestedDate;
  if (!date) {
    const profile = await safe(garminGet(env, '/userprofile-service/userprofile/settings'));
    date = profile && typeof profile.timeZone === 'string' ? dateInZone(profile.timeZone) : new Date().toISOString().slice(0, 10);
  }

  const [hrv, heart, steps, sleep, spo2] = await Promise.all([
    safe(garminGet(env, `/hrv-service/hrv/${date}`)),
    safe(garminGet(env, '/wellness-service/wellness/dailyHeartRate', { date })),
    safe(garminGet(env, `/usersummary-service/stats/steps/daily/${date}/${date}`)),
    safe(garminGet(env, '/sleep-service/sleep/dailySleep', { date })),
    safe(garminGet(env, `/wellness-service/wellness/daily/spo2acclimation/${date}`)),
  ]);

  const stepDay = Array.isArray(steps) ? steps[steps.length - 1] : steps;
  const result = {
    date,
    source: 'Garmin Connect',
    hrv: num(hrv?.hrvSummary?.lastNightAvg),
    restingHeartRate: num(heart?.restingHeartRate),
    steps: num(stepDay?.totalSteps) ?? num(stepDay?.steps),
    stepsGoal: num(stepDay?.stepGoal) ?? num(stepDay?.dailyStepGoal),
    sleepMinutes: toMinutes(sleep?.sleepTimeSeconds),
    deepMinutes: toMinutes(sleep?.deepSleepSeconds),
    remMinutes: toMinutes(sleep?.remSleepSeconds),
    oxygen: num(spo2?.averageSpO2) ?? num(sleep?.averageSpO2Value),
  };
  for (const key of Object.keys(result)) {
    if (result[key] === undefined) delete result[key];
  }

  const wanted = ['hrv', 'restingHeartRate', 'steps', 'sleepMinutes', 'oxygen'];
  if (!wanted.some((key) => key in result)) {
    throw new BridgeError(
      502,
      `Garmin returned no data for ${date}. Your watch may not have synced yet. Try again later.`,
    );
  }
  return result;
}

export default {
  async fetch(request, env = {}) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }
    if (request.method !== 'GET') {
      return json({ error: 'Use GET.' }, 405, env);
    }

    const expected = (env.BRIDGE_TOKEN || '').trim();
    if (!expected) {
      return json(
        { error: 'The worker has no BRIDGE_TOKEN secret. Run: npx wrangler secret put BRIDGE_TOKEN' },
        500,
        env,
      );
    }
    const given = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!sameSecret(given, expected)) {
      return json({ error: 'Wrong or missing bridge password.' }, 401, env);
    }

    const url = new URL(request.url);
    const requestedDate = (url.searchParams.get('date') || '').trim();
    if (requestedDate && !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
      return json({ error: 'Use a date in the form YYYY-MM-DD.' }, 400, env);
    }

    try {
      const data = await readDay(env, requestedDate);
      return json(data, 200, env);
    } catch (error) {
      if (error instanceof BridgeError) {
        return json({ error: error.message }, error.status, env);
      }
      console.log('Bridge failed:', error && error.stack ? error.stack : error);
      return json({ error: 'The bridge could not read Garmin data. Try again in a moment.' }, 502, env);
    }
  },
};
