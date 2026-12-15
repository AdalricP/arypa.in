/* labkit.js: the AMM/DMM post's lab kit, copied verbatim from amm-dmm-blog/labs.js
   (everything above its first figure, plus bootLabs) on 2026-12-09.
   Every post's labs.js adds figures with LABS.name = el => { const ui = shell(el); ... }
   and embeds them in post.md with :::lab name | Title. */
/* ============================================================
   Lab kit: shared look + helpers for every interactive on the page.
   Every lab = header (fig no. + title), control chips, a canvas
   stage, readout chips, and a one-line hint. Hand-drawn feel via
   seeded wobble so nothing flickers frame to frame.
   ============================================================ */
const LABS = {};
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const PAL = {};
function readPal() {
  const cs = getComputedStyle(document.documentElement);
  ['ink', 'muted', 'faint', 'paper', 'panel', 'grid', 'film', 'sub', 'heat', 'cool', 'green', 'violet', 'rule', 'hot', 'red'].forEach(k => PAL[k] = cs.getPropertyValue('--' + k).trim());
}
readPal();
const REDRAW = new Set();
function redrawAll() { readPal(); REDRAW.forEach(f => f()); }
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redrawAll); } catch (e) {}
new MutationObserver(redrawAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
const HAND = "Caveat, 'Segoe Print', 'Comic Sans MS', cursive";
const MONO = "Inter, 'Helvetica Neue', Arial, sans-serif";

function hash(n) { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); }
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); }
function rgba(hex, a) {
  hex = hex.replace('#', ''); if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  const n = parseInt(hex, 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
}
function mixHex(h1, h2, t) {
  const p = h => { h = h.replace('#', ''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const a = p(h1), b = p(h2); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
/* cold -> hot colour ramp used everywhere temperature shows up */
function heatColor(t) {
  t = clamp(t, 0, 1);
  const stops = [PAL.cool, PAL.faint, PAL.muted, PAL.hot];
  const s = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(s));
  return mixHex(stops[i], stops[i + 1], s - i);
}

/* ---- sketchy primitives ---- */
function skLine(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function skLineOld(ctx, x1, y1, x2, y2, seed = 1, amp = 1.2) {
  const mx = (x1 + x2) / 2 + (hash(seed) - .5) * amp * 2, my = (y1 + y2) / 2 + (hash(seed + 1) - .5) * amp * 2;
  ctx.beginPath(); ctx.moveTo(x1 + (hash(seed + 2) - .5) * amp, y1 + (hash(seed + 3) - .5) * amp);
  ctx.quadraticCurveTo(mx, my, x2 + (hash(seed + 4) - .5) * amp, y2 + (hash(seed + 5) - .5) * amp); ctx.stroke();
}
function skCircle(ctx, x, y, r, seed, fill, stroke, lw = 1.4) { dot(ctx, x, y, r, fill === PAL.panel ? '#ffffff' : fill, stroke, lw); }
function skCircleOld(ctx, x, y, r, seed = 1, fill, stroke, lw = 1.4) {
  const n = 12; ctx.beginPath();
  for (let i = 0; i <= n + 1; i++) {
    const a = i / n * TAU + hash(seed) * 2, rr = r * (1 + (hash(seed + i % n) - .5) * 0.1);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function dot(ctx, x, y, r, fill, stroke, lw = 1.2) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function arrow(ctx, x1, y1, x2, y2, col, lw = 1.8, head = 7) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return;
  head = Math.min(head, L * .6);
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a - .45), y2 - head * Math.sin(a - .45));
  ctx.moveTo(x2, y2); ctx.lineTo(x2 - head * Math.cos(a + .45), y2 - head * Math.sin(a + .45)); ctx.stroke();
}
function label(ctx, txt, x, y, col, size = 17, align = 'left', base = 'alphabetic') {
  ctx.font = `500 ${Math.round(size * .72)}px Inter, 'Helvetica Neue', Arial, sans-serif`; ctx.fillStyle = col || PAL.ink; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(txt, x, y);
}
function monoText(ctx, txt, x, y, col, size = 11, align = 'left', base = 'alphabetic') {
  ctx.font = `${size}px ${MONO}`; ctx.fillStyle = col || PAL.muted; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(txt, x, y);
}

/* ---- lab shell ---- */
function shell(el, { hint } = {}) {
  if (!['load', 'recip2d'].includes(el.dataset.lab)) hint = '';
  if (el.dataset.mini) el.classList.add('mini');
  const scope = el.closest('article') || document;
  const FIG = [...scope.querySelectorAll('[data-lab]')].indexOf(el) + 1;
  el.classList.add('lab');
  const title = el.dataset.title || '';
  el.innerHTML = `<div class="lab-head"><span class="lab-fig">Figure ${FIG}.</span><span class="lab-title">${title}</span></div>
  <div class="lab-controls"></div><div class="lab-stage"></div><div class="lab-readouts"></div>${hint ? `<div class="lab-hint">${hint}</div>` : ''}`;
  return { controls: el.querySelector('.lab-controls'), stage: el.querySelector('.lab-stage'), readouts: el.querySelector('.lab-readouts'), hint: el.querySelector('.lab-hint') };
}
let CHIPID = 0;
function chips(parent, name, opts, value, onChange) {
  const g = document.createElement('div'); g.className = 'chipgroup'; g.setAttribute('role', 'group');
  if (name) { const l = document.createElement('span'); l.className = 'chip-label'; l.textContent = name; g.appendChild(l); }
  const btns = opts.map(o => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.id = 'chip' + (++CHIPID);
    b.textContent = o.label; b.dataset.k = o.k; b.setAttribute('aria-pressed', String(o.k === value));
    b.onclick = () => { set(o.k); onChange(o.k); }; g.appendChild(b); return b;
  });
  function set(k) { btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === String(k)))); }
  parent.appendChild(g); return { set, el: g };
}
function button(parent, text, onClick) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chip act'; b.id = 'btn' + (++CHIPID); b.textContent = text; b.onclick = onClick; parent.appendChild(b); return b;
}
function readout(parent, name) {
  const d = document.createElement('div'); d.className = 'ro'; d.innerHTML = `<span class="ro-k">${name}</span><span class="ro-v">–</span>`;
  parent.appendChild(d); const v = d.querySelector('.ro-v'); return t => { v.innerHTML = t; };
}
function stageCanvas(stage, heightFn, draw) {
  const c = document.createElement('canvas'); stage.appendChild(c);
  const S = { c, ctx: c.getContext('2d'), w: 0, h: 0, draw };
  function fit() {
    const w = stage.clientWidth; if (!w) return; const h = Math.round(heightFn(w)); const d = Math.min(2, devicePixelRatio || 1);
    c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.height = h + 'px';
    S.ctx.setTransform(d, 0, 0, d, 0, 0); S.w = w; S.h = h; S.onResize && S.onResize(); S.draw && S.draw();
  }
  new ResizeObserver(fit).observe(stage); REDRAW.add(() => S.draw && S.draw());
  return S;
}
function evPos(c, e) { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
/* drag helper: grab(p) returns a handle or null; move(handle,p); release(handle) */
function draggable(c, { grab, move, release, hover, tap }) {
  let h = null, start = null, moved = false, pend = null, mraf = 0;
  c.addEventListener('pointerdown', e => {
    const p = evPos(c, e); h = grab(p, e); start = p; moved = false;
    if (h) { c.setPointerCapture(e.pointerId); e.preventDefault(); c.classList.add('grabbing'); }
  });
  c.addEventListener('pointermove', e => {
    const p = evPos(c, e);
    if (h) { if (Math.hypot(p.x - start.x, p.y - start.y) > 3) moved = true; pend = [h, p, e]; if (!mraf) mraf = requestAnimationFrame(() => { mraf = 0; if (pend) { const q = pend; pend = null; move(q[0], q[1], q[2]); } }); }
    else if (hover) c.style.cursor = hover(p) ? 'grab' : 'default';
  });
  const end = e => { if (pend && h) { move(pend[0], pend[1], pend[2]); pend = null; } if (h) { release && release(h, evPos(c, e)); if (!moved && tap) tap(h, evPos(c, e)); } h = null; c.classList.remove('grabbing'); };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
}
/* run step(dt) only while the lab is on screen */
function loop(el, step) {
  let vis = false, raf = 0, last = 0, paused = false;
  const tick = t => { raf = 0; if (!vis || paused) { last = 0; return; } const dt = last ? Math.min(.05, (t - last) / 1000) : 0.016; last = t; step(dt, t / 1000); raf = requestAnimationFrame(tick); };
  new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(tick); }, { rootMargin: '100px' }).observe(el);
  return { pause(p) { paused = p; if (!p && vis && !raf) raf = requestAnimationFrame(tick); }, get paused() { return paused; } };
}
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- tiny plot helper (axes in theme colours) ---- */
function plotFrame(ctx, box, xr, yr, { xl, yl, xt = [], yt = [] } = {}) {
  const X = v => box.x + (v - xr[0]) / (xr[1] - xr[0]) * box.w, Y = v => box.y + box.h - (v - yr[0]) / (yr[1] - yr[0]) * box.h;
  ctx.strokeStyle = PAL.rule; ctx.lineWidth = 1;
  xt.forEach(v => { ctx.beginPath(); ctx.moveTo(X(v), box.y); ctx.lineTo(X(v), box.y + box.h); ctx.stroke(); monoText(ctx, String(v), X(v), box.y + box.h + 13, PAL.muted, 10, 'center'); });
  yt.forEach(v => { ctx.beginPath(); ctx.moveTo(box.x, Y(v)); ctx.lineTo(box.x + box.w, Y(v)); ctx.stroke(); monoText(ctx, String(v), box.x - 5, Y(v) + 3, PAL.muted, 10, 'right'); });
  ctx.strokeStyle = PAL.muted; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(box.x, box.y); ctx.lineTo(box.x, box.y + box.h); ctx.lineTo(box.x + box.w, box.y + box.h); ctx.stroke();
  if (xl) monoText(ctx, xl, box.x + box.w, box.y + box.h + 26, PAL.muted, 10, 'right');
  if (yl) { ctx.save(); ctx.translate(box.x - 34, box.y); ctx.rotate(-Math.PI / 2); monoText(ctx, yl, 0, 0, PAL.muted, 10, 'right'); ctx.restore(); }
  return { X, Y };
}


/* boot every lab on the page */
function bootLabs(root = document) {
  root.querySelectorAll('[data-lab]:not([data-booted])').forEach(el => {
    el.dataset.booted = '1';
    try { LABS[el.dataset.lab](el); } catch (err) { console.error('lab failed', el.dataset.lab, err); el.innerHTML = `<p class="lab-err">This interactive failed to load (${el.dataset.lab}).</p>`; }
  });
}
window.bootLabs = bootLabs;
