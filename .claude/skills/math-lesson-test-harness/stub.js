// A fake Supabase for testing math-lesson locally. serve.js puts it in front of
// every other script on the page, so it replaces window.fetch before
// supabase-js loads, and answers every request to the project's URL from
// memory. Nothing reaches the real project.
//
// Accounts live in localStorage (__stubUsers) so a reload keeps you signed in,
// as the real thing does. Tests steer the data through window globals:
//   __stats      rows for rpc/lesson_stats_since (lesson_id, total, correct, accuracy_pct, last_practiced_at, avg_response_ms)
//   __days       rows for rpc/daily_activity, oldest first ({ day: 'YYYY-MM-DD', answers })
//   __ranking    rows for rpc/speed_quiz_week_ranking, best first ({ place, username, value, is_me })
//   __winners    rows for rpc/speed_quiz_week_winners, newest first ({ week_start, weeks_ago, username, value, is_me })
//   __attempts   rows for GET attempts
//   __quizRows   rows for GET quiz_results
//   __fqRows     rows for GET final_quiz_results ({ grade, correct_count, total, created_at })
//   __mockRows   rows for GET mock_exam_results ({ exam, score, created_at })
//   __fail       { attempts, quiz, fq, mock, stats, days, ranking, profiles }: true makes that request fail
// and read back what the page sent:
//   __calls      every request: { method, path, body }
//   __attemptPosts, __quizPosts, __fqPosts, __mockPosts   rows inserted
//   __functionCalls   edge function calls ({ name, body })
(function () {
  const PROJECT = 'https://tczmgtztaaxibfrsqiaa.supabase.co';
  const USERS_KEY = '__stubUsers';
  const realFetch = window.fetch.bind(window);

  window.__calls = [];
  window.__fail = {};
  window.__attemptPosts = [];
  window.__quizPosts = [];
  window.__fqPosts = [];
  window.__mockPosts = [];
  window.__functionCalls = [];

  function readUsers() {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function writeUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function json(body, status) {
    return Promise.resolve(new Response(body === null ? null : JSON.stringify(body), {
      status: status || 200,
      headers: { 'Content-Type': 'application/json' },
    }));
  }

  function fail(message) {
    return json({ code: 'XX000', message: message || 'stub failure', details: null, hint: null }, 500);
  }

  // supabase-js reads the expiry and the user id out of the access token
  function token(user) {
    const now = Math.floor(Date.now() / 1000);
    const part = function (object) {
      return btoa(unescape(encodeURIComponent(JSON.stringify(object)))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
    };
    return part({ alg: 'HS256', typ: 'JWT' }) + '.' + part({ sub: user.id, email: user.email, role: 'authenticated', aud: 'authenticated', exp: now + 3600, iat: now }) + '.stub';
  }

  function publicUser(user) {
    return {
      id: user.id, aud: 'authenticated', role: 'authenticated', email: user.email,
      email_confirmed_at: user.created_at, user_metadata: user.user_metadata || {}, app_metadata: { provider: 'email' },
      created_at: user.created_at, updated_at: new Date().toISOString(),
    };
  }

  function session(user) {
    return {
      access_token: token(user), token_type: 'bearer', expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'refresh-' + user.id, user: publicUser(user),
    };
  }

  function userFromHeaders(headers) {
    const auth = headers.get('Authorization') || '';
    const parts = auth.replace(/^Bearer /, '').split('.');
    if (parts.length !== 3 || parts[2] !== 'stub') {
      return null;
    }
    try {
      const claims = JSON.parse(decodeURIComponent(escape(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))));
      return readUsers().find(function (u) { return u.id === claims.sub; }) || null;
    } catch (e) {
      return null;
    }
  }

  function bodyOf(init) {
    if (!init || !init.body || typeof init.body !== 'string') {
      return null;
    }
    try {
      return JSON.parse(init.body);
    } catch (e) {
      return init.body;
    }
  }

  function table(name, rowsKey, postsKey, failKey, method, body, user) {
    if (window.__fail[failKey]) {
      return fail();
    }
    if (method === 'POST') {
      const rows = Array.isArray(body) ? body : [body];
      window[postsKey].push.apply(window[postsKey], rows);
      return json(null, 201);
    }
    if (method === 'PATCH') {
      return json(null, 204);
    }
    if (!user) {
      return json([]);
    }
    return json(window[rowsKey] || []);
  }

  function auth(path, url, method, body, headers) {
    const users = readUsers();

    if (path === '/auth/v1/signup') {
      if (users.some(function (u) { return u.email === body.email; })) {
        return json({ code: 422, error_code: 'user_already_exists', msg: 'User already registered' }, 422);
      }
      const user = {
        id: 'fake-' + Math.random().toString(36).slice(2, 10), email: body.email, password: body.password,
        user_metadata: body.data || {}, created_at: new Date().toISOString(),
      };
      users.push(user);
      writeUsers(users);
      return json(session(user));
    }
    if (path === '/auth/v1/token') {
      const grant = url.searchParams.get('grant_type');
      let user = null;
      if (grant === 'password') {
        user = users.find(function (u) { return u.email === body.email && u.password === body.password; });
      } else if (grant === 'refresh_token') {
        user = users.find(function (u) { return 'refresh-' + u.id === body.refresh_token; });
      }
      return user ? json(session(user)) : json({ error: 'invalid_grant', error_description: 'Invalid login credentials' }, 400);
    }
    if (path === '/auth/v1/user') {
      const user = userFromHeaders(headers);
      if (!user) {
        return json({ code: 401, msg: 'invalid JWT' }, 401);
      }
      if (method === 'PUT') {
        if (body.data) {
          user.user_metadata = Object.assign({}, user.user_metadata, body.data);
        }
        if (body.email) {
          user.email = body.email;
        }
        if (body.password) {
          user.password = body.password;
        }
        writeUsers(users.map(function (u) { return u.id === user.id ? user : u; }));
      }
      return json(publicUser(user));
    }
    if (path === '/auth/v1/logout') {
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    return json({});
  }

  window.fetch = function (input, init) {
    const href = typeof input === 'string' ? input : input.url;
    if (href.indexOf(PROJECT) !== 0) {
      return realFetch(input, init);
    }

    const url = new URL(href);
    const path = url.pathname;
    const method = ((init && init.method) || (input.method) || 'GET').toUpperCase();
    const headers = new Headers((init && init.headers) || (input.headers) || {});
    const body = bodyOf(init);
    const user = userFromHeaders(headers);
    window.__calls.push({ method: method, path: path + url.search, body: body });

    if (path.indexOf('/auth/v1/') === 0) {
      return auth(path, url, method, body || {}, headers);
    }
    if (path.indexOf('/functions/v1/') === 0) {
      const name = path.slice('/functions/v1/'.length);
      window.__functionCalls.push({ name: name, body: body });
      return json(window.__functionReplies && window.__functionReplies[name] || { ok: true });
    }

    switch (path) {
      case '/rest/v1/rpc/username_available':
        return json(true);
      case '/rest/v1/rpc/lesson_stats_since':
        return window.__fail.stats ? fail() : json(user ? (window.__stats || []) : []);
      case '/rest/v1/rpc/daily_activity':
        return window.__fail.days ? fail() : json(user ? (window.__days || []) : []);
      case '/rest/v1/rpc/speed_quiz_week_ranking':
        return window.__fail.ranking ? fail() : json(user ? (window.__ranking || []) : []);
      case '/rest/v1/rpc/speed_quiz_week_winners':
        return window.__fail.ranking ? fail() : json(user ? (window.__winners || []) : []);
      case '/rest/v1/profiles':
        if (window.__fail.profiles) {
          return fail();
        }
        if (method === 'GET') {
          return json(user ? { email: null, username: (user.user_metadata || {}).username || null } : null);
        }
        return json(null, method === 'POST' ? 201 : 204);
      case '/rest/v1/attempts':
        if (method === 'HEAD') {
          return Promise.resolve(new Response(null, { status: 200, headers: { 'Content-Range': '*/0' } }));
        }
        return table('attempts', '__attempts', '__attemptPosts', 'attempts', method, body, user);
      case '/rest/v1/quiz_results':
        return table('quiz_results', '__quizRows', '__quizPosts', 'quiz', method, body, user);
      case '/rest/v1/final_quiz_results':
        return table('final_quiz_results', '__fqRows', '__fqPosts', 'fq', method, body, user);
      case '/rest/v1/mock_exam_results':
        return table('mock_exam_results', '__mockRows', '__mockPosts', 'mock', method, body, user);
    }
    return json([]);
  };
})();
