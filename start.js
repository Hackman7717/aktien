// Überblick: Märkte, Alarme, Depot, Watchlist, Bewegungen, Branchen, beste Noten
const card = x => `<a class="card" href="${href(x.s)}"><span>${esc(x.n)}</span><b>${pspan(x)}</b><small>${dspan(x)}</small><span class="sp ${slope(x.p.spark)}">${spark(x.p.spark, 100, 30)}</span></a>`;
const movers = (a, k, n) => { const q = a.filter(x => ok(per(x, k)) && (k !== 'd' || x.live || fresh(x))).sort((x, y) => per(y, k) - per(x, k)); return [q.filter(x => per(x, k) > 0).slice(0, n), q.filter(x => per(x, k) < 0).slice(-n).reverse()]; };
const alarmRow = a => { const x = BY.get(a.s); return x ? `<div class="r"><a href="${href(a.s)}"><span class="nm"><b>${esc(x.n)}</b><small>${a.o === '>' ? 'mindestens' : 'höchstens'} ${px(a.v, x)}</small></span><span class="v">${pspan(x)}<small>${hits().includes(a) ? 'ausgelöst' : 'noch ' + ps(a.v / price(x) - 1)}</small></span></a><button class="ib" data-act="delal" data-id="${esc(a.id)}" aria-label="Alarm löschen">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>` : ''; };
const SEC = [['depot', 'Dein Depot'], ['maerkte', 'Märkte'], ['alarme', 'Ausgelöste Alarme'], ['liste', 'Watchlist'], ['gewinner', 'Gewinner des Tages'], ['verlierer', 'Verlierer des Tages'], ['branchen', 'Branchen am letzten Tag'], ['noten', 'Höchste Noten']];
const startOrder = () => { const a = S.st.filter(q => SEC.some(z => z[0] === q)); return a.length ? a : SEC.map(q => q[0]); };
const startSheet = () => arrange('Überblick anpassen', 'Ordne die Abschnitte und blende aus, was du nicht brauchst. Alarme erscheinen nur, wenn einer ausgelöst hat.', SEC, startOrder, a => { S.st = a; });
VIEW.start = v => {
  const A = ALL.filter(isStock), [up, dn] = movers(A, 'd', 5), on = hits(), D = S.pos.length ? depotSum() : null, W = list().s.map(s => BY.get(s)).filter(Boolean);
  const secs = [...new Set(A.map(x => x.sec))].map(s => { const q = A.filter(x => x.sec === s && ok(dch(x)) && fresh(x) && ok(x.sc.m.cap)), w = q.reduce((a, x) => a + x.sc.m.cap * x.eur, 0); return { n: s, v: w ? q.reduce((a, x) => a + dch(x) * x.sc.m.cap * x.eur, 0) / w : 0 }; }).sort((a, b) => b.v - a.v);
  const top = A.filter(x => ok(x.sc.total)).sort((a, b) => b.sc.total - a.sc.total).slice(0, 5);
  const depot = D ? `<a class="sum" href="#depot/positionen"><b>${eur(D.v)}</b><span>${chg(D.v - D.c, seur)} (${ps(D.c ? D.v / D.c - 1 : null)}) seit Kauf</span><span>${chg(D.d, seur)} am letzten Tag</span></a>` : '';
  const by = new Map(); if (D) S.pos.map(posVal).filter(q => q && q.d).forEach(q => by.set(q.x, (by.get(q.x) || 0) + q.d)); const why = [...by].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3);
  // Alles Eigene liegt nur auf dem Gerät: nach einem Monat ohne Sicherung einmal freundlich erinnern.
  const old = S.pos.length + Object.keys(S.note).length > 2 && (!S.bak || Date.parse(today()) - Date.parse(S.bak) > 30 * 864e5);
  const P = {
    depot: [1, () => D ? sec('Dein Depot', depot + (why.length ? `<p class="note mv">Am meisten bewegt: ${why.map(([x, d]) => `<a href="${href(x.s)}">${esc(x.n)}</a> ${chg(d, seur)}`).join(', ')}</p>` : '') + (old ? `<p class="note mv">${S.bak ? `Letzte Sicherung am ${day(S.bak)}.` : 'Du hast noch keine Sicherung.'} <a href="#mehr">Jetzt sichern</a></p>` : ''), '<a href="#depot/positionen">Zum Depot</a>') : sec('Dein Depot', empty('Trage deine Käufe ein, dann siehst du hier Wert und Gewinn.', '<button class="btn" data-act="pos">Position hinzufügen</button>'))],
    maerkte: [1, () => `<div class="sth mk"><h2>Märkte</h2><button id="s-p">Werte wählen</button></div><div class="cards">${S.puls.map(s => BY.get(s)).filter(Boolean).map(card).join('')}</div>`],
    alarme: [1, () => on.length ? sec('Ausgelöste Alarme', on.map(alarmRow).join(''), '<a href="#depot/alarme">Alle Alarme</a>') : ''],
    liste: [0, () => sec(esc(list().n), W.length ? W.slice(0, 8).map(x => row(x)).join('') : empty('Diese Watchlist ist leer. Suche einen Wert und tippe auf den Stern.'), '<a href="#depot/watchlist">Watchlists</a>')],
    gewinner: [0, () => sec('Gewinner des Tages', up.map(x => row(x)).join('') || empty('Keine Aktie im Plus.'), '<a href="#maerkte/bewegung">Mehr</a>')],
    verlierer: [0, () => sec('Verlierer des Tages', dn.map(x => row(x)).join('') || empty('Keine Aktie im Minus.'), '<a href="#maerkte/bewegung">Mehr</a>')],
    branchen: [0, () => sec('Branchen am letzten Tag', bars(secs, ps2), '<a href="#maerkte/karte">Heatmap</a>')],
    noten: [0, () => sec('Höchste Noten', top.map(x => row(x, `<b>${n0(x.sc.total)}</b><small>von 100</small>`)).join(''), '<a href="#maerkte/aktie">Screener</a>')]
  };
  // Schmale Abschnitte, die aufeinander folgen, teilen sich auf breiten Bildschirmen eine Reihe.
  let html = '', two = ''; const flush = () => { if (two) html += `<div class="two">${two}</div>`; two = ''; }; for (const k of startOrder()) { const [wide, f] = P[k]; if (wide) { flush(); html += f(); } else two += f(); } flush();
  v.innerHTML = `<div class="mh"><h1>Überblick</h1><div class="g"><button id="s-o">Anpassen</button></div></div><p class="note">Schlusskurse, die meisten vom ${day(LAST)}${ALL.some(x => x.live) ? ', Krypto live' : ''}</p>${html}`;
  $('#s-o').onclick = startSheet; if ($('#s-p')) $('#s-p').onclick = pulsSheet;
};
function pulsSheet() {
  sheet('Märkte im Überblick', `<p class="note">Bis zu zwölf Werte, in dieser Reihenfolge.</p>${S.puls.map(s => BY.get(s)).filter(Boolean).map(x => `<div class="r"><span class="pl">${esc(x.n)}</span><button class="ib" data-u="${esc(x.s)}" aria-label="${esc(x.n)} nach oben">${svg('<path d="M12 19V5M6 11l6-6 6 6"/>')}</button><button class="ib" data-r="${esc(x.s)}" aria-label="${esc(x.n)} entfernen">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>`).join('')}<div class="g">${S.puls.length < 12 ? '<button class="btn pri" id="pu-a">Wert hinzufügen</button>' : ''}<button class="btn" id="pu-0">Standard</button></div>`, b => {
    const again = () => { save(); render(true); pulsSheet(); };
    b.onclick = e => { const q = e.target.closest('button'); if (!q) return; const i = S.puls.indexOf(q.dataset.u); if (q.dataset.r) { S.puls = S.puls.filter(s => s !== q.dataset.r); again(); } if (i > 0) { S.puls.splice(i - 1, 0, S.puls.splice(i, 1)[0]); again(); } if (q.id === 'pu-0') { S.puls = [...START.puls]; again(); } if (q.id === 'pu-a') pickSheet('Wert hinzufügen', x => !S.puls.includes(x.s), s => { S.puls.push(s); again(); }); };
  });
}
