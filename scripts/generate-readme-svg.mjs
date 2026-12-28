// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {projects} from '../site/content.mjs';

const CHECK = process.argv.includes('--check');
const OUT_DIR = resolve('images');

const FONT_DISPLAY = "'Space Grotesk', 'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

const THEMES = {
  light: {
    bg: '#F7F7F5',
    surface: '#FFFFFF',
    sunken: '#EFEEEA',
    line: '#E2E2DC',
    lineStrong: '#C8C8C0',
    ink: '#15161A',
    inkMuted: '#5B5C63',
    inkSoft: 'rgba(21,22,26,0.16)',
    inkOrbit: 'rgba(21,22,26,0.22)',
    inkDash: 'rgba(21,22,26,0.15)',
    accent: '#E84C22',
    accentBright: '#FF5A2B',
    accentSoft: '#FFF0EB',
    accentInk: '#FFFFFF',
    gain: '#16A34A',
    info: '#2563EB',
    rail: '#E6E6E0',
    pillBg: '#FFFFFF',
    pillInk: '#26272C',
  },
  dark: {
    bg: '#111215',
    surface: '#17181C',
    sunken: '#1E2026',
    line: '#282A30',
    lineStrong: '#3B3E47',
    ink: '#F5F5F2',
    inkMuted: '#9EA0A8',
    inkSoft: 'rgba(245,245,242,0.14)',
    inkOrbit: 'rgba(245,245,242,0.22)',
    inkDash: 'rgba(245,245,242,0.16)',
    accent: '#FF5628',
    accentBright: '#FF6B42',
    accentSoft: '#2A1813',
    accentInk: '#FFFFFF',
    gain: '#22C55E',
    info: '#60A5FA',
    rail: '#2A2C33',
    pillBg: '#1D1F24',
    pillInk: '#E4E4DF',
  },
};

const COPY = {
  zh: {
    line1: '重塑 AI 时代开源社区的',
    line2: '协作方式与形态',
    cta: '进入 MFCP 官网 ↗',
    tasksTitle: '任务广场',
    tasksCta: '打开任务广场 ↗',
    beginner: '适合新手 L1',
    projectsLabel: '项目',
    groupsLabel: '专题',
    groups: [
      {title: '华科 · RK3568', done: 0.08, claimed: 0.24, featured: true},
      {title: 'zLLM 端侧引擎', done: 0.14, claimed: 0.20, featured: true},
      {title: 'Yocto 中文文档', done: 0.06, claimed: 0.42},
      {title: 'ROCK 5B / RK3588', done: 0.44, claimed: 0.26},
    ],
  },
  en: {
    line1: 'Reshaping Open-Source',
    line2: 'Collaboration for AI Era',
    cta: 'Visit MFCP Website ↗',
    tasksTitle: 'Task Plaza',
    tasksCta: 'Open Task Plaza ↗',
    beginner: 'Beginner L1',
    projectsLabel: 'Projects',
    groupsLabel: 'Tracks',
    groups: [
      {title: 'HUST · RK3568', done: 0.08, claimed: 0.24, featured: true},
      {title: 'zLLM Runtime', done: 0.14, claimed: 0.20, featured: true},
      {title: 'Yocto Docs', done: 0.06, claimed: 0.42},
      {title: 'ROCK 5B / RK3588', done: 0.44, claimed: 0.26},
    ],
  },
};

function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// Official MFCP 64x64 emblem from frontend/public/assets/favicon.svg
function mfcpLogo(x, y, size) {
  const scale = (size / 64).toFixed(4);
  return `<g transform="translate(${x}, ${y}) scale(${scale})">
    <path d="M0 0H50L64 14V25L41 34L35 31L0 39Z" fill="#17181c"/>
    <path d="M0 39L35 31L41 34L64 25V64H0Z" fill="#e84c22"/>
    <path d="M55 0H64V9Z" fill="#e84c22"/>
    <path d="M6 28V6H11.2L16.5 16L21.8 6H27V28H22.4V14.8L16.5 24.8L10.6 14.8V28Z" fill="#e84c22"/>
    <path d="M31.5 29V9H46.5V13.2H36.3V17H44.5V21H36.3V29Z" fill="#e84c22"/>
    <path d="M23 38H37V41.8H27.2V50.2H37V54H23Z" fill="#ffffff"/>
    <path fill-rule="evenodd" clip-rule="evenodd" d="M41.5 41H55L56.5 42.5V50.2L55 51.7H45.7V57H41.5V41ZM45.7 44.6V48.1H52.3V44.6H45.7Z" fill="#ffffff"/>
  </g>`;
}

function cornerTicks(w, h, color) {
  const m = 16;
  const s = 12;
  return [
    `<path d="M ${m} ${m + s} V ${m} H ${m + s}" fill="none" stroke="${color}" stroke-width="1.4"/>`,
    `<path d="M ${w - m - s} ${m} H ${w - m} V ${m + s}" fill="none" stroke="${color}" stroke-width="1.4"/>`,
    `<path d="M ${m} ${h - m - s} V ${h - m} H ${m + s}" fill="none" stroke="${color}" stroke-width="1.4"/>`,
    `<path d="M ${w - m - s} ${h - m} H ${w - m} V ${h - m - s}" fill="none" stroke="${color}" stroke-width="1.4"/>`,
  ].join('\n  ');
}

function renderPortalSvg(lang, themeName) {
  const t = THEMES[themeName];
  const c = COPY[lang];
  const w = 1200;
  const h = 420;
  const cx = 895;
  const cy = 205;
  const titleSize = lang === 'zh' ? 48 : 42;
  const ctaW = lang === 'zh' ? 236 : 264;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="MFCP">
  <defs>
    <radialGradient id="glow-primary" cx="44%" cy="42%" r="54%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="0.34"/>
      <stop offset="48%" stop-color="${t.accent}" stop-opacity="0.11"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow-ember" cx="62%" cy="62%" r="50%">
      <stop offset="0%" stop-color="${t.accentBright}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${t.accentBright}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="slash-grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="0.18"/>
      <stop offset="32%" stop-color="${t.accent}" stop-opacity="1"/>
      <stop offset="100%" stop-color="${t.accentBright}" stop-opacity="1"/>
    </linearGradient>
    <filter id="dot-glow" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="7" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <filter id="cp-shadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="${t.accent}" flood-opacity="0.32"/>
    </filter>
  </defs>

  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="14" fill="${t.bg}" stroke="${t.line}"/>
  ${cornerTicks(w, h, t.lineStrong)}

  <!-- Subtle architectural diagonal accent lines -->
  <line x1="0" y1="360" x2="540" y2="0" stroke="${t.line}" stroke-width="1" opacity="0.65"/>
  <line x1="180" y1="420" x2="720" y2="0" stroke="${t.line}" stroke-width="1" opacity="0.45"/>

  <!-- Left column: Official MFCP logo, monumental two-line headline, and primary CTA -->
  ${mfcpLogo(60, 56, 52)}
  <text x="128" y="92" font-family="${FONT_DISPLAY}" font-size="26" font-weight="800" letter-spacing="1.5" fill="${t.ink}">MFCP</text>

  <text x="60" y="186" font-family="${FONT_DISPLAY}" font-size="${titleSize}" font-weight="800" letter-spacing="-0.8" fill="${t.ink}">${esc(c.line1)}</text>
  <text x="60" y="250" font-family="${FONT_DISPLAY}" font-size="${titleSize}" font-weight="800" letter-spacing="-0.8" fill="${t.accent}">${esc(c.line2)}</text>

  <rect x="60" y="298" width="${ctaW}" height="56" rx="8" fill="${t.accent}"/>
  <text x="${60 + ctaW / 2}" y="333" text-anchor="middle" font-family="${FONT_DISPLAY}" font-size="20" font-weight="700" fill="${t.accentInk}">${esc(c.cta)}</text>

  <!-- Right column: Kinetic staggered MFCP forge artwork (matching HomeHero.vue) -->
  <g>
    <!-- Breathing crimson forge glows -->
    <circle cx="${cx - 18}" cy="${cy - 14}" r="196" fill="url(#glow-primary)">
      <animate attributeName="opacity" values="0.58;1;0.58" dur="5.6s" repeatCount="indefinite"/>
      <animate attributeName="r" values="184;206;184" dur="5.6s" repeatCount="indefinite"/>
    </circle>
    <circle cx="${cx + 34}" cy="${cy + 34}" r="158" fill="url(#glow-ember)">
      <animate attributeName="opacity" values="0.9;0.45;0.9" dur="7.2s" repeatCount="indefinite"/>
      <animate attributeName="r" values="164;146;164" dur="7.2s" repeatCount="indefinite"/>
    </circle>

    <!-- Angled -15deg tension hairline cross axes -->
    <g transform="rotate(-15 ${cx} ${cy})" stroke="${t.inkSoft}" stroke-width="1">
      <line x1="${cx - 210}" y1="${cy}" x2="${cx + 210}" y2="${cy}"/>
      <line x1="${cx}" y1="${cy - 185}" x2="${cx}" y2="${cy + 185}"/>
    </g>

    <!-- Orbit 1: outer ring + glowing orange spark satellite (26s CW) -->
    <g>
      <animateTransform attributeName="transform" type="rotate" from="-15 ${cx} ${cy}" to="345 ${cx} ${cy}" dur="26s" repeatCount="indefinite"/>
      <circle cx="${cx}" cy="${cy}" r="172" fill="none" stroke="${t.inkOrbit}" stroke-width="1.6"/>
      <path d="M ${cx} ${cy - 172} A 172 172 0 0 1 ${cx + 172} ${cy}" fill="none" stroke="${t.accent}" stroke-width="2"/>
      <path d="M ${cx + 172} ${cy} A 172 172 0 0 1 ${cx} ${cy + 172}" fill="none" stroke="${t.accent}" stroke-width="1.6" stroke-opacity="0.56"/>
      <circle cx="${cx}" cy="${cy - 172}" r="5" fill="${t.accent}" filter="url(#dot-glow)"/>
    </g>

    <!-- Orbit 2: middle ring + ink satellite (18s CCW) -->
    <g>
      <animateTransform attributeName="transform" type="rotate" from="345 ${cx} ${cy}" to="-15 ${cx} ${cy}" dur="18s" repeatCount="indefinite"/>
      <path d="M ${cx - 128} ${cy} A 128 128 0 0 1 ${cx} ${cy - 128} A 128 128 0 0 1 ${cx + 128} ${cy}" fill="none" stroke="${t.accent}" stroke-width="1.6" stroke-opacity="0.52"/>
      <circle cx="${cx}" cy="${cy - 128}" r="3.4" fill="${t.ink}"/>
    </g>

    <!-- Orbit 3: inner dashed ring (42s CW) -->
    <g>
      <animateTransform attributeName="transform" type="rotate" from="-15 ${cx} ${cy}" to="345 ${cx} ${cy}" dur="42s" repeatCount="indefinite"/>
      <circle cx="${cx}" cy="${cy}" r="88" fill="none" stroke="${t.inkDash}" stroke-width="1.2" stroke-dasharray="5 6"/>
    </g>

    <!-- Monumental diagonally staggered MF / CP floating typography -->
    <g transform="translate(${cx}, ${cy}) skewY(-8)">
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 5; 4 -8; 0 5" dur="6.2s" repeatCount="indefinite"/>
        <text x="-148" y="-2" font-family="${FONT_DISPLAY}" font-size="146" font-weight="900" letter-spacing="-10" fill="${t.ink}">MF</text>
        <circle cx="88" cy="-86" r="15" fill="${t.accent}" filter="url(#dot-glow)">
          <animate attributeName="r" values="13.5;16.5;13.5" dur="3.2s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.86;1;0.86" dur="3.2s" repeatCount="indefinite"/>
        </circle>
        <text x="-84" y="102" font-family="${FONT_DISPLAY}" font-size="146" font-weight="900" letter-spacing="-10" fill="${t.accent}" filter="url(#cp-shadow)">CP</text>
      </g>
    </g>

    <!-- Bold angled -8deg crimson slash bar -->
    <g transform="rotate(-8 ${cx + 150} ${cy + 148})">
      <rect x="${cx - 140}" y="${cy + 146}" width="300" height="5.5" rx="2.75" fill="url(#slash-grad)">
        <animate attributeName="opacity" values="0.72;1;0.72" dur="4.8s" repeatCount="indefinite"/>
      </rect>
    </g>
  </g>
</svg>
`;
}

function renderTasksSvg(lang, themeName) {
  const t = THEMES[themeName];
  const c = COPY[lang];
  const w = 1200;
  const h = 308;
  const ctaW = lang === 'zh' ? 204 : 218;
  const beginnerW = lang === 'zh' ? 148 : 140;
  const labelOffset = lang === 'zh' ? 124 : 152;

  let pillX = labelOffset;
  const pills = projects.map((project, index) => {
    const label = project.name === 'Yocto Project' ? 'Yocto' : project.name;
    const width = Math.max(92, label.length * 11.5 + 36);
    const active = index === 0;
    const fill = active ? t.ink : t.pillBg;
    const stroke = active ? t.ink : t.line;
    const ink = active ? t.bg : t.pillInk;
    const el = `  <rect x="${pillX}" y="114" width="${width}" height="38" rx="19" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>
  <text x="${pillX + width / 2}" y="139" text-anchor="middle" font-family="${FONT_DISPLAY}" font-size="16" font-weight="600" fill="${ink}">${esc(label)}</text>`;
    pillX += width + 12;
    return el;
  }).join('\n');

  const cardGap = 16;
  const cardsStartX = labelOffset;
  const cardsTotalW = w - 56 - cardsStartX;
  const cardW = Math.floor((cardsTotalW - cardGap * 3) / 4);
  const cardH = 88;
  const cardY = 178;

  const groupCards = c.groups.map((group, index) => {
    const x = cardsStartX + index * (cardW + cardGap);
    const barW = cardW - 36;
    const doneW = Math.round(barW * group.done);
    const claimedW = Math.round(barW * group.claimed);
    const dot = group.featured
      ? `<circle cx="${x + cardW - 22}" cy="${cardY + 26}" r="4.5" fill="${t.accent}">
      <animate attributeName="opacity" values="0.45;1;0.45" dur="3.2s" repeatCount="indefinite"/>
    </circle>`
      : `<circle cx="${x + cardW - 22}" cy="${cardY + 26}" r="3.5" fill="${t.lineStrong}"/>`;

    return `  <g>
    <rect x="${x}" y="${cardY}" width="${cardW}" height="${cardH}" rx="10" fill="${t.surface}" stroke="${group.featured ? t.accent : t.line}" stroke-width="${group.featured ? '1.35' : '1.1'}" stroke-opacity="${group.featured ? '0.68' : '1'}"/>
    <text x="${x + 18}" y="${cardY + 35}" font-family="${FONT_DISPLAY}" font-size="17.5" font-weight="700" fill="${t.ink}">${esc(group.title)}</text>
    ${dot}
    <rect x="${x + 18}" y="${cardY + 60}" width="${barW}" height="7" rx="3.5" fill="${t.rail}"/>
    <rect x="${x + 18}" y="${cardY + 60}" width="${doneW}" height="7" rx="3.5" fill="${t.gain}"/>
    <rect x="${x + 18 + doneW + 2}" y="${cardY + 60}" width="${claimedW}" height="7" rx="3.5" fill="${t.info}"/>
  </g>`;
  }).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(c.tasksTitle)}">
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="14" fill="${t.bg}" stroke="${t.line}"/>
  ${cornerTicks(w, h, t.lineStrong)}

  <!-- Header row: Official MFCP logo, large Task Plaza title, Beginner L1 pill, and primary CTA -->
  ${mfcpLogo(56, 34, 44)}
  <text x="116" y="68" font-family="${FONT_DISPLAY}" font-size="32" font-weight="800" fill="${t.ink}">${esc(c.tasksTitle)}</text>

  <rect x="${w - 56 - ctaW - 14 - beginnerW}" y="38" width="${beginnerW}" height="42" rx="21" fill="${t.accentSoft}" stroke="${t.accent}" stroke-width="1.3"/>
  <text x="${w - 56 - ctaW - 14 - beginnerW / 2}" y="65" text-anchor="middle" font-family="${FONT_DISPLAY}" font-size="16" font-weight="700" fill="${t.accent}">${esc(c.beginner)}</text>

  <rect x="${w - 56 - ctaW}" y="34" width="${ctaW}" height="50" rx="8" fill="${t.accent}"/>
  <text x="${w - 56 - ctaW / 2}" y="66" text-anchor="middle" font-family="${FONT_DISPLAY}" font-size="18" font-weight="700" fill="${t.accentInk}">${esc(c.tasksCta)}</text>

  <line x1="56" y1="96" x2="${w - 56}" y2="96" stroke="${t.line}" stroke-width="1"/>

  <!-- Row 1: Projects -->
  <text x="56" y="139" font-family="${FONT_DISPLAY}" font-size="16.5" font-weight="700" fill="${t.inkMuted}">${esc(c.projectsLabel)}</text>
${pills}

  <!-- Row 2: Featured Tracks / Groups -->
  <text x="56" y="${cardY + 35}" font-family="${FONT_DISPLAY}" font-size="16.5" font-weight="700" fill="${t.inkMuted}">${esc(c.groupsLabel)}</text>
${groupCards}
</svg>
`;
}

const outputs = [];
for (const lang of ['zh', 'en']) {
  for (const theme of ['light', 'dark']) {
    outputs.push({
      path: resolve(OUT_DIR, `readme-portal-${lang}-${theme}.svg`),
      content: renderPortalSvg(lang, theme),
    });
    outputs.push({
      path: resolve(OUT_DIR, `readme-tasks-${lang}-${theme}.svg`),
      content: renderTasksSvg(lang, theme),
    });
  }
}

if (CHECK) {
  for (const item of outputs) {
    const existing = await readFile(item.path, 'utf8').catch(() => null);
    if (existing !== item.content) {
      throw new Error(`Out-of-date SVG: ${item.path}. Run: npm run generate:readme-svg`);
    }
  }
  console.log(`Verified ${outputs.length} generated README SVGs.`);
} else {
  await mkdir(OUT_DIR, {recursive: true});
  for (const item of outputs) {
    await writeFile(item.path, item.content, 'utf8');
  }
  console.log(`Generated ${outputs.length} README SVGs in images/.`);
}
