// Local test server for math-lesson. Serves
// C:/Claude/home/math-lesson on port 8734, puts /__stub.js (a fake Supabase,
// if present here) in front of the page's own scripts, serves test scripts
// from ./tests at /__logos, and /__failnext?path=…&times=N makes the next N
// requests for a path fail with 503, to try the page's reload guard.
const http = require('http');
const fs = require('fs');
const path = require('path');

const here = __dirname;
const root = path.resolve(here, '../../../math-lesson');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const failing = {};

http.createServer(function (req, res) {
  const url = new URL(req.url, 'http://x');
  let p = decodeURIComponent(url.pathname);

  if (p === '/__failnext') {
    failing[url.searchParams.get('path')] = +url.searchParams.get('times');
    res.writeHead(200, { 'Cache-Control': 'no-store' });
    res.end('ok');
    return;
  }
  if (failing[p] > 0) {
    failing[p]--;
    res.writeHead(503);
    res.end('down');
    return;
  }

  let file;
  if (p === '/__stub.js') {
    file = path.join(here, 'stub.js');
  } else if (p.startsWith('/__logos/')) {
    file = path.join(here, 'tests', p.slice('/__logos/'.length));
  } else {
    if (p.endsWith('/')) {
      p += 'index.html';
    }
    file = path.join(root, p);
  }

  fs.readFile(file, function (err, data) {
    if (err) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    if (p === '/index.html' && fs.existsSync(path.join(here, 'stub.js'))) {
      data = data.toString('utf8').replace('<head>', '<head><script src="/__stub.js"></script>');
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(8734);
