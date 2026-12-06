/* rawouter docs — passphrase-gated API key reveal (AES-256-GCM, PBKDF2-SHA256). */
(function () {
  async function reveal() {
    const pass = document.getElementById('kg-pass').value;
    const out = document.getElementById('kg-out');
    const err = document.getElementById('kg-err');
    err.textContent = '';
    try {
      const blob = await (await fetch('key.json')).json();
      const enc = new TextEncoder();
      const km = await crypto.subtle.importKey('raw', enc.encode(pass),
        'PBKDF2', false, ['deriveKey']);
      const k = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: Uint8Array.from(atob(blob.salt), c => c.charCodeAt(0)),
          iterations: blob.iter, hash: 'SHA-256' },
        km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      const pt = await crypto.subtle.decrypt(
        { name: 'AES-GCM',
          iv: Uint8Array.from(atob(blob.iv), c => c.charCodeAt(0)),
          tagLength: 128 },
        k,
        (function (ct, tag) {
          const all = new Uint8Array(ct.length + tag.length);
          all.set(ct, 0); all.set(tag, ct.length);
          return all;
        })(Uint8Array.from(atob(blob.ct), c => c.charCodeAt(0)),
            Uint8Array.from(atob(blob.tag), c => c.charCodeAt(0))));
      out.textContent = new TextDecoder().decode(pt);
      out.className = 'kg-ok';
    } catch (e) {
      err.textContent = 'Wrong passphrase (or browser without WebCrypto).';
      out.textContent = '••••••••';
    }
  }
  document.addEventListener('DOMContentLoaded', function () {
    const b = document.getElementById('kg-btn');
    if (!b) return;
    b.addEventListener('click', reveal);
    document.getElementById('kg-pass').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') reveal();
    });
  });
})();
