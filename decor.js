/* Page decoration drawn with the same pixel kit as My story and the game:
   a night-time Utah backdrop, pixel window frames, dithered panels and heading icons. */
(function start(tries) {
"use strict";
const K = window.PixKit;
if (!K || !K.IC) { if ((tries || 0) < 40) setTimeout(() => start((tries || 0) + 1), 100); return; }
const root = document.documentElement.style;

/* window frame: outer ink, white line, inner ink, with stepped corners (9-slice) */
const frame = K.paint(9, 9, 9, k => {
  const T = [[0, "I", "I"], ["I", "W", "W"], ["I", "W", "I"]], col = { I: "#07061a", W: "#f4f1ff" };
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
    const a = Math.min(x, 8 - x), b = Math.min(y, 8 - y);
    if (a >= 3 && b >= 3) continue;
    const v = a < 3 && b < 3 ? T[b][a] : ["I", "W", "I"][Math.min(a, b)];
    if (v) k.S(x, y, col[v]);
  }
});
/* dithered panel fill, light at the top like the story's skies */
const dither = (a, b) => K.paint(4, 48, 48, k => { for (let y = 0; y < 48; y++) for (let x = 0; x < 4; x++) k.S(x, y, k.bay(x, y) < y / 47 ? b : a); });
root.setProperty("--frame", "url(" + frame.toDataURL() + ")");
root.setProperty("--dither", "url(" + dither("#2c3294", "#161950").toDataURL() + ")");
root.setProperty("--dither-pink", "url(" + dither("#7a2a6a", "#3e1846").toDataURL() + ")");

/* backdrop */
const bd = document.getElementById("backdrop");
function backdrop() {
  if (!bd) return;
  const w = Math.min(700, Math.ceil(innerWidth / 3)), h = Math.min(400, Math.ceil(innerHeight / 3)), gy = h;
  const c = K.paint(w, h, gy, k => {
    k.sky(["#0b0926", "#151239", "#221a4e", "#3a2363", "#5a2f6e"]);
    k.stars(Math.round(w * h / 260), 7, h * .6); k.moon(Math.round(w * .82), Math.round(h * .14), 7);
    k.range([[.12, h * .58, .2], [.38, h * .5, .24], [.66, h * .56, .22], [.92, h * .6, .2]], h, ["#1f1840", "#2c2256", "#433478", "#5c4a96"], ["#6f6aa8", "#a7a6d8"], 11, .2);
    k.skyline(h - 12, "#140f30", 5, "#ffcf87", 24);
    k.treeline(h - 6, ["#0e0b26", "#151236", "#1d1946", "#262056"], 4, 7);
  });
  bd.width = w; bd.height = h; bd.getContext("2d").drawImage(c, 0, 0);
}
let rs = 0; window.addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(backdrop, 200); });
backdrop();

/* heading icons */
const ICONS = { "Workflows": "gear", "Your progress": "star", "Stats": "flag", "Applications by week": "plan", "Quest board": "flow", "History": "book", "Boss battles": "glove", "Game overs": "skull", "Timeline": "plan", "Dodged jobs": "cloud", "My story": "cap", "Choose your character": "heart" };
function icon(name) {
  const m = K.IC[name], w = m[0].length, h = m.length;
  const c = K.paint(w, h, h, k => m.forEach((row, y) => { for (let x = 0; x < w; x++) if (row[x] !== ".") k.S(x, y, K.ICOL[row[x]]); }));
  c.className = "hicon"; c.setAttribute("aria-hidden", "true"); c.style.width = w * 3 + "px";
  return c;
}
function addIcons() {
  document.querySelectorAll("h2:not([id])").forEach(h => {
    if (h.querySelector(".hicon")) return;
    const n = ICONS[h.textContent.trim()]; if (n && K.IC[n]) h.prepend(icon(n));
  });
}
addIcons();
if (document.readyState !== "complete") window.addEventListener("load", addIcons);
window.addEventListener("hashchange", addIcons);
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-view]")) setTimeout(addIcons, 0); });
})();
