// Lädt Kurse und Abschlüsse und schreibt data/. Aufruf: node tools/fetch.js [SYMBOL…]
const fs = require('fs'), path = require('path');
// Im privaten Repository liegt die App unter site/, im öffentlichen direkt im Hauptordner.
const APP = path.join(__dirname, fs.existsSync(path.join(__dirname, '../site')) ? '../site' : '..'), C = require(path.join(APP, 'calc.js')), nameOf = s => s.replace(/[\^=]/g, '');
const D = path.join(APP, 'data'), LIST = require('./list.js');
async function get(u, tries = 4) {
  for (let i = 1; ; i++) {
    try { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw Error('HTTP ' + r.status); return await r.json(); }
    catch (e) { if (i === tries) throw e; await sleep(2000 * i); }
  }
}
const B = 'https://query1.finance.yahoo.com', sleep = ms => new Promise(r => setTimeout(r, ms));
// Umsatz und EBITDA liefert die Quelle nicht direkt, sie werden hergeleitet.
const X = ['GrossProfit', 'CostOfRevenue', 'OperatingRevenue', 'ReconciledDepreciation', 'NormalizedEBITDA'];
const F = { rev: 'TotalRevenue', ni: 'NetIncomeCommonStockholders', op: 'OperatingIncome', ebitda: 'EBITDA', fcf: 'FreeCashFlow' };
const BAL = { eq: 'StockholdersEquity', debt: 'TotalDebt', cash: 'CashCashEquivalentsAndShortTermInvestments', ta: 'TotalAssets', ca: 'CurrentAssets', cl: 'CurrentLiabilities', sh: 'OrdinarySharesNumber' };
const r4 = x => +x.toPrecision(7);
// Zahlungen, die in der Quelle fehlen: Ex-Tag und Betrag je Aktie.
const FEHLT = { 'HEIA.AS': [['2026-04-27', 1.16]], '8TRA.DE': [['2026-06-17', .93]] };
async function prices(s) {
  const now = Date.now() / 1e3, url = `${B}/v8/finance/chart/${encodeURIComponent(s)}`, j = (await get(`${url}?period1=${Math.floor(now) - 1845 * 86400}&period2=${Math.floor(now)}&interval=1d&events=div,split`)).chart.result[0], q = j.indicators.quote[0], a = j.indicators.adjclose?.[0].adjclose || q.close, m = new Map();
  // Datum in der Zeitzone der Börse, damit Sommer- und Winterzeit stimmen.
  const tz = new Intl.DateTimeFormat('sv-SE', { timeZone: j.meta.exchangeTimezoneName }), iso = t => tz.format(t * 1e3), e = j.meta.currentTradingPeriod?.regular?.end, today = e && now < e + 1200 ? iso(e - 1) : null, gap = new Set();
  j.timestamp.forEach((t, i) => { const d = iso(t); if (!(q.close[i] > 0)) { if (d !== today && now - t < 700 * 86400) gap.add(d); return; } const c = q.close[i], o = q.open[i] || c; m.set(d, { o, h: Math.max(q.high[i] || c, o, c), l: Math.min(q.low[i] || c, o, c), c, a: a[i] || c, v: q.volume[i] || 0 }); });
  // Fehlende Tage aus Stundenkursen nachbilden.
  const free = d => j.meta.instrumentType !== 'CRYPTOCURRENCY' && [0, 6].includes(new Date(d).getUTCDay());
  for (const d of gap) if (m.has(d) || free(d)) gap.delete(d); for (const d of m.keys()) if (free(d)) m.delete(d);
  if (gap.size) {
    const h = (await get(`${url}?period1=${Math.floor(Date.parse([...gap].sort()[0]) / 1e3) - 86400}&period2=${Math.floor(now)}&interval=1h`)).chart.result[0], Q = h.indicators.quote[0], G = new Map();
    (h.timestamp || []).forEach((t, i) => { const d = iso(t); if (!gap.has(d) || !(Q.close[i] > 0)) return; const x = [Q.open[i] || Q.close[i], Q.high[i] || Q.close[i], Q.low[i] || Q.close[i], Q.close[i]], g = G.get(d); if (!g) G.set(d, { o: x[0], h: x[1], l: x[2], c: x[3], v: Q.volume[i] || 0 }); else { g.h = Math.max(g.h, x[1]); g.l = Math.min(g.l, x[2]); g.c = x[3]; g.v += Q.volume[i] || 0; } });
    for (const [d, g] of G) { const near = [...m].filter(([t]) => t > d).sort((x, y) => x[0] < y[0] ? -1 : 1)[0]?.[1]; m.set(d, { ...g, a: g.c * (near ? near.a / near.c : 1) }); }
  }
  // Der laufende Handelstag ist noch kein Schlusskurs.
  if (today) m.delete(today);
  const rows = [...m].map(([t, r]) => ({ t, ...r })).sort((x, y) => x.t < y.t ? -1 : 1), split = new Set(Object.values(j.events?.splits || {}).map(x => iso(x.date)));
  let dv = Object.values(j.events?.dividends || {}).map(d => [iso(d.date), d.amount]);
  for (const [d, v] of FEHLT[s] || []) if (!dv.some(x => Math.abs(Date.parse(x[0]) - Date.parse(d)) < 10 * 864e5)) { dv.push([d, v]); const i = rows.findIndex(r => r.t >= d); if (i > 0) { const k = 1 - v / rows[i - 1].c; for (let n = 0; n < i; n++) rows[n].a *= k; } }
  // Kapitalrückzahlungen am Split-Tag und Sonderdividenden sind keine laufende Rendite.
  const mid = C.median(dv.map(d => d[1])); dv = dv.filter(d => !split.has(d[0]) && !(dv.length > 4 && d[1] > 10 * mid)).sort((x, y) => x[0] < y[0] ? -1 : 1);
  // Pence und US-Cent auf die Hauptwährung bringen.
  let cur = j.meta.currency; const k = { GBp: ['GBP', .01], USX: ['USD', .01] }[cur]; if (k) { cur = k[0]; for (const r of rows) for (const f of 'ohlca') r[f] *= k[1]; dv = dv.map(d => [d[0], d[1] * k[1]]); }
  const since = C.back(new Date().toISOString().slice(0, 10), { y: 1 });
  return { rows, cur, tz: j.meta.exchangeTimezoneName, frisch: [...split].some(d => now * 1e3 - Date.parse(d) < 14 * 864e5), dv: dv.map(d => [d[0], r4(d[1])]), div: dv.filter(d => d[0] > since).reduce((x, d) => x + d[1], 0), filled: gap.size };
}
// Wochenkurse vom Börsenstart bis vor vier Jahren, für den Blick weit zurück. Die Jahre danach stehen als Tageskurse in p/.
// Sie ändern sich kaum und werden nur am ersten Sonntag im Monat oder nach einem Split neu geschrieben.
async function weekly(s, k, tz) {
  const j = (await get(`${B}/v8/finance/chart/${encodeURIComponent(s)}?period1=0&period2=${Math.floor(Date.now() / 1e3)}&interval=1wk`)).chart.result[0], q = j.indicators.quote[0], f = new Intl.DateTimeFormat('sv-SE', { timeZone: tz }), u = ['GBp', 'USX'].includes(j.meta.currency) ? .01 : 1, m = new Map(), end = new Date(); end.setUTCFullYear(end.getUTCFullYear() - 4);
  (j.timestamp || []).forEach((t, i) => { const c = q.close[i]; if (!(c > 0) || t * 1e3 > end) return; const o = q.open[i] > 0 ? q.open[i] : c; m.set(f.format(t * 1e3), [o, Math.max(q.high[i] || c, o, c), q.low[i] > 0 ? Math.min(q.low[i], o, c) : Math.min(o, c), c].map(z => z * u)); });
  const r = [...m].sort((x, y) => x[0] < y[0] ? -1 : 1);
  // Alte Reihen enthalten Fehlticks: ein Kurs, der weit neben dem Mittel seiner Nachbarn liegt, fliegt raus. Krypto und Zinsen springen wirklich so stark.
  return r.filter((x, i) => { if (k === 'krypto' || k === 'zins') return true; const n = C.median(r.slice(Math.max(0, i - 5), i + 6).map(z => z[1][3])), v = x[1][3] / n; return v > .45 && v < 2.2; }).map(([t, v]) => [t, ...[v[0], Math.min(v[1], v[3] * 2.5), Math.max(v[2], v[3] * .4), v[3]].map(z => +z.toPrecision(5))].join(','));
}
// Die Quelle zählt hier andere Stücke, als an der Börse gehandelt werden: Berkshire in A-Aktien (1 A = 1500 B), PDD in Stammaktien (4 je gehandeltem Zertifikat).
const JE = { 'BRK-B': 1500, PDD: .25 };
async function funda(s) {
  const T = [...[...Object.values(F), ...X].flatMap(k => ['annual' + k, 'trailing' + k, 'quarterly' + k]), ...Object.values(BAL).flatMap(k => ['annual' + k, 'quarterly' + k])];
  const j = await get(`${B}/ws/fundamentals-timeseries/v1/finance/timeseries/${encodeURIComponent(s)}?type=${T.join(',')}&period1=1577836800&period2=${Math.floor(Date.now() / 1e3)}`), o = {};
  for (const r of j.timeseries.result) { const k = r.meta.type[0]; if (r[k]) o[k] = r[k].filter(Boolean).map(x => ({ d: x.asOfDate, v: x.reportedValue.raw, cur: x.currencyCode })).sort((a, b) => a.d < b.d ? -1 : 1); }
  for (const q of ['annual', 'trailing', 'quarterly']) {
    const sum = (a, b) => (o[q + a] || []).flatMap(x => { const y = (o[q + b] || []).find(z => z.d === x.d); return y ? [{ ...x, v: x.v + y.v }] : []; }), pick = (a, b) => a.length ? a : b || [];
    o[q + 'TotalRevenue'] = pick(sum('GrossProfit', 'CostOfRevenue'), o[q + 'OperatingRevenue']); o[q + 'EBITDA'] = pick(sum('OperatingIncome', 'ReconciledDepreciation'), o[q + 'NormalizedEBITDA']);
  }
  const last = k => o[k]?.[o[k].length - 1], y = {};
  for (const [k, n] of Object.entries(F)) for (const x of o['annual' + n] || []) (y[x.d] ??= { d: x.d })[k] = x.v;
  const Y = Object.values(y).sort((a, b) => a.d < b.d ? -1 : 1).filter(r => C.num(r.rev) || C.num(r.ni)), L = Y[Y.length - 1] || {}, f = { y: Y, t: {}, b: {} };
  // Laufende 12 Monate, sonst letztes Geschäftsjahr; nie älter als der letzte Jahresabschluss.
  for (const [k, n] of Object.entries(F)) { const t = last('trailing' + n); f.t[k] = t && (!L.d || t.d >= L.d) ? t.v : L[k] ?? null; }
  f.asof = [last('trailing' + F.ni)?.d, L.d].filter(Boolean).sort().pop();
  for (const [k, n] of Object.entries(BAL)) { const a = last('annual' + n), q = last('quarterly' + n), x = !a || q && q.d >= a.d && !(k === 'debt' && q.v < .5 * a.v) ? q : a; // verkürzte Quartalsberichte nennen oft nur einen Teil der Schulden
    if (k === 'sh') f.sh = x?.v ? x.v * (JE[s] || 1) : null; else f.b[k] = x?.v ?? null; }
  // Bis zu fünf Quartale, soweit gemeldet.
  const Q = {}; for (const [k, n] of Object.entries(F)) if (k !== 'ebitda') for (const x of o['quarterly' + n] || []) (Q[x.d] ??= { d: x.d })[k] = x.v;
  f.q = Object.values(Q).filter(x => C.num(x.rev) || C.num(x.ni)).sort((a, b) => a.d < b.d ? -1 : 1).slice(-5);
  f.cur = (last('annual' + F.rev) || last('annual' + F.ni) || {}).cur;
  return f;
}
(async () => {
  const only = process.argv.slice(2), file = path.join(D, 'werte.json'), old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : [], by = new Map(old.map(x => [x.s, x])), err = []; let bad = 0; for (const q of ['p', 'w']) fs.mkdirSync(path.join(D, q), { recursive: true });
  const fx = { EUR: 1 }; for (const c of ['USD', 'CHF', 'DKK', 'GBP', 'SEK', 'NOK', 'JPY', 'TWD', 'HKD', 'CNY', 'PLN', 'TRY', 'AUD', 'CAD']) { // Fehlticks: weicht der letzte Kurs stark vom Mittel der Woche ab, gilt das Mittel
    const r = (await prices(`EUR${c}=X`)).rows.slice(-5).map(x => x.c), m = C.median(r), l = r[r.length - 1]; fx[c] = 1 / (Math.abs(l / m - 1) > .02 ? m : l);
  }
  const todo = LIST.filter(x => !only.length || only.includes(x.s)), total = todo.length;
  const worker = async () => { for (let it; it = todo.shift();) {
    try {
      const { rows, cur, div, dv, filled, tz, frisch } = await prices(it.s), rec = { ...it, cur, p: C.summary(rows) };
      if (it.k === 'index' || it.k === 'zins') rec.cur = it.k === 'zins' ? '%' : 'Pkt.'; else { rec.eur = r4(fx[cur]); if (div) rec.div = r4(div); if (dv.length) rec.dv = dv; }
      if (filled) err.push(`${it.s}: ${filled} Tage ohne Tageskurs, aus Stundenkursen ergänzt, soweit vorhanden`);
      if (it.k === 'aktie') {
        const f = await funda(it.s); if (f.cur && f.cur !== cur) { err.push(`${it.s}: Abschluss ${f.cur}, Kurs ${cur}`); const k = fx[f.cur] / fx[cur]; if (!k) throw Error('FX'); for (const r of [...f.y, ...f.q, f.t, f.b]) for (const q in r) if (C.num(r[q])) r[q] *= k; f.conv = f.cur; }
        rec.f = f;
      }
      by.set(it.s, rec);
      // Bereinigte Kurse gröber runden: die letzte Stelle schwankt in der Quelle und würde täglich alle Zeilen ändern.
      fs.writeFileSync(path.join(D, 'p', nameOf(it.s) + '.csv'), 'date,open,high,low,close,adjclose,volume\n' + rows.map(r => [r.t, ...[r.o, r.h, r.l, r.c].map(r4), r.a === r.c ? r4(r.a) : +r.a.toPrecision(5), r.v].join(',')).join('\n') + '\n');
      const wf = path.join(D, 'w', nameOf(it.s) + '.csv');
      if (!fs.existsSync(wf) || frisch || new Date().getUTCDay() === 0 && new Date().getUTCDate() < 8) try { fs.writeFileSync(wf, 'date,open,high,low,close\n' + (await weekly(it.s, it.k, tz)).join('\n') + '\n'); } catch (e) { err.push(`${it.s}: Wochenkurse ${e.message.slice(0, 80)}`); }
      process.stdout.write(it.s + ' ');
    } catch (e) { bad++; err.push(it.s + ': ' + e.message.slice(0, 160)); }
    await sleep(300);
  } };
  await Promise.all([1, 2, 3, 4].map(worker));
  fs.writeFileSync(file, '[\n' + LIST.map(x => by.get(x.s)).filter(Boolean).map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
  console.log('\n' + by.size + ' Werte\n' + err.join('\n'));
  // Einzelne Ausfälle behalten den alten Stand. Fällt viel aus, wird der ganze Lauf verworfen.
  if (bad > total * .1) { console.error(`${bad} von ${total} Werten fehlgeschlagen`); process.exit(1); }
})();
