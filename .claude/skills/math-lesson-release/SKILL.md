---
name: math-lesson-release
description: Ship a change to the math-lesson app (ThinkGrow, https://sumet-funan.github.io/home/math-lesson/): bump the version everywhere, edit files safely, test, commit, push develop and main, wait for GitHub Pages and check the live site. Use after finishing any math-lesson code change; the user has pre-authorised the commit and push for this project.
---

# Releasing math-lesson

Repo: `C:\Claude\home` (GitHub `sumet-funan/home`), app in `math-lesson/`.
Static HTML/CSS/vanilla JS + jQuery + Bootstrap; no build step. Live on GitHub
Pages from `main`. Talk to the user in Thai.

## 1. Branch

Work on `develop`. Other sessions and machines push to this repo too: other
apps (greenhouse, image-color-diff, bird-scarer-web, the root `index.html`) land
on `main`, and other math-lesson work lands on `develop`. So fetch and bring
both in before you start, and again right before you push:

```bash
cd /c/Claude/home && git checkout develop && git fetch origin && git merge --no-edit origin/develop && git merge --no-edit origin/main
```

Look at what came in (`git log --oneline HEAD@{1}..HEAD`): another session may
have bumped the version past the one you planned, or changed the same files.

## 2. Editing

- Files are **CRLF**. Edit with a node script that reads, turns `\r\n` into
  `\n`, applies each change through a `must(text, anchor, replacement)` that
  throws unless the anchor occurs exactly once, then writes back with `\r\n`.
  Check with `file x` ("with CRLF line terminators") afterwards. Don't use
  `sed -i` on these files (it has dropped the CRs).
- Code style: classic scripts, `function () {}` not arrows, `let`, comments
  that say why, Thai UI text.
- A new script or stylesheet tag needs `?v=<version>` and
  `onerror="assetFailed()"`, and goes after the scripts it reads.

## 3. Version

Bump semver (minor for a feature, patch for a fix) in **both** places:

```js
s = s.split('?v=4.36.0').join('?v=4.37.0');   // every own script/css tag (~74)
s = must(s, 'v4.36.0', 'v4.37.0');            // the sidebar footer, once
```

Then `grep -c '?v=4.37.0' math-lesson/index.html` should equal the old count.

## 4. Test

Use the `math-lesson-test-harness` skill (local server + fake Supabase). Check
the console for errors, the changed feature at 375px (mobile, dark) and
desktop (light), and `tests/smoke.js`. Run `node --check` on changed scripts.

## 5. Production database changes

Only with the user's explicit "yes" **for that change**; an earlier yes does
not carry over. Then: write `math-lesson/supabase/migrations/<yyyymmddhhmmss>_<what>.sql`,
apply it with the Supabase MCP `apply_migration` (project `tczmgtztaaxibfrsqiaa`),
and verify with a read-only `execute_sql` (e.g. the constraint definition).
Apply **before** pushing code that depends on it.

## 6. Commit and push

```bash
git add <the files you changed> && git commit -m "<what, why> (v4.37.0)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

GitHub is often flaky from this machine (timeouts on port 443). Retry instead of
giving up; run long retries in the background:

```bash
for i in $(seq 1 30); do git push -q origin develop 2>/dev/null && echo "develop on $i" && break; sleep 10; done
for i in $(seq 1 30); do git push -q origin develop:main 2>/dev/null && echo "main on $i" && break; sleep 10; done
```

A push that keeps failing is not always the network: read git's message
(drop `-q` once). "rejected (fetch first)" or "non-fast-forward" means someone
else pushed: `git fetch`, merge `origin/develop` and `origin/main`, test again if
math-lesson changed, then push. Never force-push. Confirm with
`git ls-remote origin -h refs/heads/develop refs/heads/main`.

## 7. Live check

Pages usually serves the new version in 1–4 minutes, sometimes 10+:

```bash
for i in $(seq 1 40); do curl -s --max-time 15 "https://sumet-funan.github.io/home/math-lesson/?nc=$RANDOM" | grep -q 'v4\.37\.0' && echo "live after $i" && break; sleep 20; done
```

(`https://api.github.com/repos/sumet-funan/home/actions/runs?per_page=1` shows
the Pages run's status.) Then open the live page in the browser pane and check:
the footer version, no console errors, and the change itself. For signed-in
features, set `currentUserId = 'probe-not-a-user'` and show the
`navGroupProfile` menu to drive the page without an account (requests come back
empty or 401), then **reload to clean up**. Never sign in with real credentials.

## 8. Report

Tell the user in Thai what changed, the version and commit, what was tested
locally and live, and plainly what was not (a real account on the live site,
a real iPad).
