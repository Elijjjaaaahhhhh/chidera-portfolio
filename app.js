'use strict';
(() => {
const D = window.PORTFOLIO_DATA;
const NS = 'http://www.w3.org/2000/svg';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = {ink:css('--ink'), ink2:css('--ink-2'), ink3:css('--ink-3'), rule:css('--rule'), signal:css('--signal'),
  paper2:css('--paper-2'), teal:css('--teal'), green:css('--green'), amber:css('--amber'), red:css('--red')};
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}
function txt(parent, x, y, s, attrs = {}) { const t = el('text', {x, y, ...attrs}, parent); t.textContent = s; return t; }
function svgFor(box) {
  box.innerHTML = '';
  const w = box.clientWidth, h = box.clientHeight;
  const svg = el('svg', {viewBox:`0 0 ${w} ${h}`, preserveAspectRatio:'none'}, box);
  return {svg, w, h};
}
function setLen(path) { const L = path.getTotalLength(); path.style.setProperty('--len', L); }

/* tooltip */
const tip = $('#tip');
function showTip(x, y, html) { tip.innerHTML = html; tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.classList.add('show'); }
function hideTip() { tip.classList.remove('show'); }

/* ---------- Fig 0: stress index ---------- */
function drawStress() {
  const box = $('#stress-chart'); if (!box) return;
  const {svg, w, h} = svgFor(box);
  const pts = D.stress;
  const narrow = w < 560;
  const m = {l: 30, r: narrow ? 14 : 70, t: 18, b: 26};
  const iw = w - m.l - m.r, ih = h - m.t - m.b;
  const x = i => m.l + (i / (pts.length - 1)) * iw;
  const y = v => m.t + (1 - v / 100) * ih;

  // bands
  const bands = [[0,33,C.green,'Green'],[33,66,C.amber,'Amber'],[66,100,C.red,'Red']];
  bands.forEach(([a,b,c,n]) => {
    el('rect', {x:m.l, y:y(b), width:iw, height:y(a)-y(b), fill:c, opacity:.07}, svg);
    txt(svg, m.l + 8, y(b) + 14, n, {fill:c, 'font-size':11});
  });
  const ax = el('g', {class:'ax'}, svg);
  [0,33,66,100].forEach(v => { el('line', {x1:m.l, x2:m.l+iw, y1:y(v), y2:y(v), 'stroke-dasharray': v%100 ? '2 4' : ''}, ax); txt(ax, m.l-8, y(v)+4, v, {'text-anchor':'end'}); });
  pts.forEach(([d], i) => { if (d.endsWith('-01') && (+d.slice(0,4)) % (narrow ? 2 : 1) === 0) {
    el('line', {x1:x(i), x2:x(i), y1:m.t+ih, y2:m.t+ih+5}, ax); txt(ax, x(i), m.t+ih+18, d.slice(0,4), {'text-anchor':'middle'}); } });

  // area + line
  let dPath = '';
  pts.forEach(([,v], i) => dPath += (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(v).toFixed(1));
  el('path', {d: dPath + `L${x(pts.length-1)},${y(0)}L${x(0)},${y(0)}Z`, fill:C.ink, 'fill-opacity':.05, class:'fade'}, svg);
  const line = el('path', {d:dPath, fill:'none', stroke:C.ink, 'stroke-width':1.8, 'stroke-linejoin':'round', class:'draw'}, svg);
  setLen(line);

  // annotations
  const idx = d => pts.findIndex(p => p[0] === d);
  const anno = (i, label, dy, anchor='middle') => {
    const g = el('g', {class:'fade'}, svg);
    const px = x(i), py = y(pts[i][1]);
    el('line', {x1:px, x2:px, y1:py, y2:py+dy*0.7, stroke:C.ink3, 'stroke-width':1}, g);
    el('circle', {cx:px, cy:py, r:3, fill:C.paper2, stroke:C.ink, 'stroke-width':1.3}, g);
    txt(g, px, py + dy, label, {class:'anno', 'text-anchor':anchor});
  };
  const peak = idx('2024-11'), low = idx('2018-10');
  if (peak > -1) anno(peak, `Peak 79.4, Nov 2024`, -14, narrow ? 'end' : 'middle');
  if (low > -1 && !narrow) anno(low, `Low 29.6, Oct 2018`, 26);

  // now marker
  const li = pts.length - 1, lv = pts[li][1];
  const g = el('g', {class:'fade'}, svg);
  const ring = el('circle', {cx:x(li), cy:y(lv), r:5, fill:'none', stroke:C.signal, 'stroke-width':1.5}, g);
  if (!reduce) { const a = el('animate', {attributeName:'r', values:'5;12;5', dur:'2.4s', repeatCount:'indefinite'}, ring); el('animate', {attributeName:'opacity', values:'1;0;1', dur:'2.4s', repeatCount:'indefinite'}, ring); }
  el('circle', {cx:x(li), cy:y(lv), r:4, fill:C.signal}, g);
  if (!narrow) { txt(g, x(li)+10, y(lv)-8, 'Now', {fill:C.signal, 'font-size':10}); txt(g, x(li)+10, y(lv)+6, lv.toFixed(2), {class:'lbl-strong', 'font-size':13}); }

  // hover
  const cross = el('line', {y1:m.t, y2:m.t+ih, stroke:C.signal, 'stroke-width':1, opacity:0}, svg);
  const dot = el('circle', {r:4, fill:C.signal, opacity:0}, svg);
  const move = e => {
    const r = box.getBoundingClientRect();
    const cx = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    const i = Math.max(0, Math.min(pts.length-1, Math.round((cx - m.l) / iw * (pts.length-1))));
    const [d, v] = pts[i];
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('opacity', .6);
    dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(v)); dot.setAttribute('opacity', 1);
    const band = v >= 67 ? 'Red' : v >= 34 ? 'Amber' : 'Green';
    showTip(r.left + x(i), r.top + y(v), `${MONTHS[+d.slice(5)-1]} ${d.slice(0,4)} · <b>${v.toFixed(2)}</b> · ${band}`);
  };
  const leave = () => { cross.setAttribute('opacity', 0); dot.setAttribute('opacity', 0); hideTip(); };
  box.onmousemove = move; box.ontouchmove = move; box.onmouseleave = leave; box.ontouchend = leave;
}

/* ---------- Fig 1: MAE dot plot ---------- */
function drawMAE() {
  const box = $('#mae-chart'); if (!box) return;
  const {svg, w, h} = svgFor(box);
  const rows = D.mae;
  const narrow = w < 520;
  const m = {l: narrow ? 8 : 178, r: 24, t: narrow ? 6 : 10, b: 28};
  const lo = .36, hi = .52;
  const iw = w - m.l - m.r;
  const rowH = (h - m.t - m.b) / rows.length;
  const x = v => m.l + (v - lo) / (hi - lo) * iw;
  const ax = el('g', {class:'ax'}, svg);
  [.36,.40,.44,.48,.52].forEach(v => { el('line', {x1:x(v), x2:x(v), y1:m.t, y2:h-m.b, 'stroke-dasharray':'2 4'}, ax); txt(ax, x(v), h-m.b+16, v.toFixed(2), {'text-anchor':'middle'}); });
  rows.forEach(([name, v], i) => {
    const cy = m.t + rowH * (i + .5) + (narrow ? 6 : 0);
    const best = i === rows.length - 1;
    const g = el('g', {class:'fade', style:`transition-delay:${.25 + i*.18}s`}, svg);
    if (narrow) txt(g, m.l, cy - 12, name, {fill: best ? C.ink : C.ink3, 'font-size':11});
    else txt(g, m.l - 14, cy + 4, name, {'text-anchor':'end', fill: best ? C.ink : C.ink2, 'font-size':12, 'font-weight': best ? 600 : 400});
    el('line', {x1:x(lo), x2:x(v), y1:cy, y2:cy, stroke: best ? C.signal : C.rule, 'stroke-width': best ? 2 : 1}, g);
    el('circle', {cx:x(v), cy, r: best ? 7 : 5, fill: best ? C.signal : C.paper2, stroke: best ? C.signal : C.ink, 'stroke-width':1.3}, g);
    txt(g, x(v) + (best ? 13 : 10), cy + 4, v.toFixed(4), {fill: best ? C.signal : C.ink2, 'font-weight': best ? 600 : 400});
  });
  // gap bracket between rolling mean and model
  const y1 = m.t + rowH * 2.5 + (narrow ? 6 : 0), y2 = m.t + rowH * 3.5 + (narrow ? 6 : 0);
  const g = el('g', {class:'fade', style:'transition-delay:1.1s'}, svg);
  const bx = x(.4129) + 62;
  if (bx < w - 40) {
    el('path', {d:`M${x(.4129)+52},${y1} H${bx} V${y2} H${x(.3815)+64}`, fill:'none', stroke:C.signal, 'stroke-width':1, 'stroke-dasharray':'3 3'}, g);
    txt(g, bx + 8, (y1+y2)/2 + 5, '−7.6% error', {class:'anno', fill:C.signal});
  }
}

/* ---------- Fig 2: points per indicator, latest vs March 2026 ---------- */
function drawContrib() {
  const box = $('#contrib-chart'); if (!box) return;
  const rows = D.contrib.map(([n, v]) => [n, v, (D.contribBase.find(b => b[0] === n) || [n, null])[1]]).sort((a, b) => b[1] - a[1]);
  const rowH = 38;
  box.style.height = (rows.length * rowH + 62) + 'px';
  const {svg, w, h} = svgFor(box);
  const narrow = w < 520;
  const m = {l: narrow ? 98 : 140, r: narrow ? 64 : 120, t: 8, b: 48};
  const iw = w - m.l - m.r;
  const max = 25;
  const x = v => m.l + v / max * iw;
  const ax = el('g', {class:'ax'}, svg);
  (narrow ? [0, 10, 20] : [0, 5, 10, 15, 20, 25]).forEach(v => { el('line', {x1:x(v), x2:x(v), y1:m.t, y2:h-m.b+4, 'stroke-dasharray': v ? '2 4' : ''}, ax); txt(ax, x(v), h-m.b+20, v, {'text-anchor':'middle'}); });
  rows.forEach(([name, v, base], i) => {
    const cy = m.t + i * rowH + rowH / 2;
    const top = i === 0;
    const g = el('g', {class:'fade', style:`transition-delay:${.15 + i*.12}s`}, svg);
    txt(g, m.l - 12, cy + 4, name, {'text-anchor':'end', fill: top ? C.signal : C.ink, 'font-size':12, 'font-weight': top ? 600 : 400});
    el('rect', {x:m.l, y:cy-9, width:Math.max(1, x(v)-m.l), height:18, fill: top ? C.signal : C.ink, opacity: top ? 1 : .82}, g);
    if (base != null) el('line', {x1:x(base), x2:x(base), y1:cy-13, y2:cy+13, stroke:C.ink, 'stroke-width':2, 'stroke-dasharray':'3 2'}, g);
    txt(g, x(Math.max(v, base || 0)) + 10, cy + 4, v.toFixed(2), {fill: C.ink, 'font-size':12, 'font-weight':500});
    if (base != null && !narrow) {
      const d = v - base, sign = d > 0 ? '+' : d < 0 ? '−' : '±';
      txt(g, w - 4, cy + 4, `${sign}${Math.abs(d).toFixed(2)} since Mar`, {'text-anchor':'end', fill: d > 0.05 ? C.red : d < -0.05 ? C.green : C.ink3, 'font-size':11});
    }
  });
  const lg = el('g', {class:'fade', style:'transition-delay:1s'}, svg);
  el('line', {x1:m.l, x2:m.l+14, y1:h-6, y2:h-6, stroke:C.ink, 'stroke-width':2, 'stroke-dasharray':'3 2'}, lg);
  txt(lg, m.l + 20, h - 2, 'March 2026 level', {'font-size':11});
}

/* ---------- Fig 3a: monthly revenue ---------- */
function drawRevenue() {
  const box = $('#rev-chart'); if (!box) return;
  const {svg, w, h} = svgFor(box);
  const v = D.revenue, total = v.reduce((a,b)=>a+b,0);
  const m = {l: 30, r: 6, t: 34, b: 24};
  const iw = w - m.l - m.r, ih = h - m.t - m.b;
  const max = 120;
  const bw = iw / v.length;
  const y = n => m.t + (1 - n / max) * ih;
  const ax = el('g', {class:'ax'}, svg);
  [0,40,80,120].forEach(n => { el('line', {x1:m.l, x2:m.l+iw, y1:y(n), y2:y(n), 'stroke-dasharray': n ? '2 4' : ''}, ax); txt(ax, m.l-6, y(n)+4, n, {'text-anchor':'end'}); });
  v.forEach((n, i) => {
    const nov = i === 10;
    const bx = m.l + i * bw + bw * .18, bwi = bw * .64;
    const r = el('rect', {x:bx, y:y(0), width:bwi, height:0, fill: nov ? C.signal : C.ink, opacity: nov ? 1 : .78}, svg);
    r.dataset.h = y(0) - y(n); r.dataset.y = y(n);
    r.style.transition = `y .9s cubic-bezier(.2,.7,.2,1) ${i*.05}s, height .9s cubic-bezier(.2,.7,.2,1) ${i*.05}s`;
    txt(svg, bx + bwi/2, h - m.b + 16, MONTHS[i][0], {'text-anchor':'middle', fill: nov ? C.signal : C.ink3});
    const hit = el('rect', {x:m.l + i*bw, y:m.t, width:bw, height:ih, fill:'transparent'}, svg);
    hit.addEventListener('mousemove', e => showTip(e.clientX, e.clientY - 6, `${MONTHS[i]} 2025 · <b>₦${n.toFixed(1)}M</b> · ${(n/total*100).toFixed(1)}%`));
    hit.addEventListener('mouseleave', hideTip);
  });
  const g = el('g', {class:'fade'}, svg);
  const nx = m.l + 10 * bw + bw/2;
  txt(g, nx - bw*.6, y(106) - 10, `Nov: ₦106M, a quarter of the year`, {class:'anno', 'text-anchor':'end', fill:C.signal});
}
function growBars(box) {
  box.querySelectorAll('rect[data-h]').forEach(r => { r.setAttribute('y', r.dataset.y); r.setAttribute('height', r.dataset.h); });
}

/* ---------- Fig 3b: waffle ---------- */
function buildWaffle() {
  const box = $('#waffle'); if (!box) return;
  box.innerHTML = '';
  for (let i = 0; i < 100; i++) box.appendChild(document.createElement('i'));
}
function fillWaffle() {
  const cells = [...$('#waffle').children];
  // fill bottom-up, column by column, like a chart filling
  const order = [];
  for (let r = 9; r >= 0; r--) for (let c = 0; c < 10; c++) order.push(r * 10 + c);
  order.slice(0, 41).forEach((k, i) => setTimeout(() => cells[k].classList.add('on'), reduce ? 0 : i * 22));
}

/* ---------- Fig 4: timeline ---------- */
function drawTimeline() {
  const box = $('#timeline'); if (!box) return;
  const {svg, w, h} = svgFor(box);
  const start = 2024 + 6/12, end = 2027;
  const m = {l: 8, r: 8, t: 10, b: 26};
  const iw = w - m.l - m.r;
  const x = t => m.l + (t - start) / (end - start) * iw;
  const T = (y, mo) => y + (mo - 1) / 12;
  const narrow = w < 480;
  const rows = [
    {name:'BSc Computer Science, Covenant University', short:'Covenant University', a:start, b:T(2024,10), fade:true, c:C.teal},
    {name:'IT Intern, PwC Nigeria', short:'PwC Nigeria', a:T(2024,11), b:T(2025,3), c:C.ink2},
    {name:'Data and IT Intern, Surulere LGA', short:'Surulere LGA', a:T(2025,7), b:T(2026,5), c:C.ink2},
    {name:'BI Analyst, CredPal', short:'CredPal', a:T(2026,5), b:T(2026,12.3), now:true, c:C.signal},
  ];
  const ax = el('g', {class:'ax'}, svg);
  [2025, 2026].forEach(yv => { el('line', {x1:x(yv), x2:x(yv), y1:m.t, y2:h-m.b, 'stroke-dasharray':'2 4'}, ax); txt(ax, x(yv)+4, h-m.b+16, yv); });
  const defs = el('defs', {}, svg);
  const grad = el('linearGradient', {id:'fadein'}, defs);
  el('stop', {offset:0, 'stop-color':C.teal, 'stop-opacity':0}, grad); el('stop', {offset:.6, 'stop-color':C.teal, 'stop-opacity':1}, grad);
  const rowH = (h - m.t - m.b) / rows.length;
  rows.forEach((r, i) => {
    const cy = m.t + rowH * i + rowH * .62;
    const g = el('g', {class:'fade', style:`transition-delay:${.2 + i*.22}s`}, svg);
    el('rect', {x:x(r.a), y:cy-6, width:Math.max(4, x(r.b)-x(r.a)), height:12, fill: r.fade ? 'url(#fadein)' : r.c, rx:1}, g);
    if (r.now) {
      el('path', {d:`M${x(r.b)},${cy-9} l9,9 l-9,9 z`, fill:C.signal}, g);
    }
    const label = narrow ? r.short : r.name;
    if (r.now) txt(g, x(r.a) - 8, cy + 4, label, {'text-anchor':'end', fill:C.signal, 'font-size':12, 'font-weight':600});
    else txt(g, Math.max(x(r.a), m.l), cy - 13, label, {'text-anchor':'start', fill:C.ink, 'font-size':12, 'font-weight':500});
  });
  // today
  const g = el('g', {class:'fade', style:'transition-delay:1.2s'}, svg);
  const tx = x(T(2026,12.3));
  el('line', {x1:tx, x2:tx, y1:m.t, y2:h-m.b, stroke:C.signal, 'stroke-width':1}, g);
  txt(g, tx - 4, h - m.b + 16, 'today', {'text-anchor':'end', fill:C.signal});
}

/* ---------- counters + mini bars ---------- */
function countUp(n) {
  const to = parseFloat(n.dataset.to), dec = +(n.dataset.dec || 0), fmt = n.dataset.fmt;
  const show = v => fmt === 'k' ? (v >= 1000 ? Math.round(v/1000) + 'K' : Math.round(v)) : v.toFixed(dec);
  if (reduce) { n.textContent = show(to); return; }
  const t0 = performance.now(), dur = 1400;
  const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); n.textContent = show(to * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function miniBars(b) {
  const [a, z] = [+b.dataset.before, +b.dataset.after], mx = Math.max(a, z);
  const [i1, i2] = b.querySelectorAll('i');
  i1.style.width = (a / mx * 100) + '%'; i2.style.width = (z / mx * 100) + '%';
}

/* ---------- draw all + in-view triggers ---------- */
const drawers = {'stress-chart':drawStress, 'mae-chart':drawMAE, 'contrib-chart':drawContrib, 'rev-chart':drawRevenue, 'timeline':drawTimeline};
function drawAll() { for (const id in drawers) { drawers[id](); const b = document.getElementById(id); if (b && b.classList.contains('in')) { b.querySelectorAll('.draw').forEach(()=>{}); if (id === 'rev-chart') growBars(b); } } }
buildWaffle();
drawAll();

/* ---------- live refresh from the macro tracker repo ---------- */
const MONTHS_LONG = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function setLive() {
  const last = D.stress[D.stress.length - 1];
  const total = D.contrib.reduce((a, c) => a + c[1], 0);
  const fx = (D.contrib.find(c => c[0] === 'Exchange rate') || [0, 0])[1];
  const vals = {month: `${MONTHS_LONG[+last[0].slice(5,7) - 1]} ${last[0].slice(0,4)}`, score: last[1].toFixed(2), fxshare: Math.round(fx / total * 100) + '%'};
  $$('[data-live]').forEach(n => { const v = vals[n.dataset.live]; if (v) n.textContent = v; });
}
setLive();
fetch('https://raw.githubusercontent.com/Elijjjaaaahhhhh/nigeria-macro-tracker/main/data/processed/stress_index.csv', {cache:'no-store'})
  .then(r => r.ok ? r.text() : Promise.reject(r.status))
  .then(csv => {
    const lines = csv.trim().split(/\r?\n/), head = lines[0].split(',');
    const col = k => head.findIndex(h => h.startsWith(k));
    const iD = col('date'), iS = col('stress_score');
    const names = [['Exchange rate','contrib_NGN'],['Inflation','contrib_Inflation'],['Policy rate','contrib_Monetary'],['Oil price','contrib_Brent'],['Reserves','contrib_External'],['Remittances','contrib_Remittance']];
    const rows = lines.slice(1).map(l => l.split(',')).filter(c => c[iS] !== '' && !isNaN(+c[iS]) && c[iD] >= '2016-12');
    if (rows.length < 24) return;
    D.stress = rows.map(c => [c[iD].slice(0,7), +c[iS]]);
    const lastRow = rows[rows.length - 1];
    D.contrib = names.map(([n, k]) => [n, +lastRow[col(k)] || 0]);
    setLive();
    ['stress-chart','contrib-chart'].forEach(id => { drawers[id](); const b = document.getElementById(id); if (b.classList.contains('in')) b.querySelectorAll('.draw').forEach(p => { p.style.transition = 'none'; p.style.strokeDashoffset = 0; }); });
  })
  .catch(() => {});

const io = new IntersectionObserver(entries => entries.forEach(en => {
  if (!en.isIntersecting) return;
  const t = en.target; io.unobserve(t);
  t.classList.add('in');
  if (t.id === 'rev-chart') requestAnimationFrame(() => growBars(t));
  if (t.id === 'waffle') fillWaffle();
  if (t.classList.contains('count')) countUp(t);
  if (t.classList.contains('bars-mini')) miniBars(t);
}), {threshold: .1, rootMargin: '0px 0px -5% 0px'});
$$('.chart, #waffle, .count, .bars-mini, .reveal').forEach(n => io.observe(n));

let rw = window.innerWidth, rt;
addEventListener('resize', () => { if (window.innerWidth === rw) return; rw = window.innerWidth; clearTimeout(rt); rt = setTimeout(() => {
  drawAll();
  $$('.chart.in .draw').forEach(p => { p.style.transition = 'none'; p.style.strokeDashoffset = 0; });
  const rb = $('#rev-chart.in'); if (rb) growBars(rb);
}, 150); });

/* ---------- axis nav + top bar ---------- */
const links = Object.fromEntries($$('[data-nav]').map(a => [a.dataset.nav, a]));
const secIO = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { $$('[data-nav]').forEach(a => a.classList.remove('on')); links[e.target.dataset.section]?.classList.add('on'); }
}), {rootMargin: '-45% 0px -50% 0px'});
$$('[data-section]').forEach(s => secIO.observe(s));
const bar = $('.topbar');
addEventListener('scroll', () => bar.classList.toggle('scrolled', scrollY > 10), {passive:true});

/* ---------- lightbox ---------- */
const lb = $('#lightbox');
$$('.shot').forEach(b => b.addEventListener('click', () => { $('#lb-img').src = b.dataset.full; $('#lb-img').alt = b.dataset.cap; $('#lb-cap').textContent = b.dataset.cap; lb.showModal(); }));
$('.lb-close').addEventListener('click', () => lb.close());
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });

/* ---------- copy email ---------- */
$('#copy-email').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('elichidera@gmail.com'); b.textContent = 'Copied'; }
  catch { b.textContent = 'Select the address to copy'; }
  setTimeout(() => b.textContent = 'Copy', 2200);
});
})();
