// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Preview the static output locally: serves pages under the production /mfcp/ path and adds a 404.html fallback.
Usage:
  npm --prefix frontend run preview:static
  PORT=4400 npm --prefix frontend run preview:static
*/

import {resolve} from 'node:path';
import {serveStatic} from './static-server.mjs';

const site = resolve(process.argv[2] ?? '.output/public');
const port = Number(process.env.PORT ?? 4321);
const {port: actual} = await serveStatic(site, {fallback404: true, port});
console.log(`Preview: http://127.0.0.1:${actual}/mfcp/`);
console.log(`Gallery: http://127.0.0.1:${actual}/mfcp/gallery/`);
