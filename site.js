/* rawouter docs — copy buttons + per-page TOC + active nav. No dependencies. */
(function () {
  'use strict';

  /* ---- copy buttons on every fenced code block ---- */
  function addCopyButtons() {
    document.querySelectorAll('.content pre').forEach(function (pre) {
      if (pre.querySelector('.copy-btn')) return;
      var code = pre.querySelector('code');
      if (!code) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn';
      btn.textContent = 'Copy';
      btn.setAttribute('aria-label', 'Copy code to clipboard');
      btn.addEventListener('click', function () {
        var text = code.innerText;
        var done = function () {
          btn.textContent = 'Copied ✓';
          btn.classList.add('copied');
          setTimeout(function () {
            btn.textContent = 'Copy';
            btn.classList.remove('copied');
          }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () { fallback(text, done); });
        } else {
          fallback(text, done);
        }
      });
      pre.appendChild(btn);
    });
  }

  function fallback(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* noop */ }
    document.body.removeChild(ta);
  }

  /* ---- per-page table of contents from h2s ---- */
  function buildToc() {
    var shell = document.querySelector('.shell');
    var content = document.querySelector('.content');
    if (!shell || !content) return;
    var heads = content.querySelectorAll('h2');
    if (heads.length < 3) return;

    var slug = function (s) {
      return s.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    };
    var nav = document.createElement('nav');
    nav.id = 'toc';
    nav.setAttribute('aria-label', 'On this page');
    var title = document.createElement('p');
    title.className = 'toc-title';
    title.textContent = 'On this page';
    nav.appendChild(title);

    var links = [];
    heads.forEach(function (h) {
      if (!h.id) h.id = slug(h.textContent);
      var a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent;
      nav.appendChild(a);
      links.push({ a: a, h: h });
    });
    shell.appendChild(nav);

    /* highlight the section in view */
    if ('IntersectionObserver' in window) {
      var current = null;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            if (current) current.classList.remove('here');
            var m = links.find(function (l) { return l.h === e.target; });
            if (m) { m.a.classList.add('here'); current = m.a; }
          }
        });
      }, { rootMargin: '0px 0px -70% 0px' });
      links.forEach(function (l) { io.observe(l.h); });
    }
  }

  /* ---- mark current page in the top nav ---- */
  function markActiveNav() {
    var path = location.pathname.replace(/.*\//, '/').replace(/^\/rawouter-docs\//, '/');
    var here = path === '/' ? '/index.html' : path;
    document.querySelectorAll('.topnav a').forEach(function (a) {
      var href = a.getAttribute('href').replace(/^.*\/rawouter-docs/, '').replace(/^.*\/(?=[^/]*$)/, '/');
      if (href === here || (href !== '/' && here === href)) a.classList.add('active');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    addCopyButtons();
    buildToc();
    markActiveNav();
  });
})();
