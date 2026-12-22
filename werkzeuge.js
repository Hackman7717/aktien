// Werkzeuge: vier eigenständige Rechner. Dazu die Einstellungen.
const live4 = (v, o, ids, draw) => { v.oninput = e => { const k = ids[e.target.id]; if (!k) return; const q = parse(e.target.value); if (q === null || q < 0) return; o[k] = q; save(); draw(); }; };
VIEW.werkzeuge = (v, id) => TOOL[at.sub](v, id);
const TOOL = {
  sparplan(v, id) {
    const o = S.plan; if (!BY.has(o.s)) o.s = ALL[0].s; const x = BY.get(o.s), c = cu(x.cur);
    v.innerHTML = `<h1>Sparplan-Rückblick</h1><p class="note">Was wäre aus regelmäßigen Käufen geworden? Gekauft wird am ersten Handelstag jedes Monats, Ausschüttungen werden wieder angelegt.</p><div class="fields"><label for="s-s" class="full">Wert<button type="button" id="s-s">${esc(x.n)}<small>ändern</small></button></label>${field('s-r', `Monatlich in ${c || 'Punkten'}`, o.rate)}${field('s-o', `Einmalig zu Beginn in ${c || 'Punkten'}`, o.once)}<label for="s-y">Zeitraum<select id="s-y">${opts([[1, '1 Jahr'], [2, '2 Jahre'], [3, '3 Jahre'], [4, '4 Jahre'], [5, '5 Jahre']], o.y)}</select></label></div><div id="s-x"></div>`;
    const draw = () => withRows(id, [o.s], ([r]) => {
      cleanup.forEach(f => f()); cleanup = []; const from = [C.back(r.at(-1).t, { y: o.y }), r[0].t].sort()[1], q = C.plan(r, { rate: o.rate, once: o.once, from }); if (!q) { $('#s-x').innerHTML = empty('Trage einen monatlichen oder einmaligen Betrag ein.'); return; }
      const f = z => N[0].format(z) + (c ? ' ' + c : '');
      $('#s-x').innerHTML = `<div class="res"><div><span>Eingezahlt</span><b>${esc(f(q.paid))}</b></div><div><span>Wert am Ende</span><b>${esc(f(q.end))}</b></div><div><span>Gewinn</span><b>${chg(q.end - q.paid, z => (z > 0 ? '+' : '') + esc(f(z)))}</b></div><div><span>Rendite pro Jahr</span><b>${ps(q.irr)}</b></div></div><div class="legend" id="s-l"></div><div class="tall" id="s-c"></div><p class="note">${day(q.out[0].t)} bis ${day(q.out.at(-1).t)}, ohne Gebühren und Steuern, in der Handelswährung. Vergangene Renditen sagen nichts Sicheres über künftige.${x.k === 'index' ? ' Einen Index kann man nicht direkt kaufen.' : ''}</p>`;
      lineChart($('#s-c'), [{ n: 'Wert', c: 'c1', area: true, d: q.out.map(p => ({ t: p.t, v: p.v })) }, { n: 'Eingezahlt', c: 'c2', d: q.out.map(p => ({ t: p.t, v: p.paid })) }], f, { legend: $('#s-l') });
    }, $('#s-x'));
    $('#s-s').onclick = () => pickSheet('Wert für den Sparplan', q => !['devise', 'zins'].includes(q.k) && q.s !== '^VIX', s => { o.s = s; save(); render(true); });
    draw(); live4(v, o, { 's-r': 'rate', 's-o': 'once' }, draw); v.onchange = e => { if (e.target.id === 's-y') o.y = +e.target.value; else return; save(); render(true); };
  },
  zinseszins(v) {
    const o = S.zz; v.innerHTML = `<h1>Zinseszins</h1><p class="note">Wie wächst Geld bei gleichbleibender Rendite?</p><div class="fields">${field('z-s', 'Startbetrag in €', o.start)}${field('z-r', 'Monatlich in €', o.rate)}${field('z-p', 'Rendite pro Jahr (%)', o.r)}${field('z-y', 'Jahre (höchstens 60)', o.y)}</div><div id="z-x"></div>`;
    const draw = () => { const y = clamp(Math.round(o.y), 1, 60), a = C.compound({ start: o.start, rate: o.rate, r: o.r / 100, y }), e = a.at(-1), mx = Math.max(...a.map(q => q.v), 1), st = Math.ceil(a.length / 16), B = a.filter((_, i) => (a.length - 1 - i) % st === 0);
      $('#z-x').innerHTML = `<div class="res"><div><span>Nach ${y} ${y === 1 ? 'Jahr' : 'Jahren'}</span><b>${eur(Math.round(e.v))}</b></div><div><span>Davon eingezahlt</span><b>${eur(Math.round(e.paid))}</b></div><div><span>Davon Ertrag</span><b>${eur(Math.round(e.v - e.paid))}</b></div></div><div class="legend"><span><i style="background:var(--c2)"></i>Eingezahlt</span><span><i style="background:var(--c1)"></i>Ertrag</span></div><div class="stk">${B.map(q => `<div title="Jahr ${q.y}: ${eur(Math.round(q.v))}"><div style="height:${q.v / mx * 100}%"><i style="flex:${Math.max(0, q.v - q.paid)};background:var(--c1)"></i><i style="flex:${q.paid};background:var(--c2)"></i></div><span>${q.y}</span></div>`).join('')}</div><p class="note">Vor Steuern, Gebühren und Inflation. Bei 2 % Inflation entspricht das Ergebnis heute etwa ${eur(Math.round(e.v / 1.02 ** y))}.</p>`; };
    draw(); live4(v, o, { 'z-s': 'start', 'z-r': 'rate', 'z-p': 'r', 'z-y': 'y' }, draw);
  },
  positionsgroesse(v) {
    const o = S.pg; v.innerHTML = `<h1>Positionsgröße</h1><p class="note">Wie viele Stück kannst du kaufen, ohne beim Stoppkurs mehr als einen festen Anteil deines Depots zu verlieren?</p><div class="fields">${field('g-d', 'Depotwert', o.depot)}${field('g-r', 'Höchstes Risiko (% vom Depot)', o.risk)}${field('g-k', 'Kaufkurs', o.kauf)}${field('g-s', 'Stoppkurs', o.stop)}</div><div id="g-x"></div>`;
    const draw = () => { const d = o.kauf - o.stop, R = o.depot * o.risk / 100, raw = d > 0 ? R / d : 0, n = Math.floor(Math.min(raw, o.kauf > 0 ? o.depot / o.kauf : 0) + 1e-9), lim = raw > o.depot / o.kauf;
      $('#g-x').innerHTML = !(d > 0) ? empty('Der Stoppkurs muss unter dem Kaufkurs liegen.') : `<div class="res"><div><span>Stückzahl</span><b>${n0(n)}</b></div><div><span>Kaufsumme</span><b>${n2(n * o.kauf)}</b><small>${p1(o.depot ? n * o.kauf / o.depot : null)} des Depots</small></div><div><span>Verlust am Stoppkurs</span><b>${n2(n * d)}</b><small>${p1(o.depot ? n * d / o.depot : null)} des Depots</small></div></div><p class="note">${lim ? 'Die Stückzahl ist durch den Depotwert begrenzt. ' : ''}Alle Beträge in derselben Währung. Bei Kurssprüngen kann der Verlust größer ausfallen.</p>`; };
    draw(); live4(v, o, { 'g-d': 'depot', 'g-r': 'risk', 'g-k': 'kauf', 'g-s': 'stop' }, draw);
  },
  waehrung(v) {
    const R = { EUR: 1 }; ALL.forEach(x => { if (x.k === 'devise' && /^EUR...=X$/.test(x.s)) R[x.s.slice(3, 6)] = price(x); }); const NM = { EUR: 'Euro', USD: 'US-Dollar', GBP: 'Britisches Pfund', CHF: 'Schweizer Franken', JPY: 'Japanischer Yen', SEK: 'Schwedische Krone', NOK: 'Norwegische Krone', DKK: 'Dänische Krone', PLN: 'Polnischer Zloty', TRY: 'Türkische Lira', CNY: 'Chinesischer Yuan', AUD: 'Australischer Dollar', CAD: 'Kanadischer Dollar' }, L = Object.keys(R).map(k => [k, NM[k] || k]), o = S.wr; if (!R[o.a]) o.a = 'EUR'; if (!R[o.b]) o.b = 'USD';
    v.innerHTML = `<h1>Währungsrechner</h1><div class="fields">${field('k-v', 'Betrag', o.v)}<label for="k-a">Von<select id="k-a">${opts(L, o.a)}</select></label><label for="k-b">Nach<select id="k-b">${opts(L, o.b)}</select></label></div><button class="btn" id="k-t">Tauschen</button><div id="k-x"></div>`;
    const draw = () => { const q = R[o.b] / R[o.a]; $('#k-x').innerHTML = `<div class="res"><div><span>${n2(o.v)} ${o.a} sind</span><b>${n2(o.v * q)} ${o.b}</b></div></div><p class="note">1 ${o.a} = ${N[4].format(q)} ${o.b}. Schlusskurs, Banken rechnen meist mit Aufschlag.</p>`; };
    draw(); live4(v, o, { 'k-v': 'v' }, draw); v.onchange = e => { if (e.target.id === 'k-a') o.a = e.target.value; else if (e.target.id === 'k-b') o.b = e.target.value; else return; save(); draw(); }; v.onclick = e => { if (e.target.id === 'k-t') { [o.a, o.b] = [o.b, o.a]; save(); render(true); } };
  }
};
const setTheme = () => { if (S.theme) document.documentElement.dataset.theme = S.theme; else delete document.documentElement.dataset.theme; };
VIEW.mehr = v => {
  v.innerHTML = `<h1>Einstellungen</h1>
  ${sec('Darstellung', seg('e-t', [['', 'Wie das Gerät'], ['light', 'Hell'], ['dark', 'Dunkel']], S.theme))}
  ${sec('Live-Kurse', `<label class="chk" for="e-l"><input type="checkbox" id="e-l" ${S.live ? 'checked' : ''}><span><b>Krypto live laden</b><small>Fragt jede Minute CoinGecko ab. Der Dienst sieht dabei deine IP-Adresse, aber nicht dein Depot.</small></span></label>`)}
  ${sec('Sicherung', `<p class="note">Watchlists, Depot, Alarme und Notizen liegen nur auf diesem Gerät. Sichere sie ab und zu als Datei, zum Beispiel in „Dateien“ auf dem iPhone.</p><div class="g"><button class="btn" id="e-x">Sicherung speichern</button><button class="btn" id="e-i">Sicherung einspielen</button></div><input type="file" id="e-f" accept=".json,application/json" hidden>`)}
  ${sec('Eigene Kursdaten', `<p class="note">CSV-Datei mit den Spalten Datum und Schlusskurs, zum Beispiel aus deinem Broker.</p><div class="g"><button class="btn" id="e-c">CSV importieren</button></div><input type="file" id="e-cf" accept=".csv,.txt,text/csv" hidden>${ALL.filter(x => x.k === 'csv').map(x => row(x, null, `<button class="ib" data-csv="${esc(x.s)}" aria-label="${esc(x.n)} löschen">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button>`)).join('')}`)}
  ${sec('Über die Daten', `<p class="note">${ALL.filter(x => x.k !== 'csv').length} Werte, Schlusskurse bis ${day(LAST)}. Neue Kurse kommen an Börsentagen am frühen Abend und nach US-Börsenschluss. Kurse und Abschlüsse von Yahoo Finance, Krypto live von <a href="https://www.coingecko.com/">CoinGecko</a>, alles ohne Gewähr. Charts: <a href="https://www.tradingview.com/">TradingView Lightweight Charts</a>. Noten und Signale sind Rechenergebnisse und keine Anlageberatung.</p>`)}
  ${sec('Zurücksetzen', '<button class="btn" id="e-0">Alle eigenen Angaben löschen</button>')}`;
  v.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.closest('#e-t')) { S.theme = b.dataset.v; save(); setTheme(); render(true); }
    if (b.id === 'e-x') {
      const f = new File([JSON.stringify({ app: KEY, d: today(), state: S, csv: own }, null, 1)], `aktien-app-${today()}.json`, { type: 'application/json' });
      if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [f] }); } catch (x) { if (x.name !== 'AbortError') toast('Teilen hat nicht geklappt.'); } } else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Sicherung gespeichert'); }
    }
    if (b.id === 'e-i') $('#e-f').click(); if (b.id === 'e-c') $('#e-cf').click();
    if (b.dataset.csv) { const s = b.dataset.csv, o = own[s]; delete own[s]; mem.set(KEY + '-csv', own); ALL = ALL.filter(x => x.s !== s); BY.delete(s); PR.delete(s); render(true); toast('Gelöscht', () => { own[s] = o; mem.set(KEY + '-csv', own); addOwn(s, o); rescore(); render(true); }); }
    if (b.id === 'e-0') sheet('Wirklich alles löschen?', '<p>Watchlists, Depot, Alarme, Notizen, Zeichnungen und importierte Kurse werden von diesem Gerät gelöscht. Speichere vorher eine Sicherung, wenn du sie behalten willst.</p><div class="g"><button class="btn pri" id="e-00">Alles löschen</button></div>', q => { q.querySelector('#e-00').onclick = () => { S = adopt(null); for (const s in own) { delete own[s]; BY.delete(s); PR.delete(s); } ALL = ALL.filter(x => x.k !== 'csv'); mem.set(KEY + '-csv', own); save(); setTheme(); rescore(); shut(); render(true); toast('Alles gelöscht'); }; });
  };
  v.onchange = async e => {
    if (e.target.id === 'e-l') { S.live = e.target.checked; save(); if (S.live) live(); else { ALL.forEach(x => { delete x.live; }); render(true); } return; }
    const f = e.target.files?.[0]; if (!f) return; e.target.value = '';
    if (e.target.id === 'e-f') { try { const j = JSON.parse(await f.text()); if (j.app !== KEY || !isObj(j.state)) throw 0; const old = [S, own], put = (s, c) => { for (const k in own) { BY.delete(k); PR.delete(k); } ALL = ALL.filter(x => x.k !== 'csv'); S = s; own = c; for (const k in own) addOwn(k, own[k]); const k = mem.set(KEY + '-csv', own) & save(); setTheme(); rescore(); render(true); return k; }, neu = [adopt(j.state), { ...own, ...adoptOwn(j.csv) }]; if (put(...neu)) toast('Sicherung eingespielt', () => put(...old)); else toast(FULL); } catch { toast('Das ist keine gültige Sicherung dieser App.'); } }
    if (e.target.id === 'e-cf') { try { const r = C.parseCSV(await f.text()), n = f.name.replace(/\.[^.]+$/, '').slice(0, 40), s = 'CSV:' + n; own[s] = { n, rows: r.map(q => [q.t, q.o, q.h, q.l, q.c, q.a, q.v]) }; const kept = mem.set(KEY + '-csv', own); addOwn(s, own[s]); rescore(); goTo(href(s)); toast(kept ? `${n}: ${n0(r.length)} Kurse importiert` : 'Importiert, aber der Speicher ist voll. Die Daten gelten bis zum Schließen.'); } catch (x) { toast(x.message); } }
  };
};
