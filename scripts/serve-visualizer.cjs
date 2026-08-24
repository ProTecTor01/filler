'use strict';

const { createServer } = require('node:http');
const { readFile } = require('node:fs');
const { extname, join, normalize } = require('node:path');

const root = join(__dirname, '..', 'visualizer');
const port = Number(process.env.PORT ?? 4173);
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8'
};

createServer((request, response) => {
  const relativePath = normalize(request.url === '/' ? 'index.html' : request.url.slice(1));
  if (relativePath.startsWith('..')) {
    response.writeHead(403).end('Forbidden');
    return;
  }

  readFile(join(root, relativePath), (error, data) => {
    if (error) {
      response.writeHead(404).end('Not found');
      return;
    }
    response.writeHead(200, { 'Content-Type': contentTypes[extname(relativePath)] ?? 'application/octet-stream' });
    response.end(data);
  });
}).listen(port, '127.0.0.1', () => {
  process.stdout.write(`Filler Visualizer: http://127.0.0.1:${port}\n`);
});
