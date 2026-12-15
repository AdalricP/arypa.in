/* essays_over_papers figures. Built on the AMM/DMM lab kit (editor/kit/labkit.js):
   shell, chips, button, readout, stageCanvas, draggable, plotFrame, label, monoText, dot, loop, PAL.
   Embed with  :::lab name | Title  then  :::  in post.md. */

/* hover helper: call f(p) on mouse move, f(null) on leave; touch goes through draggable's grab */
function hoverOn(c, f) {
  c.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') f(evPos(c, e)); });
  c.addEventListener('pointerleave', () => f(null));
}

/* Paper volume, one tab per venue; a disabled "etc." tab says there are more.
   ICML: Wikipedia, "International Conference on Machine Learning", submissions/accepted table, read 2026-12-13.
         2026: 23,918 after desk rejects; ICML's own post said 24,371 before them.
   arXiv: yearly sums of the monthly CSV at https://arxiv.org/stats/get_monthly_submissions, read 2026-12-15
          (all categories; 2026 is Jan 1 to about Dec 14, so partial).
   bioRxiv: new preprints per year, https://api.biorxiv.org/sum/y, read 2026-12-15 (2026 partial, left out). */
LABS.icml = el => {
  const ui = shell(el);
  const SER = {
    icml: { label: 'ICML', unit: 'submissions', acc: true, D: [
      [2017, 1676, 434], [2018, 2473, 621], [2019, 3424, 773], [2020, 4990, 1084], [2021, 5513, 1183],
      [2022, 5630, 1233], [2023, 6538, 1828], [2024, 9653, 2944], [2025, 12107, 3260], [2026, 23918, 6352]] },
    arxiv: { label: 'arXiv', unit: 'new papers', D: [
      [2015, 105280], [2016, 113380], [2017, 123523], [2018, 140616], [2019, 155866], [2020, 178329],
      [2021, 181630], [2022, 185692], [2023, 208493], [2024, 244031], [2025, 284486], [2026, 373752]], partial: 2026 },
    biorxiv: { label: 'bioRxiv', unit: 'new preprints', D: [
      [2015, 1774], [2016, 4718], [2017, 11339], [2018, 20778], [2019, 29179], [2020, 38717],
      [2021, 36866], [2022, 35750], [2023, 39155], [2024, 43632], [2025, 49318]] },
  };
  let key = 'icml', hi = -1, box = null;
  if (!document.getElementById('tabs-seg-css')) {
    const st = document.createElement('style'); st.id = 'tabs-seg-css';
    st.textContent = `.tabs-seg{display:inline-flex;gap:2px;background:#f0f0ee;border-radius:8px;padding:3px}
.tabs-seg .chip{border:0;border-radius:6px;padding:.28rem .75rem;color:#666;font-size:.85rem;line-height:1.2}
.tabs-seg .chip[aria-pressed="true"]{background:#fff;color:#222;box-shadow:0 1px 2px rgba(0,0,0,.14)}
.tabs-seg .chip:disabled{color:#666}`;
    document.head.appendChild(st);
  }
  const tabs = chips(ui.controls, '', [...Object.entries(SER).map(([k, v]) => ({ k, label: v.label })), { k: 'etc', label: 'etc.' }], key, k => {
    if (k === 'etc') { tabs.set(key); return; }
    key = k; hi = -1; S.draw();
  });
  tabs.el.classList.add('tabs-seg');
  const etc = tabs.el.querySelector('[data-k="etc"]'); etc.disabled = true; etc.style.cursor = 'default'; etc.style.pointerEvents = 'none';
  const fmt = n => n.toLocaleString('en-US');
  const S = stageCanvas(ui.stage, w => Math.max(230, Math.min(300, w * .48)), draw);
  const font = (wt, px) => `${wt} ${px}px Inter, 'Helvetica Neue', Arial, sans-serif`;
  function draw() {
    const { ctx, w, h } = S; ctx.clearRect(0, 0, w, h);
    const sr = SER[key], D = sr.D, top = Math.max(...D.map(d => d[1]));
    const k = top >= 5000 ? 1000 : 1, sfx = k === 1000 ? 'k' : '';
    const step = [1, 2, 5, 10, 20, 25, 50, 100].find(t => top / k / t <= 6) || 100, ymax = Math.ceil(top / k / step) * step;
    box = { x: 44, y: 26, w: w - 58, h: h - 56 };
    const Y = v => box.y + box.h - v / k / ymax * box.h, ink = PAL.ink || '#222', muted = PAL.muted || '#777';
    ctx.font = font(500, 12); ctx.fillStyle = muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let v = 0; v <= ymax; v += step) ctx.fillText(v + (v ? sfx : ''), box.x - 8, Y(v * k));
    const bw = box.w / D.length;
    D.forEach(([y, s, a], i) => {
      const x = box.x + i * bw + bw * .16, ww = bw * .68, on = i === hi;
      ctx.fillStyle = on ? '#e8c9c9' : sr.acc ? '#e4e4e2' : '#bdbdbb';
      if (on && !sr.acc) ctx.fillStyle = '#a33a3a';
      ctx.fillRect(x, Y(s), ww, Y(0) - Y(s));
      if (sr.acc) { ctx.fillStyle = on ? '#8a0303' : '#7a7a78'; ctx.fillRect(x, Y(a), ww, Y(0) - Y(a)); }
      ctx.font = font(on ? 700 : 600, 12); ctx.fillStyle = on ? ink : muted; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText("'" + String(y).slice(2), x + ww / 2, box.y + box.h + 8);
    });
    ctx.strokeStyle = muted; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(box.x, box.y + box.h + .5); ctx.lineTo(box.x + box.w, box.y + box.h + .5); ctx.stroke();
    // value above the hovered bar, or above the last bar by default
    const show = hi >= 0 ? hi : D.length - 1, [ys, s, a] = D[show], xs = box.x + show * bw + bw / 2;
    let txt = fmt(s); if (sr.acc && hi >= 0) txt += ` · ${fmt(a)} accepted`; if (sr.partial === ys) txt += ' (to mid-Dec)';
    ctx.font = font(700, 13); ctx.fillStyle = ink; ctx.textBaseline = 'bottom';
    ctx.textAlign = xs > box.x + box.w - 70 ? 'right' : xs < box.x + 70 ? 'left' : 'center';
    ctx.fillText(txt, ctx.textAlign === 'right' ? xs + bw * .34 : ctx.textAlign === 'left' ? xs - bw * .34 : xs, Y(s) - 5);
    if (sr.acc) { ctx.font = font(500, 12); ctx.fillStyle = muted; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('dark part = accepted', box.x + 8, box.y); }
  }
  const pick = p => { if (!box) return; const n = SER[key].D.length; const i = p ? clamp(Math.floor((p.x - box.x) / (box.w / n)), 0, n - 1) : -1; if (i !== hi) { hi = i; S.draw(); } };
  hoverOn(S.c, pick);
  draggable(S.c, { grab: p => (pick(p), {}), move: (hd, p) => pick(p) });
};

/* Simultaneous discoveries ("multiples", Merton). Dates are the usual textbook ones:
   year of the work / first announcement, not always of publication. */
LABS.multiples = el => {
  const ui = shell(el);
  const M = [
    { what: 'logarithms', who: [['Napier', 1614], ['Bürgi', 1620]] },
    { what: 'calculus', who: [['Newton', 1666], ['Leibniz', 1675]] },
    { what: 'oxygen', who: [['Scheele', 1772], ['Priestley', 1774]] },
    { what: 'non-Euclidean geometry', who: [['Lobachevsky', 1829], ['Bolyai', 1832]] },
    { what: 'conservation of energy', who: [['Mayer', 1842], ['Joule', 1843], ['Helmholtz', 1847]] },
    { what: 'predicting Neptune', who: [['Adams', 1845], ['Le Verrier', 1846]] },
    { what: 'natural selection', who: [['Darwin', 1858], ['Wallace', 1858]] },
    { what: 'periodic table', who: [['Mendeleev', 1869], ['Meyer', 1870]] },
    { what: 'telephone', who: [['Bell', 1876], ['Gray', 1876]] },
    { what: 'aluminium smelting', who: [['Hall', 1886], ['Héroult', 1886]] },
    { what: "rediscovering Mendel's laws", who: [['de Vries', 1900], ['Correns', 1900]] },
    { what: 'jet engine', who: [['Whittle', 1930], ['von Ohain', 1936]] },
    { what: 'integrated circuit', who: [['Kilby', 1958], ['Noyce', 1959]] },
  ];
  const rW = readout(ui.readouts, 'what'), rP = readout(ui.readouts, 'who');
  let hi = 6, box = null;
  const ROW = 21;
  const S = stageCanvas(ui.stage, () => M.length * ROW + 52, draw);
  function draw() {
    const { ctx, w, h } = S; ctx.clearRect(0, 0, w, h);
    const narrow = w < 520;
    box = { x: narrow ? 14 : 170, y: 10, w: w - (narrow ? 28 : 186), h: M.length * ROW + 8 };
    const P = plotFrame(ctx, box, [1600, 2000], [0, 1], { xt: [1600, 1700, 1800, 1900] });
    M.forEach((m, i) => {
      const y = box.y + 4 + (i + .5) * ROW, on = i === hi, ys = m.who.map(q => q[1]);
      if (on) { ctx.fillStyle = rgba(PAL.red, .06); ctx.fillRect(box.x + 1, y - ROW / 2, box.w - 1, ROW); }
      if (!narrow) label(ctx, m.what, box.x - 10, y + 4, on ? PAL.red : PAL.ink, 14, 'right');
      ctx.strokeStyle = on ? PAL.red : PAL.muted; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(P.X(Math.min(...ys)), y); ctx.lineTo(P.X(Math.max(...ys)) + .01, y); ctx.stroke();
      m.who.forEach(([, yr], k) => dot(ctx, P.X(yr), y, 4, on ? PAL.red : PAL.ink, PAL.panel, 1));
      const gap = Math.max(...ys) - Math.min(...ys);
      monoText(ctx, gap ? `${gap} yr` : 'same yr', box.x + box.w - 6, y + 4, on ? PAL.red : PAL.faint, 10, 'right');
      if (on || narrow) {
        const x = P.X(Math.max(...ys)) + 9, txt = narrow ? m.what : m.who.map(q => q[0]).join(' · ');
        const right = x + 190 > box.x + box.w;
        label(ctx, txt, right ? P.X(Math.min(...ys)) - 9 : x, y + 4, on ? PAL.red : PAL.muted, 13, right ? 'right' : 'left');
      }
    });
    const m = M[hi];
    rW(m.what); rP(m.who.map(([n, y]) => `${n} ${y}`).join(', '));
  }
  const pick = p => { if (!p || !box) return; const i = clamp(Math.floor((p.y - box.y - 4) / ROW), 0, M.length - 1); if (i !== hi) { hi = i; S.draw(); } };
  hoverOn(S.c, pick);
  draggable(S.c, { grab: p => (pick(p), {}), move: (hd, p) => pick(p) });
};

/* The paper funnel: an idea's size is how broad / weird it is.
   Only ideas small enough to fit the neck (specific, defensible) come out as papers;
   the rest roll off to the side pile. Illustration, not data. */
LABS.funnel = el => {
  const ui = shell(el);
  const NARROW = ['+0.4% on a benchmark', 'a new loss term', 'an ablation', 'a tighter bound', 'a faster kernel', 'one more dataset', 'a tuned baseline', 'a small fix to attention'];
  const BROAD = ['fields run out of weird ideas', 'intelligence is compression', 'physics is stuck on infrastructure', 'science moves in multiples', 'a new way to do science', 'agents as a lab', 'what if the format is the bottleneck'];
  let mode = 'any';
  chips(ui.controls, 'drop', [{ k: 'narrow', label: 'narrow + safe' }, { k: 'any', label: 'anything' }, { k: 'broad', label: 'broad + weird' }], mode, k => { mode = k; });
  button(ui.controls, 'pour 20', () => { for (let i = 0; i < 20; i++) setTimeout(() => add(), i * 110); });
  button(ui.controls, 'reset', () => { ideas.length = 0; nP = nE = 0; S.draw(); });
  const rP = readout(ui.readouts, 'papers'), rE = readout(ui.readouts, 'essays nobody published'), rI = readout(ui.readouts, 'idea');
  const ideas = []; let nP = 0, nE = 0, G = null, hov = null;
  const S = stageCanvas(ui.stage, w => Math.max(280, Math.min(340, w * .56)), draw);
  function geo() {
    const { w, h } = S, cx = w * .42;
    return { cx, top: 34, neck: h * .56, half: Math.min(w * .3, 190), neckHalf: 8, paperY: h - 14, pileX: Math.min(w - 70, cx + Math.min(w * .3, 190) + 70), pileY: h - 14 };
  }
  const radius = b => 3.5 + b * 11;
  function add(x) {
    if (!G) return;
    const b = mode === 'narrow' ? Math.random() * .3 : mode === 'broad' ? .45 + Math.random() * .55 : Math.random();
    const name = b < .4 ? NARROW[Math.floor(Math.random() * NARROW.length)] : BROAD[Math.floor(Math.random() * BROAD.length)];
    const r = radius(b);
    x = x == null ? G.cx + (Math.random() - .5) * G.half * 1.4 : clamp(x, G.cx - G.half + r, G.cx + G.half - r);
    ideas.push({ x, y: 8, vx: 0, vy: 0, r, b, name, st: 'fall' });
    run.pause(false);
  }
  const hw = y => lerp(G.half, G.neckHalf, clamp((y - G.top) / (G.neck - G.top), 0, 1));
  function step(dt) {
    if (!G) return;
    let busy = false;
    ideas.forEach(d => {
      if (d.st === 'rest') return; busy = true;
      if (d.st === 'fall') {
        d.vy += 520 * dt; d.y += d.vy * dt;
        if (d.y > G.top) { const lim = hw(d.y + d.r) - d.r; if (Math.abs(d.x - G.cx) > lim) { d.x = G.cx + Math.sign(d.x - G.cx) * Math.max(0, lim); d.vy *= .985; } }
        if (d.r > G.neckHalf && hw(d.y + d.r) - d.r < 0.5) { d.st = 'out'; d.t = 0; d.x0 = d.x; d.y0 = d.y; const k = nE++; d.tx = G.pileX + ((k % 5) - 2) * 24 + (Math.floor(k / 5) % 2) * 12; d.ty = G.pileY - (Math.floor(k / 5) % 7) * 20 - d.r; }
        else if (d.y > G.neck + 4) { d.st = 'pass'; d.t = 0; d.x0 = d.x; d.y0 = d.y; const k = nP++; d.tx = G.cx + ((k % 7) - 3) * 14; d.ty = G.paperY - (Math.floor(k / 7) % 6) * 14 - d.r; }
      } else {
        d.t = Math.min(1, d.t + dt * (d.st === 'out' ? 1.3 : 1.8));
        const e = d.t * d.t * (3 - 2 * d.t);
        d.x = lerp(d.x0, d.tx, e); d.y = lerp(d.y0, d.ty, e) - (d.st === 'out' ? Math.sin(d.t * Math.PI) * 40 : 0);
        if (d.t >= 1) d.st = 'rest';
      }
    });
    S.draw();
    if (!busy) run.pause(true);
  }
  function draw() {
    const { ctx, w, h } = S; ctx.clearRect(0, 0, w, h); G = geo();
    const { cx, top, neck, half, neckHalf } = G;
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.lineCap = 'round';
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(cx + s * half, top); ctx.lineTo(cx + s * neckHalf, neck); ctx.lineTo(cx + s * neckHalf, neck + 16); ctx.stroke(); });
    label(ctx, 'ideas', cx - half, top - 10, PAL.muted, 14, 'left');
    label(ctx, 'small, specific, defensible', cx + neckHalf + 8, neck + 12, PAL.muted, 13, 'left');
    ctx.strokeStyle = PAL.rule; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - 50, G.paperY + 1); ctx.lineTo(cx + 50, G.paperY + 1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(G.pileX - 62, G.pileY + 1); ctx.lineTo(G.pileX + 62, G.pileY + 1); ctx.stroke();
    label(ctx, 'papers', cx - 54, G.paperY - 2, PAL.ink, 15, 'right');
    const pileTop = G.pileY - Math.max(1, Math.min(7, Math.ceil(nE / 5))) * 20 - 14;
    label(ctx, 'essays nobody published', G.pileX, Math.min(G.pileY - 30, pileTop), PAL.red, 14, 'center');
    if (!ideas.length) label(ctx, 'click above the funnel to drop an idea', cx, top + 34, PAL.faint, 14, 'center');
    ideas.forEach(d => {
      const col = mixHex(PAL.ink.startsWith('#') ? PAL.ink : '#30353a', PAL.red.startsWith('#') ? PAL.red : '#8a0303', clamp((d.b - .25) / .5, 0, 1));
      dot(ctx, d.x, d.y, d.r, d === hov ? PAL.red : col, PAL.panel, 1);
    });
    rP(String(nP)); rE(String(nE)); rI(hov ? hov.name : '–');
  }
  S.onResize = () => { G = geo(); };
  const near = p => { let best = null, bd = 1e9; ideas.forEach(d => { const q = Math.hypot(d.x - p.x, d.y - p.y); if (q < d.r + 4 && q < bd) { bd = q; best = d; } }); return best; };
  hoverOn(S.c, p => { const d = p && near(p); if (d !== hov) { hov = d; S.draw(); } });
  draggable(S.c, { grab: p => { const d = near(p); if (d) { hov = d; S.draw(); return null; } if (G && p.y < G.neck) add(p.x); return null; } });
  const run = loop(el, step);
  run.pause(true);
  if (!REDUCED) setTimeout(() => { for (let i = 0; i < 12; i++) setTimeout(() => add(), i * 160); }, 400);
};

/* Evolution tree for "why essays and not a new means": a main lineage of 7 nodes, a left branch of 2 off the
   5th node, a right branch of 2 off the 2nd node that ends in a dotted edge to an empty niche ("?").
   Each node holds a simple shape that changes a little along its branch. No text except the "?". Static. */
LABS.evotree = el => {
  const ui = shell(el);
  const S = stageCanvas(ui.stage, w => Math.max(300, Math.min(380, w * .62)), draw);
  // shape: sides (0 = circle), rotation, stretch (height/width)
  const MAIN = [[3, .1, 1], [3, .55, 1.05], [4, .3, .95], [4, 1.1, 1], [5, .25, 1.05], [5, 1.3, .95], [6, .6, 1]];
  const LEFT = [[5, .9, 1.35], [5, .2, 1.7]];          // stretches out
  const RIGHT = [[5, .7, .9], [8, .15, .85]];              // rounds off
  function poly(ctx, x, y, r, [n, rot, st]) {
    ctx.beginPath();
    if (!n) ctx.ellipse(x, y, r, r * st, 0, 0, 7);
    else for (let i = 0; i <= n; i++) { const a = rot + i / n * Math.PI * 2 - Math.PI / 2; const px = x + r * Math.cos(a) / Math.sqrt(st), py = y + r * Math.sin(a) * Math.sqrt(st); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.closePath();
  }
  function draw() {
    const { ctx, w, h } = S; if (!w) return; ctx.clearRect(0, 0, w, h);
    const ink = PAL.ink || '#222', bg = PAL.bg || '#fff';
    const R = Math.max(11, Math.min(17, h * .045)), gap = (h - 2 * R - 16) / 6, cx = w * .5, dx = Math.min(w * .2, gap * 1.6);
    const main = MAIN.map((_, i) => ({ x: cx, y: 8 + R + i * gap }));
    const left = LEFT.map((_, i) => ({ x: cx - dx, y: main[4].y + gap * (i + 1) }));
    const right = RIGHT.map((_, i) => ({ x: cx + dx, y: main[1].y + gap * (i + 1) }));
    const niche = { x: cx + dx, y: main[1].y + gap * 3 };
    ctx.strokeStyle = rgba(ink, .55); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    const line = (a, b) => { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
    main.slice(1).forEach((p, i) => line(main[i], p));
    [main[4], ...left].slice(1).forEach((p, i) => line([main[4], ...left][i], p));
    [main[1], ...right].slice(1).forEach((p, i) => line([main[1], ...right][i], p));
    ctx.setLineDash([4, 5]); line(right[1], niche); ctx.setLineDash([]);
    const node = (p, sh) => {
      ctx.fillStyle = bg; ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 7); ctx.fill(); ctx.stroke();
      poly(ctx, p.x, p.y, R * .55, sh); ctx.fillStyle = rgba(ink, .22); ctx.fill(); ctx.lineWidth = 1.1; ctx.stroke();
    };
    main.forEach((p, i) => node(p, MAIN[i])); left.forEach((p, i) => node(p, LEFT[i])); right.forEach((p, i) => node(p, RIGHT[i]));
    ctx.fillStyle = bg; ctx.strokeStyle = rgba(ink, .6); ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(niche.x, niche.y, R, 0, 7); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = rgba(ink, .7); ctx.font = `500 ${Math.round(R * 1.1)}px ui-sans-serif, -apple-system, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', niche.x, niche.y + 1);
  }
};
