# rawouter-docs

Public documentation site for [`moonlandingfleet/rawouter`](https://github.com/moonlandingfleet/rawouter)
(the private repo). Published with GitHub Pages: <https://moonlandingfleet.github.io/rawouter-docs/>

- Content: the `docs/*.md` set (quickstart, api, configuration, local-development,
  operations, providers-and-models, snapshots) + this landing page.
- Styling: hand-rolled dark theme (`assets/css/style.css`), custom layout
  (`_layouts/default.html`), `site.js` adds copy buttons / page TOC / active nav.
  No theme gem, no build pipeline beyond GitHub Pages' default Jekyll.
- The tenant API key is **not** stored in plaintext here — `key.json` holds the
  AES-256-GCM ciphertext (PBKDF2-SHA256, 250k iterations); the passphrase is
  distributed out-of-band. Unlock UI: quickstart → "Reveal the API key".
  Rotate the passphrase by re-running the encrypt script against `key.json`.

## Updating

Docs are authored in the private `rawouter` repo. To refresh this site: copy the
current `docs/*.md`, prepend `layout: default` front matter, rewrite `.md` links
to `.html`, replace any plaintext `rw_...` key with the `$RW_KEY` placeholder
plus a pointer to the reveal widget, then push to `main`.
