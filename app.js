'use strict';
(() => {
const D = window.PORTFOLIO_DATA;
const NS = 'http://www.w3.org/2000/svg';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const css = n => getComputedStyle(document.body || document.documentElement).getPropertyValue(n).trim();
const readC = () => ({ink:css('--ink'), ink2:css('--ink-2'), ink3:css('--ink-3'), ink4:css('--ink-4'), rule:css('--rule'),
  paper:css('--paper'), paper2:css('--paper-2'), red:css('--red'), redInk:css('--red-ink')});
const C = readC();
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTHS_LONG = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, attrs = {}, parent) { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
function txt(parent, x, y, s, attrs = {}) { const t = el('text', {x, y, ...attrs}, parent); t.textContent = s; return t; }
function svgFor(box) { box.innerHTML = ''; const w = box.clientWidth, h = box.clientHeight; const svg = el('svg', {viewBox:`0 0 ${w} ${h}`}, box); return {svg, w, h}; }
function setLen(p) { p.style.setProperty('--len', p.getTotalLength()); }
const band = v => v >= 67 ? ['Red', 'over 66'] : v >= 34 ? ['Amber', '34 to 66'] : ['Green', 'under 34'];
const monthName = d => `${MONTHS_LONG[+d.slice(5,7)-1]} ${d.slice(0,4)}`;

const tip = $('#tip');
const showTip = (x, y, html) => { tip.innerHTML = html; tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.classList.add('show'); };
const hideTip = () => tip.classList.remove('show');

/* ---------- stress index: the giant number follows your cursor ---------- */
function setReading(i) {
  if (!$('#stress-read')) return;
  const [d, v] = D.stress[i];
  const [b, r] = band(v);
  $('#stress-read').innerHTML = `<span>${v.toFixed(2)}</span>`;
  $('#stress-band').textContent = `${b} band, ${r}` + (i === D.stress.length - 1 ? '' : ` · ${monthName(d)}`);
  $('.live-read .label').innerHTML = i === D.stress.length - 1 ? `<i class="pulse"></i>Latest reading · ${monthName(d)}` : `Reading · ${monthName(d)}`;
}
function drawStress() {
  const box = $('#stress-chart'); if (!box) return;
  const {svg, w, h} = svgFor(box);
  const pts = D.stress, narrow = w < 560;
  const m = {l: 28, r: narrow ? 12 : 60, t: 14, b: 26};
  const iw = w - m.l - m.r, ih = h - m.t - m.b;
  const x = i => m.l + i / (pts.length - 1) * iw, y = v => m.t + (1 - v / 100) * ih;
  const ax = el('g', {class:'ax'}, svg);
  el('rect', {x:m.l, y:y(66), width:iw, height:y(34)-y(66), fill:C.ink, opacity:.035}, svg);
  [['Red', 100], ['Amber', 66], ['Green', 34]].forEach(([n, v]) => txt(svg, m.l + 8, y(v) + 15, n.toUpperCase(), {fill:C.ink4, 'font-size':10, 'letter-spacing':'.1em'}));
  [0, 34, 66, 100].forEach(v => { el('line', {x1:m.l, x2:m.l+iw, y1:y(v), y2:y(v), 'stroke-dasharray': v % 100 ? '2 4' : ''}, ax); txt(ax, m.l - 8, y(v) + 4, v, {'text-anchor':'end'}); });
  pts.forEach(([d], i) => { if (d.endsWith('-01') && +d.slice(0,4) % (narrow ? 2 : 1) === 0) txt(ax, x(i), h - 6, d.slice(0,4), {'text-anchor':'middle'}); });
  let p = ''; pts.forEach(([, v], i) => p += (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(v).toFixed(1));
  el('path', {d: p + `L${x(pts.length-1)},${y(0)}L${x(0)},${y(0)}Z`, fill:C.ink, 'fill-opacity':.06, class:'fade'}, svg);
  const line = el('path', {d:p, fill:'none', stroke:C.ink, 'stroke-width':2, 'stroke-linejoin':'round', class:'draw'}, svg); setLen(line);
  const peak = pts.reduce((b, q, i) => q[1] > pts[b][1] ? i : b, 0);
  if (peak > -1) { const g = el('g', {class:'fade'}, svg); el('circle', {cx:x(peak), cy:y(pts[peak][1]), r:3.5, fill:C.paper, stroke:C.ink, 'stroke-width':1.5}, g);
    txt(g, x(peak) + (narrow ? -8 : 0), y(pts[peak][1]) - 12, `Peak ${pts[peak][1].toFixed(1)}, ${MONTHS[+pts[peak][0].slice(5,7)-1]} ${pts[peak][0].slice(0,4)}`, {'text-anchor': narrow ? 'end' : 'middle', fill:C.ink, 'font-size':11}); }
  const li = pts.length - 1, g = el('g', {class:'fade'}, svg);
  const ring = el('circle', {cx:x(li), cy:y(pts[li][1]), r:6, fill:'none', stroke:C.red, 'stroke-width':1.5}, g);
  if (!reduce) { el('animate', {attributeName:'r', values:'6;14;6', dur:'2.4s', repeatCount:'indefinite'}, ring); el('animate', {attributeName:'opacity', values:'1;0;1', dur:'2.4s', repeatCount:'indefinite'}, ring); }
  el('circle', {cx:x(li), cy:y(pts[li][1]), r:4.5, fill:C.red}, g);
  if (!narrow) txt(g, x(li) + 12, y(pts[li][1]) + 4, 'Now', {fill:C.redInk, 'font-size':11});
  const cross = el('line', {y1:m.t, y2:m.t + ih, stroke:C.red, 'stroke-width':1, opacity:0}, svg);
  const dot = el('circle', {r:4.5, fill:C.red, opacity:0}, svg);
  const move = e => {
    const r = box.getBoundingClientRect(), cx = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    const i = Math.max(0, Math.min(li, Math.round((cx - m.l) / iw * li)));
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('opacity', 1);
    dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(pts[i][1])); dot.setAttribute('opacity', 1);
    setReading(i);
  };
  const leave = () => { cross.setAttribute('opacity', 0); dot.setAttribute('opacity', 0); setReading(li); };
  box.onmousemove = move; box.ontouchmove = move; box.onmouseleave = leave; box.ontouchend = leave;
}

/* ---------- SupplyGuard: forecast error bars ---------- */
function drawMAE() {
  const box = $('#mae-chart'); if (!box) return;
  const {svg, w, h} = svgFor(box);
  const rows = D.mae, narrow = w < 520;
  const m = {l: narrow ? 0 : 190, r: 70, t: 6, b: 26};
  const iw = w - m.l - m.r, rowH = (h - m.t - m.b) / rows.length, max = .55;
  const x = v => m.l + v / max * iw;
  const ax = el('g', {class:'ax'}, svg);
  [0, .1, .2, .3, .4, .5].forEach(v => { el('line', {x1:x(v), x2:x(v), y1:m.t, y2:h - m.b, 'stroke-dasharray': v ? '2 4' : ''}, ax); txt(ax, x(v), h - 6, v.toFixed(1), {'text-anchor':'middle'}); });
  rows.forEach(([name, v], i) => {
    const best = i === rows.length - 1, bh = Math.min(30, rowH * .46);
    const cy = m.t + rowH * (i + .5) + (narrow ? 8 : 0);
    const g = el('g', {class:'fade', style:`transition-delay:${.1 + i * .15}s`}, svg);
    if (narrow) txt(g, 0, cy - bh/2 - 7, name, {fill: best ? C.redInk : C.ink2, 'font-size':12, 'font-weight': best ? 500 : 400});
    else txt(g, m.l - 14, cy + 4, name, {'text-anchor':'end', fill: best ? C.redInk : C.ink2, 'font-size':12.5, 'font-weight': best ? 500 : 400});
    const bar = el('rect', {x:m.l, y:cy - bh/2, width:0, height:bh, fill: best ? C.red : C.ink, class:'bar', style:`transition-delay:${.2 + i * .15}s`}, g);
    bar.dataset.w = x(v) - m.l;
    txt(g, x(v) + 10, cy + 5, v.toFixed(4), {fill: best ? C.redInk : C.ink, 'font-size':13, 'font-weight':500});
  });
  const y1 = m.t + rowH * 2.5 + (narrow ? 8 : 0), y2 = m.t + rowH * 3.5 + (narrow ? 8 : 0);
  const g = el('g', {class:'fade', style:'transition-delay:1.1s'}, svg);
  const bx = x(.4129) + 62;
  if (bx < w - 4) { el('path', {d:`M${x(.4129)+56},${y1} H${bx} V${y2} H${x(.3815)+64}`, fill:'none', stroke:C.red, 'stroke-width':1.2}, g);
    if (bx + 60 < w) txt(g, bx + 8, (y1 + y2) / 2 + 4, '−7.6%', {fill:C.redInk, 'font-size':12, 'font-weight':500}); }
}
function growMAE(box) { box.querySelectorAll('rect[data-w]').forEach(r => r.setAttribute('width', r.dataset.w)); }

/* ---------- macro: points per indicator ---------- */
function drawContrib() {
  const box = $('#contrib-chart'); if (!box) return;
  const rows = D.contrib.map(([n, v]) => [n, v, (D.contribBase.find(b => b[0] === n) || [n, null])[1]]).sort((a, b) => b[1] - a[1]);
  const rowH = 36; box.style.height = (rows.length * rowH + 56) + 'px';
  const {svg, w, h} = svgFor(box);
  const narrow = w < 460;
  const m = {l: narrow ? 96 : 112, r: narrow ? 46 : 104, t: 4, b: 44};
  const iw = w - m.l - m.r, x = v => m.l + v / 25 * iw;
  const ax = el('g', {class:'ax'}, svg);
  [0, 5, 10, 15, 20, 25].forEach(v => { el('line', {x1:x(v), x2:x(v), y1:m.t, y2:h - m.b + 4, 'stroke-dasharray': v ? '2 4' : ''}, ax); txt(ax, x(v), h - m.b + 18, v, {'text-anchor':'middle'}); });
  rows.forEach(([name, v, base], i) => {
    const cy = m.t + i * rowH + rowH / 2, top = i === 0;
    const g = el('g', {class:'fade', style:`transition-delay:${.1 + i * .1}s`}, svg);
    txt(g, m.l - 12, cy + 4, name, {'text-anchor':'end', fill: top ? C.redInk : C.ink, 'font-size':12, 'font-weight': top ? 500 : 400});
    el('rect', {x:m.l, y:cy - 9, width:Math.max(1, x(v) - m.l), height:18, fill: top ? C.red : C.ink}, g);
    if (base != null) el('line', {x1:x(base), x2:x(base), y1:cy - 13, y2:cy + 13, stroke:C.ink, 'stroke-width':2, 'stroke-dasharray':'3 2'}, g);
    txt(g, x(Math.max(v, base || 0)) + 9, cy + 4, v.toFixed(1), {fill:C.ink, 'font-size':12, 'font-weight':500});
    if (base != null && !narrow) { const d = v - base; txt(g, w, cy + 4, `${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d).toFixed(1)} since Mar`, {'text-anchor':'end', fill: d > .05 ? C.redInk : C.ink3, 'font-size':11}); }
  });
  const lg = el('g', {class:'fade', style:'transition-delay:.9s'}, svg);
  el('line', {x1:m.l, x2:m.l + 14, y1:h - 6, y2:h - 6, stroke:C.ink, 'stroke-width':2, 'stroke-dasharray':'3 2'}, lg);
  txt(lg, m.l + 20, h - 2, 'March 2026 level', {'font-size':11});
}

/* ---------- timeline ---------- */
function drawTimeline() {
  const box = $('#timeline'); if (!box) return;
  const {svg, w, h} = svgFor(box);
  const start = 2024 + 6/12, end = 2027, m = {l: 4, r: 8, t: 8, b: 24};
  const iw = w - m.l - m.r, x = t => m.l + (t - start) / (end - start) * iw, T = (y, mo) => y + (mo - 1) / 12, narrow = w < 480;
  const rows = [
    {name:'BSc Computer Science, Covenant University', short:'Covenant University', a:start, b:T(2024,10), fade:true},
    {name:'IT Intern, PwC Nigeria', short:'PwC Nigeria', a:T(2024,11), b:T(2025,3)},
    {name:'NYSC: Data and IT, local government', short:'NYSC', a:T(2025,7), b:T(2026,5)},
    {name:'BI Analyst, CredPal', short:'CredPal', a:T(2026,5), b:T(2026,12.3), now:true},
  ];
  const ax = el('g', {class:'ax'}, svg);
  [2025, 2026].forEach(v => { el('line', {x1:x(v), x2:x(v), y1:m.t, y2:h - m.b, 'stroke-dasharray':'2 4'}, ax); txt(ax, x(v) + 4, h - 6, v); });
  const grad = el('linearGradient', {id:'tlfade'}, el('defs', {}, svg));
  el('stop', {offset:0, 'stop-color':C.ink, 'stop-opacity':0}, grad); el('stop', {offset:.7, 'stop-color':C.ink, 'stop-opacity':1}, grad);
  const rowH = (h - m.t - m.b) / rows.length;
  rows.forEach((r, i) => {
    const cy = m.t + rowH * i + rowH * .64, g = el('g', {class:'fade', style:`transition-delay:${.15 + i * .2}s`}, svg);
    el('rect', {x:x(r.a), y:cy - 6, width:Math.max(4, x(r.b) - x(r.a)), height:12, fill: r.now ? C.red : r.fade ? 'url(#tlfade)' : C.ink}, g);
    if (r.now) { el('path', {d:`M${x(r.b)},${cy-9} l9,9 l-9,9 z`, fill:C.red}, g); txt(g, x(r.a) - 8, cy + 4, narrow ? r.short : r.name, {'text-anchor':'end', fill:C.redInk, 'font-size':12, 'font-weight':500}); }
    else txt(g, Math.max(x(r.a), m.l), cy - 13, narrow ? r.short : r.name, {fill:C.ink, 'font-size':12});
  });
}

/* ---------- Amazing Grace: every dot is ₦250K ---------- */
const Dots = (() => {
  const host = $('#dots'); if (!host) return null;
  const cv = host.querySelector('canvas'), ctx = cv.getContext('2d');
  const PER = .25, WALK = .416;
  const counts = D.revenue.map(v => Math.round(v / PER)), total = counts.reduce((a, b) => a + b, 0);
  const walkIdx = new Set(); // spread walk-ins evenly so both views agree
  for (let k = 0; k < total; k++) if (Math.floor((k + 1) * WALK) > Math.floor(k * WALK)) walkIdx.add(k);
  let W, H, dpr, P = [], mode = 0, raf = null, started = false, geo = {};
  function size() { dpr = Math.min(2, devicePixelRatio || 1); W = host.clientWidth; H = host.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function targets() {
    const T = [], lab = 22, base = H - lab;
    const bw = W / 12, cols = Math.max(3, Math.min(6, Math.floor(bw * .78 / 5))), gap = Math.min(7, bw * .78 / cols);
    const rowsNeeded = Math.ceil(Math.max(...counts) / cols), gy = Math.min(gap, (base - 26) / rowsNeeded), r = Math.max(1.3, Math.min(gap, gy) * .36);
    geo = {bw, base, gy, cols, lab};
    if (mode === 0) {
      let k = 0;
      counts.forEach((c, mo) => { const x0 = mo * bw + bw / 2 - (cols - 1) * gap / 2;
        for (let j = 0; j < c; j++, k++) T.push({x: x0 + (j % cols) * gap, y: base - 4 - Math.floor(j / cols) * gy, red: mo === 10, r}); });
    } else {
      const walk = [...walkIdx].length, side = Math.ceil(Math.sqrt(total * (W / 2) / (base - 10) )), g2 = Math.min((W / 2 - 24) / side, (base - 10) / Math.ceil(total / side));
      let a = 0, b = 0;
      for (let k = 0; k < total; k++) {
        const isW = walkIdx.has(k), n = isW ? a++ : b++, ox = isW ? 0 : W / 2 + 12;
        T.push({x: ox + (n % side) * g2 + g2 / 2, y: base - 4 - Math.floor(n / side) * g2, red: isW, r: Math.max(1.3, g2 * .36)});
      }
      geo.walk = walk; geo.side = side; geo.g2 = g2;
    }
    return T;
  }
  function setTargets(kick) {
    const T = targets();
    T.forEach((t, i) => { const p = P[i] || (P[i] = {x: Math.random() * W, y: Math.random() * H * .6, vx: 0, vy: 0, d: Math.random() * 500});
      Object.assign(p, {tx: t.x, ty: t.y, red: t.red, r: t.r}); if (kick) { p.vx += (Math.random() - .5) * 10; p.vy -= Math.random() * 10; } });
    if (reduce || !started) P.forEach(p => { if (reduce) { p.x = p.tx; p.y = p.ty; } });
  }
  function labels() {
    ctx.font = '11px "DM Mono", monospace'; ctx.textAlign = 'center';
    if (mode === 0) MONTHS.forEach((m, i) => { ctx.fillStyle = i === 10 ? C.redInk : C.ink3; ctx.fillText(m[0], i * geo.bw + geo.bw / 2, H - 4); });
    else { ctx.textAlign = 'left'; ctx.fillStyle = C.redInk; ctx.fillText('Walk-ins · 41.6%', 0, H - 4); ctx.fillStyle = C.ink3; ctx.fillText('Registered · 58.4%', W / 2 + 12, H - 4); }
  }
  let t0;
  function frame(t) {
    if (!t0) t0 = t;
    ctx.clearRect(0, 0, W, H); let moving = false;
    for (const p of P) {
      if (t - t0 > p.d) { p.vx += (p.tx - p.x) * .014; p.vy += (p.ty - p.y) * .014; }
      p.vx *= .84; p.vy *= .84; p.x += p.vx; p.y += p.vy;
      if (Math.abs(p.vx) + Math.abs(p.vy) > .02 || Math.abs(p.tx - p.x) > .3) moving = true;
      ctx.fillStyle = p.hl ? C.red : (mode === 0 ? (p.red ? C.red : C.ink) : (p.red ? C.red : C.ink));
      ctx.globalAlpha = mode === 0 && !p.red && !p.hl ? .86 : 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1; labels();
    raf = moving || t - t0 < 800 ? requestAnimationFrame(frame) : null;
  }
  const kick = () => { if (!raf) { t0 = null; raf = requestAnimationFrame(frame); } };
  size(); setTargets(false);
  // keep dots hidden until in view
  ctx.clearRect(0, 0, W, H);
  host.addEventListener('mousemove', e => {
    if (mode !== 0) return;
    const r = host.getBoundingClientRect(), mo = Math.floor((e.clientX - r.left) / geo.bw);
    if (mo < 0 || mo > 11) return;
    const v = D.revenue[mo];
    showTip(e.clientX, e.clientY - 8, `${MONTHS[mo]} 2025 · <b>₦${v.toFixed(1)}M</b> · ${counts[mo]} dots · ${(v / D.revenue.reduce((a, b) => a + b, 0) * 100).toFixed(1)}%`);
  });
  host.addEventListener('mouseleave', hideTip);
  return {
    start() { started = true; if (reduce) { P.forEach(p => { p.x = p.tx; p.y = p.ty; }); } kick(); },
    set(m) { if (m === mode) return; mode = m; setTargets(true); kick(); },
    repaint() { kick(); },
    resize() { size(); setTargets(false); if (started) { P.forEach(p => { p.x = p.tx; p.y = p.ty; p.vx = p.vy = 0; }); kick(); } }
  };
})();
$$('.toggle button').forEach(b => b.addEventListener('click', () => {
  $$('.toggle button').forEach(x => x.classList.toggle('on', x === b));
  const m = +b.dataset.mode; Dots && Dots.set(m);
  $('#dots-claim').innerHTML = m ? '<b>of sales had no customer attached.</b> Walk-ins paid ₦82.6K a visit against ₦75.6K for registered customers.' : '<b>of the year\'s sales came in one month.</b> November carried the store.';
  $('#retail .giant').innerHTML = m ? '42<sup>%</sup>' : '26<sup>%</sup>';
  $('#dots-key').innerHTML = m ? '<span><i class="k-red"></i>Walk-in, no customer record</span><span><i class="k-ink"></i>Registered customer</span>' : '<span><i class="k-red"></i>November, ₦106M</span><span><i class="k-ink"></i>Every other month</span>';
  $('#dots-cap').textContent = m ? 'The same dots, regrouped by who paid · each dot is ₦250K' : 'Monthly revenue, FY2025 · each dot is ₦250K of sales';
}));

/* ---------- counters ---------- */
function countUp(n) {
  const to = parseFloat(n.dataset.to), dec = +(n.dataset.dec || 0), suf = n.dataset.suf || '';
  if (reduce) { n.textContent = to.toFixed(dec) + suf; return; }
  const t0 = performance.now(), dur = 1500;
  const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); n.textContent = (to * e).toFixed(dec) + suf; if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ---------- draw + in-view ---------- */
const drawers = {'stress-chart':drawStress, 'mae-chart':drawMAE, 'contrib-chart':drawContrib, 'timeline':drawTimeline};
const finish = b => { b.querySelectorAll('.draw').forEach(p => { p.style.transition = 'none'; p.style.strokeDashoffset = 0; }); if (b.id === 'mae-chart') { b.querySelectorAll('.bar').forEach(r => r.style.transition = 'none'); growMAE(b); } };
Object.values(drawers).forEach(f => f());

function setLive() {
  const last = D.stress[D.stress.length - 1];
  const total = D.contrib.reduce((a, c) => a + c[1], 0), fx = (D.contrib.find(c => c[0] === 'Exchange rate') || [0, 0])[1];
  const vals = {month: monthName(last[0]), score: last[1].toFixed(2), fxshare: Math.round(fx / total * 100) + '%'};
  $$('[data-live]').forEach(n => { const v = vals[n.dataset.live]; if (v) n.textContent = v; });
  setReading(D.stress.length - 1);
}
setLive();
fetch('https://raw.githubusercontent.com/Elijjjaaaahhhhh/nigeria-macro-tracker/main/data/processed/stress_index.csv', {cache:'no-store'})
  .then(r => r.ok ? r.text() : Promise.reject(r.status))
  .then(csv => {
    const lines = csv.trim().split(/\r?\n/), head = lines[0].split(','), col = k => head.findIndex(h => h.startsWith(k));
    const iD = col('date'), iS = col('stress_score');
    const names = [['Exchange rate','contrib_NGN'],['Inflation','contrib_Inflation'],['Policy rate','contrib_Monetary'],['Oil price','contrib_Brent'],['Reserves','contrib_External'],['Remittances','contrib_Remittance']];
    const rows = lines.slice(1).map(l => l.split(',')).filter(c => c[iS] !== '' && !isNaN(+c[iS]) && c[iD] >= '2016-12');
    if (rows.length < 24) return;
    D.stress = rows.map(c => [c[iD].slice(0,7), +c[iS]]);
    const lastRow = rows[rows.length - 1];
    D.contrib = names.map(([n, k]) => [n, +lastRow[col(k)] || 0]);
    setLive();
    ['stress-chart', 'contrib-chart'].forEach(id => { drawers[id](); const b = document.getElementById(id); if (b && b.classList.contains('in')) finish(b); });
  }).catch(() => {});

const io = new IntersectionObserver(es => es.forEach(en => {
  if (!en.isIntersecting) return;
  const t = en.target; io.unobserve(t); t.classList.add('in');
  if (t.id === 'mae-chart') requestAnimationFrame(() => growMAE(t));
  if (t.id === 'dots') Dots && Dots.start();
  if (t.dataset.to) countUp(t);
}), {threshold: .2, rootMargin: '0px 0px -5% 0px'});
$$('.chart, #dots, .mini, [data-to], .skills').forEach(n => io.observe(n));

let rw = innerWidth, rt;
addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; clearTimeout(rt); rt = setTimeout(() => {
  Object.entries(drawers).forEach(([id, f]) => { f(); const b = document.getElementById(id); if (b && b.classList.contains('in')) finish(b); });
  Dots && Dots.resize();
}, 150); });

/* ---------- nav highlight ---------- */

/* ---------- lightbox ---------- */
const lb = $('#lightbox');
document.addEventListener('click', e => { const b = e.target.closest('.shot'); if (!b) return; $('#lb-img').src = b.dataset.full; $('#lb-img').alt = b.dataset.cap; $('#lb-cap').textContent = b.dataset.cap; lb.showModal(); });
$('.lb-close').addEventListener('click', () => lb.close());
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });


/* ---------- theme ---------- */
const root = document.documentElement, tbtn = $('#theme');
const setThemeLabel = () => tbtn.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
setThemeLabel();
tbtn.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  document.querySelector('meta[name=theme-color]').setAttribute('content', root.dataset.theme === 'dark' ? '#0B1024' : '#F4F6FB');
  setThemeLabel();
  setTimeout(() => {
    Object.assign(C, readC());
    Object.entries(drawers).forEach(([id, f]) => { f(); const b = document.getElementById(id); if (b && b.classList.contains('in')) finish(b); });
    setReading(D.stress.length - 1);
    Dots && Dots.repaint();
  }, 30);
});

/* ---------- top bar: clock, rotating ticker, sliding nav, progress, hide on scroll ---------- */
const clock = $('#clock');
const tickClock = () => { if (clock) clock.textContent = new Date().toLocaleTimeString('en-GB', {timeZone:'Africa/Lagos', hour:'2-digit', minute:'2-digit'}) + ' WAT'; };
tickClock(); setInterval(tickClock, 20000);
const reel = $('#tick-reel');
if (reel && !reduce) { let k = 0; const n = reel.children.length; setInterval(() => { k = (k + 1) % n; reel.style.transform = `translateY(${-18 * k}px)`; }, 3800); }
const nav = $('#nav'), ind = nav.querySelector('.nav-ind');
function moveInd(a) {
  if (!a) { ind.style.opacity = 0; return; }
  ind.style.opacity = 1; ind.style.width = a.offsetWidth + 'px'; ind.style.transform = `translateX(${a.offsetLeft}px)`;
}
const bar = $('#topbar'), prog = $('#progress');
let lastY = scrollY, ticking = false;
function onScroll() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  prog.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
  bar.classList.toggle('compact', y > 40);
  bar.classList.toggle('hide', y > lastY && y > innerHeight * .9 && !lb.open && !document.body.classList.contains('menu-on'));
  lastY = y; ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, {passive:true});
onScroll();

/* ---------- copy email ---------- */
$('#copy-email') && $('#copy-email').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('elichidera@gmail.com'); b.textContent = 'Copied'; } catch { b.textContent = 'Select the address to copy'; }
  setTimeout(() => b.textContent = 'Copy', 2200);
});

/* ---------- nav pill: sits on the current page, follows the mouse ---------- */
const here = $('.top nav a.on');
const settle = () => { $$('.top nav a').forEach(a => a.classList.remove('hov')); moveInd(here); };
$$('.top nav a').forEach(a => a.addEventListener('mouseenter', () => { $$('.top nav a').forEach(x => x.classList.toggle('hov', x === a)); moveInd(a); }));
nav.addEventListener('mouseleave', settle);
if (here) { ind.style.transition = 'none'; moveInd(here); requestAnimationFrame(() => requestAnimationFrame(() => ind.style.transition = '')); }
document.fonts && document.fonts.ready.then(() => { if (!nav.matches(':hover')) moveInd(here); });

/* ---------- phone menu ---------- */
const mbtn = $('#menu-btn'), menu = $('#menu');
function setMenu(open) {
  mbtn.setAttribute('aria-expanded', open); document.body.classList.toggle('menu-on', open);
  if (open) { menu.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('open'))); }
  else { menu.classList.remove('open'); setTimeout(() => { if (!menu.classList.contains('open')) menu.hidden = true; }, 300); }
}
mbtn && mbtn.addEventListener('click', () => setMenu(mbtn.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-on')) setMenu(false); });

/* ---------- logo: split the name into letters so they can rise one by one ---------- */
const mark = $('.mark'), whoIn = $('.who-in');
if (whoIn) {
  const name = whoIn.textContent; whoIn.textContent = '';
  [...name, '.'].forEach((ch, i) => { const s = document.createElement('i'); s.textContent = ch; s.style.setProperty('--i', i); if (ch === '.') s.style.color = 'transparent'; whoIn.appendChild(s); });
  const measure = () => {
    mark.style.setProperty('--nw', whoIn.scrollWidth + 'px');
    const stop = whoIn.lastChild.getBoundingClientRect(), dot = $('.mono .dot'), dr = dot.getBoundingClientRect(), st = getComputedStyle(dot).transform;
    const cur = st && st !== 'none' ? new DOMMatrix(st).m41 : 0;
    mark.style.setProperty('--dx', (stop.left + 1 - (dr.left - cur)) + 'px');
  };
  measure(); document.fonts && document.fonts.ready.then(measure);
}

/* ---------- top-right menu: slides out to the left as the mouse heads for it ---------- */
const snav = $('.snav'), nbtn = $('#nav-btn'), topEl = $('#topbar');
let pinned = false, closeT;
function setNav(open) {
  if (!snav) return;
  clearTimeout(closeT);
  snav.classList.toggle('open', open); topEl.classList.toggle('nav-open', open);
  nbtn.setAttribute('aria-expanded', open); nbtn.setAttribute('aria-label', open ? 'Hide the pages' : 'Show the pages');
  if (open) setTimeout(() => moveInd($('.top nav a.hov') || here), 60); else settle();
}
if (snav) {
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (fine) document.addEventListener('mousemove', e => {
    if (pinned || getComputedStyle(snav).display === 'none') return;
    const r = nbtn.getBoundingClientRect();
    const near = e.clientY < r.bottom + 46 && e.clientX > r.left - 210;
    const inside = snav.matches(':hover');
    if (near || inside) { if (!snav.classList.contains('open')) setNav(true); else clearTimeout(closeT); }
    else if (snav.classList.contains('open') && !snav.contains(document.activeElement)) { clearTimeout(closeT); closeT = setTimeout(() => setNav(false), 260); }
  });
  nbtn.addEventListener('click', () => { pinned = !snav.classList.contains('open'); setNav(pinned); });
  snav.addEventListener('focusin', () => setNav(true));
  snav.addEventListener('focusout', () => setTimeout(() => { if (!snav.contains(document.activeElement) && !pinned) setNav(false); }, 10));
  addEventListener('keydown', e => { if (e.key === 'Escape' && snav.classList.contains('open')) { pinned = false; setNav(false); nbtn.focus(); } });
  document.addEventListener('click', e => { if (pinned && !snav.contains(e.target)) { pinned = false; setNav(false); } });
}

/* ---------- page transitions: every page has its own ---------- */
const H = document.documentElement, tx = $('.tx'), txl = $('.tx .lbl');
const PAGES = {'/':['home','Home'], '/work':['work','Projects'], '/experience':['exp','Experience'], '/about':['about','About'], '/contact':['contact','Contact'],
  '/work/supplyguard':['sg','SupplyGuard'], '/work/macro-tracker':['macro','Macro Tracker'], '/work/amazing-grace':['ag','Amazing Grace']};
const clean = p => (p.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1')) || '/';
const setOrigin = () => { const d = $('.mono .dot'); if (d) { const r = d.getBoundingClientRect(); H.style.setProperty('--ox', (r.left + r.width / 2) + 'px'); } };
function macroShape(off) { // the stress index's silhouette, shifted by off (in % of the screen)
  const s = D.stress, n = 48, pts = [];
  for (let k = 0; k <= n; k++) { const v = s[Math.round(k / n * (s.length - 1))][1]; pts.push(`${(k / n * 100).toFixed(2)}% ${((1 - v / 100) * 55 + off).toFixed(2)}%`); }
  return pts;
}
const macroIn = () => tx.animate([{clipPath:`polygon(0% 100%, ${macroShape(100).join(', ')}, 100% 100%)`}, {clipPath:`polygon(0% 100%, ${macroShape(-60).join(', ')}, 100% 100%)`}], {duration:620, easing:'cubic-bezier(.7,0,.25,1)', fill:'forwards'});
const macroOut = () => tx.animate([{clipPath:`polygon(0% 0%, ${macroShape(100).join(', ')}, 100% 0%)`}, {clipPath:`polygon(0% 0%, ${macroShape(-60).join(', ')}, 100% 0%)`}], {duration:640, delay:80, easing:'cubic-bezier(.7,0,.25,1)', fill:'forwards'});
if (H.classList.contains('arriving')) {
  try { sessionStorage.removeItem('tx'); } catch {}
  setOrigin();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const k = H.dataset.tx;
    H.classList.add('arrived'); H.classList.remove('arriving');
    const a = k === 'macro' && tx.animate ? macroOut() : null;
    setTimeout(() => { H.classList.remove('arrived'); if (a) a.cancel(); delete H.dataset.tx; }, 950);
  }));
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (a.target === '_blank' || a.hasAttribute('download')) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || /\.(pdf|png|jpe?g|svg)$/i.test(u.pathname)) return;
  if (clean(u.pathname) === clean(location.pathname)) { if (!u.hash) { e.preventDefault(); scrollTo({top:0, behavior: reduce ? 'auto' : 'smooth'}); if (document.body.classList.contains('menu-on')) setMenu(false); } return; }
  e.preventDefault();
  const [k, name] = PAGES[clean(u.pathname)] || ['dflt', a.dataset.label || ''];
  if (reduce) { location.href = u.href; return; }
  txl.textContent = name; H.dataset.tx = k; setOrigin();
  try { sessionStorage.setItem('tx', JSON.stringify({k, l:name, t:Date.now()})); } catch {}
  H.classList.add('leaving');
  if (k === 'macro' && tx.animate) macroIn();
  setTimeout(() => { location.href = u.href; }, k === 'contact' || k === 'home' || k === 'macro' ? 640 : 600);
});
addEventListener('pageshow', e => { if (e.persisted) { H.classList.remove('leaving', 'arriving', 'arrived'); delete H.dataset.tx; tx.getAnimations().forEach(x => x.cancel()); try { sessionStorage.removeItem('tx'); } catch {} if (menu) setMenu(false); } });

/* ---------- home: skills strip, hover / tap / arrow keys ---------- */
const chips = $$('.hs-chip'), hp = $('#hs-panel');
function pickSkill(c, focus) {
  if (!c || c.classList.contains('on')) { if (focus && c) c.focus(); return; }
  chips.forEach(x => { const on = x === c; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
  $('#hs-n').textContent = c.querySelector('span').textContent;
  $('#hs-y').textContent = c.dataset.yrs;
  const l = $('#hs-l'); l.textContent = c.dataset.lvl; l.className = 'sk-lvl sk-' + c.dataset.lvl.toLowerCase();
  $('#hs-b').style.setProperty('--p', c.dataset.p / 100);
  $('#hs-pf').textContent = c.dataset.proof;
  const a = $('#hs-a'); a.hidden = !c.dataset.href; if (c.dataset.href) { a.href = c.dataset.href; $('#hs-k').textContent = c.dataset.link; }
  hp.setAttribute('aria-labelledby', c.id);
  hp.classList.remove('swap'); void hp.offsetWidth; hp.classList.add('swap');
  if (focus) c.focus();
}
if (chips.length) {
  chips.forEach((c, i) => { c.tabIndex = i ? -1 : 0;
    c.addEventListener('click', () => pickSkill(c));
    c.addEventListener('focus', () => pickSkill(c));
    if (matchMedia('(hover:hover)').matches) c.addEventListener('mouseenter', () => pickSkill(c));
    c.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); pickSkill(chips[(i + d + chips.length) % chips.length], true); } });
  });
}

/* ---------- home: a peek at each project follows the cursor ---------- */
const peek = $('#peek');
if (peek && matchMedia('(hover:hover)').matches) {
  let px = 0, py = 0, tx = 0, ty = 0, on = false, rafP = null;
  const loop = () => { px += (tx - px) * .16; py += (ty - py) * .16; peek.style.left = px + 'px'; peek.style.top = py + 'px'; rafP = on || Math.abs(tx - px) > .5 ? requestAnimationFrame(loop) : null; };
  $$('.row[data-img]').forEach(r => {
    r.addEventListener('mouseenter', e => { peek.src = r.dataset.img; on = true; if (!rafP) { px = tx = e.clientX + 200; py = ty = e.clientY; rafP = requestAnimationFrame(loop); } peek.classList.add('show'); });
    r.addEventListener('mousemove', e => { tx = e.clientX + Math.min(260, innerWidth * .18); ty = e.clientY; });
    r.addEventListener('mouseleave', () => { on = false; peek.classList.remove('show'); });
  });
}

/* ---------- home hook: noise that sorts itself into an answer ---------- */
(() => {
  const cv = document.getElementById('hook-dots'); if (!cv) return;
  const ctx = cv.getContext('2d'), btn = $('#hook-btn'), word = $('#hook-w'), sub = $('#hook-s'), cap = $('#hook-c');
  const REV = D.revenue, MO = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const pal = () => ['--v1','--v2','--v3','--v4','--v5','--v6'].map(css);
  let W = 0, H = 0, dpr = 1, sorted = false, cols = [], P = [], mouse = {x:-999, y:-999}, raf = 0, idle = 0, touched = false, colours = pal();
  REV.forEach((v, m) => { const n = Math.round(v / 0.25); for (let i = 0; i < n; i++) P.push({m, i, x:0, y:0, tx:0, ty:0, vx:0, vy:0, c:(Math.random() * 6) | 0, ph:Math.random() * 6.28}); });
  const counts = REV.map(v => Math.round(v / 0.25));
  function layout() {
    const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const base = H - 26, cw = W / 12, max = Math.max(...counts);
    const room = base - 58; let g = Math.sqrt((cw * .78) * room / max), per = 1;
    for (; g > 2; g -= .1) { per = Math.max(1, Math.floor(cw * .78 / g)); if (Math.ceil(max / per) * g <= room) break; }
    cols = counts.map((c, m) => ({x0: m * cw + (cw - per * g) / 2 + g / 2, per, g, base, cw}));
    P.forEach(p => { const k = cols[p.m]; p.sx = k.x0 + (p.i % k.per) * k.g; p.sy = k.base - g / 2 - Math.floor(p.i / k.per) * k.g; p.r = Math.max(1.2, g * .36);
      p.rx = 6 + Math.random() * (W - 12); p.ry = 6 + Math.random() * (H - 12); if (!p.x) { p.x = p.rx; p.y = p.ry; } });
    target();
  }
  function target() { P.forEach(p => { p.tx = sorted ? p.sx : p.rx; p.ty = sorted ? p.sy : p.ry; }); }
  function setState(s) {
    sorted = s; target(); P.forEach(p => { p.vx += (Math.random() - .5) * 6; p.vy -= Math.random() * 6; });
    if (s) { P.forEach(p => { p.rx = 6 + Math.random() * (W - 12); p.ry = 6 + Math.random() * (H - 12); });
      word.textContent = 'an answer.'; sub.textContent = 'Same dots, sorted by month. November alone brought in ₦106M, a quarter of the year. Finding that, and making it this obvious, is the job.';
      btn.textContent = 'Scramble it again'; cap.textContent = 'Amazing Grace sales by month, FY2025 · sample data'; }
    else { word.textContent = 'noise.'; sub.textContent = '1,653 dots. Each one is ₦250K of sales from my Amazing Grace retail project, thrown down in no order at all. Run your cursor through it, then let me sort it.';
      btn.textContent = 'Sort the data'; cap.textContent = ''; }
    word.classList.remove('flip'); void word.offsetWidth; word.classList.add('flip');
    kick();
  }
  function frame(t) {
    ctx.clearRect(0, 0, W, H); let moving = 0;
    const ink = css('--ink-4'), hi = css('--v4'), hi2 = css('--red');
    for (const p of P) {
      let fx = (p.tx - p.x) * (sorted ? .075 : .02), fy = (p.ty - p.y) * (sorted ? .075 : .02);
      if (!sorted) { fx += Math.cos(t / 900 + p.ph) * .06; fy += Math.sin(t / 1100 + p.ph) * .06; }
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 6400) { const d = Math.sqrt(d2) || 1, f = (80 - d) / 80 * (sorted ? 2.2 : 3.4); fx += dx / d * f; fy += dy / d * f; }
      p.vx = (p.vx + fx) * .82; p.vy = (p.vy + fy) * .82; p.x += p.vx; p.y += p.vy;
      if (Math.abs(p.vx) + Math.abs(p.vy) > .05) moving++;
      ctx.fillStyle = sorted ? (p.m === 10 ? hi2 : ink) : colours[p.c];
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    if (sorted) { ctx.font = '500 11px "DM Mono", monospace'; ctx.textAlign = 'center';
      cols.forEach((k, m) => { ctx.fillStyle = m === 10 ? css('--red-ink') : css('--ink-3'); ctx.fillText(MO[m], m * k.cw + k.cw / 2, H - 6); });
      const k = cols[10], top = k.base - Math.ceil(counts[10] / k.per) * k.g; ctx.fillStyle = css('--ink'); ctx.font = '600 12px "DM Mono", monospace'; ctx.fillText('₦106M', 10 * k.cw + k.cw / 2, top - 8); }
    if (moving > 3 || !sorted || mouse.x > -999) raf = requestAnimationFrame(frame); else raf = 0;
  }
  const kick = () => { if (!raf && !reduce) raf = requestAnimationFrame(frame); else if (reduce) { P.forEach(p => { p.x = p.tx; p.y = p.ty; }); frame(0); } };
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; touched = true; kick(); });
  cv.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
  cv.addEventListener('click', () => setState(!sorted));
  btn.addEventListener('click', () => { touched = true; setState(!sorted); });
  addEventListener('resize', () => { layout(); kick(); });
  new MutationObserver(() => { colours = pal(); kick(); }).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
  layout(); if (reduce) { sorted = true; setState(true); } else kick();
  idle = setTimeout(() => { if (!sorted && !touched) setState(true); }, 5200);
  new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; } else if (e.isIntersecting) kick(); })).observe(cv);
})();

/* ---------- a bit more life: reveals on scroll, each project in its own colour ---------- */
(() => {
  const PC = {'/work/supplyguard':'#00A896', '/work/macro-tracker':'#F23D5C', '/work/amazing-grace':'#FFB41F'};
  document.querySelectorAll('a[href^="/work/"]').forEach(a => { const c = PC[a.getAttribute('href')]; if (c) a.style.setProperty('--pc', c); });
  if (reduce || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js-reveal');
  const items = document.querySelectorAll('.sec-head, .rows li, .tile, .card, .fig, .role, .sk-group, .shot, .ms li, .edu-card, .hs, .hn-in, .pager');
  const ob = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('shown'); ob.unobserve(e.target); } }), {threshold:.12, rootMargin:'0px 0px -6% 0px'});
  items.forEach((n, i) => { const r = n.getBoundingClientRect(); if (r.top < innerHeight) { n.classList.add('shown'); return; } n.classList.add('reveal'); n.style.setProperty('--d', (i % 4) * 70 + 'ms'); ob.observe(n); });
})();
})();
