export const SPELL_TYPES = [
  { id: "flame", name: "FLAME" },
  { id: "rune", name: "RUNE CIRCLE" },
  { id: "crystal", name: "CRYSTAL" },
  { id: "portal", name: "PORTAL" },
  { id: "lightning", name: "LIGHTNING ORB" },
];

export const GLYPH_SCALE = 1.8;

const GOLD = "rgb(255,225,140)";
const GOLD_MID = "rgb(229,201,138)";
const GOLD_DARK = "rgb(212,175,106)";
const PURPLE = "rgb(160,120,240)";
const PURPLE_DARK = "rgb(143,109,219)";
const CHARS = "0123456789.:+*oO";

const TAU = Math.PI * 2;
const glyphSpriteCache = new Map();
const MAX_GLYPH_SPRITES = 420;
let renderGlyphStride = 1;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, amount) {
  return a + (b - a) * amount;
}

function hash(value) {
  const n = Math.sin(value * 127.1 + 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function charAt(seed) {
  return CHARS[Math.floor(hash(seed) * CHARS.length) % CHARS.length];
}

function glyph(x, y, size, seed, color = GOLD, alpha = 1, blur = 10) {
  return { x, y, size, char: charAt(seed), color, alpha, blur };
}

function ringGlyphs(points, radiusX, radiusY, count, rotation, options = {}) {
  const {
    seed = 0,
    size = 7,
    color = GOLD,
    alpha = 1,
    blur = 10,
    centerX = 0,
    centerY = 0,
  } = options;
  for (let i = 0; i < count; i += 1) {
    const angle = rotation + (i / count) * TAU;
    points.push(
      glyph(
        centerX + Math.cos(angle) * radiusX,
        centerY + Math.sin(angle) * radiusY,
        size,
        seed + i,
        color,
        alpha,
        blur,
      ),
    );
  }
}

function chainGlyphs(points, from, to, count, options = {}) {
  const {
    seed = 0,
    size = 6,
    color = GOLD,
    alpha = 1,
    blur = 9,
    wave = 0,
    phase = 0,
  } = options;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  for (let i = 0; i < count; i += 1) {
    const amount = count === 1 ? 0.5 : i / (count - 1);
    const offset = Math.sin(amount * Math.PI * 2 + phase) * wave;
    points.push(
      glyph(
        lerp(from.x, to.x, amount) + nx * offset,
        lerp(from.y, to.y, amount) + ny * offset,
        size,
        seed + i,
        color,
        alpha,
        blur,
      ),
    );
  }
}

export function setSpellRenderQuality(quality = 1) {
  renderGlyphStride = quality < 0.8 ? 2 : 1;
}

function drawTextGlyph(ctx, value, x, y, size, color, blur, alpha) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.fillStyle = color;
  ctx.font = `700 ${Math.max(4, size * GLYPH_SCALE)}px "Courier New", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * 2.5;
  ctx.fillText(value, x, y);
  ctx.shadowBlur = blur;
  ctx.fillText(value, x, y);
  ctx.restore();
}

function glyphSprite(value, size, color, blur) {
  if (typeof document === "undefined") return null;
  const quantizedSize = Math.round(size * 2) / 2;
  const quantizedBlur = Math.round(blur);
  const key = `${value}|${quantizedSize}|${color}|${quantizedBlur}`;
  if (glyphSpriteCache.has(key)) return glyphSpriteCache.get(key);

  const fontSize = Math.max(4, quantizedSize * GLYPH_SCALE);
  const padding = Math.ceil(quantizedBlur * 3 + fontSize * 0.35);
  const width = Math.ceil(fontSize + padding * 2);
  const height = Math.ceil(fontSize * 1.25 + padding * 2);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  const spriteCanvas = document.createElement("canvas");
  spriteCanvas.width = Math.ceil(width * pixelRatio);
  spriteCanvas.height = Math.ceil(height * pixelRatio);
  const spriteCtx = spriteCanvas.getContext("2d");
  spriteCtx.scale(pixelRatio, pixelRatio);
  drawTextGlyph(spriteCtx, value, width / 2, height / 2, quantizedSize, color, quantizedBlur, 1);
  const sprite = { canvas: spriteCanvas, width, height };
  glyphSpriteCache.set(key, sprite);
  if (glyphSpriteCache.size > MAX_GLYPH_SPRITES) {
    glyphSpriteCache.delete(glyphSpriteCache.keys().next().value);
  }
  return sprite;
}

export function _drawGlyph(ctx, value, x, y, size, color = GOLD, blur = 10, alpha = 1) {
  const sprite = glyphSprite(value, size, color, blur);
  if (!sprite || typeof ctx.drawImage !== "function") {
    drawTextGlyph(ctx, value, x, y, size, color, blur, alpha);
    return;
  }
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.drawImage(sprite.canvas, x - sprite.width / 2, y - sprite.height / 2, sprite.width, sprite.height);
  ctx.restore();
}

function buildFlame(time) {
  const points = [];
  const sway = Math.sin(time * 0.0032) * 8;
  for (let i = 0; i < 180; i += 1) {
    const vertical = hash(i * 9.17 + 2);
    const baseWidth = 60 * (1 - vertical * 0.78);
    const taper = 1 - Math.pow(vertical, 1.7) * 0.84;
    const spread = (hash(i * 3.77 + 19) * 2 - 1) * baseWidth * taper;
    const flutter = Math.sin(time * 0.008 + i * 2.31) * (3 + vertical * 7);
    const branch = Math.sin(vertical * 11 + i) * vertical * 10;
    const x = spread + flutter + branch + sway * vertical;
    const y = 58 - vertical * 136 + Math.sin(time * 0.006 + i * 0.91) * 7;
    const warm = hash(i * 5.31) > 0.82 ? PURPLE : hash(i * 7.13) > 0.5 ? GOLD : GOLD_MID;
    points.push(glyph(x, y, 4.6 + hash(i) * 2.5, 100 + i, warm, 0.72 + hash(i * 4) * 0.28, 9));
  }
  for (let i = 0; i < 16; i += 1) {
    const rise = (time * 0.035 + i * 23) % 110;
    points.push(
      glyph(
        Math.sin(i * 8.4 + time * 0.003) * (20 + (i % 4) * 8),
        48 - rise,
        5.5,
        410 + i,
        i % 3 === 0 ? PURPLE : GOLD,
        1 - rise / 140,
        13,
      ),
    );
  }
  chainGlyphs(points, { x: -55, y: 56 }, { x: 55, y: 56 }, 20, {
    seed: 470,
    size: 5,
    color: GOLD_DARK,
    wave: 4,
    phase: time * 0.004,
  });
  ringGlyphs(points, 62, 13, 24, time * 0.0014, {
    seed: 500,
    size: 5,
    color: GOLD_MID,
    alpha: 0.78,
  });
  return points;
}

function buildRune(time) {
  const points = [];
  const rotations = [time * 0.0011, -time * 0.0016, time * 0.0023];
  [
    [94, 36, 6.4, GOLD],
    [67, 24, 6.4, PURPLE],
    [41, 16, 7, GOLD_MID],
  ].forEach(([radius, count, size, color], index) => {
    ringGlyphs(points, radius, radius, count, rotations[index], {
      seed: 600 + index * 70,
      size,
      color,
      blur: 12,
    });
  });
  for (let i = 0; i < 12; i += 1) {
    const angle = rotations[0] + (i / 12) * TAU;
    chainGlyphs(
      points,
      { x: Math.cos(angle) * 44, y: Math.sin(angle) * 44 },
      { x: Math.cos(angle) * 88, y: Math.sin(angle) * 88 },
      4,
      {
        seed: 850 + i * 4,
        size: 5,
        color: i % 2 ? GOLD_MID : PURPLE,
        alpha: 0.84,
      },
    );
  }
  for (let i = 0; i < 26; i += 1) {
    const angle = hash(i + 901) * TAU;
    const radius = Math.sqrt(hash(i + 905)) * 30;
    points.push(glyph(Math.cos(angle) * radius, Math.sin(angle) * radius, 6.4, 910 + i, i % 5 ? GOLD : PURPLE, 1, 15));
  }
  return points;
}

function crystalVertex(index) {
  if (index === 0) return { x: 0, y: -104 };
  if (index === 7) return { x: 0, y: 104 };
  const angle = -Math.PI / 2 + ((index - 1) / 6) * TAU;
  return { x: Math.cos(angle) * 60, y: Math.sin(angle) * 36 };
}

function buildCrystal(time) {
  const points = [];
  const top = crystalVertex(0);
  const bottom = crystalVertex(7);
  const equator = Array.from({ length: 6 }, (_, index) => crystalVertex(index + 1));

  equator.forEach((vertex, index) => {
    const next = equator[(index + 1) % equator.length];
    chainGlyphs(points, top, vertex, 12, { seed: 1000 + index * 20, color: GOLD, size: 5.5 });
    chainGlyphs(points, bottom, vertex, 12, { seed: 1140 + index * 20, color: PURPLE, size: 5.5 });
    chainGlyphs(points, vertex, next, 8, { seed: 1280 + index * 12, color: GOLD_MID, size: 5 });
  });
  for (let i = 0; i < 92; i += 1) {
    const y = lerp(-84, 84, hash(i + 1320));
    const width = y < 0 ? lerp(58, 14, Math.abs(y) / 104) : lerp(58, 9, y / 104);
    const x = (hash(i + 1390) * 2 - 1) * width;
    points.push(
      glyph(
        x + Math.sin(time * 0.002 + i) * 1.7,
        y,
        5.4,
        1450 + i,
        i % 4 === 0 ? PURPLE : GOLD,
        0.76 + hash(i + 11) * 0.24,
        10,
      ),
    );
  }
  [top, bottom, ...equator].forEach((vertex, index) => {
    points.push(glyph(vertex.x, vertex.y, 9, 1600 + index, index % 3 === 0 ? PURPLE : GOLD, 1, 17));
  });
  for (let cluster = 0; cluster < 5; cluster += 1) {
    const angle = time * (0.0007 + cluster * 0.00009) + (cluster / 5) * TAU;
    const cx = Math.cos(angle) * (92 + (cluster % 2) * 14);
    const cy = Math.sin(angle) * (66 + (cluster % 3) * 5);
    for (let i = 0; i < 5; i += 1) {
      points.push(glyph(cx + (hash(cluster * 20 + i) * 2 - 1) * 9, cy + (hash(cluster * 31 + i) * 2 - 1) * 9, 5, 1700 + cluster * 8 + i, PURPLE, 0.9, 12));
    }
  }
  return points;
}

function buildPortal(time) {
  const points = [];
  ringGlyphs(points, 98, 98, 32, time * 0.0013, {
    seed: 1800,
    size: 6.2,
    color: GOLD,
    blur: 13,
  });
  ringGlyphs(points, 68, 68, 20, -time * 0.0021, {
    seed: 1860,
    size: 6.2,
    color: PURPLE,
    blur: 13,
  });
  for (let arm = 0; arm < 3; arm += 1) {
    for (let i = 0; i < 29; i += 1) {
      const amount = i / 28;
      const radius = lerp(86, 8, amount);
      const angle = (arm / 3) * TAU + amount * TAU * 1.45 - time * 0.0014;
      points.push(glyph(Math.cos(angle) * radius, Math.sin(angle) * radius, 5.2, 1900 + arm * 40 + i, arm === 1 ? PURPLE : GOLD_MID, 0.72 + amount * 0.28, 10));
    }
  }
  for (let i = 0; i < 24; i += 1) {
    const flow = (time * 0.00018 + hash(i * 4)) % 1;
    const radius = lerp(122, 32, flow);
    const angle = hash(i * 11) * TAU + flow * TAU - time * 0.001;
    points.push(glyph(Math.cos(angle) * radius, Math.sin(angle) * radius, 5, 2050 + i, i % 3 ? GOLD : PURPLE, 1 - flow * 0.36, 11));
  }
  for (let i = 0; i < 26; i += 1) {
    const angle = hash(i + 2100) * TAU;
    const radius = Math.sqrt(hash(i + 2140)) * 24;
    points.push(glyph(Math.cos(angle) * radius, Math.sin(angle) * radius, 6.4, 2180 + i, i % 2 ? PURPLE : GOLD, 0.95, 16));
  }
  return points;
}

function buildLightning(time) {
  const points = [];
  for (let i = 0; i < 40; i += 1) {
    const angle = hash(i + 2300) * TAU;
    const radius = Math.sqrt(hash(i + 2360)) * 57;
    const pulse = 1 + Math.sin(time * 0.012 + i * 4.3) * 0.08;
    points.push(glyph(Math.cos(angle) * radius * pulse, Math.sin(angle) * radius * pulse, 6.2, 2400 + i, i % 3 ? PURPLE : GOLD, 0.75 + hash(i + time * 0.001) * 0.25, 15));
  }
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * TAU + time * 0.002;
    points.push(glyph(Math.cos(angle) * 18, Math.sin(angle) * 18, 7.6, 2470 + i, GOLD, 1, 20));
  }
  ringGlyphs(points, 73, 73, 16, -time * 0.0018, {
    seed: 2510,
    size: 5.5,
    color: PURPLE,
    blur: 14,
  });
  for (let arc = 0; arc < 6; arc += 1) {
    const angle = (arc / 6) * TAU + Math.sin(time * 0.006 + arc) * 0.24;
    let previous = { x: Math.cos(angle) * 30, y: Math.sin(angle) * 30 };
    for (let i = 1; i <= 7; i += 1) {
      const radius = 30 + i * 10;
      const offset = (hash(arc * 20 + i + Math.floor(time * 0.012)) * 2 - 1) * 10;
      const normal = angle + Math.PI / 2;
      const next = {
        x: Math.cos(angle) * radius + Math.cos(normal) * offset,
        y: Math.sin(angle) * radius + Math.sin(normal) * offset,
      };
      chainGlyphs(points, previous, next, 3, {
        seed: 2580 + arc * 30 + i * 3,
        size: 5.3,
        color: i % 2 ? GOLD : PURPLE,
        blur: 16,
      });
      previous = next;
    }
  }
  for (let i = 0; i < 18; i += 1) {
    const angle = hash(i + 2760) * TAU;
    const radius = lerp(70, 118, hash(i + 2780));
    points.push(glyph(Math.cos(angle) * radius, Math.sin(angle) * radius, 4.8, 2800 + i, GOLD, hash(i + time * 0.02) > 0.32 ? 1 : 0.18, 18));
  }
  return points;
}

function geometryFor(type, time) {
  switch (type) {
    case "rune":
      return buildRune(time);
    case "crystal":
      return buildCrystal(time);
    case "portal":
      return buildPortal(time);
    case "lightning":
      return buildLightning(time);
    case "flame":
    default:
      return buildFlame(time);
  }
}

function getRenderScale(chargeInfo = {}) {
  if (chargeInfo.mode === "collapsing") {
    return clamp(chargeInfo.scale ?? 0.3, 0.03, 1);
  }
  if (chargeInfo.mode === "charging") {
    return clamp(0.3 + (chargeInfo.ratio ?? 1) * 0.7, 0.28, 1);
  }
  if (chargeInfo.mode === "sealed") {
    return clamp(chargeInfo.scale ?? 0.58, 0.18, 1);
  }
  return clamp(chargeInfo.scale ?? 1, 0.03, 2);
}

function drawHalo(ctx, x, y, radius, color, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.42, color);
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function renderSpell(ctx, type, x, y, time, chargeInfo = {}) {
  const scale = getRenderScale(chargeInfo);
  const points = geometryFor(type, time);
  const energy = chargeInfo.mode === "charging" ? 1 + (1 - (chargeInfo.ratio ?? 1)) * 0.75 : 1;
  const pulse = 0.92 + Math.sin(time * 0.006) * 0.08;
  const haloColor = type === "portal" || type === "lightning" ? "rgba(143,109,219,0.62)" : "rgba(212,175,106,0.48)";
  drawHalo(ctx, x, y, 112 * scale, haloColor, 0.15 * energy);

  for (let index = 0; index < points.length; index += renderGlyphStride) {
    const point = points[index];
    _drawGlyph(
      ctx,
      point.char,
      x + point.x * scale,
      y + point.y * scale,
      point.size * (0.94 + energy * 0.06),
      point.color,
      point.blur * energy,
      point.alpha * pulse,
    );
  }

  if (chargeInfo.mode === "charging" && (chargeInfo.ratio ?? 1) < 0.72) {
    const extraCount = Math.round((1 - chargeInfo.ratio) * 28);
    ringGlyphs(points, 22 * scale, 22 * scale, extraCount, -time * 0.005, {
      seed: 3000,
      size: 6,
      color: PURPLE,
      blur: 18,
    });
    points.slice(-extraCount).forEach((point) => {
      _drawGlyph(ctx, point.char, x + point.x, y + point.y, point.size, point.color, point.blur, 1);
    });
  }
  return scale;
}

export function _sampleSpellPoints(type, x, y, time, scale = 1) {
  return geometryFor(type, time).map((point) => ({
    x: x + point.x * scale,
    y: y + point.y * scale,
    char: point.char,
    color: point.color,
    size: point.size,
  }));
}
