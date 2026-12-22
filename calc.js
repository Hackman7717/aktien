// Reine Rechenfunktionen: genutzt von der Seite, vom Daten-Skript und von den Tests.
// Kurszeile: {t:'YYYY-MM-DD', o, h, l, c, a, v}; a = Schlusskurs inkl. Dividenden.
(function (root) {
  const num = x => typeof x === 'number' && isFinite(x);
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const std = a => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
  const median = a => { const b = a.filter(num).sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };

  // ---- Indikatoren: gleich lange Listen, null solange nicht definiert
  function sma(x, n) { let s = 0; return x.map((v, i) => { s += v; if (i >= n) s -= x[i - n]; return i >= n - 1 ? s / n : null; }); }
  function ema(x, n) {
    const k = 2 / (n + 1), out = []; let e = null, seen = [];
    for (const v of x) {
      if (v === null) { out.push(null); continue; }
      if (e === null) { seen.push(v); if (seen.length === n) e = mean(seen); } else e = v * k + e * (1 - k);
      out.push(e);
    }
    return out;
  }
  function rsi(x, n = 14) {
    let g = 0, l = 0;
    return x.map((v, i) => {
      if (!i) return null;
      const d = v - x[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
      if (i <= n) { g += up / n; l += dn / n; if (i < n) return null; }
      else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; }
      return g + l === 0 ? 50 : 100 * g / (g + l);
    });
  }
  function macd(x) {
    const a = ema(x, 12), b = ema(x, 26), m = x.map((_, i) => b[i] === null ? null : a[i] - b[i]), s = ema(m, 9);
    return { macd: m, signal: s, hist: m.map((v, i) => s[i] === null ? null : v - s[i]) };
  }
  function boll(x, n = 20, k = 2) {
    const m = sma(x, n);
    const sd = x.map((_, i) => { if (i < n - 1) return null; const w = x.slice(i - n + 1, i + 1); return Math.sqrt(mean(w.map(v => (v - m[i]) ** 2))); });
    return { mid: m, up: m.map((v, i) => v === null ? null : v + k * sd[i]), lo: m.map((v, i) => v === null ? null : v - k * sd[i]) };
  }
  function resample(rows, tf) {
    if (tf === 'D') return rows;
    const key = t => { if (tf === 'M') return t.slice(0, 7); const d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
    const out = []; let k = null;
    for (const r of rows) {
      const q = key(r.t);
      if (q !== k) { k = q; out.push({ ...r }); }
      else { const b = out[out.length - 1]; b.h = Math.max(b.h, r.h); b.l = Math.min(b.l, r.l); b.c = r.c; b.a = r.a; b.v += r.v; }
    }
    return out;
  }

  // ---- Zeit und Rendite
  function back(t, { y = 0, m = 0 }) { // gleicher Tag vor y Jahren / m Monaten, am Monatsende gekappt
    const [Y, M, D] = t.split('-').map(Number), n = Y * 12 + M - 1 - y * 12 - m, yy = Math.floor(n / 12), mm = n % 12;
    const last = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
    return `${yy}-${String(mm + 1).padStart(2, '0')}-${String(Math.min(D, last)).padStart(2, '0')}`;
  }
  const RANGES = { '1M': { m: 1 }, '3M': { m: 3 }, '6M': { m: 6 }, '1J': { y: 1 }, '3J': { y: 3 }, '5J': { y: 5 } };
  function startOf(t, range) { return range === 'Max' ? '0000' : range === 'YTD' ? (Number(t.slice(0, 4)) - 1) + '-12-31' : back(t, RANGES[range]); }
  function atOrBefore(rows, t) { let lo = 0, hi = rows.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (rows[m].t <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
  function perf(rows, range, f = 'c') { const i = atOrBefore(rows, startOf(rows[rows.length - 1].t, range)); return i < 0 ? null : rows[rows.length - 1][f] / rows[i][f] - 1; }
  const years = (a, b) => (Date.parse(b) - Date.parse(a)) / 31557600000;
  function risk(rows, f = 'a') {
    if (rows.length < 20) return {};
    const r = []; let peak = -Infinity, dd = 0;
    rows.forEach((x, i) => { if (i) r.push(Math.log(x[f] / rows[i - 1][f])); peak = Math.max(peak, x[f]); dd = Math.min(dd, x[f] / peak - 1); });
    const n = years(rows[0].t, rows[rows.length - 1].t), tot = rows[rows.length - 1][f] / rows[0][f] - 1;
    return { tot, cagr: n >= .95 ? (1 + tot) ** (1 / n) - 1 : null, vol: std(r) * Math.sqrt(252), dd };
  }
  function corr(a, b, f = 'a') { // Wochenrenditen, damit Handelszeiten und Feiertage nicht verzerren
    const wk = rows => { const m = new Map(); for (const r of rows) { const d = new Date(r.t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); m.set(d.toISOString().slice(0, 10), r[f]); } return m; };
    const A = wk(a), B = wk(b), k = [...A.keys()].filter(t => B.has(t)), x = [], y = [];
    for (let i = 1; i < k.length; i++) { x.push(Math.log(A.get(k[i]) / A.get(k[i - 1]))); y.push(Math.log(B.get(k[i]) / B.get(k[i - 1]))); }
    if (x.length < 10) return null;
    const mx = mean(x), my = mean(y); let s = 0, p = 0, q = 0;
    x.forEach((v, i) => { s += (v - mx) * (y[i] - my); p += (v - mx) ** 2; q += (y[i] - my) ** 2; });
    return s / Math.sqrt(p * q);
  }
  function summary(rows) {
    const c = rows.map(r => r.c), L = rows[rows.length - 1], y = rows.slice(Math.max(0, atOrBefore(rows, back(L.t, { y: 1 }))));
    const last = n => { const s = sma(c, n); return s[s.length - 1]; }, step = Math.max(1, Math.floor(y.length / 40));
    return {
      date: L.t, last: L.c, prev: rows.length > 1 ? rows[rows.length - 2].c : null, m1: perf(rows, '1M'), m6: perf(rows, '6M'), ytd: perf(rows, 'YTD'), y1: perf(rows, '1J'), y3: perf(rows, '3J'), y5: perf(rows, '5J'),
      s50: last(50), s200: last(200), hi: Math.max(...y.map(r => r.h)), lo: Math.min(...y.map(r => r.l)), vol: risk(y).vol ?? null,
      spark: y.filter((_, i) => (y.length - 1 - i) % step === 0).map(r => +r.c.toPrecision(5))
    };
  }

  // ---- Kennzahlen aus Kurs und Abschluss
  const div = (a, b) => num(a) && num(b) && b !== 0 ? a / b : null;
  function growth(y, k) { // jährliches Wachstum über bis zu 3 Jahre, nur bei positiven Werten sinnvoll
    const a = (y || []).filter(r => num(r[k])); if (a.length < 3) return null;
    const e = a[a.length - 1], s = a[Math.max(0, a.length - 4)], n = Math.round(years(s.d, e.d));
    return s[k] > 0 && e[k] > 0 && n > 0 ? (e[k] / s[k]) ** (1 / n) - 1 : null;
  }
  function metrics(st) {
    const p = st.p, f = st.f, m = { r200: p.s200 ? p.last / p.s200 - 1 : null, y1: p.y1, m6: p.m6, vol: p.vol };
    if (!f) return m;
    const t = f.t || {}, b = f.b || {}, cap = num(f.sh) ? f.sh * p.last : null, nd = !st.cap && !st.nodebt && num(b.debt) && num(b.cash) ? b.debt - b.cash : null, ev = num(cap) && num(nd) ? cap + nd : null, fin = !!st.fin;
    Object.assign(m, {
      cap, nd, pe: div(cap, t.ni), pb: div(cap, b.eq), ps: div(cap, t.rev), dy: num(f.div) ? f.div / p.last : null,
      roe: b.eq > 0 ? div(t.ni, b.eq) : null, nm: div(t.ni, t.rev), gr: fin ? null : growth(f.y, 'rev'), gn: growth(f.y, 'ni'), eps: div(t.ni, f.sh)
    });
    if (!fin) Object.assign(m, { evx: t.ebitda > 0 ? div(ev, t.ebitda) : null, fy: st.cap ? null : div(t.fcf, cap), om: div(t.op, t.rev), fm: st.cap ? null : div(t.fcf, t.rev), lev: t.ebitda > 0 ? div(nd, t.ebitda) : null, cr: div(b.ca, b.cl), eqr: div(b.eq, b.ta) });
    else m.eqr = null;
    if (m.pe !== null && m.pe <= 0) { m.pe = null; m.loss = true; }
    return m;
  }

  // ---- Punktesystem: je Kennzahl linear zwischen "0 Punkte" und "100 Punkte"
  const CATS = [
    { k: 'wert', n: 'Bewertung', q: 'Wie günstig ist der Kurs?', m: [['pe', 35, 10], ['evx', 20, 6], ['fy', 0, .07], ['pb', 8, 1, 'fin']] },
    { k: 'qual', n: 'Profitabilität', q: 'Wie viel bleibt hängen?', m: [['roe', 0, .25], ['om', 0, .25], ['fm', 0, .2]] },
    { k: 'wachs', n: 'Wachstum', q: 'Wie schnell wächst das Geschäft?', m: [['gr', -.02, .15], ['gn', -.05, .2]] },
    { k: 'stab', n: 'Stabilität', q: 'Wie robust sind Bilanz und Kurs?', m: [['lev', 4, 0], ['eqr', .1, .5], ['cr', .7, 2], ['vol', .55, .15]] },
    { k: 'mom', n: 'Momentum', q: 'Wohin zeigt der Trend?', m: [['r200', -.15, .15], ['y1', -.2, .3], ['m6', -.15, .2]] }
  ];
  const points = (v, a, b) => num(v) ? Math.max(0, Math.min(100, (v - a) / (b - a) * 100)) : null;
  function score(st, w = {}) {
    const m = metrics(st); let s = 0, W = 0;
    const cats = CATS.map(c => {
      const it = c.m.filter(x => !x[3] || st[x[3]]).map(([k, a, b]) => ({ k, a, b, v: m[k] ?? null, p: k === 'pe' && m.loss ? 0 : points(m[k], a, b) }));
      const ok = it.filter(x => x.p !== null), p = ok.length ? mean(ok.map(x => x.p)) : null, g = w[c.k] ?? 20;
      if (p !== null) { s += p * g; W += g; }
      return { k: c.k, n: c.n, q: c.q, items: it, p };
    });
    // Ohne Abschlussdaten gäbe es nur Momentum: dann keine Gesamtnote.
    return { m, cats, total: st.f && W > 0 ? s / W : null };
  }
  const verdict = s => s === null ? 'keine Note' : s >= 70 ? 'stark' : s >= 55 ? 'solide' : s >= 40 ? 'durchwachsen' : 'schwach';

  // ---- Fairer Wert je Aktie
  function dcf({ fcf, nd, sh, g, r, tg }) { // 5 Jahre Wachstum g, 5 Jahre Abschmelzen auf tg, dann ewige Rente
    if (!(fcf > 0) || !(sh > 0) || !(r > tg)) return null;
    let cf = fcf, pv = 0;
    for (let y = 1; y <= 10; y++) { cf *= 1 + (y <= 5 ? g : g + (tg - g) * (y - 5) / 5); pv += cf / (1 + r) ** y; }
    return (pv + cf * (1 + tg) / (r - tg) / (1 + r) ** 10 - (nd || 0)) / sh;
  }
  function epsValue({ eps, g, r, pe }) { return eps > 0 && pe > 0 ? eps * (1 + g) ** 5 * pe / (1 + r) ** 5 : null; }
  function implied(fn, price) { // Welches Wachstum steckt im Kurs?
    let lo = -.5, hi = 1; if (fn(lo) === null || fn(lo) > price || fn(hi) < price) return null;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; fn(m) < price ? lo = m : hi = m; }
    return (lo + hi) / 2;
  }

  // ---- CSV-Import: Trennzeichen, Datums- und Zahlenformat werden erkannt
  function parseCSV(txt) {
    const L = txt.replace(/^\uFEFF/, '').split(/\r?\n/).filter(x => x.trim()); if (L.length < 3) throw Error('Die Datei hat zu wenige Zeilen.');
    const d = ['\t', ';', ','].find(x => L[0].includes(x)); if (!d) throw Error('Kein Trennzeichen (Komma, Semikolon oder Tab) gefunden.');
    const cut = s => { const o = []; let q = false, c = ''; for (const ch of s) { if (ch === '"') q = !q; else if (ch === d && !q) { o.push(c.trim()); c = ''; } else c += ch; } o.push(c.trim()); return o; };
    const H = cut(L[0]).map(x => x.toLowerCase()), col = (...n) => H.findIndex(h => n.some(k => h === k || h.startsWith(k + ' ')));
    const I = { t: col('date', 'datum', 'time', 'zeit'), o: col('open', 'eröffnung', 'erster', 'eröffn.'), h: col('high', 'hoch', 'tageshoch'), l: col('low', 'tief', 'tagestief'), c: col('close', 'schluss', 'schlusskurs', 'zuletzt', 'price', 'letzter'), a: col('adj close', 'adj. close'), v: col('volume', 'volumen', 'stücke', 'vol.') };
    if (I.t < 0 || I.c < 0) throw Error('Es braucht mindestens die Spalten Datum und Schlusskurs (Date, Close).');
    const body = L.slice(1).map(cut);
    const de = d === ';' || body.slice(0, 20).some(r => /,\d{1,2}$|,\d{4}$/.test(r[I.c]) && !/\.\d+$/.test(r[I.c]));
    const N = s => { if (s === undefined || s === '') return null; const m = /([KMB])$/i.exec(s), x = Number((de ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')).replace(/[^\d.eE-]/g, '')); return isFinite(x) ? x * (m ? { K: 1e3, M: 1e6, B: 1e9 }[m[1].toUpperCase()] : 1) : null; };
    // Bei a/b/JJJJ entscheidet die ganze Spalte: ein Wert über 12 legt Tag und Monat fest.
    const us = body.some(r => /^\d{1,2}\/(1[3-9]|2\d|3[01])\/\d{4}/.test(r[I.t]));
    const D = s => { let m; if (m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s)) return m[0]; if (m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(s)) { const [a, b] = us && s.includes('/') ? [m[2], m[1]] : [m[1], m[2]]; return `${m[3]}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`; } return null; };
    const M = new Map();
    for (const r of body) { const t = D(r[I.t]), c = N(r[I.c]); if (!t || !(c > 0)) continue; const g = k => I[k] < 0 ? null : N(r[I[k]]), o = g('o') || c; M.set(t, { t, o, h: Math.max(g('h') || c, o, c), l: Math.min(g('l') || c, o, c), c, a: g('a') || c, v: g('v') || 0 }); }
    const out = [...M.values()].sort((a, b) => a.t < b.t ? -1 : 1); if (out.length < 2) throw Error('Keine lesbaren Kurszeilen gefunden.');
    return out;
  }
  const readPrices = csv => csv.trim().split('\n').slice(1).map(l => { const [t, o, h, lo, c, a, v] = l.split(','); return { t, o: +o, h: +h, l: +lo, c: +c, a: +a, v: +v }; });

  root.Calc = { num, mean, median, sma, ema, rsi, macd, boll, resample, back, startOf, atOrBefore, perf, risk, corr, summary, metrics, CATS, points, score, verdict, dcf, epsValue, implied, parseCSV, readPrices, growth };
  if (typeof module !== 'undefined') module.exports = root.Calc;
})(typeof globalThis !== 'undefined' ? globalThis : this);
