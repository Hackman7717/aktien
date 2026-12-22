// Liest die Datendateien.
window.Daten = { text: async u => { const r = await fetch(u); if (!r.ok) throw Error(r.status); return r.text(); } };
indexedDB?.deleteDatabase('aktien-schutz'); // Rest der früheren Passwortsperre
