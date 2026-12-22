// Chart im Vollbild. Oben Wert und Ablesung, unten Zeitraum und Werkzeuge.
// Bedienung: ziehen verschiebt, zwei Finger zoomen, tippen oder halten liest ab, doppelt tippen setzt zurück.
// Zeichnungen und Alarme werden direkt im Chart gezogen, angetippt, verschoben und gelöscht.
const IND = { sma20: ['SMA 20', 'c4', 'Durchschnitt der letzten 20 Kerzen'], sma50: ['SMA 50', 'c1', 'Durchschnitt der letzten 50 Kerzen'], sma200: ['SMA 200', 'c2', 'Durchschnitt der letzten 200 Kerzen'], ema20: ['EMA 20', 'c5', 'Durchschnitt, der neue Kurse stärker gewichtet'], boll: ['Bollinger-Bänder', 'mute', 'Übliche Schwankungsbreite um den Durchschnitt'], vol: ['Volumen', '', 'Gehandelte Stücke'], rsi: ['RSI', 'c1', 'Über 70 gilt als überkauft, unter 30 als überverkauft'], macd: ['MACD', 'c1', 'Abstand zweier Durchschnitte, zeigt Trendwechsel'] };
const RNG = ['1M', '3M', '6M', 'YTD', '1J', '3J', '5J'], TFN = { D: 'Tag', W: 'Woche', M: 'Monat' }, FIB = [0, .236, .382, .5, .618, .786, 1];
const CI = {
  look: '<path d="M7 4v3M7 15v5M5 7h4v8H5zM17 4v5M17 17v3M15 9h4v8h-4z"/>', ind: '<path d="M3 15c3-9 6-9 9-3s6 5 9-4"/>', draw: '<path d="M5 19L19 5"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>', mess: '<path d="M4 15L15 4l5 5L9 20zM8 11l2 2M11 8l2 2M14 5l2 2"/>', cmp: ICON.vergleich,
  level: '<path d="M3 12h18"/><circle cx="12" cy="12" r="2"/>', fib: '<path d="M4 5h16M4 10h16M4 14h16M4 19h16"/>', al: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>', del: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', ok: '<path d="M5 13l4 4L19 7"/>', back: '<path d="M15 5l-7 7 7 7"/>', down: '<path d="M7 10l5 5 5-5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const TOOL_HINT = { trend: 'Ziehe von Punkt zu Punkt', level: 'Tippe auf den Kurs, den du markieren willst', fib: 'Ziehe vom Tief zum Hoch oder umgekehrt', al: 'Tippe auf den Kurs, bei dem der Alarm auslösen soll', mess: 'Ziehe über den Chart, um Zeit und Kurs zu messen' };
let CC = [], keepView = null; // Vergleichswerte und Ausschnitt überstehen ein Neuzeichnen, aber nicht das Schließen der App

WERT.chart = (v, x, id) => {
  const inCmp = CC = CC.filter(s => s !== x.s && BY.has(s)), rel = x.k === 'zins', touch = matchMedia('(hover: none)').matches;
  v.innerHTML = `<div id="cv"><header class="ch"><button class="ib" id="c-x" aria-label="Chart schließen">${svg(CI.back)}</button><button id="c-n" aria-label="Anderen Wert wählen"><b>${esc(x.n)}</b>${svg(CI.down)}</button><div class="cp"><b>${pspan(x)}</b><small>${dspan(x)}</small></div>${star(x)}</header>
  <div class="cr" id="c-r" role="status"></div><div class="cw"><div id="chart"></div><div id="c-l"></div><div id="c-o" hidden></div><div id="c-h"></div><div id="c-s" hidden></div></div>
  <footer class="cf"><div id="c-g" role="group" aria-label="Zeitraum">${RNG.map(q => `<button data-g="${q}">${q}</button>`).join('')}</div><div id="c-t"></div></footer></div>`;
  document.body.classList.add('noscroll'); cleanup.push(() => document.body.classList.remove('noscroll'));
  let moved = 0, raw, cmp = [], api, main, r = [], tf, dg, L = [], cs = [], tool = null, mode = '', tmp = null, sel = null, pinned = null, auto = null, dead = false, drag = false, req = () => {};
  const el = s => $('#c-' + s), D = () => S.draw[x.s] ??= [], fp = q => ok(q) ? N[dg].format(q) : no, fpu = q => fp(q) + (unit(x) ? ' ' + unit(x) : '');
  const delta = (a, b) => rel ? NS2.format(b - a) + ' Pp.' : ps2(b / a - 1);
  const idx = t => Math.max(0, C.atOrBefore(r, t)), X = t => api.timeScale().logicalToCoordinate(idx(t)), Y = p => main.priceToCoordinate(p);
  const items = () => [...D(), ...S.al.filter(a => a.s === x.s).map(a => ({ k: 'al', p: a.v, ref: a })), ...(S.pos.some(p => p.s === x.s) ? [{ k: 'buy', p: S.pos.filter(p => p.s === x.s).reduce((s, p) => s + p.n * p.p, 0) / S.pos.filter(p => p.s === x.s).reduce((s, p) => s + p.n, 0) }] : [])];
  const same = (a, b) => a && b && (a === b || a.ref && a.ref === b.ref);

  // ---- Werkzeugleiste: je nach Aufgabe andere Knöpfe an derselben Stelle
  const btn = (k, n, on, extra = '') => `<button data-t="${k}" aria-pressed="${!!on}">${svg(CI[k])}<span>${n}${extra}</span></button>`;
  function bar() {
    el('t').innerHTML = mode === 'draw' ? btn('trend', 'Trendlinie', tool === 'trend') + btn('level', 'Marke', tool === 'level') + btn('fib', 'Fibonacci', tool === 'fib') + btn('al', 'Alarm', tool === 'al') + btn('ok', 'Fertig')
      : btn('look', 'Ansicht') + btn('ind', 'Indikatoren') + btn('draw', 'Zeichnen') + btn('mess', 'Messen', tool === 'mess') + btn('cmp', 'Vergleich', CC.length);
    el('o').hidden = !tool; el('o').className = tool || '';
  }
  function setTool(t) { tool = t; tmp = null; sel = null; pin(null); bar(); read(); req(); }

  // ---- Ablesung: ohne Fadenkreuz der sichtbare Ausschnitt, mit Fadenkreuz die Kerze darunter
  function visible() { const g = api?.timeScale().getVisibleLogicalRange(); return g && [clamp(Math.floor(g.from), 0, r.length - 1), clamp(Math.floor(g.to), 0, r.length - 1)]; }
  function read(i = pinned) {
    if (!r.length) return; const q = r[i];
    if (tool && !tmp) el('r').innerHTML = `<b class="act">${TOOL_HINT[tool]}</b><span>${mode === 'draw' ? '„Fertig“ beendet das Zeichnen' : 'Noch einmal auf „Messen“ tippen beendet das Messen'}</span>`;
    else if (tmp?.k === 'mess') el('r').innerHTML = `<b>${chg(tmp.b[1] - tmp.a[1], () => esc(delta(tmp.a[1], tmp.b[1])))} in ${span(tmp.a[0], tmp.b[0])}</b><span>${day(tmp.a[0])} ${fp(tmp.a[1])} bis ${day(tmp.b[0])} ${fp(tmp.b[1])}</span>`;
    else if (q) el('r').innerHTML = `<b>${tf === 'D' ? '' : TFN[tf] + ' '}${tf === 'D' ? day(q.t) : 'ab ' + day(q.t)} ${i ? chg(q.c - r[i - 1].c, () => esc(delta(r[i - 1].c, q.c))) : ''}</b>${CC.length ? cs.map(c => `<span><i style="background:var(--${c.col})"></i>${esc(short(c.x))} ${ps(c.d[i] / c.d[visible()[0]] - 1)}</span>`).join('') : S.type === 'candle' || S.type === 'bar' ? `<span>Start ${fp(q.o)}</span><span>Hoch ${fp(q.h)}</span><span>Tief ${fp(q.l)}</span><span>Ende ${fp(q.c)}</span>` : `<span>Schluss ${fp(q.c)}</span>`}`;
    else { const [a, b] = visible() || [0, r.length - 1], s = r.slice(a, b + 1), hi = s.reduce((m, z) => z.h > m.h ? z : m, s[0]), lo = s.reduce((m, z) => z.l < m.l ? z : m, s[0]); el('r').innerHTML = `<b>${day(s[0].t)} bis ${day(s.at(-1).t)} ${chg(s.at(-1).c - s[0].c, () => esc(delta(s[0].c, s.at(-1).c)))}</b>${CC.length ? cs.map(c => `<span><i style="background:var(--${c.col})"></i>${esc(short(c.x))} ${ps(c.d[b] / c.d[a] - 1)}</span>`).join('') : `<span>Hoch ${fp(hi.h)}</span><span>Tief ${fp(lo.l)}</span>`}`; }
    const n = q ? i : r.length - 1; el('l').innerHTML = L.map(([n1_, k, d, f]) => `<span><i style="background:var(--${k})"></i>${n1_} ${f(d[n])}</span>`).join('');
  }
  const span = (a, b) => { const d = Math.abs(Date.parse(b) - Date.parse(a)) / 864e5; return d < 60 ? `${n0(d)} ${d === 1 ? 'Tag' : 'Tagen'}` : d < 730 ? `${n0(d / 30.44)} Monaten` : `${n1(d / 365.25)} Jahren`; };
  function pin(i) { pinned = i; if (!api) return; if (i === null) api.clearCrosshairPosition(); else api.setCrosshairPosition(r[i].c, r[i].t, main); read(); }

  // ---- Zeichnen auf der Chartfläche
  function draw(c, w, h) {
    place(w, h); c.font = '12px Inter, system-ui, sans-serif'; c.textBaseline = 'middle';
    const act = css('act'), mute = css('mute'), bg = css('bg'), tag = (t, x0, y, col, right) => { const m = c.measureText(t).width + 12, l = right ? x0 - m : x0; c.fillStyle = col; c.beginPath(); c.roundRect(l, y - 10, m, 20, 4); c.fill(); c.fillStyle = bg; c.fillText(t, l + 6, y + .5); };
    const line = (a, b, e, f, col, wd, dash = []) => { c.strokeStyle = col; c.lineWidth = wd; c.setLineDash(dash); c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); c.setLineDash([]); };
    for (const d of [...items(), ...(tmp ? [tmp] : [])]) {
      const on = d === tmp || same(d, sel), col = d.k === 'al' || d.k === 'buy' ? mute : act;
      if ('p' in d) { const y = Y(d.p); if (y === null) continue; line(0, y, w, y, on ? act : col, on ? 2.5 : 1.5, d.k === 'al' ? [6, 4] : d.k === 'buy' ? [2, 3] : []); tag((d.k === 'al' ? 'Alarm ' : d.k === 'buy' ? 'Kauf ' : '') + fp(d.p), w - 4, y, on ? act : col, true); continue; }
      const x1 = X(d.a[0]), x2 = X(d.b[0]), y1 = Y(d.a[1]), y2 = Y(d.b[1]); if ([x1, x2, y1, y2].includes(null)) continue;
      if (d.k === 'trend') line(x1, y1, x2, y2, act, on ? 3 : 2);
      if (d.k === 'fib') { line(x1, y1, x2, y2, act, 1, [4, 4]); const l = Math.min(x1, x2); for (const q of FIB) { const p = d.b[1] + (d.a[1] - d.b[1]) * q, y = Y(p); if (y === null) continue; line(l, y, w, y, q === 0 || q === 1 ? act : fade(act, .6), on ? 1.8 : 1.2); c.fillStyle = act; c.textAlign = 'left'; c.fillText(`${plain(+(q * 100).toFixed(1))} %  ${fp(p)}`, Math.max(l, 0) + 4, y - 8); } }
      if (d.k === 'mess') { const g = d.b[1] >= d.a[1], k = css(g ? 'up' : 'down'); c.fillStyle = fade(k, .16); c.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)); line(x1, y1, x2, y1, k, 1, [4, 4]); line(x2, y1, x2, y2, k, 2); const t = delta(d.a[1], d.b[1]), m = c.measureText(t).width + 12; tag(t, clamp((x1 + x2) / 2 - m / 2, 4, w - m - 4), clamp(y2 + (g ? -16 : 16), 12, h - 12), k); }
    }
  }
  // Greifpunkte der ausgewählten Zeichnung sind eigene Elemente, damit sie den Finger sicher fangen.
  function place(w, h) {
    const o = el('o'); o.style.width = w + 'px'; o.style.height = h + 'px'; const H = el('h'), B = el('s'); if (!sel || !items().some(d => same(d, sel))) { if (H.firstChild) H.innerHTML = ''; B.hidden = true; return; }
    const pts = 'p' in sel ? [['p', w * .4, Y(sel.p)]] : [['a', X(sel.a[0]), Y(sel.a[1])], ['b', X(sel.b[0]), Y(sel.b[1])], ['m', (X(sel.a[0]) + X(sel.b[0])) / 2, (Y(sel.a[1]) + Y(sel.b[1])) / 2]];
    if (H.children.length !== pts.length) H.innerHTML = pts.map(q => `<i class="hd${q[0] === 'm' ? ' mv' : ''}" data-h="${q[0]}"></i>`).join('');
    pts.forEach((q, i) => { const s = H.children[i].style; H.children[i].dataset.h = q[0]; s.display = q[1] < -10 || q[1] > w + 10 || q[2] === null || q[2] < -10 || q[2] > h + 10 ? 'none' : ''; s.transform = `translate(${q[1]}px,${q[2]}px)`; }); B.hidden = false;
  }
  const names = { trend: 'Trendlinie', level: 'Kursmarke', fib: 'Fibonacci', al: 'Alarm' };
  function select(d) { sel = d; pin(null); el('h').innerHTML = ''; if (d) el('s').innerHTML = `<b>${names[d.k]}</b><button data-s="del">${svg(CI.del)}Löschen</button><button class="ib" data-s="x" aria-label="Auswahl aufheben">${svg(CI.x)}</button>`; req(); }
  function remove(d) {
    const a = S.al, o = [...D()]; if (d.ref) S.al = a.filter(q => q !== d.ref); else S.draw[x.s] = o.filter(q => q !== d); select(null); save(); tabs();
    toast(names[d.k] + ' gelöscht', () => { S.al = a; S.draw[x.s] = o; save(); tabs(); req(); });
  }
  // Finger- oder Mausposition in Datum und Kurs; nahe Kerzenpunkte ziehen den Finger an.
  function at_(e, snap = true) {
    const b = el('o').getBoundingClientRect(), w = parseFloat(el('o').style.width), h = parseFloat(el('o').style.height), cx = clamp(e.clientX - b.left, 0, w), cy = clamp(e.clientY - b.top, 0, h), q = r[clamp(Math.round(api.timeScale().coordinateToLogical(cx)), 0, r.length - 1)]; let p = main.coordinateToPrice(cy);
    if (snap) { const n = (S.type === 'candle' || S.type === 'bar' ? [q.o, q.h, q.l, q.c] : [q.c]).map(z => [Math.abs(Y(z) - cy), z]).sort((m, n) => m[0] - n[0])[0]; if (n[0] < 12) p = n[1]; }
    return [q.t, +Math.max(p, 10 ** -dg).toPrecision(7), cx, cy];
  }
  const setAlarm = (a, p) => { a.v = p; a.o = p > price(x) ? '>' : '<'; };

  function pointers() {
    const o = el('o'), H = el('h'); let s = null, g = null;
    o.onpointerdown = e => { if (!tool || s) return; o.setPointerCapture(e.pointerId); const [t, p, cx, cy] = at_(e); s = { cx, cy, id: e.pointerId }; tmp = tool === 'level' || tool === 'al' ? { k: tool, p } : { k: tool, a: [t, p], b: [t, p] }; req(); };
    o.onpointermove = e => { if (!s || e.pointerId !== s.id || !tmp) return; const [t, p] = at_(e); if ('p' in tmp) tmp.p = p; else tmp.b = [t, p]; read(); req(); };
    o.onpointerup = e => {
      if (!s || e.pointerId !== s.id) return; const [, , cx, cy] = at_(e), far = Math.hypot(cx - s.cx, cy - s.cy) > 12; s = null; const d = tmp; if (!d) return;
      if (tool === 'mess') { if (!far) tmp = null; read(); req(); return; }
      if (!('p' in d)) { if (!far || d.a[0] === d.b[0]) { tmp = null; read(); req(); return; } if (d.a[0] > d.b[0] && d.k === 'trend') [d.a, d.b] = [d.b, d.a]; }
      let n = d; if (d.k === 'al') { if (d.p === price(x)) { tmp = null; req(); return; } const a = { id: uid(), s: x.s, o: '>', v: d.p }; setAlarm(a, d.p); S.al.push(a); n = { k: 'al', p: a.v, ref: a }; } else D().push(d);
      const k = save(); tmp = null; tool = null; mode = ''; bar(); select(n); read(); toast(k ? d.k === 'al' ? `Alarm bei ${fp(d.p)} gespeichert` : 'Zum Anpassen an den Punkten ziehen' : FULL);
    };
    o.onpointercancel = () => { s = null; tmp = null; req(); };
    H.onpointerdown = e => { const h = e.target.closest('[data-h]'); if (!h || !sel) return; e.preventDefault(); H.setPointerCapture(e.pointerId); g = { h: h.dataset.h, st: at_(e, false), a: sel.a && [...sel.a], b: sel.b && [...sel.b] }; };
    H.onpointermove = e => {
      if (!g || !sel) return; const q = at_(e, g.h !== 'm');
      if (g.h === 'p') { sel.p = q[1]; if (sel.ref) setAlarm(sel.ref, q[1]); } else if (g.h === 'm') { const n = clamp(idx(q[0]) - idx(g.st[0]), -Math.min(idx(g.a[0]), idx(g.b[0])), r.length - 1 - Math.max(idx(g.a[0]), idx(g.b[0]))), dp = q[1] - g.st[1]; for (const k of ['a', 'b']) sel[k] = [r[idx(g[k][0]) + n].t, +Math.max(g[k][1] + dp, 10 ** -dg).toPrecision(7)]; } else if (q[0] !== sel[g.h === 'a' ? 'b' : 'a'][0]) sel[g.h] = [q[0], q[1]];
      req();
    };
    H.onpointerup = H.onpointercancel = () => { if (g) { g = null; save(); tabs(); } };
  }
  function hit(px_, py) {
    const seg_ = (x1, y1, x2, y2) => { const l = (x2 - x1) ** 2 + (y2 - y1) ** 2, t = l ? clamp(((px_ - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l, 0, 1) : 0; return Math.hypot(px_ - x1 - t * (x2 - x1), py - y1 - t * (y2 - y1)); };
    return items().filter(d => d.k !== 'buy').map(d => [d.k === 'trend' || d.k === 'fib' ? Math.min(seg_(X(d.a[0]), Y(d.a[1]), X(d.b[0]), Y(d.b[1])), ...(d.k === 'fib' && px_ > Math.min(X(d.a[0]), X(d.b[0])) ? FIB.map(q => Math.abs(py - Y(d.b[1] + (d.a[1] - d.b[1]) * q))) : [])) : Math.abs(py - Y(d.p)), d]).filter(q => q[0] < (touch ? 16 : 8)).sort((a, b) => a[0] - b[0])[0]?.[1];
  }

  // ---- Aufbau des Charts
  const wanted = () => S.itv === 'A' ? (['3J', '5J'].includes(S.range) ? 'W' : 'D') : S.itv;
  function build(view) {
    api?.remove(); api = null; $('#chart').innerHTML = ''; tf = wanted(); r = C.resample(raw, tf); L = []; cs = []; pinned = null; sel = null; dg = digits(r.at(-1).c, x);
    const c = r.map(q => q.c), up = css('up'), dn = css('down'), pct = CC.length > 0, pf = { type: 'custom', minMove: 10 ** -dg, formatter: q => N[dg].format(q) };
    api = LC.createChart($('#chart'), { autoSize: true, layout: { background: { color: css('bg') }, textColor: css('mute'), fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, panes: { separatorColor: css('line'), separatorHoverColor: css('wash') } }, grid: { vertLines: { visible: false }, horzLines: { color: css('line') } }, rightPriceScale: { borderVisible: false, minimumWidth: 58 }, timeScale: { borderColor: css('line'), rightOffset: 4, minBarSpacing: .3, fixLeftEdge: true, lockVisibleTimeRangeOnResize: true }, crosshair: { mode: 1, vertLine: { color: css('mute'), labelBackgroundColor: css('mute') }, horzLine: { color: css('mute'), labelBackgroundColor: css('mute') } }, trackingMode: { exitMode: 0 }, kineticScroll: { touch: true, mouse: false }, localization: { priceFormatter: n2, percentageFormatter: q => ps(q / 100), locale: 'de-DE', dateFormat: 'dd.MM.yyyy' } });
    const ln = (d, color, pane = 0, o = {}) => { const s = api.addSeries(LC.LineSeries, { color, lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, ...(pane ? {} : { priceFormat: pf }), ...o }, pane); s.setData(r.map((q, i) => ok(d[i]) ? { time: q.t, value: d[i] } : { time: q.t })); return s; };
    const T = pct ? 'line' : S.type; main = T === 'candle' ? api.addSeries(LC.CandlestickSeries, { upColor: up, downColor: dn, wickUpColor: up, wickDownColor: dn, borderVisible: false, priceFormat: pf }) : T === 'bar' ? api.addSeries(LC.BarSeries, { upColor: up, downColor: dn, thinBars: false, priceFormat: pf }) : T === 'line' ? api.addSeries(LC.LineSeries, { color: css('ink'), lineWidth: 2, priceFormat: pf }) : api.addSeries(LC.AreaSeries, { lineColor: css('c1'), lineWidth: 2, topColor: fade(css('c1'), .25), bottomColor: fade(css('c1'), 0), priceFormat: pf });
    main.setData(r.map(q => T === 'candle' || T === 'bar' ? { time: q.t, open: q.o, high: q.h, low: q.l, close: q.c } : { time: q.t, value: q.c }));
    const I = pct ? {} : S.ind, vol = I.vol && r.some(q => q.v > 0); main.priceScale().applyOptions({ mode: pct ? 2 : S.log ? 1 : 0, scaleMargins: { top: .08, bottom: vol ? .2 : .06 } });
    if (pct) cs.push({ x, col: 'ink', d: c }); CC.forEach((s, n) => { const q = cmp[n], d = r.map(b => { const end = tf === 'D' ? b.t : null, i = C.atOrBefore(q, end || last(b.t)); return i < 0 ? null : q[i].c; }), col = ['c3', 'c6', 'c5'][n]; ln(d, css(col), 0, { priceFormat: { type: 'price', minMove: .0001, precision: 4 }, lastValueVisible: true }); cs.push({ x: BY.get(s), col, d }); });
    for (const [k, n] of [['sma20', 20], ['sma50', 50], ['sma200', 200]]) if (I[k]) { const d = C.sma(c, n); ln(d, css(IND[k][1])); L.push([IND[k][0], IND[k][1], d, fp]); }
    if (I.ema20) { const d = C.ema(c, 20); ln(d, css('c5')); L.push(['EMA 20', 'c5', d, fp]); }
    if (I.boll) { const b = C.boll(c); ln(b.up, css('mute'), 0, { lineWidth: 1 }); ln(b.lo, css('mute'), 0, { lineWidth: 1 }); L.push(['Bollinger', 'mute', b.up.map((q, i) => [b.lo[i], q]), q => q && ok(q[0]) ? `${fp(q[0])} bis ${fp(q[1])}` : no]); }
    if (vol) { const s = api.addSeries(LC.HistogramSeries, { priceScaleId: 'vol', priceFormat: { type: 'volume' }, priceLineVisible: false, lastValueVisible: false }); s.setData(r.map(q => ({ time: q.t, value: q.v, color: fade(q.c >= q.o ? up : dn, .35) }))); s.priceScale().applyOptions({ scaleMargins: { top: .84, bottom: 0 } }); L.push(['Volumen', 'mute', r.map(q => q.v), q => money(q)]); }
    let pane = 1;
    if (I.rsi) { const d = C.rsi(c), s = ln(d, css('c1'), pane++, { autoscaleInfoProvider: () => ({ priceRange: { minValue: 10, maxValue: 90 } }) }); for (const p of [70, 30]) s.createPriceLine({ price: p, color: css('mute'), lineWidth: 1, lineStyle: 2, axisLabelVisible: false, title: '' + p }); L.push(['RSI', 'c1', d, n1]); }
    if (I.macd) { const m = C.macd(c), h = api.addSeries(LC.HistogramSeries, { priceLineVisible: false, lastValueVisible: false }, pane); h.setData(r.map((q, i) => ok(m.hist[i]) ? { time: q.t, value: m.hist[i], color: fade(m.hist[i] >= 0 ? up : dn, .5) } : { time: q.t })); ln(m.macd, css('c1'), pane); ln(m.signal, css('c2'), pane); L.push(['MACD', 'c1', m.macd, q => num(q)], ['Signal', 'c2', m.signal, q => num(q)]); }
    api.panes().forEach((p, i) => { p.setStretchFactor(i ? 1 : 3.6); if (i) api.priceScale('right', i).applyOptions({ mode: 0 }); });
    main.attachPrimitive({ attached: p => { req = p.requestUpdate; }, detached: () => { req = () => {}; }, updateAllViews() {}, paneViews: () => [{ zOrder: () => 'top', renderer: () => ({ draw: t => t.useMediaCoordinateSpace(q => draw(q.context, q.mediaSize.width, q.mediaSize.height)) }) }] });
    api.subscribeCrosshairMove(e => { if (tool || dead) return; const i = e.time && e.sourceEvent ? idx(e.time) : null; if (i !== null) read(i); else if (!e.time) { read(); } });
    api.subscribeClick(e => {
      if (tool || !e.point || performance.now() - moved < 250) return; const h = !e.paneIndex && hit(e.point.x, e.point.y); if (h) return select(h); if (sel) return select(null);
      if (touch && e.time) { const i = idx(e.time); pin(pinned !== null && Math.abs(pinned - i) < 2 ? null : i); }
    });
    api.subscribeDblClick(() => { if (!tool) { select(null); zoom(); } });
    let wait = 0; api.timeScale().subscribeVisibleLogicalRangeChange(g => { if (!g) return; moved = performance.now(); keepView = { s: x.s, tf, g, auto }; cancelAnimationFrame(wait); wait = requestAnimationFrame(() => { if (dead) return; const z = api.timeScale().getVisibleLogicalRange(); if (auto && z && Math.abs(z.from - auto[0]) + Math.abs(z.to - auto[1]) > 1.5) { auto = null; marks(); } if (!tool) read(); }); });
    if (view && view.tf === tf) { auto = view.auto; api.timeScale().setVisibleLogicalRange(view.g); marks(); } else zoom(); read();
  }
  const last = t => { const d = new Date(t + 'T00:00:00Z'); if (tf === 'W') d.setUTCDate(d.getUTCDate() + 6 - (d.getUTCDay() + 6) % 7); else { d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); } return d.toISOString().slice(0, 10); };
  const marks = () => el('g').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !!auto && b.dataset.g === S.range));
  function zoom() { const i = C.atOrBefore(r, C.startOf(r.at(-1).t, S.range)); auto = [Math.max(0, i) + .01, r.length + 1.5]; api.priceScale('right').applyOptions({ autoScale: true }); api.timeScale().setVisibleLogicalRange({ from: auto[0], to: auto[1] }); marks(); }
  const again = () => build(keepView?.s === x.s ? keepView : null);

  // ---- Einstellungen, jede Änderung sofort im Chart sichtbar
  function look() {
    sheet('Ansicht', `<h3>Darstellung</h3>${seg('y-t', [['candle', 'Kerzen'], ['bar', 'Balken'], ['line', 'Linie'], ['area', 'Fläche']], S.type, '')}<h3>Eine Kerze steht für</h3>${seg('y-i', [['A', 'Automatisch'], ['D', 'Tag'], ['W', 'Woche'], ['M', 'Monat']], S.itv, '')}<p class="note">Automatisch zeigt Tage, bei 3 und 5 Jahren Wochen.</p><label class="chk" for="y-l"><input type="checkbox" id="y-l" ${S.log ? 'checked' : ''}><span><b>Logarithmische Achse</b><small>Gleiche Prozentschritte sind gleich hoch. Im Vergleich gilt immer Prozent.</small></span></label><button class="btn" id="y-h">Gesten erklären</button>`, b => {
      b.onclick = e => { const q = e.target.closest('button'); if (!q) return; const g = q.closest('.g'); if (g) { S[g.id === 'y-t' ? 'type' : 'itv'] = q.dataset.v; save(); g.querySelectorAll('button').forEach(z => z.setAttribute('aria-pressed', z === q)); again(); } if (q.id === 'y-h') { shut(); tips(); } };
      b.onchange = e => { S.log = e.target.checked; save(); again(); };
    });
  }
  function inds() { sheet('Indikatoren', Object.entries(IND).map(([k, q]) => `<label class="chk" for="i-${k}"><input type="checkbox" id="i-${k}" ${S.ind[k] ? 'checked' : ''}><span><b>${q[0]}</b><small>${q[2]}</small></span></label>`).join(''), b => { b.onchange = e => { S.ind[e.target.id.slice(2)] = e.target.checked ? 1 : 0; save(); again(); }; }); }
  const addCmp = () => pickSheet('Im Chart vergleichen mit', q => q !== x && !CC.includes(q.s), s => { CC.push(s); render(true); });
  function comp() { if (!CC.length) return addCmp(); sheet('Vergleich im Chart', `<p class="note">Alle Linien starten am linken Rand bei 0 %. Kerzen und Indikatoren sind so lange ausgeblendet.</p>${CC.map(s => `<div class="r"><span class="pl">${esc(BY.get(s).n)}</span><button class="ib" data-r="${esc(s)}" aria-label="${esc(BY.get(s).n)} entfernen">${svg(CI.x)}</button></div>`).join('')}<div class="g">${CC.length < 3 ? '<button class="btn pri" id="v-a">Weiteren Wert hinzufügen</button>' : ''}<button class="btn" id="v-0">Vergleich beenden</button></div>`, b => { b.onclick = e => { const q = e.target.closest('button'); if (!q) return; if (q.id === 'v-a') return addCmp(); CC = q.id === 'v-0' ? [] : CC.filter(s => s !== q.dataset.r); shut(); render(true); }; }); }
  function tips() { sheet('So bedienst du den Chart', `<dl class="tips"><div><dt>Verschieben</dt><dd>${touch ? 'Mit einem Finger ziehen' : 'Mit der Maus ziehen'}</dd></div><div><dt>Zoomen</dt><dd>${touch ? 'Zwei Finger auseinander oder zusammen' : 'Mausrad drehen'}</dd></div><div><dt>Werte ablesen</dt><dd>${touch ? 'Kerze antippen, oder Finger halten und bewegen' : 'Maus über den Chart bewegen'}</dd></div><div><dt>Höhe strecken</dt><dd>Rechts an den Kursen nach oben oder unten ziehen</dd></div><div><dt>Zurücksetzen</dt><dd>Doppelt ${touch ? 'tippen' : 'klicken'}</dd></div><div><dt>Zeichnung ändern</dt><dd>Antippen, dann an den Punkten ziehen oder löschen</dd></div></dl><button class="btn pri" id="tp">Verstanden</button>`, b => { b.querySelector('#tp').onclick = shut; }); if (!S.tip) { S.tip = true; save(); } }

  // ---- Knöpfe
  const close = () => { if (came === `wert/${x.s}/uebersicht`) history.back(); else { ahead = true; location.replace(href(x.s)); } };
  v.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'c-x') return close();
    if (b.id === 'c-n') return pickSheet('Chart für', q => q !== x, s => { ahead = true; location.replace(href(s, 'chart')); });
    if (!api) return;
    if (b.dataset.g) { S.range = b.dataset.g; save(); pin(null); if (wanted() !== tf) build(); else zoom(); return; }
    if (b.dataset.s) { b.dataset.s === 'del' ? remove(sel) : select(null); return; }
    const t = b.dataset.t; if (!t) return; if (t === 'look') look(); if (t === 'ind') inds(); if (t === 'cmp') comp();
    if (t === 'mess') setTool(tool === 'mess' ? null : 'mess'); if (t === 'draw') { mode = 'draw'; setTool('trend'); } if (t === 'ok') { mode = ''; setTool(null); } if (TOOL_HINT[t] && t !== 'mess') setTool(t);
  };
  const keys = e => { if (e.key !== 'Escape' && e.key !== 'Delete' && e.key !== 'Backspace' || $('#sheet').open || typing()) return; if (e.key !== 'Escape') { if (sel) remove(sel); return; } if (tool) { mode = ''; setTool(null); } else if (sel) select(null); else close(); };
  document.addEventListener('keydown', keys); cleanup.push(() => { dead = true; document.removeEventListener('keydown', keys); api?.remove(); api = null; });
  bar(); el('r').innerHTML = '<span>Kurse werden geladen …</span>';
  withRows(id, [x.s, ...CC], ([a, ...b]) => { raw = a; cmp = b; pointers(); build(keepView?.s === x.s ? keepView : null); if (!S.tip) tips(); }, $('#chart'));
};
