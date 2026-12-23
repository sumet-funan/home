---
name: math-lesson-test-harness
description: Test the math-lesson app (ThinkGrow) locally with a fake Supabase, so signed-in features (progress, final quiz, practice papers, เมืองของฉัน, daily goal) can be tried without touching the real project. Use before releasing any math-lesson change that the browser can show, and whenever a test needs an account, specific lesson stats, trophies or streak days.
---

# math-lesson test harness

Everything here runs against the real code in `math-lesson/`, with Supabase
replaced by `stub.js`. Nothing reaches the live project `tczmgtztaaxibfrsqiaa`.

## Files

- `serve.js`: static server on port 8734 for `../../../math-lesson`. It puts
  `/__stub.js` (this folder's `stub.js`) first in the page's `<head>`, serves
  `./tests/*` at `/__logos/*`, and `/__failnext?path=/scrips/x.js&times=2`
  makes the next 2 requests for that path fail with 503 (to try `assetFailed()`).
- `stub.js`: fake Supabase. Replaces `window.fetch` for the project's URL:
  auth (signup, password and refresh-token sign-in, user get/update, logout),
  REST tables (`attempts`, `quiz_results`, `final_quiz_results`,
  `mock_exam_results`, `profiles`), RPCs (`lesson_stats_since`,
  `daily_activity`, `username_available`) and edge functions. Accounts persist
  in `localStorage.__stubUsers`.
- `tests/smoke.js`: sign up, record an answer, open the account pages, sign out.

## Starting

The preview config lives in `C:\Claude\.claude\launch.json`:

```json
{ "name": "math-lesson", "runtimeExecutable": "node",
  "runtimeArgs": ["C:/Claude/home/.claude/skills/math-lesson-test-harness/serve.js"], "port": 8734 }
```

Then `preview_start {name: "math-lesson"}` and in the page:

```js
const t = await import('/__logos/smoke.js?' + Date.now()); await t.run()
```

Expect `errors: []`, `attemptSent: true`, `city.landmarks: 7`, and after sign-out
`user: null`, `pane: 'content_speedquiz'`.

## Steering the data

Set these before opening the page under test (or before calling its refresh
function, e.g. `refreshProgressPage()`, `openCity()` via the tab):

| global | what it feeds |
|---|---|
| `__stats` | `lesson_stats_since` rows: `{ lesson_id, total, correct, accuracy_pct, last_practiced_at, avg_response_ms }`. Stages: strong ≈ `total 40, pct 95`; practising ≈ `20, 70`; started ≈ `3, 50` |
| `__days` | `daily_activity` rows, **oldest first**: `{ day: 'YYYY-MM-DD', answers }` (local date) |
| `__fqRows` | final quiz rows `{ grade, correct_count, total, created_at }` |
| `__mockRows` | practice papers `{ exam: 'nt3'|'onet6'|'rt1', score: '86.000', created_at }` |
| `__attempts`, `__quizRows` | GET rows for those tables |
| `__fail.stats / days / fq / mock / attempts / quiz / profiles = true` | that request fails (500) |
| `__functionReplies[name]` | reply for an edge function |

Read back what the page sent: `__attemptPosts`, `__quizPosts`, `__fqPosts`,
`__mockPosts`, `__functionCalls`, and every request in `__calls`.
`window.fetchLessonStats = () => Promise.resolve(rows)` also works for one page.

Sign up in a test with `supabaseClient.auth.signUp({ email: 'kid' + Date.now() + '@example.test', password: 'test-only-pass', options: { data: { grade: 'p3' } } })`
(the grade picks defaults such as the first practice paper). Fresh email each run.

## Writing tests

Put task-specific tests in `tests/` (they are served at `/__logos/`), as ES
modules exporting async functions that return a plain object of results. Keep
them small; delete ones that no longer match the app.

## Things that bite

- **The CDN can fail.** supabase-js, three.js and Bootstrap come from
  jsDelivr. If `typeof supabase === 'undefined'` after load, reload; don't
  debug the stub.
- **A hidden browser pane fires no animation frames.** For the city, set
  `window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now() - 8), 16)`
  before opening it. The `- 8` matters: a real frame's timestamp can be earlier
  than the `performance.now()` read just before the loop starts (that bug once
  left the live city blank).
- **Reload races.** `location.reload()` in the same script that then awaits
  gets cut off; reload in one call, test in the next.
- **Screenshots right after a tab switch are washed out** (the fade). Wait a
  second and take another before judging colours.
- **Mobile emulation is touch.** `pointer: coarse` changes the city's hint and
  pixel ratio; the page must be reloaded after switching for load-time checks.
- Reset with `localStorage.clear()` (drops the stub's accounts too).
