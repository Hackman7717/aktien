// Start: Daten laden, dann erste Ansicht
(async () => {
  try { ALL = JSON.parse(await Daten.text('data/werte.json')); } catch (e) { console.error(e); $('#view').innerHTML = empty('Die Daten konnten nicht geladen werden. Prüfe die Internetverbindung.', '<button class="btn" onclick="location.reload()">Neu laden</button>'); return; }
  ALL.forEach(x => BY.set(x.s, x)); const n = {}; ALL.filter(isStock).forEach(x => { n[x.p.date] = (n[x.p.date] || 0) + 1; }); LAST = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; // der Handelstag, an dem die meisten Aktien stehen
  for (const s in own) addOwn(s, own[s]);
  rescore(); addEventListener('hashchange', () => { if ($('#sheet').open) shut(); render(); });
  let t = 0; const recolor = () => { clearTimeout(t); t = setTimeout(() => render(true), 60); }; matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolor);
  setTheme(); render(); live(); setInterval(live, 60000); const born = Date.now();
  // Kommt die App nach über einer Stunde wieder nach vorn, lädt sie die neuen Kurse. Nicht mitten in einer Eingabe.
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (Date.now() - born > 36e5 && navigator.onLine && !$('#sheet').open && !typing()) location.reload(); else live(); });
})();
