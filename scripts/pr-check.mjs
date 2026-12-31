// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import {pathToFileURL} from 'node:url';
import {createClient} from './membership.mjs';
import {verifyIntegrity} from './lib/integrity.mjs';

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const number = Number(process.env.PR_NUMBER);
  if (!Number.isSafeInteger(number) || number <= 0) throw new Error('A valid PR number is required.');
  const client = createClient(process.env.GITHUB_TOKEN, process.env.GITHUB_REPOSITORY);
  const result = await verifyIntegrity(client, number);
  console.log(JSON.stringify(result, null, 2));
}
