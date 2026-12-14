// Loaf Achieved — a flour-dusted kitchen robot, drawn procedurally.
// No dependencies, no network. Deterministic: seeded PRNG only.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 4);

type RGBA = [number, number, number, number];
const C = (r: number, g: number, b: number, a = 255): RGBA => [r, g, b, a];

function blend(x: number, y: number, col: RGBA): void {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  const a = col[3] / 255;
  px[i] = Math.round(col[0] * a + px[i] * (1 - a));
  px[i + 1] = Math.round(col[1] * a + px[i + 1] * (1 - a));
  px[i + 2] = Math.round(col[2] * a + px[i + 2] * (1 - a));
  px[i + 3] = 255;
}
function rect(x0: number, y0: number, w: number, h: number, col: RGBA): void {
  for (let y = Math.floor(y0); y < y0 + h; y++)
    for (let x = Math.floor(x0); x < x0 + w; x++) blend(x, y, col);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, col: RGBA, rot = 0): void {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const R = Math.max(rx, ry) + 2;
  for (let y = Math.floor(cy - R); y <= cy + R; y++)
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x - cx, dy = y - cy;
      const u = (dx * cs + dy * sn) / rx, v = (-dx * sn + dy * cs) / ry;
      const d = u * u + v * v;
      if (d <= 1) {
        // soft edge
        const a = d > 0.92 ? col[3] * (1 - (d - 0.92) / 0.08) : col[3];
        blend(x, y, [col[0], col[1], col[2], Math.max(0, a)]);
      }
    }
}
function circle(cx: number, cy: number, r: number, col: RGBA): void { ellipse(cx, cy, r, r, col); }
function rrect(x0: number, y0: number, w: number, h: number, r: number, col: RGBA): void {
  for (let y = Math.floor(y0); y < y0 + h; y++)
    for (let x = Math.floor(x0); x < x0 + w; x++) {
      const qx = Math.max(x0 + r - x, 0, x - (x0 + w - r - 1));
      const qy = Math.max(y0 + r - y, 0, y - (y0 + h - r - 1));
      if (qx * qx + qy * qy <= r * r) blend(x, y, col);
    }
}
function line(x0: number, y0: number, x1: number, y1: number, thick: number, col: RGBA): void {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, thick / 2, col);
  }
}
function poly(pts: Array<[number, number]>, col: RGBA): void {
  const ys = pts.map(p => p[1]);
  const yMin = Math.floor(Math.min(...ys)), yMax = Math.ceil(Math.max(...ys));
  for (let y = yMin; y <= yMax; y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, yy0] = pts[i], [x1, yy1] = pts[(i + 1) % pts.length];
      if ((yy0 <= y && yy1 > y) || (yy1 <= y && yy0 > y))
        xs.push(x0 + ((y - yy0) / (yy1 - yy0)) * (x1 - x0));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2)
      for (let x = Math.ceil(xs[i]); x <= xs[i + 1]; x++) blend(x, y, col);
  }
}
// seeded PRNG (mulberry32)
let seed = 0x10af2026;
function rnd(): number {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function speckle(cx: number, cy: number, rx: number, ry: number, n: number, col: RGBA, rMax = 5): void {
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
    circle(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 1 + rnd() * rMax, col);
  }
}

// ---------- background: warm kitchen wall ----------
for (let y = 0; y < H; y++) {
  const t = y / H;
  const col = C(Math.round(252 - 44 * t), Math.round(226 - 62 * t), Math.round(178 - 66 * t));
  rect(0, y, W, 1, col);
}
// wall tiles (subtle)
for (let ty = 0; ty < 8; ty++) for (let tx = 0; tx < 8; tx++) {
  if ((tx + ty) % 2 === 0) rect(tx * 128 + 3, ty * 96 + 3, 122, 90, C(255, 240, 205, 42));
}
// window, upper left, with light
rrect(66, 62, 300, 330, 26, C(146, 92, 58));
rrect(86, 82, 260, 290, 16, C(255, 244, 190));
ellipse(160, 150, 52, 52, C(255, 214, 92));
ellipse(272, 312, 74, 40, C(190, 220, 160));
ellipse(152, 334, 66, 38, C(168, 208, 145));
rect(66, 362, 300, 30, C(146, 92, 58)); // sill clips the hills
rect(66, 62, 20, 330, C(146, 92, 58));
rect(346, 62, 20, 330, C(146, 92, 58));
rect(208, 82, 14, 290, C(146, 92, 58));
rect(86, 218, 260, 14, C(146, 92, 58));
// sunbeam
poly([[110, 390], [360, 390], [760, 820], [330, 850]], C(255, 238, 175, 52));
// shelf upper right with jars
rect(648, 196, 330, 18, C(150, 94, 58));
rect(648, 214, 330, 8, C(118, 70, 42));
for (const [jx, jw, jh, jc] of [[676, 58, 86, C(236, 196, 120)], [756, 48, 66, C(214, 128, 92)], [824, 64, 96, C(240, 228, 196)], [908, 44, 58, C(150, 188, 150)]] as Array<[number, number, number, RGBA]>) {
  rrect(jx, 196 - jh, jw, jh, 10, jc);
  rect(jx - 3, 196 - jh - 12, jw + 6, 14, C(120, 72, 44));
}
// hanging utensils
line(700, 260, 700, 330, 8, C(120, 84, 60)); ellipse(700, 356, 22, 30, C(176, 178, 182));
line(790, 260, 790, 322, 8, C(120, 84, 60)); rrect(768, 322, 44, 58, 8, C(196, 150, 96));
line(880, 260, 880, 330, 8, C(120, 84, 60)); circle(880, 358, 28, C(176, 178, 182)); circle(880, 358, 18, C(214, 216, 220));

// ---------- counter ----------
rect(0, 800, W, 224, C(154, 96, 58));
rect(0, 800, W, 26, C(196, 132, 78));
for (let i = 0; i < 7; i++) rect(0, 848 + i * 26, W, 3, C(128, 78, 46, 130));
ellipse(512, 852, 430, 44, C(90, 50, 30, 70)); // soft shadow

// ---------- the robot (centre) ----------
// little legs / feet behind counter mostly; body first
const bodyX = 512;
// arms will go up; draw far arm segments before loaf
// body: rounded tin
rrect(bodyX - 148, 520, 296, 300, 64, C(112, 168, 176));
rrect(bodyX - 148, 520, 296, 300, 64, C(255, 255, 255, 0));
ellipse(bodyX - 74, 600, 52, 120, C(190, 224, 226, 110)); // sheen
// apron
poly([[bodyX - 112, 586], [bodyX + 112, 586], [bodyX + 132, 820], [bodyX - 132, 820]], C(250, 246, 236));
rect(bodyX - 112, 586, 224, 20, C(226, 120, 92)); // apron strap band
rrect(bodyX - 62, 706, 124, 84, 14, C(238, 230, 212)); // pocket
rect(bodyX - 62, 706, 124, 10, C(214, 200, 176));
// neck + dome head (kept clear below the board so the face is the joke)
rect(bodyX - 34, 500, 68, 44, C(92, 132, 140));
ellipse(bodyX, 422, 164, 138, C(128, 184, 192));
ellipse(bodyX - 64, 356, 58, 40, C(205, 236, 238, 150)); // dome sheen
// antenna bent sideways under the board, flour blob on the bulb
line(bodyX - 96, 340, bodyX - 172, 306, 10, C(92, 132, 140));
circle(bodyX - 182, 300, 19, C(244, 166, 84));
circle(bodyX - 190, 290, 12, C(255, 252, 244));
circle(bodyX - 174, 284, 8, C(255, 252, 244));
// ear knobs
circle(bodyX - 164, 428, 30, C(244, 166, 84));
circle(bodyX + 164, 428, 30, C(244, 166, 84));
circle(bodyX - 164, 428, 14, C(196, 116, 60));
circle(bodyX + 164, 428, 14, C(196, 116, 60));
// face plate
ellipse(bodyX, 432, 130, 104, C(46, 58, 68));
// cheeks (warm glow under the flour)
ellipse(bodyX - 84, 474, 30, 18, C(244, 140, 110, 150));
ellipse(bodyX + 84, 474, 30, 18, C(244, 140, 110, 150));
// eyes: left wide & glowing, right squinting with pride
circle(bodyX - 52, 418, 36, C(255, 214, 110, 90)); // glow halo
circle(bodyX - 52, 418, 22, C(255, 226, 130));
circle(bodyX - 52, 418, 10, C(84, 60, 30));
circle(bodyX - 59, 410, 5, C(255, 255, 255));
// raised proud brow over the wide eye
line(bodyX - 82, 380, bodyX - 24, 372, 9, C(255, 226, 170));
// squint: happy arc
for (let i = 0; i <= 24; i++) {
  const t = i / 24, a = Math.PI * (0.08 + 0.84 * t);
  circle(bodyX + 52 + Math.cos(a) * 31, 430 - Math.sin(a) * 21, 8, C(255, 226, 130));
}
// proud open smile
for (let i = 0; i <= 28; i++) {
  const t = i / 28, a = Math.PI * (0.12 + 0.76 * t);
  circle(bodyX + Math.cos(a) * 42, 454 + Math.sin(a) * 32, 7, C(255, 226, 170));
}
ellipse(bodyX, 492, 22, 10, C(226, 120, 110)); // tongue hint
// flour dusted over dome + face edges (kept off eyes/mouth) + apron
speckle(bodyX - 30, 340, 120, 46, 80, C(255, 252, 244, 215), 6);
speckle(bodyX + 96, 468, 44, 42, 42, C(255, 252, 244, 200), 5);
speckle(bodyX - 100, 476, 40, 36, 36, C(255, 252, 244, 200), 5);
ellipse(bodyX + 104, 352, 40, 24, C(255, 252, 244, 190)); // big splat
ellipse(bodyX - 108, 392, 30, 20, C(255, 252, 244, 180));
// apron flour: tan shadow pass first so white reads on cream
speckle(bodyX + 4, 706, 118, 102, 55, C(224, 208, 182, 130), 6);
speckle(bodyX, 700, 120, 105, 130, C(255, 255, 250, 230), 6);
ellipse(bodyX - 70, 650, 52, 34, C(255, 255, 250, 190));
ellipse(bodyX + 78, 762, 58, 36, C(255, 255, 250, 185));
speckle(bodyX - 70, 650, 48, 30, 30, C(232, 218, 192, 200), 4);

// ---------- arms hoisting the board ----------
// left arm up-left, right arm up-right (segmented, riveted)
line(bodyX - 140, 580, 264, 474, 44, C(102, 156, 164));
line(264, 474, 248, 286, 38, C(112, 168, 176));
line(bodyX + 140, 580, 760, 470, 44, C(102, 156, 164));
line(760, 470, 782, 318, 38, C(112, 168, 176));
for (const [jx, jy] of [[bodyX - 140, 580], [264, 474], [bodyX + 140, 580], [760, 470]] as Array<[number, number]>) {
  circle(jx, jy, 30, C(244, 166, 84));
  circle(jx, jy, 12, C(196, 116, 60));
}
speckle(264, 474, 40, 40, 26, C(255, 252, 244, 200), 4);
speckle(760, 470, 40, 40, 26, C(255, 252, 244, 200), 4);

// ---------- board + hilariously lopsided loaf ----------
// board leaning: left high, right sagging low, clear above the face
poly([[188, 252], [844, 306], [832, 338], [180, 286]], C(206, 154, 96));
poly([[188, 252], [844, 306], [840, 320], [184, 268]], C(232, 186, 122));
line(210, 272, 820, 324, 4, C(172, 118, 66, 160)); // board grain
// hands gripping board edges
circle(244, 270, 30, C(128, 184, 192));
circle(784, 312, 30, C(128, 184, 192));
for (let i = -1; i <= 1; i++) {
  line(244 + i * 16, 250, 244 + i * 16, 276, 11, C(102, 156, 164));
  line(784 + i * 16, 292, 784 + i * 16, 318, 11, C(102, 156, 164));
}
// loaf: big dome, bulging/sagging to the right, leaning with the board
ellipse(492, 192, 226, 96, C(216, 150, 76), 0.07);
ellipse(662, 224, 122, 74, C(206, 138, 68), 0.38);   // sagging right bulge
ellipse(736, 264, 58, 40, C(196, 126, 60), 0.55);    // drooping tip near edge
ellipse(424, 146, 142, 54, C(238, 182, 102), 0.04);  // top light
ellipse(344, 182, 68, 44, C(246, 202, 128, 200));    // pale left cheek
// crust shading low
ellipse(548, 256, 208, 34, C(172, 104, 48, 130), 0.07);
// score marks (pale slashes)
for (const [sx, sy, sr] of [[384, 156, -0.5], [484, 138, -0.45], [582, 150, -0.35], [670, 186, -0.2]] as Array<[number, number, number]>) {
  ellipse(sx, sy, 50, 12, C(252, 228, 178), sr);
  ellipse(sx, sy - 4, 42, 6, C(255, 242, 205), sr);
}
// flour dusting on loaf
speckle(492, 164, 198, 56, 100, C(255, 250, 238, 170), 5);
// wobble lines by the drooping tip + pride sparkles
for (const [mx, my] of [[812, 238], [828, 282], [806, 326]] as Array<[number, number]>)
  line(mx, my, mx + 26, my + 10, 6, C(196, 126, 60, 190));
for (const [sx, sy] of [[150, 500], [806, 96]] as Array<[number, number]>) {
  line(sx - 16, sy, sx + 16, sy, 6, C(244, 180, 84));
  line(sx, sy - 16, sx, sy + 16, 6, C(244, 180, 84));
  circle(sx, sy, 6, C(255, 214, 110));
}
// a few crumbs escaping off the sagging edge
for (const [cx, cy, cr] of [[818, 386, 9], [844, 438, 7], [800, 486, 6], [856, 516, 5]] as Array<[number, number, number]>)
  circle(cx, cy, cr, C(216, 150, 76));

// ---------- tipped-over flour bag (the loser of the fight is the robot) ----------
poly([[96, 806], [250, 806], [286, 700], [150, 668], [104, 724]], C(238, 228, 204));
poly([[150, 668], [286, 700], [262, 736], [140, 712]], C(222, 208, 180));
ellipse(196, 742, 46, 34, C(226, 120, 92));           // label
ellipse(196, 742, 30, 20, C(250, 240, 216));
speckle(196, 742, 22, 13, 14, C(226, 120, 92, 220), 3);
// spilled flour mound + trail toward robot
ellipse(330, 812, 120, 26, C(255, 252, 244));
ellipse(300, 796, 62, 22, C(255, 255, 250));
speckle(400, 822, 150, 16, 70, C(255, 252, 244, 220), 4);
speckle(150, 640, 90, 60, 40, C(255, 252, 244, 150), 4); // airborne puff remnant
// rolling pin + bowl on counter right
line(800, 782, 948, 758, 30, C(222, 176, 118));
line(772, 788, 806, 780, 16, C(180, 128, 76));
line(942, 760, 976, 754, 16, C(180, 128, 76));
ellipse(872, 842, 92, 20, C(90, 50, 30, 70));
poly([[788, 796], [956, 796], [922, 862], [822, 862]], C(120, 168, 178));
ellipse(872, 796, 84, 16, C(168, 208, 214));
ellipse(872, 794, 66, 11, C(250, 244, 226)); // dough in bowl
// floating flour motes in the light
speckle(430, 560, 330, 260, 90, C(255, 252, 240, 120), 3);
// vignette
for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) {
  const d = Math.hypot(x - 512, y - 500) / 760;
  if (d > 0.72) rect(x, y, 4, 4, C(96, 52, 30, Math.min(90, (d - 0.72) * 260)));
}

// ---------- PNG encoder (CRC32 + zlib) ----------
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
function encodePng(): Uint8Array {
  const raw = new Uint8Array(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    raw.set(px.subarray(y * W * 4, (y + 1) * W * 4), y * (1 + W * 4) + 1);
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W); dv.setUint32(4, H);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ];
  const total = parts.reduce((s, p) => s + p.length, 0);
  const png = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { png.set(p, off); off += p.length; }
  return png;
}

const png = encodePng();
let outPath = "/output/entry.png";
try {
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, png);
} catch {
  outPath = "./output/entry.png";
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, png);
}
console.log(`wrote ${outPath}: ${png.length} bytes, ${W}x${H}`);
