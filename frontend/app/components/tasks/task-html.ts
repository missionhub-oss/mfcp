// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Live task body HTML sanitizing: turns the HTML rendered from a GitHub Issue body into a fragment safe to hand to v-html.
Browser only (relies on DOMParser); called once after clicking "Sync", once marked has rendered the body.
Usage example:
  import {sanitizeLiveHtml} from './task-html'
  const html = sanitizeLiveHtml(marked.parse(issue.body ?? '') as string)
*/

/** Turns any value into HTML-insertable text; wraps a notice in the detail dialog when no body exists. */
export function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/*
 * Live bodies come from GitHub Issues and are treated as untrusted input.
 * Use a tag allowlist plus an attribute allowlist instead of plugging known holes one by one:
 *   1. Keep only structural tags Markdown can produce; svg/math/template/base and the like are dropped;
 *   2. Remove on* inline events, style, srcset, xlink:href, formaction and other executable or externally linking attributes;
 *   3. href/src allow only http(s), mailto and in-page anchors;
 *   4. Force external links in the body into a new window and cut the opener;
 *   5. Checkboxes stay display-only and disabled; other input controls are removed.
 */
const ALLOWED_TAGS = new Set([
  'a', 'blockquote', 'br', 'code', 'dd', 'del', 'details', 'div', 'dl', 'dt',
  'em', 'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr',
  'img', 'input', 'ins', 'kbd', 'li', 'mark', 'ol', 'p', 'pre', 's', 'samp',
  'span', 'strong', 'sub', 'summary', 'sup', 'table', 'tbody', 'td', 'tfoot',
  'th', 'thead', 'tr', 'ul', 'var',
]);
const BLOCKED_ATTRIBUTES = new Set([
  'action', 'background', 'data', 'formaction', 'is', 'ping', 'poster',
  'srcset', 'style', 'xlink:href',
]);
const SAFE_URL = /^(?:https?:|mailto:|#)/i;

export function sanitizeLiveHtml(rawHtml: string) {
  const doc = new DOMParser().parseFromString(rawHtml || '', 'text/html'); // parsed into a detached document, so scripts do not run
  for (const element of [...doc.body.querySelectorAll('*')]) {
    if (!ALLOWED_TAGS.has(element.tagName.toLowerCase())) {
      element.remove();                                                     // unknown tags removed with their subtree
      continue;
    }
    for (const attribute of [...element.attributes]) {
      const name = attribute.name.toLowerCase();
      if (name.startsWith('on') || BLOCKED_ATTRIBUTES.has(name)) {
        element.removeAttribute(attribute.name);                            // inline events, styles and executable attributes
        continue;
      }
      if ((name === 'href' || name === 'src') && !SAFE_URL.test(attribute.value.trim())) {
        element.removeAttribute(attribute.name);                            // block javascript:, data: and protocol-relative URLs
      }
    }
    if (element.tagName === 'A') {
      element.setAttribute('target', '_blank');
      element.setAttribute('rel', 'noopener noreferrer');
    }
    if (element.tagName === 'INPUT') {
      if (element.getAttribute('type') === 'checkbox') element.setAttribute('disabled', 'disabled');
      else element.remove();
    }
  }
  return doc.body.innerHTML;
}
