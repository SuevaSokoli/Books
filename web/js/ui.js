/* Shared UI pieces: escaping, icons, avatars, book covers, toast, sheet. */
(function () {
  'use strict';
  const Lex = (window.Lex = window.Lex || {});

  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const svg = (inner, fill) =>
    `<svg class="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" ${
      fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"'
    }>${inner}</svg>`;

  const icon = {
    book: svg('<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    check: svg('<path d="M20 6 9 17l-5-5"/>'),
    star: svg('<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>', true),
    sliders: svg('<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'),
    screen: svg('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
    x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
    chevron: svg('<path d="m9 18 6-6-6-6"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    expand: svg('<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>'),
    download: svg('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>'),
    upload: svg('<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>'),
    heart: svg('<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>'),
    back: svg('<path d="m15 18-6-6 6-6"/>'),
    pencil: svg('<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>'),
    print: svg('<path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="7" rx="1"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>'),
    undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
  };

  function initials(name) {
    const parts = String(name).trim().split(/\s+/);
    const a = parts[0] ? parts[0][0] : '?';
    const b = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (a + b).toLocaleUpperCase('sq');
  }

  function hash(str) {
    let h = 0;
    for (const ch of str) h = (h * 31 + ch.codePointAt(0)) | 0;
    return Math.abs(h);
  }

  // Cartoon kid icons. Hair and shirt vary per child so the grid doesn't look like 28 copies.
  const HAIR = ['#4a2e1f', '#2b1d16', '#7a4a2a', '#9c5a2e', '#3b2a20', '#b8894f', '#5c3a24', '#1f1a17'];
  const SHIRT = ['#6e9f6a', '#5a8dbe', '#e0905a', '#9a7bc4', '#c9a24e', '#d97a8c', '#4fa894', '#d9b43b'];
  const SKIN = '#f5d3ba';

  function kidSvg(p) {
    const hair = HAIR[hash(p.name) % HAIR.length];
    const shirt = SHIRT[(p.colorIndex + 3) % SHIRT.length];
    const body = `<path d="M14 68c0-11 8-17.5 18-17.5S50 57 50 68z" fill="${shirt}"/>
      <rect x="28.5" y="43" width="7" height="9" rx="3" fill="${SKIN}"/>`;
    const face = `<circle cx="32" cy="34" r="13.5" fill="${SKIN}"/>
      <g class="kid-eyes"><circle cx="27" cy="34.5" r="1.8" fill="#2a2833"/><circle cx="37" cy="34.5" r="1.8" fill="#2a2833"/></g>
      <circle cx="23.6" cy="38.6" r="2.4" fill="#f09a9a" opacity=".55"/><circle cx="40.4" cy="38.6" r="2.4" fill="#f09a9a" opacity=".55"/>
      <path d="M28.5 40.6q3.5 3 7 0" fill="none" stroke="#2a2833" stroke-width="1.7" stroke-linecap="round"/>`;
    if (p.gender === 'f') {
      return `<svg class="kid" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <path d="M16 36c0-13 7-22 16-22s16 9 16 22v13c0 2-1.5 3.5-3.5 3.5h-25C17.5 52.5 16 51 16 49z" fill="${hair}"/>
        ${body}${face}
        <path d="M18.5 32c.8-9 6.5-14.5 13.5-14.5S44.7 23 45.5 32c-6-.5-10.5-3.5-12.5-7.5-2.5 4.5-8 7.5-14.5 7.5z" fill="${hair}"/>
        <path d="M42.5 18.5l6.5-4.2v8.4zM42.5 18.5L36 14.3v8.4z" fill="#e8687d"/><circle cx="42.5" cy="18.5" r="2" fill="#c94f64"/>
      </svg>`;
    }
    return `<svg class="kid" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        ${body}
        <circle cx="18.6" cy="35" r="3" fill="${SKIN}"/><circle cx="45.4" cy="35" r="3" fill="${SKIN}"/>
        ${face}
        <path d="M18.6 31.5C18.8 22.5 24.6 17 32 17s13.2 5.5 13.4 14.5c-2.4-2.6-6-4.4-10.6-4.6-1.6 1.6-4.2 2.6-7.2 2.6-3.4 0-6.4.8-9 2z" fill="${hair}"/>
        <path d="M29.5 17.8c.4-3.2 3.2-5.2 6.4-4.5-1.9.9-3 2.4-3.2 4.5z" fill="${hair}"/>
      </svg>`;
  }

  // A child with no icon chosen yet keeps the initials.
  const avatar = (p, extra = '') =>
    `<span class="avatar ${extra}${p.gender ? ' has-kid' : ''}" style="--av: var(--av-${p.colorIndex % 8})" aria-hidden="true">${
      p.gender === 'f' || p.gender === 'm' ? kidSvg(p) : esc(initials(p.name))
    }</span>`;

  const coverColor = (book) => `var(--cv-${hash(Lex.store.util.normalize(book.title)) % 8})`;
  const cover = (book) => `<span class="cover" style="--cv: ${coverColor(book)}" aria-hidden="true"></span>`;

  // ---------- toast with undo ----------
  let toastTimer = null;
  function hideToast() {
    clearTimeout(toastTimer);
    const box = document.getElementById('toasts');
    if (box) box.innerHTML = '';
  }
  function toast(msg, opts = {}) {
    const box = document.getElementById('toasts');
    clearTimeout(toastTimer);
    const t = Lex.t;
    box.innerHTML = `<div class="toast${opts.warn ? ' toast-warn' : ''}"><span class="toast-msg">${esc(msg)}</span>${
      opts.undo ? `<button type="button" class="toast-undo">${icon.undo}<span>${t.undo}</span></button>` : ''
    }</div>`;
    const el = box.firstElementChild;
    const ms = opts.undo ? 8000 : 3500;
    const start = () => (toastTimer = setTimeout(hideToast, ms));
    if (opts.undo) {
      el.querySelector('.toast-undo').addEventListener('click', () => {
        if (Lex.store.undo()) toast(t.undone);
        else hideToast();
      });
    }
    // Don't let it vanish while she is reaching for it.
    el.addEventListener('pointerenter', () => clearTimeout(toastTimer));
    el.addEventListener('pointerleave', start);
    el.addEventListener('focusin', () => clearTimeout(toastTimer));
    start();
  }

  // ---------- sheet (bottom sheet on phones, dialog on larger screens) ----------
  let current = null;
  const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select, [tabindex]:not([tabindex="-1"])';

  function openSheet({ title, body, className = '' }) {
    if (current) current.close(false);
    hideToast(); // never cover the sheet with an old message
    const prevFocus = document.activeElement;
    const backdrop = document.createElement('div');
    backdrop.className = 'sheet-backdrop';
    backdrop.innerHTML = `<div class="sheet ${className}" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1">
        <div class="sheet-grip" aria-hidden="true"></div>
        <div class="sheet-head">
          <h2 id="sheet-title">${esc(title)}</h2>
          <button type="button" class="btn btn-ghost btn-icon" data-close aria-label="${Lex.t.close}">${icon.x}</button>
        </div>
        <div class="sheet-body">${body}</div>
      </div>`;
    document.body.appendChild(backdrop);
    document.body.classList.add('sheet-open');
    const sheet = backdrop.firstElementChild;

    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        api.close();
      } else if (e.key === 'Tab') {
        const items = [...sheet.querySelectorAll(FOCUSABLE)].filter((x) => x.offsetParent !== null);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    const api = {
      el: sheet,
      close(restore = true) {
        if (current !== api) return;
        current = null;
        backdrop.remove();
        document.body.classList.remove('sheet-open');
        document.removeEventListener('keydown', onKey, true);
        if (restore && prevFocus && document.contains(prevFocus)) prevFocus.focus();
      },
    };

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-close]')) api.close();
    });
    document.addEventListener('keydown', onKey, true);
    current = api;
    sheet.focus({ preventScroll: true });
    return api;
  }

  Lex.ui = {
    esc,
    icon,
    avatar,
    cover,
    coverColor,
    toast,
    hideToast,
    openSheet,
    closeSheet: (restore) => current && current.close(restore),
    isSheetOpen: () => !!current,
  };
})();
