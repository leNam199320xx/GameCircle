// Minimal static file server without external dependencies
// Usage: `npm start` or `node server.js`
const http = require('http');
const fs = require('fs');
const path = require('path');

const port = process.env.PORT || 3000;
const root = __dirname;

const mime = {
  '.html': 'text/html; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function send(res, status, data, headers={}) {
  res.writeHead(status, Object.assign({'Cache-Control':'no-cache'}, headers));
  res.end(data);
}

function serveFile(filePath, res) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      send(res, 404, 'Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const type = mime[ext] || 'application/octet-stream';
    fs.readFile(filePath, (err2, buf) => {
      if (err2) return send(res, 500, 'Server Error');
      send(res, 200, buf, {'Content-Type': type});
    });
  });
}

const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/' || urlPath === '') urlPath = '/index.html';
  // Prevent path traversal
  if (urlPath.includes('..')) return send(res, 400, 'Bad Request');
  const filePath = path.join(root, urlPath);
  serveFile(filePath, res);
});

server.listen(port, () => {
  console.log(`Static server running at http://localhost:${port}`);
});
