// Märkte: eine Liste je Klasse, dazu Heatmap und Gewinner/Verlierer
// Alles, was man anzeigen, sortieren und filtern kann: [Name, Wert, Anzeige, Teiler für Eingaben im Filter, Einheit]
const pc = f => [f, v => chg(v), 100, '%'], pp = f => [f, p1, 100, '%'], nn = f => [f, n1, 1, ''];
const COLS = {
  last: ['Kurs', price, (v, x) => pspan(x), 1, ''], d: ['Tag', dch, (v, x) => dspan(x), 100, '%'], w1: ['1 Woche', ...pc(x => x.p.w1)], m1: ['1 Monat', ...pc(x => x.p.m1)], m3: ['3 Monate', ...pc(x => x.p.m3)], m6: ['6 Monate', ...pc(x => x.p.m6)], ytd: ['Jahr bisher', ...pc(x => x.p.ytd)], y1: ['1 Jahr', ...pc(x => x.p.y1)], y3: ['3 Jahre', ...pc(x => x.p.y3)], y5: ['5 Jahre', ...pc(x => x.p.y5)],
  hi: ['Abstand zum 52-Wochen-Hoch', ...pc(x => x.p.hi ? Math.min(0, price(x) / x.p.hi - 1) : null)], r200: ['Abstand zur 200-Tage-Linie', ...pc(x => x.sc.m.r200)], vol: ['Volatilität', ...pp(x => x.p.vol)],
  score: ['Note', x => x.sc.total, n0, 1, ''], cap: ['Marktwert', x => ok(x.sc.m.cap) ? x.sc.m.cap * x.eur : null, v => money(v, 'EUR'), 1e-9, 'Mrd. €'], pe: ['KGV', x => x.sc.m.pe, (v, x) => x.sc.m.loss ? 'Verlust' : n1(v), 1, ''], evx: ['EV/EBITDA', ...nn(x => x.sc.m.evx)], pb: ['KBV', ...nn(x => x.sc.m.pb)], ps: ['KUV', ...nn(x => x.sc.m.ps)], fy: ['Free-Cashflow-Rendite', ...pp(x => x.sc.m.fy)],
  dy: ['Dividendenrendite', ...pp(x => x.sc.m.dy)], roe: ['Eigenkapitalrendite', ...pp(x => x.sc.m.roe)], om: ['Operative Marge', ...pp(x => x.sc.m.om)], nm: ['Nettomarge', ...pp(x => x.sc.m.nm)], gr: ['Umsatzwachstum', ...pc(x => x.sc.m.gr)], gn: ['Gewinnwachstum', ...pc(x => x.sc.m.gn)], lev: ['Nettoschulden/EBITDA', ...nn(x => x.sc.m.lev)], eqr: ['Eigenkapitalquote', ...pp(x => x.sc.m.eqr)]
};
const BASE = ['last', 'd', 'w1', 'm1', 'm3', 'm6', 'ytd', 'y1', 'y3', 'y5', 'hi', 'r200', 'vol'], can = k => k === 'aktie' ? Object.keys(COLS) : k === 'zins' ? ['last', 'd'] : k === 'etf' ? [...BASE, 'dy'] : BASE;
const SHOW = { aktie: ['last', 'd', 'score', 'cap', 'pe', 'dy', 'gr', 'y1'], etf: ['last', 'd', 'ytd', 'y1', 'y5', 'dy', 'vol'], zins: ['last', 'd'] }, REST = ['last', 'd', 'w1', 'm1', 'ytd', 'y1', 'y5', 'vol'], LOWUP = ['n', 'pe', 'evx', 'pb', 'ps', 'lev', 'vol'];
const stdView = k => ({ f: { sec: [], land: [], r: {}, w: false }, s: k === 'aktie' ? ['score', -1] : ['n', 1], c: [...(SHOW[k] || REST)] }), LOOK = { m: '', d: false, g: '', p: true };
// Fertige Ansichten als Startpunkt. Sie setzen Filter, Sortierung und Spalten zusammen.
const PRE = [['Günstig und solide', { pe: [null, 15], score: [55, null] }, ['pe', 1], ['last', 'pe', 'score', 'pb', 'fy', 'dy', 'lev']], ['Dividende', { dy: [4, null], score: [45, null] }, ['dy', -1], ['last', 'dy', 'score', 'pe', 'fy', 'eqr', 'y1']], ['Wachstum', { gr: [15, null] }, ['gr', -1], ['last', 'gr', 'gn', 'om', 'score', 'pe', 'y1']], ['Wenig Schulden', { lev: [null, 1], score: [55, null] }, ['score', -1], ['last', 'lev', 'score', 'eqr', 'fy', 'roe']], ['Nahe am Jahreshoch', { hi: [-5, null] }, ['m6', -1], ['last', 'hi', 'm6', 'y1', 'r200', 'score']], ['Stark gefallen', { hi: [null, -30] }, ['hi', 1], ['last', 'hi', 'score', 'm3', 'y1', 'pe']]].map(([n, r, s, c]) => ({ n, f: { sec: [], land: [], r, w: false }, s, c }));
const small = matchMedia('(max-width: 760px)'); small.addEventListener('change', () => { if (at.tab === 'maerkte') render(true); });
VIEW.maerkte = (v, id) => at.sub === 'karte' ? heatmap(v) : at.sub === 'bewegung' ? bewegung(v) : markt(v, at.sub);

// Einstellungen einer Klasse, unbekannte Spalten aus fremden Sicherungen fallen hier heraus
function look(k) {
  const o = S.mk[k] || {}, std = stdView(k), A = can(k), f = o.f || std.f, c = (o.c || std.c).filter(q => A.includes(q)), s = o.s && (o.s[0] === 'n' || A.includes(o.s[0])) ? o.s : std.s;
  return { ...LOOK, ...o, c: c.length ? c : std.c, s, f: { ...f, r: Object.fromEntries(Object.entries(f.r).filter(([q]) => A.includes(q))) } };
}
const setLook = (k, o) => { S.mk[k] = { ...look(k), ...o }; if (!save()) toast(FULL); render(true); };
// Umsortieren macht aus einer Ansicht noch keine andere, bei zwei gleichen entscheidet aber die Sortierung.
const activeView = (V, L) => { const a = V.filter(q => sameView(q, L)).reverse(); return a.find(q => q.s + '' === L.s + '') || a[0]; };
const sameView = (a, b) => JSON.stringify(a.c) === JSON.stringify(b.c) && a.f.w === b.f.w && JSON.stringify([[...a.f.sec].sort(), [...a.f.land].sort(), Object.entries(a.f.r).sort()]) === JSON.stringify([[...b.f.sec].sort(), [...b.f.land].sort(), Object.entries(b.f.r).sort()]);
const nFilter = f => (f.sec.length ? 1 : 0) + (f.land.length ? 1 : 0) + (f.w ? 1 : 0) + Object.keys(f.r).length;
function passes(x, f) {
  if (f.w && !watched(x.s) || f.sec.length && !f.sec.includes(x.sec) || f.land.length && !f.land.includes(x.land)) return false;
  return Object.entries(f.r).every(([q, [lo, hi]]) => { const v = COLS[q][1](x), u = COLS[q][3]; return ok(v) && (lo === null || v * u >= lo - 1e-9) && (hi === null || v * u <= hi + 1e-9); });
}
const rangeText = (q, [lo, hi]) => { const [n, , , , u] = COLS[q], t = v => plain(v).replace('-', '−') + (u ? ' ' + u : ''); return `${n} ${lo !== null && hi !== null ? `${plain(lo)} bis ${t(hi)}` : lo !== null ? `ab ${t(lo)}` : `bis ${t(hi)}`}`; };
const viewsOf = k => [{ n: `Alle ${KL[k][0]}`, ...stdView(k), std: 1 }, ...(k === 'aktie' ? PRE : []), ...S.mv.filter(q => q.k === k)];

const TICK = svg('<path d="M5 13l4 4L19 7"/>'), UP = svg('<path d="M12 19V5M6 11l6-6 6 6"/>'), DOWN = svg('<path d="M12 5v14M6 13l6 6 6-6"/>'), CROSS = svg('<path d="M6 6l12 12M18 6L6 18"/>'), PLUS = svg('<path d="M12 5v14M5 12h14"/>'), CARET = svg('<path d="M7 10l5 5 5-5"/>');
function markt(v, k) {
  const all = ALL.filter(x => x.k === k), L = look(k), [sk, sd] = L.s, F = L.f, n = nFilter(F), V = viewsOf(k), now = activeView(V, L), table = L.m ? L.m === 'T' : !small.matches;
  const g = sk === 'n' ? x => x.n : COLS[sk][1], A = all.filter(x => passes(x, F)).sort((x, y) => { const p = g(x), q = g(y); if (!ok(p) && sk !== 'n') return ok(q) ? 1 : 0; if (!ok(q) && sk !== 'n') return -1; if (sk === 'n' && k === 'etf' && x.s.includes('.') !== y.s.includes('.')) return x.s.includes('.') ? -1 : 1; return sd * (sk === 'n' ? p.localeCompare(q, 'de') : p - q); });
  const cols = sk === 'n' || L.c.includes(sk) ? L.c : [sk, ...L.c], groups = L.g ? [...new Set(A.map(x => x[L.g] || 'Ohne Angabe'))].sort((a, b) => a.localeCompare(b, 'de')).map(q => [q, A.filter(x => (x[L.g] || 'Ohne Angabe') === q)]) : [[null, A]];
  // Liste: groß steht der Sortierwert, sonst die erste Spalte; klein darunter die zweite.
  const big = sk === 'n' ? L.c[0] : sk, sub = (L.c[1] === big ? L.c[0] : L.c[1]) ?? null, cell = (c, x) => COLS[c][2](COLS[c][1](x), x), chips = [...(F.w ? [['w', 'Nur Watchlist']] : []), ...F.sec.map(q => ['sec:' + q, q]), ...F.land.map(q => ['land:' + q, q]), ...Object.entries(F.r).map(([q, r]) => ['r:' + q, rangeText(q, r)])];
  const line = x => `<div class="r${L.p ? '' : ' ns'}"><a href="${href(x.s)}"><span class="nm"><b>${esc(x.n)}</b><small>${esc(x.s)}${x.live ? ' · live' : fresh(x) ? '' : ' · ' + day(x.p.date)}</small></span>${L.p ? `<span class="sp ${slope(x.p.spark)}">${spark(x.p.spark)}</span>` : ''}<span class="v"><b>${cell(big, x)}</b>${sub ? `<small>${cell(sub, x)}</small>` : ''}</span></a></div>`;
  const tr = x => `<tr><td><a href="${href(x.s)}">${esc(x.n)}</a>${L.d ? '' : `<small>${esc(x.s)}${fresh(x) || x.live ? '' : ' · ' + day(x.p.date)}</small>`}</td>${L.p ? `<td class="sp ${slope(x.p.spark)}">${spark(x.p.spark)}</td>` : ''}${cols.map(c => `<td>${cell(c, x)}</td>`).join('')}</tr>`;
  const th = (c, t) => `<th${c === sk ? ` aria-sort="${sd > 0 ? 'ascending' : 'descending'}"` : ''}><button data-k="${c}">${t}${c === sk ? (sd > 0 ? ' ↑' : ' ↓') : ''}</button></th>`;
  v.innerHTML = `<div class="mh"><h1><button id="m-v" aria-label="Ansicht wählen, jetzt ${esc(now?.n || 'eigene Auswahl')}"><span>${esc(now?.n || 'Auswahl')}</span>${CARET}</button></h1><div class="g"><button id="m-more" aria-pressed="${n > 0}">Filter${n ? ` (${n})` : ''}</button><button id="m-look">Anpassen</button></div></div>
  ${chips.length ? `<div class="fc">${chips.map(([q, t]) => `<button data-off="${esc(q)}" aria-label="Filter ${esc(t)} entfernen">${esc(t)}${CROSS}</button>`).join('')}${chips.length > 1 ? '<button id="m-reset" class="tx">Alle löschen</button>' : ''}</div>` : ''}
  <div class="ms"><span id="m-n" role="status">${A.length === all.length ? `${all.length} Werte` : `${A.length} von ${all.length}`}</span><span><select id="m-sort" aria-label="Sortiert nach">${opts([['n', 'Name'], ...cols.map(c => [c, COLS[c][0]]), ...can(k).filter(c => !cols.includes(c)).map(c => [c, COLS[c][0]])], sk)}</select><button id="m-dir" aria-label="${sd > 0 ? 'Aufsteigend' : 'Absteigend'} sortiert, umkehren">${sd > 0 ? UP : DOWN}</button></span></div>
  <div id="m-list" class="${L.d ? 'dense' : ''}">${!A.length ? empty('Kein Wert erfüllt alle Filter.') : table ? `<div class="scroll"><table class="mt"><thead><tr>${th('n', 'Name')}${L.p ? '<th></th>' : ''}${cols.map(c => th(c, COLS[c][0])).join('')}</tr></thead>${groups.map(([q, a]) => `<tbody>${q === null ? '' : `<tr class="gh"><th colspan="${cols.length + 1 + (L.p ? 1 : 0)}"><span>${esc(q)} <small>${a.length}</small></span></th></tr>`}${a.map(tr).join('')}</tbody>`).join('')}</table></div>` : groups.map(([q, a]) => (q === null ? '' : `<h2 class="gh">${esc(q)} <small>${a.length}</small></h2>`) + a.map(line).join('')).join('')}</div>
  ${k === 'etf' ? '<p class="note">ETFs mit Endung wie .DE sind an europäischen Börsen gelistet. US-ETFs ohne Endung können Privatanleger in der EU meist nicht kaufen.</p>' : ''}`;
  const sort = c => setLook(k, { s: [c, sk === c ? -sd : LOWUP.includes(c) ? 1 : -1] });
  v.onchange = e => { if (e.target.id === 'm-sort') sort(e.target.value); };
  v.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const f = structuredClone(F);
    if (b.dataset.k) sort(b.dataset.k); if (b.id === 'm-dir') setLook(k, { s: [sk, -sd] }); if (b.id === 'm-reset') setLook(k, { f: stdView(k).f });
    if (b.dataset.off) { const [t, ...r] = b.dataset.off.split(':'), q = r.join(':'); if (t === 'w') f.w = false; else if (t === 'r') delete f.r[q]; else f[t] = f[t].filter(z => z !== q); setLook(k, { f }); }
    if (b.id === 'm-more') filterSheet(k); if (b.id === 'm-look') lookSheet(k); if (b.id === 'm-v') viewSheet(k);
  };
}
// Blatt neu zeichnen, ohne dass es nach oben springt
function redraw(f) { const d = $('#sheet'), y = d.open ? d.scrollTop : 0; f(); d.scrollTop = y; }

// ---------- Ansichten: Filter, Sortierung, Spalten und Darstellung unter einem Namen
function viewSheet(k) {
  const V = viewsOf(k), L = look(k), cur = activeView(V, L), item = (q, i) => `<div class="r"><button class="pk" data-i="${i}"${q === cur ? ' aria-current="true"' : ''}><span><b>${esc(q.n)}</b><small>${esc([...Object.entries(q.f.r).map(z => rangeText(...z)), ...q.f.sec, ...q.f.land, ...(q.f.w ? ['nur Watchlist'] : [])].slice(0, 4).join(', ') || 'Ohne Filter')}</small></span>${q === cur ? TICK : ''}</button>${q.k ? `<button class="ib" data-del="${i}" aria-label="${esc(q.n)} löschen">${CROSS}</button>` : ''}</div>`, own = V.map((q, i) => [q, i]).filter(([q]) => q.k), std = V.map((q, i) => [q, i]).filter(([q]) => !q.k);
  sheet('Ansicht wählen', `${own.length ? `<h3 class="shh">Deine Ansichten</h3>${own.map(q => item(...q)).join('')}<h3 class="shh">Vorlagen</h3>` : ''}${std.map(q => item(...q)).join('')}<form id="v-f"><label for="v-n">Jetzige Einstellung speichern als<input id="v-n" maxlength="30" autocomplete="off" placeholder="Name der Ansicht"></label><p class="err" role="alert"></p><button class="btn pri">Ansicht speichern</button></form>`, b => {
    b.onclick = e => { const q = e.target.closest('button'); if (!q) return; const x = V[q.dataset.i ?? q.dataset.del]; if (q.dataset.i) { shut(); setLook(k, { ...(x.k ? { m: x.m, d: x.d, g: x.g, p: x.p } : {}), f: structuredClone(x.f), s: [...x.s], c: [...x.c] }); scrollTo(0, 0); } if (q.dataset.del) { const old = S.mv; S.mv = old.filter(z => z !== x); save(); render(true); viewSheet(k); } };
    b.querySelector('#v-f').onsubmit = e => { e.preventDefault(); const n = b.querySelector('#v-n').value.trim(), er = b.querySelector('.err'); if (!n) { er.textContent = 'Gib der Ansicht einen Namen.'; return; } if (std.some(([q]) => q.n === n)) { er.textContent = 'So heißt schon eine Vorlage. Wähle einen anderen Namen.'; return; } if (S.mv.length > 39 && !own.some(([q]) => q.n === n)) { er.textContent = 'Mehr als 40 Ansichten sind nicht möglich.'; return; } S.mv = [...S.mv.filter(q => q.k !== k || q.n !== n), { ...structuredClone(L), n, k }]; const r = save(); shut(); render(true); toast(r ? `Ansicht „${n}“ gespeichert` : FULL); };
  });
}

// ---------- Filter: Gruppen, Länder und jede Kennzahl mit Unter- und Obergrenze
function filterSheet(k, f = structuredClone(look(k).f), open = {}) {
  const all = ALL.filter(x => x.k === k), uniq = q => [...new Set(all.map(x => x[q]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de')), quick = (k === 'aktie' ? ['score', 'pe', 'dy', 'gr', 'lev'] : k === 'etf' ? ['y1', 'vol', 'dy'] : k === 'zins' ? [] : ['y1', 'vol']), show = [...new Set([...quick, ...Object.keys(f.r), ...(open.add || [])])], more = can(k).filter(c => !show.includes(c) && c !== 'last');
  const group = (q, t) => { const u = uniq(q); return u.length < 2 ? '' : `<details data-d="${q}"${open[q] ? ' open' : ''}><summary><b>${t}</b><em>${f[q].length ? f[q].length + ' gewählt' : 'alle'}${CARET}</em></summary><div class="g">${u.map(z => `<button type="button" data-g="${q}" data-z="${esc(z)}" aria-pressed="${f[q].includes(z)}">${esc(z)}</button>`).join('')}</div></details>`; };
  // Was im Bestand vorkommt, hilft beim Wählen der Grenzen
  const hint = c => { const a = all.map(COLS[c][1]).filter(ok).sort((p, q) => p - q), t = q => plain(+(q * COLS[c][3]).toFixed(1)).replace('-', '−'); return a.length ? `Mitte ${t(C.median(a))}, die meisten ${t(a[Math.floor(a.length * .1)])} bis ${t(a[Math.floor(a.length * .9)])}` : ''; };
  sheet(`${KL[k][0]} filtern`, `<form class="ff"><label class="chk" for="x-w"><input type="checkbox" id="x-w" ${f.w ? 'checked' : ''}><span><b>Nur Werte aus meinen Watchlists</b></span></label>${group('sec', k === 'aktie' ? 'Branchen' : 'Gruppen')}${group('land', 'Länder und Regionen')}
  ${show.map(c => `<div class="fr"><span><b>${COLS[c][0]}${COLS[c][4] ? ` in ${COLS[c][4]}` : ''}</b><small>${hint(c)}</small></span><input id="x-${c}-0" data-c="${c}" data-n="0" inputmode="text" placeholder="von" aria-label="${COLS[c][0]} mindestens" value="${f.r[c] && f.r[c][0] !== null ? plain(f.r[c][0]) : ''}"><input id="x-${c}-1" data-c="${c}" data-n="1" inputmode="text" placeholder="bis" aria-label="${COLS[c][0]} höchstens" value="${f.r[c] && f.r[c][1] !== null ? plain(f.r[c][1]) : ''}"></div>`).join('')}
  ${more.length ? `<label for="x-add">Weitere Kennzahl<select id="x-add"><option value="">auswählen</option>${opts(more.map(c => [c, COLS[c][0]]))}</select></label>` : ''}<div class="sf"><button class="btn pri" id="x-ok"></button><button type="button" class="btn" id="x-0">Zurücksetzen</button></div></form>`, b => {
    const cnt = () => { const n = all.filter(x => passes(x, f)).length; b.querySelector('#x-ok').textContent = n ? `${n} ${n === 1 ? 'Wert' : 'Werte'} zeigen` : 'Kein Treffer'; }, again = () => redraw(() => filterSheet(k, f, open)); cnt();
    b.querySelectorAll('details').forEach(d => { d.ontoggle = () => { open[d.dataset.d] = d.open; }; });
    b.onclick = e => { const q = e.target.closest('button'); if (!q) return; if (q.dataset.g) { const a = f[q.dataset.g], z = q.dataset.z; f[q.dataset.g] = a.includes(z) ? a.filter(y => y !== z) : [...a, z]; again(); } if (q.id === 'x-0') { redraw(() => filterSheet(k, stdView(k).f, open)); } };
    b.oninput = e => { const c = e.target.dataset?.c; if (!c) return; const r = f.r[c] || [null, null]; r[e.target.dataset.n] = parse(e.target.value.replace('−', '-')); if (r[0] === null && r[1] === null) delete f.r[c]; else f.r[c] = r; cnt(); };
    b.onchange = e => { if (e.target.id === 'x-w') { f.w = e.target.checked; cnt(); } if (e.target.id === 'x-add' && e.target.value) { const c = e.target.value; open.add = [...(open.add || []), c]; again(); $(`#x-${c}-0`)?.focus(); } };
    b.querySelector('form').onsubmit = e => { e.preventDefault(); shut(); setLook(k, { f }); scrollTo(0, 0); };
  });
}

// ---------- Darstellung: wirkt sofort, die Liste dahinter ändert sich mit
const orderRows = (a, name) => a.map((q, i) => `<div class="r or"><span class="pl">${esc(name(q))}</span><button type="button" class="ib" data-up="${i}"${i ? '' : ' disabled'} aria-label="${esc(name(q))} nach oben">${UP}</button><button type="button" class="ib" data-dn="${i}"${i < a.length - 1 ? '' : ' disabled'} aria-label="${esc(name(q))} nach unten">${DOWN}</button><button type="button" class="ib" data-rm="${i}"${a.length > 1 ? '' : ' disabled'} aria-label="${esc(name(q))} ausblenden">${CROSS}</button></div>`).join('');
const addRows = (a, name) => a.length ? `<h3 class="shh">Hinzufügen</h3><div class="g">${a.map(q => `<button type="button" class="ad" data-ad="${esc(q)}">${PLUS}${esc(name(q))}</button>`).join('')}</div>` : '';
// Klick in einer solchen Liste auswerten: neue Reihenfolge oder null
function reorder(q, a) { const d = q.dataset, r = [...a]; if (d.up) { const i = +d.up; r.splice(i - 1, 0, r.splice(i, 1)[0]); } else if (d.dn) { const i = +d.dn; r.splice(i + 1, 0, r.splice(i, 1)[0]); } else if (d.rm) r.splice(+d.rm, 1); else if (d.ad) r.push(d.ad); else return null; return r; }
function lookSheet(k) {
  const L = look(k), nm = c => COLS[c][0], tog = (id, on, t, s) => `<label class="chk" for="${id}"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></label>`;
  sheet(`${KL[k][0]} anpassen`, `<div class="lr"><span>Darstellung</span>${seg('o-m', [['', 'Automatisch'], ['L', 'Liste'], ['T', 'Tabelle']], L.m, '')}</div><div class="lr"><span>Zeilen</span>${seg('o-d', [['', 'Normal'], ['1', 'Kompakt']], L.d ? '1' : '', '')}</div>${k === 'zins' ? '' : `<div class="lr"><span>Gruppieren</span>${seg('o-g', [['', 'Nein'], ['sec', k === 'aktie' ? 'Branche' : 'Gruppe'], ['land', 'Land']], L.g, '')}</div>`}${tog('o-p', L.p, 'Kleine Kurslinie zeigen')}
  <h3 class="shh">Spalten</h3><p class="note">Die Liste zeigt die ersten beiden, die Tabelle alle. Sortierst du nach einem anderen Wert, steht er in der Liste vorn.</p>${orderRows(L.c, nm)}${addRows(can(k).filter(c => !L.c.includes(c)), nm)}
  <div class="g sfl"><button type="button" class="btn" id="o-t">Bereiche in Märkte ordnen</button><button type="button" class="btn" id="o-0">Standard</button></div>`, b => {
    const put = o => { setLook(k, o); redraw(() => lookSheet(k)); };
    b.onclick = e => { const q = e.target.closest('button'); if (!q) return; const s = q.closest('#o-m,#o-d,#o-g'); if (s) put(s.id === 'o-m' ? { m: q.dataset.v } : s.id === 'o-d' ? { d: !!q.dataset.v } : { g: q.dataset.v }); const c = reorder(q, L.c); if (c) put({ c }); if (q.id === 'o-0') put({ ...LOOK, c: stdView(k).c }); if (q.id === 'o-t') subsSheet(); };
    b.onchange = e => { if (e.target.id === 'o-p') put({ p: e.target.checked }); };
  });
}
const subsSheet = () => arrange('Bereiche in Märkte', 'Nicht gebrauchte Bereiche kannst du ausblenden. Über die Suche findest du ihre Werte weiterhin.', TAB.maerkte.sub, () => S.mt.length ? S.mt : TAB.maerkte.sub.map(q => q[0]), a => { S.mt = a; });
// Allgemeines Blatt zum Ordnen und Ausblenden, für Bereiche und den Überblick
function arrange(title, note, items, get, set) {
  const nm = q => items.find(z => z[0] === q)[1], a = get();
  sheet(title, `<p class="note">${note}</p>${orderRows(a, nm)}${addRows(items.map(q => q[0]).filter(q => !a.includes(q)), nm)}<div class="g sfl"><button type="button" class="btn" id="o-0">Standard</button></div>`, b => { b.onclick = e => { const q = e.target.closest('button'); if (!q) return; const r = q.id === 'o-0' ? [] : reorder(q, a); if (!r) return; set(r); save(); render(true); redraw(() => arrange(title, note, items, get, set)); }; });
}

const PSEL = [['d', 'Tag'], ['w1', '1 Woche'], ['m1', '1 Monat'], ['ytd', 'Jahr'], ['y1', '1 Jahr']];
function heatmap(v) {
  const lands = [['', 'Alle Länder'], ...['Deutschland', 'USA'].map(l => [l, l]), ['eu', 'Europa ohne Deutschland']], L = S.f.hm || '', A = ALL.filter(x => isStock(x) && ok(x.sc.m.cap) && ok(per(x, S.mp)) && (S.mp !== 'd' || fresh(x)) && (!L || (L === 'eu' ? !['Deutschland', 'USA', 'Japan', 'China', 'Taiwan', 'Kanada'].includes(x.land) : x.land === L)));
  v.innerHTML = `<h1>Heatmap</h1><p class="note">Große Kachel heißt großer Marktwert. Grün ist im Plus, Rot im Minus. Tippe auf eine Kachel für Details.</p><div class="bar">${seg('h-p', PSEL, S.mp)}<select id="h-l" aria-label="Region">${opts(lands, L)}</select></div><div id="map"></div>`;
  const box = $('#map'), full = { d: .03, w1: .06, m1: .12, ytd: .4, y1: .4 }[S.mp];
  const draw = () => {
    const W = box.clientWidth, H = Math.round(W < 700 ? W * 2.3 : W * .62); box.style.height = H + 'px'; if (!W) return;
    // Wurzel dämpft die Riesen, damit auch kleinere Aktien lesbar bleiben.
    const w = x => Math.sqrt(x.sc.m.cap * x.eur), G = [...new Set(A.map(x => x.sec))].map(s => { const q = A.filter(x => x.sec === s); return { n: s, q, w: q.reduce((a, x) => a + w(x), 0) }; });
    box.innerHTML = C.treemap(G, 0, 0, W, H).map(g => `<div class="hs" style="left:${g.x}px;top:${g.y}px;width:${g.w}px">${g.w > 50 ? esc(g.n) : ''}</div>` + C.treemap(g.q.map(x => ({ x0: x, w: w(x) })), g.x, g.y + 18, g.w, g.h - 18).map(t => { const x = t.x0, c = per(x, S.mp), big = t.w > 46 && t.h > 30, a = clamp(Math.abs(c) / full, 0, 1); return `<a href="${href(x.s)}" title="${esc(x.n)}: ${ps2(c)}" aria-label="${esc(x.n)}: ${ps2(c)}" style="left:${t.x + 1}px;top:${t.y + 1}px;width:${Math.max(1, t.w - 2)}px;height:${Math.max(1, t.h - 2)}px;background:color-mix(in srgb,var(--${c >= 0 ? 'up' : 'down'}) ${Math.round(12 + a * 53)}%,var(--side))">${big ? `<b>${esc(t.w > 92 ? x.n : x.s.split('.')[0])}</b>${t.h > 44 ? `<span>${ps(c)}</span>` : ''}` : ''}</a>`; }).join('')).join('');
  };
  draw(); let w0 = box.clientWidth; const ro = new ResizeObserver(() => { if (box.clientWidth !== w0) { w0 = box.clientWidth; draw(); } }); ro.observe(box); cleanup.push(() => ro.disconnect());
  v.onclick = e => { const b = e.target.closest('#h-p button'); if (b) { S.mp = b.dataset.v; save(); render(true); } }; v.onchange = e => { if (e.target.id === 'h-l') { S.f.hm = e.target.value; save(); render(true); } };
}
function bewegung(v) {
  const k = S.f.bk || 'aktie', a = ALL.filter(x => x.k === k), [u, d] = movers(a, S.mp, 15), r = x => row(x, `<b>${chg(per(x, S.mp), ps2)}</b><small>${pspan(x)}</small>`);
  v.innerHTML = `<h1>Gewinner & Verlierer</h1><div class="bar">${seg('b-p', PSEL, S.mp)}<select id="b-k" aria-label="Klasse">${opts(['aktie', 'etf', 'index', 'rohstoff', 'devise', 'krypto'].map(q => [q, KL[q][0]]), k)}</select></div><div class="two">${sec('Gewinner', u.map(r).join('') || empty('Kein Wert im Plus.'))}${sec('Verlierer', d.map(r).join('') || empty('Kein Wert im Minus.'))}</div>`;
  v.onclick = e => { const b = e.target.closest('#b-p button'); if (b) { S.mp = b.dataset.v; save(); render(true); } }; v.onchange = e => { S.f.bk = e.target.value; save(); render(true); };
}
