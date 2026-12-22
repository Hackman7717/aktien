// Depot: Positionen, Aufteilung, Risiko, Watchlists, Alarme, Notizen. Alles in Euro zum aktuellen Wechselkurs.
const posVal = p => { const x = BY.get(p.s); if (!x || !ok(x.eur)) return null; const v = p.n * price(x) * x.eur, c = p.n * p.p * x.eur, q = dch(x), cur = x.live ? today() : x.p.date;
  // Tagesgewinn erst ab dem Kauf: am Kauftag gegen den Kaufkurs, davor nichts.
  const old = !x.live && !fresh(x); return { p, x, v, c, g: v - c, old, d: old || p.d > cur ? 0 : p.d === cur ? v - c : ok(q) ? v - v / (1 + q) : 0 }; };
const depotSum = () => S.pos.map(posVal).filter(Boolean).reduce((a, q) => ({ v: a.v + q.v, c: a.c + q.c, d: a.d + q.d }), { v: 0, c: 0, d: 0 });
const seur = q => (q > 0 ? '+' : '') + eur(q);
const posRow = p => { const q = posVal(p); if (!q) return ''; return `<div class="r"><a href="${href(p.s)}"><span class="nm"><b>${esc(q.x.n)}</b><small>${plain(p.n)} Stück zu ${px(p.p, q.x)}</small>${p.d ? `<small>gekauft ${day(p.d)}</small>` : ''}</span><span class="v"><b>${eur(q.v)}</b><small>${chg(q.g, seur)} (${ps(q.c ? q.v / q.c - 1 : null)})</small></span></a><button class="ib" data-edit="${esc(p.id)}" aria-label="${esc(q.x.n)} bearbeiten">${svg('<path d="M5 19l1-4L16 5l3 3L9 18zM14 7l3 3"/>')}</button></div>`; };
function posSheet(s, id) {
  const o = S.pos.find(p => p.id === id), x = BY.get(o?.s || s); if (!x) return pickSheet('Was hast du gekauft?', hold, q => posSheet(q));
  sheet(o ? 'Position bearbeiten' : 'Position hinzufügen', `<form><p class="lead">${esc(x.n)}</p><p class="note">Kurs jetzt ${px(price(x), x)}</p><div class="fields">${field('p-n', 'Stückzahl', o ? o.n : '')}<label for="p-d">Kaufdatum<input id="p-d" type="date" max="${today()}" value="${esc(o ? o.d : today())}"></label>${field('p-p', 'Kaufkurs in ' + cu(x.cur), o ? o.p : +price(x).toPrecision(6))}</div><div class="g"><button type="button" class="btn" id="p-k">Kurs vom Kaufdatum einsetzen</button></div><p class="note" id="p-t" role="status"></p><p class="err" role="alert"></p><div class="g"><button class="btn pri">Speichern</button>${o ? '<button type="button" class="btn" id="p-x">Löschen</button>' : '<button type="button" class="btn" id="p-w">Anderer Wert</button>'}</div></form>`, b => {
    const form = b.querySelector('form'), e = b.querySelector('.err'), g = q => form.querySelector('#p-' + q), sum = () => { const n = parse(g('n').value), p = parse(g('p').value); g('t').textContent = n > 0 && p >= 0 ? `Kaufsumme ${n2(n * p)} ${cu(x.cur)}` : ''; }; g('n').oninput = g('p').oninput = sum; sum();
    g('k').onclick = async () => { const d = g('d').value; e.textContent = ''; if (!d) { e.textContent = 'Wähle zuerst ein Datum.'; return; } try { const r = await rows(x.s); if (!form.isConnected || g('d').value !== d) return; const i = C.atOrBefore(r, d); if (i < 0) e.textContent = `Kurse gibt es erst ab ${day(r[0].t)}.`; else { g('p').value = plain(+r[i].c.toPrecision(6)); sum(); } } catch { e.textContent = 'Der Kurs konnte nicht geladen werden.'; } };
    form.onsubmit = ev => { ev.preventDefault(); const n = parse(g('n').value), p = parse(g('p').value), d = g('d').value; e.textContent = !(n > 0) ? 'Die Stückzahl muss größer als 0 sein.' : p === null || p < 0 ? 'Bitte einen Kaufkurs eingeben.' : d > today() ? 'Das Kaufdatum liegt in der Zukunft.' : ''; if (e.textContent) return; const r = { id: o?.id || uid(), s: x.s, n, p, d }; S.pos = o ? S.pos.map(z => z.id === o.id ? r : z) : [...S.pos, r]; const k = save(); shut(); toast(k ? 'Position gespeichert' : FULL); render(true); };
    if (g('w')) g('w').onclick = () => posSheet();
    if (o) g('x').onclick = () => { const all = S.pos; S.pos = all.filter(z => z.id !== o.id); save(); shut(); render(true); toast('Position gelöscht', () => { S.pos = all; save(); render(true); }); };
  });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-edit]'); if (b) posSheet(null, b.dataset.edit); });
const addBtn = '<button class="btn pri" data-act="pos">Position hinzufügen</button>';
VIEW.depot = (v, id) => DEPOT[at.sub](v, id);
const DEPOT = {
  positionen(v) {
    const D = S.pos.map(posVal).filter(Boolean).sort((a, b) => b.v - a.v), s = depotSum();
    v.innerHTML = `<h1>Depot</h1>${D.length ? `<div class="res"><div><span>Wert</span><b>${eur(s.v)}</b></div><div><span>Gewinn seit Kauf</span><b>${chg(s.v - s.c, seur)}</b><small>${ps(s.c ? s.v / s.c - 1 : null)}</small></div><div><span>Letzter Tag</span><b>${chg(s.d, seur)}</b><small>${ps(s.v - s.d ? s.d / (s.v - s.d) : null)}</small></div></div><section>${D.map(q => posRow(q.p)).join('')}</section>${addBtn}<p class="note">${D.some(q => q.old) ? `Der letzte Tag enthält ${D.filter(q => q.old).length} ${D.filter(q => q.old).length === 1 ? 'Position' : 'Positionen'} mit älterem Kurs nicht. ` : ''}Fremdwährungen sind für Kauf und heute zum aktuellen Wechselkurs umgerechnet. Währungsgewinne, Dividenden, Gebühren und Steuern sind nicht enthalten.</p>` : empty('Noch keine Positionen. Trage ein, was du gekauft hast, und die App rechnet Wert, Gewinn, Aufteilung und Risiko aus. Die Angaben bleiben auf diesem Gerät.', addBtn)}`;
  },
  aufteilung(v) {
    const D = S.pos.map(posVal).filter(Boolean), T = D.reduce((a, q) => a + q.v, 0); if (!D.length) { v.innerHTML = '<h1>Aufteilung</h1>' + empty('Dafür braucht es mindestens eine Position.', addBtn); return; }
    const by = f => { const m = new Map(); D.forEach(q => m.set(f(q.x), (m.get(f(q.x)) || 0) + q.v)); return [...m].map(([n, w]) => ({ n, v: w / T })).sort((a, b) => b.v - a.v); }, pos = by(x => x.n), top = pos[0];
    v.innerHTML = `<h1>Aufteilung</h1>${top.v > .25 && D.length > 1 ? `<p class="lead">${esc(top.n)} macht ${P[0].format(top.v)} deines Depots aus. Fällt dieser Wert um 20 %, verliert das Depot ${p1(top.v * .2)}.</p>` : ''}<div class="two">${sec('Positionen', bars(pos.slice(0, 12), p1, 1))}${sec('Klassen', bars(by(x => KL[x.k][0]), p1, 1))}${sec('Branchen und Gruppen', bars(by(x => x.sec), p1, 1))}${sec('Länder und Regionen', bars(by(x => x.land || 'Weltweit oder ohne Land'), p1, 1))}${sec('Handelswährung', bars(by(x => x.cur), p1, 1))}</div><p class="note">ETFs zählen als Ganzes, ihre Bestandteile sind nicht aufgeteilt.</p>`;
  },
  dividenden(v) {
    const D = S.pos.map(posVal).filter(Boolean), M = Array(12).fill(0), by = new Map(), since = C.back(LAST, { y: 1 }); if (!D.length) { v.innerHTML = '<h1>Dividenden</h1>' + empty('Dafür braucht es mindestens eine Position.', addBtn); return; }
    D.forEach(({ p, x }) => (x.dv || []).filter(d => d[0] > since).forEach(([d, a]) => { const q = a * p.n * x.eur; M[+d.slice(5, 7) - 1] += q; by.set(x, (by.get(x) || 0) + q); })); const T = M.reduce((a, b) => a + b, 0), V = D.reduce((a, q) => a + q.v, 0), C0 = D.reduce((a, q) => a + q.c, 0), MN = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
    v.innerHTML = `<h1>Dividenden</h1><p class="note">Was deine heutigen Stückzahlen in den letzten 12 Monaten ausgeschüttet hätten. Künftige Zahlungen können höher oder niedriger sein.</p>${T ? `<div class="res"><div><span>Pro Jahr</span><b>${eur(T)}</b></div><div><span>Im Schnitt pro Monat</span><b>${eur(T / 12)}</b></div><div><span>Rendite auf den Wert</span><b>${p1(T / V)}</b><small>${C0 ? p1(T / C0) + ' auf den Kaufpreis' : ''}</small></div></div><div class="two">${sec('Je Monat', bars(M.map((q, i) => ({ n: MN[i], v: q })), eur))}${sec('Je Position', bars([...by].sort((a, b) => b[1] - a[1]).map(([x, q]) => ({ n: x.n, v: q, h: href(x.s, 'dividenden') })), eur))}</div><p class="note">Zugeordnet nach Ex-Tag, das Geld kommt oft einige Tage bis Wochen später. Vor Steuern.</p>` : empty('Keiner deiner Werte hat in den letzten 12 Monaten etwas ausgeschüttet.')}`;
  },
  risiko(v, id) {
    const D = S.pos.map(posVal).filter(Boolean); v.innerHTML = '<h1>Depotrisiko</h1><div id="dr"></div>'; const box = $('#dr'); if (!D.length) { box.innerHTML = empty('Dafür braucht es mindestens eine Position.', addBtn); return; }
    const m = new Map(); D.forEach(q => m.set(q.x.s, (m.get(q.x.s) || 0) + q.p.n * q.x.eur)); const s = [...m.keys()];
    withRows(id, [...s, '^STOXX'], all => {
      const B = all.pop(), from = all.map(r => r[0].t).sort().at(-1), end = all.map(r => r.at(-1).t).sort()[0], dates = B.filter(b => b.t >= from && b.t <= end).map(b => b.t), idx = all.map(() => 0);
      const r = dates.map(t => { let c = 0; all.forEach((q, i) => { while (idx[i] + 1 < q.length && q[idx[i] + 1].t <= t) idx[i]++; c += q[idx[i]].a * m.get(s[i]); }); return { t, o: c, h: c, l: c, c, a: c, v: 0 }; });
      if (r.length < 60) { box.innerHTML = empty('Die gemeinsame Kurshistorie deiner Werte ist zu kurz.'); return; }
      box.innerHTML = `<p class="note">So hätte sich deine heutige Zusammensetzung vom ${day(r[0].t)} bis ${day(r.at(-1).t)} verhalten, zu heutigen Wechselkursen und inklusive Ausschüttungen.</p>${sec('Wert der heutigen Stückzahlen', '<div class="legend" id="dw-l"></div><div class="mini" id="dw"></div>')}` + riskHtml(r, { beta: C.beta(r, B), bn: 'STOXX Europe 600' });
      lineChart($('#dw'), [{ n: 'Wert', c: 'c1', area: true, d: r.map(q => ({ t: q.t, v: q.c })) }], q => N[0].format(q) + ' €', { legend: $('#dw-l') }); ddChart(r);
    }, box);
  },
  watchlist(v) {
    const L = list(), W = L.s.map(s => BY.get(s)).filter(Boolean), so = S.sort.wl || 'eigen'; const A = [...W]; if (so !== 'eigen') A.sort((a, b) => so === 'n' ? a.n.localeCompare(b.n, 'de') : (per(b, so) ?? -9) - (per(a, so) ?? -9));
    v.innerHTML = `<h1>Watchlists</h1><div class="bar">${seg('l-t', S.lists.map((l, i) => ['' + i, esc(l.n)]), '' + S.li)}<button id="l-new">Neue Liste</button></div><div class="bar"><select id="l-s" aria-label="Sortierung">${opts([['eigen', 'Eigene Reihenfolge'], ['n', 'Name'], ['d', 'Tag'], ['m1', '1 Monat'], ['y1', '1 Jahr']], so)}</select><button id="l-add">+ Wert</button><button id="l-ren">Umbenennen</button>${S.lists.length > 1 ? '<button id="l-del">Liste löschen</button>' : ''}</div>
    ${A.map(x => row(x, null, `${so === 'eigen' ? `<button class="ib" data-up="${esc(x.s)}" aria-label="${esc(x.n)} nach oben">${svg('<path d="M12 19V5M6 11l6-6 6 6"/>')}</button>` : ''}<button class="ib" data-rm="${esc(x.s)}" aria-label="${esc(x.n)} entfernen">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button>`)).join('') || empty('Diese Liste ist leer.')}`;
    const undo = (t, f) => { const o = structuredClone(S.lists), i = S.li; f(); save(); render(true); toast(t, () => { S.lists = o; S.li = i; save(); render(true); }); };
    const name = (t, val, f) => sheet(t, `<form>${field('l-n', 'Name', val, 'maxlength="30" autocomplete="off"')}<button class="btn pri">Speichern</button></form>`, b => { b.querySelector('form').onsubmit = e => { e.preventDefault(); const n = b.querySelector('#l-n').value.trim(); if (!n) return; f(n); save(); shut(); render(true); }; b.querySelector('#l-n').focus(); });
    v.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.closest('#l-t')) { S.li = +b.dataset.v; save(); render(true); } if (b.id === 'l-add') pickSheet(`Zu „${L.n}“ hinzufügen`, x => !L.s.includes(x.s), s => { L.s.push(s); save(); render(true); }); if (b.id === 'l-new') name('Neue Liste', '', n => { S.lists.push({ n, s: [] }); S.li = S.lists.length - 1; }); if (b.id === 'l-ren') name('Liste umbenennen', L.n, n => { L.n = n; }); if (b.id === 'l-del') undo(`Liste „${L.n}“ gelöscht`, () => { S.lists.splice(S.li, 1); S.li = 0; }); if (b.dataset.rm) undo('Entfernt', () => { L.s = L.s.filter(s => s !== b.dataset.rm); }); if (b.dataset.up) { const i = L.s.indexOf(b.dataset.up); if (i > 0) { L.s.splice(i - 1, 0, L.s.splice(i, 1)[0]); save(); render(true); } } };
    v.onchange = e => { if (e.target.id === 'l-s') { S.sort.wl = e.target.value; save(); render(true); } };
  },
  alarme(v) {
    const on = hits(), off = S.al.filter(a => !on.includes(a) && BY.has(a.s));
    v.innerHTML = `<h1>Alarme</h1><p class="note">Alarme werden beim Öffnen der App geprüft, mit dem letzten Schlusskurs oder bei Krypto mit dem Live-Kurs. Mitteilungen aufs Handy sind nicht möglich.</p><div class="bar"><button class="btn pri" id="al-n">Neuer Alarm</button></div>${on.length ? sec('Ausgelöst', on.map(alarmRow).join('')) : ''}${off.length ? sec('Warten', off.map(alarmRow).join('')) : ''}${S.al.length ? '' : empty('Noch keine Alarme gesetzt.')}`;
    $('#al-n').onclick = () => pickSheet('Alarm für welchen Wert?', () => true, alertSheet);
  },
  notizen(v) {
    const a = Object.entries(S.note).filter(([s, n]) => BY.has(s) && (n.r || n.t)).sort((p, q) => (q[1].r || 0) - (p[1].r || 0));
    v.innerHTML = `<h1>Notizen</h1>${a.map(([s, n]) => `<a class="nt" href="${href(s, 'notizen')}"><b>${esc(BY.get(s).n)}</b> <span>${'★'.repeat(n.r || 0)}</span><p>${esc((n.t || '').slice(0, 280))}</p></a>`).join('') || empty('Sterne und Notizen vergibst du bei jedem Wert unter „Notizen“. Hier siehst du sie gesammelt.')}`;
  }
};
