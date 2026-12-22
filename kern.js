// Kern: Formate, Zustand, Daten, Navigation, Suche, Dialog. Die Ansichten liegen in eigenen Dateien und tragen sich in VIEW ein.
const C = Calc, LC = LightweightCharts, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], ok = C.num, no = '–';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- Zahlen
const nf = (d, o) => new Intl.NumberFormat('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d, signDisplay: 'negative', ...o }), N = [0, 1, 2, 3, 4, 5, 6].map(d => nf(d)), P = [0, 1, 2].map(d => nf(d, { style: 'percent' })), PS = [0, 1, 2].map(d => nf(d, { style: 'percent', signDisplay: 'exceptZero' })), NS2 = nf(2, { signDisplay: 'exceptZero' });
const n0 = v => ok(v) ? N[0].format(v) : no, n1 = v => ok(v) ? N[1].format(v) : no, n2 = v => ok(v) ? N[2].format(v) : no, p1 = v => ok(v) ? P[1].format(v) : no, ps = v => ok(v) ? PS[1].format(v) : no, ps2 = v => ok(v) ? PS[2].format(v) : no;
const SYM = { EUR: '€', USD: '$', GBP: '£' }, cu = c => SYM[c] || c || '';
const money = (v, cur) => !ok(v) ? no : (Math.abs(v) >= 1e12 ? N[2].format(v / 1e12) + ' Bio.' : Math.abs(v) >= 1e9 ? N[1].format(v / 1e9) + ' Mrd.' : N[0].format(v / 1e6) + ' Mio.') + (cur ? ' ' + cu(cur) : '');
const eur = v => ok(v) ? N[Math.abs(v) >= 1e5 ? 0 : 2].format(v) + ' €' : no;
const digits = (v, x) => x?.k === 'devise' ? 4 : Math.abs(v) >= 1 || !v ? 2 : Math.abs(v) >= .01 ? 4 : 6;
const num = (v, x) => ok(v) ? N[digits(v, x)].format(v) : no;
const unit = x => x.k === 'index' || x.k === 'devise' ? '' : x.k === 'zins' ? '%' : cu(x.cur);
const px = (v, x) => ok(v) ? num(v, x) + (unit(x) ? ' ' + esc(unit(x)) : '') : no;
const col = v => !ok(v) || Math.abs(v) < 5e-5 ? '' : v > 0 ? 'up' : 'down', chg = (v, f = ps) => `<span class="${col(v)}">${f(v)}</span>`;
const day = t => t ? t.slice(0, 10).split('-').reverse().join('.') : no;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), parse = s => { const t = String(s).trim().replace(/\s/g, ''); const v = Number(/^\d{1,3}(\.\d{3})+$/.test(t) || t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return t && isFinite(v) ? v : null; };
const plain = v => String(v).replace('.', ',');

const KL = { aktie: ['Aktien', 'Aktie'], etf: ['ETFs', 'ETF'], index: ['Indizes', 'Index'], rohstoff: ['Rohstoffe', 'Rohstoff'], devise: ['Devisen', 'Währungspaar'], krypto: ['Krypto', 'Kryptowährung'], zins: ['Zinsen', 'Rendite'], csv: ['Eigene Daten', 'Eigene Daten'] };
const K = {
  pe: ['KGV', n1, -1, 'Marktwert geteilt durch den Gewinn der letzten 12 Monate'], evx: ['EV/EBITDA', n1, -1, 'Unternehmenswert inklusive Schulden zu operativem Ergebnis vor Abschreibungen'], fy: ['Free-Cashflow-Rendite', p1, 1, 'Freier Mittelzufluss geteilt durch Marktwert'], pb: ['KBV', n1, -1, 'Marktwert zu Buchwert'], ps: ['KUV', n1, -1, 'Marktwert zu Umsatz'],
  roe: ['Eigenkapitalrendite', p1, 1, 'Gewinn zu Eigenkapital'], om: ['Operative Marge', p1, 1, 'Operatives Ergebnis zu Umsatz'], fm: ['Free-Cashflow-Marge', p1, 1, 'Freier Mittelzufluss zu Umsatz'], nm: ['Nettomarge', p1, 1, 'Gewinn zu Umsatz'],
  gr: ['Umsatzwachstum pro Jahr', ps, 1, 'Durchschnitt über bis zu 3 Geschäftsjahre'], gn: ['Gewinnwachstum pro Jahr', ps, 1, 'Durchschnitt über bis zu 3 Geschäftsjahre, nur wenn Anfang und Ende positiv sind'],
  lev: ['Nettoschulden/EBITDA', n1, -1, 'Jahre operatives Ergebnis, um die Nettoschulden zu tilgen; negativ bedeutet Nettoguthaben'], eqr: ['Eigenkapitalquote', p1, 1, 'Eigenkapital zu Bilanzsumme'], cr: ['Liquidität 3. Grades', n2, 1, 'Kurzfristiges Vermögen zu kurzfristigen Schulden'], vol: ['Volatilität 1 Jahr', p1, -1, 'Schwankung der Tagesrenditen, aufs Jahr gerechnet'],
  r200: ['Abstand zur 200-Tage-Linie', ps, 1, 'Kurs relativ zum Durchschnitt der letzten 200 Handelstage'], y1: ['Kurs 1 Jahr', ps, 1, 'Kursveränderung ohne Dividende'], m6: ['Kurs 6 Monate', ps, 1, 'Kursveränderung ohne Dividende'], dy: ['Dividendenrendite', p1, 1, 'Ausschüttungen der letzten 12 Monate zu Kurs']
};
// Zweiter Satz im Erklärblatt: wie man die Zahl liest
const WHY = { pe: 'Ein KGV von 20 heißt: Du zahlst das 20-Fache eines Jahresgewinns. Niedrig kann günstig sein oder ein Zeichen, dass der Markt sinkende Gewinne erwartet.', evx: 'Anders als das KGV rechnet diese Zahl die Schulden mit ein. Sie eignet sich deshalb besser, um verschieden finanzierte Firmen zu vergleichen.', fy: 'So viel Geld bleibt nach allen Investitionen übrig, gemessen am Preis der ganzen Firma.', pb: 'Unter 1 kostet die Firma weniger als ihr Eigenkapital in den Büchern. Vor allem bei Banken und Versicherern üblich.', ps: 'Hilft bei Firmen, die noch keinen Gewinn machen.', roe: 'Wie gut die Firma mit dem Geld der Eigentümer arbeitet. Hohe Schulden treiben die Zahl ebenfalls nach oben.', om: 'Was von 100 Euro Umsatz im laufenden Geschäft hängen bleibt, vor Zinsen und Steuern.', fm: 'Was von 100 Euro Umsatz am Ende frei auf dem Konto landet.', nm: 'Was von 100 Euro Umsatz als Gewinn übrig bleibt.', gr: 'Übernahmen zählen mit, deshalb ist nicht jedes Wachstum aus eigener Kraft.', gn: 'Gewinne schwanken stärker als Umsätze. Ein schwaches Anfangsjahr lässt das Wachstum größer aussehen.', lev: 'Bis etwa 2 gilt als entspannt, ab 4 als hoch. Versorger und Immobilienfirmen liegen oft darüber.', eqr: 'Je höher der Anteil, desto mehr Verluste kann die Firma verkraften.', cr: 'Über 1 heißt: Was in einem Jahr fällig wird, ist durch kurzfristig verfügbares Vermögen gedeckt.', vol: 'Bei 20 % lag die Jahresrendite in etwa zwei von drei Jahren höchstens 20 Punkte vom Mittel entfernt. Ruhige Aktien liegen bei 15 bis 20 %, Bitcoin oft über 40 %.', r200: 'Viele nutzen die Linie als groben Trendmesser: darüber aufwärts, darunter abwärts.', dy: 'Eine sehr hohe Rendite entsteht oft, weil der Kurs gefallen ist. Dann kann eine Kürzung folgen.' };
const PER = [['d', 'Tag'], ['w1', '1 Woche'], ['m1', '1 Monat'], ['m3', '3 Monate'], ['ytd', 'Jahr bisher'], ['y1', '1 Jahr'], ['y3', '3 Jahre'], ['y5', '5 Jahre']];

// ---------- Zustand
const KEY = 'aktien-app', uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const FILTER = { land: '', sec: '', min: '', pe: '', dy: '', gr: '', lev: '' };
const START = { v: 2, lists: [{ n: 'Favoriten', s: ['SAP.DE', 'ALV.DE', 'AAPL', 'MSFT', 'NVDA', 'EUNL.DE', 'GC=F', 'BTC-EUR'] }], li: 0, cmp: [], puls: ['^GDAXI', '^STOXX50E', '^GSPC', '^NDX', 'GC=F', 'BZ=F', 'EURUSD=X', 'BTC-EUR'], cr: '1J', cd: true, w: {}, type: 'candle', itv: 'A', tip: false, ev: true, range: '1J', log: false, ind: { sma50: 1, sma200: 1, vol: 1 }, draw: {}, val: {}, note: {}, f: FILTER, sort: {}, pos: [], al: [], rec: [], theme: '', mk: {}, mv: [], mt: [], st: [], len: { sma20: 20, sma50: 50, sma200: 200, ema20: 20, boll: 20, rsi: 14 }, live: true, bak: '', bakN: 0, mp: 'd', plan: { s: 'EUNL.DE', rate: 100, once: 0, y: 5 }, zz: { start: 1000, rate: 100, r: 6, y: 20 }, pg: { depot: 10000, risk: 1, kauf: 100, stop: 90 }, wr: { v: 100, a: 'EUR', b: 'USD' } };
const mem = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), DAY = /^\d{4}-\d\d-\d\d$/;
// Gespeicherten oder importierten Stand übernehmen, auch aus Version 1. Jedes Feld wird geprüft, denn eine Sicherung kann beschädigt oder fremd sein.
const str = (v, n = 40) => typeof v === 'string' ? v.slice(0, n) : '', syms = (a, n = 400) => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string'))].slice(0, n) : [], one = (v, a, d) => a.includes(v) ? v : d, map = (o, f) => { const r = {}; if (isObj(o)) for (const [k, v] of Object.entries(o)) { const q = f(v, k); if (q !== undefined && k !== '__proto__') r[k] = q; } return r; };
const nums = (d, o) => map(d, (v, k) => typeof v === 'number' ? (ok(o?.[k]) ? o[k] : v) : typeof o?.[k] === 'string' ? str(o[k]) : v);
// Einstellungen einer Marktliste prüfen. Welche Spalten es gibt, weiß erst maerkte.js und siebt dort noch einmal.
function adoptLook(o) {
  if (!isObj(o)) return; const f = isObj(o.f) ? o.f : {}, lim = q => ok(q) ? q : null, r = { m: one(o.m, ['', 'L', 'T'], ''), d: o.d === true, g: one(o.g, ['', 'sec', 'land'], ''), p: o.p !== false, f: { sec: syms(f.sec, 60), land: syms(f.land, 60), w: f.w === true, r: map(f.r, q => Array.isArray(q) && (ok(q[0]) || ok(q[1])) ? [lim(q[0]), lim(q[1])] : undefined) } };
  if (Array.isArray(o.c) && o.c.length) r.c = syms(o.c, 40); if (Array.isArray(o.s) && typeof o.s[0] === 'string') r.s = [o.s[0], o.s[1] === 1 ? 1 : -1]; return r;
}
function adopt(o) {
  const s = structuredClone(START); if (!isObj(o)) return s; const point = p => Array.isArray(p) && DAY.test(p[0]) && ok(p[1]);
  s.lists = (Array.isArray(o.lists) ? o.lists : Array.isArray(o.watch) ? [{ n: 'Favoriten', s: o.watch }] : s.lists).filter(isObj).map(l => ({ n: str(l.n, 30) || 'Liste', s: syms(l.s) })); if (!s.lists.length) s.lists = structuredClone(START.lists);
  s.li = clamp(o.li | 0, 0, s.lists.length - 1); s.cmp = syms(o.cmp, 6); s.rec = syms(o.rec, 12); s.puls = Array.isArray(o.puls) ? syms(o.puls, 12) : s.puls;
  s.cr = one(o.cr, ['3M', '6M', 'YTD', '1J', '3J', '5J'], s.cr); s.range = one(o.range, ['1M', '3M', '6M', 'YTD', '1J', '3J', '5J', '10J', 'Max'], s.range); s.type = one(o.type, ['candle', 'bar', 'line', 'area'], s.type); s.itv = one(o.itv, ['A', 'D', 'W', 'M'], s.itv); s.mp = one(o.mp, ['d', 'w1', 'm1', 'ytd', 'y1'], s.mp); s.theme = one(o.theme, ['', 'light', 'dark'], '');
  for (const k of ['cd', 'log', 'live', 'tip', 'ev']) if (typeof o[k] === 'boolean') s[k] = o[k];
  s.bak = DAY.test(o.bak) ? o.bak : '';
  s.w = map(o.w, (v, k) => C.CATS.some(c => c.k === k) && ok(v) ? clamp(v, 0, 50) : undefined); if (isObj(o.ind)) s.ind = map(o.ind, v => v ? 1 : 0);
  s.draw = map(o.draw, v => Array.isArray(v) ? v.filter(d => isObj(d) && (d.k === 'level' ? ok(d.p) : (d.k === 'trend' || d.k === 'fib') && point(d.a) && point(d.b))).slice(-60) : undefined);
  s.val = map(o.val, v => isObj(v) ? { base: v.base === 'eps' ? 'eps' : 'fcf', ...map(v, (q, k) => ['fcf', 'eps', 'g', 'r', 'tg', 'pe'].includes(k) && ok(q) ? q : undefined) } : undefined);
  s.note = map(o.note, v => isObj(v) ? { r: clamp(v.r | 0, 0, 5), t: str(v.t, 20000), d: DAY.test(v.d) ? v.d : '' } : undefined);
  if (o.v && isObj(o.f)) { s.f = map({ ...FILTER, ...o.f }, v => typeof v === 'string' ? str(v) : ok(v) ? v : ''); s.sort = map(o.sort, (v, k) => k === 'wl' ? str(v) || undefined : Array.isArray(v) && typeof v[0] === 'string' && (v[1] === 1 || v[1] === -1) ? [v[0], v[1]] : undefined); }
  s.mk = map(o.mk, (v, k) => KL[k] ? adoptLook(v) : undefined); s.mv = (Array.isArray(o.mv) ? o.mv : []).filter(q => isObj(q) && KL[q.k] && str(q.n, 30) && Array.isArray(q.c) && Array.isArray(q.s)).slice(0, 40).map(q => ({ ...adoptLook(q), n: str(q.n, 30), k: q.k })).filter(q => q.c && q.s);
  s.mt = syms(o.mt, 12); s.st = syms(o.st, 12); s.len = map(START.len, (v, k) => ok(o.len?.[k]) ? clamp(Math.round(o.len[k]), 2, 400) : v);
  if (o.v && !o.mk && isObj(o.f)) { // Filter aus der Zeit vor den eigenen Ansichten mitnehmen
    const q = s.f, r = {}; for (const [a, b, i] of [['min', 'score', 0], ['pe', 'pe', 1], ['dy', 'dy', 0], ['gr', 'gr', 0], ['lev', 'lev', 1]]) if (ok(q[a])) { r[b] = [null, null]; r[b][i] = q[a]; }
    if (Object.keys(r).length || q.sec || q.land) s.mk.aktie = adoptLook({ f: { r, sec: q.sec ? [q.sec] : [], land: q.land ? [q.land] : [] } }); for (const k of ['min', 'pe', 'dy', 'gr', 'lev', 'sec', 'land']) s.f[k] = '';
  }
  s.pos = (Array.isArray(o.pos) ? o.pos : []).filter(p => isObj(p) && typeof p.s === 'string' && ok(p.n) && p.n > 0 && ok(p.p) && p.p >= 0).map(p => ({ id: str(p.id) || uid(), s: p.s, n: p.n, p: p.p, d: DAY.test(p.d) ? p.d : '' }));
  s.al = (Array.isArray(o.al) ? o.al : []).filter(a => isObj(a) && typeof a.s === 'string' && ok(a.v)).map(a => ({ id: str(a.id) || uid(), s: a.s, o: a.o === '<' ? '<' : '>', v: a.v }));
  for (const k of ['plan', 'zz', 'pg', 'wr']) s[k] = nums(START[k], o[k]); return s;
}
const adoptOwn = o => map(o, (v, k) => { if (!k.startsWith('CSV:') || !isObj(v) || !Array.isArray(v.rows)) return; const r = v.rows.filter(q => Array.isArray(q) && DAY.test(q[0]) && q.length === 7 && q.slice(1).every(ok) && q[4] > 0); return r.length > 1 ? { n: str(v.n) || k.slice(4, 44), rows: r } : undefined; });
let S = adopt(mem.get(KEY));
// Gibt zurück, ob wirklich gespeichert wurde. Ein altes „Rückgängig“ verschwindet, weil es neuere Änderungen verwerfen würde.
function save() { const e = $('#toast'); if (e.dataset.undo) { e.hidden = true; delete e.dataset.undo; } return mem.set(KEY, S); }
const FULL = 'Der Speicher ist voll. Die Änderung gilt nur bis zum Schließen der App.';
// Zweites Fenster derselben App: dessen Änderungen übernehmen statt überschreiben.
addEventListener('storage', e => { if (e.key === KEY && ALL.length) { S = adopt(mem.get(KEY)); rescore(); if (!$('#sheet').open && !typing()) render(true); } });
const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);

// ---------- Daten
let ALL = [], BY = new Map(), MED = {}, LAST = ''; const PR = new Map(); let own = adoptOwn(mem.get(KEY + '-csv'));
const file = s => s.replace(/[\^=]/g, '');
function rows(s) {
  if (!PR.has(s)) PR.set(s, Daten.text('data/p/' + encodeURIComponent(file(s)) + '.csv').then(C.readPrices).catch(e => { PR.delete(s); throw e; }));
  return PR.get(s);
}
function addOwn(s, o) { const r = o.rows.map(([t, op, h, l, c, a, v]) => ({ t, o: op, h, l, c, a, v })); PR.set(s, Promise.resolve(r)); const x = { k: 'csv', s, n: o.n, cur: '', sec: 'Import', land: '', p: C.summary(r) }; ALL = ALL.filter(q => q.s !== s).concat(x); BY.set(s, x); }
function rescore() { ALL.forEach(x => { x.sc = C.score(x, S.w); }); for (const k in K) MED[k] = C.median(ALL.filter(x => x.k === 'aktie').map(x => x.sc.m[k])); }
// Wochenkurse seit Börsenstart, nur für den weiten Blick zurück. Fehlen sie, reicht der Chart eben nur fünf Jahre.
const WK = new Map();
function weeks(s) { if (!WK.has(s)) WK.set(s, s.startsWith('CSV:') ? Promise.resolve([]) : Daten.text('data/w/' + encodeURIComponent(file(s)) + '.csv').then(t => C.readPrices(t).filter(r => r.c > 0).map(r => ({ ...r, v: 0 }))).catch(() => { WK.delete(s); return []; })); return WK.get(s); }
// Wochenkurse vor dem ersten Tageskurs, damit beide Reihen lückenlos aneinander passen
const before = (w, d) => { const m = C.resample(d.slice(0, 1), 'W')[0].t, k = new Date(Date.parse(m) - ((new Date(m).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); return w.filter(r => r.t < k); };
const isStock = x => x.k === 'aktie', price = x => x.live ? x.live.v : x.p.last, dch = x => x.live ? x.live.c : ok(x.p.prev) && x.p.prev ? x.p.last / x.p.prev - 1 : null;
const per = (x, k) => k === 'd' ? dch(x) : x.p[k] ?? null;
// Bei Renditen zählt der Abstand in Prozentpunkten, nicht die relative Änderung.
const dtext = x => x.k === 'zins' ? (ok(x.p.prev) ? NS2.format(x.p.last - x.p.prev) + ' Pp.' : no) : ps2(dch(x));
const dspan = x => `<span class="${x.live || fresh(x) ? col(dch(x)) : ''}" data-ch="${esc(x.s)}">${dtext(x)}</span>`, pspan = x => `<span data-px="${esc(x.s)}">${px(price(x), x)}</span>`;
const fresh = x => x.p.date >= LAST || (Date.parse(LAST) - Date.parse(x.p.date)) <= 864e5; // für Tagesvergleiche nur Kurse vom letzten Handelstag
const list = () => S.lists[S.li], watched = s => S.lists.some(l => l.s.includes(s)), href = (s, v) => '#wert/' + encodeURIComponent(s) + (v ? '/' + v : '');

// ---------- Bausteine
const ICON = { start: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>', maerkte: '<path d="M4 20V10M10 20V4M16 20v-8M20 20H4"/>', vergleich: '<path d="M4 17l5-6 4 3 7-9M4 9l5 2 5 5 6-1"/>', depot: '<path d="M4 8h16v11H4zM9 8V5h6v3M4 13h16"/>', werkzeuge: '<path d="M6 3h12v18H6zM9 7h6M9 12h1M14 12h1M9 16h1M14 16h1"/>' };
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const star = (x, on = watched(x.s)) => `<button class="ib star${on ? ' on' : ''}" data-act="star" data-s="${esc(x.s)}" aria-pressed="${on}" aria-label="${esc(x.n)} ${on ? 'von der Watchlist nehmen' : 'beobachten'}">${svg('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.500 9.700l5.900-.8z"/>')}</button>`;
const slope = a => a?.length ? col(a.at(-1) / a[0] - 1) : '';
function spark(a, w = 64, h = 28) { if (!a || a.length < 2) return ''; const lo = Math.min(...a), k = Math.max(...a) - lo || 1; return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline vector-effect="non-scaling-stroke" points="${a.map((v, i) => (i / (a.length - 1) * (w - 2) + 1).toFixed(1) + ',' + (h - 2 - (v - lo) / k * (h - 4)).toFixed(1)).join(' ')}"/></svg>`; }
// Listenzeile für jeden Wert, überall gleich. extra: eigene rechte Spalte.
const row = (x, extra, tail = '') => `<div class="r"><a href="${href(x.s)}"><span class="nm"><b>${esc(x.n)}</b><small>${esc(x.s)}${x.live ? ' · live' : fresh(x) ? '' : ' · ' + day(x.p.date)}</small></span><span class="sp ${slope(x.p.spark)}">${spark(x.p.spark)}</span><span class="v">${extra ?? `${pspan(x)}<small>${dspan(x)}</small>`}</span></a>${tail}</div>`;
const seg = (id, items, cur, act = 'seg') => `<div class="g" id="${id}" role="group">${items.map(([v, n]) => `<button data-act="${act}" data-v="${esc(v)}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div>`;
const info = (n, t) => `<button type="button" class="inf" data-act="info" data-t="${esc(t)}">${n}</button>`; // Kennzahl zum Antippen, Erklärung im Blatt
const kv = a => `<dl class="kv">${a.filter(Boolean).map(([k, v, t]) => `<div><dt>${t ? info(k, t) : k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const bars = (a, f, max = Math.max(...a.map(i => Math.abs(i.v)), 1e-9)) => `<div class="bars">${a.map(i => `<div><span>${i.h ? `<a href="${i.h}">${esc(i.n)}</a>` : esc(i.n)}</span><div class="m"><i class="${i.v < 0 ? 'neg' : ''}" style="width:${Math.abs(i.v) / max * 100}%${i.c ? `;background:${i.c}` : ''}"></i></div><b>${f(i.v)}</b></div>`).join('')}</div>`;
const sec = (t, body, link) => `<section><div class="sth"><h2>${t}</h2>${link || ''}</div>${body}</section>`;
const empty = (t, b) => `<div class="empty"><p>${t}</p>${b || ''}</div>`;
const opts = (a, cur) => a.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(n)}</option>`).join('');
const assetOpts = (cur, f = () => true) => Object.keys(KL).map(k => { const a = ALL.filter(x => x.k === k && f(x)).sort((p, q) => p.n.localeCompare(q.n, 'de')); return a.length ? `<optgroup label="${KL[k][0]}">${opts(a.map(x => [x.s, x.n]), cur)}</optgroup>` : ''; }).join('');
const field = (id, label, v, attr = 'inputmode="decimal"') => `<label for="${id}">${esc(label)}<input id="${id}" value="${esc(typeof v === 'number' ? plain(v) : v)}" ${attr}></label>`;

let tt = 0;
function toast(t, undo, label = 'Rückgängig') { const e = $('#toast'); e.innerHTML = `<span>${esc(t)}</span>${undo ? `<button>${label}</button>` : ''}`; if (undo && label === 'Rückgängig') e.dataset.undo = 1; else delete e.dataset.undo; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => { e.hidden = true; }, undo ? 6000 : 3500); if (undo) e.querySelector('button').onclick = () => { e.hidden = true; undo(); }; }
function sheet(title, html, bind) { $('#sheet-t').textContent = title; $('#sheet-b').innerHTML = html; $('#sheet-b').onchange = $('#sheet-b').onclick = null; const d = $('#sheet'); if (!d.open) d.showModal(); $('#toast').hidden = true; bind?.($('#sheet-b')); }
const shut = () => $('#sheet').close();
{ // Blatt am Kopf nach unten wischen schließt es
  const d = $('#sheet'), h = d.querySelector('.sh'); let y0 = null, dy = 0; const end = () => { if (y0 === null) return; y0 = null; d.style.transition = 'transform .18s'; d.style.transform = ''; if (dy > 90) shut(); setTimeout(() => { d.style.transition = ''; }, 200); };
  h.addEventListener('touchstart', e => { if (e.touches.length === 1 && !e.target.closest('button')) { y0 = e.touches[0].clientY; dy = 0; } }, { passive: true });
  h.addEventListener('touchmove', e => { if (y0 === null) return; e.preventDefault(); dy = Math.max(0, e.touches[0].clientY - y0); d.style.transform = `translateY(${dy}px)`; }, { passive: false }); h.addEventListener('touchend', end); h.addEventListener('touchcancel', end);
}
$('#sheet-x').onclick = shut; $('#sheet').onclick = e => { if (e.target === $('#sheet')) shut(); };

// ---------- Farben und Charts
const probe = document.body.appendChild(document.createElement('i')); probe.hidden = true;
const css = v => { probe.style.color = `var(--${v})`; return getComputedStyle(probe).color; }, fade = (c, a) => c.replace(/^rgb\(([^)]+)\)$/, (_, x) => `rgba(${x}, ${a})`), SER = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
let cleanup = [];
function lwc(el, o = {}, fmt = n2) {
  const c = LC.createChart(el, { autoSize: true, layout: { background: { color: css('bg') }, textColor: css('mute'), fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, attributionLogo: true, panes: { separatorColor: css('line') } }, grid: { vertLines: { visible: false }, horzLines: { color: css('line') } }, rightPriceScale: { borderColor: css('line') }, timeScale: { borderColor: css('line'), rightOffset: 3, minBarSpacing: .1 }, crosshair: { mode: 0 }, localization: { priceFormatter: fmt, locale: 'de-DE', dateFormat: 'dd.MM.yyyy' }, ...o });
  const f = () => c.remove(); f.c = c; cleanup.push(f); return c;
}
// Einfacher Linienchart mit Ablesewert über dem Chart. lines: [{n, c, d:[{t,v}], area}]
function lineChart(el, lines, fmt, { legend } = {}) {
  const c = lwc(el, { handleScroll: { vertTouchDrag: false } }, fmt), ss = lines.map(l => { const s = c.addSeries(l.area ? LC.AreaSeries : LC.LineSeries, l.area ? { lineColor: css(l.c), lineWidth: 2, topColor: fade(css(l.c), .18), bottomColor: fade(css(l.c), .02), priceLineVisible: false, invertFilledArea: !!l.inv } : { color: css(l.c), lineWidth: 2, priceLineVisible: false }); s.setData(l.d.map(p => ({ time: p.t, value: p.v }))); return s; });
  c.timeScale().fitContent();
  if (legend) { const show = (t, v) => { legend.innerHTML = `<b>${day(t)}</b> ` + lines.map((l, i) => `<span><i style="background:var(--${l.c})"></i>${esc(l.n)} ${esc(fmt(v[i]))}</span>`).join(''); }, end = () => show(lines[0].d.at(-1).t, lines.map(l => l.d.at(-1).v)); end(); c.subscribeCrosshairMove(e => { if (!e.time) return end(); show(e.time, ss.map(s => e.seriesData.get(s)?.value)); }); }
  return c;
}

// ---------- Navigation: #bereich/unterebene, bei Werten #wert/SYMBOL/unterebene
const TAB = {
  start: { n: 'Überblick' },
  maerkte: { n: 'Märkte', sub: [['aktie', 'Aktien'], ['etf', 'ETFs'], ['index', 'Indizes'], ['rohstoff', 'Rohstoffe'], ['devise', 'Devisen'], ['krypto', 'Krypto'], ['zins', 'Zinsen'], ['karte', 'Heatmap'], ['bewegung', 'Gewinner & Verlierer']] },
  vergleich: { n: 'Vergleich', sub: [['verlauf', 'Verlauf'], ['kennzahlen', 'Kennzahlen'], ['gleichlauf', 'Gleichlauf']] },
  depot: { n: 'Depot', sub: [['positionen', 'Positionen'], ['aufteilung', 'Aufteilung'], ['dividenden', 'Dividenden'], ['risiko', 'Risiko'], ['watchlist', 'Watchlists'], ['alarme', 'Alarme'], ['notizen', 'Notizen']] },
  werkzeuge: { n: 'Werkzeuge', sub: [['sparplan', 'Sparplan-Rückblick'], ['zinseszins', 'Zinseszins'], ['positionsgroesse', 'Positionsgröße'], ['waehrung', 'Währungsrechner']] }
};
const SUBW = x => [['uebersicht', 'Übersicht'], ['chart', 'Chart'], ['signale', 'Signale'], ...(x.f ? [['bewertung', 'Bewertung'], ['wert', 'Fairer Wert'], ['finanzen', 'Finanzen']] : []), ...(x.dv?.length ? [['dividenden', x.k === 'aktie' ? 'Dividenden' : 'Ausschüttungen']] : []), ['risiko', 'Risiko'], ['notizen', 'Notizen']];
const VIEW = {}; let at = { tab: 'start' }, run = 0;
const alive = id => id === run;
function route() {
  let h = location.hash.slice(1).split('/').map(s => { try { return decodeURIComponent(s); } catch { return s; } }), [tab, a, b] = h;
  if (tab === 'wert' && BY.has(a)) { const sub = SUBW(BY.get(a)); return { tab, x: BY.get(a), sub: sub.some(s => s[0] === b) ? b : 'uebersicht', subs: sub }; }
  if (tab === 'mehr') return { tab }; if (!TAB[tab]) return { tab: 'start' };
  let subs = TAB[tab].sub; if (tab === 'maerkte' && S.mt.length) { const all = subs; subs = S.mt.map(q => all.find(z => z[0] === q)).filter(Boolean); const x = !subs.some(z => z[0] === a) && all.find(z => z[0] === a); if (x) subs = [...subs, x]; if (!subs.length) subs = all; } return { tab, subs, sub: subs && (subs.some(s => s[0] === a) ? a : mem.get(KEY + '-sub')?.[tab] && subs.some(s => s[0] === mem.get(KEY + '-sub')[tab]) ? mem.get(KEY + '-sub')[tab] : subs[0][0]) };
}
function tabs() { const active = at.tab === 'wert' ? 'maerkte' : at.tab; $('#tabs').innerHTML = Object.entries(TAB).map(([t, v]) => `<a href="#${t}"${t === active ? ' aria-current="page"' : ''}>${svg(ICON[t])}<span>${v.n}</span>${t === 'depot' && hits().length ? `<em aria-label="${hits().length} Alarme ausgelöst">${hits().length}</em>` : ''}</a>`).join(''); }
let key = '', came = '', ahead = false; const seen = new Map(); // Scrollstand je Ansicht, damit Zurück an der alten Stelle landet
history.scrollRestoration = 'manual'; addEventListener('scroll', () => { if (key) seen.set(location.hash, scrollY); }, { passive: true });
const goTo = h => { ahead = true; location.hash = h; };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; ahead = a.getAttribute('href') !== location.hash; if (a.closest('#sub') && !/\/chart$/.test(a.getAttribute('href'))) { e.preventDefault(); if (ahead) location.replace(a.getAttribute('href')); } }); // Unterebenen füllen den Verlauf nicht, nur der Vollbild-Chart: Zurück schließt ihn
function render(keep) {
  const id = ++run; cleanup.forEach(f => { try { f(); } catch { /* schon entfernt */ } }); cleanup = []; at = route(); const y = scrollY, k = [at.tab, at.x?.s, at.sub].join('/'), moved = k !== key; if (moved) came = key; key = k;
  tabs();
  const sub = $('#sub'); sub.hidden = !at.subs;
  if (at.subs) { const left = moved ? null : sub.scrollLeft; sub.innerHTML = at.subs.map(([v, n]) => `<a href="${at.x ? href(at.x.s, v) : `#${at.tab}/${v}`}"${v === at.sub ? ' aria-current="page"' : ''}>${n}</a>`).join(''); const cur = sub.querySelector('[aria-current]'); sub.scrollLeft = left ?? cur.offsetLeft - sub.clientWidth / 2 + cur.offsetWidth / 2; }
  if (at.subs && !at.x) mem.set(KEY + '-sub', { ...(mem.get(KEY + '-sub') || {}), [at.tab]: at.sub });
  if (at.x && S.rec[0] !== at.x.s) { S.rec = [at.x.s, ...S.rec.filter(s => s !== at.x.s)].slice(0, 12); save(); }
  document.title = (at.x ? at.x.n : at.tab === 'mehr' ? 'Einstellungen' : TAB[at.tab].n) + ' · Aktien-App';
  const v = $('#view'); v.className = 'v-' + at.tab; v.onclick = v.onchange = v.oninput = v.onsubmit = null;
  try { VIEW[at.tab](v, id); } catch (e) { console.error(e); v.innerHTML = empty('Diese Ansicht konnte nicht angezeigt werden.', '<a class="btn" href="#start">Zum Überblick</a>'); }
  scrollTo(0, moved && !keep ? (ahead ? 0 : seen.get(location.hash) || 0) : y); ahead = false;
}
// Unterebene, die Kurse nachlädt: Fehler einheitlich melden
async function withRows(id, syms, fn, box) { try { const r = await Promise.all(syms.map(rows)); if (alive(id)) fn(r); } catch (e) { if (!alive(id)) return; console.error(e); (box || $('#view')).innerHTML = empty('Die Kurse konnten nicht geladen werden. Prüfe die Internetverbindung.', '<button class="btn" data-act="reload">Noch einmal versuchen</button>'); } }

// ---------- Aktionen, die es überall gibt
const hits = () => S.al.filter(a => { const x = BY.get(a.s); return x && (a.o === '>' ? price(x) >= a.v : price(x) <= a.v); });
function toggleStar(s) {
  const x = BY.get(s), before = structuredClone(S.lists);
  if (watched(s)) { S.lists.forEach(l => { l.s = l.s.filter(q => q !== s); }); if (!save()) return toast(FULL); toast(`${x.n} entfernt`, () => { S.lists = before; save(); render(true); }); } else { list().s.push(s); if (!save()) return toast(FULL); toast(`${x.n} steht jetzt auf „${list().n}“`); }
  render(true);
}
function toggleCmp(s) { const x = BY.get(s); if (S.cmp.includes(s)) { S.cmp = S.cmp.filter(q => q !== s); toast(`${x.n} ist nicht mehr im Vergleich`); } else if (S.cmp.length > 5) { toast('Im Vergleich sind schon sechs Werte. Entferne dort zuerst einen.'); return; } else { S.cmp.push(s); toast(`${x.n} ist im Vergleich`, () => goTo('#vergleich'), 'Vergleich öffnen'); } save(); render(true); }
function alertSheet(s) {
  const x = BY.get(s), v = price(x);
  sheet('Alarm für ' + x.n, `<form><p class="note">Kurs jetzt: ${px(v, x)}. Der Alarm löst aus, sobald der Kurs deinen Wert von der jetzigen Seite aus erreicht. Geprüft wird bei jedem Öffnen der App, Mitteilungen aufs Handy kann sie nicht schicken.</p><div class="fields">${field('a-v', 'Kurs' + (unit(x) ? ' in ' + unit(x) : ''), +(v * 1.05).toPrecision(5))}</div><div class="g">${[-10, -5, 5, 10].map(q => `<button type="button" data-q="${q}">${q > 0 ? '+' : '−'}${Math.abs(q)} %</button>`).join('')}</div><p class="note" id="a-t" role="status"></p><p class="err" role="alert"></p><button class="btn pri">Alarm speichern</button></form>`, b => {
    const i = b.querySelector('#a-v'), t = () => { const w = parse(i.value); b.querySelector('#a-t').textContent = w > 0 && w !== v ? `Löst aus, wenn der Kurs auf ${num(w, x)} ${w > v ? 'steigt' : 'fällt'} (${ps(w / v - 1)}).` : ''; }; i.oninput = t; t();
    b.querySelectorAll('[data-q]').forEach(q => q.onclick = () => { i.value = plain(+(v * (1 + q.dataset.q / 100)).toPrecision(5)); t(); });
    b.querySelector('form').onsubmit = e => { e.preventDefault(); const w = parse(i.value); if (!(w > 0) || w === v) { b.querySelector('.err').textContent = w === v ? 'Das ist genau der jetzige Kurs. Wähle einen höheren oder niedrigeren.' : 'Bitte einen Kurs größer als 0 eingeben.'; return; } S.al.push({ id: uid(), s, o: w > v ? '>' : '<', v: w }); const k = save(); shut(); toast(k ? 'Alarm gespeichert' : FULL); render(true); };
  });
}
// Auswahl eines Werts mit Suche, für Depot, Vergleich, Alarme, Listen und Sparplan. many: offen lassen und mehrere wählen.
function pickSheet(title, f, done) {
  sheet(title, `<input id="pk" type="search" placeholder="Name oder Kürzel" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Wert suchen"><div id="pk-l"></div>`, b => {
    const i = b.querySelector('#pk'), l = b.querySelector('#pk-l'), draw = () => { const a = find(i.value).filter(f).slice(0, 30); l.innerHTML = (i.value.trim() ? '' : '<p class="note">Zuletzt angesehen und Watchlist</p>') + (a.map(x => `<button type="button" class="pk" data-s="${esc(x.s)}"><span><b>${esc(x.n)}</b><small>${esc(x.s)} · ${KL[x.k][1]}</small></span><span>${px(price(x), x)}</span></button>`).join('') || '<p class="note">Nichts gefunden.</p>'); };
    i.oninput = draw; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); l.querySelector('button')?.click(); } }; l.onclick = e => { const q = e.target.closest('[data-s]'); if (q) { l.onclick = null; shut(); done(q.dataset.s); } }; draw(); i.focus();
  });
}
const ACT = {
  info: b => { const k = Object.keys(K).find(q => K[q][3] === b.dataset.t), m = k && at.x && isStock(at.x) ? at.x.sc.m[k] : null; sheet(b.textContent, `<p class="lead">${esc(b.dataset.t)}.</p>${WHY[k] ? `<p>${WHY[k]}</p>` : ''}${ok(m) && ok(MED[k]) ? `<div class="res"><div><span>${esc(at.x.n)}</span><b>${K[k][1](m)}</b></div><div><span>Mitte aller Aktien in der App</span><b>${K[k][1](MED[k])}</b></div></div><p class="note">Für die Note zählt hier ${K[k][2] > 0 ? 'ein höherer' : 'ein niedrigerer'} Wert als besser. Innerhalb einer Branche ist der Vergleich am aussagekräftigsten.</p>` : ''}`); },
  star: b => toggleStar(b.dataset.s), cmp: b => toggleCmp(b.dataset.s), alarm: b => alertSheet(b.dataset.s), reload: () => render(true),
  pos: b => posSheet(b.dataset.s), delal: b => { const o = S.al; S.al = o.filter(a => a.id !== b.dataset.id); save(); render(true); toast('Alarm gelöscht', () => { S.al = o; save(); render(true); }); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && ACT[b.dataset.act]) { e.preventDefault(); ACT[b.dataset.act](b); } });

// ---------- Suche
let hi = 0, found = [];
const norm = s => s.toLowerCase().replace(/ä|ae/g, 'a').replace(/ö|oe/g, 'o').replace(/ü|ue/g, 'u').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const ALIAS = { GOOGL: 'google youtube', META: 'facebook instagram whatsapp', 'VOW3.DE': 'vw', 'MUV2.DE': 'munchner munich re', 'DTE.DE': 'telekom', 'DHL.DE': 'post', MSFT: 'windows', AAPL: 'iphone', AMZN: 'aws', 'EUNL.DE': 'msci world weltetf', 'VWCE.DE': 'ftse allworld welt', 'SXR8.DE': 'sp500 s&p500', '^GSPC': 'sp500 s&p500', 'MC.PA': 'lvmh', 'GC=F': 'xau goldpreis', 'SI=F': 'xag silberpreis', 'BZ=F': 'rohol', 'CL=F': 'rohol', 'MBG.DE': 'daimler benz', '^NDX': 'nasdaq100', 'EURUSD=X': 'dollar usd', 'EURCHF=X': 'franken', 'EURGBP=X': 'pfund', 'EURJPY=X': 'yen' };
function find(q) {
  q = norm(q.trim()); if (!q) return [...new Set([...S.rec, ...list().s])].map(s => BY.get(s)).filter(Boolean).slice(0, 10);
  const rank = x => { const n = norm(x.n), s = x.s.toLowerCase(); return s === q || (ALIAS[x.s] || '').split(' ').some(w => q.length > 1 && w.startsWith(q)) ? 0 : n.startsWith(q) || s.startsWith(q) ? 1 : q.split(/\s+/).every(z => (n + ' ' + (ALIAS[x.s] || '')).split(/[\s/&(-]+/).some(w => w.startsWith(z))) ? 2 : n.includes(q) || s.includes(q) ? 3 : norm(x.sec + ' ' + x.land + ' ' + KL[x.k][0]).includes(q) ? 4 : 9; };
  return ALL.map(x => [rank(x), x]).filter(r => r[0] < 9).sort((a, b) => a[0] - b[0] || (b[1].sc.m.cap || 0) * (b[1].eur || 0) - (a[1].sc.m.cap || 0) * (a[1].eur || 0)).slice(0, 40).map(r => r[1]);
}
function drawHits() { const q = $('#q'), h = $('#hits'); found = find(q.value); hi = clamp(hi, 0, Math.max(0, found.length - 1)); h.hidden = false; q.setAttribute('aria-expanded', 'true'); h.innerHTML = (!q.value.trim() && found.length ? '<p>Zuletzt angesehen und Watchlist</p>' : '') + (found.map((x, i) => `<div role="option" id="hit${i}" aria-selected="${i === hi}" data-s="${esc(x.s)}"><span>${esc(x.n)}<small>${esc(x.s)} · ${KL[x.k][1]}</small></span><span class="v">${px(price(x), x)}<small>${chg(dch(x), () => dtext(x))}</small></span></div>`).join('') || '<p>Nichts gefunden. Suche nach Name oder Börsenkürzel. WKN und ISIN kennt die App nicht.</p>'); q.setAttribute('aria-activedescendant', found.length ? 'hit' + hi : ''); if (q.value.trim()) h.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }
const hideHits = () => { $('#hits').hidden = true; $('#q').setAttribute('aria-expanded', 'false'); }, pick = s => { $('#q').value = ''; $('#q').blur(); hideHits(); goTo(href(s)); };
$('#q').oninput = () => { hi = 0; drawHits(); }; $('#q').onfocus = () => { hi = 0; if (ALL.length) drawHits(); }; $('#q').onblur = () => setTimeout(hideHits, 180);
$('#q').onkeydown = e => { if (e.key === 'ArrowDown') { hi++; drawHits(); e.preventDefault(); } else if (e.key === 'ArrowUp') { hi--; drawHits(); e.preventDefault(); } else if (e.key === 'Escape') { $('#q').blur(); hideHits(); } else if (e.key === 'Enter' && found[hi]) pick(found[hi].s); };
$('#hits').onmousedown = e => e.preventDefault(); $('#hits').onclick = e => { const d = e.target.closest('[data-s]'); if (d) pick(d.dataset.s); };
document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !$('#sheet').open && !$('#cv')) { e.preventDefault(); $('#q').focus(); } });

// ---------- Live-Kurse für Krypto (CoinGecko), ohne Neuzeichnen der Seite
const GECKO = { 'BTC-EUR': 'bitcoin', 'ETH-EUR': 'ethereum', 'XRP-EUR': 'ripple', 'BNB-EUR': 'binancecoin', 'SOL-EUR': 'solana', 'DOGE-EUR': 'dogecoin', 'ADA-EUR': 'cardano', 'TRX-EUR': 'tron', 'AVAX-EUR': 'avalanche-2', 'LINK-EUR': 'chainlink', 'DOT-EUR': 'polkadot', 'LTC-EUR': 'litecoin', 'BCH-EUR': 'bitcoin-cash', 'XLM-EUR': 'stellar' };
let stamp = 0;
async function live() {
  if (!S.live || document.hidden) return;
  try {
    const r = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=' + Object.values(GECKO).join() + '&vs_currencies=eur&include_24hr_change=true'); if (!r.ok) throw 0; const j = await r.json(); if (!S.live) return; stamp = Date.now();
    for (const [s, id] of Object.entries(GECKO)) { const x = BY.get(s), v = j[id]?.eur, c = j[id]?.eur_24h_change; if (!x || !(v > 0)) continue; x.live = { v, c: ok(c) ? c / 100 : null }; }
    if (!$('#sheet').open && !typing() && (at.tab === 'start' || at.tab === 'depot' && at.sub !== 'risiko')) render(true);
    else { $$('[data-px]').forEach(e => { const x = BY.get(e.dataset.px); if (x?.live) e.textContent = px(price(x), x); }); $$('[data-ch]').forEach(e => { const x = BY.get(e.dataset.ch); if (x?.live) { e.textContent = dtext(x); e.className = col(dch(x)); } }); tabs(); }
    WERT.live?.();
  } catch { if (Date.now() - stamp > 6e5 && ALL.some(x => x.live)) { ALL.forEach(x => { delete x.live; }); if (!$('#sheet').open && !typing()) render(true); } } // nach zehn Minuten ohne Antwort gilt wieder der Schlusskurs
}
