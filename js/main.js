/* ==========================================================================
   SIS4FOUR — interaksi halaman
   1. Footer tahun      2. Menu mobile        3. Link nav aktif saat scroll
   4. Hitung statistik  5. Cari mahasiswa     6. Lightbox (galeri + foto mahasiswa)
   ========================================================================== */
(function () {
  'use strict';

  var $  = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Tahun di footer ---------- */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- 2. Menu mobile ---------- */
  var navToggle = $('#navToggle');
  var navMenu = $('#navMenu');

  function setMenu(open) {
    if (!navToggle || !navMenu) return;
    navMenu.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () {
      setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
    });
    navMenu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('#navbar')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        navToggle.focus();
      }
    });
  }

  /* ---------- 3. Link navigasi aktif ---------- */
  var navLinks = $$('.navbar__menu a[href^="#"]');
  var sections = navLinks
    .map(function (a) { return $(a.getAttribute('href')); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + entry.target.id;
          a.classList.toggle('is-active', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach(function (sec) { spy.observe(sec); });
  }

  /* ---------- 4. Hitung naik statistik (hanya angka kecil) ---------- */
  var statsEl = $('#stats');
  if (statsEl && 'IntersectionObserver' in window && !reduceMotion) {
    var counters = $$('[data-count]', statsEl).filter(function (el) {
      return parseInt(el.dataset.count, 10) <= 100;
    });
    counters.forEach(function (el) { el.textContent = '0'; });

    var statsObserver = new IntersectionObserver(function (entries, obs) {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      var start = performance.now(), dur = 900;
      (function tick(now) {
        var t = Math.min((now - start) / dur, 1);
        var eased = 1 - Math.pow(1 - t, 3);
        counters.forEach(function (el) {
          el.textContent = Math.round(parseInt(el.dataset.count, 10) * eased);
        });
        if (t < 1) requestAnimationFrame(tick);
      })(start);
    }, { threshold: 0.4 });
    statsObserver.observe(statsEl);
  }

  /* ---------- 5. Cari mahasiswa ---------- */
  var searchInput = $('#searchMember');
  var memberGrid = $('#memberGrid');
  var memberCount = $('#memberCount');
  var memberEmpty = $('#memberEmpty');

  function normalize(str) {
    return String(str)
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[’‘`´]/g, "'")
      .trim();
  }

  if (searchInput && memberGrid) {
    var cards = $$('.member', memberGrid);

    var filterMembers = function () {
      var q = normalize(searchInput.value);
      var shown = 0;
      cards.forEach(function (card) {
        var hay = card.dataset.name + ' ' + card.dataset.nim;
        var match = !q || hay.indexOf(q) !== -1;
        card.hidden = !match;
        if (match) shown++;
      });
      memberCount.textContent = shown + ' mahasiswa';
      if (memberEmpty) memberEmpty.hidden = shown !== 0;
    };

    searchInput.addEventListener('input', filterMembers);
  }

  /* ---------- 6. Lightbox ---------- */
  var lb = $('#lightbox');
  var lbImg = $('#lbImg');
  var lbCaption = $('#lbCaption');
  var lbClose = $('#lbClose');
  var lbPrev = $('#lbPrev');
  var lbNext = $('#lbNext');

  var items = [];
  var current = 0;
  var opener = null;

  function collectItems(trigger) {
    if (trigger.closest('#galleryGrid')) {
      var shots = $$('#galleryGrid .gallery__btn');
      return shots.map(function (btn, i) {
        var thumb = $('img', btn);
        return {
          el: btn,
          src: btn.dataset.full,
          alt: thumb ? thumb.alt : '',
          caption: 'Dokumentasi ' + (i + 1) + ' dari ' + shots.length
        };
      });
    }
    // foto mahasiswa: hanya kartu yang sedang tampil (ikut hasil pencarian)
    return $$('#memberGrid .member:not([hidden]) .member__media--photo').map(function (btn) {
      return {
        el: btn,
        src: btn.dataset.full,
        alt: 'Foto ' + btn.dataset.caption,
        caption: btn.dataset.caption
      };
    });
  }

  function preload(i) {
    if (!items.length) return;
    var item = items[(i + items.length) % items.length];
    var img = new Image();
    img.src = item.src;
  }

  function show(i) {
    current = (i + items.length) % items.length;
    var item = items[current];
    lbImg.classList.add('is-loading');
    lbImg.alt = item.alt;
    lbImg.src = item.src;
    lbCaption.textContent = item.caption;
    preload(current + 1);
    preload(current - 1);
  }

  function openLightbox(trigger) {
    items = collectItems(trigger);
    var index = items.findIndex(function (it) { return it.el === trigger; });
    if (index < 0) return;
    opener = trigger;
    var multiple = items.length > 1;
    lbPrev.hidden = !multiple;
    lbNext.hidden = !multiple;
    lb.hidden = false;
    document.documentElement.classList.add('is-lightbox-open');
    show(index);
    lbClose.focus();
  }

  function closeLightbox() {
    lb.hidden = true;
    document.documentElement.classList.remove('is-lightbox-open');
    lbImg.removeAttribute('src');
    if (opener && document.contains(opener)) opener.focus();
    opener = null;
  }

  if (lb && lbImg) {
    lbImg.addEventListener('load', function () { lbImg.classList.remove('is-loading'); });
    lbImg.addEventListener('error', function () { lbImg.classList.remove('is-loading'); });

    // buka dari galeri atau foto mahasiswa
    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('.gallery__btn, .member__media--photo');
      if (trigger) openLightbox(trigger);
    });

    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { show(current - 1); });
    lbNext.addEventListener('click', function () { show(current + 1); });

    // klik area gelap di luar foto = tutup
    lb.addEventListener('click', function (e) {
      if (e.target === lb) closeLightbox();
    });

    // keyboard: Esc, panah kiri/kanan, Tab dikunci di dalam dialog
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
      else if (e.key === 'ArrowLeft' && items.length > 1) { show(current - 1); }
      else if (e.key === 'ArrowRight' && items.length > 1) { show(current + 1); }
      else if (e.key === 'Tab') {
        var focusable = [lbClose, lbPrev, lbNext].filter(function (b) { return !b.hidden; });
        var first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (focusable.indexOf(document.activeElement) === -1) { e.preventDefault(); first.focus(); }
      }
    });

    // geser kiri/kanan di layar sentuh
    var touchX = null, touchY = null;
    lb.addEventListener('touchstart', function (e) {
      touchX = e.changedTouches[0].clientX;
      touchY = e.changedTouches[0].clientY;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (touchX === null || items.length < 2) return;
      var dx = e.changedTouches[0].clientX - touchX;
      var dy = e.changedTouches[0].clientY - touchY;
      touchX = touchY = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        show(dx < 0 ? current + 1 : current - 1);
      }
    }, { passive: true });
  }
})();
