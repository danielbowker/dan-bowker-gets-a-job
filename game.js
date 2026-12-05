/* Offer Quest: a small 16-bit side-scroller about landing a job. */
(function () {
"use strict";
const W = 480, H = 270, GROUND = 236, STEP = 1000 / 60;
const cv = document.getElementById("game");
if (!cv) return;
let g = cv.getContext("2d");
const FONT = '"Jersey 25","Arial Narrow",sans-serif';

const HEROES = {
  dan:      { name: "Dan",      w: 59, h: 84, bw: 26, bh: 70, speed: 2.4, jump: -9.4,  jumps: 1, reach: 50, dmg: 2,   cool: 22 },
  lisa:     { name: "Lisa",     w: 59, h: 84, bw: 24, bh: 70, speed: 2.6, jump: -8.6,  jumps: 2, reach: 42, dmg: 1.5, cool: 18 },
  penelope: { name: "Penelope", w: 59, h: 56, bw: 30, bh: 40, speed: 3.2, jump: -10,   jumps: 1, reach: 0,  dmg: 1,   cool: 20 }
};
const ORDER = ["dan", "penelope", "lisa"];
const img = {};
function load(key, src) { const i = new Image(); i.onload = () => { draw(); if (posterOn) drawPoster(); }; i.src = src; img[key] = i; }
let posterOn = false, posterRaf = 0, posterTick = 0, posterLast = 0;
ORDER.forEach(k => load(k, "img/" + k + "-sheet.png"));
/* [sheet x, width, height, anchor x, lift] in sheet pixels (2 per game pixel).
   Poses: 0-1 idle, 2-5 run, 6 jump, 7-8 attack, 9 hurt. */
const FRAMES = {"dan":[[0,112,168,55,0],[114,106,169,49,-1],[222,136,163,69,-2],[360,110,167,52,0],[472,140,160,66,-4],[614,113,170,48,0],[729,103,146,51,0],[834,139,167,67,0],[975,161,167,73,-1],[1138,130,167,55,0]],"lisa":[[0,88,168,49,0],[90,85,168,49,-1],[177,103,159,51,-1],[282,91,153,46,0],[375,92,160,41,0],[469,134,151,63,-6],[605,92,138,49,0],[699,142,158,59,0],[843,149,165,57,0],[994,123,155,63,0]],"penelope":[[0,111,112,55,0],[113,104,112,52,0],[219,122,101,61,-2],[343,118,91,59,-3],[463,113,101,57,-4],[578,130,102,65,-4],[710,113,97,56,0],[825,132,92,66,-1],[959,127,101,58,0],[1088,120,81,60,0]]};
load("team", "img/team.webp");

const STAGES = [
  { name: "Application Avenue", len: 2300, tip: "Collect resumes. Knock out rejection emails." },
  { name: "Recruiter Row",      len: 2800, tip: "Screening bots take three hits." },
  { name: "Final Round",        len: 480,  tip: "Beat the Gatekeeper to get the offer." }
];

let choice = "dan", mode = "title", stage = 0, t = 0, cam = 0, score = 0, stageScore = 0, hp = 5, best = 0;
let p, foes = [], items = [], shots = [], bits = [], boss = null, active = false, muted = true, audio = null, msgT = 0, winT = 0;
const keys = { left: false, right: false }, queued = { jump: false, hit: false, swap: false };
try { best = Number(localStorage.getItem("offerQuestBest")) || 0; } catch (_) {}

/* ---------- sound ---------- */
function beep(f, d, type, slide) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), v = audio.createGain(), n = audio.currentTime;
    o.type = type || "square"; o.frequency.setValueAtTime(f, n);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, n + d);
    v.gain.setValueAtTime(0.05, n); v.gain.exponentialRampToValueAtTime(0.001, n + d);
    o.connect(v); v.connect(audio.destination); o.start(n); o.stop(n + d);
  } catch (_) {}
}

/* ---------- level setup ---------- */
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function foe(type, x, y) {
  const d = { mail: [26, 18, 1], ghost: [26, 30, 2], bot: [30, 40, 3] }[type];
  return { type, x, y, baseY: y, w: d[0], h: d[1], hp: d[2], flash: 0, hitBy: 0, phase: x % 60 };
}
function buildStage(n) {
  stage = n; cam = 0; foes = []; items = []; shots = []; bits = []; boss = null; t = 0;
  stageScore = score;
  const r = rng(97 + n * 31), len = STAGES[n].len;
  if (n < 2) {
    const kinds = n === 0 ? ["mail", "mail", "ghost"] : ["mail", "bot", "ghost", "bot"];
    for (let x = 430, i = 0; x < len - 260; x += 150 + Math.floor(r() * 80), i++) {
      const k = kinds[i % kinds.length];
      const y = k === "bot" ? GROUND - 40 : k === "ghost" ? 150 + r() * 30 : (i % 2 ? GROUND - 24 : GROUND - 64);
      foes.push(foe(k, x, y));
    }
    for (let x = 240, i = 0, snack = n; x < len - 200; x += 120 + Math.floor(r() * 70), i++)
      items.push({ type: i % 7 === 4 ? (snack++ % 2 ? "bar" : "drink") : i % 11 === 6 ? "star" : "resume", x, y: i % 3 === 1 ? 138 : 196 });
  } else {
    boss = { x: 372, y: GROUND - 116, w: 78, h: 116, hp: 24, max: 24, flash: 0, hitBy: 0, timer: 100, count: 0, dead: 0 };
    items.push({ type: "resume", x: 120, y: 196 }, { type: "resume", x: 200, y: 138 });
  }
  const keep = p ? p.hero : (choice === "team" ? "dan" : choice);
  p = { hero: keep, x: 60, y: GROUND, vx: 0, vy: 0, face: 1, used: 0, atk: 0, cool: 0, id: 0, inv: 60, hurt: 0, run: 0, star: 0 };
}
function newGame() {
  score = 0; hp = 5; p = null; buildStage(0); mode = "intro"; msgT = 110; beep(440, .15, "square", 880);
}

/* ---------- helpers ---------- */
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const body = () => { const h = HEROES[p.hero]; return { x: p.x - h.bw / 2, y: p.y - h.bh, w: h.bw, h: h.bh }; };
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) bits.push({ x, y, vx: Math.cos(i / n * 6.283) * (1 + i % 3), vy: Math.sin(i / n * 6.283) * (1 + i % 2) - 1, life: 24 + i % 10, color });
}
function word(x, y, text, color) { bits.push({ x, y, vx: 0, vy: -.6, life: 40, color: color || "#ffd447", text }); }
function hurt(fromX) {
  if (p.inv > 0 || p.star > 0 || mode !== "play") return;
  hp--; p.inv = 75; p.hurt = 24; p.atk = 0; p.vy = -4; p.vx = p.x < fromX ? -5 : 5; burst(p.x, p.y - 40, "#ff5c8a", 10); beep(180, .25, "sawtooth", 60);
  if (hp <= 0) { mode = "over"; saveBest(); }
}
function saveBest() { if (score > best) { best = score; try { localStorage.setItem("offerQuestBest", String(best)); } catch (_) {} } }
function damage(e, dmg, id) {
  if (e.hitBy === id || e.hp <= 0) return false;
  e.hitBy = id; e.hp -= dmg; e.flash = 8; beep(300, .08, "square", 120);
  burst(e.x + e.w / 2, e.y + e.h / 2, "#ffd447", 7);
  if (e === boss) {
    word(e.x, e.y - 4, ["Great answer!", "Nice example!", "Strong story!"][id % 3]);
    if (e.hp <= 0) { e.dead = 100; score += 1000; shots = []; foes = []; beep(200, .8, "square", 900); }
  } else if (e.hp <= 0) {
    score += { mail: 50, ghost: 100, bot: 150 }[e.type];
    word(e.x, e.y, { mail: "Next!", ghost: "Followed up!", bot: "Passed!" }[e.type], "#58e6a9");
  }
  return true;
}
function swap() {
  if (choice !== "team") return;
  p.hero = ORDER[(ORDER.indexOf(p.hero) + 1) % 3]; p.used = Math.min(p.used, HEROES[p.hero].jumps);
  burst(p.x, p.y - 30, "#72c4ff", 14); word(p.x - 14, p.y - 90, HEROES[p.hero].name + "!", "#fff"); beep(620, .1, "triangle", 900);
}

/* ---------- update ---------- */
function update() {
  t++;
  bits.forEach(b => { b.x += b.vx; b.y += b.vy; if (!b.text) b.vy += .12; b.life--; });
  bits = bits.filter(b => b.life > 0);
  if (mode === "intro") { if (--msgT <= 0) mode = "play"; return; }
  if (mode === "clear") { if (--msgT <= 0) { buildStage(stage + 1); hp = Math.min(5, hp + 1); mode = "intro"; msgT = 110; } return; }
  if (mode === "win") { winT++; if (winT % 5 === 0) bits.push({ x: Math.random() * W, y: -4, vx: Math.random() - .5, vy: .4, life: 150, color: ["#ffd447", "#ff5c8a", "#58e6a9", "#72c4ff"][winT % 4] }); return; }
  if (mode !== "play") return;

  const h = HEROES[p.hero], len = STAGES[stage].len;
  const want = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  if (want) p.face = want;
  p.vx += (want * h.speed - p.vx) * .35;
  p.x = Math.max(16, Math.min(len - 16, p.x + p.vx));
  if (queued.swap) swap();
  if (queued.jump && p.used < HEROES[p.hero].jumps) { p.vy = HEROES[p.hero].jump; p.used++; beep(300, .12, "square", 600); if (p.used > 1) burst(p.x, p.y, "#fff", 8); }
  if (queued.hit && p.cool <= 0) {
    const c = HEROES[p.hero]; p.atk = 14; p.cool = c.cool; p.id++;
    if (p.hero === "penelope") { shots.push({ mine: true, x: p.x + p.face * 24, y: p.y - 40, w: 14, h: 30, vx: p.face * 5.5, life: 24, id: p.id }); word(p.x + p.face * 20 - 14, p.y - 58, "Woof!", "#fff"); beep(520, .09, "sawtooth", 260); }
    else beep(160, .07, "square", 320);
  }
  queued.jump = queued.hit = queued.swap = false;
  p.vy += .5; p.y += p.vy;
  if (p.y >= GROUND) { p.y = GROUND; p.vy = 0; p.used = 0; }
  if (p.hurt > 0) p.hurt--; if (p.y >= GROUND) p.run += Math.abs(p.vx);
  if (p.cool > 0) p.cool--; if (p.inv > 0) p.inv--; if (p.star > 0) p.star--;

  const me = body(), c = HEROES[p.hero];
  let swing = null;
  if (p.atk > 0) {
    if (c.reach && p.atk > 5) swing = { x: p.face > 0 ? p.x : p.x - c.reach, y: p.y - c.bh - 4, w: c.reach, h: c.bh + 4 };
    p.atk--;
  }
  const targets = boss && !boss.dead ? foes.concat(boss) : foes;
  if (swing) targets.forEach(e => { if (overlap(swing, e)) damage(e, c.dmg, p.id); });

  foes.forEach(e => {
    if (e.flash > 0) e.flash--;
    if (e.x - cam > W + 40) return;
    if (e.type === "mail") { e.x -= 1.5; e.y = e.baseY + Math.sin((t + e.phase) * .12) * 3; }
    else if (e.type === "ghost") { e.x += Math.sign(p.x - e.x) * .55; e.y = e.baseY + Math.sin((t + e.phase) * .05) * 28; }
    else e.x -= .8;
    if (e.hp > 0 && overlap(me, e)) { if (p.star > 0) damage(e, 9, -t); else hurt(e.x); }
  });
  foes = foes.filter(e => e.hp > 0 && e.x > cam - 80);

  shots.forEach(s => {
    s.x += s.vx; s.life--;
    const box = { x: s.x - s.w / 2, y: s.y, w: s.w, h: s.h };
    if (s.mine) (boss && !boss.dead ? foes.concat(boss) : foes).forEach(e => { if (s.life > 0 && overlap(box, e) && damage(e, HEROES.penelope.dmg, s.id)) s.life = 0; });
    else {
      if (swing && overlap(swing, box)) { s.life = 0; score += 25; burst(s.x, s.y, "#fff4dc", 8); }
      else if (overlap(me, box)) { hurt(s.x); s.life = 0; }
      shots.forEach(m => { if (m.mine && m.life > 0 && s.life > 0 && Math.abs(m.x - s.x) < 18 && m.y < s.y + s.h && m.y + m.h > s.y) { s.life = 0; m.life = 0; score += 25; burst(s.x, s.y, "#fff4dc", 8); } });
    }
  });
  shots = shots.filter(s => s.life > 0 && s.x > cam - 40 && s.x < cam + W + 40);

  items = items.filter(i => {
    if (!overlap(me, { x: i.x - 10, y: i.y - 11, w: 20, h: 22 })) return true;
    if (i.type === "resume") { score += 100; word(i.x - 14, i.y - 12, "+100"); beep(880, .08, "square", 1320); }
    else if (i.type === "drink" || i.type === "bar") { hp = Math.min(5, hp + 1); word(i.x - 26, i.y - 14, i.type === "drink" ? "Energy drink!" : "Energy bar!", "#58e6a9"); beep(500, .2, "triangle", 1000); }
    else { p.star = 360; word(i.x - 24, i.y - 12, "Referral!"); beep(660, .4, "square", 1500); }
    burst(i.x, i.y, "#ffd447", 8); return false;
  });

  if (boss) {
    if (boss.flash > 0) boss.flash--;
    if (boss.dead) {
      if (boss.dead % 8 === 0) burst(boss.x + Math.random() * boss.w, boss.y + Math.random() * boss.h, "#ff9d4d", 10);
      if (--boss.dead <= 0) { score += hp * 200; saveBest(); mode = "win"; winT = 0; bits = []; boss = null; }
    } else {
      p.x = Math.min(p.x, boss.x - c.bw / 2 + 4);
      if (--boss.timer <= 0) {
        boss.count++;
        const low = boss.count % 2 === 0;
        shots.push({ mine: false, x: boss.x, y: low ? GROUND - 22 : GROUND - 84, w: 26, h: 18, vx: boss.hp <= 12 ? -3.4 : -2.6, life: 220, id: 0 });
        boss.timer = boss.hp <= 12 ? 68 : 90; beep(120, .12, "sawtooth", 90);
        if (boss.count % 6 === 0) items.push({ type: boss.count % 12 ? "drink" : "bar", x: 60 + (boss.count * 37) % 180, y: 196 });
      }
      if (overlap(body(), { x: boss.x + 10, y: boss.y, w: boss.w - 10, h: boss.h })) hurt(boss.x);
    }
  }

  cam += (Math.max(0, Math.min(len - W, p.x - 170)) - cam) * .2;
  if (!boss && stage < 2 && p.x > len - 70) { score += 500; mode = "clear"; msgT = 140; beep(523, .5, "square", 1046); saveBest(); }
}

/* ---------- drawing ---------- */
function rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }
function text(s, x, y, size, color, align) {
  g.font = "400 " + Math.round(size * 1.3) + "px " + FONT; g.textAlign = align || "left"; g.textBaseline = "alphabetic";
  g.fillStyle = "#0b0820"; [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 2]].forEach(o => g.fillText(s, x + o[0], y + o[1]));
  g.fillStyle = color || "#fff"; g.fillText(s, x, y);
}

/* ---------- art: drawn with the same pixel kit as My story ---------- */
const paint = (w, h, fn, gy) => window.PixKit.paint(w, h, gy === undefined ? GROUND : gy, fn);
const scenery = {}, art = {};
let dimBy = .45;
function whiten(c) { const o = document.createElement("canvas"); o.width = c.width; o.height = c.height; const x = o.getContext("2d"); x.drawImage(c, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#fff"; x.fillRect(0, 0, o.width, o.height); return o; }
/* each sprite: [canvas width, height, x offset, y offset, draw(K, frame, variant)] */
const STEEL = ["#3c4466", "#66729a", "#97a4c8", "#d4dcf2"];
const ART = {
  mail: [44, 30, 4, 6, (K, f) => {
    K.obj(() => {
      const wy = f ? 2 : 8; K.poly([[30, 10], [42, wy], [41, wy + 4], [36, 14], [30, 16]], (x, y) => y < wy + 3 ? "#ffffff" : "#d8def5");
      K.R(4, 6, 26, 18, "#efe3c8"); K.R(4, 6, 26, 1, "#fff8ea"); K.R(28, 6, 2, 18, "#cdbd9c"); K.R(4, 22, 26, 2, "#d9c8a6");
      K.poly([[4, 24], [17, 14], [30, 24]], "#e6d7b7");
      K.poly([[4, 6], [17, 17], [30, 6]], (x, y) => y < 9 ? "#f7ecd6" : "#e2d2b0");
      K.ball(17, 16, 6, ["#7a1028", "#c8243f", "#ff5470", "#ffc0cc"]);
      K.ptext("NO", 17, 14, 1, "#ffffff");
    });
  }],
  ghost: [36, 42, 5, 6, (K, f) => {
    K.obj(() => {
      K.ball(18, 18, 13, ["#7d88c8", "#b9c2ee", "#e9edff", "#ffffff"]);
      for (let y = 18; y < 34; y++) for (let x = 5; x < 31; x++) { const edge = 33 + Math.round(Math.sin((x + f * 3) * .75) * 2); if (y > edge) continue; K.S(x, y, x > 25 ? "#9aa5df" : x < 9 ? "#f3f5ff" : (x + y) % 7 === 0 && x > 18 ? "#c9d0f3" : "#e1e6fd"); }
      K.R(11, 15, 4, 6, "#1b1233"); K.R(21, 15, 4, 6, "#1b1233"); K.S(12, 16, "#ffffff"); K.S(22, 16, "#ffffff");
      K.R(15, 24, 6, 4, "#1b1233"); K.R(16, 25, 4, 2, "#5a3a6e");
      K.R(7, 21, 3, 2, "#ffb3c8"); K.R(26, 21, 3, 2, "#ffb3c8");
    });
  }],
  bot: [42, 60, 6, 13, (K, f) => {
    K.obj(() => {
      K.R(20, 2, 2, 11, "#2c2f4f"); K.ball(21, 3, 3, f ? ["#7a1028", "#c8243f", "#ff5470", "#ffffff"] : ["#5a2440", "#7a2440", "#a33a5a", "#d06080"]);
      const box = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w; K.S(x + i, y + j, j < 2 ? STEEL[3] : u < .18 ? STEEL[2] : u > .82 ? STEEL[0] : (K.bay(i, j) > .85 ? STEEL[2] : STEEL[1])); } };
      box(8, 13, 26, 20); K.R(11, 17, 20, 10, "#14112e"); K.R(11, 17, 20, 2, "#2a2552");
      K.R(13 + f * 8, 20, 6, 4, "#ff4066"); K.R(14 + f * 8, 21, 2, 1, "#ffc0cc");
      [9, 32].forEach(x => K.R(x, 30, 1, 1, "#2c2f4f"));
      box(6, 32, 30, 16); K.R(10, 35, 22, 9, "#2c2f4f"); K.ptext("ATS", 21, 37, 1, "#ffd447");
      K.R(2, 34 + f, 4, 10, STEEL[1]); K.R(36, 35 - f, 4, 10, STEEL[1]); K.R(2, 34 + f, 1, 10, STEEL[2]);
      K.R(11, 48, 7, 5 - f * 2, STEEL[0]); K.R(24, 48, 7, 3 + f * 2, STEEL[0]); K.R(10, 52 - f * 2, 9, 2, "#2c2f4f"); K.R(23, 50 + f * 2, 9, 2, "#2c2f4f");
    });
  }],
  boss: [104, 150, 14, 24, (K, f, v) => {
    const eye = v === "d" ? "#ffffff" : v === "a" ? "#ff4066" : "#72f0ff", eyeHi = v === "a" ? "#ffc0cc" : "#e8fdff";
    K.obj(() => {
      K.R(51, 6, 4, 18, "#2c2f4f"); K.ball(53, 6, 6, f ? ["#7a1028", "#e8365d", "#ff7a90", "#ffffff"] : ["#8a5a12", "#c98f1f", "#ffd447", "#fff7c0"]);
      const box = (x, y, w, h, ramp) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w; let c = j < 3 ? ramp[3] : u < .12 ? ramp[2] : u > .86 ? ramp[0] : ramp[1]; if (u >= .12 && u <= .86 && K.bay(i + x, j + y) > .9 - j / h * .2) c = ramp[0 + (u < .5 ? 2 : 0)]; K.S(x + i, y + j, c); } };
      box(18, 24, 70, 54, STEEL);
      K.R(24, 33, 58, 36, "#120f2c"); K.R(24, 33, 58, 3, "#2a2552");
      const ang = v === "a";
      K.R(32, 42, 13, 8, eye); K.R(61, 42, 13, 8, eye); K.R(33, 43, 4, 2, eyeHi); K.R(62, 43, 4, 2, eyeHi);
      if (ang) { K.poly([[30, 37], [46, 41], [46, 39], [30, 35]], eye); K.poly([[76, 37], [60, 41], [60, 39], [76, 35]], eye); } else { K.R(31, 38, 15, 2, eye); K.R(60, 38, 15, 2, eye); }
      for (let i = 0; i < 7; i++) K.R(33 + i * 6, 58 + (v === "d" ? i % 2 * 3 : ang ? i % 2 * 2 : 0), 5, 4, eye);
      [[21, 27], [84, 27], [21, 74], [84, 74]].forEach(p => K.R(p[0], p[1], 2, 2, "#2c2f4f"));
      box(14, 78, 78, 52, ["#2e3456", "#525f85", "#7d8ab0", "#aeb9da"]);
      K.R(24, 86, 58, 20, "#fff1dd"); K.R(24, 86, 58, 3, "#ffffff"); K.R(24, 103, 58, 3, "#d7c4a6");
      K.ptext("ATS", 53, 91, 2, "#c8243f");
      [0, 1, 2].forEach(i => K.R(26, 112 + i * 5, 54, 2, "#2c3050"));
      K.R(24, 130, 22, 12, STEEL[0]); K.R(60, 130, 22, 12, STEEL[0]); K.R(22, 140, 26, 4, "#2c2f4f"); K.R(58, 140, 26, 4, "#2c2f4f");
    });
  }],
  arm: [20, 34, 3, 3, K => { K.obj(() => { for (let j = 0; j < 24; j++) for (let i = 0; i < 10; i++) K.S(4 + i, 4 + j, i < 3 ? STEEL[2] : i > 7 ? STEEL[0] : STEEL[1]); K.ball(9, 28, 5, STEEL); }); }],
  resume: [24, 30, 10, 13, (K, f) => {
    K.obj(() => {
      K.R(2, 2, 16, 22, "#ffffff"); K.R(16, 2, 2, 22, "#d6dbf2"); K.R(2, 22, 16, 2, "#dfe3f6"); K.poly([[13, 2], [18, 2], [18, 7]], "#c9cfe8");
      K.R(4, 5, 5, 5, "#3fa9ff"); K.R(5, 6, 3, 2, "#ffe0c0"); K.R(5, 8, 3, 2, "#2f63c9"); K.R(10, 5, 5, 1, "#3a3560"); K.R(10, 8, 4, 1, "#8d88ab");
      [12, 15, 18].forEach(y => K.R(4, y, 11, 1, "#8d88ab")); K.R(4, 12, 4, 1, "#3a3560");
      K.R(13, 0, 3, 7, "#ffd447"); K.R(13, 0, 1, 7, "#fff1a0");
      if (f) { K.S(1, 1, "#ffffff"); K.S(20, 12, "#ffffff"); }
    });
  }],
  drink: [20, 34, 9, 15, K => {
    K.obj(() => {
      const ramp = ["#0b6b62", "#14b8a6", "#5ee8d0", "#c6fff2"];
      for (let j = 4; j < 28; j++) for (let i = 0; i < 12; i++) { const u = i / 12; K.S(3 + i, j, j < 6 || j > 25 ? (u < .4 ? "#e8ecff" : "#aab3d6") : u < .15 ? ramp[2] : u < .3 ? ramp[3] : u > .8 ? ramp[0] : ramp[1]); }
      K.R(5, 2, 8, 2, "#c9cfe8"); K.R(7, 1, 4, 1, "#8d88ab");
      K.poly([[10, 9], [6, 16], [9, 16], [7, 23], [12, 14], [9, 14], [11, 9]], "#ffd447");
    });
  }],
  bar: [36, 22, 18, 10, K => {
    K.obj(() => {
      K.poly([[2, 4], [7, 6], [7, 15], [2, 17], [4, 10]], "#e6e8f6"); K.poly([[33, 4], [28, 6], [28, 15], [33, 17], [31, 10]], "#c9cde2");
      for (let j = 5; j < 17; j++) for (let i = 7; i < 29; i++) K.S(i, j, j < 7 ? "#ffc27a" : j > 14 ? "#c2410c" : (i + j) % 9 === 0 ? "#ff9d4d" : "#ff8a2a");
      K.R(12, 8, 12, 5, "#5a2a14"); K.ptext("BAR", 18, 8, 1, "#ffe9a8");
    });
  }],
  star: [32, 32, 16, 17, (K, f) => {
    K.obj(() => {
      const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14; pts.push([16 + Math.cos(a) * r, 17 + Math.sin(a) * r]); }
      K.poly(pts, (x, y) => { const l = (16 - x) * .5 + (16 - y); return f ? (l > 6 ? "#ffffff" : l > -4 ? "#fff3b0" : "#ffd447") : (l > 6 ? "#fff3b0" : l > -4 ? "#ffd447" : "#e0a020"); });
      K.R(13, 14, 2, 4, "#1b1233"); K.R(18, 14, 2, 4, "#1b1233");
    });
  }],
  door: [64, 100, 7, 92, K => {
    K.obj(() => {
      K.walls(4, 14, 56, 82, "stone", 4); K.R(2, 12, 60, 4, "#e1dcee");
      for (let j = 0; j < 72; j++) for (let i = 0; i < 36; i++) { const arch = j < 10 && Math.hypot(i - 17.5, j - 10) > 18; if (arch) continue; K.S(14 + i, 24 + j, K.bay(i, j) < (1 - j / 72) * .6 ? "#c8fff0" : j % 9 === 0 ? "#2fae78" : "#58e6a9"); }
      K.R(14, 94, 36, 2, "#17624a"); K.R(0, 0, 64, 12, "#2a2f8f"); K.R(0, 0, 64, 1, "#5b62d6"); K.ptext("NEXT", 32, 2, 2, "#ffd447");
    });
  }]
};
function spr(name, f = 0, v = "") {
  const key = name + f + v; let a = art[key];
  if (!a) { const d = ART[name]; const c = paint(d[0], d[1], K => d[4](K, f, v), d[1]); a = art[key] = { c, white: null, ox: d[2], oy: d[3] }; }
  return a;
}
function blit(name, x, y, o = {}) {
  const a = spr(name, o.f || 0, o.v || ""), c = o.white ? (a.white || (a.white = whiten(a.c))) : a.c;
  g.drawImage(c, Math.round(x - a.ox), Math.round(y - a.oy));
}

/* ---------- scenery ---------- */
function makeScene(n) {
  const S = {};
  if (n === 0) {
    S.back = paint(W, H, K => { K.sky(["#0e0c33", "#1d1a55", "#34287a", "#5a3a8e", "#8a4a96"]); K.stars(90, 3, 150); K.moon(400, 40, 11); });
    S.far = paint(960, H, K => { K.skyline(GROUND - 30, "#2a2560", 4, "#8fb0ff", 80); K.treeline(GROUND - 22, ["#1d2a3a", "#26384a", "#33495a", "#425c6a"], 5, 9); });
    S.near = paint(960, H, K => street(K, ["NOW HIRING", "SNACKS", "COPY SHOP", "JOBS", "WIFI"], ["brick", "tan", "maroon", "stone"], ["#ff5c8a", "#3fa9ff", "#58e6a9"], .6, 1));
    S.ground = paint(W, H - GROUND + 3, K => K.ground("night"), 0);
  } else if (n === 1) {
    S.back = paint(W, H, K => { K.sky(["#3a1c63", "#7a2f78", "#d24f6e", "#ff8a5c", "#ffc27a"]); K.sun(250, GROUND - 70, 18, ["#ff6a2a", "#ff8a3a", "#ffb04f", "#ffe08a"], "#ffa060");
      K.range([[.15, 90, .26], [.45, 70, .3], [.78, 84, .28]], GROUND - 20, ["#3c2350", "#5a2f66", "#8a4a7e", "#c27a96"], ["#d8a8c8", "#ffe2ee"], 9, .26); });
    S.far = paint(960, H, K => { K.skyline(GROUND - 26, "#4a2350", 8, "#ffb98a", 90); });
    S.near = paint(960, H, K => street(K, ["TALENT CO", "NOW HIRING", "HR", "APPLY HERE", "SMOOTHIES"], ["glass", "concrete", "brick", "glass"], ["#ffb03a", "#ff5c8a", "#58e6a9"], .3, 2));
    S.ground = paint(W, H - GROUND + 3, K => K.ground("side"), 0);
  } else {
    S.back = paint(W, H, K => {
      K.sky(["#0b0a2a", "#17143f", "#251f5a", "#33296e"]); K.stars(40, 6, 70); K.skyline(GROUND - 60, "#1a1644", 3, "#ffd987", 70);
      K.walls(0, 0, W, 44, "concrete", 2); K.walls(0, GROUND - 64, W, 64, "concrete", 3);
      for (let x = 0; x < W; x += 120) { K.walls(x, 44, 14, GROUND - 108, "concrete", 4); K.R(x + 14, 44, 2, GROUND - 108, "#6e6b86"); }
      K.R(0, 44, W, 3, "#6e6b86"); K.R(0, GROUND - 66, W, 3, "#e1dcee"); K.R(0, GROUND - 63, W, 1, "#6e6b86");
    });
    S.far = null;
    S.near = paint(960, H, K => {
      for (let x = 40; x < 960; x += 220) { K.obj(() => { K.R(x - 9, GROUND - 18, 18, 18, "#c9703f"); K.R(x - 11, GROUND - 20, 22, 4, "#a8572f"); K.R(x - 7, GROUND - 14, 3, 12, "#e08a52"); }); K.bush(x, GROUND - 18, 14, K.G.oak); }
      for (let x = 150; x < 960; x += 220) K.obj(() => { K.R(x, GROUND - 40, 40, 4, "#6b4a35"); K.R(x, GROUND - 40, 40, 1, "#a37555"); K.R(x + 3, GROUND - 36, 3, 36, "#4a3022"); K.R(x + 34, GROUND - 36, 3, 36, "#4a3022"); K.R(x + 6, GROUND - 52, 14, 12, "#2c2f4f"); K.R(x + 8, GROUND - 50, 10, 7, "#8fe3ff"); K.R(x + 24, GROUND - 46, 8, 6, "#fff4e0"); });
    });
    S.ground = paint(W, H - GROUND + 3, K => K.ground("indoor"), 0);
  }
  scenery[n] = S;
}
/* a row of shops along the street, with lamps and trees between them */
function street(K, signs, walls, awn, lit, seed) {
  let x = 12, i = 0;
  while (x < 880) {
    const w = 112 + Math.floor(K.hash(i, 1, seed) * 40), h = 90 + Math.floor(K.hash(i, 2, seed) * 50), wall = walls[i % walls.length];
    K.hall({ x, w, h, wall, floors: 2, wsp: 17, ww: 7, lit, seed: i + seed * 5, trim: "#d9d2ea", frame: wall === "glass" ? "#c8c6d8" : undefined });
    const col = awn[i % awn.length];
    K.obj(() => {
      for (let a = 0; a < w - 32; a += 8) { K.R(x + 4 + a, GROUND - 42, 8, 7, (a / 8) % 2 ? "#fff4e0" : col); K.poly([[x + 4 + a, GROUND - 35], [x + 12 + a, GROUND - 35], [x + 8 + a, GROUND - 31]], (a / 8) % 2 ? "#fff4e0" : col); }
      K.R(x + 4, GROUND - 43, w - 32, 1, "#ffffff");
    });
    const str = signs[i % signs.length], s = K.textW(str, 2) < w - 20 ? 2 : 1, sw = K.textW(str, s) + 10, sh = 5 * s + 6, sy = GROUND - 44 - sh - 6;
    K.obj(() => { K.R(x + w / 2 - sw / 2, sy, sw, sh, i % 2 ? "#ffd447" : "#1b1233"); K.R(x + w / 2 - sw / 2, sy, sw, 1, i % 2 ? "#fff3b0" : "#3a2f6a"); K.ptext(str, x + w / 2, sy + 3, s, i % 2 ? "#1b1233" : "#58e6a9"); });
    if (i % 2) K.oak(x + w + 17, GROUND, 22); else K.lamp(x + w + 17, true);
    x += w + 34; i++;
  }
}
function drawScene() {
  if (!scenery[stage]) makeScene(stage);
  const s = scenery[stage];
  g.drawImage(s.back, 0, 0);
  [[s.far, .25], [s.near, .6]].forEach(([c, k]) => { if (!c) return; const off = -Math.floor(cam * k) % c.width; for (let x = off; x < W; x += c.width) g.drawImage(c, x, 0); });
  /* dim and cool the scenery so the hero, enemies and pickups stand out from it */
  g.globalAlpha = dimBy; rect(0, 0, W, GROUND - 3, ["#0a0826", "#1e0b33", "#0a0826"][stage]); g.globalAlpha = 1;
  const off = -(Math.floor(cam) % W);
  g.drawImage(s.ground, off, GROUND - 3); g.drawImage(s.ground, off + W, GROUND - 3);
}

function drawFoe(e, sx) {
  const y = Math.round(e.y), white = e.flash > 0 && e.flash % 4 < 2, f = (t >> 3) % 2;
  if (e.type === "ghost") { g.globalAlpha = .92; blit("ghost", sx, y, { f, white }); g.globalAlpha = 1; text("...", sx + 13, y - 5, 10, "#dfe6ff", "center"); }
  else blit(e.type, sx, y, { f: e.type === "bot" ? (t >> 4) % 2 : f, white });
}
function drawBoss() {
  const b = boss, x = Math.round(b.x - cam + (b.dead ? (t % 4 < 2 ? -3 : 3) : 0)), y = Math.round(b.y + (b.dead ? (100 - b.dead) * .5 : Math.sin(t * .05) * 2));
  const white = b.flash > 0 && b.flash % 4 < 2, v = b.dead ? "d" : b.hp <= 12 ? "a" : "n";
  blit("arm", x - 12, y + 60 + Math.round(Math.sin(t * .1) * 4), { white });
  blit("boss", x, y, { f: t % 24 < 12 ? 1 : 0, v, white });
}
function drawItem(i) {
  const x = Math.round(i.x - cam), y = Math.round(i.y + Math.sin((t + i.x) * .08) * 3);
  blit(i.type, x, y, { f: t % 20 < 10 ? 1 : 0 });
}
function pose() {
  if (p.hurt > 0 || mode === "over") return 9;
  if (p.atk > 0) {
    if (p.hero === "dan") return p.atk > 11 ? 7 : 8;
    if (p.hero === "lisa") return p.id % 2 ? 7 : 8;
    return p.id % 2 ? 8 : 7;
  }
  if (p.y < GROUND - 1) return 6;
  if (Math.abs(p.vx) > .4) return 2 + Math.floor(p.run / 14) % 4;
  return Math.floor(t / 28) % 2;
}
function drawHero() {
  const h = HEROES[p.hero], im = img[p.hero], x = p.x - cam;
  const shrink = Math.max(.4, 1 - (GROUND - p.y) / 180);
  g.globalAlpha = .45; rect(x - 20 * shrink, GROUND - 2, Math.round(40 * shrink), 5, "#140c2e"); rect(x - 14 * shrink, GROUND - 4, Math.round(28 * shrink), 9, "#140c2e"); g.globalAlpha = 1;
  if (p.inv > 0 && p.hurt <= 0 && p.star <= 0 && mode === "play" && p.inv % 8 < 3) return;
  const n = pose(), f = FRAMES[p.hero][n];
  const lunge = p.atk > 0 ? Math.sin((14 - p.atk) / 14 * Math.PI) * 5 : 0;
  if (p.star > 0) { g.globalAlpha = .8; [0, 1, 2, 3].forEach(i => { const a = t * .12 + i * 1.57; rect(x + Math.cos(a) * 34, p.y - h.h / 2 + Math.sin(a) * h.h / 2, 4, 4, "#ffd447"); }); g.globalAlpha = 1; }
  g.save(); g.translate(Math.round((x + lunge * p.face) * 2) / 2, Math.round(p.y * 2) / 2 + 1); g.scale(p.face, 1);
  if (im.complete && im.naturalWidth) g.drawImage(im, f[0], 0, f[1], f[2], -f[3] / 2, (f[4] - f[2]) / 2, f[1] / 2, f[2] / 2);
  g.restore();
  if (p.atk > 5 && h.reach && (p.hero !== "dan" || n === 8)) { const fx = x + p.face * (h.reach - 3), fy = p.y - (p.hero === "dan" ? 58 : n === 7 ? 54 : 48); [[0, -12, 3, 9], [0, 4, 3, 9], [4, -2, 12, 4]].forEach(r => rect(fx + r[0] * p.face - (p.face < 0 ? r[2] : 0), fy + r[1], r[2], r[3], "#ffd447")); rect(fx - 3, fy - 3, 7, 7, "#fff"); }
}
function panel(x, y, w, h) { rect(x - 3, y - 3, w + 6, h + 6, "#0b0820"); rect(x - 1, y - 1, w + 2, h + 2, "#f4f1ff"); rect(x + 1, y + 1, w - 2, h - 2, "#232a7a"); rect(x + 1, y + h / 2, w - 2, h / 2 - 1, "#191d5c"); }
function team(cx, bottom, h) { const i = img.team; if (i.complete && i.naturalWidth) { const w = h * i.naturalWidth / i.naturalHeight; g.imageSmoothingEnabled = true; g.drawImage(i, cx - w / 2, bottom - h, w, h); g.imageSmoothingEnabled = false; } }

function draw() {
  g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false;
  if (!p) buildStage(0);
  drawScene();
  if (mode === "title") {
    g.globalAlpha = .6; rect(0, 0, W, H, "#0b0820"); g.globalAlpha = 1;
    team(350, 262 + Math.round(Math.sin(Date.now() / 400) * 2), 190);
    text("OFFER QUEST", 24, 66, 36, "#ffd447"); text("Dan Bowker Gets A Job", 26, 88, 14, "#fff");
    text("3 stages. 1 offer.", 26, 124, 13, "#72f0ff");
    text("Playing as " + (choice === "team" ? "the whole team" : HEROES[choice].name), 26, 144, 13, "#fff");
    if (Date.now() % 1000 < 650) text("Press Enter or tap to start", 26, 184, 14, "#58e6a9");
    if (best) text("Best score " + best, 26, 210, 12, "#ffd447");
    return;
  }
  items.forEach(drawItem);
  if (!boss && stage < 2) { const dx = Math.round(STAGES[stage].len - 62 - cam); if (dx < W) blit("door", dx - 6, GROUND - 4); }
  if (boss) drawBoss();
  foes.forEach(e => { const sx = Math.round(e.x - cam); if (sx > -50 && sx < W + 10) drawFoe(e, sx); });
  if (mode !== "win") drawHero();
  shots.forEach(s => {
    const x = s.x - cam;
    if (s.mine) [0, 7, 14].forEach((o, i) => { const hh = 10 + i * 7; rect(x - s.vx / Math.abs(s.vx) * o, s.y + 15 - hh / 2, 3, hh, i ? "#72f0ff" : "#fff"); });
    else drawFoe({ type: "mail", y: s.y, flash: 0 }, Math.round(x - 13));
  });
  bits.forEach(b => { if (b.text) text(b.text, b.x - cam, b.y, 11, b.color); else rect(b.x - (mode === "win" ? 0 : cam), b.y, 3, 3, b.color); });

  if (mode !== "win") {
    panel(8, 8, 112, 30); text(HEROES[p.hero].name, 14, 20, 11, "#ffd447");
    for (let i = 0; i < 5; i++) { rect(14 + i * 20, 25, 18, 8, "#0b0820"); if (i < hp) { rect(15 + i * 20, 26, 16, 6, "#ff5c8a"); rect(15 + i * 20, 26, 16, 2, "#ffb3c8"); } }
    panel(W - 100, 8, 92, 30); text("Score", W - 94, 20, 10, "#c9d4ff"); text(String(score), W - 14, 32, 13, "#fff", "right");
    text((stage + 1) + ". " + STAGES[stage].name, W / 2, 18, 11, "#fff", "center");
    if (boss) { panel(150, 24, 180, 10); rect(153, 27, Math.max(0, Math.round(174 * boss.hp / boss.max)), 5, "#ff9d4d"); text("The Gatekeeper", W / 2, 50, 10, "#ff9d4d", "center"); }
    else { rect(170, 26, 140, 5, "#0b0820"); rect(171, 27, Math.round(138 * Math.min(1, p.x / (STAGES[stage].len - 70))), 3, "#58e6a9"); }
  }
  const card = (title, lines, color) => { panel(96, 76, 288, 100); text(title, W / 2, 106, 22, color, "center"); lines.forEach((l, i) => text(l, W / 2, 132 + i * 18, 11, "#fff", "center")); };
  if (mode === "intro") card("Stage " + (stage + 1), [STAGES[stage].name, STAGES[stage].tip], "#ffd447");
  if (mode === "clear") card("Stage clear!", ["You moved to the next round.", "+500"], "#58e6a9");
  if (mode === "pause") card("Paused", ["Press P or the Pause button to keep going."], "#72f0ff");
  if (mode === "over") card("Not this time", ["Every no is practice. Score " + score + ".", "Press Enter or tap to retry this stage."], "#ff5c8a");
  if (mode === "win") {
    g.globalAlpha = .55; rect(0, 0, W, H, "#0b0820"); g.globalAlpha = 1;
    bits.forEach(b => rect(b.x, b.y, 3, 3, b.color));
    team(W / 2, 250, 178);
    text("YOU GOT THE JOB!", W / 2, 40, 30, "#ffd447", "center"); text("Offer accepted. Score " + score, W / 2, 62, 12, "#fff", "center");
    if (winT > 90) text("Press Enter or tap to play again", W / 2, 264, 11, "#58e6a9", "center");
  }
}

/* ---------- title scene on the job page ---------- */
const poster = document.getElementById("poster");
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function sprite(key, n, x, footY) {
  const f = FRAMES[key][n], im = img[key];
  if (!im.complete || !im.naturalWidth) return;
  g.globalAlpha = .45; rect(x - 20, footY - 2, 40, 5, "#140c2e"); rect(x - 14, footY - 4, 28, 9, "#140c2e"); g.globalAlpha = 1;
  g.drawImage(im, f[0], 0, f[1], f[2], x - f[3] / 2, footY + 1 + (f[4] - f[2]) / 2, f[1] / 2, f[2] / 2);
}
/* Reuses the game's scenery and boss, drawn onto the banner canvas, then puts the game's state back. */
function drawPoster() {
  if (!poster || !poster.clientWidth) return;
  const narrow = poster.clientWidth < 620, PW = narrow ? 300 : W, PH = 220, DY = -36;
  if (poster.width !== PW * 2 || poster.height !== PH * 2) { poster.width = PW * 2; poster.height = PH * 2; }
  const kept = [g, boss, cam, t, stage];
  g = poster.getContext("2d"); cam = 0; stage = 1; t = posterTick;
  g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false;
  g.translate(0, DY);
  dimBy = .2; drawScene(); dimBy = .45;
  const at = narrow ? [34, 86, 140, 206] : [70, 142, 212, 368];
  boss = { x: at[3], y: GROUND - 116, w: 78, h: 116, hp: 24, max: 24, flash: 0, dead: 0 };
  drawBoss();
  const span = at[3] - at[2] - 30;
  (narrow ? [0] : [0, 1]).forEach(i => {
    const k = ((posterTick * .55 + i * span / 2) % span) / span;
    drawFoe({ type: "mail", y: 152 + i * 34 + Math.round(Math.sin(posterTick * .09 + i * 2) * 5), flash: 0 }, Math.round(at[3] - 36 - k * (span - 18)));
  });
  const beat = d => Math.floor((posterTick + d) / 28) % 2;
  sprite("lisa", beat(14), at[0], GROUND - 2);
  sprite("dan", beat(0), at[1], GROUND);
  sprite("penelope", beat(7), at[2], GROUND + 5);
  [g, boss, cam, t, stage] = kept;
}
function posterFrame(now) {
  posterRaf = 0; if (!posterOn) return;
  if (now - posterLast >= 32) { posterTick += Math.min(6, Math.round((now - (posterLast || now)) / STEP)) || 1; posterLast = now; drawPoster(); }
  if (!still()) posterRaf = requestAnimationFrame(posterFrame);
}
window.addEventListener("resize", () => { if (posterOn) drawPoster(); });
if (document.fonts) document.fonts.ready.then(() => { delete scenery[1]; if (posterOn) drawPoster(); });

/* ---------- input and loop ---------- */
function start() {
  if (mode === "title") newGame();
  else if (mode === "over") { score = stageScore; hp = 5; buildStage(stage); mode = "intro"; msgT = 80; }
  else if (mode === "win" && winT > 90) newGame();
  else if (mode === "pause") mode = "play";
  keys.left = keys.right = false; draw();
}
function pause() { if (mode === "play") mode = "pause"; else if (mode === "pause") mode = "play"; keys.left = keys.right = false; draw(); }
const MAP = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "jump", KeyW: "jump", Space: "jump", KeyJ: "hit", KeyX: "hit", KeyK: "hit", KeyQ: "swap" };
function press(a, on) { if (a === "left" || a === "right") keys[a] = on; else if (on) queued[a] = true; }
window.addEventListener("keydown", e => {
  if (!active || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
  const tag = e.target && e.target.tagName;
  if (e.code === "Enter") { if (tag !== "BUTTON" && tag !== "A") { e.preventDefault(); start(); } return; }
  if (e.code === "KeyP") { pause(); return; }
  const a = MAP[e.code];
  if (!a) return;
  if (mode !== "play" && tag === "BUTTON") return;
  e.preventDefault();
  if (!e.repeat) press(a, true);
});
window.addEventListener("keyup", e => { const a = MAP[e.code]; if (a === "left" || a === "right") keys[a] = false; if (active && a && mode === "play") e.preventDefault(); });
window.addEventListener("blur", () => { keys.left = keys.right = false; if (mode === "play") pause(); });
cv.addEventListener("pointerdown", () => { cv.focus({ preventScroll: true }); if (mode !== "play") start(); });
document.querySelectorAll("[data-pad]").forEach(b => {
  const a = b.dataset.pad;
  b.addEventListener("pointerdown", e => { e.preventDefault(); if (mode !== "play" && a !== "swap") { if (a === "jump" || a === "hit") start(); } try { b.setPointerCapture(e.pointerId); } catch (_) {} press(a, true); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => b.addEventListener(n, () => press(a, false)));
  b.addEventListener("click", e => { if (e.detail === 0) { press(a, true); setTimeout(() => press(a, false), 150); } });
  b.addEventListener("contextmenu", e => e.preventDefault());
});
const startBtn = document.getElementById("gStart"), pauseBtn = document.getElementById("gPause"), soundBtn = document.getElementById("gSound");
startBtn.addEventListener("click", () => { mode = "title"; newGame(); cv.focus({ preventScroll: true }); });
pauseBtn.addEventListener("click", () => { pause(); cv.focus({ preventScroll: true }); });
soundBtn.addEventListener("click", () => { muted = !muted; soundBtn.textContent = muted ? "Sound: off" : "Sound: on"; beep(660, .12, "square", 990); cv.focus({ preventScroll: true }); });

let last = 0, acc = 0, raf = 0;
function frame(now) {
  raf = 0; if (!active) return;
  acc += Math.min(100, now - (last || now)); last = now;
  while (acc >= STEP) { update(); acc -= STEP; }
  draw(); raf = requestAnimationFrame(frame);
}
window.OfferQuest = {
  setHero(h) {
    if (h === choice) return;
    choice = h; mode = "title"; p = null; score = 0; hp = 5; buildStage(0); mode = "title";
    document.querySelector('[data-pad="swap"]').hidden = h !== "team"; draw();
  },
  setActive(on) {
    active = on; keys.left = keys.right = false;
    if (!on) { if (mode === "play") mode = "pause"; if (raf) cancelAnimationFrame(raf); raf = 0; }
    else { last = 0; acc = 0; Object.keys(scenery).forEach(k => delete scenery[k]); draw(); if (!raf) raf = requestAnimationFrame(frame); }
  },
  poster(on) {
    posterOn = on;
    if (posterRaf) cancelAnimationFrame(posterRaf); posterRaf = 0; posterLast = 0;
    if (on) { drawPoster(); if (!still()) posterRaf = requestAnimationFrame(posterFrame); }
  },
  /* start or resume, for "play while you wait" */
  begin() { if (mode === "title" || mode === "over" || mode === "pause") start(); cv.focus({ preventScroll: true }); },
  hold() { if (mode === "play") pause(); keys.left = keys.right = false; },
  portrait(target, who, n) {
    const key = HEROES[who] ? who : "dan", im = img[key], f = FRAMES[key][n], x = target.getContext("2d");
    const paint = () => { x.clearRect(0, 0, target.width, target.height); x.imageSmoothingEnabled = false; x.drawImage(im, f[0], 0, f[1], f[2], Math.round((target.width - f[1]) / 2), target.height - f[2] - 2, f[1], f[2]); };
    if (im.complete && im.naturalWidth) paint(); else im.addEventListener("load", paint, { once: true });
  },
  /* read-only snapshot, used for testing */
  peek() { return { mode, stage, score, hp, x: p && p.x, y: p && p.y, hero: p && p.hero, cam, boss: boss && { x: boss.x, hp: boss.hp }, foes: foes.map(e => ({ x: e.x, y: e.y, w: e.w, h: e.h, type: e.type })), shots: shots.filter(s => !s.mine).map(s => ({ x: s.x, y: s.y })), len: STAGES[stage].len }; }
};
document.querySelector('[data-pad="swap"]').hidden = true;
draw();
})();
