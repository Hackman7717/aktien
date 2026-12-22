// Märkte: eine Liste je Klasse, dazu Heatmap und Gewinner/Verlierer
const COLS = {
  score: ['Note', x => x.sc.total, n0], last: ['Kurs', price, (v, x) => pspan(x)], d: ['Tag', dch, (v, x) => dspan(x)], w1: ['1 Woche', x => x.p.w1, v => chg(v)], m1: ['1 Monat', x => x.p.m1, v => chg(v)], ytd: ['Jahr bisher', x => x.p.ytd, v => chg(v)], y1: ['1 Jahr', x => x.p.y1, v => chg(v)], y3: ['3 Jahre', x => x.p.y3, v => chg(v)], y5: ['5 Jahre', x => x.p.y5, v => chg(v)], vol: ['Volatilität', x => x.p.vol, p1],
  cap: ['Marktwert', x => ok(x.sc.m.cap) ? x.sc.m.cap * x.eur : null, v => money(v, 'EUR')], pe: ['KGV', x => x.sc.m.pe, (v, x) => x.sc.m.loss ? 'Verlust' : n1(v)], dy: ['Dividende', x => x.sc.m.dy, p1], fy: ['FCF-Rendite', x => x.sc.m.fy, p1], roe: ['EK-Rendite', x => x.sc.m.roe, p1], gr: ['Umsatz p. a.', x => x.sc.m.gr, v => chg(v)], lev: ['Schulden/EBITDA', x => x.sc.m.lev, n1]
};
const SHOW = { aktie: ['score', 'last', 'd', 'm1', 'ytd', 'y1', 'y5', 'cap', 'pe', 'dy', 'fy', 'roe', 'gr', 'lev', 'vol'], etf: ['last', 'd', 'm1', 'ytd', 'y1', 'y3', 'y5', 'dy', 'vol'], zins: ['last', 'd'] }, REST = ['last', 'd', 'w1', 'm1', 'ytd', 'y1', 'y3', 'y5', 'vol'];
const PRE = [['Günstig und solide', { pe: 15, min: 55 }, 'pe'], ['Dividende', { dy: 4, min: 45 }, 'dy'], ['Wachstum', { gr: 15 }, 'gr'], ['Wenig Schulden', { lev: 1, min: 55 }, 'score']];
const small = matchMedia('(max-width: 760px)'); small.addEventListener('change', () => { if (at.tab === 'maerkte') render(true); });
VIEW.maerkte = (v, id) => at.sub === 'karte' ? heatmap(v) : at.sub === 'bewegung' ? bewegung(v) : markt(v, at.sub);

function markt(v, k) {
  const all = ALL.filter(x => x.k === k), cols = [...(SHOW[k] || REST)], same = f => Object.keys(FILTER).every(q => String(S.f[q] ?? '') === String(f[q] ?? '')), F = k === 'aktie' ? S.f : { ...FILTER, sec: S.f['sec_' + k] || '' }, stock = k === 'aktie', uniq = f => [...new Set(all.map(x => x[f]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de')).map(q => [q, q]);
  let [sk, sd] = S.sort[k] || [stock ? 'score' : 'n', stock ? -1 : 1]; if (sk !== 'n' && !cols.includes(sk)) sk = 'n'; if (sk !== 'n') cols.unshift(...cols.splice(cols.indexOf(sk), 1)); // sortierte Spalte immer direkt sichtbar
  const on = Object.keys(FILTER).filter(q => F[q] !== '' && F[q] != null).length;
  v.innerHTML = `<div class="sth"><h1>${KL[k][0]}</h1></div>
  ${k === 'etf' ? '<p class="note">ETFs mit Endung wie .DE sind an europäischen Börsen gelistet und stehen oben. US-ETFs ohne Endung können Privatanleger in der EU meist nicht kaufen.</p>' : ''}${stock ? `<div class="g scrollx" id="pre">${PRE.map(([n], i) => `<button data-p="${i}" aria-pressed="${same(PRE[i][1])}">${n}</button>`).join('')}</div>` : ''}
  <div class="bar">${uniq('sec').length > 1 ? `<select id="m-sec" aria-label="Gruppe"><option value="">${stock ? 'Alle Branchen' : 'Alle Gruppen'}</option>${opts(uniq('sec'), F.sec)}</select>` : ''}${stock ? `<select id="m-land" aria-label="Land"><option value="">Alle Länder</option>${opts(uniq('land'), F.land)}</select><button id="m-more">Filter${on ? ` (${on})` : ''}</button>` : ''}<span class="only"><label for="m-sort">Sortiert nach<select id="m-sort">${opts([['n', 'Name'], ...cols.map(c => [c, COLS[c][0]])], sk)}</select></label><button id="m-dir" aria-label="Reihenfolge umkehren">${sd > 0 ? '↑' : '↓'}</button></span></div><p class="note" id="m-n" role="status"></p><div id="m-list"></div>`;
  const table = () => {
    const g = sk === 'n' ? x => x.n : COLS[sk][1], lim = (f, x, up, s = 1) => F[f] === '' || F[f] == null || (ok(x) && (up ? x >= F[f] / s : x <= F[f] / s)), m = x => x.sc.m;
    const a = all.filter(x => (!F.land || x.land === F.land) && (!F.sec || x.sec === F.sec) && lim('min', x.sc.total, 1) && lim('pe', m(x).pe) && lim('dy', m(x).dy, 1, 100) && lim('gr', m(x).gr, 1, 100) && lim('lev', m(x).lev));
    a.sort((x, y) => { const p = g(x), q = g(y); if (p == null) return q == null ? 0 : 1; if (q == null) return -1; if (sk === 'n' && k === 'etf' && x.s.includes('.') !== y.s.includes('.')) return x.s.includes('.') ? -1 : 1; return sd * (typeof p === 'string' ? p.localeCompare(q, 'de') : p - q); });
    $('#m-n').textContent = a.length === all.length ? `${all.length} Werte` : `${a.length} von ${all.length} Werten`;
    $('#m-list').innerHTML = !a.length ? empty('Kein Wert erfüllt alle Filter.', '<button class="btn" id="m-reset">Filter zurücksetzen</button>') : small.matches ? a.map(x => row(x, sk === 'n' || sk === 'last' || sk === 'd' ? null : `<b>${COLS[sk][2](COLS[sk][1](x), x)}</b><small>${dspan(x)}</small>`, star(x))).join('')
      : `<div class="scroll"><table class="big-t"><thead><tr><th></th><th${sk === 'n' ? ` aria-sort="${sd > 0 ? 'ascending' : 'descending'}"` : ''}><button data-k="n">Name</button></th>${cols.map(c => `<th${c === sk ? ` aria-sort="${sd > 0 ? 'ascending' : 'descending'}"` : ''}><button data-k="${c}">${COLS[c][0]}${c === sk ? (sd > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('')}</tr></thead><tbody>${a.map(x => `<tr><td>${star(x)}</td><td><a href="${href(x.s)}">${esc(x.n)}</a> <small>${esc(x.s)}${fresh(x) || x.live ? '' : ' · ' + day(x.p.date)}</small></td>${cols.map(c => `<td>${COLS[c][2](COLS[c][1](x), x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  };
  const set = (o, sort) => { if (stock) S.f = { ...S.f, ...o }; else S.f['sec_' + k] = o.sec; if (sort) S.sort[k] = sort; save(); render(true); };
  table();
  v.onchange = e => { const i = e.target.id; if (i === 'm-sec') set({ sec: e.target.value }); if (i === 'm-land') set({ land: e.target.value }); if (i === 'm-sort') { const c = e.target.value; S.sort[k] = [c, ['n', 'pe', 'lev', 'vol'].includes(c) ? 1 : -1]; save(); render(true); } };
  v.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { const c = b.dataset.k; S.sort[k] = [c, sk === c ? -sd : ['n', 'pe', 'lev', 'vol'].includes(c) ? 1 : -1]; save(); render(true); }
    if (b.dataset.p) { const [n, f, s] = PRE[b.dataset.p]; if (same(f)) return set({ ...FILTER }); set({ ...FILTER, ...f }, [s, s === 'pe' ? 1 : -1]); toast(`Filter „${n}“ gesetzt`); }
    if (b.id === 'm-dir') { S.sort[k] = [sk, -sd]; save(); render(true); } if (b.id === 'm-reset') set({ ...FILTER });
    if (b.id === 'm-more') sheet('Aktien filtern', `<form><div class="fields">${field('f-min', 'Note mindestens (0 bis 100)', S.f.min)}${field('f-pe', 'KGV höchstens', S.f.pe)}${field('f-dy', 'Dividendenrendite mindestens (%)', S.f.dy)}${field('f-gr', 'Umsatzwachstum mindestens (% pro Jahr)', S.f.gr)}${field('f-lev', 'Nettoschulden/EBITDA höchstens', S.f.lev)}</div><div class="g"><button class="btn pri">Anwenden</button><button class="btn" type="button" id="f-x">Alle Filter löschen</button></div></form>`, q => {
      q.querySelector('form').onsubmit = ev => { ev.preventDefault(); const o = {}; for (const f of ['min', 'pe', 'dy', 'gr', 'lev']) o[f] = parse(q.querySelector('#f-' + f).value) ?? ''; shut(); set(o); }; q.querySelector('#f-x').onclick = () => { shut(); set({ ...FILTER }); };
    });
  };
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
