// SPDX-FileCopyrightText: Copyright (c) 2026 MissionHub Open Source Community
// SPDX-License-Identifier: Apache-2.0

// Zero-dependency standalone ES module runtime for a 3D perspective-room MissionHub-chan pet.
// Designed for 1-point perspective 3D halls/stages: kneels on the floor plane, roams across
// trapezoidal floor bounds with perspective depth scaling, projects drags onto angled side walls,
// and bounces elastically off the 3D walls and ceiling.
//
// Usage:
//   import { createMissionHubRoomPet } from './missionhub-room-pet.mjs';
//   const pet = createMissionHubRoomPet(viewportEl, {
//     variant: 'endfield',
//     atlasUrl: '../endfield/atlas/pet-sprites.webp',
//     perspective: 760,
//     backZ: 380,
//     originYRatio: 0.41,
//   });
//   pet.setAriaLabel('MissionHub-chan');
//   pet.destroy();

import { PET_FRAMES, PET_VARIANTS } from './missionhub-pet.mjs';

export { PET_FRAMES, PET_VARIANTS };

const CELL = 256;
const COLS = 5;
const WALK_SEQ = ['walk1', 'walk_pass1', 'walk2', 'walk_pass2'];
const GRAVITY = 1580;
const STYLE_ID = 'missionhub-room-pet-runtime-style';
const DEFAULT_ARIA_LABEL = 'MissionHub-chan Room Pet';

const stylesByDocument = new WeakMap();
const STYLES = `
.mh-room-pet-layer {
  position: absolute;
  inset: 0;
  z-index: var(--mh-room-pet-z-index, 4);
  pointer-events: none;
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
}
.mh-room-pet-layer.is-dragging {
  z-index: calc(var(--mh-room-pet-z-index, 4) + 4);
}
.mh-room-pet__shadow {
  position: absolute;
  top: 0;
  left: 0;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(16, 18, 24, 0.44) 0%, rgba(16, 18, 24, 0.14) 55%, transparent 74%);
  transform-origin: center center;
  will-change: transform, opacity;
  pointer-events: none;
}
.mh-room-pet__mover {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  will-change: transform;
  pointer-events: none;
}
.mh-room-pet__body {
  pointer-events: auto;
  position: relative;
  padding: 0;
  border: 0;
  background: transparent;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  cursor: grab;
  touch-action: none;
  transform-origin: center bottom;
  will-change: transform;
}
.mh-room-pet__body:focus-visible {
  outline: 2px solid var(--mh-room-pet-accent, #E84C22);
  outline-offset: 6px;
  border-radius: 16px;
}
.mh-room-pet-layer.is-dragging .mh-room-pet__body {
  cursor: grabbing;
}
.mh-room-pet__canvas {
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
  filter: drop-shadow(0 6px 12px rgba(17, 17, 17, 0.24));
  transition: filter 180ms ease-out;
}
.mh-room-pet__body:hover .mh-room-pet__canvas {
  filter:
    drop-shadow(0 6px 12px rgba(17, 17, 17, 0.24))
    drop-shadow(0 4px 10px color-mix(in srgb, var(--mh-room-pet-accent, #E84C22) 30%, transparent));
}
.mh-room-pet__fx {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: visible;
  z-index: 3;
}
.mh-room-pet__spark {
  position: absolute;
  font-size: 15px;
  font-weight: 700;
  line-height: 1;
  color: var(--spark-color, #E84C22);
  text-shadow: 0 1px 2px rgba(17, 17, 17, 0.35), 0 2px 6px rgba(255, 255, 255, 0.85);
  pointer-events: none;
  animation: mh-room-pet-spark-fly 780ms cubic-bezier(0.2, 0.7, 0.2, 1) forwards;
}
@keyframes mh-room-pet-spark-fly {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(0.45); }
  22% { opacity: 1; transform: translate(-50%, -50%) scale(1.15); }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) rotate(var(--rot)) scale(0.82); }
}
`;

function acquireStyles(doc) {
  let entry = stylesByDocument.get(doc);
  if (!entry) {
    let styleEl = doc.getElementById(STYLE_ID);
    const owned = !styleEl;
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.id = STYLE_ID;
      styleEl.textContent = STYLES;
      (doc.head || doc.documentElement).appendChild(styleEl);
    }
    entry = { count: 0, styleEl, owned };
    stylesByDocument.set(doc, entry);
  }
  entry.count += 1;
  return () => {
    entry.count -= 1;
    if (entry.count <= 0) {
      if (entry.owned) entry.styleEl.remove();
      stylesByDocument.delete(doc);
    }
  };
}

function resolveVariantKey(variant) {
  return variant && Object.prototype.hasOwnProperty.call(PET_VARIANTS, variant)
    ? variant
    : 'endfield';
}

export function createMissionHubRoomPet(container, options = {}) {
  if (!container || typeof window === 'undefined') {
    throw new Error('createMissionHubRoomPet requires a browser container element.');
  }

  const doc = container.ownerDocument || document;
  const win = doc.defaultView || window;
  const releaseStyles = acquireStyles(doc);

  const perspective = Number.isFinite(options.perspective) ? options.perspective : 760;
  const backZ = Number.isFinite(options.backZ) ? options.backZ : 380;
  const perspectiveScale = perspective / (perspective + backZ);
  const originYRatio = Number.isFinite(options.originYRatio) ? options.originYRatio : 0.41;
  const desktopSize = Number.isFinite(options.size) ? options.size : 134;
  const mobileSize = Number.isFinite(options.mobileSize) ? options.mobileSize : 96;
  const mobileBreakpoint = Number.isFinite(options.mobileBreakpoint) ? options.mobileBreakpoint : 860;
  const contained = Boolean(options.contained);

  let variantKey = resolveVariantKey(options.variant);
  let preset = PET_VARIANTS[variantKey];

  const layer = doc.createElement('div');
  layer.className = 'mh-room-pet-layer';
  if (Number.isFinite(options.zIndex)) {
    layer.style.setProperty('--mh-room-pet-z-index', String(options.zIndex));
  }
  layer.style.setProperty('--mh-room-pet-accent', preset.accentColor);

  const shadow = doc.createElement('div');
  shadow.className = 'mh-room-pet__shadow';
  shadow.setAttribute('aria-hidden', 'true');

  const mover = doc.createElement('div');
  mover.className = 'mh-room-pet__mover';

  const fxLayer = doc.createElement('div');
  fxLayer.className = 'mh-room-pet__fx';
  fxLayer.setAttribute('aria-hidden', 'true');

  const body = doc.createElement('button');
  body.type = 'button';
  body.className = 'mh-room-pet__body';

  const canvas = doc.createElement('canvas');
  canvas.className = 'mh-room-pet__canvas';
  canvas.width = CELL;
  canvas.height = CELL;
  canvas.setAttribute('aria-hidden', 'true');

  body.appendChild(canvas);
  mover.appendChild(fxLayer);
  mover.appendChild(body);
  layer.appendChild(shadow);
  layer.appendChild(mover);
  container.appendChild(layer);

  const ctx = canvas.getContext('2d');
  const reducedMotion = win.matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = win.matchMedia(`(max-width: ${mobileBreakpoint}px)`);

  const setAriaLabel = label => {
    const text = typeof label === 'string' && label.trim() ? label.trim() : DEFAULT_ARIA_LABEL;
    layer.setAttribute('aria-label', text);
    body.setAttribute('aria-label', text);
  };
  setAriaLabel(options.ariaLabel);

  let width = layer.clientWidth || container.clientWidth || 1280;
  let height = layer.clientHeight || container.clientHeight || 720;

  const isFlatMobile = () => narrow.matches || contained;

  const roomMetrics = () => {
    if (isFlatMobile()) {
      const floorFront = Math.max(120, height - 10);
      const floorBack = Math.max(96, height - 48);
      return { backLeft: 14, backTop: 8, floorBack, floorFront };
    }
    const backLeft = 0.5 * width * (1 - perspectiveScale);
    const backTop = originYRatio * height * (1 - perspectiveScale);
    const backBottom = (originYRatio + (1 - originYRatio) * perspectiveScale) * height;
    return {
      backLeft,
      backTop,
      floorBack: backBottom + 10,
      floorFront: Math.max(backBottom + 26, height - 14),
    };
  };

  const depthForFootY = footY => {
    const m = roomMetrics();
    const span = Math.max(1, m.floorFront - m.floorBack);
    return Math.max(0, Math.min(1, (m.floorFront - footY) / span));
  };

  const footYForDepth = t => {
    const m = roomMetrics();
    return m.floorFront - Math.max(0, Math.min(1, t)) * (m.floorFront - m.floorBack);
  };

  const baseSize = () => (narrow.matches ? mobileSize : desktopSize);
  const scaleForDepth = t => (isFlatMobile() ? 1 : 1 - 0.24 * Math.max(0, Math.min(1, t)));

  const wallBoundsAtDepth = (t, spriteSize) => {
    const m = roomMetrics();
    const clampedT = Math.max(0, Math.min(1, t));
    const inset = isFlatMobile() ? 8 : m.backLeft * clampedT + 8;
    const minX = inset;
    const maxX = Math.max(minX, width - inset - spriteSize);
    return { minX, maxX };
  };

  const ceilingAtDepth = t => {
    const m = roomMetrics();
    return isFlatMobile() ? 8 : m.backTop * Math.max(0, Math.min(1, t)) + 10;
  };

  // Sprite atlas loading
  let atlas = null;
  let pendingImage = null;
  let lastDrawn = -1;
  let currentFrame = options.initialPose === 'idle' ? 'idle' : 'sleep';

  const drawFrame = name => {
    currentFrame = name;
    layer.dataset.pose = name;
    const idx = PET_FRAMES[name] ?? 0;
    if (!atlas || !ctx || idx === lastDrawn) return;
    lastDrawn = idx;
    const col = idx % COLS;
    const row = Math.floor(idx / COLS);
    ctx.clearRect(0, 0, CELL, CELL);
    ctx.drawImage(atlas, col * CELL, row * CELL, CELL, CELL, 0, 0, CELL, CELL);
  };

  const cancelAtlasLoad = () => {
    if (pendingImage) {
      pendingImage.onload = null;
      pendingImage = null;
    }
  };

  const setVariant = (nextVariant, overrides = {}) => {
    variantKey = resolveVariantKey(nextVariant);
    preset = PET_VARIANTS[variantKey];
    layer.dataset.variant = variantKey;
    layer.style.setProperty('--mh-room-pet-accent', overrides.accentColor || preset.accentColor);
    const url = overrides.atlasUrl || preset.atlasUrl;
    cancelAtlasLoad();
    const image = new win.Image();
    pendingImage = image;
    image.onload = () => {
      if (destroyed || pendingImage !== image) return;
      pendingImage = null;
      atlas = image;
      lastDrawn = -1;
      drawFrame(currentFrame);
    };
    image.src = url;
  };

  // Physics state in room coordinates
  let floorT = Number.isFinite(options.initialDepth) ? Math.max(0, Math.min(1, options.initialDepth)) : 0.42;
  let size = baseSize() * scaleForDepth(floorT);
  const initialWalls = wallBoundsAtDepth(floorT, size);
  let x = Math.min(initialWalls.maxX, Math.max(initialWalls.minX, width * 0.72 - size * 0.5));
  let jumpY = 0;
  let vx = 0;
  let vy = 0;
  let facing = -1;

  let state = options.initialPose === 'idle' ? 'idle' : 'kneel';
  let stateStartedAt = performance.now();
  let stateUntil = stateStartedAt + 5600;
  let nextAiAt = stateStartedAt + 5600;
  let lastInteractAt = stateStartedAt;
  let nextBlinkAt = stateStartedAt + 2600;
  let blinkUntil = 0;
  let hoverWaveCooldown = 0;
  let fxPulseAt = stateStartedAt + 1800;

  let walkTargetX = x;
  let walkTargetT = floorT;
  let walkPhase = 0;
  let spinDeg = 0;
  let spinSpeed = 0;
  let tiltDeg = 0;
  let targetTiltDeg = 0;
  let scaleX = 1;
  let scaleY = 1;
  let targetScaleX = 1;
  let targetScaleY = 1;
  let pendingJump = null;
  let landEmote = 'happy';
  let queuedHop = false;
  let strikeSparked = false;
  let actionIndex = 0;
  let rapidClicks = 0;
  let rapidTimer = 0;
  let emoteKind = 'happy';

  const pointer = { x: -9999, y: -9999, active: false, lastMove: 0 };
  let patLastX = null;
  let patDir = 0;
  let patFlips = 0;
  let patResetTimer = 0;
  let patCooldownUntil = 0;

  let pointerDown = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragOriginX = 0;
  let dragOriginScreenFootY = 0;
  let lastDragClientX = 0;
  let lastDragClientY = 0;
  let lastDragTime = 0;
  let dragVx = 0;
  let dragVy = 0;

  let visible = true;
  let rafId = 0;
  let lastNow = 0;
  let destroyed = false;
  const fxTimers = new Set();

  const clampFloorX = (val, t = floorT) => {
    const s = baseSize() * scaleForDepth(t);
    const { minX, maxX } = wallBoundsAtDepth(t, s);
    return Math.min(maxX, Math.max(minX, val));
  };

  const maxJumpAtDepth = (t, spriteSize) => {
    const footY = footYForDepth(t);
    const ceilingY = ceilingAtDepth(t);
    return Math.max(0, footY - ceilingY - spriteSize);
  };

  const triggerSquash = (sx, sy) => {
    scaleX = sx;
    scaleY = sy;
  };

  const spawnFx = (symbols, count = 4, offsetY) => {
    if (!symbols || !symbols.length || reducedMotion.matches) return;
    const baseY = offsetY ?? -Math.round(size * 0.56);
    for (let i = 0; i < count; i++) {
      const node = doc.createElement('span');
      node.className = 'mh-room-pet__spark';
      node.textContent = symbols[i % symbols.length] ?? '✦';
      node.style.setProperty('--spark-color', preset.fxPalette[i % preset.fxPalette.length] ?? '#E84C22');
      const spread = (i - (count - 1) / 2) * 18 + (Math.random() - 0.5) * 10;
      node.style.left = `calc(50% + ${spread.toFixed(1)}px)`;
      node.style.top = `${baseY + (Math.random() - 0.5) * 10}px`;
      node.style.setProperty('--dx', `${((Math.random() - 0.5) * 44).toFixed(1)}px`);
      node.style.setProperty('--dy', `${(-36 - Math.random() * 24).toFixed(1)}px`);
      node.style.setProperty('--rot', `${((Math.random() - 0.5) * 28).toFixed(1)}deg`);
      fxLayer.appendChild(node);
      const timer = win.setTimeout(() => {
        fxTimers.delete(timer);
        node.remove();
      }, 820);
      fxTimers.add(timer);
    }
  };

  const enterKneel = (now, durationMin = 6500, durationMax = 11500) => {
    state = 'kneel';
    stateStartedAt = now;
    stateUntil = now + durationMin + Math.random() * (durationMax - durationMin);
    vx = 0;
    vy = 0;
    jumpY = 0;
    spinDeg = 0;
    spinSpeed = 0;
    targetTiltDeg = 0;
    queuedHop = false;
    pendingJump = null;
    drawFrame('sleep');
    triggerSquash(1.1, 0.9);
    fxPulseAt = now + 2200;
  };

  const enterIdle = (now, delayMin = 2600, delayMax = 5200) => {
    state = 'idle';
    stateStartedAt = now;
    vx = 0;
    vy = 0;
    jumpY = 0;
    spinDeg = 0;
    spinSpeed = 0;
    targetTiltDeg = 0;
    queuedHop = false;
    pendingJump = null;
    drawFrame('idle');
    nextAiAt = now + delayMin + Math.random() * (delayMax - delayMin);
  };

  const enterEmote = (kind, durationMs, now) => {
    state = 'emote';
    emoteKind = kind;
    stateStartedAt = now;
    stateUntil = now + durationMs;
    vx = 0;
    drawFrame(kind === 'wave' ? 'idle_wave' : 'happy');
  };

  const startJumpArc = (now, jumpVy, horizontalVx = 0, withSpin = false, onLand = 'happy', skipCrouch = false) => {
    landEmote = onLand;
    if (skipCrouch) {
      state = 'jump';
      stateStartedAt = now;
      vy = jumpVy;
      vx = horizontalVx;
      spinDeg = 0;
      spinSpeed = withSpin ? (facing < 0 ? -780 : 780) : 0;
      drawFrame('jump');
      triggerSquash(0.84, 1.18);
      return;
    }
    state = 'crouch_takeoff';
    stateStartedAt = now;
    stateUntil = now + 85;
    pendingJump = { jumpVy, horizontalVx, withSpin };
    drawFrame('crouch');
    triggerSquash(1.16, 0.84);
  };

  const startKendoStrike = (now, lungeVx = 0) => {
    state = 'strike';
    stateStartedAt = now;
    stateUntil = now + 780;
    vx = lungeVx;
    strikeSparked = false;
    drawFrame('swing_windup');
    triggerSquash(1.08, 0.92);
  };

  const pickFloorStroll = now => {
    const nextT = isFlatMobile() ? 0.45 : 0.14 + Math.random() * 0.72;
    const targetSize = baseSize() * scaleForDepth(nextT);
    const { minX, maxX } = wallBoundsAtDepth(nextT, targetSize);
    const span = Math.max(80, (maxX - minX) * 0.45);
    const proposedX = x + (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * span);
    walkTargetT = nextT;
    walkTargetX = Math.min(maxX, Math.max(minX, proposedX));
    facing = walkTargetX >= x ? 1 : -1;
    walkPhase = 0;
    state = 'stroll';
    stateStartedAt = now;
  };

  const performClick = now => {
    lastInteractAt = now;
    rapidClicks += 1;
    win.clearTimeout(rapidTimer);
    rapidTimer = win.setTimeout(() => {
      rapidClicks = 0;
    }, 2200);

    if (reducedMotion.matches) {
      const order = ['sleep', 'idle', 'idle_wave', 'curious', 'happy', 'swing'];
      drawFrame(order[(order.indexOf(currentFrame) + 1) % order.length] ?? 'sleep');
      return;
    }

    if (state === 'kneel') {
      startJumpArc(now, 390, 0, false, 'wave', true);
      spawnFx(preset.fxSymbols.wake, 4);
      return;
    }

    if (rapidClicks >= 5) {
      rapidClicks = 0;
      queuedHop = false;
      startJumpArc(now, 640, (Math.random() - 0.5) * 260, false, 'strike', true);
      drawFrame('dangling');
      spawnFx(preset.fxSymbols.combo, 6);
      return;
    }

    const step = actionIndex % 5;
    actionIndex += 1;
    queuedHop = false;

    if (step === 0) {
      startJumpArc(now, 520, 0, false, 'happy', false);
      spawnFx(preset.fxSymbols.click, 5);
    } else if (step === 1) {
      facing = x > width * 0.62 ? -1 : 1;
      startKendoStrike(now, facing * 210);
    } else if (step === 2) {
      startJumpArc(now, 540, facing * 95, true, 'wave', false);
      spawnFx(preset.fxSymbols.spin, 5);
    } else if (step === 3) {
      queuedHop = true;
      startJumpArc(now, 360, facing * 30, false, 'happy', false);
      spawnFx(preset.fxSymbols.pat, 5);
    } else {
      enterKneel(now, 8000, 12000);
      spawnFx(['✦', '◆'], 3);
    }
  };

  // Pointer interactions
  const onWindowPointerMove = event => {
    if (event.pointerType !== 'mouse') return;
    const rect = layer.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.active = pointer.x >= 0 && pointer.x <= width && pointer.y >= 0 && pointer.y <= height;
    pointer.lastMove = performance.now();
  };

  const onBodyEnter = event => {
    if (event.pointerType !== 'mouse' || pointerDown || reducedMotion.matches) return;
    const now = performance.now();
    if (state === 'idle' && now > hoverWaveCooldown) {
      hoverWaveCooldown = now + 4500;
      lastInteractAt = now;
      enterEmote('wave', 1200, now);
      spawnFx(preset.fxSymbols.wave, 2);
    }
  };

  const onBodyMove = event => {
    if (pointerDown) {
      const dx = event.clientX - dragStartX;
      const dy = event.clientY - dragStartY;
      const now = performance.now();
      if (!dragMoved && Math.hypot(dx, dy) > 6) {
        dragMoved = true;
        state = 'drag';
        stateStartedAt = now;
        queuedHop = false;
        pendingJump = null;
        lastInteractAt = now;
        layer.classList.add('is-dragging');
        drawFrame('dangling');
        triggerSquash(0.9, 1.12);
      }
      if (!dragMoved) return;

      const dt = Math.max(0.008, (now - lastDragTime) / 1000);
      const stepX = event.clientX - lastDragClientX;
      const stepY = event.clientY - lastDragClientY;
      dragVx = dragVx * 0.55 + (stepX / dt) * 0.45;
      dragVy = dragVy * 0.55 + (-stepY / dt) * 0.45;
      lastDragClientX = event.clientX;
      lastDragClientY = event.clientY;
      lastDragTime = now;

      const m = roomMetrics();
      const targetScreenFootY = dragOriginScreenFootY + dy;
      const desiredX = dragOriginX + dx;

      if (targetScreenFootY >= m.floorBack) {
        const clampedFootY = Math.min(m.floorFront, Math.max(m.floorBack, targetScreenFootY));
        floorT = depthForFootY(clampedFootY);
        size = baseSize() * scaleForDepth(floorT);
        jumpY = 0;
        x = clampFloorX(desiredX, floorT);
      } else {
        if (!isFlatMobile() && m.backLeft > 1) {
          const base = baseSize();
          const leftWallLimit = m.backLeft + 8;
          const rightWallBackX = width - m.backLeft - 8 - base * scaleForDepth(1);
          if (desiredX < leftWallLimit) {
            floorT = Math.max(0, Math.min(1, (desiredX - 8) / m.backLeft));
          } else if (desiredX > rightWallBackX) {
            const denom = Math.max(1, m.backLeft - 0.24 * base);
            floorT = Math.max(0, Math.min(1, (width - 8 - desiredX - base) / denom));
          }
        }
        size = baseSize() * scaleForDepth(floorT);
        const maxY = maxJumpAtDepth(floorT, size);
        const footBase = footYForDepth(floorT);
        jumpY = Math.min(maxY, Math.max(0, footBase - targetScreenFootY));
        x = clampFloorX(desiredX, floorT);
      }

      if (Math.abs(stepX) > 1.5) facing = stepX > 0 ? 1 : -1;
      targetTiltDeg = Math.max(-24, Math.min(24, -dragVx * 0.022));
      return;
    }

    if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
    const rect = body.getBoundingClientRect();
    const relY = (event.clientY - rect.top) / Math.max(1, rect.height);
    if (relY > 0.55) return;

    const now = performance.now();
    if (now < patCooldownUntil) return;
    if (patLastX !== null) {
      const delta = event.clientX - patLastX;
      if (Math.abs(delta) >= 6) {
        const dir = delta > 0 ? 1 : -1;
        if (patDir !== 0 && dir !== patDir) {
          patFlips += 1;
          win.clearTimeout(patResetTimer);
          patResetTimer = win.setTimeout(() => {
            patFlips = 0;
            patDir = 0;
          }, 1100);
          if (patFlips >= 3) {
            patFlips = 0;
            patDir = 0;
            patCooldownUntil = now + 1800;
            lastInteractAt = now;
            triggerSquash(1.18, 0.84);
            enterEmote('happy', 1900, now);
            spawnFx(preset.fxSymbols.pat, 6);
          }
        }
        patDir = dir;
        patLastX = event.clientX;
      }
    } else {
      patLastX = event.clientX;
    }
  };

  const onBodyLeave = () => {
    patLastX = null;
    patDir = 0;
    patFlips = 0;
  };

  const onBodyDown = event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    pointerDown = true;
    dragMoved = false;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragOriginX = x;
    dragOriginScreenFootY = footYForDepth(floorT) - jumpY;
    lastDragClientX = event.clientX;
    lastDragClientY = event.clientY;
    lastDragTime = performance.now();
    dragVx = 0;
    dragVy = 0;
    body.setPointerCapture?.(event.pointerId);
  };

  const onBodyUp = event => {
    if (!pointerDown) return;
    pointerDown = false;
    if (event.pointerId != null) {
      try {
        body.releasePointerCapture?.(event.pointerId);
      } catch {
        // Ignore capture release errors
      }
    }
    if (!dragMoved) return;

    layer.classList.remove('is-dragging');
    const now = performance.now();
    lastInteractAt = now;
    targetTiltDeg = 0;

    if (jumpY > 4 && !reducedMotion.matches) {
      state = 'fall';
      stateStartedAt = now;
      vx = Math.max(-720, Math.min(720, dragVx * 0.5));
      vy = Math.max(-240, Math.min(760, dragVy * 0.45));
      landEmote = 'happy';
      drawFrame(vy > 140 ? 'jump' : 'fall');
    } else {
      jumpY = 0;
      state = 'crouch_land';
      stateStartedAt = now;
      stateUntil = now + 95;
      landEmote = 'happy';
      drawFrame('crouch');
      triggerSquash(1.18, 0.84);
      spawnFx(preset.fxSymbols.land, 4);
    }
  };

  const onBodyClick = () => {
    if (dragMoved) {
      dragMoved = false;
      return;
    }
    performClick(performance.now());
  };

  const onBodyKeyDown = event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      performClick(performance.now());
    }
  };

  const syncSize = () => {
    width = layer.clientWidth || container.clientWidth || win.innerWidth;
    height = layer.clientHeight || container.clientHeight || 640;
    size = baseSize() * scaleForDepth(floorT);
    x = clampFloorX(x, floorT);
    walkTargetX = clampFloorX(walkTargetX, walkTargetT);
    jumpY = Math.min(jumpY, maxJumpAtDepth(floorT, size));
  };

  const renderTransform = () => {
    size = baseSize() * scaleForDepth(floorT);
    const footY = footYForDepth(floorT);
    const topBase = footY - size;

    mover.style.width = `${size.toFixed(1)}px`;
    mover.style.height = `${size.toFixed(1)}px`;
    body.style.width = `${size.toFixed(1)}px`;
    body.style.height = `${size.toFixed(1)}px`;

    const shadowW = size * 0.72;
    const shadowH = Math.max(8, size * 0.12);
    shadow.style.width = `${shadowW.toFixed(1)}px`;
    shadow.style.height = `${shadowH.toFixed(1)}px`;

    const flip = -facing;
    mover.style.transform = `translate3d(${x.toFixed(1)}px, ${(topBase - jumpY).toFixed(1)}px, 0)`;
    body.style.transform = `rotate(${(tiltDeg + spinDeg).toFixed(1)}deg) scale(${(scaleX * flip).toFixed(3)}, ${scaleY.toFixed(3)})`;

    const heightRatio = Math.max(0.32, 1 - jumpY / 340);
    const shadowX = x + (size - shadowW) * 0.5;
    const shadowY = footY - shadowH * 0.52;
    shadow.style.transform = `translate3d(${shadowX.toFixed(1)}px, ${shadowY.toFixed(1)}px, 0) scaleX(${heightRatio.toFixed(3)}) scaleY(${(0.75 + heightRatio * 0.25).toFixed(3)})`;
    shadow.style.opacity = (0.16 + heightRatio * 0.3).toFixed(3);
  };

  const tick = now => {
    if (destroyed) return;
    const dt = lastNow ? Math.min(0.045, (now - lastNow) / 1000) : 0.016;
    lastNow = now;

    if (!reducedMotion.matches) {
      const m = roomMetrics();
      const footY = footYForDepth(floorT);
      const petCenterX = x + size * 0.5;
      const petCenterY = footY - size * 0.5 - jumpY;
      const pointerInFloorBand =
        pointer.active &&
        now - pointer.lastMove < 1800 &&
        pointer.y >= m.floorBack - 60 &&
        pointer.y <= height;
      const pointerDx = pointer.x - petCenterX;
      const pointerDist = Math.hypot(pointerDx, pointer.y - petCenterY);

      if (state === 'kneel') {
        const elapsed = now - stateStartedAt;
        drawFrame(Math.floor(elapsed / 1200) % 2 === 0 ? 'sleep' : 'sleep2');
        jumpY = 0;
        targetTiltDeg = Math.sin(now * 0.0018) * 1.4;
        targetScaleX = 1 + Math.sin(now * 0.0024) * 0.015;
        targetScaleY = 1 - Math.sin(now * 0.0024) * 0.018;
        if (now >= fxPulseAt) {
          fxPulseAt = now + 3200;
          spawnFx(['✦'], 1, -Math.round(size * 0.55));
        }
        if (now >= stateUntil) {
          enterIdle(now, 1400, 2600);
        }
      } else if (state === 'idle') {
        vx *= Math.pow(0.001, dt);
        if (pointerInFloorBand && pointerDist < 300) {
          facing = pointerDx >= 0 ? 1 : -1;
          targetTiltDeg = Math.max(-5.5, Math.min(5.5, pointerDx * 0.018));
          if (pointerDist > 110 && pointerDist < 260) {
            state = 'follow';
            walkPhase = 0;
          } else {
            drawFrame('curious');
          }
        } else {
          targetTiltDeg = 0;
          if (now >= nextBlinkAt) {
            blinkUntil = now + 135;
            nextBlinkAt = now + (Math.random() < 0.22 ? 320 : 2800 + Math.random() * 3200);
          }
          drawFrame(now < blinkUntil ? 'idle_blink' : 'idle');
        }

        targetScaleX = 1 + Math.sin(now * 0.0032) * 0.014;
        targetScaleY = 1 - Math.sin(now * 0.0032) * 0.018;

        if (now >= nextAiAt && state === 'idle') {
          const roll = Math.random();
          if (roll < 0.45) {
            pickFloorStroll(now);
          } else if (roll < 0.72) {
            enterKneel(now, 7000, 12000);
          } else if (roll < 0.9) {
            startKendoStrike(now, facing * 95);
          } else {
            enterEmote('wave', 1400, now);
            spawnFx(preset.fxSymbols.wave, 2);
          }
        }
      } else if (state === 'stroll' || state === 'follow') {
        let destX = walkTargetX;
        let destT = walkTargetT;
        let maxSpeed = 104;

        if (state === 'follow') {
          if (!pointerInFloorBand || pointerDist > 340) {
            enterIdle(now, 2200, 4200);
          } else {
            destT = depthForFootY(Math.min(m.floorFront, Math.max(m.floorBack, pointer.y)));
            destX = clampFloorX(pointer.x - size * 0.5 - Math.sign(pointerDx || 1) * 76, destT);
            maxSpeed = 148;
          }
        }

        if (state === 'stroll' || state === 'follow') {
          const destFootY = footYForDepth(destT);
          const curFootY = footYForDepth(floorT);
          const dx = destX - x;
          const dyFloor = destFootY - curFootY;
          const dist = Math.hypot(dx, dyFloor);

          if (dist <= 7) {
            vx = 0;
            jumpY = 0;
            if (state === 'follow') {
              facing = pointerDx >= 0 ? 1 : -1;
              enterEmote('happy', 1350, now);
              spawnFx(preset.fxSymbols.wake, 2);
            } else if (Math.random() < 0.35) {
              enterKneel(now, 6500, 11000);
            } else {
              enterIdle(now, 2400, 5000);
            }
          } else {
            if (Math.abs(dx) > 4) facing = dx >= 0 ? 1 : -1;
            const brake = Math.min(1, dist / 46);
            const speed = maxSpeed * Math.max(0.32, brake);
            const desiredVx = (dx / dist) * speed;
            const desiredVyFloor = (dyFloor / dist) * speed;
            vx += (desiredVx - vx) * Math.min(1, dt * 11);
            const nextFootY = Math.min(m.floorFront, Math.max(m.floorBack, curFootY + desiredVyFloor * dt));
            floorT = depthForFootY(nextFootY);
            x = clampFloorX(x + vx * dt, floorT);
            walkPhase += speed * dt * 0.082;
            drawFrame(WALK_SEQ[Math.floor(walkPhase) % WALK_SEQ.length] ?? 'walk1');
            jumpY = Math.abs(Math.sin(walkPhase * Math.PI * 0.5)) * 5;
            targetTiltDeg = (vx / maxSpeed) * 4.5 + Math.sin(walkPhase * Math.PI) * 1.6;
            targetScaleX = 1.015;
            targetScaleY = 0.985;
          }
        }
      } else if (state === 'crouch_takeoff') {
        jumpY = 0;
        targetTiltDeg = 0;
        targetScaleX = 1.12;
        targetScaleY = 0.88;
        if (now >= stateUntil && pendingJump) {
          const { jumpVy, horizontalVx, withSpin } = pendingJump;
          pendingJump = null;
          startJumpArc(now, jumpVy, horizontalVx, withSpin, landEmote, true);
        }
      } else if (state === 'crouch_land') {
        jumpY = 0;
        vx = 0;
        targetTiltDeg = 0;
        targetScaleX = 1.1;
        targetScaleY = 0.9;
        if (now >= stateUntil) {
          if (queuedHop) {
            queuedHop = false;
            facing = -facing;
            startJumpArc(now, 365, facing * 26, false, 'happy', true);
            spawnFx(preset.fxSymbols.land, 3);
          } else if (landEmote === 'strike') {
            startKendoStrike(now, facing * 130);
          } else {
            enterEmote(landEmote, 1350, now);
          }
        }
      } else if (state === 'strike') {
        const elapsed = now - stateStartedAt;
        if (elapsed < 135) {
          drawFrame('swing_windup');
          targetTiltDeg = -facing * 4;
          targetScaleX = 1.04;
          targetScaleY = 0.96;
        } else if (elapsed < 275) {
          drawFrame('swing');
          const { minX, maxX } = wallBoundsAtDepth(floorT, size);
          const nextX = x + vx * dt;
          if (nextX <= minX || nextX >= maxX) {
            x = Math.min(maxX, Math.max(minX, nextX));
            vx = -vx * 0.45;
            facing = nextX <= minX ? 1 : -1;
            spawnFx(preset.fxSymbols.strike, 4);
          } else {
            x = nextX;
          }
          vx *= Math.pow(0.18, dt);
          jumpY = Math.sin(((elapsed - 135) / 140) * Math.PI) * 10;
          targetTiltDeg = facing * 6;
          targetScaleX = 1.08;
          targetScaleY = 0.94;
          if (!strikeSparked) {
            strikeSparked = true;
            spawnFx(preset.fxSymbols.strike, 6);
          }
        } else {
          drawFrame('swing_follow');
          x = clampFloorX(x + vx * dt, floorT);
          vx *= Math.pow(0.015, dt);
          jumpY = 0;
          targetTiltDeg = facing * 2;
          targetScaleX = 1;
          targetScaleY = 1;
        }
        if (now >= stateUntil) enterIdle(now, 2600, 5200);
      } else if (state === 'emote') {
        const elapsed = now - stateStartedAt;
        if (emoteKind === 'happy') {
          drawFrame(Math.floor(elapsed / 240) % 2 === 0 ? 'happy' : 'idle_wave');
          const phase = elapsed * 0.014;
          jumpY = Math.abs(Math.sin(phase)) * 4.5;
          targetTiltDeg = Math.sin(phase) * 4.2;
        } else {
          drawFrame(Math.floor(elapsed / 320) % 2 === 0 ? 'idle_wave' : 'idle');
          jumpY = 0;
          targetTiltDeg = Math.sin(elapsed * 0.01) * 3.5;
        }
        targetScaleX = 1;
        targetScaleY = 1;
        if (now >= stateUntil) enterIdle(now, 2600, 5200);
      } else if (state === 'jump' || state === 'fall') {
        vy -= GRAVITY * dt;
        x += vx * dt;
        jumpY += vy * dt;

        if (currentFrame !== 'dangling') {
          drawFrame(vy > 45 ? 'jump' : 'fall');
        }

        const { minX, maxX } = wallBoundsAtDepth(floorT, size);
        if (x < minX) {
          x = minX;
          vx = Math.abs(vx) * 0.58;
          facing = 1;
          triggerSquash(0.84, 1.16);
          spawnFx(preset.fxSymbols.combo, 4, -Math.round(size * 0.52));
        } else if (x > maxX) {
          x = maxX;
          vx = -Math.abs(vx) * 0.58;
          facing = -1;
          triggerSquash(0.84, 1.16);
          spawnFx(preset.fxSymbols.combo, 4, -Math.round(size * 0.52));
        }

        const maxJump = maxJumpAtDepth(floorT, size);
        if (jumpY > maxJump) {
          jumpY = maxJump;
          if (vy > 0) {
            vy = -Math.abs(vy) * 0.46;
            triggerSquash(1.2, 0.8);
            spawnFx(preset.fxSymbols.combo, 5, -Math.round(size * 0.92));
          }
        }

        if (spinSpeed) {
          spinDeg += spinSpeed * dt;
          if (Math.abs(spinDeg) >= 360) {
            spinDeg = 0;
            spinSpeed = 0;
          }
        } else {
          targetTiltDeg = Math.max(-16, Math.min(16, vx * 0.024));
        }

        targetScaleX = vy > 0 ? 0.92 : 0.96;
        targetScaleY = vy > 0 ? 1.09 : 1.04;

        if (jumpY <= 0) {
          jumpY = 0;
          const impact = Math.abs(vy);
          vx = 0;
          vy = 0;
          spinDeg = 0;
          spinSpeed = 0;
          targetTiltDeg = 0;
          state = 'crouch_land';
          stateStartedAt = now;
          stateUntil = now + 95;
          drawFrame('crouch');
          triggerSquash(1.22, 0.78);
          if (impact > 320) spawnFx(preset.fxSymbols.land, 4, -24);
        }
      } else if (state === 'drag') {
        const elapsed = now - stateStartedAt;
        drawFrame(Math.floor(elapsed / 170) % 2 === 0 ? 'dangling' : 'dangling2');
        targetScaleX = 0.95;
        targetScaleY = 1.05;
        targetTiltDeg *= Math.pow(0.08, dt);
      }

      scaleX += (targetScaleX - scaleX) * Math.min(1, dt * 14);
      scaleY += (targetScaleY - scaleY) * Math.min(1, dt * 14);
      tiltDeg += (targetTiltDeg - tiltDeg) * Math.min(1, dt * 12);
    }

    renderTransform();
    rafId = win.requestAnimationFrame(tick);
  };

  const updateRunLoop = () => {
    const shouldPause = doc.hidden || !visible;
    if (shouldPause) {
      win.cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!destroyed && !rafId) {
      lastNow = 0;
      rafId = win.requestAnimationFrame(tick);
    }
  };

  const intersectionObserver = win.IntersectionObserver
    ? new win.IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        updateRunLoop();
      })
    : null;
  intersectionObserver?.observe(layer);

  const resizeObserver = win.ResizeObserver ? new win.ResizeObserver(syncSize) : null;
  resizeObserver?.observe(layer);

  win.addEventListener('pointermove', onWindowPointerMove, { passive: true });
  win.addEventListener('resize', syncSize, { passive: true });
  doc.addEventListener('visibilitychange', updateRunLoop);
  body.addEventListener('pointerenter', onBodyEnter);
  body.addEventListener('pointermove', onBodyMove);
  body.addEventListener('pointerleave', onBodyLeave);
  body.addEventListener('pointerdown', onBodyDown);
  body.addEventListener('pointerup', onBodyUp);
  body.addEventListener('pointercancel', onBodyUp);
  body.addEventListener('click', onBodyClick);
  body.addEventListener('keydown', onBodyKeyDown);

  syncSize();
  setVariant(options.variant, options);
  drawFrame(currentFrame);
  renderTransform();
  updateRunLoop();

  return {
    element: layer,
    setVariant,
    setAriaLabel,
    getState: () => ({ state, pose: currentFrame, floorDepth: floorT }),
    destroy() {
      if (destroyed) return;
      destroyed = true;
      win.cancelAnimationFrame(rafId);
      win.clearTimeout(rapidTimer);
      win.clearTimeout(patResetTimer);
      for (const timer of fxTimers) win.clearTimeout(timer);
      fxTimers.clear();
      fxLayer.replaceChildren();
      cancelAtlasLoad();
      atlas = null;
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      win.removeEventListener('pointermove', onWindowPointerMove);
      win.removeEventListener('resize', syncSize);
      doc.removeEventListener('visibilitychange', updateRunLoop);
      body.removeEventListener('pointerenter', onBodyEnter);
      body.removeEventListener('pointermove', onBodyMove);
      body.removeEventListener('pointerleave', onBodyLeave);
      body.removeEventListener('pointerdown', onBodyDown);
      body.removeEventListener('pointerup', onBodyUp);
      body.removeEventListener('pointercancel', onBodyUp);
      body.removeEventListener('click', onBodyClick);
      body.removeEventListener('keydown', onBodyKeyDown);
      layer.remove();
      releaseStyles();
    },
  };
}
