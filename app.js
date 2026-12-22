{
const C = Calc, LC = LightweightCharts, $ = s => document.querySelector(s), root = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- Zahlen
const nf = (d, o) => new Intl.NumberFormat('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d, signDisplay: 'negative', ...o }), N = [0, 1, 2, 3].map(d => nf(d)), P = [0, 1, 2].map(d => nf(d, { style: 'percent' })), PS = nf(1, { style: 'percent', signDisplay: 'exceptZero' }), PS2 = nf(2, { style: 'percent', signDisplay: 'exceptZero' });
const ok = C.num, no = '–';
const n1 = v => ok(v) ? N[1].format(v) : no, n2 = v => ok(v) ? N[2].format(v) : no, p1 = v => ok(v) ? P[1].format(v) : no, ps = v => ok(v) ? PS.format(v) : no;
const money = (v, cur) => !ok(v) ? no : (Math.abs(v) >= 1e12 ? N[2].format(v / 1e12) + ' Bio.' : Math.abs(v) >= 1e9 ? N[1].format(v / 1e9) + ' Mrd.' : N[0].format(v / 1e6) + ' Mio.') + (cur ? ' ' + cur : '');
const px = (v, cur) => ok(v) ? n2(v) + (cur ? ' ' + esc(cur) : '') : no;
const col = v => !ok(v) || Math.abs(v) < 5e-5 ? '' : v > 0 ? 'up' : 'down', chg = (v, f = ps) => `<span class="${col(v)}">${f(v)}</span>`;
const day = t => t.slice(0, 10).split('-').reverse().join('.');

// ---------- Kennzahlen: Name, Format, besser = 1 hoch / -1 niedrig
const K = {
  pe: ['KGV', n1, -1, 'Marktwert geteilt durch den Gewinn der letzten 12 Monate'], evx: ['EV/EBITDA', n1, -1, 'Unternehmenswert inklusive Schulden zu operativem Ergebnis vor Abschreibungen'], fy: ['Free-Cashflow-Rendite', p1, 1, 'Freier Mittelzufluss geteilt durch Marktwert'], pb: ['KBV', n1, -1, 'Marktwert zu Buchwert'], ps: ['KUV', n1, -1, 'Marktwert zu Umsatz'],
  roe: ['Eigenkapitalrendite', p1, 1, 'Gewinn zu Eigenkapital'], om: ['Operative Marge', p1, 1, 'Operatives Ergebnis zu Umsatz'], fm: ['Free-Cashflow-Marge', p1, 1, 'Freier Mittelzufluss zu Umsatz'], nm: ['Nettomarge', p1, 1, 'Gewinn zu Umsatz'],
  gr: ['Umsatzwachstum pro Jahr', ps, 1, 'Durchschnitt über bis zu 3 Geschäftsjahre'], gn: ['Gewinnwachstum pro Jahr', ps, 1, 'Durchschnitt über bis zu 3 Geschäftsjahre, nur wenn Anfang und Ende positiv sind'],
  lev: ['Nettoschulden/EBITDA', n1, -1, 'Jahre operatives Ergebnis, um die Nettoschulden zu tilgen; negativ bedeutet Nettoguthaben'], eqr: ['Eigenkapitalquote', p1, 1, 'Eigenkapital zu Bilanzsumme'], cr: ['Liquidität 3. Grades', n2, 1, 'Kurzfristiges Vermögen zu kurzfristigen Schulden'], vol: ['Volatilität 1 Jahr', p1, -1, 'Schwankung der Tagesrenditen, aufs Jahr gerechnet'],
  r200: ['Abstand zur 200-Tage-Linie', ps, 1, 'Kurs relativ zum Durchschnitt der letzten 200 Handelstage'], y1: ['Kurs 1 Jahr', ps, 1, 'Kursveränderung ohne Dividende'], m6: ['Kurs 6 Monate', ps, 1, 'Kursveränderung ohne Dividende'], dy: ['Dividendenrendite', p1, 1, 'Ausschüttungen der letzten 12 Monate zu Kurs']
};

// ---------- Zustand: sofort im Browser, dazu privat im Konto des Betrachters
const START = { sym: 'SAP.DE', watch: ['SAP.DE', 'SIE.DE', 'ALV.DE', 'RHM.DE', 'AAPL', 'MSFT', 'NVDA', 'ASML.AS'], cmp: ['SAP.DE', 'MSFT', 'ORCL'], cr: '1J', cd: true, w: {}, type: 'candle', tf: 'D', range: '1J', log: false, ind: { sma50: 1, sma200: 1, vol: 1 }, draw: {}, val: {}, note: {}, f: { q: '', land: '', sec: '', min: 0, pe: '' }, sort: ['score', -1] };
const KEY = 'aktien-app', store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
let S = { ...structuredClone(START), ...(store.get(KEY) || {}) }, ref = null, timer = 0, busy = Promise.resolve();
const LOCALONLY = ['sym', 'range', 'tf', 'cr', 'f', 'sort'];
function save(cloud = true) {
  S.at = cloud ? Date.now() : S.at; store.set(KEY, S); if (!cloud || !ref) return;
  clearTimeout(timer); timer = setTimeout(() => { const d = JSON.parse(JSON.stringify(S)); LOCALONLY.forEach(k => delete d[k]); busy = busy.then(() => ref.set(d)).catch(() => {}); }, 900);
}
async function cloud() {
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
    const r = db.doc('data/users/' + id + '/state'), s = await r.get(); if (s.metadata?.fromCache) return; ref = r;
    if (s.exists && (s.data().at || 0) > (S.at || 0)) { S = { ...S, ...JSON.parse(JSON.stringify(s.data())) }; clean(); store.set(KEY, S); draw(); } else if (S.at) save();
  } catch { /* ohne Konto bleibt es beim Browser-Speicher */ }
}

// ---------- Daten
let ALL = [], BY = new Map(), MED = {}; const PR = new Map();
const own = store.get(KEY + '-csv') || {};
function addOwn(s, o) { const rows = o.rows.map(([t, op, h, l, c, a, v]) => ({ t, o: op, h, l, c, a, v })); PR.set(s, Promise.resolve(rows)); const st = { s, n: o.n, cur: o.cur || '', sec: 'Eigene Daten', land: '', own: 1, p: C.summary(rows) }; ALL = ALL.filter(x => x.s !== s).concat(st); BY.set(s, st); }
function rows(s) {
  if (!PR.has(s)) PR.set(s, Daten.text('data/p/' + encodeURIComponent(s.replace('^', '')) + '.csv').then(C.readPrices).catch(e => { PR.delete(s); throw e; }));
  return PR.get(s);
}
const sc = s => { const x = BY.get(s); return x.sc ??= C.score(x, S.w); };
function rescore() { ALL.forEach(x => { x.sc = C.score(x, S.w); }); for (const k in K) MED[k] = C.median(ALL.filter(x => !x.idx && !x.own).map(x => x.sc.m[k])); }
function clean() { S.watch = S.watch.filter(s => BY.has(s)); S.cmp = S.cmp.filter(s => BY.has(s)).slice(0, 6); if (!BY.has(S.sym)) S.sym = ALL[0].s; rescore(); }

// ---------- Farben für die Zeichenfläche
const probe = document.body.appendChild(document.createElement('i')); probe.hidden = true;
const css = v => { probe.style.color = `var(--${v})`; return getComputedStyle(probe).color; };
const fade = (c, a) => c.replace(/^rgb\(([^)]+)\)$/, (_, x) => `rgba(${x}, ${a})`);
const SER = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
const base = () => ({ autoSize: true, layout: { background: { color: css('bg') }, textColor: css('mute'), fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, attributionLogo: true, panes: { separatorColor: css('line') } }, grid: { vertLines: { visible: false }, horzLines: { color: css('line') } }, rightPriceScale: { borderColor: css('line') }, timeScale: { borderColor: css('line'), rightOffset: 4, minBarSpacing: .2 }, crosshair: { mode: 0 }, localization: { priceFormatter: n2, locale: 'de-DE', dateFormat: 'dd.MM.yyyy' } });

// ---------- Kopf und Watchlist
function head() {
  const st = BY.get(S.sym), p = st.p, d = ok(p.prev) ? p.last / p.prev - 1 : null, on = S.watch.includes(st.s), inc = S.cmp.includes(st.s), show = ['chart', 'bewertung'].includes(view);
  $('#head').hidden = !show; if (!show) return;
  $('#head').innerHTML = `<div><h2>${esc(st.n)}</h2><span class="sym">${esc([st.s, st.sec, st.land].filter(Boolean).join(' · '))}</span></div>
  <div><div class="px">${px(p.last, st.cur)}</div>${chg(d, v => ok(v) ? PS2.format(v) : no)} <span class="sym">Schluss ${day(p.date)}</span></div>
  <div class="act"><button id="bw" aria-pressed="${on}">${on ? '★ Beobachtet' : '☆ Beobachten'}</button>${`<button id="bc" aria-pressed="${inc}">${inc ? 'Im Vergleich' : 'Vergleichen'}</button>`}</div>`;
  $('#bw').onclick = () => { S.watch = on ? S.watch.filter(x => x !== st.s) : [...S.watch, st.s]; save(); head(); watch(); };
  $('#bc').onclick = () => { if (!inc && S.cmp.length > 5) S.cmp.pop(); S.cmp = inc ? S.cmp.filter(x => x !== st.s) : [...S.cmp, st.s]; save(); head(); };
}
function spark(a) { const lo = Math.min(...a), hi = Math.max(...a), k = hi - lo || 1; return `<svg viewBox="0 0 56 26" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="1.5" points="${a.map((v, i) => (i / (a.length - 1) * 54 + 1).toFixed(1) + ',' + (24 - (v - lo) / k * 22).toFixed(1)).join(' ')}"/></svg>`; }
function watch() {
  $('#watch').innerHTML = S.watch.map(s => { const x = BY.get(s), d = ok(x.p.prev) ? x.p.last / x.p.prev - 1 : null; return `<div class="w${s === S.sym ? ' cur' : ''}"><button data-s="${esc(s)}"><b>${esc(x.n)}</b><span class="sym">${esc(s)}</span></button><span class="${col(x.p.y1)}">${spark(x.p.spark)}</span><span class="r">${n2(x.p.last)}<br>${chg(d, v => ok(v) ? PS2.format(v) : no)}</span><button class="x" data-x="${esc(s)}" aria-label="${esc(x.n)} entfernen">×</button></div>`; }).join('') || '<p class="note">Noch leer. Suche eine Aktie und klicke auf „Beobachten“.</p>';
}
$('#watch').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { S.watch = S.watch.filter(s => s !== b.dataset.x); save(); watch(); head(); } else open(b.dataset.s); };
function open(s, v) { S.sym = s; save(false); pick = null; const t = v || (['chart', 'bewertung'].includes(view) ? view : 'chart'); if (t !== view) location.hash = t; else draw(); }

// ---------- Suche
const find = q => { q = q.trim().toLowerCase(); const a = ALL.filter(x => (x.n + ' ' + x.s + ' ' + x.sec).toLowerCase().includes(q)); return a.sort((x, y) => (y.n.toLowerCase().startsWith(q) || y.s.toLowerCase().startsWith(q)) - (x.n.toLowerCase().startsWith(q) || x.s.toLowerCase().startsWith(q))).slice(0, 30); };
let hi = 0;
function hits() { const q = $('#q'), a = find(q.value), h = $('#hits'); hi = Math.min(hi, Math.max(0, a.length - 1)); h.hidden = false; q.setAttribute('aria-expanded', 'true'); h.innerHTML = a.map((x, i) => `<div role="option" id="hit${i}" aria-selected="${i === hi}" data-s="${esc(x.s)}">${esc(x.n)}<span>${esc(x.s)}</span></div>`).join('') || '<div>Nicht im Datenbestand. Kurse kannst du per CSV importieren.</div>'; q.setAttribute('aria-activedescendant', 'hit' + hi); h.children[hi]?.scrollIntoView({ block: 'nearest' }); return a; }
const shut = () => { $('#hits').hidden = true; $('#q').setAttribute('aria-expanded', 'false'); };
$('#q').oninput = () => { hi = 0; hits(); }; $('#q').onfocus = hits; $('#q').onblur = () => setTimeout(shut, 150);
$('#q').onkeydown = e => { if (e.key === 'ArrowDown') { hi++; hits(); e.preventDefault(); } else if (e.key === 'ArrowUp') { hi = Math.max(0, hi - 1); hits(); e.preventDefault(); } else if (e.key === 'Escape') shut(); else if (e.key === 'Enter') { const x = hits()[hi]; if (x) { $('#q').value = ''; $('#q').blur(); shut(); open(x.s); } } };
$('#hits').onmousedown = e => { const d = e.target.closest('[data-s]'); if (d) { e.preventDefault(); $('#q').value = ''; $('#q').blur(); shut(); open(d.dataset.s); } };

// ---------- Chart
let ch = null, pick = null, run = 0;
const IND = { sma20: ['SMA 20', 'c4'], sma50: ['SMA 50', 'c1'], sma200: ['SMA 200', 'c2'], ema20: ['EMA 20', 'c5'], boll: ['Bollinger', 'mute'], vol: ['Volumen'], rsi: ['RSI', 'c1'], macd: ['MACD', 'c1'] };
const seg = (id, items, cur) => `<div class="g" id="${id}">${items.map(([v, n]) => `<button data-v="${v}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div>`;
function tools() {
  $('#tools').innerHTML = seg('t-range', ['1M', '3M', '6M', 'YTD', '1J', '3J', '5J'].map(x => [x, x]), S.range) + seg('t-tf', [['D', 'Tag'], ['W', 'Woche'], ['M', 'Monat']], S.tf) + seg('t-type', [['candle', 'Kerzen'], ['line', 'Linie'], ['area', 'Fläche']], S.type)
    + `<div class="g" id="t-ind">${Object.entries(IND).map(([k, v]) => `<button data-v="${k}" aria-pressed="${!!S.ind[k]}">${v[0]}</button>`).join('')}<button data-v="log" aria-pressed="${S.log}">Log</button></div>`
    + `<div class="g" id="t-draw"><button data-v="trend" aria-pressed="${pick?.k === 'trend'}">Trendlinie</button><button data-v="level" aria-pressed="${pick?.k === 'level'}">Kursmarke</button>${(S.draw[S.sym] || []).length ? '<button data-v="undo">Letzte löschen</button><button data-v="clear">Alle löschen</button>' : ''}</div>`;
}
$('#tools').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const g = b.parentElement.id, v = b.dataset.v;
  if (g === 't-range') { S.range = v; save(false); tools(); zoom(); return; }
  if (g === 't-tf') S.tf = v; if (g === 't-type') S.type = v; if (g === 't-ind') v === 'log' ? S.log = !S.log : S.ind[v] = S.ind[v] ? 0 : 1;
  if (g === 't-draw') {
    if (v === 'undo') S.draw[S.sym].pop(); else if (v === 'clear') S.draw[S.sym] = [];
    else { pick = pick?.k === v ? null : { k: v }; tools(); hint(); return; }
  }
  save(); chart(true);
};
const hint = () => { $('#drawhint').textContent = !pick ? '' : pick.k === 'level' ? 'Klicke im Chart auf den Kurs, den du markieren willst.' : pick.a ? 'Klicke auf den Endpunkt der Trendlinie.' : 'Klicke auf den Startpunkt der Trendlinie.'; };
function zoom() { if (!ch) return; const r = ch.rows, i = C.atOrBefore(r, C.startOf(r[r.length - 1].t, S.range)); ch.api.timeScale().setVisibleLogicalRange({ from: Math.max(0, i) - .5, to: r.length + 2 }); }
async function chart(keep) {
  const id = ++run, st = BY.get(S.sym); tools(); hint(); facts(st);
  let raw; try { raw = await rows(st.s); } catch { if (id === run) { ch?.api.remove(); ch = null; $('#legend').textContent = 'Die Kurse konnten nicht geladen werden. Lade die Seite neu.'; } return; }
  if (id !== run || view !== 'chart') return;
  const old = keep && ch && ch.tf === S.tf ? ch.api.timeScale().getVisibleLogicalRange() : null; ch?.api.remove();
  const r = C.resample(raw, S.tf), c = r.map(x => x.c), up = css('up'), dn = css('down'), api = LC.createChart($('#chart'), base()), L = [];
  const ln = (d, color, pane = 0, o = {}) => { const s = api.addSeries(LC.LineSeries, { color, lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, ...o }, pane); s.setData(r.map((x, i) => d[i] === null ? { time: x.t } : { time: x.t, value: d[i] })); return s; };
  const main = S.type === 'candle' ? api.addSeries(LC.CandlestickSeries, { upColor: up, downColor: dn, wickUpColor: up, wickDownColor: dn, borderVisible: false }) : S.type === 'line' ? api.addSeries(LC.LineSeries, { color: css('ink'), lineWidth: 2 }) : api.addSeries(LC.AreaSeries, { lineColor: css('c1'), lineWidth: 2, topColor: fade(css('c1'), .2), bottomColor: fade(css('c1'), .02) });
  main.setData(r.map(x => S.type === 'candle' ? { time: x.t, open: x.o, high: x.h, low: x.l, close: x.c } : { time: x.t, value: x.c }));
  main.priceScale().applyOptions({ mode: S.log ? 1 : 0, scaleMargins: { top: .12, bottom: S.ind.vol ? .2 : .06 } });
  for (const [k, n] of [['sma20', 20], ['sma50', 50], ['sma200', 200]]) if (S.ind[k]) { const d = C.sma(c, n); ln(d, css(IND[k][1])); L.push([IND[k][0], IND[k][1], d]); }
  if (S.ind.ema20) { const d = C.ema(c, 20); ln(d, css('c5')); L.push(['EMA 20', 'c5', d]); }
  if (S.ind.boll) { const b = C.boll(c); ln(b.up, css('mute'), 0, { lineWidth: 1 }); ln(b.lo, css('mute'), 0, { lineWidth: 1 }); L.push(['Bollinger oben', 'mute', b.up], ['unten', 'mute', b.lo]); }
  if (S.ind.vol) { const v = api.addSeries(LC.HistogramSeries, { priceScaleId: 'vol', priceFormat: { type: 'volume' }, priceLineVisible: false, lastValueVisible: false }); v.setData(r.map(x => ({ time: x.t, value: x.v, color: fade(x.c >= x.o ? up : dn, .4) }))); v.priceScale().applyOptions({ scaleMargins: { top: .84, bottom: 0 } }); }
  let pane = 1;
  if (S.ind.rsi) { const d = C.rsi(c), s = ln(d, css('c1'), pane++, { lastValueVisible: true, autoscaleInfoProvider: () => ({ priceRange: { minValue: 10, maxValue: 90 } }) }); for (const p of [70, 30]) s.createPriceLine({ price: p, color: css('mute'), lineWidth: 1, lineStyle: 2, axisLabelVisible: false, title: '' + p }); L.push(['RSI 14', 'c1', d]); }
  if (S.ind.macd) { const m = C.macd(c), h = api.addSeries(LC.HistogramSeries, { priceLineVisible: false, lastValueVisible: false }, pane); h.setData(r.map((x, i) => m.hist[i] === null ? { time: x.t } : { time: x.t, value: m.hist[i], color: fade(m.hist[i] >= 0 ? up : dn, .5) })); ln(m.macd, css('c1'), pane); ln(m.signal, css('c2'), pane); L.push(['MACD', 'c1', m.macd], ['Signal', 'c2', m.signal]); }
  api.panes().forEach((p, i) => p.setStretchFactor(i ? 1 : 3.4));
  const snap = t => r[Math.max(0, C.atOrBefore(r, t))].t;
  for (const d of S.draw[st.s] || []) {
    if (d.k === 'level') main.createPriceLine({ price: d.p, color: css('act'), lineWidth: 2, lineStyle: 0, axisLabelVisible: true, title: '' });
    else { const a = snap(d.a[0]), b = snap(d.b[0]); if (a !== b) api.addSeries(LC.LineSeries, { color: css('act'), lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, autoscaleInfoProvider: () => null }).setData([{ time: a, value: d.a[1] }, { time: b, value: d.b[1] }]); }
  }
  const leg = i => { const x = r[i], q = i ? x.c / r[i - 1].c - 1 : null; $('#legend').innerHTML = `<div><span><b>${day(x.t)}</b></span><span>E ${n2(x.o)}</span><span>H ${n2(x.h)}</span><span>T ${n2(x.l)}</span><span>S ${n2(x.c)}</span><span>${chg(q, v => ok(v) ? PS2.format(v) : no)}</span></div><div>${L.map(([n, k, d]) => `<span><i style="background:var(--${k})"></i>${n} ${n2(d[i])}</span>`).join('')}</div>`; };
  leg(r.length - 1); api.subscribeCrosshairMove(e => { const i = e.time ? C.atOrBefore(r, e.time) : -1; leg(i < 0 ? r.length - 1 : i); });
  api.subscribeClick(e => {
    if (!pick || !e.point || e.paneIndex) return; const p = main.coordinateToPrice(e.point.y), t = e.time || r[r.length - 1].t; if (!(p > 0)) return; const D = S.draw[st.s] ??= [];
    if (pick.k === 'level') D.push({ k: 'level', p: +p.toFixed(2) }); else if (!pick.a) { pick.a = [t, p]; hint(); return; } else { if (pick.a[0] === t) return; D.push({ k: 'trend', ...(pick.a[0] < t ? { a: pick.a, b: [t, p] } : { a: [t, p], b: pick.a }) }); }
    pick = null; save(); chart(true);
  });
  ch = { api, rows: r, tf: S.tf, main }; old ? api.timeScale().setVisibleLogicalRange(old) : zoom();
}
function facts(st) {
  const p = st.p, m = sc(st.s).m, a = [['Spanne 52 Wochen', `${n2(p.lo)} bis ${n2(p.hi)}`], ['1 Monat', chg(p.m1)], ['Seit Jahresanfang', chg(p.ytd)], ['1 Jahr', chg(p.y1)], ['5 Jahre', chg(p.y5)], ['Volatilität 1 Jahr', p1(p.vol)]];
  if (st.f) a.unshift(['Gesamtnote', ok(sc(st.s).total) ? `${N[0].format(sc(st.s).total)} von 100` : no], ['Marktwert', money(m.cap, st.cur)], ['KGV', m.loss ? 'Verlust' : n1(m.pe)], ['Dividendenrendite', p1(m.dy)]);
  $('#facts').innerHTML = `<div class="kv">${a.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
}

// ---------- Bewertung
let openCat = new Set(['wert']);
function rating() {
  const st = BY.get(S.sym), nofund = !st.f;
  ['#fair', '#hist'].forEach(s => $(s).hidden = nofund);
  if (nofund) $('#score').innerHTML = `<p>Für ${esc(st.n)} liegen keine Abschlussdaten vor. ${st.idx ? 'Ein Index hat keine Bilanz.' : 'Importierte Kurse enthalten keine Bilanz.'} Chart und Vergleich funktionieren trotzdem.</p>`;
  else { scoreView(st); fair(st); hist(st); }
  note(st);
}
function scoreView(st) {
  const r = sc(st.s), rank = ALL.filter(x => ok(x.sc.total)).sort((a, b) => b.sc.total - a.sc.total), pos = rank.indexOf(st) + 1;
  $('#score').innerHTML = `<div class="sc"><div><div class="big">${ok(r.total) ? N[0].format(r.total) : no} <small>von 100</small></div><h3>${C.verdict(r.total)}</h3><p class="note">Platz ${pos} von ${rank.length} Aktien im Datenbestand. Die Note rechnet nur mit den Kennzahlen, die du in den fünf Kategorien aufklappen kannst. Abschlussdaten bis ${day(st.f.asof)}.${st.cap ? ' Der Konzern hat eine eigene Finanzierungsbank, deshalb fehlen Schulden- und Cashflow-Kennzahlen.' : st.nodebt ? ' Die Schulden laufen über die Konzernmutter und fehlen in der Quelle, deshalb gibt es keine Schuldenkennzahlen.' : st.fin ? ' Bei Finanzwerten fehlen Umsatz-, Schulden- und Cashflow-Kennzahlen, weil sie dort nicht vergleichbar sind.' : ''}</p></div>
  <div>${r.cats.map(c => `<details data-k="${c.k}"${openCat.has(c.k) ? ' open' : ''}><summary><b>${c.n}<span>${c.q}</span></b><div class="m"><i style="width:${c.p ?? 0}%"></i></div><em>${ok(c.p) ? N[0].format(c.p) : no}</em></summary><div class="scroll"><table><tr><th>Kennzahl</th><th>Wert</th><th>Median</th><th>0 bis 100 Punkte</th><th>Punkte</th></tr>${c.items.map(i => { const k = K[i.k]; return `<tr><td title="${k[3]}">${k[0]}</td><td>${i.k === 'pe' && r.m.loss ? 'Verlust' : k[1](i.v)}</td><td>${k[1](MED[i.k])}</td><td>${k[1](i.a)} bis ${k[1](i.b)}</td><td>${ok(i.p) ? N[0].format(i.p) : no}</td></tr>`; }).join('')}</table></div></details>`).join('')}
  <h3 style="margin-top:18px">Was dir wichtig ist</h3><div class="wg">${C.CATS.map(c => `<label for="w-${c.k}">${c.n} <output>${S.w[c.k] ?? 20}</output><input id="w-${c.k}" type="range" min="0" max="50" step="5" value="${S.w[c.k] ?? 20}"></label>`).join('')}</div></div></div>`;
  $('#score').querySelectorAll('details').forEach(d => d.ontoggle = () => d.open ? openCat.add(d.dataset.k) : openCat.delete(d.dataset.k));
  $('#score').querySelectorAll('input').forEach(i => { i.oninput = () => { i.previousElementSibling.textContent = i.value; }; i.onchange = () => { S.w[i.id.slice(2)] = +i.value; save(); rescore(); scoreView(st); $('#' + i.id).focus(); }; });
}
const round = (v, s) => Math.round(v / s) * s, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dcfOk = st => !st.fin && !st.cap && !st.nodebt;
function defaults(st) {
  const m = sc(st.s).m, f = st.f, a = [...(f.y || []).slice(-3).map(y => y.fcf), f.t.fcf].filter(ok), avg = a.length ? C.mean(a) : 0, canF = dcfOk(st) && avg > 0;
  return { base: canF ? 'fcf' : 'eps', fcf: canF ? +(avg / 1e9).toPrecision(4) : 0, eps: ok(m.eps) ? +m.eps.toFixed(2) : 0, g: +clamp(round((m.gr ?? .04) * 100, .5), 0, 15).toFixed(1), r: 9, tg: 2, pe: clamp(Math.round(MED.pe || 18), 10, 25) };
}
function fair(st) {
  const f = st.f, df = defaults(st), v = { ...df, ...(S.val[st.s] || {}) }, isF = v.base === 'fcf' && dcfOk(st), nd = sc(st.s).m.nd || 0;
  const calc = (g, r) => isF ? C.dcf({ fcf: v.fcf * 1e9, nd, sh: f.sh, g, r, tg: v.tg / 100 }) : C.epsValue({ eps: v.eps, g, r, pe: v.pe });
  const FL = isF ? [['fcf', `Free Cashflow (Mrd. ${st.cur})`, .1], ['g', 'Wachstum Jahr 1 bis 5 (%)', .5], ['r', 'Geforderte Rendite (%)', .5], ['tg', 'Wachstum danach ewig (%)', .5]] : [['eps', `Gewinn je Aktie (${st.cur})`, .1], ['g', 'Gewinnwachstum pro Jahr (%)', .5], ['pe', 'KGV in 5 Jahren', 1], ['r', 'Geforderte Rendite (%)', .5]];
  $('#fair').innerHTML = `<h2>Fairer Wert mit deinen Annahmen</h2><div class="bar">${seg('f-base', !dcfOk(st) ? [['eps', 'Gewinn je Aktie']] : [['fcf', 'Free Cashflow (DCF)'], ['eps', 'Gewinn je Aktie']], v.base)}<button id="f-reset">Annahmen zurücksetzen</button></div>
  <div class="fields">${FL.map(([k, n, s]) => `<label for="f-${k}">${n}<input id="f-${k}" type="number" step="${s}" value="${v[k]}" inputmode="decimal"></label>`).join('')}</div><div id="f-out"></div>`;
  const out = () => {
    const val = calc(v.g / 100, v.r / 100), up = ok(val) ? val / st.p.last - 1 : null, im = C.implied(g => calc(g, v.r / 100), st.p.last), G = [-4, -2, 0, 2, 4].map(d => v.g + d), R = [-1, 0, 1].map(d => v.r + d);
    $('#f-out').innerHTML = !ok(val) ? `<p>${isF && v.tg >= v.r ? 'Die geforderte Rendite muss über dem ewigen Wachstum liegen.' : 'Mit einem negativen oder fehlenden Ausgangswert lässt sich kein fairer Wert rechnen. Trage einen normalisierten Wert ein.'}</p>` : `<div class="res"><div><span>Fairer Wert je Aktie</span><b>${px(val, st.cur)}</b></div><div><span>${up >= 0 ? 'Über' : 'Unter'} dem Kurs von ${px(st.p.last)}</span><b>${chg(up)}</b></div><div><span>Im Kurs steckt ein Wachstum von</span><b>${ok(im) ? p1(im) + ' pro Jahr' : no}</b></div></div>
    <div class="scroll"><table><tr><th>Geforderte Rendite</th>${G.map(g => `<th>${n1(g)} % Wachstum</th>`).join('')}</tr>${R.map(r => `<tr><td>${n1(r)} %</td>${G.map(g => { const x = calc(g / 100, r / 100); return `<td class="${g === v.g && r === v.r ? 'best' : ''}">${ok(x) ? n2(x) + ' ' + chg(x / st.p.last - 1, q => `(${PS.format(q)})`) : no}</td>`; }).join('')}</tr>`).join('')}</table></div>
    <p class="note">${isF ? `Zehn Jahre Free Cashflow plus Restwert, ${nd < 0 ? `zuzüglich ${money(-nd, st.cur)} Nettoguthaben` : `abzüglich ${money(nd, st.cur)} Nettoschulden`}. Startwert ist der Durchschnitt der letzten drei Geschäftsjahre und der letzten 12 Monate.` : 'Gewinn je Aktie in fünf Jahren mal KGV, abgezinst auf heute, ohne Dividenden.'} Kleine Änderungen der Annahmen verschieben das Ergebnis stark.</p>`;
  };
  out();
  FL.forEach(([k]) => { $('#f-' + k).oninput = e => { const x = parseFloat(e.target.value); if (!ok(x)) return; v[k] = x; S.val[st.s] = v; save(); out(); }; });
  $('#f-base').onclick = e => { const b = e.target.closest('button'); if (b) { v.base = b.dataset.v; S.val[st.s] = v; save(); fair(st); } };
  $('#f-reset').onclick = () => { delete S.val[st.s]; save(); fair(st); };
}
function hist(st) {
  const Y = st.f.y.slice(-4), one = (k, n) => {
    const a = Y.filter(y => ok(y[k])); if (!a.length) return ''; const hi = Math.max(0, ...a.map(y => y[k])), lo = Math.min(0, ...a.map(y => y[k])), R = hi - lo || 1;
    return `<div><h3>${n}</h3><div class="cols">${a.map(y => { const v = y[k], h = Math.abs(v) / R * 100, z = -lo / R * 100; return `<div title="${n} ${y.d.slice(0, 4)}: ${money(v, st.cur)}"><b>${money(v).replace(/ (Mrd|Mio|Bio)\./, '')}</b><div class="z"><i class="${v < 0 ? 'n' : ''}" style="height:${h}%;${v < 0 ? `top:${100 - z}%` : `bottom:${z}%`}"></i></div><span>${y.d.slice(0, 4)}</span></div>`; }).join('')}</div><p class="note">${unit(a.map(y => y[k]))} ${esc(st.cur)}</p></div>`;
  };
  const unit = a => { const m = Math.max(...a.map(Math.abs)); return m >= 1e12 ? 'in Bio., kleinere Werte in Mrd.' : m >= 1e9 ? 'in Mrd.' : 'in Mio.'; };
  $('#hist').innerHTML = `<h2>Geschäftsjahre</h2><div class="hs">${one('rev', 'Umsatz')}${one('ni', 'Gewinn')}${st.fin ? '' : one('fcf', 'Free Cashflow')}</div>${st.f.conv ? `<p class="note">Das Unternehmen bilanziert in ${esc(st.f.conv)}. Alle Werte sind zum aktuellen Wechselkurs in ${esc(st.cur)} umgerechnet.</p>` : ''}`;
}
function note(st) {
  const o = S.note[st.s] || { r: 0, t: '' };
  $('#own').innerHTML = `<h2>Dein Urteil</h2><div class="stars" role="group" aria-label="Eigene Sterne">${[1, 2, 3, 4, 5].map(i => `<button data-r="${i}" class="${i <= o.r ? 'on' : ''}" aria-label="${i} Sterne" aria-pressed="${i === o.r}">${i <= o.r ? '★' : '☆'}</button>`).join('')}</div><label for="n-t" class="sym">Notiz zu ${esc(st.n)}</label><textarea id="n-t" placeholder="Warum kaufen, warten oder verkaufen?"></textarea>`;
  $('#n-t').value = o.t; $('#n-t').oninput = e => { S.note[st.s] = { ...(S.note[st.s] || { r: 0 }), t: e.target.value }; save(); };
  $('#own .stars').onclick = e => { const b = e.target.closest('button'); if (!b) return; const r = +b.dataset.r, c = S.note[st.s] || { t: '' }; S.note[st.s] = { ...c, r: c.r === r ? 0 : r }; save(); note(st); };
}

// ---------- Vergleich
let cc = null, crun = 0;
async function compare() {
  const id = ++crun, f = S.cd ? 'a' : 'c';
  $('#cmpbar').innerHTML = S.cmp.map((s, i) => `<span class="chip"><i style="background:var(--${SER[i]})"></i>${esc(BY.get(s).n)}<button data-x="${esc(s)}" aria-label="${esc(BY.get(s).n)} aus dem Vergleich nehmen">×</button></span>`).join('') + (S.cmp.length < 6 ? `<select id="c-add" aria-label="Aktie hinzufügen"><option value="">Aktie hinzufügen</option>${ALL.filter(x => !S.cmp.includes(x.s)).sort((a, b) => a.n.localeCompare(b.n, 'de')).map(x => `<option value="${esc(x.s)}">${esc(x.n)}</option>`).join('')}</select>` : '') + seg('c-range', ['3M', '6M', 'YTD', '1J', '3J', '5J'].map(x => [x, x]), S.cr) + `<label for="c-div"><input id="c-div" type="checkbox" ${S.cd ? 'checked' : ''}>mit Dividenden</label>`;
  if ($('#c-add')) $('#c-add').onchange = e => { S.cmp.push(e.target.value); save(); compare(); };
  $('#cmpbar').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { S.cmp = S.cmp.filter(s => s !== b.dataset.x); save(); } else { S.cr = b.dataset.v; save(false); } compare(); };
  $('#c-div').onchange = e => { S.cd = e.target.checked; save(); compare(); };
  const syms = [...S.cmp]; if (!syms.length) { cc?.remove(); cc = null; $('#cmptab').innerHTML = '<p>Füge oben mindestens eine Aktie hinzu.</p>'; $('#cmpcorr').innerHTML = ''; return; }
  let R; try { R = await Promise.all(syms.map(rows)); } catch { if (id === crun) $('#cmptab').innerHTML = '<p>Die Kurse konnten nicht geladen werden. Lade die Seite neu.</p>'; return; }
  if (id !== crun || view !== 'vergleich') return;
  // Gemeinsamer Start: spätestens dort, wo alle Werte Kurse haben. Gemeinsames Ende ebenso.
  const end = R.map(r => r[r.length - 1].t).sort()[0], from = [C.startOf(end, S.cr), ...R.map(r => r[0].t)].sort().pop(), W = R.map(r => r.slice(Math.max(0, C.atOrBefore(r, from)), C.atOrBefore(r, end) + 1));
  cc?.remove(); cc = LC.createChart($('#cmpchart'), { ...base(), localization: { ...base().localization, priceFormatter: v => PS.format(v / 100) } });
  if (W.some(w => w.length < 2)) { $('#cmptab').innerHTML = '<p>Für diese Auswahl gibt es keinen gemeinsamen Zeitraum.</p>'; $('#cmpcorr').innerHTML = ''; return; }
  W.forEach((w, i) => { const s = cc.addSeries(LC.LineSeries, { color: css(SER[i]), lineWidth: 2, priceLineVisible: false, title: syms[i] }); s.setData(w.map(x => ({ time: x.t, value: (x[f] / w[0][f] - 1) * 100 }))); if (!i) s.createPriceLine({ price: 0, color: css('mute'), lineWidth: 1, lineStyle: 0, axisLabelVisible: false }); });
  cc.timeScale().fitContent();
  const X = syms.map((s, i) => { const st = BY.get(s), k = C.risk(W[i], f); return { st, m: { ...sc(s).m, ...Object.fromEntries(C.CATS.map((c, j) => ['k_' + c.k, sc(s).cats[j].p])), total: sc(s).total, capE: ok(sc(s).m.cap) ? sc(s).m.cap * st.eur : null, tot: k.tot, cagr: k.cagr, vola: k.vol, dd: k.dd } }; });
  const i0 = v => ok(v) ? N[0].format(v) : no, G = [['Zeitraum ' + S.cr, [['tot', 'Rendite', ps, 1], ['cagr', 'Rendite pro Jahr', ps, 1], ['vola', 'Volatilität', p1, -1], ['dd', 'Größter Rückgang', ps, 1]]], ['Note', [['total', 'Gesamt', i0, 1], ...C.CATS.map(c => ['k_' + c.k, c.n, i0, 1])]], ['Kennzahlen', [['capE', 'Marktwert', v => money(v, 'EUR'), 0], ...['pe', 'evx', 'fy', 'pb', 'dy', 'roe', 'om', 'gr', 'gn', 'lev', 'eqr'].map(k => [k, K[k][0], K[k][1], K[k][2]])]]];
  $('#cmptab').innerHTML = `<div class="scroll"><table><tr><th></th>${X.map((x, i) => `<th><i style="display:inline-block;width:14px;height:3px;background:var(--${SER[i]});vertical-align:middle;margin-right:6px"></i><button data-s="${esc(x.st.s)}">${esc(x.st.n)}</button></th>`).join('')}</tr>${G.map(([t, L]) => `<tr><td colspan="${X.length + 1}"><h3>${t}</h3></td></tr>` + L.map(([k, n, F, d]) => { const V = X.map(x => x.m[k]).filter(ok), b = d && V.length > 1 ? (d > 0 ? Math.max(...V) : Math.min(...V)) : NaN; return `<tr><td>${n}</td>${X.map(x => `<td class="${x.m[k] === b ? 'best' : ''}">${k === 'pe' && x.m.loss ? 'Verlust' : F(x.m[k])}</td>`).join('')}</tr>`; }).join('')).join('')}</table></div><p class="note">Hinterlegt ist der jeweils beste Wert. Renditen in der Handelswährung jeder Aktie, vom ${day(W[0][0].t)} bis ${day(end)}.</p>`;
  $('#cmptab').onclick = e => { const b = e.target.closest('[data-s]'); if (b) open(b.dataset.s, 'bewertung'); };
  $('#cmpcorr').innerHTML = X.length < 2 ? '' : `<h2>Laufen sie gleich?</h2><p class="note">Korrelation der Wochenrenditen: 1 heißt Gleichlauf, 0 heißt unabhängig. Niedrige Werte streuen das Risiko besser.</p><div class="scroll"><table><tr><th></th>${X.map(x => `<th>${esc(x.st.n)}</th>`).join('')}</tr>${X.map((x, i) => `<tr><td>${esc(x.st.n)}</td>${X.map((_, j) => { const c = i === j ? 1 : C.corr(W[i], W[j], f); return `<td style="background:color-mix(in srgb,var(--c1) ${i === j || !ok(c) ? 0 : Math.max(0, c) * 45}%,transparent)">${i === j ? no : n2(c)}</td>`; }).join('')}</tr>`).join('')}</table></div>`;
}

// ---------- Screener
const COL = [['n', 'Aktie', x => x.n], ['score', 'Note', x => x.sc.total, v => ok(v) ? N[0].format(v) : no], ['last', 'Kurs', x => x.p.last, (v, x) => px(v, x.cur)], ['d', 'Tag', x => ok(x.p.prev) ? x.p.last / x.p.prev - 1 : null, v => chg(v)], ['y1', '1 Jahr', x => x.p.y1, v => chg(v)], ['cap', 'Marktwert', x => ok(x.sc.m.cap) ? x.sc.m.cap * x.eur : null, v => money(v, 'EUR')], ['pe', 'KGV', x => x.sc.m.pe, (v, x) => x.sc.m.loss ? 'Verlust' : n1(v)], ['fy', 'FCF-Rendite', x => x.sc.m.fy, p1], ['roe', 'EK-Rendite', x => x.sc.m.roe, p1], ['gr', 'Umsatz p. a.', x => x.sc.m.gr, ps], ['dy', 'Dividende', x => x.sc.m.dy, p1], ['me', 'Dein Urteil', x => S.note[x.s]?.r || null, v => v ? '★'.repeat(v) : no]];
function filters() {
  const opt = k => [...new Set(ALL.filter(x => !x.idx).map(x => x[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de')).map(v => `<option${S.f[k] === v ? ' selected' : ''}>${esc(v)}</option>`).join('');
  $('#filters').innerHTML = `<select id="s-land" aria-label="Land"><option value="">Alle Länder</option>${opt('land')}</select><select id="s-sec" aria-label="Branche"><option value="">Alle Branchen</option>${opt('sec')}</select><label for="s-min">Note ab <input id="s-min" type="number" min="0" max="100" step="5" value="${esc(S.f.min)}" style="width:76px"></label><label for="s-pe">KGV bis <input id="s-pe" type="number" min="0" step="1" value="${esc(S.f.pe)}" style="width:76px"></label><button id="s-reset">Zurücksetzen</button>`;
  for (const k of ['land', 'sec', 'min', 'pe']) $('#s-' + k).oninput = e => { S.f[k] = k === 'min' ? +e.target.value || 0 : e.target.value; save(false); table(); };
  $('#s-reset').onclick = () => { S.f = structuredClone(START.f); save(false); filters(); table(); };
}
function table() {
  const F = S.f, [sk, sd] = S.sort, g = COL.find(c => c[0] === sk)[2];
  const a = ALL.filter(x => !x.idx && (!F.land || x.land === F.land) && (!F.sec || x.sec === F.sec) && (!F.min || x.sc.total >= F.min) && (!F.pe || (x.sc.m.pe !== null && x.sc.m.pe <= +F.pe)));
  a.sort((x, y) => { const p = g(x), q = g(y); if (p == null) return q == null ? 0 : 1; if (q == null) return -1; return sd * (typeof p === 'string' ? p.localeCompare(q, 'de') : p - q); });
  $('#count').textContent = `${a.length} von ${ALL.filter(x => !x.idx).length} Aktien. Klick auf eine Spalte sortiert.`;
  $('#scr').innerHTML = `<thead><tr>${COL.map(([k, n]) => `<th${k === sk ? ` aria-sort="${sd > 0 ? 'ascending' : 'descending'}"` : ''}><button data-k="${k}">${n}${k === sk ? (sd > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('')}<th>Vergleich</th></tr></thead><tbody>${a.map(x => `<tr>${COL.map(([k, , G, Fm]) => k === 'n' ? `<td><button class="lnk" data-s="${esc(x.s)}">${esc(x.n)}</button> <span class="sym">${esc(x.s)}</span></td>` : `<td>${Fm(G(x), x)}</td>`).join('')}<td><input type="checkbox" data-c="${esc(x.s)}" aria-label="${esc(x.n)} vergleichen" ${S.cmp.includes(x.s) ? 'checked' : ''}></td></tr>`).join('')}</tbody>`;
}
$('#scr').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) { const k = b.dataset.k; S.sort = [k, S.sort[0] === k ? -S.sort[1] : k === 'n' || k === 'pe' ? 1 : -1]; save(false); table(); } else open(b.dataset.s, 'bewertung'); };
$('#scr').onchange = e => { const s = e.target.dataset.c; if (!s) return; if (e.target.checked && S.cmp.length > 5) { e.target.checked = false; $('#count').textContent = 'Im Vergleich sind schon sechs Aktien. Entferne zuerst eine.'; return; } S.cmp = e.target.checked ? [...S.cmp, s] : S.cmp.filter(x => x !== s); save(); };

// ---------- CSV-Import
$('#imp').onclick = () => $('#file').click();
$('#file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const say = t => { $('#impmsg').textContent = t; };
  try {
    const r = C.parseCSV(await f.text()), n = f.name.replace(/\.[^.]+$/, '').slice(0, 40), s = 'CSV:' + n;
    own[s] = { n, rows: r.map(x => [x.t, x.o, x.h, x.l, x.c, x.a, x.v]) }; const kept = store.set(KEY + '-csv', own); addOwn(s, own[s]); rescore();
    if (!S.watch.includes(s)) S.watch.push(s); save(); say(`${n}: ${N[0].format(r.length)} Kurse importiert${kept ? ', gespeichert in diesem Browser.' : '. Der Browser-Speicher ist voll, die Daten gelten nur bis zum Neuladen.'}`); open(s, 'chart'); watch();
  } catch (x) { say(x.message); }
};

// ---------- Ansichten
const VIEWS = ['chart', 'bewertung', 'vergleich', 'screener']; let view = 'chart';
function draw() {
  const h = location.hash.slice(1); view = VIEWS.includes(h) ? h : 'chart';
  VIEWS.forEach(v => { $('#v-' + v).hidden = v !== view; }); document.querySelectorAll('nav a').forEach(a => a.hash === '#' + view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#app').classList.toggle('wide', view === 'screener'); head(); watch(); if (view === 'chart') chart(); if (view === 'bewertung') rating(); if (view === 'vergleich') compare(); if (view === 'screener') { filters(); table(); }
}
let theme = 0; const recolor = () => { clearTimeout(theme); theme = setTimeout(() => { if (view === 'chart') chart(true); if (view === 'vergleich') compare(); }, 60); };
(async () => {
  try { ALL = JSON.parse(await Daten.text('data/stocks.json')); } catch { $('#load').textContent = 'Die Daten konnten nicht geladen werden. Lade die Seite neu.'; return; }
  ALL.forEach(x => BY.set(x.s, x)); for (const s in own) try { addOwn(s, own[s]); } catch { delete own[s]; }
  clean(); $('#load').hidden = true;
  const last = ALL.filter(x => !x.own).map(x => x.p.date).sort().pop();
  $('#foot').innerHTML = `<p>Tagesschlusskurse bis ${day(last)}, keine Live-Kurse. Kurse und Abschlussdaten: Yahoo Finance, ohne Gewähr. Charts: <a href="https://www.tradingview.com/">TradingView Lightweight Charts</a>. Die Noten sind Rechenergebnisse und keine Anlageberatung.</p>`;
  addEventListener('hashchange', draw); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolor); const mo = new MutationObserver(recolor); mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  draw(); if (window.claude?.use) cloud();
})();
}
