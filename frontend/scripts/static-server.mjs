// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Static site server: shared by the visual and interactive checks; emulates only GitHub Pages' /mfcp/ directory and 404.html fallback.
Usage:
  const {server, port} = await serveStatic('.output/public', {fallback404: true});
  // ... tests ...
  server.close();
*/

import {createReadStream, existsSync, realpathSync, statSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname, join, normalize, resolve, sep} from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.pdf': 'application/pdf', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.woff2': 'font/woff2', '.woff': 'font/woff',
};

export function serveStatic(root, options = {}) {
  const base = options.baseURL ?? '/mfcp/';
  const realRoot = realpathSync.native(root);
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    let relative = decodeURIComponent(url.pathname);
    if (!relative.startsWith(base)) {
      response.writeHead(404).end('not found');   // the site only lives under base
      return;
    }
    relative = relative.slice(base.length);
    if (relative === '' || relative.endsWith('/')) relative += 'index.html';
    const file = resolve(join(root, normalize(relative)));
    const insideRoot = file.startsWith(root + sep);
    // Match GitHub Pages' case-sensitive routing even on case-insensitive macOS/Windows filesystems.
    const exactCase = insideRoot && existsSync(file) && statSync(file).isFile()
      && realpathSync.native(file) === realRoot + file.slice(root.length);
    const missing = !exactCase;
    if (missing && options.fallback404 && !extname(url.pathname) && existsSync(join(root, '404.html'))) {
      response.writeHead(404, {'Content-Type': 'text/html; charset=utf-8'});
      createReadStream(join(root, '404.html')).pipe(response);
      return;
    }
    if (missing) {
      response.writeHead(404).end('not found');
      return;
    }
    response.writeHead(200, {'Content-Type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream'});
    createReadStream(file).pipe(response);
  });
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(options.port ?? 0, '127.0.0.1', () => ok({server, port: server.address().port}));
  });
}
