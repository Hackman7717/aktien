// Einzelner Wert: jede Unterebene hat genau eine Aufgabe
VIEW.wert = (v, id) => {
  if (at.sub === 'chart') return WERT.chart(v, at.x, id);
  const x = at.x, on = watched(x.s), inc = S.cmp.includes(x.s);
  v.innerHTML = `${x.k === 'csv' ? '' : `<a class="back" href="#maerkte/${x.k}">‹ ${KL[x.k][0]}</a>`}<div class="top"><div class="ti"><h1>${esc(x.n)}</h1><p class="note">${esc([x.s, KL[x.k][1], x.sec, x.land].filter((q, i, a) => q && a.indexOf(q) === i).join(' · '))}</p></div><div class="pr"><b>${pspan(x)}</b> ${dspan(x)}<p class="note">${x.live ? 'Live über CoinGecko, Tag = 24 Stunden' : 'Schluss ' + day(x.p.date)}</p></div>
  <div class="acts">${star(x, on)}<button data-act="cmp" data-s="${esc(x.s)}" aria-pressed="${inc}">${inc ? 'Im Vergleich' : 'Vergleichen'}</button><button data-act="alarm" data-s="${esc(x.s)}">Alarm</button>${hold(x) ? `<button data-act="pos" data-s="${esc(x.s)}">Ins Depot</button>` : ''}</div></div><div id="w"></div>`;
  WERT[at.sub]($('#w'), x, id);
};
let miniR = '1J';
const hold = x => ok(x.eur) && !['devise', 'zins', 'index'].includes(x.k), WERT = {};
const bench = x => BY.get(x.k === 'csv' || x.s === '^GSPC' ? '^STOXX' : x.k === 'aktie' && !['USA', 'Japan', 'China', 'Taiwan', 'Kanada'].includes(x.land) ? '^STOXX' : '^GSPC');

WERT.uebersicht = (w, x, id) => {
  const p = x.p, m = x.sc.m, pos = clamp((price(x) - p.lo) / (p.hi - p.lo || 1), 0, 1), st = isStock(x), mine = S.pos.filter(q => q.s === x.s), n = S.note[x.s];
  w.innerHTML = `<div class="two wide1"><section><div class="legend" id="mini-l"></div><div class="mini tap" id="mini"></div><div class="rg" id="mini-g" role="group" aria-label="Zeitraum">${['1M', '6M', '1J', '5J', 'Max'].map(q => `<button data-g="${q}" aria-pressed="${q === miniR}">${q}</button>`).join('')}</div><a class="btn pri" href="${href(x.s, 'chart')}">Interaktiven Chart öffnen</a></section>
  <section><h2>Entwicklung</h2>${x.k === 'zins' ? '<p class="note">Relative Veränderung der Rendite, nicht in Prozentpunkten.</p>' : ''}${bars(PER.slice(1).filter(([k]) => ok(p[k])).map(([k, t]) => ({ n: t, v: p[k] })), ps)}</section></div>
  <section><h2>Spanne der letzten 52 Wochen</h2><div class="range"><i style="left:${pos * 100}%"></i></div><div class="ends"><span>Tief ${px(p.lo, x)}</span><span>Hoch ${px(p.hi, x)}</span></div></section>
  ${st ? sec('Note', `<div class="sc1"><a class="big" href="${href(x.s, 'bewertung')}">${n0(x.sc.total)}<small> von 100, ${C.verdict(x.sc.total)}</small></a>${bars(x.sc.cats.filter(c => ok(c.p)).map(c => ({ n: c.n, v: c.p })), n0, 100)}</div>`, `<a href="${href(x.s, 'bewertung')}">So entsteht die Note</a>`) : ''}
  ${sec('Kennzahlen', kv([st && ['Marktwert', money(m.cap, x.cur)], st && ['KGV', m.loss ? 'Verlust' : n1(m.pe), K.pe[3]], st && ['KBV', n1(m.pb), K.pb[3]], (st || ok(m.dy)) && [st ? 'Dividendenrendite' : 'Ausschüttungsrendite', p1(m.dy), K.dy[3]], st && ['Eigenkapitalrendite', p1(m.roe), K.roe[3]], st && ['Umsatzwachstum pro Jahr', ps(m.gr), K.gr[3]], ['Volatilität 1 Jahr', p1(p.vol), K.vol[3]], ok(m.r200) && ['Abstand zur 200-Tage-Linie', chg(m.r200), K.r200[3]]]))}
  ${mine.length ? sec('In deinem Depot', posGroup(mine), '<a href="#depot/positionen">Zum Depot</a>') : ''}
  ${n && (n.t || n.r) ? sec('Dein Urteil', `<p>${'★'.repeat(n.r || 0)} ${esc(n.t)}</p>`, `<a href="${href(x.s, 'notizen')}">Bearbeiten</a>`) : ''}
  ${sec(st ? 'Ähnliche Aktien' : 'Ähnliche Werte', ALL.filter(q => q !== x && q.k === x.k && q.sec === x.sec).sort((a, b) => (b.sc.m.cap || 0) * (b.eur || 0) - (a.sc.m.cap || 0) * (a.eur || 0)).slice(0, 5).map(q => row(q)).join('') || empty('Keine weiteren Werte in dieser Gruppe.'))}`;
  let c = null, turn = 0; const mini = () => withRows(id, [x.s], async ([r]) => {
    const n = ++turn, q = miniR === 'Max' ? [...before(await weeks(x.s), r), ...C.resample(r, 'W')] : r.slice(Math.max(0, C.atOrBefore(r, C.startOf(r.at(-1).t, miniR)))); if (!alive(id) || n !== turn) return;
    const old = c; c = null; if (old) { cleanup = cleanup.filter(f => f.c !== old); old.remove(); } $('#mini').innerHTML = '';
    c = lineChart($('#mini'), [{ n: ps(q.at(-1).c / q[0].c - 1) + ' · Kurs', c: 'c1', area: true, d: q.map(b => ({ t: b.t, v: b.c })) }], z => num(z, x), { legend: $('#mini-l') }); c.subscribeClick(() => goTo(href(x.s, 'chart')));
  }, $('#mini'));
  mini(); $('#mini-g').onclick = e => { const b = e.target.closest('button'); if (!b) return; miniR = b.dataset.g; $$('#mini-g button').forEach(q => q.setAttribute('aria-pressed', q === b)); mini(); };
};

// ---------- Signale
const SIG = {
  lang: ['Langfristiger Trend', v => `Kurs ${ps(Math.abs(v)).replace('+', '')} ${v >= 0 ? 'über' : 'unter'} der 200-Tage-Linie`], mittel: ['Mittelfristiger Trend', v => `Kurs ${ps(Math.abs(v)).replace('+', '')} ${v >= 0 ? 'über' : 'unter'} der 50-Tage-Linie`],
  kreuz: ['Lage der Durchschnitte', (v, q) => `50-Tage-Linie ${v >= 0 ? 'über' : 'unter'} der 200-Tage-Linie${q.t ? ` seit ${day(q.t)}` : ''}`], macd: ['MACD', (v, q) => `${v > 0 ? 'Über' : 'Unter'} der Signallinie, Abstand ${Math.abs(v) > Math.abs(v - q.d) ? 'wächst' : 'schrumpft'}`],
  m3: ['Schwung über 3 Monate', v => `Kurs ${ps(v)}`], spanne: ['Lage in der 52-Wochen-Spanne', v => `Bei ${P[0].format(v)} zwischen Tief (0 %) und Hoch (100 %)`], rsi: ['RSI', v => `${n0(v)}: ${v >= 70 ? 'überkauft, Rücksetzer werden wahrscheinlicher' : v <= 30 ? 'überverkauft, Erholungen werden wahrscheinlicher' : 'im normalen Bereich'}`]
};
// Welche Linien der Chart zeigt, wenn man von einem Signal dorthin springt
const SIGI = { lang: { sma200: 1 }, mittel: { sma50: 1 }, kreuz: { sma50: 1, sma200: 1 }, macd: { macd: 1 }, rsi: { rsi: 1 } };
WERT.signale = (w, x, id) => { w.innerHTML = '<p class="note">Wird berechnet …</p>'; withRows(id, [x.s], ([r]) => {
  const q = C.signals(r), u = q.filter(s => s.s > 0).length, d = q.filter(s => s.s < 0).length, z = q.filter(s => s.k !== 'rsi').length, o = r.length > 260 ? C.signals(r.slice(0, -21)).filter(s => s.s > 0).length : null;
  w.innerHTML = q.length < 3 ? empty('Für Signale reicht die Kurshistorie nicht aus.') : `<section><p class="lead">${u > d ? `${u} von ${z} Signalen sprechen für einen Aufwärtstrend` : d > u ? `${d} von ${z} Signalen sprechen für einen Abwärtstrend` : 'Die Signale sind ausgeglichen'}</p>${o === null ? '' : `<p class="note">Vor einem Monat zeigten ${o} aufwärts, heute ${u}.</p>`}<div class="split" role="img" aria-label="${u} aufwärts, ${z - u - d} neutral, ${d} abwärts"><i class="u" style="flex:${u}"></i><i style="flex:${z - u - d}"></i><i class="d" style="flex:${d}"></i></div></section>
  <section>${q.map(s => `<div class="sig"><span class="${s.s > 0 ? 'up' : s.s < 0 ? 'down' : ''}">${s.k === 'rsi' ? 'Hinweis' : s.s > 0 ? '▲ Aufwärts' : s.s < 0 ? '▼ Abwärts' : '● Neutral'}</span><div><b>${SIG[s.k][0]}</b><small>${SIG[s.k][1](s.v, s)}</small></div>${SIGI[s.k] ? `<a href="${href(x.s, 'chart')}" data-k="${s.k}" aria-label="${SIG[s.k][0]} im Chart zeigen">Zeigen</a>` : ''}</div>`).join('')}</section><p class="note">Berechnet aus Tageskursen bis ${day(r.at(-1).t)}. Technische Signale beschreiben die Vergangenheit und sagen die Zukunft nicht zuverlässig voraus.</p><a class="btn" href="${href(x.s, 'chart')}">Im Chart ansehen</a>`;
  w.onclick = e => { const a = e.target.closest('a[data-k]'); if (!a) return; const s = q.find(z => z.k === a.dataset.k); FOCUS = { s: x.s, ind: SIGI[s.k], t: s.t || null, n: s.k === 'kreuz' ? 'Kreuzung' : '' }; };
}, w); };
// Die Note in Sätzen: stärkster und schwächster Teil, jeweils mit der Kennzahl, die am meisten beiträgt
function words(r) {
  const c = r.cats.filter(q => ok(q.p)).sort((a, b) => b.p - a.p); if (c.length < 2) return ''; const hi = c[0], lo = c.at(-1), it = (q, s) => [...q.items].filter(i => ok(i.p) && (i.k !== 'pe' || !r.m.loss)).sort((a, b) => s * (a.p - b.p))[0], say = (q, s) => { const i = it(q, s); return i ? `, vor allem ${K[i.k][0]} mit ${K[i.k][1](i.v)} (Mitte aller Aktien: ${K[i.k][1](MED[i.k])})` : ''; };
  return `<p class="words">Am stärksten ist <b>${hi.n}</b>${say(hi, -1)}. Am schwächsten ist <b>${lo.n}</b>${say(lo, 1)}. Die Note vergleicht Zahlen von heute und ist keine Prognose.</p>`;
}

// ---------- Bewertung
let openCat = new Set(['wert']);
WERT.bewertung = (w, x) => {
  const r = x.sc, all = ALL.filter(q => ok(q.sc.total)).sort((a, b) => b.sc.total - a.sc.total), peer = all.filter(q => q.sec === x.sec), f = x.f;
  const why = x.cap ? 'Der Konzern hat eine eigene Finanzierungsbank, deshalb fehlen Schulden- und Cashflow-Kennzahlen.' : x.nodebt ? 'Die Schulden laufen über die Konzernmutter und fehlen in der Quelle, deshalb gibt es keine Schuldenkennzahlen.' : x.fin ? 'Bei Finanzwerten fehlen Umsatz-, Schulden- und Cashflow-Kennzahlen, weil sie dort nicht vergleichbar sind.' : '';
  w.innerHTML = `<div class="sc"><div><div class="big">${n0(r.total)}<small> von 100</small></div><p class="lead">${C.verdict(r.total)}</p><p class="note">Platz ${all.indexOf(x) + 1} von ${all.length} Aktien, Platz ${peer.indexOf(x) + 1} von ${peer.length} in ${esc(x.sec)}. Abschlussdaten bis ${day(f.asof)}. ${why}</p>${words(r)}</div><div>${r.cats.map(c => `<details data-k="${c.k}"${openCat.has(c.k) ? ' open' : ''}><summary><b>${c.n}<span>${c.q}</span></b><div class="m"><i style="width:${c.p ?? 0}%"></i></div><em>${n0(c.p)}</em></summary><div class="scroll"><table><tr><th>Kennzahl</th><th>Wert</th><th>Median</th><th class="wide">0 bis 100 Punkte</th><th>Punkte</th></tr>${c.items.map(i => { const k = K[i.k]; return `<tr><td>${info(k[0], k[3])}</td><td>${i.k === 'pe' && r.m.loss ? 'Verlust' : k[1](i.v)}</td><td>${k[1](MED[i.k])}</td><td class="wide">${k[1](i.a)} bis ${k[1](i.b)}</td><td>${n0(i.p)}</td></tr>`; }).join('')}</table></div></details>`).join('')}</div></div>
  ${sec('Was dir wichtig ist', `<p class="note">Die Gewichte gelten für alle Aktien und ändern auch die Reihenfolge im Screener.</p><div class="wg">${C.CATS.map(c => `<label for="w-${c.k}">${c.n} <output>${S.w[c.k] ?? 20}</output><input id="w-${c.k}" type="range" min="0" max="50" step="5" value="${S.w[c.k] ?? 20}"></label>`).join('')}</div>`, Object.keys(S.w).length ? '<button id="w-reset">Zurücksetzen</button>' : '')}`;
  w.querySelectorAll('details').forEach(d => d.ontoggle = () => d.open ? openCat.add(d.dataset.k) : openCat.delete(d.dataset.k));
  w.querySelectorAll('input').forEach(i => { i.oninput = () => { i.previousElementSibling.textContent = i.value; }; i.onchange = () => { S.w[i.id.slice(2)] = +i.value; save(); rescore(); render(true); $('#' + i.id)?.focus(); }; });
  if ($('#w-reset')) $('#w-reset').onclick = () => { S.w = {}; save(); rescore(); render(true); };
};

// ---------- Fairer Wert
const dcfOk = x => !x.fin && !x.cap && !x.nodebt && ok(x.sc.m.nd), round = (v, s) => Math.round(v / s) * s;
function defaults(x) {
  const m = x.sc.m, f = x.f, a = [...(f.y || []).slice(-3).map(y => y.fcf), f.t.fcf].filter(ok), avg = a.length ? C.mean(a) : 0, can = dcfOk(x) && avg > 0;
  return { base: can ? 'fcf' : 'eps', fcf: can ? +(avg / 1e9).toPrecision(4) : 0, eps: ok(m.eps) ? +m.eps.toFixed(2) : 0, g: +clamp(round((m.gr ?? .04) * 100, .5), 0, 15).toFixed(1), r: 9, tg: 2, pe: clamp(Math.round(MED.pe || 18), 10, 25) };
}
WERT.wert = (w, x) => {
  const f = x.f, v = { ...defaults(x), ...(S.val[x.s] || {}) }, isF = v.base === 'fcf' && dcfOk(x), nd = x.sc.m.nd || 0, P0 = x.p.last;
  const calc = (g, r) => isF ? C.dcf({ fcf: v.fcf * 1e9, nd, sh: f.sh, g, r, tg: v.tg / 100 }) : C.epsValue({ eps: v.eps, g, r, pe: v.pe });
  const FL = isF ? [['fcf', `Free Cashflow (Mrd. ${cu(x.cur)})`], ['g', 'Wachstum Jahr 1 bis 5 (%)'], ['r', 'Geforderte Rendite (%)'], ['tg', 'Wachstum danach ewig (%)']] : [['eps', `Gewinn je Aktie (${cu(x.cur)})`], ['g', 'Gewinnwachstum pro Jahr (%)'], ['pe', 'KGV in 5 Jahren'], ['r', 'Geforderte Rendite (%)']];
  w.innerHTML = `<p class="note">Du gibst Annahmen vor, die App rechnet daraus einen fairen Wert je Aktie.${S.val[x.s] ? '' : ' Noch stehen hier Standardannahmen der App. Passe sie an, denn kleine Änderungen verschieben das Ergebnis stark.'}</p><div class="bar">${dcfOk(x) ? seg('f-base', [['fcf', 'Free Cashflow (DCF)'], ['eps', 'Gewinn je Aktie']], v.base) : ''}${S.val[x.s] ? '<button id="f-reset">Annahmen zurücksetzen</button>' : ''}</div><div class="fields">${FL.map(([k, n]) => field('f-' + k, n, v[k])).join('')}</div><div id="f-out"></div>`;
  const out = () => {
    const val = calc(v.g / 100, v.r / 100), up = ok(val) ? val / P0 - 1 : null, im = C.implied(g => calc(g, v.r / 100), P0), G = [-4, -2, 0, 2, 4].map(d => v.g + d), R = [-1, 0, 1].map(d => v.r + d);
    $('#f-out').innerHTML = !ok(val) ? `<p>${isF && v.tg >= v.r ? 'Die geforderte Rendite muss über dem ewigen Wachstum liegen.' : 'Mit einem negativen oder fehlenden Ausgangswert lässt sich kein fairer Wert rechnen. Trage einen normalisierten Wert ein.'}</p>` : `<div class="res"><div><span>Fairer Wert je Aktie</span><b>${px(val, x)}</b></div><div><span>Gegenüber dem Kurs von ${px(P0, x)}</span><b>${chg(up)}</b></div><div><span>Im Kurs steckt ein Wachstum von</span><b>${ok(im) ? p1(im) + ' pro Jahr' : no}</b></div></div>
    <h2>Wenn deine Annahmen nicht genau stimmen</h2><div class="scroll"><table><tr><th>Geforderte Rendite</th>${G.map(g => `<th>${n1(g)} % Wachstum</th>`).join('')}</tr>${R.map(r => `<tr><td>${n1(r)} %</td>${G.map(g => { const q = calc(g / 100, r / 100); return `<td class="${g === v.g && r === v.r ? 'best' : ''}">${ok(q) ? num(q, x) + ' ' + chg(q / P0 - 1, z => `(${PS[0].format(z)})`) : no}</td>`; }).join('')}</tr>`).join('')}</table></div>
    <p class="note">${isF ? `Zehn Jahre Free Cashflow plus Restwert, ${nd < 0 ? `zuzüglich ${money(-nd, x.cur)} Nettoguthaben` : `abzüglich ${money(nd, x.cur)} Nettoschulden`}. Startwert ist der Durchschnitt der letzten drei Geschäftsjahre und der letzten 12 Monate.` : 'Gewinn je Aktie in fünf Jahren mal KGV, abgezinst auf heute, ohne Dividenden.'}</p>`;
  };
  out();
  FL.forEach(([k]) => { $('#f-' + k).oninput = e => { const q = parse(e.target.value); if (q === null) return; v[k] = q; S.val[x.s] = v; save(); out(); }; });
  w.onclick = e => { const b = e.target.closest('button'); if (b?.closest('#f-base')) { v.base = b.dataset.v; S.val[x.s] = v; save(); render(true); } if (b?.id === 'f-reset') { delete S.val[x.s]; save(); render(true); } };
};

// ---------- Finanzen
WERT.finanzen = (w, x) => {
  const f = x.f, Y = f.y.slice(-4), m = x.sc.m, yr = y => y.d.slice(0, 4), MQ = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'], qr = y => `${MQ[+y.d.slice(5, 7) - 1]} ${y.d.slice(2, 4)}`, QU = f.q || [];
  const one = (k, n, src = Y, lab = yr) => {
    const a = src.filter(y => ok(y[k])); if (!a.length) return ''; const hi = Math.max(0, ...a.map(y => y[k])), lo = Math.min(0, ...a.map(y => y[k])), R = hi - lo || 1, z = -lo / R * 100, big = Math.max(...a.map(y => Math.abs(y[k]))), [q, u] = big >= 1e12 ? [1e12, 'Bio.'] : big >= 1e9 ? [1e9, 'Mrd.'] : [1e6, 'Mio.'];
    return `<div><h3>${n}</h3><p class="note">in ${u} ${esc(cu(x.cur))}</p><div class="cols">${a.map(y => { const v = y[k], h = Math.abs(v) / R * 100; return `<div><b>${n1(v / q)}</b><div class="z"><i class="${v < 0 ? 'n' : ''}" style="height:${h}%;${v < 0 ? `top:${100 - z}%` : `bottom:${z}%`}"></i></div><span>${lab(y)}</span></div>`; }).join('')}</div></div>`;
  };
  const line = (n, g, fm) => { const v = Y.map(g); return v.some(ok) ? `<tr><td>${n}</td>${v.map(q => `<td>${fm(q)}</td>`).join('')}<td>${fm(g(f.t))}</td></tr>` : ''; }, q = (a, b) => ok(a) && b > 0 ? a / b : null;
  w.innerHTML = `${sec('Geschäftsjahre', `<div class="hsg">${one('rev', 'Umsatz')}${one('ni', 'Gewinn')}${x.fin || x.cap ? '' : one('fcf', 'Free Cashflow')}</div>`)}
  ${QU.length > 2 ? sec('Letzte Quartale', `<p class="note">Quartal bis Ende des genannten Monats. Viele Geschäfte sind saisonal, vergleiche deshalb am besten mit demselben Quartal ein Jahr davor.</p><div class="hsg">${one('rev', 'Umsatz', QU, qr)}${one('ni', 'Gewinn', QU, qr)}${x.fin || x.cap ? '' : one('fcf', 'Free Cashflow', QU, qr)}</div>`) : ''}
  ${sec('Margen und Ergebnis', `<div class="scroll"><table><tr><th></th>${Y.map(y => `<th>${yr(y)}</th>`).join('')}<th>12 Monate</th></tr>${line('Umsatz', y => y.rev, v => money(v))}${line('Operatives Ergebnis', y => y.op, v => money(v))}${line('Gewinn', y => y.ni, v => money(v))}${x.fin ? '' : line('Operative Marge', y => q(y.op, y.rev), p1)}${line('Nettomarge', y => q(y.ni, y.rev), p1)}${x.fin || x.cap ? '' : line('Free-Cashflow-Marge', y => q(y.fcf, y.rev), p1)}</table></div>`)}
  ${sec('Bilanz', kv([['Eigenkapital', money(f.b.eq, x.cur)], ['Bilanzsumme', money(f.b.ta, x.cur)], !x.fin && !x.nodebt && ['Finanzschulden', money(f.b.debt, x.cur)], !x.fin && ['Liquide Mittel', money(f.b.cash, x.cur)], ok(m.nd) && [m.nd < 0 ? 'Nettoguthaben' : 'Nettoschulden', money(Math.abs(m.nd), x.cur)], ok(m.eqr) && ['Eigenkapitalquote', p1(m.eqr), K.eqr[3]], ok(m.lev) && ['Nettoschulden/EBITDA', n1(m.lev), K.lev[3]], ok(f.sh) && ['Aktien im Umlauf', money(f.sh)]]))}
  <p class="note">Abschlussdaten bis ${day(f.asof)}.${f.conv ? ` Das Unternehmen bilanziert in ${esc(f.conv)}. Alle Werte sind zum aktuellen Wechselkurs in ${esc(x.cur)} umgerechnet.` : ''} Umsatz bei Banken und Versicherern ist nicht mit Industriefirmen vergleichbar.</p>`;
};

// ---------- Dividenden
WERT.dividenden = (w, x) => {
  const D = x.dv, Y = new Map(), now = +LAST.slice(0, 4); D.forEach(([d, v]) => Y.set(+d.slice(0, 4), (Y.get(+d.slice(0, 4)) || 0) + v)); const from = +back5(LAST).slice(0, 4), a = [...Y].filter(([y]) => y > from).map(([y, v]) => ({ n: y === now ? `${y} bisher` : '' + y, v })), f = [...Y].filter(([y]) => y > from && y < now), g = f.length > 1 && f[0][1] > 0 ? (f.at(-1)[1] / f[0][1]) ** (1 / (f.at(-1)[0] - f[0][0])) - 1 : null;
  w.innerHTML = `${sec('Auf einen Blick', kv([['Rendite, letzte 12 Monate', p1(x.sc.m.dy)], ['Je Stück in 12 Monaten', px(x.div || 0, x)], ok(g) && [`Wachstum pro Jahr, ${f[0][0]} bis ${f.at(-1)[0]}`, chg(g)], isStock(x) && x.sc.m.eps > 0 && ['Anteil am Gewinn', p1((x.div || 0) / x.sc.m.eps), 'Ausschüttung zu Gewinn je Aktie']]))}${sec(`Je Jahr in ${esc(cu(x.cur))}`, bars(a, v => num(v, x)))}${sec('Einzelne Zahlungen', `<table><tr><th>Ex-Tag</th><th>Betrag je Stück</th></tr>${[...D].reverse().slice(0, 24).map(([d, v]) => `<tr><td>${day(d)}</td><td>${num(v, x)} ${esc(cu(x.cur))}</td></tr>`).join('')}</table>`)}<p class="note">Wer am Ex-Tag schon Besitzer war, bekommt die Zahlung. Sonderdividenden und Kapitalrückzahlungen sind nicht enthalten.</p>`;
};
const back5 = t => C.back(t, { y: 5 });

// ---------- Risiko
function riskHtml(r, o = {}) {
  const k = C.risk(r), d = C.days(r), M = C.months(r), ys = [...new Set(M.map(m => m.y))].sort((a, b) => b - a), MN = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const cell = v => ok(v) ? `<td style="background:color-mix(in srgb,var(--${v >= 0 ? 'up' : 'down'}) ${Math.round(Math.min(1, Math.abs(v) / .15) * 50)}%,transparent)">${nf(1, { signDisplay: 'exceptZero' }).format(v * 100)}</td>` : '<td></td>';
  return `${sec('Auf einen Blick', kv([['Volatilität pro Jahr', p1(k.vol), K.vol[3]], ['Größter Rückgang', ps(k.dd), 'Vom Höchststand zum Tief'], d && ['Schlechtester Tag', `${ps(d.worst.v)} <small>${day(d.worst.t)}</small>`], d && ['Bester Tag', `${ps(d.best.v)} <small>${day(d.best.t)}</small>`], d && ['An 1 von 20 Tagen schlechter als', ps(d.var95), 'Value at Risk, 95 %'], d && ['Tage im Plus', P[0].format(d.pos)], ok(o.beta) && [`Beta zum ${esc(o.bn)}`, n2(o.beta), '1 heißt: schwankt im Mittel wie der Index']]))}
  ${sec('Abstand zum bisherigen Höchststand', '<div class="legend" id="dd-l"></div><div class="mini" id="dd"></div>')}
  ${sec('Rendite je Monat in Prozent', `<div class="scroll"><table class="heat"><tr><th>Jahr</th>${MN.map(m => `<th>${m}</th>`).join('')}</tr>${ys.map(y => `<tr><td>${y}</td>${MN.map((_, i) => cell(M.find(m => m.y === y && m.m === i + 1)?.v)).join('')}</tr>`).join('')}<tr><td>Mittel</td>${MN.map((_, i) => { const a = M.filter(m => m.m === i + 1).map(m => m.v); return cell(a.length ? C.mean(a) : null); }).join('')}</tr></table></div><p class="note">Der laufende Monat ist unvollständig. Fünf Jahre reichen nicht, um aus Monatsmustern verlässliche Regeln abzuleiten.</p>`)}`;
}
const ddChart = r => lineChart($('#dd'), [{ n: 'Abstand', c: 'down', area: true, inv: true, d: C.drawdown(r) }], p1, { legend: $('#dd-l') }).priceScale('right').applyOptions({ scaleMargins: { top: .02, bottom: .08 } });
WERT.risiko = (w, x, id) => { const b = bench(x); w.innerHTML = '<p class="note">Wird berechnet …</p>'; withRows(id, [x.s, b.s], ([r, q]) => {
  if (r.length < 60) { w.innerHTML = empty('Für die Risikoanalyse reicht die Kurshistorie nicht aus.'); return; }
  w.innerHTML = `<p class="note">${day(r[0].t)} bis ${day(r.at(-1).t)}${x.k === 'zins' ? ', relative Veränderung der Rendite' : ', inklusive Ausschüttungen'}</p>` + riskHtml(r, { beta: x.k === 'zins' ? null : C.beta(r, q), bn: b.n }); ddChart(r);
}, w); };

// ---------- Notizen
WERT.notizen = (w, x) => {
  const o = S.note[x.s] || { r: 0, t: '' }, put = q => { S.note[x.s] = { ...(S.note[x.s] || { r: 0, t: '' }), ...q, d: today() }; const n = S.note[x.s]; if (!n.r && !n.t) delete S.note[x.s]; save(); };
  w.innerHTML = `<h2>Dein Urteil</h2><div class="stars" role="group" aria-label="Eigene Sterne">${[1, 2, 3, 4, 5].map(i => `<button data-r="${i}" class="${i <= o.r ? 'on' : ''}" aria-label="${i} Sterne" aria-pressed="${i === o.r}">${i <= o.r ? '★' : '☆'}</button>`).join('')}</div><label for="n-t" class="note">Notiz, wird beim Tippen gespeichert</label><textarea id="n-t" placeholder="Warum kaufen, warten oder verkaufen?"></textarea><p class="note">${o.d ? 'Zuletzt geändert am ' + day(o.d) : ''}</p><h2>Alarme</h2>${S.al.filter(a => a.s === x.s).map(alarmRow).join('') || '<p class="note">Kein Alarm gesetzt.</p>'}<button class="btn" data-act="alarm" data-s="${esc(x.s)}">Alarm hinzufügen</button>`;
  $('#n-t').value = o.t; $('#n-t').oninput = e => put({ t: e.target.value });
  w.querySelector('.stars').onclick = e => { const b = e.target.closest('button'); if (b) { const r = +b.dataset.r; put({ r: (S.note[x.s]?.r || 0) === r ? 0 : r }); render(true); } };
};
