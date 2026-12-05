/* My story: a self-playing side-scroller through Dan's big moments.
   Public-safe on purpose: no private data and no connections, so it can move to a public page later. */
(function () {
"use strict";
const cv = document.getElementById("storyCanvas");
if (!cv) return;
const $ = id => document.getElementById(id);
const ctx = cv.getContext("2d");

/* ---------- chapters ---------- */
const CH = [
  { y: "2004–2008", title: "Western Illinois University", text: "Instructional Design and Technology. Being an RA showed me I love helping people.", scene: "grad", ev: "cap", icon: "cap" },
  { y: "2008–2010", title: "Northern Illinois University", text: "Grad school while running a residence hall. No degree, but a new path.", scene: "niu", ev: "cry", icon: "key" },
  { y: "2010–2012", title: "Colorado Northwestern Community College", text: "In the Colorado desert, I led a residence life program.", scene: "cncc", ev: "block", icon: "up" },
  { y: "2012–2013", title: "University of Wyoming", text: "Big mountains, bigger winters, bigger team.", scene: "uw", ev: "pickup", icon: "snow" },
  { y: "2013–2016", title: "Texas A&M University", text: "I built a new role mixing event operations and student tech.", scene: "tamu", ev: "howdy", icon: "gear" },
  { y: "2014", title: "Player 2 joins", text: "I met Lisa at Texas A&M.", side: true, scene: "lisa", ev: "lisa", icon: "heart" },
  { y: "2014–2016", title: "Amberton University", text: "A master's in Professional Development, earned online.", scene: "amberton", ev: "cap2", icon: "cap" },
  { y: "2016–2019", title: "The jump to tech", text: "Education never fit. At StarRez I found my mix of people and tech.", scene: "denver", ev: "block", icon: "laptop" },
  { y: "2017", title: "We got married", text: "Lisa and I made it official.", side: true, scene: "wedding", ev: "wedding", icon: "ring" },
  { y: "2019–2021", title: "Utah and JourneyTEAM", text: "We moved to Utah, and I became a Solutions Architect.", scene: "utah", ev: "pickup", icon: "plan" },
  { y: "2021–2023", title: "Bowker Bites", text: "Lisa and I shipped specialty macarons across the US and Canada.", side: true, scene: "bakery", ev: "bakery", icon: "mac" },
  { y: "2021", title: "Our first house", text: "We bought a house. Save point unlocked.", side: true, scene: "house", ev: "house", icon: "house" },
  { y: "2022–2024", title: "Gainsight", text: "I guided customers through onboarding, kickoff to launch.", scene: "gs", ev: "rocket", icon: "rocket" },
  { y: "2023", title: "Penelope joins the party", text: "We got Penelope. The party is complete.", side: true, scene: "park", ev: "pup", icon: "paw" },
  { y: "2024", title: "Leveling up", text: "New certifications in agile, change management and CS operations.", scene: "level", ev: "blocks", icon: "star" },
  { y: "2025", title: "nCloud Integrators", text: "I helped companies get more from their CS platform.", scene: "cloud", ev: "pickup", icon: "cloud" },
  { y: "2025–2026", title: "Back to Gainsight", text: "Back as a Senior Solutions Architect, building AI tools with Claude.", scene: "summit", ev: "flag", icon: "flag" },
  { y: "2026", title: "Building my own quest", text: "I built this HQ and game, earned Claude 101 and kept building AI workflows.", scene: "level", ev: "blocks", icon: "laptop" },
  { y: "Next", title: "The next level", text: "Ready for my next role in technical customer success.", scene: "portal", ev: "portal", link: true }
];
const N = CH.length, WALK = 1.1, TOTAL = 60;
/* each stop lasts long enough to read its caption; the whole story fits in TOTAL seconds */
const STAY = (() => { const w = CH.map(c => 1.4 + (c.title + " " + c.text).split(/\s+/).length * .1), sum = w.reduce((a, b) => a + b, 0), k = (TOTAL - N * WALK) / sum; return w.map(v => v * k); })();
const START = STAY.map((_, i) => STAY.slice(0, i).reduce((a, b) => a + b, 0) + i * WALK);
const LISA = CH.findIndex(c => c.ev === "lisa"), PUP = CH.findIndex(c => c.ev === "pup");

/* ---------- sprites (same sheets as the game) ---------- */
/* [sheet x, width, height, anchor x, lift]. Poses: 0-1 idle, 2-5 run, 6 jump, 7-8 attack, 9 hurt. */
const FRAMES = {"dan":[[0,112,168,55,0],[114,106,169,49,-1],[222,136,163,69,-2],[360,110,167,52,0],[472,140,160,66,-4],[614,113,170,48,0],[729,103,146,51,0],[834,139,167,67,0],[975,161,167,73,-1],[1138,130,167,55,0]],"lisa":[[0,88,168,49,0],[90,85,168,49,-1],[177,103,159,51,-1],[282,91,153,46,0],[375,92,160,41,0],[469,134,151,63,-6],[605,92,138,49,0],[699,142,158,59,0],[843,149,165,57,0],[994,123,155,63,0]],"penelope":[[0,111,112,55,0],[113,104,112,52,0],[219,122,101,61,-2],[343,118,91,59,-3],[463,113,101,57,-4],[578,130,102,65,-4],[710,113,97,56,0],[825,132,92,66,-1],[959,127,101,58,0],[1088,120,81,60,0]]};
const HEAD = { dan: { 0: 2.5, 1: 2.5, 6: 0.3, 9: -9.8 } };
const img = {};
Object.keys(FRAMES).forEach(k => { const i = new Image(); i.onload = () => { if (active) draw(); }; i.src = "img/" + k + "-sheet.png"; img[k] = i; });

/* ---------- pixel kit ---------- */
const cc = new Map();
function C(s) {
  if (typeof s === "number") return s;
  let v = cc.get(s); if (v !== undefined) return v;
  const n = parseInt(s.slice(1), 16); v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; cc.set(s, v); return v;
}
const ch3 = c => [c & 255, (c >> 8) & 255, (c >> 16) & 255];
const pack = (r, g, b) => (0xff000000 | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0))) >>> 0;
const tint = (c, f) => { const [r, g, b] = ch3(C(c)); return f < 1 ? pack(r * f, g * f, b * f) : pack(r + (255 - r) * (f - 1), g + (255 - g) * (f - 1), b + (255 - b) * (f - 1)); };
const mixc = (a, b, k) => { const x = ch3(C(a)), y = ch3(C(b)); return pack(x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k); };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + .5) / 16;
function hash(x, y, s) { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }

class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  rect(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); const a = Math.max(0, x), b = Math.min(this.w, x + w); if (b <= a) return; for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) this.d.fill(c, j * this.w + a, j * this.w + b); }
  canvas() { const c = document.createElement("canvas"); c.width = this.w; c.height = this.h; c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h), 0, 0); return c; }
}
let P = null, W = 480, H = 270, GY = 232;
const INK = C("#1b1233");
const R = (x, y, w, h, c) => P.rect(x, y, w, h, C(c));
const S = (x, y, c) => P.set(x, y, C(c));
/* draw an object on its own layer, outline it, then put it down */
function obj(fn, ink = INK) {
  const dst = P, L = new Pix(dst.w, dst.h); P = L; fn(); P = dst;
  const w = L.w, h = L.h, d = L.d, o = dst.d;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (d[i]) { o[i] = d[i]; continue; }
    if (ink && ((x > 0 && d[i - 1]) || (x < w - 1 && d[i + 1]) || (y > 0 && d[i - w]) || (y < h - 1 && d[i + w]))) o[i] = ink;
  }
}
function poly(pts, col) {
  let y0 = Infinity, y1 = -Infinity; pts.forEach(p => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
  const f = typeof col === "function" ? col : null, c = f ? 0 : C(col);
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
    const yc = y + .5, xs = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); if (f) { for (let x = a; x < b; x++) P.set(x, y, C(f(x, y))); } else P.rect(a, y, b - a, 1, c); }
  }
}
/* shaded ball: ramp = [dark, mid, light, highlight] */
function ball(cx, cy, r, ramp, flat) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
    const dx = x + .5 - cx, dy = y + .5 - cy, d2 = dx * dx + dy * dy;
    if (d2 > r * r || (flat && y > flat)) continue;
    const nz = Math.sqrt(Math.max(0, 1 - d2 / (r * r)));
    let l = (-dx * .6 - dy * .8) / r * .7 + nz * .5 + (bay(x, y) - .5) * .25;
    P.set(x, y, C(l > .95 && ramp[3] ? ramp[3] : l > .5 ? ramp[2] : l > -.05 ? ramp[1] : ramp[0]));
  }
}
/* tiny pixel font, 3x5 */
const GLYPH = { A:"010101111101101",B:"110101110101110",C:"011100100100011",D:"110101101101110",E:"111100110100111",F:"111100110100100",G:"011100101101011",H:"101101111101101",I:"111010010010111",J:"001001001101010",K:"101101110101101",L:"100100100100111",M:"101111111101101",N:"110101101101101",O:"010101101101010",P:"110101110100100",Q:"010101101110011",R:"110101110101101",S:"011100010001110",T:"111010010010010",U:"101101101101111",V:"101101101101010",W:"101101111111101",X:"101101010101101",Y:"101101010010010",Z:"111001010100111","0":"111101101101111","1":"010110010010111","2":"110001010100111","3":"110001010001110","4":"101101111001001","5":"111100110001110","6":"011100111101111","7":"111001010010010","8":"111101111101111","9":"111101111001110","!":"010010010000010","?":"110001010000010","&":"010101010101011",".":"000000000000010","-":"000000111000000"," ":"000000000000000" };
function glyphs(str, x, y, s, set) {
  let cx = x;
  for (const ch of str.toUpperCase()) { const g = GLYPH[ch] || GLYPH[" "]; for (let i = 0; i < 15; i++) if (g[i] === "1") set(cx + (i % 3) * s, y + Math.floor(i / 3) * s, s); cx += 4 * s; }
}
const textW = (str, s) => str.length * 4 * s - s;
function ptext(str, x, y, s, col, ink) { /* on the current Pix, centred on x */
  const x0 = Math.round(x - textW(str, s) / 2);
  if (ink) [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]].forEach(o => glyphs(str, x0 + o[0], y + o[1], s, (a, b, z) => R(a, b, z, z, ink)));
  glyphs(str, x0, y, s, (a, b, z) => R(a, b, z, z, col));
}

/* ---------- materials ---------- */
const G = {
  grass: ["#2c5c38", "#3f8a46", "#68b54f", "#a6da6c"], pine: ["#163a35", "#225848", "#367a58", "#5b9c6c"],
  autumn: ["#7a2a1f", "#b8452a", "#e47838", "#ffc05e"], gold: ["#8a5a12", "#c98f1f", "#f0c23a", "#fff07a"],
  pink: ["#9e3d6e", "#d0659a", "#f39abf", "#ffd0e4"], oak: ["#284f2e", "#3a7041", "#5a9748", "#8cc35d"],
  juniper: ["#2b4a3a", "#3f6650", "#5d8566", "#86a983"], sage: ["#5d6f5a", "#7d9077", "#a3b598", "#c9d6bd"],
  cloud: ["#b7c3ee", "#dfe7ff", "#ffffff", "#ffffff"], snowtree: ["#9fb3d8", "#cfdcf2", "#f1f6ff", "#ffffff"]
};
const MAT = {
  brick: { m: "#5c2a24", c: ["#86372b", "#a6483a", "#c25f4a"], bw: 8, bh: 4 },
  stone: { m: "#575468", c: ["#7f7b8f", "#9e9aae", "#bfbccc"], bw: 12, bh: 6 },
  sand: { m: "#7a5a3c", c: ["#a77f55", "#c69f6f", "#e0c291"], bw: 11, bh: 5 },
  tan: { m: "#8a6a4e", c: ["#c09872", "#d6b28b", "#ead0aa"], bw: 9, bh: 4 },
  maroon: { m: "#3c1621", c: ["#5f2030", "#7b2c3d", "#96404f"], bw: 8, bh: 4 },
  white: { plain: 1, c: ["#b9bed6", "#dde1f0", "#f7f8ff"] },
  cream: { plain: 1, c: ["#d7c4a6", "#ecdcc0", "#fff4e0"] },
  pink: { plain: 1, c: ["#e39cbc", "#f4c1d6", "#ffe2ee"] },
  concrete: { plain: 1, c: ["#8b88a2", "#a9a6bd", "#c8c6d8"] },
  siding: { siding: 1, c: ["#8ea7cd", "#b6cbe6", "#d9e7f7"] },
  sage: { siding: 1, c: ["#8fa289", "#adbfa5", "#cbdac2"] },
  glass: { glass: 1 }
};
function walls(x, y, w, h, kind, seed = 1) {
  const m = MAT[kind];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const px = x + i, py = y + j; let c;
    if (m.glass) { const line = i % 11 === 0 || j % 13 === 0; c = line ? C("#2b3558") : ((i + j * 2) % 37 < 4 ? C("#d4ecff") : C(j + (i >> 2) < h * .45 ? "#6b98d6" : "#41679f")); }
    else if (m.siding) c = C(j % 4 === 3 ? m.c[0] : j % 4 === 0 ? m.c[2] : m.c[1]);
    else if (m.plain) { const r = hash(px, py, seed); c = C(r < .05 ? m.c[0] : r > .97 ? m.c[2] : m.c[1]); }
    else {
      const row = Math.floor(j / m.bh), off = (row % 2) * (m.bw >> 1), bx = Math.floor((i + off) / m.bw);
      if (j % m.bh === m.bh - 1 || (i + off) % m.bw === m.bw - 1) c = C(m.m);
      else { const r = hash(bx, row, seed + 7); c = C(r < .2 ? m.c[0] : r > .82 ? m.c[2] : m.c[1]); if (j % m.bh === 0 && r > .45) c = tint(c, 1.12); }
    }
    if (i >= w - 3) c = tint(c, .78); else if (i < 1) c = tint(c, 1.15);
    P.set(px, py, c);
  }
}
function win(x, y, w, h, lit, o = {}) {
  const fr = o.frame || "#eee8f8";
  R(x - 1, y - 1, w + 2, h + 2, fr); R(x + w, y - 1, 1, h + 2, tint(fr, .7)); R(x - 1, y + h, w + 2, 1, tint(fr, .7));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let c = lit ? (j < h * .45 ? "#ffeeb0" : "#ffc659") : (i + j < 4 ? "#c7e4ff" : j < h * .45 ? "#5f8bcd" : "#2e4c8a");
    if (o.arch && j < 2 && (i === 0 || i === w - 1)) c = fr;
    S(x + i, y + j, c);
  }
  if (w > 5) R(x + (w >> 1), y, 1, h, fr);
  if (h > 7) R(x, y + (h >> 1), w, 1, fr);
  if (o.sill !== false) R(x - 2, y + h + 1, w + 4, 1, fr);
}
function gable(x, y, w, rh, col) {
  poly([[x, y + 1], [x + w / 2, y - rh], [x + w, y + 1]], (px, py) => (py - y + 99) % 3 === 0 ? tint(col, .72) : px < x + w / 2 - 1 ? tint(col, 1.12) : C(col));
  R(x - 1, y, w + 2, 2, tint(col, .6));
}
function door(cx, w, h, col = "#6b3f2c") {
  const x = Math.round(cx - w / 2);
  R(x - 2, GY - h - 2, w + 4, h + 2, "#ece6f5"); R(x, GY - h, w, h, col); R(x, GY - h, w, 2, tint(col, .7));
  R(x + (w >> 1), GY - h, 1, h, tint(col, .6)); R(x + 2, GY - h + 4, (w >> 1) - 4, 5, "#9ed6ff"); R(x + (w >> 1) + 2, GY - h + 4, (w >> 1) - 4, 5, "#9ed6ff");
  R(x + (w >> 1) - 3, GY - h / 2, 2, 2, "#ffd447"); R(x + (w >> 1) + 2, GY - h / 2, 2, 2, "#ffd447");
  R(x - 5, GY - 3, w + 10, 3, "#c9c4da"); R(x - 5, GY - 3, w + 10, 1, "#f1eef9");
}
function columns(cx, n, top, colW = 4, gap = 9) {
  const span = n * colW + (n - 1) * gap, x0 = Math.round(cx - span / 2);
  for (let i = 0; i < n; i++) { const x = x0 + i * (colW + gap); R(x, top, colW, GY - 3 - top, "#f4f1fb"); R(x + colW - 1, top, 1, GY - 3 - top, "#b8b2cc"); R(x, top, 1, GY - 3 - top, "#ffffff"); R(x - 1, top, colW + 2, 2, "#e1dcee"); R(x - 1, GY - 5, colW + 2, 2, "#e1dcee"); }
  R(x0 - 4, top - 4, span + 8, 4, "#ece8f6"); R(x0 - 4, top - 4, span + 8, 1, "#ffffff");
  poly([[x0 - 6, top - 4], [cx, top - 16], [x0 + span + 6, top - 4]], (px, py) => py > top - 6 ? "#c9c3dc" : px < cx ? "#fbf9ff" : "#e4dff0");
}
/* building: base on the ground line */
function hall(o) {
  const x = Math.round(o.x), w = Math.round(o.w), h = o.h, y = GY - h, trim = o.trim || "#ece6f5";
  obj(() => {
    if (o.roof === "gable") gable(x - 5, y, w + 10, o.rh || Math.round(w * .28), o.roofC || "#4b3a78");
    walls(x, y, w, h, o.wall, o.seed || 1);
    if (o.roof !== "gable") { R(x - 3, y - 5, w + 6, 5, trim); R(x - 3, y - 5, w + 6, 1, tint(trim, 1.2)); R(x - 3, y - 1, w + 6, 1, tint(trim, .7)); }
    if (o.crenel) for (let cx = x - 3; cx < x + w + 1; cx += 7) R(cx, y - 10, 4, 5, o.crenel);
    const fl = o.floors || 2, fh = (h - 30) / fl, n = Math.max(1, Math.floor((w - 8) / (o.wsp || 14))), sp = (w - 8) / n;
    if (o.wall !== "glass") for (let f = 0; f < fl; f++) for (let k = 0; k < n; k++) {
      const wx = Math.round(x + 4 + k * sp + sp / 2 - 3), wy = Math.round(y + 7 + f * fh);
      if (o.cols && Math.abs(wx + 3 - (x + w / 2)) < o.cols * 7 && f === fl - 1) continue;
      win(wx, wy, o.ww || 6, Math.round(fh * .62), hash(k, f, o.seed || 3) < (o.lit || 0), { arch: o.arch, frame: o.frame });
    }
    if (fl > 1) for (let f = 1; f <= fl; f++) R(x, Math.round(y + 3 + f * fh), w, 1, tint(trim, .85));
    if (o.cols) columns(x + w / 2, o.cols, GY - 26 - (o.colH || 0));
    door(x + w / 2, 12, 18);
  });
}
function cupola(cx, top, ramp = ["#2f5c48", "#3f7f5d", "#6eb08a", "#b7e3c5"]) {
  obj(() => {
    R(cx - 11, top - 8, 22, 8, "#ece6f5"); R(cx - 11, top - 8, 22, 1, "#fff");
    R(cx - 7, top - 20, 14, 12, "#f4f1fb"); [cx - 5, cx + 1].forEach(x => R(x, top - 17, 3, 7, "#2e3f6b"));
    ball(cx, top - 21, 8, ramp, top - 21); R(cx - 1, top - 36, 2, 8, "#ffd447"); R(cx - 2, top - 31, 4, 1, "#ffd447");
  });
}
function oak(x, base, s, leaf = G.oak, trunk = "#5e3a24") {
  obj(() => {
    R(x - 2, base - s * 1.15, 5, s * 1.15, trunk); R(x - 2, base - s * 1.15, 1, s * 1.15, tint(trunk, 1.3)); R(x + 2, base - s * 1.15, 1, s * 1.15, tint(trunk, .7));
    R(x - 4, base - s * .55, 2, 2, trunk); R(x + 3, base - s * .7, 3, 2, trunk);
    [[.55, -1.15, .5], [-.55, -1.1, .48], [0, -1.05, .55], [-.35, -1.6, .5], [.38, -1.58, .48], [0, -1.95, .42]].forEach(p => ball(x + p[0] * s, base + p[1] * s, p[2] * s, leaf));
  });
}
function pine(x, base, h, leaf = G.pine, snow) {
  obj(() => {
    R(x - 1, base - h * .16, 3, h * .16, "#4a2e1c");
    for (let t = 0; t < 4; t++) {
      const by = base - h * .12 - t * h * .2, th = h * .34, hw = h * (.34 - t * .06);
      poly([[x, by - th], [x + hw, by], [x - hw, by]], (px, py) => {
        if (py >= by - 2) return leaf[0];
        if (snow && py < by - th * .55 + (px & 1)) return px < x ? "#ffffff" : "#d9e4f7";
        const dx = px - x + (bay(px, py) - .5) * 2;
        return dx < -1 ? leaf[2] : dx < 1 ? leaf[1] : leaf[1 - (py % 3 === 0 ? 1 : 0)];
      });
      if (snow) R(x - hw + 1, by - 1, hw * 2 - 2, 1, "#e8efff");
    }
  });
}
function bush(x, base, s, leaf = G.oak) { obj(() => { ball(x - s * .55, base - s * .4, s * .55, leaf, base); ball(x + s * .5, base - s * .42, s * .55, leaf, base); ball(x, base - s * .7, s * .65, leaf, base); }); }
function lamp(x, lit) {
  obj(() => { R(x - 1, GY - 40, 3, 40, "#2c2f4f"); R(x - 3, GY - 3, 7, 3, "#2c2f4f"); R(x - 3, GY - 46, 7, 7, lit ? "#ffe49a" : "#cfe3ff"); R(x - 4, GY - 47, 9, 2, "#2c2f4f"); R(x - 1, GY - 49, 3, 2, "#2c2f4f"); });
}
function fence(x0, x1, col = "#f4f1fb", h = 12) {
  obj(() => { for (let x = x0; x < x1; x += 6) { R(x, GY - h, 3, h, col); S(x + 1, GY - h - 1, col); R(x + 2, GY - h, 1, h, tint(col, .75)); } R(x0, GY - h + 3, x1 - x0, 2, col); R(x0, GY - 5, x1 - x0, 2, col); });
}
function flowers(x0, x1, cols, seed = 1) {
  for (let x = x0; x < x1; x += 3) { const r = hash(x, 2, seed); if (r < .5) continue; const c = cols[Math.floor(r * 97) % cols.length]; S(x, GY - 3 - (r > .8 ? 1 : 0), "#3f8a46"); R(x - 1, GY - 5 - (r > .8 ? 1 : 0), 2, 2, c); }
}
function bench(x) { obj(() => { R(x, GY - 9, 24, 3, "#8a5a3c"); R(x, GY - 15, 24, 3, "#a36d48"); R(x + 2, GY - 6, 2, 6, "#3a2a40"); R(x + 20, GY - 6, 2, 6, "#3a2a40"); }); }
function sign(x, w, txt, bg = "#2a2f8f", fg = "#ffd447", h = 16, post = 18) {
  obj(() => { R(x + 4, GY - post, 3, post, "#4a3d5e"); R(x + w - 7, GY - post, 3, post, "#4a3d5e"); R(x, GY - post - h, w, h, bg); R(x, GY - post - h, w, 1, tint(bg, 1.3)); ptext(txt, x + w / 2, GY - post - h + Math.round((h - 5) / 2), 1, fg); });
}

/* ---------- backgrounds ---------- */
function sky(stops) {
  const n = stops.length - 1;
  for (let y = 0; y < GY; y++) {
    const f = y / GY * n, i = Math.min(n - 1, Math.floor(f)), fr = f - i, a = C(stops[i]), b = C(stops[i + 1]), mid = mixc(stops[i], stops[i + 1], .5);
    for (let x = 0; x < P.w; x++) { const t = bay(x, y); P.d[y * P.w + x] = fr < .3 ? a : fr > .7 ? b : (fr - .3) / .4 > t ? (fr < .5 ? mid : b) : (fr < .5 ? a : mid); }
  }
}
function sun(x, y, r, core = ["#ffb347", "#ffd25e", "#fff0a8", "#ffffff"], glow = "#ffe9a8") {
  for (let j = -r * 2; j <= r * 2; j++) for (let i = -r * 2; i <= r * 2; i++) { const d = Math.hypot(i, j); if (d < r * 2 && d > r && (d - r) / r < bay(x + i, y + j) * .9) { const c = P.get(x + i, y + j); if (c) P.set(x + i, y + j, mixc(c, glow, .35)); } }
  ball(x, y, r, core);
}
function moon(x, y, r) { ball(x, y, r, ["#a9a9cf", "#d9d9f2", "#f6f6ff", "#ffffff"]); S(x - 2, y + 1, "#b7b7d9"); R(x + 1, y - 3, 2, 2, "#c4c4e2"); S(x + 3, y + 2, "#c4c4e2"); }
function stars(n, seed, maxY = GY * .6) { for (let i = 0; i < n; i++) { const x = Math.floor(hash(i, 1, seed) * P.w), y = Math.floor(hash(i, 2, seed) * maxY), b = hash(i, 3, seed); if (b > .9) { S(x, y, "#ffffff"); S(x - 1, y, "#9fa6e8"); S(x + 1, y, "#9fa6e8"); S(x, y - 1, "#9fa6e8"); S(x, y + 1, "#9fa6e8"); } else S(x, y, b > .5 ? "#e8e8ff" : "#8f95d8"); } }
function cloud(x, y, w, ramp = G.cloud, ink = null) {
  obj(() => { const n = Math.max(2, Math.round(w / 14)); for (let i = 0; i < n; i++) { const cx = x + (i + .5) * w / n, r = w / n * (.62 + hash(i, x, 5) * .35) + (i > 0 && i < n - 1 ? 3 : 0); ball(cx, y - r * .3, r, ramp, y + 2); } R(x + 3, y + 2, w - 6, 1, ramp[0]); }, ink);
}
function clouds(n, seed, y0, y1, ramp, ink) { for (let i = 0; i < n; i++) cloud(Math.round(hash(i, 9, seed) * (P.w - 60)), Math.round(y0 + hash(i, 8, seed) * (y1 - y0)), 34 + Math.round(hash(i, 7, seed) * 40), ramp, ink); }
/* mountain range: peaks [x, top, halfWidth]; ramp [deep shadow, shadow, lit, crest]; snow [shadow, lit].
   Faceted like hand-drawn pixel mountains: every sub-peak drops a spine, light comes from the left. */
function range(peaks, base, ramp, snow, seed = 1, depth = .35, haze) {
  const w = P.w, top = new Float32Array(w);
  const vn = (x, len, k) => { const a = Math.floor(x / len), f = x / len - a, u = f * f * (3 - 2 * f); return hash(a, k, seed) * (1 - u) + hash(a + 1, k, seed) * u - .5; };
  for (let x = 0; x < w; x++) {
    let best = 1e9;
    peaks.forEach(p => { const px = p[0] * w, hw = p[2] * w, y = p[1] + Math.abs(x - px) * (base - p[1]) / hw; if (y < best) best = y; });
    const rel = Math.max(0, Math.min(1, (base - best) / (base - 10)));
    top[x] = best + (vn(x, 22, 1) * 14 + vn(x, 9, 2) * 6 + vn(x, 4, 3) * 2.5) * (.4 + rel);
  }
  const tops = [];
  for (let x = 2; x < w - 2; x++) { let m = true; for (let d = 1; d <= 7; d++) if (top[x] > top[Math.max(0, x - d)] || top[x] > top[Math.min(w - 1, x + d)]) { m = false; break; } if (m && (!tops.length || x - tops[tops.length - 1].x > 8)) tops.push({ x, y: top[x], drift: (hash(x, 5, seed) - .5) * .5 }); }
  const sx = (m, y) => m.x + (y - m.y) * m.drift + Math.sin(y * .3 + m.x) * .8;
  const valley = [];
  for (let k = 0; k + 1 < tops.length; k++) { let vx = tops[k].x, vy = -1; for (let x = tops[k].x; x <= tops[k + 1].x; x++) if (top[x] > vy) { vy = top[x]; vx = x; } valley.push({ x: vx, y: vy, drift: (tops[k].drift + tops[k + 1].drift) / 2 }); }
  for (let x = 0; x < w; x++) for (let y = Math.max(0, Math.round(top[x])); y < GY; y++) {
    let L = -1; for (let k = 0; k < tops.length; k++) { if (sx(tops[k], y) <= x) L = k; else break; }
    const Rr = L + 1 < tops.length ? L + 1 : -1;
    let lit, dS;
    if (L < 0) { lit = true; dS = Rr >= 0 ? sx(tops[Rr], y) - x : 99; }
    else if (Rr < 0) { lit = false; dS = x - sx(tops[L], y); }
    else { const v = valley[L], vx = v.x + (y - v.y) * v.drift; lit = x >= vx; dS = lit ? sx(tops[Rr], y) - x : x - sx(tops[L], y); if (Math.abs(x - vx) < .8 && y > v.y + 1) { S(x, y, ramp[0]); continue; } }
    const down = (y - top[x]) / Math.max(1, base - top[x]);
    let c = lit ? (dS < 2.5 ? ramp[3] : ramp[2]) : (dS < 2 ? ramp[0] : ramp[1]);
    if (lit && dS > 6 && hash(x >> 2, y, seed) > .965) { c = ramp[1]; S(x + 1, y, ramp[1]); }
    if (!lit && dS > 5 && bay(x, y) > .9 - down * .3) c = ramp[0];
    const sl = depth + vn(x, 7, 6) * .22 + (dS < 3 ? .12 : 0);
    const yy = (y - 10) / Math.max(1, base - 10);
    if (snow && yy < sl * (1 - .0) && yy < depth * 1.4) c = lit ? (dS < 2.5 ? "#ffffff" : snow[1]) : snow[0];
    else if (snow && yy < sl + .05 && bay(x, y) > .5) c = lit ? snow[1] : snow[0];
    if (haze && down > .55 && bay(x, y) < (down - .55) * 1.6) c = haze;
    S(x, y, c);
  }
}
function hills(base, amp, ramp, seed = 1, freq = .03) {
  for (let x = 0; x < P.w; x++) {
    const y0 = Math.round(base - amp * (.55 + .3 * Math.sin(x * freq + seed) + .15 * Math.sin(x * freq * 2.7 + seed * 3)));
    const slope = Math.cos(x * freq + seed);
    for (let y = y0; y < GY; y++) S(x, y, y === y0 ? ramp[2] : (slope > .2 && y < y0 + 6 && bay(x, y) > .4) ? ramp[2] : y > y0 + 10 && bay(x, y) < .25 ? ramp[0] : ramp[1]);
  }
}
function treeline(y, ramp, seed, step = 7) { for (let x = -4; x < P.w + 6; x += step) { const r = 4 + hash(x, 1, seed) * 5; ball(x, y - r * .6, r, ramp, GY); } R(0, y, P.w, GY - y, ramp[0]); }
function fields(y0, a, b, seed = 1) { let y = y0, t = 1, n = 0; while (y < GY) { R(0, y, P.w, t, n % 2 ? a : b); for (let x = 0; x < P.w; x += 3) if (hash(x, n, seed) > .7) S(x, y, tint(n % 2 ? a : b, .85)); y += t; n++; if (n % 2 === 0) t++; } }
function skyline(y, col, seed, lit = "#ffd987", hmax = 50) {
  let x = -3; while (x < P.w) { const w = 10 + Math.floor(hash(x, 1, seed) * 18), h = 14 + Math.floor(hash(x, 2, seed) * hmax); R(x, y - h, w, GY - y + h, col); if (hash(x, 4, seed) > .6) R(x + (w >> 1), y - h - 5, 1, 5, col); for (let wy = y - h + 3; wy < GY - 3; wy += 4) for (let wx = x + 2; wx < x + w - 2; wx += 3) if (hash(wx, wy, seed) > .62) S(wx, wy, lit); x += w + 1; }
}
function mesa(x, w, h, ramp, base = GY) {
  const top = base - h;
  poly([[x, base], [x + 6, top + 6], [x + 9, top], [x + w - 10, top], [x + w - 6, top + 5], [x + w, base]], (px, py) => {
    const band = Math.floor((py - top) / 5) % 3, right = px > x + w - 14 - (py - top) * .1;
    let c = right ? ramp[0] : band === 1 ? ramp[2] : ramp[1];
    if (py - top < 2) c = ramp[3]; if (!right && (px * 3 + py) % 29 === 0) c = ramp[0];
    return c;
  });
}
function water(y0, y1, cols) { for (let y = y0; y < y1; y++) for (let x = 0; x < P.w; x++) S(x, y, (x + y * 7) % 23 < 3 && hash(x >> 2, y, 2) > .4 ? cols[2] : y < y0 + 2 ? cols[1] : cols[0]); }

/* ground strip: scrolls with the walk, so its pattern repeats every W */
const GROUNDS = {
  side: { edge: G.grass, path: ["#8d88a8", "#aca7c4", "#cfcbe0"], joint: 18 },
  dirt: { edge: G.grass, path: ["#7c5a3c", "#9b7350", "#bb9168"], pebble: 1 },
  brick: { edge: G.autumn, path: ["#6e2c26", "#94443a", "#b5604d"], brick: 1 },
  sand: { edge: null, path: ["#b06f45", "#cf9160", "#e9b886"], pebble: 1, sage: 1 },
  snow: { edge: ["#aebfe3", "#d8e3f7", "#f4f8ff", "#ffffff"], path: ["#9fb0d6", "#c9d5ee", "#eef3ff"], sparkle: 1 },
  wood: { edge: G.grass, path: ["#6b4a35", "#8f6648", "#b0835c"], board: 1 },
  indoor: { edge: null, path: ["#5a3c2c", "#7a5440", "#9c7055"], board: 1 },
  night: { edge: ["#1f3b38", "#2b5148", "#3f6c58", "#5a8a6c"], path: ["#3c3a5c", "#4f4c73", "#68658c"], joint: 18 },
  plaza: { edge: G.grass, path: ["#9a8fae", "#bdb3cf", "#dcd4ea"], tile: 1 },
  cloud: { edge: G.cloud, path: ["#c9d3f4", "#e6ecff", "#ffffff"], fluff: 1 },
  rock: { edge: null, path: ["#5d5a73", "#7c7893", "#a19db5"], pebble: 1 },
  neon: { edge: null, path: ["#241c4f", "#33296b", "#58e6a9"], grid: 1 }
};
function ground(kind) {
  const g = GROUNDS[kind], w = P.w, top = 3;
  for (let y = top; y < P.h; y++) for (let x = 0; x < w; x++) {
    const j = y - top; let c = g.path[1];
    if (g.joint) c = x % g.joint === 0 || j === 8 ? g.path[0] : j < 2 ? g.path[2] : g.path[1];
    if (g.brick) { const row = j >> 2, off = (row & 1) * 4; c = j % 4 === 3 || (x + off) % 8 === 7 ? g.path[0] : hash((x + off) >> 3, row, 3) > .75 ? g.path[2] : g.path[1]; }
    if (g.board) c = x % 14 === 0 ? g.path[0] : j % 5 === 0 ? g.path[2] : g.path[1];
    if (g.tile) c = (x % 12 === 0 || j % 7 === 0) ? g.path[0] : ((x / 12 | 0) + (j / 7 | 0)) % 2 ? g.path[1] : g.path[2];
    if (g.grid) c = (x % 16 === 0 || j % 6 === 0) ? g.path[2] : g.path[(x / 16 + j / 6 | 0) % 2];
    if (g.pebble && hash(x >> 1, j >> 1, 9) > .93) c = (x + j) & 1 ? g.path[0] : g.path[2];
    if (g.sparkle && hash(x, j, 4) > .985) c = "#ffffff";
    if (g.fluff) c = hash(x >> 2, j >> 1, 5) > .7 ? g.path[0] : j < 3 ? g.path[2] : g.path[1];
    if (!g.grid && !g.fluff && j > 2 && bay(x, y) < (j - 4) / 40) c = tint(c, .9);
    S(x, y, c);
  }
  if (g.edge) for (let x = 0; x < w; x++) {
    const tuft = Math.floor(hash(x >> 1, 1, 7) * 4);
    for (let y = top - (tuft > 2 ? 2 : tuft > 1 ? 1 : 0); y < top + 4; y++) S(x, y, y < top ? g.edge[2] : y === top ? g.edge[3] || g.edge[2] : y === top + 3 ? g.edge[0] : g.edge[1]);
    if (hash(x, 4, 7) > .8) S(x, top + 4, g.edge[0]);
  }
  if (g.sage) for (let x = 6; x < w; x += 37) { const xx = x + Math.floor(hash(x, 3, 3) * 20); ball(xx, top + 1, 3, G.sage, top + 3); }
}

/* ---------- scenes ---------- */
const fx = k => Math.round(W * k);
const SCENES = {
  wiu: {
    ground: "side",
    back() { sky(["#3b78d6", "#5f9de6", "#93c6f2", "#cdeafc"]); sun(P.w * .86, 30, 9); clouds(3, 2, 34, 70);
      treeline(GY - 26, ["#2f6a4a", "#3f8458", "#5b9c62", "#7cb56c"], 3, 8); fields(GY - 18, "#8fb94e", "#c6c55a", 1);
      const bx = Math.round(P.w * .16); R(bx, GY - 30, 16, 12, "#a33a32"); poly([[bx - 2, GY - 30], [bx + 8, GY - 37], [bx + 18, GY - 30]], "#5a2a2a"); R(bx + 18, GY - 40, 6, 22, "#c9c4da"); ball(bx + 21, GY - 40, 3, ["#8b87a3", "#b6b2c8", "#d8d5e6"]); },
    front() { oak(fx(.07), GY, 30); hall({ x: fx(.48), w: Math.min(178, fx(.48)), h: 92, wall: "brick", floors: 3, cols: 4, lit: .1, seed: 4 }); cupola(fx(.48) + Math.min(178, fx(.48)) / 2, GY - 97); lamp(fx(.44)); bush(fx(.5), GY, 9); bush(fx(.96), GY, 10); }
  },
  ra: {
    ground: "side",
    back() { sky(["#2a2466", "#5b3c8f", "#c4628a", "#ffa86b"]); sun(P.w * .2, GY - 26, 12, ["#ff7a3a", "#ff9a48", "#ffc56a", "#fff0b0"], "#ffb070"); stars(40, 4, 50);
      treeline(GY - 22, ["#2a2b52", "#363a66", "#45497a", "#565b8c"], 5, 8); skyline(GY - 16, "#2a2b52", 7, "#ffd987", 22); },
    front() { oak(fx(.08), GY, 28, ["#2e4a3a", "#3e6448", "#557f55", "#73a065"]); hall({ x: fx(.56), w: Math.min(120, fx(.38)), h: 156, wall: "tan", floors: 7, wsp: 13, lit: .6, seed: 9, trim: "#cfc3e0" }); hall({ x: fx(.47), w: fx(.1), h: 60, wall: "brick", floors: 2, wsp: 12, lit: .7, seed: 2 }); bench(fx(.36)); lamp(fx(.96), true); }
  },
  grad: {
    ground: "plaza",
    back() { sky(["#3a7bd8", "#69a6ea", "#a4d0f6", "#e0f3ff"]); clouds(4, 7, 28, 64);
      treeline(GY - 30, ["#2f6a4a", "#3f8458", "#5b9c62", "#7cb56c"], 8, 9); skyline(GY - 22, "#7e74b0", 3, "#c9c0ec", 26); R(0, GY - 6, P.w, 6, "#5b9c62"); },
    front() {
      const sx = fx(.5), sw = W - sx - 8;
      obj(() => { R(sx, GY - 22, sw, 22, "#5e3f8f"); R(sx, GY - 22, sw, 2, "#8a68c4"); for (let x = sx; x < sx + sw; x += 10) { poly([[x, GY - 20], [x + 10, GY - 20], [x + 5, GY - 12]], (x / 10 | 0) % 2 ? "#ffd447" : "#6a35a0"); }
        R(sx + sw * .45, GY - 44, 18, 22, "#7a5232"); R(sx + sw * .45, GY - 44, 18, 2, "#9c6f47"); R(sx + sw * .45 + 6, GY - 38, 6, 6, "#ffd447");
        [sx + 6, sx + sw - 12].forEach(x => { R(x, GY - 86, 2, 64, "#4a3d5e"); R(x + 2, GY - 84, 14, 26, "#6a35a0"); R(x + 2, GY - 84, 14, 3, "#ffd447"); poly([[x + 2, GY - 58], [x + 16, GY - 58], [x + 9, GY - 52]], "#6a35a0"); }); });
      sign(sx + sw / 2 - 34, 68, "CLASS OF 2008", "#6a35a0", "#ffd447", 13, 62);
      [[fx(.38), "#ffd447"], [fx(.42), "#6a35a0"], [fx(.97), "#ffd447"]].forEach(b => obj(() => { R(b[0], GY - 46, 1, 30, "#ece6f5"); ball(b[0], GY - 52, 6, [tint(b[1], .7), b[1], tint(b[1], 1.3), "#ffffff"]); }));
    }
  },
  niu: {
    ground: "brick",
    back() { sky(["#5d6aa8", "#8b94c6", "#c3c6e2", "#e9e4f0"]); clouds(4, 11, 22, 60, ["#9aa0c8", "#c3c7e3", "#e3e5f5", "#ffffff"]);
      treeline(GY - 24, ["#7a3a2a", "#a3522f", "#cf7a3a", "#f0a650"], 12, 8); fields(GY - 14, "#b59a54", "#9b8a4c", 4); },
    front() {
      const x = fx(.5), w = Math.min(176, fx(.46));
      oak(fx(.08), GY, 30, G.autumn);
      hall({ x: x + 22, w: w - 44, h: 96, wall: "stone", floors: 3, wsp: 13, arch: true, lit: .15, seed: 5, crenel: "#8c889e", trim: "#b5b1c4" });
      [[x, 30, 132], [x + w - 30, 30, 120]].forEach(t => obj(() => { walls(t[0], GY - t[2], t[1], t[2], "stone", 8); for (let cx = t[0] - 2; cx < t[0] + t[1] + 1; cx += 6) R(cx, GY - t[2] - 6, 4, 6, "#9e9aae"); R(t[0] - 2, GY - t[2] - 1, t[1] + 4, 2, "#6f6b82"); [0, 1, 2, 3].forEach(f => win(t[0] + t[1] / 2 - 3, GY - t[2] + 12 + f * 28, 6, 14, f === 1, { arch: 1 })); }));
      oak(fx(.97), GY, 26, G.autumn);
    }
  },
  cncc: {
    ground: "sand",
    back() { sky(["#3a2c78", "#8a4a8c", "#ff8a5c", "#ffc988"]); sun(P.w * .3, GY - 34, 13, ["#ff6a3a", "#ff8a48", "#ffb468", "#ffe3a0"], "#ffae70");
      mesa(Math.round(P.w * .02), 90, 62, ["#7a3a30", "#a85238", "#c86a44", "#f0a06a"]); mesa(Math.round(P.w * .55), 150, 82, ["#6e3230", "#9b4a36", "#bb6342", "#e8955e"]); mesa(Math.round(P.w * .32), 60, 34, ["#8a4636", "#b5603f", "#d27a4c", "#f5b07a"]);
      R(0, GY - 10, P.w, 10, "#c98a5a"); for (let x = 0; x < P.w; x += 11) ball(x + hash(x, 1, 1) * 6, GY - 9, 3, G.sage, GY);
      const px = Math.round(P.w * .2); R(px, GY - 22, 2, 14, "#3a2a40"); poly([[px - 12, GY - 26], [px + 14, GY - 18], [px + 14, GY - 16], [px - 12, GY - 24]], "#3a2a40"); R(px - 16, GY - 30, 6, 10, "#3a2a40"); },
    front() { hall({ x: fx(.55), w: Math.min(150, fx(.4)), h: 58, wall: "tan", floors: 2, wsp: 13, lit: .2, seed: 6, trim: "#a9845c", frame: "#f1e3cc" }); ball(fx(.1), GY - 9, 10, G.juniper, GY); ball(fx(.14), GY - 6, 7, G.juniper, GY); obj(() => { ball(fx(.5), GY - 8, 8, G.juniper, GY); }); sign(fx(.58), 50, "CNCC", "#7a2a3a", "#ffe9a8", 12, 10); }
  },
  uw: {
    ground: "snow", snow: true,
    back() { sky(["#5a6d9c", "#8597bf", "#b4c2de", "#dce4f2"]);
      range([[.18, 50, .3], [.5, 26, .32], [.82, 46, .3]], GY - 10, ["#47557e", "#5d6d96", "#8798c0", "#b4c3e3"], ["#bccbe8", "#ffffff"], 3, .42);
      for (let x = 4; x < P.w; x += 9) pineSil(x, GY - 6, 16 + hash(x, 1, 2) * 10); R(0, GY - 6, P.w, 6, "#e6edfb"); },
    front() { pine(fx(.06), GY, 56, G.pine, true); pine(fx(.15), GY, 40, G.pine, true);
      const x = fx(.5), w = Math.min(160, fx(.44));
      hall({ x, w, h: 84, wall: "sand", floors: 3, wsp: 15, roof: "gable", roofC: "#5b4a6a", rh: 30, arch: true, lit: .3, seed: 3, trim: "#e0c291" });
      obj(() => { poly([[x - 4, GY - 85], [x + w / 2, GY - 114], [x + w + 4, GY - 85], [x + w + 4, GY - 82], [x + w / 2, GY - 110], [x - 4, GY - 82]], "#ffffff"); }, null);
      pine(fx(.96), GY, 50, G.pine, true); }
  },
  tamu: {
    ground: "side",
    back() { sky(["#46307a", "#a04c7c", "#ff8a4c", "#ffc46a"]); sun(P.w * .5, GY - 20, 15, ["#ff6a2a", "#ff8a3a", "#ffb04f", "#ffe08a"], "#ffa060");
      treeline(GY - 18, ["#35402a", "#4b5a33", "#647a3d", "#829a4c"], 6, 10); skyline(GY - 12, "#4a2b4e", 11, "#ffcf87", 24); },
    front() { oak(fx(.08), GY, 26, ["#3a4a25", "#556b30", "#748e3f", "#98b155"]);
      hall({ x: fx(.42), w: fx(.28), h: 64, wall: "maroon", floors: 2, wsp: 14, lit: .3, seed: 7, trim: "#e8dfd0" });
      const cx = fx(.84);
      obj(() => { [-22, 0, 20].forEach(d => { R(cx + d - 1, GY - 82, 3, 82, "#cfc9dc"); R(cx + d + 1, GY - 82, 1, 82, "#9c96b0"); }); for (let y = GY - 80; y < GY - 6; y += 18) { poly([[cx - 22, y], [cx + 21, y + 16], [cx + 21, y + 18], [cx - 22, y + 2]], "#9c96b0"); poly([[cx + 21, y], [cx - 22, y + 16], [cx - 22, y + 18], [cx + 21, y + 2]], "#9c96b0"); }
        R(cx - 34, GY - 122, 68, 42, "#f6f4fb"); R(cx - 34, GY - 122, 68, 3, "#ffffff"); R(cx + 26, GY - 122, 8, 42, "#d8d4e6"); R(cx - 30, GY - 80, 60, 5, "#c8c2da"); poly([[cx - 30, GY - 122], [cx, GY - 136], [cx + 30, GY - 122]], (px) => px < cx ? "#ffffff" : "#dcd8ea");
        ptext("HOWDY", cx - 2, GY - 107, 2, "#7a1f33"); });
    }
  },
  lisa: {
    ground: "side",
    back() { sky(["#3a1d6b", "#83407f", "#e86a8a", "#ffb08a"]); stars(30, 2, 40); sun(P.w * .3, GY - 30, 12, ["#ff7a7a", "#ff9a8a", "#ffc0a0", "#fff0d8"], "#ffb0a0");
      treeline(GY - 18, ["#3a2448", "#4b2f5a", "#62406e", "#7a5486"], 3, 10); skyline(GY - 12, "#4a2346", 11, "#ffcf87", 24); },
    front() {
      oak(fx(.07), GY, 26, ["#3a4a25", "#556b30", "#748e3f", "#98b155"]);
      hall({ x: fx(.66), w: fx(.3), h: 62, wall: "maroon", floors: 2, wsp: 14, lit: .6, seed: 7, trim: "#e8dfd0" });
      const a = fx(.4), b = fx(.64);
      obj(() => { [a, b].forEach(x => { R(x - 1, GY - 70, 3, 70, "#3a2a40"); R(x - 3, GY - 72, 7, 3, "#3a2a40"); }); for (let x = a; x < b; x++) { const u = (x - a) / (b - a), y = Math.round(GY - 68 + Math.sin(u * Math.PI) * 12); S(x, y, "#2a1d33"); if ((x - a) % 9 === 4) { R(x - 1, y + 1, 3, 3, ["#ffd447", "#ff8fb5", "#8fe3ff", "#58e6a9"][((x - a) / 9 | 0) % 4]); S(x, y + 1, "#ffffff"); } } });
      bench(fx(.46)); sign(fx(.74), 52, "AGGIELAND", "#7a1f33", "#ffffff", 12, 14); flowers(fx(.2), fx(.64), ["#ff8fb5", "#ffd447", "#ffffff"], 3);
    }
  },
  amberton: {
    ground: "night",
    back() { sky(["#0d0b2e", "#1d1a52", "#2c2a6e", "#3e3a86"]); stars(70, 6); moon(P.w * .78, 30, 9);
      skyline(GY - 10, "#211e4e", 5, "#ffd987", 40); R(0, GY - 4, P.w, 4, "#1a1840"); },
    front() {
      const x = fx(.5), w = Math.min(160, fx(.46));
      hall({ x, w, h: 110, wall: "brick", floors: 4, wsp: 15, lit: .35, seed: 12, trim: "#bfb6d8" });
      obj(() => { const dx = fx(.43); R(dx - 18, GY - 20, 36, 4, "#8a5a3c"); R(dx - 18, GY - 20, 36, 1, "#a8774f"); R(dx - 16, GY - 16, 3, 16, "#5e3a24"); R(dx + 13, GY - 16, 3, 16, "#5e3a24");
        R(dx - 10, GY - 34, 20, 13, "#2b2f4f"); R(dx - 8, GY - 32, 16, 9, "#8fe3ff"); R(dx - 8, GY - 32, 16, 3, "#c8f2ff"); R(dx - 12, GY - 22, 24, 2, "#a9a6bd");
        R(dx + 6, GY - 24, 6, 4, "#e8365d"); R(dx + 6, GY - 26, 6, 2, "#ffffff"); });
      lamp(fx(.36), true); lamp(fx(.97), true);
    }
  },
  denver: {
    ground: "side",
    back() { sky(["#2f6fd0", "#5e9be6", "#9cc8f4", "#d8efff"]); clouds(3, 14, 26, 56);
      range([[.15, 40, .26], [.4, 22, .3], [.7, 34, .28], [.95, 52, .25]], GY - 6, ["#3b4a7a", "#4e5f93", "#7a8cc0", "#a9bce6"], ["#c5d3ef", "#ffffff"], 7, .3);
      skyline(GY - 4, "#2f3f73", 21, "#9fc6ff", 52); R(0, GY - 4, P.w, 4, "#3f8a46"); },
    front() { pine(fx(.07), GY, 44); hall({ x: fx(.58), w: Math.min(120, fx(.34)), h: 128, wall: "glass", floors: 1, wsp: 200, seed: 1, trim: "#c8c6d8" });
      obj(() => { const tx = fx(.36); R(tx, GY - 30, 40, 26, "#f4f1fb"); R(tx, GY - 30, 40, 2, "#ffffff"); R(tx + 38, GY - 30, 2, 26, "#c9c4da"); R(tx + 40, GY - 22, 16, 18, "#3f6fae"); R(tx + 44, GY - 20, 9, 7, "#bfe0ff"); R(tx + 2, GY - 24, 36, 6, "#58e6a9"); ptext("MOVING", tx + 20, GY - 23, 1, "#1b1233");
        [tx + 8, tx + 30, tx + 48].forEach(wx => { ball(wx, GY - 3, 4, ["#1b1233", "#2c2f4f", "#5a5d80"]); S(wx, GY - 3, "#c9c4da"); }); R(tx - 14, GY - 12, 10, 8, "#c98a5a"); R(tx - 14, GY - 12, 10, 1, "#e6b07e"); R(tx - 12, GY - 20, 8, 8, "#d79a68"); }); }
  },
  wedding: {
    ground: "side",
    back() { sky(["#5a8ee0", "#8ab4ee", "#c3dcf8", "#f1f6ff"]); clouds(3, 3, 24, 60);
      range([[.25, 30, .34], [.65, 44, .34]], GY - 12, ["#43547f", "#55689a", "#8295c5", "#b2c3e8"], ["#c9d6f0", "#ffffff"], 5, .34);
      hills(GY - 4, 16, ["#3f7a45", "#57964f", "#7cb85e"], 2, .025); for (let x = 3; x < P.w; x += 8) { R(x, GY - 26 - (x % 5), 1, 18, "#efeef6"); ball(x, GY - 28 - (x % 5), 4, G.gold, GY - 18); } },
    front() { [fx(.08), fx(.14)].forEach((x, i) => obj(() => { R(x - 1, GY - 46 + i * 6, 3, 46 - i * 6, "#efeef6"); S(x, GY - 30, "#3a2a40"); S(x, GY - 20, "#3a2a40"); [[0, -50, 9], [-6, -44, 7], [6, -44, 7]].forEach(p => ball(x + p[0], GY + p[1] + i * 6, p[2], G.gold)); }));
      const a = fx(.5); obj(() => { const w = 92; for (let t = 0; t <= 60; t++) { const ang = Math.PI * t / 60, x = a + Math.round(-Math.cos(ang) * w / 2), y = GY - 40 - Math.round(Math.sin(ang) * 36); R(x - 2, y - 2, 4, 4, "#f7f4ff"); if (t % 5 === 0) R(x - 2, y - 3, 4, 3, ["#ff8fb5", "#ffd447", "#ffffff"][t / 5 % 3]); }
        R(a - w / 2 - 2, GY - 42, 4, 42, "#f7f4ff"); R(a + w / 2 - 2, GY - 42, 4, 42, "#f7f4ff"); R(a + w / 2, GY - 42, 1, 42, "#c9c4da"); });
      [fx(.75), fx(.84), fx(.93)].forEach(x => obj(() => { R(x, GY - 14, 10, 2, "#ffffff"); R(x, GY - 22, 2, 22, "#ffffff"); R(x + 8, GY - 12, 2, 12, "#ffffff"); R(x - 2, GY - 24, 4, 3, "#ff8fb5"); }));
      flowers(fx(.3), fx(.7), ["#ff8fb5", "#ffffff", "#ffd447"], 9); }
  },
  utah: {
    ground: "dirt",
    back() { sky(["#3a6ed0", "#6a9de4", "#a9cdf2", "#e6f3ff"]); sun(P.w * .12, 26, 8); clouds(2, 21, 24, 46);
      range([[.3, 20, .3], [.62, 34, .26], [.9, 26, .26]], GY - 8, ["#463f6c", "#5a5583", "#8a80b0", "#b6abd6"], ["#cdd3ef", "#ffffff"], 11, .3);
      mesa(Math.round(P.w * .02), 70, 26, ["#8a3a2c", "#b5533a", "#d06a46", "#f09a6a"]); for (let x = 2; x < P.w; x += 10) ball(x, GY - 6, 4 + hash(x, 3, 3) * 2, ["#4a5a35", "#617540", "#7e934f", "#a2b46a"], GY); },
    front() { bush(fx(.08), GY, 12, ["#4a5a35", "#617540", "#7e934f", "#a2b46a"]); hall({ x: fx(.56), w: Math.min(140, fx(.38)), h: 92, wall: "glass", floors: 1, wsp: 200, seed: 2, trim: "#e6e2f0" });
      obj(() => { R(fx(.56) - 10, GY - 40, 10, 40, "#e9e4f2"); R(fx(.56) - 10, GY - 40, 10, 2, "#ffffff"); }); ball(fx(.97), GY - 8, 9, G.sage, GY); }
  },
  bakery: {
    ground: "wood",
    back() { sky(["#5e6fd0", "#a38ee0", "#f2a7c4", "#ffd6b8"]); clouds(3, 8, 24, 60, ["#d6a8d0", "#f4d0e6", "#fff0f8", "#ffffff"]);
      range([[.25, 34, .3], [.7, 24, .32]], GY - 8, ["#574677", "#6c5a90", "#9886c0", "#c2b4e2"], ["#e0d6f2", "#ffffff"], 2, .3);
      skyline(GY - 4, "#7a5f9a", 8, "#ffe3a0", 30); },
    front() {
      const x = fx(.48), w = Math.min(170, fx(.48));
      obj(() => {
        walls(x, GY - 96, w, 96, "pink", 3); R(x - 3, GY - 101, w + 6, 6, "#7c3350"); R(x - 3, GY - 101, w + 6, 1, "#b85a7d");
        R(x + 10, GY - 94, w - 20, 18, "#3a1d33"); R(x + 11, GY - 93, w - 22, 16, "#fff0f6"); ptext("BOWKER BITES", x + w / 2, GY - 88, 1, "#c2306a");
        for (let i = 0; i < w + 6; i += 6) { R(x - 3 + i, GY - 70, 6, 12, (i / 6) % 2 ? "#ffffff" : "#ff5c8a"); poly([[x - 3 + i, GY - 58], [x + 3 + i, GY - 58], [x + i, GY - 54]], (i / 6) % 2 ? "#ffffff" : "#ff5c8a"); }
        R(x + 8, GY - 50, w * .52, 34, "#ece6f5"); R(x + 10, GY - 48, w * .52 - 4, 30, "#ffe0b0");
        const cols = ["#ff5c8a", "#58e6a9", "#ffd447", "#b48cff", "#8fe3ff", "#ff8a2a"];
        for (let k = 0; k < 6; k++) { const mx = x + 14 + k * ((w * .52 - 12) / 6), my = GY - 30; R(mx, my, 7, 2, cols[k]); R(mx, my + 2, 7, 1, "#fff4e0"); R(mx, my + 3, 7, 2, cols[k]); R(mx + 1, my - 8, 7, 2, cols[(k + 2) % 6]); R(mx + 1, my - 6, 7, 1, "#fff4e0"); R(mx + 1, my - 5, 7, 2, cols[(k + 2) % 6]); }
        R(x + 8, GY - 18, w * .52, 2, "#c9a0b8");
        door(x + w * .8, 14, 26, "#7c3350");
      });
      obj(() => { const bx = fx(.38); R(bx, GY - 20, 14, 18, "#2f2a3c"); R(bx + 1, GY - 19, 12, 16, "#3c4a40"); ptext("MAC", bx + 7, GY - 16, 1, "#ffffff"); R(bx + 3, GY - 9, 8, 1, "#ffd447"); R(bx, GY - 2, 2, 2, "#2f2a3c"); R(bx + 12, GY - 2, 2, 2, "#2f2a3c"); });
      flowers(fx(.9), fx(.99), ["#ff8fb5", "#ffd447"], 4);
    }
  },
  house: {
    ground: "side",
    back() { sky(["#4a5fc0", "#8a86d6", "#f0a6a0", "#ffd49a"]); sun(P.w * .16, GY - 36, 10, ["#ff9a4a", "#ffb45a", "#ffd77a", "#fff4c8"], "#ffc890");
      range([[.45, 20, .34], [.85, 36, .28]], GY - 14, ["#463c6e", "#5a4f86", "#8a7cb4", "#b5a9da"], ["#d8d0ee", "#ffffff"], 13, .32);
      water(GY - 14, GY - 6, ["#5a74c4", "#8fb0ee", "#cfe0ff"]); for (let x = 0; x < P.w; x += 7) ball(x, GY - 4, 3, G.oak, GY); },
    front() {
      const x = fx(.54), w = Math.min(150, fx(.42));
      obj(() => {
        gable(x - 6, GY - 70, w * .62 + 12, 34, "#4a3a6a"); walls(x, GY - 70, w * .62, 70, "siding", 5);
        gable(x + w * .62 - 4, GY - 44, w * .38 + 8, 18, "#4a3a6a"); walls(x + w * .62, GY - 44, w * .38, 44, "siding", 6);
        R(x + w * .66, GY - 30, w * .3, 30, "#e6eaf6"); for (let y = GY - 28; y < GY; y += 5) R(x + w * .66, y, w * .3, 1, "#b8bfd8");
        win(x + 8, GY - 60, 12, 14, false); win(x + w * .62 - 22, GY - 60, 12, 14, false); win(x + 8, GY - 32, 12, 14, false);
        door(x + w * .62 - 18, 12, 22, "#3f6fae");
      });
      oak(fx(.42), GY, 26); fence(fx(.12), fx(.38)); obj(() => { const mx = fx(.4); R(mx, GY - 18, 2, 18, "#4a3d5e"); R(mx - 4, GY - 24, 10, 7, "#3f6fae"); R(mx + 6, GY - 24, 2, 4, "#e8365d"); });
      bush(fx(.97), GY, 8); flowers(fx(.12), fx(.38), ["#ff8fb5", "#ffd447", "#ffffff"], 6);
    }
  },
  gs: {
    ground: "plaza",
    back() { sky(["#3266cf", "#5f92e2", "#9cc3f2", "#dff0ff"]); clouds(3, 30, 26, 56);
      range([[.2, 26, .3], [.55, 16, .3], [.88, 30, .28]], GY - 10, ["#424272", "#55558a", "#8580b6", "#b1addc"], ["#d2d0ee", "#ffffff"], 17, .32);
      skyline(GY - 6, "#46508a", 33, "#bfe0ff", 34); R(0, GY - 6, P.w, 6, "#4f9a46"); },
    front() { oak(fx(.07), GY, 24); hall({ x: fx(.4), w: fx(.26), h: 110, wall: "glass", floors: 1, wsp: 200, seed: 3, trim: "#d8d4e6" });
      const px = fx(.84); obj(() => { R(px - 26, GY - 8, 52, 8, "#6f6b82"); R(px - 26, GY - 8, 52, 2, "#a9a6bd"); for (let i = 0; i < 52; i += 8) R(px - 26 + i, GY - 6, 4, 2, "#ffd447"); R(px + 18, GY - 74, 5, 66, "#8b88a2"); for (let y = GY - 72; y < GY - 8; y += 8) R(px + 10, y, 8, 1, "#8b88a2"); }); }
  },
  park: {
    ground: "dirt",
    back() { sky(["#3f86e0", "#6eaaef", "#a9d4f8", "#e2f4ff"]); sun(P.w * .85, 24, 9); clouds(4, 40, 22, 60);
      hills(GY - 10, 34, ["#3d7d4a", "#529a55", "#77bb63"], 7, .018); treeline(GY - 14, ["#2f6a4a", "#3f8458", "#5b9c62", "#7cb56c"], 19, 9); },
    front() { oak(fx(.08), GY, 32); fence(fx(.48), fx(.99), "#c9a070", 14); oak(fx(.62), GY, 30); oak(fx(.9), GY, 24, ["#2f6a4a", "#3f8458", "#5b9c62", "#7cb56c"]);
      obj(() => { const hx = fx(.76); R(hx, GY - 14, 8, 14, "#e8365d"); R(hx - 1, GY - 16, 10, 3, "#c82a4c"); R(hx - 2, GY - 10, 12, 3, "#c82a4c"); R(hx + 1, GY - 13, 2, 10, "#ff6a88"); }); flowers(fx(.2), fx(.46), ["#ffd447", "#ffffff"], 8); }
  },
  level: {
    ground: "neon",
    back() { sky(["#0a0824", "#1a1452", "#3a1f73", "#6a2f8f"]); stars(90, 9);
      for (let i = 0; i < 6; i++) { const x = Math.round(hash(i, 1, 4) * P.w), h = 30 + hash(i, 2, 4) * 60; R(x, GY - h, 14, h, "#1d1650"); R(x, GY - h, 14, 2, "#58e6a9"); for (let y = GY - h + 6; y < GY; y += 6) R(x + 3, y, 8, 2, hash(i, y, 1) > .5 ? "#8fe3ff" : "#2e2770"); } },
    front() { [[fx(.62), 28], [fx(.74), 46], [fx(.86), 64]].forEach(p => obj(() => { R(p[0], GY - p[1], 30, p[1], "#2e2770"); R(p[0], GY - p[1], 30, 3, "#58e6a9"); for (let y = GY - p[1] + 8; y < GY - 2; y += 7) R(p[0] + 4, y, 22, 2, "#3e3590"); ball(p[0] + 15, GY - p[1] - 8, 5, ["#c2410c", "#ff8a2a", "#ffd447", "#ffffff"]); })); }
  },
  cloud: {
    ground: "cloud",
    back() { sky(["#4a8ee8", "#7ab4f2", "#b8dcfb", "#e8f6ff"]); sun(P.w * .2, 28, 10);
      for (let i = 0; i < 9; i++) cloud(Math.round(i * P.w / 8 - 20 + hash(i, 1, 2) * 20), GY - 18 - Math.round(hash(i, 2, 2) * 10), 60, G.cloud, null); R(0, GY - 14, P.w, 14, "#ffffff"); },
    front() { [[fx(.55), 70, 60], [fx(.78), 110, 54], [fx(.18), 120, 40]].forEach(c => cloud(c[0], GY - c[1], c[2], G.cloud, C("#9fb0e0")));
      obj(() => { [[fx(.6), 66], [fx(.83), 106]].forEach(s => { R(s[0], GY - s[1] - 22, 22, 20, "#3c3a5c"); for (let y = 0; y < 4; y++) { R(s[0] + 2, GY - s[1] - 20 + y * 5, 18, 3, "#55537a"); S(s[0] + 4, GY - s[1] - 19 + y * 5, y % 2 ? "#58e6a9" : "#8fe3ff"); } }); }); }
  },
  summit: {
    ground: "rock",
    back() { sky(["#2a2f7a", "#5a5ab8", "#e48ab0", "#ffd09a"]); sun(P.w * .82, GY - 50, 12, ["#ff8a5a", "#ffaa6a", "#ffd08a", "#fff4d0"], "#ffc8a0");
      range([[.12, GY - 70, .2], [.4, GY - 56, .22], [.7, GY - 62, .2], [.95, GY - 48, .2]], GY, ["#3a3e6e", "#4a4f86", "#7a7cb6", "#a6a8dc"], ["#c0c4ea", "#ffffff"], 23, .3);
      for (let i = 0; i < 5; i++) cloud(Math.round(hash(i, 3, 6) * P.w), GY - 14 - Math.round(hash(i, 4, 6) * 20), 50, ["#e0b0c8", "#f8d8e6", "#ffffff", "#ffffff"], null); },
    front() { obj(() => { poly([[fx(.5), GY], [fx(.62), GY - 26], [fx(.74), GY - 34], [fx(.88), GY - 22], [W, GY - 8], [W, GY]], (px, py) => px < fx(.74) ? ((px + py) % 11 === 0 ? "#5d5a73" : "#8a86a3") : ((px * 2 + py) % 13 === 0 ? "#4a4760" : "#6c6884")); for (let i = 0; i < 6; i++) ball(fx(.56) + i * 18, GY - 3, 4 + (i % 3), ["#4a4760", "#6c6884", "#8a86a3"], GY); });
      obj(() => { R(fx(.74) - 1, GY - 104, 3, 72, "#d8d4e6"); R(fx(.74) - 2, GY - 106, 5, 3, "#ffd447"); }); }
  },
  portal: {
    ground: "neon",
    back() { sky(["#05041a", "#120d3a", "#2a1660", "#4a1f80"]); stars(120, 12, GY); moon(P.w * .15, 26, 6);
      for (let x = 0; x < P.w; x += 3) { const h = 10 + Math.sin(x * .05) * 6 + hash(x, 1, 3) * 4; R(x, GY - h, 3, h, "#1a1240"); } },
    front() { const cx = fx(.8); obj(() => { [cx - 34, cx + 26].forEach(x => { R(x, GY - 96, 8, 96, "#3a2f7a"); R(x, GY - 96, 8, 2, "#8a7cff"); for (let y = GY - 90; y < GY; y += 10) R(x + 1, y, 6, 1, "#2a2160"); R(x - 2, GY - 100, 12, 5, "#58e6a9"); });
        R(cx - 34, GY - 104, 68, 8, "#3a2f7a"); R(cx - 34, GY - 104, 68, 2, "#8a7cff"); ptext("NEXT LEVEL", cx, GY - 102, 1, "#58e6a9"); }); }
  }
};
function pineSil(x, base, h) { poly([[x, base - h], [x + h * .35, base], [x - h * .35, base]], (px, py) => (py - base + h) / h < .4 && px < x + 1 ? "#f2f6ff" : px < x ? "#3a5a6a" : "#2c4858"); }

/* ---------- shared kit: the game and the page draw with the same tools ---------- */
const KIT = { R, S, obj, poly, ball, walls, win, gable, door, hall, cupola, oak, pine, bush, lamp, fence, flowers, bench, sign, sky, sun, moon, stars, cloud, clouds, range, hills, treeline, fields, skyline, mesa, water, ground, ptext, glyphs, textW, tint, mixc, hash, bay, C, G, MAT, pineSil, INK };
window.PixKit = {
  /* paint(w, h, groundY, fn) -> canvas; fn gets the kit and draws on a fresh transparent layer */
  paint(w, h, gy, fn) { const keep = [P, W, H, GY]; P = new Pix(w, h); W = w; H = h; GY = gy; try { fn(KIT); return P.canvas(); } finally { [P, W, H, GY] = keep; } }
};

/* ---------- layer cache ---------- */
const PAR = 40, cache = new Map();
function layers(i) {
  const key = i + ":" + W + "x" + H;
  let L = cache.get(key); if (L) return L;
  const sc = SCENES[CH[i].scene];
  const back = new Pix(W + PAR, H); P = back; sc.back();
  const gr = new Pix(W, H - GY + 3); P = gr; ground(sc.ground);
  const front = new Pix(W, H); P = front; sc.front();
  P = null;
  L = { back: back.canvas(), ground: gr.canvas(), front: front.canvas() };
  cache.set(key, L); return L;
}

/* ---------- icons ---------- */
const IC = {
  skull: ["k..kkkkk..k", "wkkwwwwwkkw", ".kwwwwwwwk.", ".kwkkwkkwk.", ".kwkkwkkwk.", ".kwwwkwwwk.", "..kwwwwwk..", "..kkwkwkk..", "wkk.kkk.kkw", "k.........k"],
  book: [".kkkk.kkkk.", "kwwwwkwwwwk", "kwsswkwsswk", "kwwwwkwwwwk", "kwsswkwsswk", "kwwwwkwwwwk", "kbbbbkbbbbk", ".kkkkkkkkk."],
  glove: ["...kkkkk...", "..krrrrrk..", ".krwrrrrrk.", "kkrrrrrrrk.", "krkrrrrrrk.", "krrkrrrrrk.", ".krrrrrrk..", "..kkkkkkk..", "..kwwwwwk..", "..kkkkkkk.."],
  flow: ["...........", ".kkkk......", ".kbbkkkk...", ".kkkk..k...", "..k...kkk..", "..k...kyk..", "..kkkkkkk..", "....k......", "...kkk.....", "...kgk.....", "...kkk....."],
  badge: ["..kkkkkkk..", ".kuuuuuuuk.", ".kuwwwwwuk.", ".kuuuuuuuk.", ".kwwwwwwwk.", ".kwkkkkkwk.", ".kwwwwwwwk.", ".kwkkkkwwk.", ".kwwwwwwwk.", "..kkkkkkk.."],
  cap: ["....kkk....", "..kkuuukk..", "kkuuuuuuukk", ".kkuuuuukyk", "..kkuuukkyk", "..kuuuuuk.y", "..kuuuuuk.y", "..kkkkkkk.k"],
  key: [".kkk.......", "kyyyk......", "kykyk......", "kyyyk......", ".kykkkkkkk.", "..kyyyyyyyk", "...kkkykyk.", "......kk.k."],
  up: [".....k.....", "....kmk....", "...kmmmk...", "..kmmmmmk..", ".kkkmmmkkk.", "...kmmmk...", "...kmmmk...", "...kmmmk...", "...kkkkk..."],
  snow: [".....c.....", "..c..c..c..", "...c.c.c...", "....ccc....", ".ccccwcccc.", "....ccc....", "...c.c.c...", "..c..c..c..", ".....c....."],
  gear: ["....kkk....", ".kk.ksk.kk.", ".kskkskksk.", "..ksssssk..", "kkkssksskkk", "ksssk.kssk.", "kkkssksskkk", "..ksssssk..", ".kskkskksk.", ".kk.ksk.kk.", "....kkk...."],
  heart: [".kkk...kkk.", "kpppkkkpppk", "kpwpppppppk", "kpppppppppk", ".kpppppppk.", "..kpppppk..", "...kpppk...", "....kpk....", ".....k....."],
  laptop: [".kkkkkkkkk.", ".kbbbbbbbk.", ".kbcbbbbbk.", ".kbbcbbbbk.", ".kbbbbbbbk.", ".kkkkkkkkk.", "ksssssssssk", "kkkkkkkkkkk"],
  ring: ["....kwk....", "...kwcwk...", "....kwk....", "..kkkkkkk..", ".kyykkkyyk.", "kyk.....kyk", "kyk.....kyk", "kyk.....kyk", ".kyykkkyyk.", "..kkkkkkk.."],
  plan: ["kkkkkkkkkk.", "kbbbbbbbbbk", "kbcccccbcbk", "kbcbbbcbcbk", "kbcbbbcccbk", "kbcccccbbbk", "kbbbbbbbbbk", "kkkkkkkkkkk"],
  mac: ["..kkkkkkk..", ".kpppppppk.", "kpwpppppppk", "kkkkkkkkkkk", "kwwwwwwwwwk", "kkkkkkkkkkk", "kpppppppppk", ".kpppppppk.", "..kkkkkkk.."],
  house: [".....k.....", "....krk....", "...krrrk...", "..krrrrrk..", ".krrrrrrrk.", "kkkkkkkkkkk", ".kwwwwwwwk.", ".kwykwkkwk.", ".kwkkwknwk.", ".kwwwwknwk.", ".kkkkkkkkk."],
  rocket: [".....k.....", "....kwk....", "...kwwwk...", "...kwbwk...", "...kwwwk...", "..kkwwwkk..", ".krkwwwkrk.", ".kk.kok.kk.", "....kyk....", ".....k....."],
  paw: ["..kk...kk..", ".knnk.knnk.", "..kk...kk..", "kk.......kk", "knk.kkk.knk", ".k.knnnk.k.", "..knnnnnk..", "..knnnnnk..", "...kkkkk..."],
  star: [".....k.....", "....kyk....", "....kyk....", "kkkkkyykkkk", ".kyyyyyyyk.", "..kyywyyk..", "..kyyyyyk..", ".kyykkkyyk.", ".kykk.kkyk.", ".kk.....kk."],
  cloud: ["...kkk.....", "..kwwwk.kk.", ".kwwwwwkwwk", "kwwwwwwwwwk", "kwwwwwwwwwk", ".kkkkkkkkk."],
  flag: [".kkkkkk....", ".kyyyyykk..", ".kyywyyyyk.", ".kyyyyyyyk.", ".kykkkkkkk.", ".kk........", ".k.........", ".k.........", ".k.........", "kkk........"]
};
const ICOL = { k: "#1b1233", w: "#ffffff", y: "#ffd447", o: "#ff8a2a", r: "#e8365d", p: "#ff8fb5", b: "#2f63c9", c: "#8fe3ff", g: "#58e6a9", s: "#c9cbe0", u: "#7a45b8", m: "#58e6a9", n: "#e0a96d" };

window.PixKit.IC = IC; window.PixKit.ICOL = ICOL;

/* ---------- drawing on the screen (logical px) ---------- */
const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function icon(name, x, y, s = 1, alpha = 1) { const m = IC[name]; if (!m) return; ctx.globalAlpha = alpha; const w = m[0].length; m.forEach((row, j) => { for (let i = 0; i < w; i++) { const c = row[i]; if (c !== ".") r(x - w * s / 2 + i * s, y - m.length * s / 2 + j * s, s, s, ICOL[c]); } }); ctx.globalAlpha = 1; }
function say(str, x, y, s, col, ink = "#1b1233") { const x0 = Math.round(x - textW(str, s) / 2); [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]].forEach(o => glyphs(str, x0 + o[0], y + o[1], s, (a, b, z) => r(a, b, z, z, ink))); glyphs(str, x0, y, s, (a, b, z) => r(a, b, z, z, col)); }
function bubble(str, x, y) { const w = textW(str, 2) + 10; r(x - w / 2 - 1, y - 1, w + 2, 18, "#1b1233"); r(x - w / 2, y, w, 16, "#ffffff"); r(x - 3, y + 16, 6, 3, "#1b1233"); r(x - 2, y + 16, 4, 2, "#ffffff"); say(str, x, y + 3, 2, "#1b1233", "#ffffff"); }
function heartAt(x, y, s, c = "#ff5c8a") { [[1, 0, 2, 1], [4, 0, 2, 1], [0, 1, 7, 2], [1, 3, 5, 1], [2, 4, 3, 1], [3, 5, 1, 1]].forEach(q => r(x + q[0] * s - 3.5 * s, y + q[1] * s, q[2] * s, q[3] * s, c)); }
function burst(x, y, k, n = 8, cols = ["#ffd447", "#ffffff", "#58e6a9"]) { if (k <= 0 || k >= 1) return; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, d = 6 + k * 22; r(x + Math.cos(a) * d - 1, y + Math.sin(a) * d - 1, 3 - k * 2 + 1, 3 - k * 2 + 1, cols[i % cols.length]); } }
function confetti(k, seed, n = 40) { for (let i = 0; i < n; i++) { const x = hash(i, 1, seed) * W, sp = 40 + hash(i, 2, seed) * 60, y = -10 + ((k * sp * 3 + hash(i, 3, seed) * 300) % (GY + 10)); r(x + Math.sin(k * 20 + i) * 3, y, 2, 3, ["#ffd447", "#ff5c8a", "#58e6a9", "#8fe3ff", "#ffffff"][i % 5]); } }
function qblock(x, y, used, bump) { y -= bump; r(x - 9, y - 9, 18, 18, "#1b1233"); r(x - 8, y - 8, 16, 16, used ? "#9a6a44" : "#ffb02e"); r(x - 8, y - 8, 16, 2, used ? "#b88660" : "#ffd88a"); r(x + 6, y - 8, 2, 16, used ? "#7a5034" : "#d07a12"); [[-6, -6], [5, -6], [-6, 5], [5, 5]].forEach(p => r(x + p[0], y + p[1], 1, 1, "#1b1233")); if (!used) say("?", x, y - 5, 2, "#ffffff", "#c2410c"); }
function rocketAt(x, y, flame) { r(x - 5, y - 22, 10, 22, "#1b1233"); r(x - 4, y - 21, 8, 20, "#f4f1fb"); r(x - 4, y - 21, 3, 20, "#ffffff"); r(x - 2, y - 27, 4, 6, "#1b1233"); r(x - 1, y - 26, 2, 5, "#e8365d"); r(x - 2, y - 15, 4, 4, "#2f63c9"); r(x - 9, y - 8, 4, 8, "#e8365d"); r(x + 5, y - 8, 4, 8, "#e8365d"); if (flame) { r(x - 3, y, 6, 5 + (flame & 3), "#ffd447"); r(x - 2, y, 4, 3, "#ffffff"); r(x - 4, y + 2, 8, 3, "#ff8a2a"); } }
function rainCloud(x, y, k) { ctx.globalAlpha = Math.min(1, k * 4, (1 - k) * 4); r(x - 15, y - 6, 30, 9, "#1b1233"); r(x - 10, y - 11, 14, 6, "#1b1233"); r(x - 14, y - 5, 28, 7, "#7d7f9a"); r(x - 9, y - 10, 12, 6, "#9c9eb6"); r(x - 12, y - 5, 10, 2, "#b6b8cc"); for (let i = 0; i < 6; i++) { const dy = (k * 260 + i * 13) % 26; r(x - 12 + i * 5, y + 4 + dy, 1, 3, "#8fe3ff"); } ctx.globalAlpha = 1; }

function sprite(key, n, x, foot, face, alpha = 1) {
  const f = FRAMES[key][n], im = img[key];
  if (!im.complete || !im.naturalWidth || alpha <= 0) return;
  ctx.globalAlpha = .4 * alpha; r(x - 16, GY + 3, 32, 4, "#140c2e"); ctx.globalAlpha = alpha;
  ctx.save(); ctx.translate(Math.round(x), Math.round(foot) + 1); ctx.scale(face, 1);
  ctx.drawImage(im, f[0], 0, f[1], f[2], -f[3] / 2, (f[4] - f[2]) / 2, f[1] / 2, f[2] / 2);
  ctx.restore(); ctx.globalAlpha = 1;
}
const headTop = (key, n, foot) => foot + 1 + (FRAMES[key][n][4] - FRAMES[key][n][2]) / 2;

/* ---------- timeline ---------- */
const ease = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const hop = (k, a, b, h) => k > a && k < b ? -4 * h * ((k - a) / (b - a)) * (1 - (k - a) / (b - a)) : 0;
const span = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));
const arrive = i => START[i] + WALK;
function at(t) {
  let i = 0; while (i < N - 1 && t >= START[i + 1]) i++; const lt = t - START[i], walking = lt < WALK;
  const s = walking ? ease(lt / WALK) : 1, k = walking ? 0 : Math.min(1, (lt - WALK) / STAY[i]);
  const camX = Math.round(i === 0 ? -W * .55 * (1 - s) : (i - 1 + s) * W);
  return { i, walking, s, k, camX, t };
}
/* when each chapter's item reaches the bag, as a fraction of the stay */
const GOT = { pickup: .4, ra: .9, cap: .98, cap2: .98, cry: .3, block: .62, howdy: .66, lisa: .7, wedding: .88, bakery: .45, house: .7, rocket: .9, pup: .7, blocks: .86, flag: .78 };

let time = 0, playing = false, active = false, raf = 0, last = 0, DX = 144;
function draw() {
  if (!cv.clientWidth) return;
  const narrow = cv.parentNode.clientWidth < 620, w = narrow ? 320 : 480, h = narrow ? 340 : 270;
  if (w !== W || h !== H) { W = w; H = h; cache.clear(); }
  GY = H - 38; DX = Math.round(W * .3);
  if (cv.width !== W * 2 || cv.height !== H * 2) { cv.width = W * 2; cv.height = H * 2; }
  cv.parentNode.style.setProperty("--ar", W + " / " + H);
  ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.imageSmoothingEnabled = false;
  const st = at(time), { i, walking, s, k, camX } = st, ch = CH[i], cur = layers(i), prev = i > 0 ? layers(i - 1) : null;
  const off = j => -Math.round(PAR / 2 + Math.max(-PAR / 2, Math.min(PAR / 2, (camX - j * W) * .06)));
  const fade = walking && prev ? Math.round(s * 6) / 6 : 1;
  if (fade < 1) ctx.drawImage(prev.back, off(i - 1), 0);
  ctx.globalAlpha = fade; ctx.drawImage(cur.back, off(i), 0); ctx.globalAlpha = 1;
  const gx = -(((camX % W) + W) % W);
  if (fade < 1) { ctx.drawImage(prev.ground, gx, GY - 3); ctx.drawImage(prev.ground, gx + W, GY - 3); }
  ctx.globalAlpha = fade; ctx.drawImage(cur.ground, gx, GY - 3); ctx.drawImage(cur.ground, gx + W, GY - 3); ctx.globalAlpha = 1;
  for (let j = i - 1; j <= i + 1; j++) { if (j < 0 || j >= N) continue; const sx = j * W - camX; if (sx > -W && sx < W) ctx.drawImage((j === i ? cur : layers(j)).front, sx, 0); }
  ambient(st);

  /* actors */
  const runF = o => 2 + Math.floor((camX + o + 4000) / 15) % 4, idleF = o => Math.floor(time * 1.7 + o) % 2;
  const A = {
    dan: { key: "dan", x: DX, foot: GY + 4, n: walking ? runF(0) : idleF(0), face: 1, dy: 0, a: 1 },
    lisa: { key: "lisa", x: DX + 52, foot: GY + 3, n: walking ? runF(7) : idleF(.5), face: 1, dy: 0, a: i > LISA || (i === LISA && !walking) ? 1 : 0 },
    pup: { key: "penelope", x: DX - 48, foot: GY + 9, n: walking ? runF(3) : idleF(.3), face: 1, dy: 0, a: i > PUP || (i === PUP && !walking) ? 1 : 0 }
  };
  const later = [];
  if (walking) approach(st, A); else EV[ch.ev](k, A, later, st);
  ["pup", "dan", "lisa"].forEach(n => { const a = A[n]; sprite(a.key, a.n, a.x, a.foot + a.dy, a.face, a.a); if (n === "dan" && a.hat) hat(a); });
  later.forEach(f => f());
  bag(st);
}
function hat(a) { const top = headTop("dan", a.n, a.foot + a.dy), hx = a.x + (HEAD.dan[a.n] || 0) * a.face; icon("cap", hx, top - 3, 2); }

/* item that waits ahead of Dan while he walks in */
function approach(st, A) {
  const c = CH[st.i], wx = st.i * W + DX + 14 - st.camX;
  if (c.ev === "pickup" || c.ev === "howdy") icon(c.icon, wx, GY - 104 + Math.round(Math.sin(time * 4) * 2), 2);
  if (c.ev === "block" || c.ev === "blocks") qblock(st.i * W + DX + 2 - st.camX, GY - 112, false, 0);
  if (c.ev === "rocket") rocketAt(st.i * W + Math.round(W * .84) - st.camX, GY - 8, 0);
}
function fly(name, x, y, u) { /* item flies from (x,y) to the bag */ if (u <= 0 || u >= 1) return; const tx = bagSlot(), ty = H - 9, e = ease(u); icon(name, x + (tx - x) * e, y + (ty - y) * e - Math.sin(u * Math.PI) * 30, 2 - e); }
function pickup(k, A, later, st, kj = .05, y = GY - 104) {
  const c = CH[st.i], x = DX + 14;
  A.dan.dy = hop(k, kj, kj + .18, 24); if (A.dan.dy) A.dan.n = 6;
  const got = kj + .09;
  later.push(() => { if (k < got) icon(c.icon, x, y + Math.round(Math.sin(time * 4) * 2), 2); burst(x, y, span(k, got, got + .14)); fly(c.icon, x, y, span(k, got, got + .25)); });
}
const EV = {
  pickup,
  howdy(k, A, later, st) { later.push(() => { if (k > .03 && k < .4) bubble("HOWDY!", DX - 30, headTop("dan", A.dan.n, A.dan.foot) - 22); }); pickup(k, A, later, st, .4); },
  ra(k, A, later, st) {
    const tx = DX + 6, ty = GY - 90;
    later.push(() => { for (let n = 0; n < 5; n++) { const u = span(k, .05 + n * .1, .32 + n * .1); if (u <= 0 || u >= 1) continue; const sx = W * .62 + (n % 3) * 18, sy = GY - 140 + n * 14, x = sx + (tx - sx) * u, y = sy + (ty - sy) * u - Math.sin(u * Math.PI) * 14; if (u < .7) say("?", x, y, 2, "#ffd447"); else heartAt(x, y, 2); }
      const g = span(k, .75, .9); if (k > .62 && k < .75) icon("badge", tx, ty - 14, 2); fly("badge", tx, ty - 14, g); if (k > .62 && k < .8) burst(tx, ty - 14, span(k, .62, .75)); });
    A.dan.n = k > .66 && k < .8 ? 6 : A.dan.n; A.dan.dy = hop(k, .64, .8, 14);
  },
  cap(k, A, later, st, cheer) {
    const d = A.dan, fall = span(k, 0, .22), top = headTop("dan", 0, d.foot);
    d.dy = hop(k, .3, .46, 20); if (d.dy) d.n = 6;
    if (cheer && A.lisa.a) { A.lisa.dy = hop(k, .34, .5, 18); if (A.lisa.dy) A.lisa.n = 6; }
    if (k >= .22 && k < .9) d.hat = true;
    later.push(() => { if (k < .22) icon("cap", d.x + HEAD.dan[0], -10 + (top - 3 + 10) * ease(fall), 2); if (k > .28) confetti(k, st.i + 3, 36); if (k >= .9) fly("cap", d.x, top - 6, span(k, .9, 1)); });
  },
  cap2(k, A, later, st) { EV.cap(k, A, later, st, true); },
  cry(k, A, later, st) {
    const d = A.dan;
    pickup(k, A, later, st, .02);
    if (k > .38 && k < .86) { d.n = 9; d.hat = false; }
    later.push(() => {
      if (k > .34 && k < .9) { const ht = headTop("dan", 9, d.foot), hx = d.x + HEAD.dan[9]; rainCloud(hx, ht - 22, span(k, .34, .9));
        if (k > .4 && k < .86) for (let n = 0; n < 2; n++) { const u = (k * 9 + n * .5) % 1; r(hx - 4 + n * 9 - u * 3 * (n ? -1 : 1), ht + 13 + u * 14, 2, 3, "#8fe3ff"); } }
      if (k > .34 && k < .62) { const sx = d.x + 50, sy = GY - 100; r(sx - 13, sy - 9, 26, 18, "#1b1233"); r(sx - 12, sy - 8, 24, 16, "#fff4e0"); r(sx - 10, sy - 6, 20, 1, "#c9b79a"); r(sx - 10, sy - 3, 14, 1, "#c9b79a"); say("?", sx, sy - 1, 2, "#e8365d", "#fff4e0"); }
      if (k > .86) say("KEEP GOING", d.x + 8, GY - 108, 1, "#58e6a9");
    });
  },
  block(k, A, later, st, hits = [.14]) {
    const d = A.dan, bx = DX + 2, by = GY - 112, c = CH[st.i];
    let used = false, bump = 0;
    hits.forEach((h, n) => { const y = hop(k, h - .08, h + .08, 25); if (y) { d.dy = y; d.n = 6; } if (k >= h) used = n === hits.length - 1; if (k > h && k < h + .05) bump = 3; });
    later.push(() => {
      qblock(bx, by, used && hits.length === 1, bump);
      hits.forEach((h, n) => { const u = span(k, h, h + .12); if (k > h) { const name = hits.length > 1 ? "star" : c.icon; if (u < 1) icon(name, bx, by - 14 - u * 18, 2); fly(name, bx, by - 32, span(k, h + .12, h + .3)); if (u > 0 && u < 1) burst(bx, by - 20, u); } });
    });
  },
  blocks(k, A, later, st) { EV.block(k, A, later, st, [.08, .26, .44, .62]); },
  lisa(k, A, later) {
    const l = A.lisa, u = span(k, 0, .34);
    l.x = W + 30 + (DX + 52 - W - 30) * ease(u); l.face = -1; l.n = u < 1 ? 2 + Math.floor(k * 60) % 4 : Math.floor(time * 1.7) % 2;
    later.push(() => { for (let n = 0; n < 6; n++) { const v = span(k, .36 + n * .07, .7 + n * .05); if (v > 0 && v < 1) heartAt(DX + 26 + Math.sin(v * 9 + n) * 10, GY - 70 - v * 60, n % 2 ? 2 : 1, n % 2 ? "#ff5c8a" : "#ffc2d6"); } if (k > .62 && k < .74) icon("heart", DX + 26, GY - 108, 2); fly("heart", DX + 26, GY - 108, span(k, .7, .9)); });
  },
  pup(k, A, later) {
    const p = A.pup, u = span(k, 0, .32);
    p.x = -40 + (DX - 48 + 40) * ease(u); p.n = u < 1 ? 2 + Math.floor(k * 60) % 4 : Math.floor(time * 2.2) % 2;
    p.dy = hop(k, .36, .5, 22); if (p.dy) p.n = 6;
    A.dan.face = k > .3 && k < .8 ? -1 : 1; A.lisa.face = k > .3 && k < .8 ? -1 : 1;
    later.push(() => { for (let n = 0; n < 4; n++) { const v = span(k, .4 + n * .06, .7 + n * .06); if (v > 0 && v < 1) heartAt(DX - 48 + Math.sin(v * 8 + n) * 8, GY - 40 - v * 50, 1); } if (k > .55 && k < .7) icon("paw", DX - 48, GY - 70, 2); fly("paw", DX - 48, GY - 70, span(k, .66, .86)); });
  },
  wedding(k, A, later, st) {
    A.lisa.face = k < .9 ? -1 : 1;
    A.dan.dy = hop(k, .5, .64, 18); A.lisa.dy = hop(k, .52, .66, 18); if (A.dan.dy) A.dan.n = 6; if (A.lisa.dy) A.lisa.n = 6;
    later.push(() => { confetti(k, 17, 46);
      const mid = DX + 26, ry = GY - 108, u = span(k, .22, .45);
      if (k > .1 && k < .45) { icon("ring", DX + 2 + (mid - DX - 2) * ease(u), ry, 2); icon("ring", DX + 52 - (DX + 52 - mid) * ease(u), ry, 2); }
      if (k >= .45 && k < .82) { icon("ring", mid, ry, 2); for (let n = 0; n < 5; n++) { const v = span(k, .45 + n * .05, .8); if (v > 0 && v < 1) heartAt(mid + Math.sin(v * 7 + n * 2) * 18, ry - 6 - v * 40, 1 + (n & 1)); } }
      fly("ring", mid, ry, span(k, .82, .97)); });
  },
  bakery(k, A, later, st) {
    const shop = Math.round(W * .48 + Math.min(170, W * .48) * .8);
    A.dan.dy = hop(k, .1, .22, 14); A.lisa.dy = hop(k, .2, .32, 14); if (A.dan.dy) A.dan.n = 6; if (A.lisa.dy) A.lisa.n = 6;
    later.push(() => {
      const cols = ["#ff5c8a", "#58e6a9", "#ffd447", "#b48cff", "#8fe3ff", "#ff8a2a"];
      for (let n = 0; n < 6; n++) { const u = span(k, .02 + n * .05, .2 + n * .05); if (u <= 0 || u >= 1) continue; const tx = n % 2 ? DX + 52 : DX, x = shop + (tx - shop) * u, y = GY - 40 + (GY - 96 - (GY - 40)) * u - Math.sin(u * Math.PI) * 50; r(x - 5, y - 4, 10, 9, "#1b1233"); r(x - 4, y - 3, 8, 3, cols[n]); r(x - 4, y, 8, 1, "#fff4e0"); r(x - 4, y + 1, 8, 3, cols[n]); }
      fly("mac", DX + 26, GY - 100, span(k, .3, .48));
      const v = span(k, .5, .95); if (v > 0 && v < 1) { const x = DX + 26 + v * (W * .7), y = GY - 70 - v * 150 + Math.sin(v * 12) * 4; r(x - 8, y - 6, 16, 12, "#1b1233"); r(x - 7, y - 5, 14, 10, "#c98a5a"); r(x - 7, y - 5, 14, 2, "#e6b07e"); r(x - 1, y - 5, 2, 10, "#ff5c8a"); const fl = Math.floor(time * 12) % 2 ? -4 : 0; r(x - 14, y - 4 + fl, 6, 3, "#ffffff"); r(x + 8, y - 4 + fl, 6, 3, "#ffffff"); if (v < .5) say("US & CANADA", x, y - 16, 1, "#ffffff"); }
    });
  },
  house(k, A, later, st) {
    const d = A.dan, fall = span(k, 0, .2), top = headTop("dan", 0, d.foot);
    d.dy = hop(k, .22, .36, 16); if (d.dy) d.n = 6;
    const hx = Math.round(W * .54 + Math.min(150, W * .42) * .31);
    later.push(() => {
      if (k < .24) icon("key", d.x + 14, -10 + (top + 10 + 20) * ease(fall), 2); else if (k < .5) icon("key", d.x + 14, top + 22, 2);
      if (k > .3) { const u = span(k, .3, .9), bl = Math.floor(time * 3) % 2; if (u < 1) { say("SAVED!", hx, GY - 140, 2, bl ? "#58e6a9" : "#ffffff"); burst(hx, GY - 120, (u * 3) % 1, 10); } }
      fly("house", d.x + 14, top + 22, span(k, .5, .7));
    });
  },
  rocket(k, A, later, st) {
    const px = Math.round(W * .84), lift = span(k, .38, .85);
    A.dan.dy = hop(k, .4, .56, 20); if (A.dan.dy) A.dan.n = 6;
    later.push(() => {
      const n = 3 - Math.floor(span(k, .05, .38) * 3); if (k > .05 && k < .38) say(String(n), px, GY - 70, 3, "#ffd447");
      const y = GY - 8 - Math.pow(lift, 2) * (GY + 30);
      if (lift < 1) rocketAt(px, y, k > .36 ? Math.floor(time * 20) : 0);
      if (k > .36) for (let s = 0; s < 8; s++) { const v = (k * 3 + s / 8) % 1, sy = GY - 8 - Math.pow(Math.max(0, lift - s * .03), 2) * (GY + 30); ctx.globalAlpha = (1 - v) * .8; r(px - 6 + Math.sin(s * 3) * 8 * v, sy + 6 + v * 14, 8 + v * 6, 6, "#e6e4f2"); ctx.globalAlpha = 1; }
      if (k > .38 && k < .6) say("LAUNCH!", px - 40, GY - 130, 2, "#58e6a9");
      fly("rocket", px, 40, span(k, .7, .9));
    });
  },
  flag(k, A, later, st) {
    const fx0 = Math.round(W * .74), u = ease(span(k, .08, .5)), top = GY - 102, y = GY - 40 - (GY - 40 - top) * u;
    A.dan.dy = hop(k, .5, .66, 20); if (A.dan.dy) A.dan.n = 6;
    later.push(() => { const wv = Math.floor(time * 6) % 2; r(fx0 + 2, y - 1, 26, 18, "#1b1233"); r(fx0 + 2, y, 24 + wv, 16, "#ffd447"); r(fx0 + 2, y, 24 + wv, 3, "#fff0a0"); r(fx0 + 9, y + 5, 8, 6, "#ff8a2a"); if (k > .5 && k < .8) burst(fx0 + 14, top + 8, span(k, .5, .7), 10); fly("flag", fx0 + 14, top + 8, span(k, .6, .78)); });
  },
  portal(k, A, later) {
    const cx = Math.round(W * .8), u = ease(span(k, .15, .7));
    ["dan", "lisa", "pup"].forEach(n => { const a = A[n]; if (k > .15) { a.x = a.x + (cx - a.x) * u; a.n = u < 1 ? 2 + Math.floor((k * 70) + (n === "lisa" ? 1 : 0)) % 4 : a.n; a.a *= u > .75 ? Math.max(0, 1 - (u - .75) * 4) : 1; } });
    later.push(() => { if (k > .76) { const b = Math.floor(time * 2.5) % 2; say("PLAYER 1 READY", W / 2, GY - 60, 2, b ? "#ffd447" : "#ffffff"); } });
  }
};
/* things that move all the time in some places */
function ambient(st) {
  const sc = CH[st.i].scene, prevSc = st.i > 0 ? CH[st.i - 1].scene : "", t = time;
  if (sc === "uw" || (st.walking && prevSc === "uw")) { for (let n = 0; n < 70; n++) { const x = (hash(n, 1, 3) * (W + 40) + Math.sin(t + n) * 6 - t * 8) % (W + 40); r((x + W + 40) % (W + 40) - 20, (hash(n, 2, 3) * GY + t * (14 + n % 9)) % GY, n % 4 ? 1 : 2, n % 4 ? 1 : 2, "#ffffff"); } }
  if (sc === "niu") for (let n = 0; n < 14; n++) { const y = (hash(n, 2, 8) * GY + t * 12) % GY, x = hash(n, 1, 8) * W + Math.sin(t * 2 + n) * 10 - (st.camX - st.i * W); r(x, y, 2, 2, ["#e47838", "#ffc05e", "#b8452a"][n % 3]); }
  if (sc === "portal" || sc === "level") { const cx = Math.round(W * .8) - (st.camX - st.i * W); if (sc === "portal") { for (let j = 0; j < 5; j++) { const s = 10 + j * 9 + Math.floor(t * 10 + j * 3) % 6; r(cx - s / 2, GY - 6 - s * 1.6, s, s * 1.6, ["#ffffff", "#c8f2ff", "#72f0ff", "#8a7cff", "#4a2fa0"][j]); } r(cx - 22, GY - 92, 44, 86, "rgba(114,240,255,.12)"); }
    for (let n = 0; n < 8; n++) { const v = (t * .4 + n / 8) % 1; r(hash(n, 4, 2) * W, GY - v * GY, 1, 3, "#58e6a9"); } }
  if (sc === "amberton" || sc === "level" || sc === "portal") for (let n = 0; n < 6; n++) if (Math.floor(t * 2 + n * 1.7) % 4 === 0) r(hash(n, 5, 4) * W, hash(n, 6, 4) * GY * .5, 1, 1, "#ffffff");
}
/* the bag of things collected so far */
function collected(st) {
  const out = [];
  for (let j = 0; j < N; j++) { const c = CH[j]; if (!c.icon) continue; if (j < st.i || (j === st.i && !st.walking && st.k >= (GOT[c.ev] || .5))) out.push(c.icon); }
  return out;
}
const maxSlots = () => Math.floor((W - 14) / 15);
function bagSlot() { const n = Math.min(collected(at(time)).length, maxSlots() - 1); return 13 + n * 15; }
function bag(st) {
  const got = collected(st), m = maxSlots(), show = got.slice(-m);
  if (!show.length) return;
  const w = show.length * 15 + 6;
  ctx.globalAlpha = .82; r(4, H - 17, w, 15, "#1b1233"); ctx.globalAlpha = 1; r(4, H - 17, w, 1, "#4a3f8a");
  show.forEach((n, j) => icon(n, 13 + j * 15, H - 9, 1));
}

/* ---------- music and sound: an original chiptune, synthesized in the browser ---------- */
const SND = { ctx: null, out: null, noise: null, next: 0, step: 0, on: true };
try { SND.on = localStorage.getItem("storySound") !== "off"; } catch (_) {}
function audio() {
  if (!SND.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { SND.ctx = new AC(); } catch (_) { return null; }
    SND.out = SND.ctx.createGain(); SND.out.gain.value = .14; SND.out.connect(SND.ctx.destination);
    const len = SND.ctx.sampleRate * .5, buf = SND.ctx.createBuffer(1, len, SND.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    SND.noise = buf;
  }
  if (SND.ctx.state === "suspended") SND.ctx.resume().catch(() => {});
  return SND.ctx;
}
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function tone(m, at, dur, type = "square", vol = .5, slide) {
  const c = SND.ctx, o = c.createOscillator(), v = c.createGain();
  o.type = type; o.frequency.setValueAtTime(hz(m), at); if (slide) o.frequency.exponentialRampToValueAtTime(hz(m + slide), at + dur);
  v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(vol, at + .008); v.gain.exponentialRampToValueAtTime(.001, at + dur);
  o.connect(v); v.connect(SND.out); o.start(at); o.stop(at + dur + .03);
}
function hiss(at, dur, vol, hp) {
  const c = SND.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain();
  s.buffer = SND.noise; f.type = "highpass"; f.frequency.value = hp; v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(.001, at + dur);
  s.connect(f); f.connect(v); v.connect(SND.out); s.start(at); s.stop(at + dur + .02);
}
/* 8 bars of eighth notes, C – G – Am – F, 136 bpm */
const EIGHTH = 60 / 136 / 2;
const MEL = [72,0,76,79,76,0,74,72, 71,0,74,79,74,0,72,71, 69,0,72,76,72,0,71,69, 65,69,72,77,76,74,72,0,
             76,76,0,79,0,76,74,72, 74,74,0,79,0,74,72,71, 72,0,76,0,81,79,76,74, 77,0,76,0,74,0,71,0];
const ROOTS = [48, 43, 45, 41, 48, 43, 45, 43], TRIAD = { 48: [0, 4, 7], 43: [0, 4, 7], 45: [0, 3, 7], 41: [0, 4, 7] };
function music() {
  const c = SND.ctx; if (!c || !SND.on || !playing) return;
  if (SND.next < c.currentTime) SND.next = c.currentTime + .05;
  while (SND.next < c.currentTime + .2) {
    const at = SND.next, n = SND.step % 64, bar = n >> 3, beat = n & 7, root = ROOTS[bar];
    if (MEL[n]) tone(MEL[n], at, EIGHTH * (MEL[(n + 1) % 64] ? .9 : 1.7), "square", .28);
    tone(root - 12 + (beat % 2 ? 12 : 0), at, EIGHTH * .9, "triangle", .55);
    tone(root + 12 + TRIAD[root][beat % 3], at, EIGHTH * .45, "square", .07);
    if (beat === 0 || beat === 4) tone(40, at, .12, "sine", .7, -14);
    if (beat === 2 || beat === 6) hiss(at, .09, .35, 1800);
    hiss(at, .03, .12, 7000);
    SND.next += EIGHTH; SND.step++;
  }
}
const SFX = {
  get: at => { tone(83, at, .07, "square", .3); tone(88, at + .07, .14, "square", .3); },
  bump: at => { tone(55, at, .1, "square", .35, 7); tone(83, at + .08, .07, "square", .25); tone(88, at + .15, .12, "square", .25); },
  fanfare: at => [72, 76, 79, 84].forEach((m, i) => tone(m, at + i * .09, i === 3 ? .4 : .1, "square", .3)),
  sad: at => [67, 66, 65, 64].forEach((m, i) => tone(m, at + i * .22, .24, "triangle", .5, i === 3 ? -2 : 0)),
  hearts: at => [79, 84, 88].forEach((m, i) => tone(m, at + i * .1, .18, "sine", .35)),
  woof: at => { tone(57, at, .09, "square", .4, -9); tone(57, at + .16, .09, "square", .4, -9); },
  launch: at => { hiss(at, 1.2, .4, 300); tone(48, at, 1.1, "square", .2, 24); },
  save: at => [76, 79, 83, 88].forEach((m, i) => tone(m, at + i * .07, .12, "triangle", .45))
};
/* [chapter event, share of the stay, sound] */
const CUES = { pickup: [[.14, "get"]], howdy: [[.49, "get"]], ra: [[.66, "get"]], cap: [[.22, "fanfare"]], cap2: [[.22, "fanfare"]], cry: [[.11, "get"], [.38, "sad"]],
  block: [[.14, "bump"]], blocks: [[.08, "bump"], [.26, "bump"], [.44, "bump"], [.62, "bump"]], lisa: [[.36, "hearts"]], wedding: [[.45, "fanfare"]],
  bakery: [[.3, "get"]], house: [[.3, "save"]], rocket: [[.38, "launch"]], pup: [[.36, "woof"]], flag: [[.5, "fanfare"]], portal: [[.76, "save"]] };
const CUE_LIST = []; CH.forEach((c, i) => (CUES[c.ev] || []).forEach(q => CUE_LIST.push([arrive(i) + STAY[i] * q[0], q[1]])));
function cues(from, to) {
  const c = SND.ctx; if (!c || !SND.on || to <= from || to - from > .5) return;
  CUE_LIST.forEach(q => { if (q[0] > from && q[0] <= to) SFX[q[1]](c.currentTime + .02); });
}

/* ---------- page ---------- */
const scrub = $("storyScrub"), ticks = $("storyTicks"), play = $("storyPlay"), clock = $("storyTime"), full = $("storyFull"), stageEl = cv.parentNode;
const fmt = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const tickEls = CH.map((c, i) => {
  const b = document.createElement("button"); b.type = "button"; b.className = c.side ? "side" : "";
  b.style.left = (arrive(i) / TOTAL * 100) + "%"; b.textContent = c.y === "Next" ? "Next" : "’" + c.y.slice(2, 4);
  b.setAttribute("aria-label", c.y + ": " + c.title); b.title = c.y + ": " + c.title;
  b.addEventListener("click", () => seek(arrive(i) + .05));
  ticks.append(b); return b;
});
let shown = -1;
function caption() {
  const st = at(time), lt = time - START[st.i];
  let ci = st.i; if (lt < WALK * .55) ci = st.i - 1;
  const on = ci >= 0 && !(st.walking && lt > WALK * .3 && lt < WALK * .8);
  $("storyCap").classList.toggle("off", !on);
  if (ci < 0) ci = 0;
  if (ci !== shown) {
    shown = ci; const c = CH[ci];
    $("storyWhen").textContent = c.y; $("storyKind").textContent = c.side ? "Side quest" : "Main quest"; $("storyKind").classList.toggle("side", !!c.side);
    $("storyTitle").textContent = c.title; $("storyText").textContent = c.text; $("storyLink").hidden = !c.link;
    cv.setAttribute("aria-label", "Pixel art scene: " + c.title);
    tickEls.forEach((b, n) => n === ci ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"));
  }
  scrub.value = Math.round(time / TOTAL * 1000); scrub.setAttribute("aria-valuetext", fmt(time) + ", " + CH[ci].y + " " + CH[ci].title);
  clock.textContent = fmt(time) + " / " + fmt(TOTAL);
  play.textContent = playing ? "Pause" : time >= TOTAL - .01 ? "Replay" : "Play";
}
function frame(now) {
  raf = 0; if (!active) return;
  const dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
  if (playing) { const was = time; time += dt; if (time >= TOTAL) { time = TOTAL; playing = false; } cues(was, time); music(); }
  draw(); caption();
  if (playing) raf = requestAnimationFrame(frame);
}
const kick = () => { if (!raf && active) { last = 0; raf = requestAnimationFrame(frame); } };
function seek(t) { time = Math.max(0, Math.min(TOTAL, t)); draw(); caption(); }
function setPlay(on) {
  playing = on; if (on && time >= TOTAL - .01) time = 0;
  if (on && SND.on) audio(); else if (SND.ctx) SND.next = 0;
  caption(); if (on) kick();
}
const soundBtn = $("storySound");
function soundLabel() { if (soundBtn) { soundBtn.textContent = SND.on ? "Sound on" : "Sound off"; soundBtn.setAttribute("aria-pressed", String(SND.on)); } }
if (soundBtn) soundBtn.addEventListener("click", () => { SND.on = !SND.on; try { localStorage.setItem("storySound", SND.on ? "on" : "off"); } catch (_) {} if (SND.on && playing) audio(); SND.next = 0; soundLabel(); });
soundLabel();
play.addEventListener("click", () => setPlay(!playing));
scrub.addEventListener("input", () => seek(scrub.value / 1000 * TOTAL));
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
window.addEventListener("keydown", e => {
  if (!active || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
  const tag = e.target && e.target.tagName;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); const st = at(time), cur = time >= arrive(st.i) ? st.i : st.i - 1; seek(arrive(Math.max(0, Math.min(N - 1, cur + (e.key === "ArrowRight" ? 1 : -1)))) + .05); }
  if (e.key === " " && tag !== "BUTTON" && tag !== "A") { e.preventDefault(); setPlay(!playing); }
});
cv.addEventListener("click", () => setPlay(!playing));
if (full) {
  if (!document.fullscreenEnabled) full.hidden = true;
  full.addEventListener("click", () => { try { if (document.fullscreenElement) document.exitFullscreen(); else $("storyScreen").requestFullscreen().catch(() => {}); } catch (_) {} });
  document.addEventListener("fullscreenchange", () => { full.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; setTimeout(() => { draw(); caption(); }, 60); });
}
window.addEventListener("resize", () => { if (active) { draw(); caption(); } });
if (document.fonts) document.fonts.ready.then(() => { if (active) draw(); });

let started = false;
window.Story = {
  setActive(on) {
    active = on;
    if (!on) { playing = false; if (raf) cancelAnimationFrame(raf); raf = 0; return; }
    if (!started) { started = true; if (still()) time = arrive(0) + .05; }
    draw(); caption();
    if (!still() && time < TOTAL - .01) setPlay(true);
  },
  /* used for testing */
  peek() { const st = at(time); return { time, total: TOTAL, playing, i: st.i, walking: st.walking, k: st.k, bag: collected(st), arrive: CH.map((c, i) => arrive(i)), chapters: CH.map(c => ({ y: c.y, title: c.title, text: c.text })) }; },
  seek, play: setPlay
};
caption();
})();
