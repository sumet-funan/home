// A quick check that the page and the fake Supabase work together: sign up,
// see the account's pages, record an answer, sign out. Run from the preview:
//   const t = await import('/__logos/smoke.js?' + Date.now()); await t.run()
const wait = ms => new Promise(r => setTimeout(r, ms));
const $id = id => document.getElementById(id);
const shown = id => !!$id(id) && getComputedStyle($id(id)).display !== 'none';

export async function signUp(grade = 'p3') {
  const email = 'kid' + Date.now() + '@example.test';
  const result = await supabaseClient.auth.signUp({ email, password: 'test-only-pass', options: { data: { grade } } });
  await wait(800);
  return { error: result.error && result.error.message, user: currentUserId, email };
}

export async function run() {
  const errors = [];
  const onError = e => errors.push(String(e.message || e.reason));
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onError);

  const log = { version: document.querySelector('.app-sidebar-footer').textContent.trim() };
  log.signedUp = await signUp('p3');
  log.accountMenu = shown('navGroupProfile');

  // an answer is sent as an attempt row
  const before = window.__attemptPosts.length;
  recordAttempt('p3multiply', true, '2 × 3 = 6', 1200);
  await wait(300);
  log.attemptSent = window.__attemptPosts.length === before + 1;

  // the account's pages open without errors
  for (const menu of ['menu_progress', 'menu_mockexam', 'menu_city']) {
    bootstrap.Tab.getOrCreateInstance($id(menu)).show();
    await wait(menu === 'menu_city' ? 4000 : 800);
  }
  log.city = window.cityState && cityState.counts ? { landmarks: cityState.counts.landmarks, vehicles: cityState.counts.vehicles } : null;

  // signing out hides them again and goes back to the speed quiz
  await supabaseClient.auth.signOut();
  await wait(800);
  log.signedOut = { user: currentUserId, accountMenu: shown('navGroupProfile'), pane: document.querySelector('.tab-pane.active').id };

  window.removeEventListener('error', onError);
  window.removeEventListener('unhandledrejection', onError);
  log.errors = errors;
  return log;
}
