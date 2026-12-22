// Liest die Datendateien. Auf der GitHub-Seite setzt tools/pages.js window.SCHUTZ:
// dann liegen sie als AES-GCM-verschlüsseltes gzip vor und das Passwort wird einmal abgefragt.
{
  const P = window.SCHUTZ, raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const load = async u => { const r = await fetch(u); if (!r.ok) throw Error(r.status); return r; };
  const open = async (key, buf) => {
    const clear = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
    return new Response(new Blob([clear]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  };
  // Gemerkt wird nur der nicht auslesbare Schlüssel, nie das Passwort.
  const db = (mode, fn) => new Promise((ok, no) => {
    const q = indexedDB.open('aktien-schutz', 1); q.onupgradeneeded = () => q.result.createObjectStore('k'); q.onerror = () => no(q.error);
    q.onsuccess = () => { const t = q.result.transaction('k', mode), r = fn(t.objectStore('k')); t.oncomplete = () => { ok(r.result); q.result.close(); }; t.onerror = () => no(t.error); };
  });
  const derive = async pw => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: raw(P.salt), iterations: P.iter }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const fits = async key => { try { return await open(key, raw(P.test).buffer) === 'ok'; } catch { return false; } };
  async function unlock() {
    try { const k = await db('readonly', s => s.get(P.salt)); if (k && await fits(k)) return k; } catch { /* dann eben fragen */ }
    const f = document.createElement('form'); f.id = 'lock';
    f.innerHTML = '<img src="icon-192.png" alt="" width="72" height="72"><h2>Aktien-App entsperren</h2><input type="text" name="username" value="Aktien-App" autocomplete="username" hidden><label for="pw">Passwort</label><input id="pw" type="password" autocomplete="current-password" required><button>Entsperren</button><p role="status"></p>';
    document.body.append(f); const say = f.querySelector('p'), b = f.querySelector('button');
    return new Promise(done => {
      f.onsubmit = async e => {
        e.preventDefault(); b.disabled = true; say.textContent = 'Wird geprüft …';
        const k = await derive(f.querySelector('#pw').value.trim());
        if (!await fits(k)) { say.textContent = 'Das Passwort stimmt nicht.'; b.disabled = false; return; }
        try { await db('readwrite', s => { s.clear(); return s.put(k, P.salt); }); } catch { /* dann beim nächsten Mal wieder fragen */ }
        f.remove(); done(k);
      };
    });
  }
  let key;
  window.Daten = { text: async u => P ? open(await (key ??= unlock()), await (await load(u + '.bin')).arrayBuffer()) : (await load(u)).text() };
}
