// Chart im Vollbild. Oben Wert und Ablesung, unten Zeitraum und Werkzeuge.
// Bedienung: ziehen verschiebt, zwei Finger zoomen, tippen oder halten liest ab, doppelt tippen setzt zurück.
// Zeichnungen und Alarme werden direkt im Chart gezogen, angetippt, verschoben und gelöscht.
const IND = { sma20: ['SMA kurz', 'c4', 'Einfacher Durchschnitt'], sma50: ['SMA mittel', 'c1', 'Einfacher Durchschnitt'], sma200: ['SMA lang', 'c2', 'Einfacher Durchschnitt'], ema20: ['EMA', 'c5', 'Durchschnitt, der neue Kurse stärker gewichtet'], boll: ['Bollinger-Bänder', 'c3', 'Übliche Schwankungsbreite um den Durchschnitt'], vol: ['Volumen', '', 'Gehandelte Stücke'], rsi: ['RSI', 'c1', 'Über 70 gilt als überkauft, unter 30 als überverkauft'], macd: ['MACD', 'c1', 'Abstand zweier Durchschnitte, zeigt Trendwechsel'] };
const RNG = ['1M', '3M', '6M', 'YTD', '1J', '3J', '5J', '10J', 'Max'], TFN = { D: 'Tag', W: 'Woche', M: 'Monat' }, FIB = [0, .236, .382, .5, .618, .786, 1];
const CI = {
  look: '<path d="M7 4v3M7 15v5M5 7h4v8H5zM17 4v5M17 17v3M15 9h4v8h-4z"/>', ind: '<path d="M3 15c3-9 6-9 9-3s6 5 9-4"/>', draw: '<path d="M5 19L19 5"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>', mess: '<path d="M4 15L15 4l5 5L9 20zM8 11l2 2M11 8l2 2M14 5l2 2"/>', cmp: ICON.vergleich,
  level: '<path d="M3 12h18"/><circle cx="12" cy="12" r="2"/>', fib: '<path d="M4 5h16M4 10h16M4 14h16M4 19h16"/>', al: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>', del: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', ok: '<path d="M5 13l4 4L19 7"/>', ext: '<path d="M4 19L20 5M13 5h7v7"/>', now: '<path d="M5 5l7 7-7 7M18 5v14"/>', back: '<path d="M15 5l-7 7 7 7"/>', down: '<path d="M7 10l5 5 5-5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const TOOL_HINT = { trend: 'Ziehe von Punkt zu Punkt', level: 'Tippe auf den Kurs, den du markieren willst', fib: 'Ziehe vom Tief zum Hoch oder umgekehrt', al: 'Tippe auf den Kurs, bei dem der Alarm auslösen soll', mess: 'Ziehe über den Chart, um Zeit und Kurs zu messen' };
let CC = [], keepView = null, FOCUS = null; // Vergleichswerte und Ausschnitt überstehen ein Neuzeichnen, aber nicht das Schließen der App

WERT.chart = (v, x, id) => {
  const inCmp = CC = CC.filter(s => s !== x.s && BY.has(s)), rel = x.k === 'zins', touch = matchMedia('(hover: none)').matches;
  v.innerHTML = `<div id="cv"><header class="ch"><button class="ib" id="c-x" aria-label="Chart schließen">${svg(CI.back)}</button><button id="c-n" aria-label="Anderen Wert wählen"><b>${esc(x.n)}</b>${svg(CI.down)}</button><div class="cp"><b>${pspan(x)}</b><small>${dspan(x)}</small></div>${star(x)}</header>
  <div class="cr" id="c-r" role="status"></div><div class="cw"><div id="chart"></div><div id="c-l"></div><div id="c-o" hidden></div><div id="c-h"></div><div id="c-s" hidden></div><div id="c-p"></div><button id="c-now" aria-label="Zum neuesten Kurs" hidden>${svg(CI.now)}</button></div>
  <footer class="cf"><div id="c-g" role="group" aria-label="Zeitraum">${RNG.map(q => `<button data-g="${q}"${q === 'YTD' ? ' aria-label="Seit Jahresanfang"' : ''}>${q === 'YTD' ? LAST.slice(0, 4) : q}</button>`).join('')}</div><div id="c-t"></div></footer></div>`;
  document.body.classList.add('noscroll'); const back_ = $$('body > header, #sub'); back_.forEach(e => { e.inert = true; }); cleanup.push(() => { document.body.classList.remove('noscroll'); back_.forEach(e => { e.inert = false; }); });
  if (came.startsWith(`wert/${x.s}/`) && came !== key && !history.state?.von) history.replaceState({ von: came }, ''); // auch nach einem Neuladen noch wissen, wohin Schließen führt
  const focus = FOCUS?.s === x.s ? FOCUS : null; FOCUS = null; if (focus) { keepView = null; S.range = '1J'; }
  let moved = 0, down = 0, fire = 0, raw, old = [], cmp = [], T = [], step = 1, liveLine = null, evs = new Map(), api, main, r = [], tf, dg, L = [], cs = [], tool = null, mode = '', tmp = null, sel = null, pinned = null, auto = null, dead = false, drag = false, req = () => {};
  const el = s => $('#c-' + s), D = () => S.draw[x.s] ??= [], fp = q => ok(q) ? N[dg].format(q) : no, fpu = q => fp(q) + (unit(x) ? ' ' + unit(x) : '');
  const delta = (a, b) => rel ? NS2.format(b - a) + ' Pp.' : ps2(b / a - 1);
  // Datum und Kerzennummer ineinander umrechnen, auch zwischen zwei Kerzen, vor dem Anfang und in der Zukunft
  const ms = t => Date.parse(t), iso = m => new Date(m).toISOString().slice(0, 10), idx = t => Math.max(0, C.atOrBefore(r, t));
  const ti = m => { const n = T.length - 1; if (m <= T[0]) return (m - T[0]) / step; if (m >= T[n]) return n + (m - T[n]) / step; const i = C.atOrBefore(r, iso(m)); return i >= n ? n : i + (m - T[i]) / (T[i + 1] - T[i]); };
  const tv = i => { const n = T.length - 1; if (i <= 0) return T[0] + i * step; if (i >= n) return T[n] + (i - n) * step; const f = Math.floor(i); return T[f] + (i - f) * (T[f + 1] - T[f]); };
  const X = t => { const i = ti(ms(t)), f = Math.floor(i), s = api.timeScale(), a = s.logicalToCoordinate(f); return i === f ? a : a + (i - f) * (s.logicalToCoordinate(f + 1) - a); }, /* die Bibliothek kennt nur ganze Kerzennummern */ Y = p => main.priceToCoordinate(p);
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
  function visible() { const g = api?.timeScale().getVisibleLogicalRange(); return g && [clamp(Math.floor(g.from), 0, r.length - 1), clamp(Math.ceil(g.to), 0, r.length - 1)]; }
  // Beginnt ein Vergleichswert erst mitten im Bild, zählt sein erster Kurs dort, genau wie auf der Achse.
  function cmpText(c, a, b) { let k = a; while (k < b && !ok(c.d[k])) k++; return `<span><i style="background:var(--${c.col})"></i>${esc(short(c.x))} ${ok(c.d[k]) && ok(c.d[b]) ? ps(c.d[b] / c.d[k] - 1) : no}${k > a ? ` ab ${r[k].t.slice(5, 7)}/${r[k].t.slice(0, 4)}` : ''}</span>`; }
  function read(i = pinned) {
    if (!r.length) return; const q = r[i];
    if (tool && !tmp) el('r').innerHTML = `<b class="act">${TOOL_HINT[tool]}</b><span>${mode === 'draw' ? '„Fertig“ beendet das Zeichnen' : 'Noch einmal auf „Messen“ tippen beendet das Messen'}</span>`;
    else if (tmp?.k === 'mess') el('r').innerHTML = `<b>${chg(tmp.b[1] - tmp.a[1], () => esc(delta(tmp.a[1], tmp.b[1])))} in ${span(tmp.a[0], tmp.b[0])}</b><span>${day(tmp.a[0])} ${fp(tmp.a[1])} bis ${day(tmp.b[0])} ${fp(tmp.b[1])}</span>`;
    else if (q) el('r').innerHTML = `<b>${tf === 'D' ? '' : TFN[tf] + ' '}${tf === 'D' ? day(q.t) : 'ab ' + day(q.t)} ${i ? chg(q.c - r[i - 1].c, () => esc(delta(r[i - 1].c, q.c))) : ''}</b>${CC.length ? cs.map(c => cmpText(c, visible()[0], i)).join('') : S.type === 'candle' || S.type === 'bar' ? `<span>Start ${fp(q.o)}</span><span>Hoch ${fp(q.h)}</span><span>Tief ${fp(q.l)}</span><span>Ende ${fp(q.c)}</span>` : `<span>Schluss ${fp(q.c)}</span>`}${(evs.get(i) || []).map(e => `<span class="ev">${esc(e[1])}</span>`).join('')}`;
    else { const [a, b] = visible() || [0, r.length - 1], s = r.slice(a, b + 1), hi = s.reduce((m, z) => z.h > m.h ? z : m, s[0]), lo = s.reduce((m, z) => z.l < m.l ? z : m, s[0]); el('r').innerHTML = `<b>${day(s[0].t)} bis ${day(b === r.length - 1 ? raw.at(-1).t : s.at(-1).t)} ${chg(s.at(-1).c - s[0].c, () => esc(delta(s[0].c, s.at(-1).c)))}</b>${CC.length ? cs.map(c => cmpText(c, a, b)).join('') : `<span>Hoch ${fp(hi.h)}</span><span>Tief ${fp(lo.l)}</span>`}`; }
    const n = q ? i : visible()?.[1] ?? r.length - 1, t = p => L.filter(z => (z[4] || 0) === p).map(([n1_, k, d, f]) => `<span>${k ? `<i style="background:var(--${k})"></i>` : ''}${n1_} ${f(d[n])}</span>`).join(''); el('l').innerHTML = t(0); el('p').innerHTML = [1, 2].map(p => `<div>${t(p)}</div>`).join('');
  }
  const span = (a, b) => { const d = Math.abs(Date.parse(b) - Date.parse(a)) / 864e5; return d < 60 ? `${n0(d)} ${d === 1 ? 'Tag' : 'Tagen'}` : d < 730 ? `${n0(d / 30.44)} Monaten` : `${n1(d / 365.25)} Jahren`; };
  function pin(i) { pinned = i; if (!api) return; if (i === null) api.clearCrosshairPosition(); else api.setCrosshairPosition(r[i].c, r[i].t, main); read(); }

  // ---- Zeichnen auf der Chartfläche
  function draw(c, w, h) {
    place(w, h); c.font = '12px Inter, system-ui, sans-serif'; c.textBaseline = 'middle';
    const act = css('act'), mute = css('mute'), bg = css('bg'), tag = (t, x0, y, col, right) => { const m = c.measureText(t).width + 12, l = right ? x0 - m : x0; c.fillStyle = col; c.beginPath(); c.roundRect(l, y - 10, m, 20, 4); c.fill(); c.fillStyle = bg; c.fillText(t, l + 6, y + .5); };
    const line = (a, b, e, f, col, wd, dash = []) => { c.strokeStyle = col; c.lineWidth = wd; c.setLineDash(dash); c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); c.setLineDash([]); };
    if (S.ev) { let lx = -99; c.textAlign = 'center'; for (const [i, e] of evs) { const x0 = api.timeScale().logicalToCoordinate(i); if (x0 === null || x0 < 0 || x0 > w || x0 - lx < 17) continue; lx = x0; const k = e.some(z => z[0] === 'K') ? 'K' : 'D'; c.fillStyle = k === 'K' ? act : mute; c.beginPath(); c.arc(x0, h - 10, 8, 0, 7); c.fill(); c.fillStyle = bg; c.fillText(k, x0, h - 9.5); } c.textAlign = 'left'; }
    if (focus?.t) { const x0 = X(focus.t); if (x0 > 0 && x0 < w) { line(x0, 0, x0, h, act, 1.5, [4, 4]); const m = c.measureText(focus.n).width + 12; tag(focus.n, clamp(x0 - m / 2, 4, w - m - 4), h - 34, act); } }
    for (const d of [...items(), ...(tmp ? [tmp] : [])]) {
      const on = d === tmp || same(d, sel), col = d.k === 'al' || d.k === 'buy' ? mute : act;
      if ('p' in d) { const y = Y(d.p); if (y === null) continue; line(0, y, w, y, on ? act : col, on ? 2.5 : 1.5, d.k === 'al' ? [6, 4] : d.k === 'buy' ? [2, 3] : []); tag((d.k === 'al' ? 'Alarm ' : d.k === 'buy' ? 'Kauf ' : '') + fp(d.p), w - 4, y, on ? act : col, true); continue; }
      const x1 = X(d.a[0]), x2 = X(d.b[0]), y1 = Y(d.a[1]), y2 = Y(d.b[1]); if ([x1, x2, y1, y2].includes(null)) continue;
      if (d.k === 'trend') { line(x1, y1, x2, y2, act, on ? 3 : 2); if (d.ext && x2 > x1 && x2 < w) line(x2, y2, w, y2 + (y2 - y1) / (x2 - x1) * (w - x2), act, on ? 2 : 1.2, [6, 4]); }
      if (d.k === 'fib') { line(x1, y1, x2, y2, act, 1, [4, 4]); const l = Math.min(x1, x2); for (const q of FIB) { const p = d.b[1] + (d.a[1] - d.b[1]) * q, y = Y(p); if (y === null) continue; line(l, y, w, y, q === 0 || q === 1 ? act : fade(act, .6), on ? 1.8 : 1.2); c.fillStyle = act; c.textAlign = 'left'; c.fillText(`${plain(+(q * 100).toFixed(1))} %  ${fp(p)}`, Math.max(l, 0) + 4, y - 8); } }
      if (d.k === 'mess') { const g = d.b[1] >= d.a[1], k = css(g ? 'up' : 'down'); c.fillStyle = fade(k, .16); c.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)); line(x1, y1, x2, y1, k, 1, [4, 4]); line(x2, y1, x2, y2, k, 2); const t = delta(d.a[1], d.b[1]), m = c.measureText(t).width + 12; tag(t, clamp((x1 + x2) / 2 - m / 2, 4, w - m - 4), clamp(y2 + (g ? -16 : 16), 12, h - 12), k); }
    }
  }
  // Greifpunkte der ausgewählten Zeichnung sind eigene Elemente, damit sie den Finger sicher fangen.
  function place(w, h) {
    const o = el('o'); o.style.width = w + 'px'; o.style.height = h + 'px'; let top = 2; api.panes().forEach((p, i) => { if (i) { const d = el('p').children[i - 1]; if (d) d.style.top = top + 'px'; } top += p.getHeight() + 1; }); const H = el('h'), B = el('s'); if (!sel || !items().some(d => same(d, sel))) { if (H.firstChild) H.innerHTML = ''; B.hidden = true; return; }
    const pts = 'p' in sel ? [['p', w * .4, Y(sel.p)]] : [['a', X(sel.a[0]), Y(sel.a[1])], ['b', X(sel.b[0]), Y(sel.b[1])], ['m', (X(sel.a[0]) + X(sel.b[0])) / 2, (Y(sel.a[1]) + Y(sel.b[1])) / 2]];
    if (H.children.length !== pts.length) H.innerHTML = pts.map(q => `<i class="hd${q[0] === 'm' ? ' mv' : ''}" data-h="${q[0]}"></i>`).join('');
    pts.forEach((q, i) => { const s = H.children[i].style; H.children[i].dataset.h = q[0]; s.display = q[1] < -10 || q[1] > w + 10 || q[2] === null || q[2] < -10 || q[2] > h + 10 ? 'none' : ''; s.transform = `translate(${q[1]}px,${q[2]}px)`; }); B.hidden = false;
  }
  const names = { trend: 'Trendlinie', level: 'Kursmarke', fib: 'Fibonacci', al: 'Alarm' };
  function select(d) { sel = d; pin(null); el('h').innerHTML = ''; if (d) el('s').innerHTML = `<b>${names[d.k]}</b>${d.k === 'trend' ? `<button data-s="ext" class="nt_">${svg(CI.ext)}${d.ext ? 'Kürzen' : 'Verlängern'}</button>` : ''}<button data-s="del">${svg(CI.del)}Löschen</button><button class="ib" data-s="x" aria-label="Auswahl aufheben">${svg(CI.x)}</button>`; req(); }
  function remove(d) {
    const a = S.al, o = [...D()]; if (d.ref) S.al = a.filter(q => q !== d.ref); else S.draw[x.s] = o.filter(q => q !== d); select(null); save(); tabs();
    toast(names[d.k] + ' gelöscht', () => { S.al = a; S.draw[x.s] = o; save(); tabs(); dead ? render(true) : req(); });
  }
  // Finger- oder Mausposition in Datum und Kurs; nahe Kerzenpunkte ziehen den Finger an.
  function at_(e, snap = true) {
    const b = el('o').getBoundingClientRect(), w = parseFloat(el('o').style.width), h = parseFloat(el('o').style.height), cx = clamp(e.clientX - b.left, 0, w), cy = clamp(e.clientY - b.top, 0, h), i = Math.round(api.timeScale().coordinateToLogical(cx)), q = r[i]; let p = main.coordinateToPrice(cy);
    if (snap && q) { const n = (S.type === 'candle' || S.type === 'bar' ? [q.o, q.h, q.l, q.c] : [q.c]).map(z => [Math.abs(Y(z) - cy), z]).sort((m, n) => m[0] - n[0])[0]; if (n[0] < 12) p = n[1]; }
    return [q ? q.t : iso(tv(i)), +Math.max(p, 10 ** -dg).toPrecision(7), cx, cy];
  }
  const setAlarm = (a, p) => { a.v = p; a.o = p > price(x) ? '>' : '<'; };

  function pointers() {
    const o = el('o'), H = el('h'); let s = null, g = null, two = null; const P = new Map();
    const pair = () => { const [a, b] = [...P.values()]; return { d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), m: (a[0] + b[0]) / 2 - o.getBoundingClientRect().left }; };
    o.onpointerdown = e => {
      if (!tool || e.button) return; o.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]);
      // Zweiter Finger: nicht zeichnen, sondern zoomen und schieben
      if (P.size === 2) { s = null; tmp = null; const q = pair(), v0 = api.timeScale().getVisibleLogicalRange(), w = parseFloat(o.style.width), n = v0.to - v0.from; two = { d: q.d, n, w, at: v0.from + n * q.m / w }; read(); req(); return; }
      if (P.size > 1 || two) return; const [t, p, cx, cy] = at_(e); s = { cx, cy, id: e.pointerId }; tmp = tool === 'level' || tool === 'al' ? { k: tool, p } : { k: tool, a: [t, p], b: [t, p] }; req(); };
    o.onpointermove = e => { if (P.has(e.pointerId)) P.set(e.pointerId, [e.clientX, e.clientY]); if (two) { if (P.size === 2) { const q = pair(), n = clamp(two.n * two.d / q.d, 8, r.length * 1.5), f = two.at - n * q.m / two.w; api.timeScale().setVisibleLogicalRange({ from: f, to: f + n }); } return; } if (!s || e.pointerId !== s.id || !tmp) return; const [t, p] = at_(e); if ('p' in tmp) tmp.p = p; else tmp.b = [t, p]; read(); req(); };
    o.onpointerup = e => {
      P.delete(e.pointerId); if (two) { if (!P.size) { two = null; } return; }
      if (!s || e.pointerId !== s.id) return; const [, , cx, cy] = at_(e), far = Math.hypot(cx - s.cx, cy - s.cy) > 12; s = null; const d = tmp; if (!d) return;
      if (tool === 'mess') { if (!far) tmp = null; read(); req(); return; }
      if (!('p' in d)) { if (!far || d.a[0] === d.b[0]) { tmp = null; read(); req(); return; } if (d.a[0] > d.b[0] && d.k === 'trend') [d.a, d.b] = [d.b, d.a]; }
      let n = d; if (d.k === 'al') { if (Math.abs(d.p - price(x)) < 10 ** -dg / 2) { tmp = null; req(); toast('Das ist genau der jetzige Kurs. Wähle einen höheren oder niedrigeren.'); return; } const a = { id: uid(), s: x.s, o: '>', v: d.p }; setAlarm(a, d.p); S.al.push(a); n = { k: 'al', p: a.v, ref: a }; } else D().push(d);
      const k = save(); tmp = null; tool = null; mode = ''; bar(); select(n); read(); toast(k ? d.k === 'al' ? `Alarm bei ${fp(d.p)} gespeichert` : 'Zum Anpassen an den Punkten ziehen' : FULL);
    };
    o.onpointercancel = e => { P.delete(e.pointerId); if (!P.size) two = null; s = null; tmp = null; req(); };
    H.onpointerdown = e => { if (e.button) return; const h = e.target.closest('[data-h]'); if (!h || !sel) return; e.preventDefault(); H.setPointerCapture(e.pointerId); g = { h: h.dataset.h, st: at_(e, false), a: sel.a && [...sel.a], b: sel.b && [...sel.b] }; };
    H.onpointermove = e => {
      if (!g || !sel) return; const q = at_(e, g.h !== 'm');
      if (g.h === 'p') { sel.p = q[1]; if (sel.ref) setAlarm(sel.ref, q[1]); } else if (g.h === 'm') { const dt = Math.abs(ti(ms(q[0])) - ti(ms(g.st[0]))) < .5 ? 0 : ms(q[0]) - ms(g.st[0]), dp = q[1] - g.st[1]; for (const k of ['a', 'b']) sel[k] = [iso(ms(g[k][0]) + dt), +Math.max(g[k][1] + dp, 10 ** -dg).toPrecision(7)]; } else if (sel.k === 'fib' ? q[0] !== sel[g.h === 'a' ? 'b' : 'a'][0] : g.h === 'a' ? q[0] < sel.b[0] : q[0] > sel.a[0]) sel[g.h] = [q[0], q[1]];
      req();
    };
    H.onpointerup = H.onpointercancel = () => { if (g) { g = null; save(); tabs(); } };
  }
  function hit(px_, py) {
    const seg_ = (x1, y1, x2, y2) => { const l = (x2 - x1) ** 2 + (y2 - y1) ** 2, t = l ? clamp(((px_ - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l, 0, 1) : 0; return Math.hypot(px_ - x1 - t * (x2 - x1), py - y1 - t * (y2 - y1)); };
    return items().filter(d => d.k !== 'buy').map(d => [d.k === 'trend' || d.k === 'fib' ? Math.min(seg_(X(d.a[0]), Y(d.a[1]), X(d.b[0]), Y(d.b[1])), ...(d.k === 'fib' && px_ > Math.min(X(d.a[0]), X(d.b[0])) ? FIB.map(q => Math.abs(py - Y(d.b[1] + (d.a[1] - d.b[1]) * q))) : [])) : Math.abs(py - Y(d.p)), d]).filter(q => q[0] < (touch ? 16 : 8)).sort((a, b) => a[0] - b[0])[0]?.[1];
  }

  // ---- Aufbau des Charts
  // Automatisch: Tage, bei großem Ausschnitt Wochen, bei Jahrzehnten Monate
  const autoTf = d => d < 800 ? 'D' : d < 4600 ? 'W' : 'M', lastT = () => ms(raw.at(-1).t), all = () => old.length ? [...old, ...raw] : raw;
  const wanted = () => S.itv === 'A' ? autoTf((lastT() - Math.max(ms(all()[0].t), S.range === 'Max' ? -Infinity : ms(C.startOf(raw.at(-1).t, S.range)))) / 864e5) : S.itv;
  // Nach dem Zoomen oder Schieben passt sich die Kerzendauer an, sobald kein Finger mehr auf dem Chart liegt.
  function adapt() {
    if (dead || !api || S.itv !== 'A' || tool || sel || $('#sheet').open) return; if (down) { fire = setTimeout(adapt, 250); return; }
    const g = api.timeScale().getVisibleLogicalRange(); if (!g) return; const from = tv(g.from), d = (tv(g.to) - from) / 864e5, far = old.length && from < ms(raw[0].t) - 5 * 864e5; let n = tf;
    if (tf === 'D' && (d > 1000 || far)) n = 'W'; else if (tf === 'W') n = d > 5600 ? 'M' : d < 550 && from >= ms(raw[0].t) ? 'D' : 'W'; else if (tf === 'M' && d < 3300) n = d < 550 && from >= ms(raw[0].t) ? 'D' : 'W';
    if (n !== tf) build(keepView, n);
  }
  function build(view, to) {
    clearTimeout(fire); api?.remove(); api = null; $('#chart').innerHTML = ''; tf = to || wanted(); r = tf === 'D' ? raw : C.resample(tf === 'W' ? [...old, ...C.resample(raw, 'W')] : all(), tf); T = r.map(q => ms(q.t)); step = r.length > 1 ? (T.at(-1) - T[0]) / (T.length - 1) : 864e5; liveLine = null;
    evs = new Map(); if (S.ev) { const add = (d, e) => { if (d < r[0].t) return; const i = Math.floor(ti(ms(d))); if (i < r.length) evs.set(i, [...(evs.get(i) || []), e]); }; for (const [d, a] of x.dv || []) add(d, ['D', `Dividende ${num(a, x)} ${cu(x.cur)}`]); for (const p of S.pos) if (p.s === x.s && p.d) add(p.d, ['K', `Kauf: ${plain(+p.n.toFixed(4))} Stück`]); evs = new Map([...evs].sort((a, b) => a[0] - b[0])); }
    L = []; cs = []; pinned = null; sel = null; dg = digits(r.at(-1).c, x);
    const floor = r.every(q => q.l >= 0), c = r.map(q => q.c), up = css('up'), dn = css('down'), pct = CC.length > 0, pf = { type: 'custom', minMove: 10 ** -dg, formatter: q => q < 0 && floor ? '' : N[dg].format(q) };
    api = LC.createChart($('#chart'), { autoSize: true, layout: { background: { color: css('bg') }, textColor: css('mute'), fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, panes: { separatorColor: css('line'), separatorHoverColor: css('wash') } }, grid: { vertLines: { visible: false }, horzLines: { color: css('line') } }, rightPriceScale: { borderVisible: false, minimumWidth: 58 }, timeScale: { borderColor: css('line'), rightOffset: 4, minBarSpacing: .1, lockVisibleTimeRangeOnResize: true }, crosshair: { mode: 1, vertLine: { color: css('mute'), labelBackgroundColor: css('mute') }, horzLine: { color: css('mute'), labelBackgroundColor: css('mute') } }, trackingMode: { exitMode: 0 }, kineticScroll: { touch: true, mouse: false }, localization: { priceFormatter: q => q < 0 && floor && !S.ind.macd && !focus?.ind?.macd ? '' : n2(q), percentageFormatter: q => ps(q / 100), locale: 'de-DE', dateFormat: 'dd.MM.yyyy' } });
    const ln = (d, color, pane = 0, o = {}) => { const s = api.addSeries(LC.LineSeries, { color, lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, ...(pane ? {} : { priceFormat: pf }), ...o }, pane); s.setData(r.map((q, i) => ok(d[i]) ? { time: q.t, value: d[i] } : { time: q.t })); return s; };
    const Ty = pct ? 'line' : S.type; main = Ty === 'candle' ? api.addSeries(LC.CandlestickSeries, { upColor: up, downColor: dn, wickUpColor: up, wickDownColor: dn, borderVisible: false, priceFormat: pf }) : Ty === 'bar' ? api.addSeries(LC.BarSeries, { upColor: up, downColor: dn, thinBars: false, priceFormat: pf }) : Ty === 'line' ? api.addSeries(LC.LineSeries, { color: css('ink'), lineWidth: 2, priceFormat: pf }) : api.addSeries(LC.AreaSeries, { lineColor: css('c1'), lineWidth: 2, topColor: fade(css('c1'), .25), bottomColor: fade(css('c1'), 0), priceFormat: pf });
    main.setData(r.map(q => Ty === 'candle' || Ty === 'bar' ? { time: q.t, open: q.o, high: q.h, low: q.l, close: q.c } : { time: q.t, value: q.c }));
    const I = pct ? {} : { ...S.ind, ...focus?.ind }, vol = I.vol && r.some(q => q.v > 0); main.priceScale().applyOptions({ mode: pct ? 2 : S.log ? 1 : 0, scaleMargins: { top: .08, bottom: vol ? .2 : .06 } });
    if (pct) cs.push({ x, col: 'ink', d: c }); CC.forEach((s, n) => { const q = cmp[n], d = r.map(b => { const end = tf === 'D' ? b.t : null, i = C.atOrBefore(q, end || last(b.t)); return i < 0 ? null : q[i].c; }), col = ['c3', 'c6', 'c5'][n]; ln(d, css(col), 0, { priceFormat: { type: 'price', minMove: .0001, precision: 4 }, lastValueVisible: true }); cs.push({ x: BY.get(s), col, d }); });
    const N_ = k => focus?.ind?.[k] ? START.len[k] : S.len[k]; // ein Signal zeigt immer die Längen, mit denen es berechnet ist
    for (const k of ['sma20', 'sma50', 'sma200']) if (I[k]) { const n = N_(k), d = C.sma(c, n); ln(d, css(IND[k][1])); L.push(['SMA ' + n, IND[k][1], d, fp]); }
    if (I.ema20) { const n = N_('ema20'), d = C.ema(c, n); ln(d, css('c5')); L.push(['EMA ' + n, 'c5', d, fp]); }
    if (I.boll) { const b = C.boll(c, N_('boll')); ln(b.up, css('c3'), 0, { lineWidth: 1 }); ln(b.lo, css('c3'), 0, { lineWidth: 1 }); L.push(['Bollinger', 'c3', b.up.map((q, i) => [b.lo[i], q]), q => q && ok(q[0]) ? `${fp(q[0])} bis ${fp(q[1])}` : no]); }
    if (vol) { const s = api.addSeries(LC.HistogramSeries, { priceScaleId: 'vol', priceFormat: { type: 'volume' }, priceLineVisible: false, lastValueVisible: false }); s.setData(r.map(q => ({ time: q.t, value: q.v, color: fade(q.c >= q.o ? up : dn, .35) }))); s.priceScale().applyOptions({ scaleMargins: { top: .84, bottom: 0 } }); L.push(['Volumen', '', r.map(q => q.v || null), q => ok(q) ? money(q) : no]); }
    if (x.live) liveLine = main.createPriceLine({ price: x.live.v, color: css('act'), lineWidth: 1, lineStyle: 1, axisLabelVisible: true, title: 'Live' });
    let pane = 1;
    if (I.rsi) { const n = N_('rsi'), d = C.rsi(c, n), s = ln(d, css('c1'), pane++, { autoscaleInfoProvider: () => ({ priceRange: { minValue: 10, maxValue: 90 } }) }); for (const p of [70, 30]) s.createPriceLine({ price: p, color: css('mute'), lineWidth: 1, lineStyle: 2, axisLabelVisible: false, title: '' + p }); L.push([n === 14 ? 'RSI' : 'RSI ' + n, 'c1', d, n1, pane - 1]); }
    if (I.macd) { const m = C.macd(c), h = api.addSeries(LC.HistogramSeries, { priceLineVisible: false, lastValueVisible: false }, pane); h.setData(r.map((q, i) => ok(m.hist[i]) ? { time: q.t, value: m.hist[i], color: fade(m.hist[i] >= 0 ? up : dn, .5) } : { time: q.t })); ln(m.macd, css('c1'), pane); ln(m.signal, css('c2'), pane); L.push(['MACD', 'c1', m.macd, q => num(q), pane], ['Signal', 'c2', m.signal, q => num(q), pane]); }
    api.panes().forEach((p, i) => { p.setStretchFactor(i ? 1 : 3.6); if (i) api.priceScale('right', i).applyOptions({ mode: 0 }); });
    main.attachPrimitive({ attached: p => { req = p.requestUpdate; }, detached: () => { req = () => {}; }, updateAllViews() {}, paneViews: () => [{ zOrder: () => 'top', renderer: () => ({ draw: t => t.useMediaCoordinateSpace(q => draw(q.context, q.mediaSize.width, q.mediaSize.height)) }) }] });
    api.subscribeCrosshairMove(e => { if (tool || dead) return; const i = e.time && e.sourceEvent ? idx(e.time) : null; if (i !== null) { pinned = null; read(i); } else if (!e.time) { read(); } });
    api.subscribeClick(e => {
      if (tool || !e.point || performance.now() - moved < 250) return; const h = !e.paneIndex && hit(e.point.x, e.point.y); if (h) return select(h); if (sel) return select(null);
      if (touch && e.time) { const i = idx(e.time); pin(pinned !== null && Math.abs(pinned - i) < 2 ? null : i); }
    });
    api.subscribeDblClick(() => { if (!tool) { select(null); zoom(); } });
    let wait = 0; api.timeScale().subscribeVisibleLogicalRangeChange(g => { if (!g || dead) return; moved = performance.now(); keepView = { s: x.s, from: tv(g.from), to: tv(g.to), auto }; if (pinned !== null) pin(null); clearTimeout(fire); fire = setTimeout(adapt, 280); cancelAnimationFrame(wait); wait = requestAnimationFrame(() => { if (dead) return; const z = api.timeScale().getVisibleLogicalRange(); if (auto && z && Math.abs(z.from - auto[0]) + Math.abs(z.to - auto[1]) > 1.5) { auto = null; marks(); } el('now').hidden = z.to > r.length - 2; if (!tool) read(); }); });
    if (view) { auto = view.auto && [ti(view.from), ti(view.to)]; api.timeScale().setVisibleLogicalRange({ from: ti(view.from), to: ti(view.to) }); marks(); } else zoom(); read();
  }
  const last = t => { const d = new Date(t + 'T00:00:00Z'); if (tf === 'W') d.setUTCDate(d.getUTCDate() + 6 - (d.getUTCDay() + 6) % 7); else { d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); } return d.toISOString().slice(0, 10); };
  const marks = () => el('g').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !!auto && b.dataset.g === S.range));
  function zoom() { const i = C.atOrBefore(r, C.startOf(r.at(-1).t, S.range)); auto = [Math.max(0, i) + .01, r.length + 1.5]; api.priceScale('right').applyOptions({ autoScale: true }); api.timeScale().setVisibleLogicalRange({ from: auto[0], to: auto[1] }); marks(); }
  const again = () => { if (focus) focus.ind = null; return build(keepView?.s === x.s ? keepView : null, S.itv === 'A' ? tf : null); };

  // ---- Einstellungen, jede Änderung sofort im Chart sichtbar
  function look() {
    sheet('Ansicht', `<h3>Darstellung</h3>${seg('y-t', [['candle', 'Kerzen'], ['bar', 'Balken'], ['line', 'Linie'], ['area', 'Fläche']], S.type, '')}<h3>Eine Kerze steht für</h3>${seg('y-i', [['A', 'Automatisch'], ['D', 'Tag'], ['W', 'Woche'], ['M', 'Monat']], S.itv, '')}<p class="note">Automatisch wechselt beim Zoomen zwischen Tagen, Wochen und Monaten. Tageskurse gibt es für fünf Jahre, davor Wochenkurse.</p><label class="chk" for="y-l"><input type="checkbox" id="y-l" ${S.log ? 'checked' : ''}><span><b>Logarithmische Achse</b><small>Gleiche Prozentschritte sind gleich hoch. Im Vergleich gilt immer Prozent.</small></span></label><label class="chk" for="y-e"><input type="checkbox" id="y-e" ${S.ev ? 'checked' : ''}><span><b>Dividenden und Käufe markieren</b><small>D steht für den Ex-Tag, K für deinen Kauf</small></span></label><div class="g"><button class="btn" id="y-b" hidden>Bild teilen</button><button class="btn" id="y-h">Gesten erklären</button></div>`, b => {
      b.onclick = e => { const q = e.target.closest('button'); if (!q) return; const g = q.closest('.g'); if (g) { S[g.id === 'y-t' ? 'type' : 'itv'] = q.dataset.v; save(); if (g.id === 'y-i' && S.itv === 'A' && keepView) tf = autoTf((keepView.to - keepView.from) / 864e5); g.querySelectorAll('button').forEach(z => z.setAttribute('aria-pressed', z === q)); again(); } if (q.id === 'y-h') { shut(); tips(); } };
      b.onchange = e => { S[e.target.id === 'y-e' ? 'ev' : 'log'] = e.target.checked; save(); again(); };
      // Das Bild entsteht vorab, weil iOS das Teilen-Menü nur direkt nach dem Antippen erlaubt.
      const c = document.createElement('canvas'), i = api.takeScreenshot(true, false), k = i.width / $('#chart').clientWidth, g = c.getContext('2d'); c.width = i.width; c.height = i.height + 46 * k; g.fillStyle = css('bg'); g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 46 * k); g.fillStyle = css('ink'); g.font = `600 ${16 * k}px system-ui`; g.fillText(`${x.n}  ${num(price(x), x)}${unit(x) ? ' ' + unit(x) : ''}`, 14 * k, 21 * k); g.fillStyle = css('mute'); g.font = `${12 * k}px system-ui`; g.fillText(el('r').querySelector('b')?.textContent || '', 14 * k, 38 * k);
      c.toBlob(z => { const q = b.querySelector('#y-b'); if (!z || !q) return; const f = new File([z], `${short(x)}-${LAST}.png`, { type: 'image/png' }); q.hidden = false; q.addEventListener('click', async ev => { ev.stopPropagation(); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* abgebrochen */ } } else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } }); });
    });
  }
  function inds() {
    sheet('Indikatoren', `<p class="note">Die Zahl rechts ist die Länge in Kerzen. Du kannst sie frei wählen.</p>${Object.entries(IND).map(([k, q]) => `<div class="il"><label class="chk" for="i-${k}"><input type="checkbox" id="i-${k}" ${S.ind[k] ? 'checked' : ''}><span><b>${q[0]}</b><small>${q[2]}</small></span></label>${START.len[k] ? `<input id="n-${k}" inputmode="numeric" value="${S.len[k]}" aria-label="Länge von ${q[0]}">` : ''}</div>`).join('')}<div class="g sfl"><button type="button" class="btn" id="i-0">Standardlängen</button></div>`, b => {
      b.onchange = e => { const [t, k] = e.target.id.split('-'); if (t === 'i') S.ind[k] = e.target.checked ? 1 : 0; else { const n = parse(e.target.value); S.len[k] = n === null ? START.len[k] : clamp(Math.round(n), 2, 400); e.target.value = S.len[k]; } save(); again(); };
      b.onclick = e => { if (e.target.id === 'i-0') { S.len = { ...START.len }; save(); again(); inds(); } };
    });
  }
  const addCmp = () => pickSheet('Im Chart vergleichen mit', q => q !== x && !CC.includes(q.s), s => { CC.push(s); render(true); });
  function comp() { if (!CC.length) return addCmp(); sheet('Vergleich im Chart', `<p class="note">Alle Linien starten am linken Rand bei 0 %, jüngere Werte an ihrem ersten Kurs. Kerzen und Indikatoren sind so lange ausgeblendet.</p>${CC.map(s => `<div class="r"><span class="pl">${esc(BY.get(s).n)}</span><button class="ib" data-r="${esc(s)}" aria-label="${esc(BY.get(s).n)} entfernen">${svg(CI.x)}</button></div>`).join('')}<div class="g">${CC.length < 3 ? '<button class="btn pri" id="v-a">Weiteren Wert hinzufügen</button>' : ''}<button class="btn" id="v-0">Vergleich beenden</button></div>`, b => { b.onclick = e => { const q = e.target.closest('button'); if (!q) return; if (q.id === 'v-a') return addCmp(); CC = q.id === 'v-0' ? [] : CC.filter(s => s !== q.dataset.r); shut(); render(true); }; }); }
  function tips() { sheet('So bedienst du den Chart', `<dl class="tips"><div><dt>Verschieben</dt><dd>${touch ? 'Mit einem Finger ziehen' : 'Mit der Maus ziehen'}</dd></div><div><dt>Zoomen</dt><dd>${touch ? 'Zwei Finger auseinander oder zusammen' : 'Mausrad drehen'}</dd></div><div><dt>Werte ablesen</dt><dd>${touch ? 'Kerze antippen, oder Finger halten und bewegen' : 'Maus über den Chart bewegen'}</dd></div><div><dt>Höhe strecken</dt><dd>Rechts an den Kursen nach oben oder unten ziehen</dd></div><div><dt>Beim Zeichnen zoomen</dt><dd>${touch ? 'Mit zwei Fingern, einer zeichnet' : 'Zuerst zoomen, dann zeichnen'}</dd></div><div><dt>Zurücksetzen</dt><dd>Doppelt ${touch ? 'tippen' : 'klicken'}</dd></div><div><dt>Zeichnung ändern</dt><dd>Antippen, dann an den Punkten ziehen oder löschen</dd></div></dl><button class="btn pri" id="tp">Verstanden</button>`, b => { b.querySelector('#tp').onclick = shut; }); if (!S.tip) { S.tip = true; save(); } }

  // ---- Knöpfe
  const close = () => { if (history.state?.von) history.back(); else { ahead = true; location.replace(href(x.s)); } };
  v.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'c-x') return close();
    if (b.id === 'c-n') return pickSheet('Chart für', q => q !== x, s => { ahead = true; location.replace(href(s, 'chart')); });
    if (!api) return;
    if (b.dataset.g) { S.range = b.dataset.g; save(); pin(null); if (wanted() !== tf) build(); else zoom(); return; }
    if (b.id === 'c-now') { const g = api.timeScale().getVisibleLogicalRange(), n = g.to - g.from; api.priceScale('right').applyOptions({ autoScale: true }); api.timeScale().setVisibleLogicalRange({ from: r.length + 1.5 - n, to: r.length + 1.5 }); return; }
    if (b.dataset.s === 'ext') { if (sel.ext) delete sel.ext; else sel.ext = 1; save(); select(sel); return; } if (b.dataset.s) { b.dataset.s === 'del' ? remove(sel) : select(null); return; }
    const t = b.dataset.t; if (!t) return; if (t === 'look') look(); if (t === 'ind') inds(); if (t === 'cmp') comp();
    if (t === 'mess') setTool(tool === 'mess' ? null : 'mess'); if (t === 'draw') { mode = 'draw'; setTool('trend'); } if (t === 'ok') { mode = ''; setTool(null); } if (TOOL_HINT[t] && t !== 'mess') setTool(t);
  };
  const keys = e => { if (e.key !== 'Escape' && e.key !== 'Delete' && e.key !== 'Backspace' || $('#sheet').open || typing()) return; if (e.key !== 'Escape') { if (sel) remove(sel); return; } if (tool) { mode = ''; setTool(null); } else if (sel) select(null); else close(); };
  document.addEventListener('keydown', keys); cleanup.push(() => { dead = true; document.removeEventListener('keydown', keys); api?.remove(); api = null; });
  bar(); el('r').innerHTML = '<span>Kurse werden geladen …</span>';
  const cw = v.querySelector('.cw'); // Am linken Rand soll der Chart rutschen und nicht iOS die Seite zurückblättern.
  cw.addEventListener('touchstart', e => { down = e.touches.length; if (e.touches[0].clientX < 28 && e.cancelable) e.preventDefault(); }, { passive: false, capture: true });
  // Zwei Finger: der Ausschnitt folgt den Fingern genau, beim Spreizen wie beim Schieben. Im Zeichenmodus erledigt das die Zeichenfläche.
  let pinch = null; const two = e => { const [a, b] = e.touches, l = $('#chart').getBoundingClientRect().left; return { d: Math.max(20, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)), m: (a.clientX + b.clientX) / 2 - l }; };
  cw.addEventListener('touchstart', e => { if (tool || e.touches.length !== 2 || !api) return; e.stopPropagation(); if (e.cancelable) e.preventDefault(); const q = two(e), g = api.timeScale().getVisibleLogicalRange(), w = api.timeScale().width(), n = g.to - g.from; pinch = { d: q.d, n, w, at: g.from + n * q.m / w }; }, { passive: false, capture: true });
  cw.addEventListener('touchmove', e => { if (!pinch) return; e.stopPropagation(); if (e.cancelable) e.preventDefault(); if (e.touches.length !== 2) return; const q = two(e), n = clamp(pinch.n * pinch.d / q.d, 8, Math.max(r.length * 1.5, 60)), f = pinch.at - n * q.m / pinch.w; api.timeScale().setVisibleLogicalRange({ from: f, to: f + n }); }, { passive: false, capture: true });
  for (const n of ['touchend', 'touchcancel']) cw.addEventListener(n, e => { down = e.touches.length; if (!pinch) return; moved = performance.now(); if (!down) pinch = null; }, { passive: true, capture: true });
  WERT.live = () => { if (!x.live || !main || !api) return; if (liveLine) liveLine.applyOptions({ price: x.live.v }); else liveLine = main.createPriceLine({ price: x.live.v, color: css('act'), lineWidth: 1, lineStyle: 1, axisLabelVisible: true, title: 'Live' }); }; cleanup.push(() => { WERT.live = null; clearTimeout(fire); });
  withRows(id, [x.s], async ([a]) => {
    const w = await weeks(x.s), b = await Promise.all(CC.map(async s => { try { const d = await rows(s); return [...before(await weeks(s), d), ...d]; } catch { return null; } })); if (dead) return;
    const lost = CC.filter((_, i) => !b[i]); if (lost.length) toast(`${lost.map(s => BY.get(s).n).join(', ')} konnte nicht geladen werden`); CC = CC.filter((_, i) => b[i]); cmp = b.filter(Boolean); if (lost.length) bar();
    raw = a; old = before(w, a); pointers(); build(keepView?.s === x.s ? keepView : null, focus ? 'D' : null); if (!S.tip) tips();
  }, $('#chart'));
};
