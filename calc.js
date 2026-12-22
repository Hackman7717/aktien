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
  function back(t, { y = 0, m = 0, d = 0 }) { // gleicher Tag vor y Jahren / m Monaten, am Monatsende gekappt
    if (d) return new Date(Date.parse(t) - d * 864e5).toISOString().slice(0, 10);
    const [Y, M, D] = t.split('-').map(Number), n = Y * 12 + M - 1 - y * 12 - m, yy = Math.floor(n / 12), mm = n % 12;
    const last = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
    return `${yy}-${String(mm + 1).padStart(2, '0')}-${String(Math.min(D, last)).padStart(2, '0')}`;
  }
  const RANGES = { '1W': { d: 7 }, '1M': { m: 1 }, '3M': { m: 3 }, '6M': { m: 6 }, '1J': { y: 1 }, '3J': { y: 3 }, '5J': { y: 5 }, '10J': { y: 10 } };
  function startOf(t, range) { return range === 'Max' ? '0000' : range === 'YTD' ? (Number(t.slice(0, 4)) - 1) + '-12-31' : back(t, RANGES[range]); }
  function atOrBefore(rows, t) { let lo = 0, hi = rows.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (rows[m].t <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
  function perf(rows, range, f = 'c') { const i = atOrBefore(rows, startOf(rows[rows.length - 1].t, range)); return i < 0 ? null : rows[rows.length - 1][f] / rows[i][f] - 1; }
  const years = (a, b) => (Date.parse(b) - Date.parse(a)) / 31557600000;
  function risk(rows, f = 'a') {
    if (rows.length < 20) return {};
    const r = []; let peak = -Infinity, dd = 0;
    rows.forEach((x, i) => { if (i) r.push(Math.log(x[f] / rows[i - 1][f])); peak = Math.max(peak, x[f]); dd = Math.min(dd, x[f] / peak - 1); });
    const n = years(rows[0].t, rows[rows.length - 1].t), tot = rows[rows.length - 1][f] / rows[0][f] - 1;
    return { tot, cagr: n >= .95 ? (1 + tot) ** (1 / n) - 1 : null, vol: std(r) * Math.sqrt(r.length / n), dd };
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
      date: L.t, last: L.c, prev: rows.length > 1 ? rows[rows.length - 2].c : null, w1: perf(rows, '1W'), m1: perf(rows, '1M'), m3: perf(rows, '3M'), m6: perf(rows, '6M'), ytd: perf(rows, 'YTD'), y1: perf(rows, '1J'), y3: perf(rows, '3J'), y5: perf(rows, '5J'),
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
    const p = st.p, f = st.f, m = { r200: p.s200 ? p.last / p.s200 - 1 : null, y1: p.y1, m6: p.m6, vol: p.vol, dy: num(st.div) ? st.div / p.last : st.k === 'aktie' ? 0 : null };
    if (!f) return m;
    const t = f.t || {}, b = f.b || {}, cap = num(f.sh) ? f.sh * p.last : null, nd = !st.cap && !st.nodebt && num(b.debt) && num(b.cash) ? b.debt - b.cash : null, ev = num(cap) && num(nd) ? cap + nd : null, fin = !!st.fin;
    Object.assign(m, {
      cap, nd, pe: div(cap, t.ni), pb: b.eq > 0 ? div(cap, b.eq) : null, ps: div(cap, t.rev),
      roe: b.eq > 0 ? div(t.ni, b.eq) : null, nm: div(t.ni, t.rev), gr: fin ? null : growth(f.y, 'rev'), gn: growth(f.y, 'ni'), eps: div(t.ni, f.sh)
    });
    if (!fin) Object.assign(m, { evx: t.ebitda > 0 && !st.noebitda ? div(ev, t.ebitda) : null, fy: st.cap ? null : div(t.fcf, cap), om: div(t.op, t.rev), fm: st.cap ? null : div(t.fcf, t.rev), lev: t.ebitda > 0 && !st.noebitda ? div(nd, t.ebitda) : null, cr: div(b.ca, b.cl), eqr: div(b.eq, b.ta) });
    else m.eqr = null;
    if (m.pe !== null && m.pe <= 0) { m.pe = null; m.loss = true; }
    return m;
  }

  // ---- Punktesystem: je Kennzahl linear zwischen "0 Punkte" und "100 Punkte"
  const CATS = [
    { k: 'wert', n: 'Preis', q: 'Wie günstig ist der Kurs?', m: [['pe', 35, 10], ['evx', 20, 6], ['fy', 0, .07], ['pb', 8, 1, 'fin']] },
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

  // ---- Technische Signale: s = 1 spricht für Aufwärts, -1 für Abwärts, 0 neutral
  function signals(rows) {
    const c = rows.map(r => r.c), n = c.length - 1, L = c[n], at = a => a[n], s50 = at(sma(c, 50)), s200 = at(sma(c, 200)), out = [], add = (k, v, s) => out.push({ k, v, s });
    if (num(s200)) add('lang', L / s200 - 1, L > s200 ? 1 : -1);
    if (num(s50)) add('mittel', L / s50 - 1, L > s50 ? 1 : -1);
    if (num(s50) && num(s200)) {
      const a = sma(c, 50), b = sma(c, 200); let i = n; while (i > 200 && (a[i] > b[i]) === (a[n] > b[n])) i--;
      out.push({ k: 'kreuz', v: s50 / s200 - 1, s: s50 > s200 ? 1 : -1, t: i > 200 ? rows[i + 1].t : null });
    }
    const m = macd(c); if (num(at(m.hist))) out.push({ k: 'macd', v: at(m.hist), s: at(m.hist) > 0 ? 1 : -1, d: at(m.hist) - m.hist[n - 1] });
    const p3 = perf(rows, '3M'); if (num(p3)) add('m3', p3, p3 > .02 ? 1 : p3 < -.02 ? -1 : 0);
    const y = rows.slice(Math.max(0, atOrBefore(rows, back(rows[n].t, { y: 1 })))), hi = Math.max(...y.map(r => r.h)), lo = Math.min(...y.map(r => r.l)), pos = hi > lo ? (L - lo) / (hi - lo) : .5;
    add('spanne', pos, pos > .7 ? 1 : pos < .3 ? -1 : 0);
    const r = at(rsi(c)); if (num(r)) add('rsi', r, 0);
    return out;
  }

  // ---- Risiko im Detail
  function drawdown(rows, f = 'a') { let p = -Infinity; return rows.map(r => { p = Math.max(p, r[f]); return { t: r.t, v: r[f] / p - 1 }; }); }
  function months(rows, f = 'a') { // Monatsrenditen; der erste, unvollständige Monat fehlt
    const end = new Map(); for (const r of rows) end.set(r.t.slice(0, 7), r[f]); const k = [...end.keys()], out = [];
    for (let i = 1; i < k.length; i++) out.push({ y: +k[i].slice(0, 4), m: +k[i].slice(5), v: end.get(k[i]) / end.get(k[i - 1]) - 1 }); return out;
  }
  function days(rows, f = 'a') {
    const a = rows.slice(1).map((r, i) => ({ t: r.t, v: r[f] / rows[i][f] - 1 })), s = [...a].sort((x, y) => x.v - y.v); if (s.length < 40) return null;
    return { worst: s[0], best: s[s.length - 1], var95: s[Math.floor(s.length * .05)].v, pos: a.filter(x => x.v > 0).length / a.length };
  }
  function weekly(rows, f) { const m = new Map(); for (const r of rows) { const d = new Date(r.t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); m.set(d.toISOString().slice(0, 10), r[f]); } return m; }
  function beta(a, b, f = 'a') {
    const A = weekly(a, f), B = weekly(b, f), k = [...A.keys()].filter(t => B.has(t)), x = [], y = []; for (let i = 1; i < k.length; i++) { x.push(B.get(k[i]) / B.get(k[i - 1]) - 1); y.push(A.get(k[i]) / A.get(k[i - 1]) - 1); }
    if (x.length < 30) return null; const mx = mean(x), my = mean(y); let s = 0, q = 0; x.forEach((v, i) => { s += (v - mx) * (y[i] - my); q += (v - mx) ** 2; }); return q ? s / q : null;
  }

  // ---- Sparplan im Rückblick: Kauf am ersten Handelstag jedes Monats, Ausschüttungen wieder angelegt
  function plan(rows, { rate = 0, once = 0, from }) {
    // Start am nächsten Monatsanfang, damit ein Jahr genau zwölf Raten hat.
    if (rows.length && !(from <= rows[0].t && rows[0].t.slice(8) < '05') && from.slice(8) !== '01') from = back(from.slice(0, 7) + '-01', { m: -1 });
    const R = rows.filter(r => r.t >= from); if (R.length < 2) return null; let n = 0, paid = 0, m = ''; const flow = [], out = [];
    for (const r of R) {
      let b = 0; if (r === R[0]) b += once; if (r.t.slice(0, 7) !== m) { m = r.t.slice(0, 7); b += rate; } if (b) { n += b / r.a; paid += b; flow.push([r.t, b]); }
      out.push({ t: r.t, v: n * r.a, paid });
    }
    const end = out[out.length - 1], npv = i => flow.reduce((s, [t, b]) => s + b * (1 + i) ** years(t, end.t), 0) - end.v; let lo = -.99, hi = 10;
    if (!(paid > 0)) return null; for (let i = 0; i < 80; i++) { const x = (lo + hi) / 2; npv(x) > 0 ? hi = x : lo = x; }
    return { out, paid, end: end.v, irr: years(R[0].t, end.t) >= .95 ? (lo + hi) / 2 : null };
  }
  function compound({ start = 0, rate = 0, r, y }) { const q = (1 + r) ** (1 / 12) - 1, out = [{ y: 0, v: start, paid: start }]; let v = start; for (let m = 1; m <= y * 12; m++) { v = v * (1 + q) + rate; if (m % 12 === 0) out.push({ y: m / 12, v, paid: start + rate * m }); } return out; }

  // ---- Kacheln für die Heatmap: Fläche = Gewicht, möglichst quadratisch
  function treemap(items, x, y, w, h) {
    const T = items.reduce((s, i) => s + i.w, 0), out = []; if (!(T > 0) || w <= 0 || h <= 0) return out; const k = w * h / T; let q = [...items].sort((a, b) => b.w - a.w);
    const worst = (row, side) => { const s = row.reduce((a, i) => a + i.w * k, 0); return Math.max(...row.map(i => { const a = i.w * k; return Math.max(side * side * a / (s * s), s * s / (side * side * a)); })); };
    while (q.length) {
      const side = Math.min(w, h), row = [q.shift()]; while (q.length && worst([...row, q[0]], side) <= worst(row, side)) row.push(q.shift());
      const s = row.reduce((a, i) => a + i.w * k, 0), d = s / side; let o = 0;
      for (const i of row) { const l = i.w * k / d; out.push(w >= h ? { ...i, x, y: y + o, w: d, h: l } : { ...i, x: x + o, y, w: l, h: d }); o += l; }
      if (w >= h) { x += d; w -= d; } else { y += d; h -= d; }
    }
    return out;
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
    // Dezimalzeichen: das letzte Trennzeichen in der Kursspalte. Drei Stellen dahinter sind bei Punkt und Komma mehrdeutig und zählen nur, wenn nichts anderes vorliegt.
    const px = body.map(r => r[I.c] || ''), last = s => s[Math.max(s.lastIndexOf(','), s.lastIndexOf('.'))], sure = px.find(s => /[.,](\d{1,2}|\d{4,})$/.test(s) || /\..*,|,.*\./.test(s)), de = sure ? last(sure) === ',' : d === ';';
    const N = s => { if (s === undefined || s === '') return null; const m = /([KMB])$/i.exec(s), x = Number((de ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')).replace(/[^\d.eE-]/g, '')); return isFinite(x) ? x * (m ? { K: 1e3, M: 1e6, B: 1e9 }[m[1].toUpperCase()] : 1) : null; };
    // Bei a/b/JJJJ entscheidet die ganze Spalte: ein Wert über 12 legt Tag und Monat fest.
    const us = body.some(r => /^\d{1,2}\/(1[3-9]|2\d|3[01])\/\d{4}/.test(r[I.t]));
    const D = s => { let m; if (m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s)) return m[0]; if (m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(s)) { const [a, b] = us && s.includes('/') ? [m[2], m[1]] : [m[1], m[2]]; return `${m[3]}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`; } return null; };
    const M = new Map();
    for (const r of body) { const t = D(r[I.t]), c = N(r[I.c]); if (!t || !(c > 0)) continue; const g = k => I[k] < 0 ? null : N(r[I[k]]), o = g('o') || c; M.set(t, { t, o, h: Math.max(g('h') || c, o, c), l: Math.min(g('l') || c, o, c), c, a: g('a') || c, v: g('v') || 0 }); }
    const out = [...M.values()].sort((a, b) => a.t < b.t ? -1 : 1); if (out.length < 2) throw Error('Keine lesbaren Kurszeilen gefunden.');
    return out;
  }
  const readPrices = csv => csv.trim().split('\n').slice(1).map(l => { const [t, o, h, lo, c, a, v] = l.split(','); return { t, o: +o, h: +h, l: +lo, c: +c, a: a === undefined ? +c : +a, v: +v || 0 }; });

  root.Calc = { num, mean, median, sma, ema, rsi, macd, boll, resample, back, startOf, atOrBefore, perf, risk, corr, summary, metrics, CATS, points, score, verdict, dcf, epsValue, implied, signals, drawdown, months, days, beta, plan, compound, treemap, years, parseCSV, readPrices, growth };
  if (typeof module !== 'undefined') module.exports = root.Calc;
})(typeof globalThis !== 'undefined' ? globalThis : this);
