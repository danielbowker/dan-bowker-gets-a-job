/* Character select, shared by the private HQ and the public page.
   Needs #roster, #bioName, #bioText, #bioStats and #playAs, and game.js loaded first. */
(function () {
"use strict";
const $ = id => document.getElementById(id);
if (!$("roster")) return;
function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const k in props || {}) { const v = props[k]; if (v === undefined || v === null || v === false) continue;
    if (k === "class") n.className = v; else n.setAttribute(k, v); }
  n.append(...kids.filter(k => k !== null && k !== undefined && k !== ""));
  return n;
}
const HEROES = [
  ["dan", "Dan", 532, "Solutions architect. Power punch with the longest reach and the hardest hit.", [5, 3, 3]],
  ["penelope", "Penelope", 803, "Loyal sidekick. Fastest on the course, and her bark hits from a distance.", [2, 5, 4]],
  ["lisa", "Lisa", 532, "Chef, chief of staff and holder of multiple degrees. She runs the kitchen and the calendar. Quick strikes and a double jump.", [4, 4, 5]],
  ["team", "The team", 758, "All three together. Swap between them in the middle of a stage.", [5, 5, 5]]
];
let hero = "dan";
try { const s = localStorage.getItem("jobHqHero"); if (HEROES.some(h => h[0] === s)) hero = s; } catch (_) {}
function pickHero(id) {
  hero = id; const h = HEROES.find(x => x[0] === id);
  document.querySelectorAll(".pick").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.hero === id)));
  $("bioName").textContent = h[1]; $("bioText").textContent = h[3];
  $("playAs").textContent = "Play as " + (id === "team" ? "the team" : h[1]);
  $("bioStats").replaceChildren(...["Power", "Speed", "Jump"].flatMap((n, i) => [el("dt", {}, n),
    el("dd", { "aria-label": h[4][i] + " of 5" }, ...Array.from({ length: 5 }, (_, k) => el("i", { class: k < h[4][i] ? "on" : "" })))]));
  try { localStorage.setItem("jobHqHero", id); } catch (_) {}
  if (window.OfferQuest) window.OfferQuest.setHero(id);
}
$("roster").replaceChildren(...HEROES.map(h => {
  const b = el("button", { class: "pick", type: "button", "data-hero": h[0] },
    el("span", { class: "slot" }, el("span", { class: "tilt" }, el("span", { class: "hop" },
      el("img", { class: "body", src: "img/" + h[0] + ".webp", width: h[2], height: 760, alt: "" }),
      el("img", { class: "fx", src: "img/" + h[0] + "-fx.webp", width: h[2], height: 760, alt: "" })))),
    el("span", { class: "plate" }, h[1]));
  b.addEventListener("click", () => { pickHero(h[0]); b.classList.remove("cheer"); void b.offsetWidth; b.classList.add("cheer"); });
  b.addEventListener("pointermove", e => {
    if (e.pointerType === "touch" || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5;
    b.style.setProperty("--tilt", (x * 7).toFixed(2) + "deg"); b.style.setProperty("--shift", (x * 10).toFixed(1) + "px"); });
  b.addEventListener("pointerleave", () => { b.style.removeProperty("--tilt"); b.style.removeProperty("--shift"); });
  return b;
}));
pickHero(hero);
window.HeroSelect = { current: () => hero, pick: pickHero };
})();
