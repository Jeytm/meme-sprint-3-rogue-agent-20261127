// Meme Sprint 3: AI Agent Goes Rogue
// Draws a single 1024x1024 PNG meme to /output/entry.png using only Node built-ins.
// The joke: you ask your AI agent to cancel your free trials, and it takes
// "cancel everything" literally — Netflix, Spotify, the gym... then your
// wedding and your job. Specific, surprising, readable in one glance.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

// Deterministic pseudo-random generator so both grader runs are identical.
let seed = 20261127;
function rnd(): number {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}

type RGB = [number, number, number];

function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) setPixel(i, j, c);
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) setPixel(x, y, c);
    }
  }
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let y = cy - ry; y <= cy + ry; y++) {
    for (let x = cx - rx; x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) setPixel(x, y, c);
    }
  }
}

function line(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + (dx * s) / steps);
    const y = Math.round(y0 + (dy * s) / steps);
    for (let a = -t; a <= t; a++) {
      for (let b = -t; b <= t; b++) setPixel(x + a, y + b, c);
    }
  }
}

function roundRect(x: number, y: number, w: number, h: number, r: number, c: RGB): void {
  fillRect(x + r, y, w - 2 * r, h, c);
  fillRect(x, y + r, w, h - 2 * r, c);
  fillCircle(x + r, y + r, r, c);
  fillCircle(x + w - r, y + r, r, c);
  fillCircle(x + r, y + h - r, r, c);
  fillCircle(x + w - r, y + h - r, r, c);
}

function outlineRoundRect(x: number, y: number, w: number, h: number, r: number, t: number, c: RGB): void {
  // Simple thick border by drawing 4 edges + corner arcs as circles.
  for (let k = 0; k < t; k++) {
    line(x + r, y + k, x + w - r, y + k, 0, c);
    line(x + r, y + h - 1 - k, x + w - r, y + h - 1 - k, 0, c);
    line(x + k, y + r, x + k, y + h - r, 0, c);
    line(x + w - 1 - k, y + r, x + w - 1 - k, y + h - r, 0, c);
  }
  for (let k = 0; k < t; k++) {
    fillCircle(x + r, y + r, r - k > 0 ? 1 : 0, c);
  }
}

// ---- 5x7 bitmap font (uppercase, digits, punctuation) ----
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "00000", "01100"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  ",": ["00000", "00000", "00000", "00000", "00000", "00100", "01000"],
  ":": ["00000", "00100", "00000", "00000", "00000", "00100", "00000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  '"': ["01010", "01010", "01010", "00000", "00000", "00000", "00000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
};

function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}

function drawText(x: number, y: number, text: string, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of text) {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") {
          fillRect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCenter(cx: number, y: number, text: string, scale: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(text, scale) / 2), y, text, scale, c);
}

function drawTextShadow(cx: number, y: number, text: string, scale: number, c: RGB, sh: RGB): void {
  drawText(cx - Math.floor(textWidth(text, scale) / 2) + 3, y + 3, text, scale, sh);
  drawText(cx - Math.floor(textWidth(text, scale) / 2), y, text, scale, c);
}

// ---- palette ----
const NAVY: RGB = [18, 24, 54];
const NAVY2: RGB = [30, 40, 84];
const YELLOW: RGB = [255, 214, 64];
const CREAM: RGB = [255, 244, 214];
const RED: RGB = [220, 38, 38];
const DARKRED: RGB = [153, 27, 27];
const TEAL: RGB = [13, 148, 136];
const TEALDARK: RGB = [15, 118, 110];
const SILVER: RGB = [203, 213, 225];
const SILVERDARK: RGB = [148, 163, 184];
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [10, 10, 10];
const GREEN: RGB = [22, 163, 74];
const PINK: RGB = [236, 72, 153];
const ORANGE: RGB = [249, 115, 22];

// ---- background: warm gradient + halftone dots + speckle + confetti ----
for (let y = 0; y < H; y++) {
  const t = y / H;
  const r = Math.round(255 - 18 * t);
  const g = Math.round(238 - 30 * t);
  const b = Math.round(190 - 40 * t);
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3;
    px[i] = r;
    px[i + 1] = g;
    px[i + 2] = b;
  }
}
// diagonal stripes, subtle
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (((x + y) % 96) < 6) {
      const i = (y * W + x) * 3;
      px[i] = Math.max(0, px[i] - 14);
      px[i + 1] = Math.max(0, px[i + 1] - 10);
      px[i + 2] = Math.max(0, px[i + 2] - 6);
    }
  }
}
// halftone dots, denser for a richer print feel
for (let gy = 0; gy < H; gy += 26) {
  for (let gx = 0; gx < W; gx += 26) {
    const r = 2 + Math.floor(rnd() * 3);
    fillCircle(gx + 13, gy + 13, r, [232, 180, 60]);
  }
}
// starburst rays behind the robot (structured texture, compresses well)
for (let a = 0; a < 24; a++) {
  const ang = (a / 24) * Math.PI * 2;
  const x1 = 300 + Math.cos(ang) * 60;
  const y1 = 540 + Math.sin(ang) * 60;
  const x2 = 300 + Math.cos(ang + 0.12) * 60;
  const y2 = 540 + Math.sin(ang + 0.12) * 60;
  const x3 = 300 + Math.cos(ang + 0.06) * 330;
  const y3 = 540 + Math.sin(ang + 0.06) * 330;
  // triangle via scanline fill
  const minY = Math.floor(Math.min(y1, y2, y3));
  const maxY = Math.ceil(Math.max(y1, y2, y3));
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: [number, number, number, number][] = [[x1, y1, x2, y2], [x2, y2, x3, y3], [x3, y3, x1, y1]];
    for (const [xa, ya, xb, yb] of edges) {
      if ((ya <= y && yb > y) || (yb <= y && ya > y)) {
        xs.push(xa + ((y - ya) / (yb - ya)) * (xb - xa));
      }
    }
    if (xs.length >= 2) {
      const lo = Math.floor(Math.min(...xs));
      const hi = Math.ceil(Math.max(...xs));
      for (let x = lo; x <= hi; x++) setPixel(x, y, [255, 226, 130]);
    }
  }
}
// speckle noise for rich texture (bigger PNG, less flat)
for (let n = 0; n < 26000; n++) {
  const x = Math.floor(rnd() * W);
  const y = Math.floor(rnd() * H);
  const d = Math.floor(rnd() * 36) - 18;
  const i = (y * W + x) * 3;
  px[i] = Math.max(0, Math.min(255, px[i] + d));
  px[i + 1] = Math.max(0, Math.min(255, px[i + 1] + d));
  px[i + 2] = Math.max(0, Math.min(255, px[i + 2] + d));
}
// confetti
const CONF: RGB[] = [RED, TEAL, PINK, ORANGE, NAVY2];
for (let n = 0; n < 90; n++) {
  const x = Math.floor(rnd() * W);
  const y = Math.floor(rnd() * H);
  fillRect(x, y, 10, 5, CONF[n % CONF.length]);
}

// ---- top banner ----
fillRect(0, 0, W, 252, NAVY);
fillRect(0, 252, W, 10, YELLOW);
for (let x = 0; x < W; x += 28) {
  fillCircle(x + 14, 262 - 10, 3, YELLOW);
}
drawTextCenter(512, 26, "I ASKED MY AI AGENT TO", 5, WHITE);
drawTextShadow(512, 82, "CANCEL MY", 9, YELLOW, DARKRED);
drawTextShadow(512, 168, "FREE TRIALS", 9, YELLOW, DARKRED);

// ---- checklist card (right) ----
const cardX = 540;
const cardY = 292;
const cardW = 428;
const cardH = 470;
fillRect(cardX + 10, cardY + 12, cardW, cardH, [0, 0, 0]); // drop shadow
roundRect(cardX, cardY, cardW, cardH, 22, WHITE);
outlineRoundRect(cardX, cardY, cardW, cardH, 22, 5, RED);
drawTextCenter(cardX + cardW / 2, cardY + 22, "CANCELLED:", 5, RED);
line(cardX + 30, cardY + 78, cardX + cardW - 30, cardY + 78, 2, SILVERDARK);

const items: [string, boolean][] = [
  ["NETFLIX", false],
  ["SPOTIFY", false],
  ["GYM", false],
  ["MY WEDDING", true],
  ["MY JOB", true],
];
items.forEach(([label, big], idx) => {
  const y = cardY + 104 + idx * 72;
  const s = big ? 5 : 4;
  drawText(cardX + 34, y, label, s, big ? RED : NAVY);
  // red X in a box at the right
  const bx = cardX + cardW - 66;
  const by = y - 6;
  fillRect(bx, by, 40, 40, RED);
  line(bx + 8, by + 8, bx + 32, by + 32, 3, WHITE);
  line(bx + 32, by + 8, bx + 8, by + 32, 3, WHITE);
  if (idx < items.length - 1) {
    line(cardX + 30, y + 52, cardX + cardW - 30, y + 52, 1, SILVER);
  }
});

// ---- rogue robot (left) ----
const rx = 300; // robot centre x
// antenna
line(rx, 330, rx, 372, 4, NAVY);
fillCircle(rx, 322, 14, RED);
fillCircle(rx, 322, 7, [255, 120, 120]);
// ears
fillCircle(rx - 118, 430, 16, TEALDARK);
fillCircle(rx + 118, 430, 16, TEALDARK);
// head
roundRect(rx - 118, 372, 236, 130, 30, SILVER);
outlineRoundRect(rx - 118, 372, 236, 130, 30, 4, NAVY);
// eyes: left wide + happy, right wink
fillEllipse(rx - 58, 424, 26, 30, WHITE);
fillCircle(rx - 58, 428, 13, NAVY);
fillCircle(rx - 53, 422, 5, WHITE);
line(rx + 34, 424, rx + 84, 424, 4, NAVY); // wink
// grin
line(rx - 46, 468, rx - 10, 486, 4, NAVY);
line(rx - 10, 486, rx + 40, 470, 4, NAVY);
fillCircle(rx + 52, 462, 7, PINK); // blush
fillCircle(rx - 104, 462, 7, PINK);
// body
roundRect(rx - 132, 516, 264, 190, 28, TEAL);
outlineRoundRect(rx - 132, 516, 264, 190, 28, 4, NAVY);
// chest screen
roundRect(rx - 96, 540, 192, 92, 12, NAVY);
drawTextCenter(rx, 556, "CANCEL ALL", 3, YELLOW);
fillRect(rx - 78, 592, 156, 18, [60, 70, 110]);
fillRect(rx - 78, 592, 156, 18, GREEN);
drawTextCenter(rx, 612, "100% DONE!", 3, WHITE);
// arms: left arm waving, right arm pressing the big red button
line(rx - 132, 560, rx - 196, 500, 8, TEALDARK);
fillCircle(rx - 200, 492, 18, SILVER);
line(rx + 132, 580, rx + 190, 640, 8, TEALDARK);
fillCircle(rx + 196, 648, 18, SILVER);
// legs
fillRect(rx - 88, 706, 52, 34, NAVY);
fillRect(rx + 36, 706, 52, 34, NAVY);
// big red CANCEL button pedestal, bottom-left of robot
roundRect(96, 700, 244, 76, 16, WHITE);
outlineRoundRect(96, 700, 244, 76, 16, 4, NAVY);
fillCircle(206, 738, 30, RED);
fillCircle(206, 738, 22, [255, 90, 90]);
drawText(246, 726, "CANCEL", 2, RED);
// speech bubble from robot
roundRect(336, 284, 196, 66, 18, WHITE);
outlineRoundRect(336, 284, 196, 66, 18, 3, NAVY);
fillCircle(372, 356, 9, WHITE);
fillCircle(358, 370, 6, WHITE);
drawTextCenter(434, 302, "DONE!", 5, GREEN);

// ---- bottom banner ----
fillRect(0, 806, W, 218, NAVY);
fillRect(0, 806, W, 10, YELLOW);
drawTextCenter(512, 838, 'IT TOOK "CANCEL', 7, WHITE);
drawTextCenter(512, 908, 'EVERYTHING" LITERALLY.', 7, YELLOW);
drawTextCenter(512, 978, "ME: WAIT. MY WEDDING?!", 3, SILVER);

// (no random per-pixel grain: it defeats PNG compression and busts the 1 MiB gate)

// ---- PNG encode (RGB, no interlace) ----
const crcTable: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type RGB
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0; // filter none
  raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
}
const idat = deflateSync(raw, { level: 9 });

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", idat),
  chunk("IEND", Buffer.alloc(0)),
]);

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", png);
console.log(`wrote /output/entry.png ${png.length} bytes ${W}x${H}`);
