/* Router + views: class view, quick marking, child shelf, books, first use, demo, settings. */
(function () {
  'use strict';
  const { store, ui, t } = window.Lex;
  const S = store.sel;
  const { esc, icon } = ui;
  const { tidy } = store.util;

  const els = {
    banner: document.getElementById('banner'),
    top: document.getElementById('top'),
    view: document.getElementById('view'),
    bar: document.getElementById('bar'),
  };

  // UI-only state (not saved).
  const local = {
    mode: null, // quick-marking mode: { bookId | null, newBook: {title, author} | null, selected: Set }
    justMarked: new Set(), // pupils who just got a sticker (for the small animation)
    bookQuery: '', // books view: search text
    bookSort: readPref('lexojme.ui.bookSort', 'alpha'), // 'alpha' | 'recent' (per-device convenience)
    pupilSort: readPref('lexojme.ui.pupilSort', 'books'), // 'books' | 'alpha'
    editingBook: false, // book detail: false | 'title' | 'author'
    notYetOpen: false, // book detail: "not read yet" list expanded
    careOpen: false, // class view: encouragement panel expanded
    navKeepMode: false, // set while we navigate *into* marking mode
    renaming: false, // child view: name is being edited
    loanFilter: false, // books view: only books that are with a child
    justAdded: null, // child view: book that just landed on the shelf
    refocusSearch: false,
  };

  function readPref(key, fallback) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch (e) {
      return fallback;
    }
  }
  function writePref(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      /* private mode: the preference simply isn't remembered */
    }
  }

  function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    return { name: parts[0] || 'klasa', id: parts[1] ? decodeURIComponent(parts[1]) : null };
  }

  // ---------------------------------------------------------------- render
  function render() {
    const s = store.get();
    const r = route();

    // After an undo the marking mode may point at a book or pupils that no longer exist.
    if (local.mode) {
      if (local.mode.bookId && !S.book(local.mode.bookId)) local.mode = null;
      else local.mode.selected = new Set([...local.mode.selected].filter((id) => S.pupil(id)));
    }

    const projecting = r.name === 'projektim' && (s.pupils.length || s.settings.isDemo);
    document.body.classList.toggle('projecting', !!projecting);
    document.body.classList.toggle('reporting', r.name === 'raport');
    els.banner.innerHTML = s.settings.isDemo && !projecting ? demoBannerHtml() : '';

    if (!s.pupils.length && !s.settings.isDemo) {
      local.mode = null;
      els.top.innerHTML = headerHtml(null, true);
      els.view.innerHTML = welcomeHtml(s);
      setBar('none');
      return;
    }

    if (r.name === 'libra' && r.id) {
      const b = S.book(r.id);
      els.top.innerHTML = headerHtml('libra');
      if (b) {
        els.view.innerHTML = bookDetailHtml(b);
        // In the thumb zone on phones; on wide screens the button sits next to the title.
        setBar('normal', { action: 'mark-readers', label: t.markReaders, icon: icon.check });
        mountBookDetail();
      } else {
        els.view.innerHTML = stubHtml(t.tabBooks, null, t.bookNotFound);
        setBar('none');
      }
    } else if (r.name === 'libra') {
      els.top.innerHTML = headerHtml('libra');
      els.view.innerHTML = booksHtml(s);
      setBar('normal');
    } else if (r.name === 'nxenes') {
      const p = S.pupil(r.id);
      els.top.innerHTML = headerHtml('klasa');
      // The shelf's own "add a book" field is the main action here, so no bottom bar.
      setBar('none');
      if (p) {
        els.view.innerHTML = childHtml(p);
        mountChild(p);
      } else {
        els.view.innerHTML = stubHtml(t.tabClass, null, t.pupilNotFound);
      }
    } else if (r.name === 'raport') {
      els.top.innerHTML = headerHtml('klasa');
      setBar('none');
      if (r.id && !S.pupil(r.id)) {
        els.view.innerHTML = stubHtml(t.tabClass, null, t.pupilNotFound);
      } else {
        els.view.innerHTML = reportPageHtml(r.id ? [S.pupil(r.id)] : S.pupilsSorted(), reportBack(r));
      }
    } else if (r.name === 'projektim') {
      els.top.innerHTML = '';
      els.view.innerHTML = projectionHtml(s);
      setBar('none');
      ui.hideToast();
    } else {
      els.top.innerHTML = headerHtml('klasa');
      els.view.innerHTML = classHtml(s);
      setBar(local.mode ? 'mark' : 'normal');
      if (local.mode) updateMarkUI();
    }
  }

  function setBar(kind, opts = {}) {
    document.body.dataset.bar = kind;
    if (kind === 'normal') {
      els.bar.innerHTML = `<div class="bar bar-normal"><div class="bar-inner">
          <button type="button" class="btn btn-primary btn-big" data-action="${opts.action || 'start-mark'}">${opts.icon || icon.book}<span>${opts.label || t.markBook}</span></button>
        </div></div>`;
    } else if (kind === 'mark') {
      els.bar.innerHTML = markBarHtml();
    } else {
      els.bar.innerHTML = '';
    }
  }

  // ---------------------------------------------------------------- header / banner
  function headerHtml(active, minimal) {
    const brand = `<a class="brand" href="#/klasa">${icon.book}<span>${t.app}</span></a>`;
    if (minimal) return `<div class="top-inner">${brand}</div>`;
    const tab = (key, label) =>
      `<a href="#/${key}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`;
    return `<div class="top-inner">
        ${brand}
        <nav class="tabs" aria-label="${t.navLabel}">${tab('klasa', t.tabClass)}${tab('libra', t.tabBooks)}</nav>
        <div class="top-actions">
          ${local.mode ? '' : `<button type="button" class="btn btn-primary only-wide" data-action="start-mark">${icon.book}<span>${t.markBook}</span></button>`}
          <a class="btn btn-ghost btn-icon btn-labelled" href="#/projektim">${icon.screen}<span class="wide-label">${t.project}</span></a>
          <button type="button" class="btn btn-ghost btn-icon" data-action="settings" aria-label="${t.settings}" title="${t.settings}">${icon.sliders}</button>
        </div>
      </div>`;
  }

  function demoBannerHtml() {
    return `<div class="demo-banner"><div class="demo-inner">
        <span>${t.demoBanner}</span>
        <button type="button" class="btn btn-sm btn-dark" data-action="start-real">${t.demoStart}</button>
      </div></div>`;
  }

  // ---------------------------------------------------------------- class view
  // Class grid order: most books first (ties alphabetical), or A–Zh. Marking mode uses the same order,
  // so every child stays in the same place on screen.
  function classOrder() {
    const pupils = S.pupilsSorted();
    if (local.pupilSort !== 'books') return pupils;
    const counts = S.countsByPupil();
    return pupils
      .map((p, i) => ({ p, i, n: counts.get(p.id) || 0 }))
      .sort((a, b) => b.n - a.n || a.i - b.i)
      .map((x) => x.p);
  }

  function classHtml(s) {
    const pupils = classOrder();
    const m = local.mode;
    let head;
    let cards;

    if (m) {
      const readers = m.bookId ? S.readersOf(m.bookId) : new Set();
      head = markHeadHtml(m, readers, pupils.length);
      cards = pupils.map((p) => (readers.has(p.id) ? readCardHtml(p) : selectCardHtml(p, m.selected.has(p.id)))).join('');
    } else {
      const counts = S.countsByPupil();
      const lent = new Map();
      s.loans.forEach((l) => {
        const b = S.book(l.bookId);
        if (b) lent.set(l.pupilId, [...(lent.get(l.pupilId) || []), `«${b.title}»`]);
      });
      head = `<section class="page-head">
          <h1>${esc(t.className(s.settings.className))}</h1>
          <p class="sub">${t.totalRead(s.reads.length)} · ${t.pupils(pupils.length)}</p>
          <div class="seg seg-sm" role="group" aria-label="${t.sortLabel}">
            <button type="button" data-action="sort-pupils" data-sort="books" aria-pressed="${local.pupilSort === 'books'}">${t.sortMostBooks}</button>
            <button type="button" data-action="sort-pupils" data-sort="alpha" aria-pressed="${local.pupilSort !== 'books'}">${t.sortAlpha}</button>
          </div>
        </section>
        ${s.books.length ? '' : `<div class="hint">${icon.star}<p>${t.firstBookHint}</p></div>`}
        ${(() => {
          const n = pupils.filter((p) => !p.gender).length;
          return n
            ? `<div class="hint hint-icons"><span class="hint-kids" aria-hidden="true">${ui.avatar({ name: 'A', gender: 'f', colorIndex: 4 }, 'avatar-xs')}${ui.avatar({ name: 'B', gender: 'm', colorIndex: 1 }, 'avatar-xs')}</span>
                <p>${t.gendersHint(n)}</p><button type="button" class="btn btn-ghost btn-sm" data-action="genders">${t.gendersHintBtn}</button></div>`
            : '';
        })()}
        ${careHtml()}`;
      cards =
        pupils.map((p) => normalCardHtml(p, counts.get(p.id) || 0, lent.get(p.id))).join('') +
        `<li><button type="button" class="card card-add" data-action="add-pupils">
            <span class="avatar avatar-add" aria-hidden="true">${icon.plus}</span>
            <span class="card-name">${t.addPupil}</span>
          </button></li>`;
    }
    return `${head}<ul class="grid${m ? ' is-marking' : ''}" role="list">${cards}</ul>`;
  }

  // Quiet "who needs encouragement" panel: collapsed, count only, never in class mode.
  function careHtml() {
    const list = S.needsCare(15);
    if (!list.length) return '';
    return `<details class="care"${local.careOpen ? ' open' : ''}>
        <summary>${icon.heart}<span class="care-title">${t.careTitle}</span><span class="care-count">${t.careCount(list.length)}</span></summary>
        <div class="care-body">
          <p class="help">${t.careHelp}</p>
          <ul class="name-chips" role="list">${list
            .map(
              (x) => `<li><a class="name-chip" href="#/nxenes/${encodeURIComponent(x.p.id)}">${ui.avatar(x.p, 'avatar-xs')}
                <span class="care-text"><span class="care-name">${esc(x.p.name)}</span><span class="care-why">${x.never ? t.careNever : t.careDays(x.days)}</span></span></a></li>`
            )
            .join('')}</ul>
        </div>
      </details>`;
  }

  function countHtml(n) {
    return n ? `${icon.star}<span>${t.books(n)}</span>` : `<span>${t.noBooksYet}</span>`;
  }

  function normalCardHtml(p, n, loans) {
    const pop = local.justMarked.has(p.id);
    const loan = loans ? esc(t.hasLoan(loans.join(', '))) : '';
    return `<li><a class="card${pop ? ' pop' : ''}" href="#/nxenes/${encodeURIComponent(p.id)}">
        ${loan ? `<span class="card-loan" title="${loan}">${icon.book}<span class="sr-only">${loan}</span></span>` : ''}
        ${ui.avatar(p)}
        <span class="card-name">${esc(p.name)}</span>
        <span class="card-count${n ? '' : ' is-zero'}">${countHtml(n)}</span>
        ${pop ? `<span class="sticker" aria-hidden="true">${icon.star}</span>` : ''}
      </a></li>`;
  }

  function selectCardHtml(p, on) {
    return `<li><button type="button" class="card selectable" aria-pressed="${on}" data-action="toggle" data-id="${esc(p.id)}">
        <span class="tick" aria-hidden="true">${icon.check}</span>
        ${ui.avatar(p)}
        <span class="card-name">${esc(p.name)}</span>
      </button></li>`;
  }

  function readCardHtml(p) {
    return `<li><div class="card is-read">
        <span class="tick tick-star" aria-hidden="true">${icon.star}</span>
        ${ui.avatar(p)}
        <span class="card-name">${esc(p.name)}</span>
        <span class="card-count">${t.hasRead}</span>
      </div></li>`;
  }

  function markHeadHtml(m, readers, total) {
    const title = m.bookId ? S.book(m.bookId).title : m.newBook.title;
    const n = readers.size;
    let note = t.markInstruction;
    if (n && n >= total) note = t.allReadNote;
    else if (n) note += ' ' + t.alreadyReadNote(n);
    return `<section class="page-head mark-head">
        <p class="eyebrow">${t.markEyebrow}</p>
        <div class="mark-title-row">
          <h1 id="mark-title" tabindex="-1">«${esc(title)}»</h1>
          ${m.newBook ? `<span class="tag">${t.newBookTag}</span>` : ''}
        </div>
        <p class="sub">${note}</p>
        <button type="button" class="btn btn-link" data-action="change-book">${t.changeBook}</button>
      </section>`;
  }

  function selectableIds() {
    const m = local.mode;
    const readers = m && m.bookId ? S.readersOf(m.bookId) : new Set();
    return store.get().pupils.filter((p) => !readers.has(p.id)).map((p) => p.id);
  }

  function markBarHtml() {
    return `<div class="bar bar-mark" role="region" aria-label="${t.markRegion}"><div class="bar-inner">
        <p class="bar-info" aria-live="polite"><strong data-ref="count"></strong> <span data-ref="label"></span></p>
        <button type="button" class="btn btn-ghost" data-action="toggle-all" data-ref="toggle-all"></button>
        <div class="bar-actions">
          <button type="button" class="btn btn-ghost" data-action="cancel-mark">${t.cancel}</button>
          <button type="button" class="btn btn-primary" data-action="save-mark" data-ref="save">${icon.check}<span>${t.save}</span></button>
        </div>
      </div></div>`;
  }

  // Update selection state in place (no re-render, so keyboard focus stays put).
  function updateMarkUI() {
    const m = local.mode;
    if (!m) return;
    els.view.querySelectorAll('.selectable').forEach((b) => b.setAttribute('aria-pressed', String(m.selected.has(b.dataset.id))));
    const ids = selectableIds();
    const n = m.selected.size;
    const all = ids.length > 0 && ids.every((id) => m.selected.has(id));
    const q = (r) => els.bar.querySelector(`[data-ref="${r}"]`);
    q('count').textContent = n;
    q('label').textContent = t.selected(n);
    const ta = q('toggle-all');
    ta.textContent = all ? t.clearSelection : t.selectAll;
    ta.disabled = ids.length === 0;
    q('save').disabled = n === 0;
  }

  // ---------------------------------------------------------------- shared book search
  // Used by the quick-marking picker and by the child's shelf.
  function bookSearchHtml(prefix) {
    return `<div class="book-search" data-search="${prefix}">
        <div class="field">
          <label for="${prefix}-q">${t.bookTitleLabel}</label>
          <input id="${prefix}-q" data-ref="q" type="text" autocomplete="off" autocapitalize="sentences"
                 spellcheck="false" enterkeyhint="go" placeholder="${t.bookTitlePlaceholder}">
        </div>
        <div class="field" data-ref="author" hidden>
          <label for="${prefix}-a">${t.authorLabel}</label>
          <input id="${prefix}-a" data-ref="a" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="go">
        </div>
        <p class="help help-note" data-ref="note" hidden></p>
        <p class="label-sm" data-ref="label" hidden></p>
        <ul class="options" data-ref="list" role="list"></ul>
        <button type="button" class="btn btn-link" data-ref="author-toggle" hidden>${t.addAuthor}</button>
      </div>`;
  }

  // opts: { recentWhenEmpty, excludeId, onShelf: Set<bookId>, onPick(choice) }
  function mountBookSearch(root, opts) {
    const $ = (r) => root.querySelector(`[data-ref="${r}"]`);
    const q = $('q');
    const a = $('a');
    const onShelf = opts.onShelf || new Set();
    const st = { q: '', active: 0, items: [], label: '', note: '', showAuthor: false };

    function compute() {
      const query = tidy(st.q);
      st.note = '';
      if (!query) {
        st.items = opts.recentWhenEmpty
          ? S.recentBooks(6 + onShelf.size, opts.excludeId).filter((b) => !onShelf.has(b.id)).slice(0, 6).map((b) => ({ type: 'book', book: b }))
          : [];
        st.label = st.items.length
          ? t.recentBooks
          : opts.recentWhenEmpty && !store.get().books.length
            ? t.noBooksYetPicker
            : '';
        return;
      }
      const found = S.searchBooks(query, 8).filter((b) => !onShelf.has(b.id)).slice(0, 6);
      const exact = S.bookByTitle(query);
      st.items = found.map((b) => ({ type: 'book', book: b }));
      if (!exact) st.items.push({ type: 'new', title: query });
      if (exact && onShelf.has(exact.id)) st.note = opts.shelfNote || t.alreadyOnShelf;
      st.label = found.length ? t.results : '';
    }

    function draw() {
      st.active = Math.max(0, Math.min(st.active, st.items.length - 1));
      $('label').textContent = st.label;
      $('label').hidden = !st.label;
      $('note').textContent = st.note;
      $('note').hidden = !st.note;
      $('list').innerHTML = st.items
        .map((it, i) => {
          const cls = `option${i === st.active && st.q ? ' active' : ''}`;
          if (it.type === 'new') {
            return `<li><button type="button" class="${cls} option-new" data-i="${i}">
                <span class="cover cover-new" aria-hidden="true">${icon.plus}</span>
                <span class="option-text"><span class="option-title">${esc(t.addNewBook(it.title))}</span>
                <span class="option-meta">${t.addNewBookMeta}</span></span></button></li>`;
          }
          const b = it.book;
          const meta = (b.author ? esc(b.author) + ' · ' : '') + t.readersMeta(S.readerCount(b.id));
          return `<li><button type="button" class="${cls}" data-i="${i}">
              ${ui.cover(b)}
              <span class="option-text"><span class="option-title">${esc(b.title)}</span>
              <span class="option-meta">${meta}</span></span></button></li>`;
        })
        .join('');
      const hasNew = st.items.some((it) => it.type === 'new');
      $('author').hidden = !(hasNew && st.showAuthor);
      $('author-toggle').hidden = !(hasNew && !st.showAuthor);
    }

    function pickItem(it) {
      if (!it) return;
      if (it.type === 'book') opts.onPick({ id: it.book.id });
      else opts.onPick({ title: it.title, author: a.value });
    }

    q.addEventListener('input', () => {
      st.q = q.value;
      st.active = 0;
      compute();
      draw();
    });
    q.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        st.active += e.key === 'ArrowDown' ? 1 : -1;
        draw();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (tidy(st.q)) pickItem(st.items[st.active]);
      }
    });
    a.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        pickItem(st.items.find((it) => it.type === 'new'));
      }
    });
    root.addEventListener('click', (e) => {
      const o = e.target.closest('[data-i]');
      if (o) {
        pickItem(st.items[Number(o.dataset.i)]);
      } else if (e.target.closest('[data-ref="author-toggle"]')) {
        st.showAuthor = true;
        draw();
        a.focus();
      }
    });

    compute();
    draw();
    return { input: q };
  }

  // ---------------------------------------------------------------- book picker (quick marking)
  function openPicker() {
    const s = store.get();
    const last = s.settings.lastBookId ? S.book(s.settings.lastBookId) : null;
    const continueHtml = last
      ? `<button type="button" class="continue" data-pick="${esc(last.id)}">
          ${ui.cover(last)}
          <span class="option-text">
            <span class="continue-eyebrow">${t.continueWith}</span>
            <span class="continue-title">${esc(last.title)}</span>
            <span class="option-meta">${t.readersMeta(S.readerCount(last.id))}</span>
          </span>
        </button>`
      : '';

    const sheet = ui.openSheet({
      title: t.pickerTitle,
      className: 'sheet-picker',
      body: continueHtml + bookSearchHtml('pk'),
    });
    const pick = (choice) => {
      sheet.close(false);
      chooseBook(choice);
    };
    const c = sheet.el.querySelector('[data-pick]');
    if (c) c.addEventListener('click', () => pick({ id: c.dataset.pick }));
    const search = mountBookSearch(sheet.el.querySelector('[data-search="pk"]'), {
      recentWhenEmpty: true,
      excludeId: last && last.id,
      onPick: pick,
    });
    // On touch devices don't pop the keyboard: it would hide "Vazhdo me…", the most common choice.
    if (!window.matchMedia('(pointer: coarse)').matches) search.input.focus();
  }

  // returnTo: where to go after saving/cancelling (e.g. back to the book's page).
  function chooseBook(choice, returnTo) {
    let bookId = choice.id || null;
    let newBook = null;
    if (!bookId) {
      const existing = S.bookByTitle(choice.title);
      if (existing) bookId = existing.id;
      else newBook = { title: tidy(choice.title), author: tidy(choice.author) };
    }
    const readers = bookId ? S.readersOf(bookId) : new Set();
    const keep = local.mode ? [...local.mode.selected].filter((id) => !readers.has(id)) : [];
    local.mode = { bookId, newBook, selected: new Set(keep), returnTo: returnTo || (local.mode && local.mode.returnTo) || null };
    if (route().name !== 'klasa') {
      local.navKeepMode = true;
      if (returnTo) location.replace('#/klasa');
      else location.hash = '#/klasa';
    }
    render();
    updateMarkUI();
    window.scrollTo(0, 0);
    const h = document.getElementById('mark-title');
    if (h) h.focus({ preventScroll: true });
  }

  function saveMark() {
    const m = local.mode;
    if (!m || !m.selected.size) return;
    const ids = [...m.selected];
    local.mode = null;
    local.justMarked = new Set(ids);
    if (m.returnTo) location.replace(m.returnTo);
    const res = store.markRead(m.bookId ? { id: m.bookId } : m.newBook, ids);
    ui.toast(t.markedToast(S.book(res.bookId).title, res.added), { undo: true });
    setTimeout(() => local.justMarked.clear(), 1500);
  }

  // ---------------------------------------------------------------- child view (shelf)
  function shelfOf(pupilId) {
    return store
      .get()
      .reads.filter((r) => r.pupilId === pupilId)
      .map((r) => ({ r, b: S.book(r.bookId) }))
      .filter((x) => x.b)
      .sort((x, y) => (y.r.date > x.r.date ? 1 : y.r.date < x.r.date ? -1 : x.b.title.localeCompare(y.b.title, 'sq')));
  }

  function childHtml(p) {
    const s = store.get();
    const shelf = shelfOf(p.id);
    const onShelf = new Set(shelf.map((x) => x.b.id));
    // One-tap chips: what the class has been reading lately and this child doesn't have yet.
    const quick = S.recentBooks(10).filter((b) => !onShelf.has(b.id)).slice(0, 3);
    const first = p.name.split(' ')[0];
    const loans = S.loansOfPupil(p.id);
    const loansHtml = loans.length
      ? `<section class="panel loans-panel" aria-labelledby="loans-title">
          <h2 class="panel-title" id="loans-title">${t.loansTitle}</h2>
          <ul class="loans" role="list">${loans.map((l) => loanRowHtml(l, 'book')).join('')}</ul>
        </section>`
      : '';

    const nameHtml = local.renaming
      ? `<form data-form="rename" class="rename-form" novalidate>
          <label class="sr-only" for="rn-name">${t.renameLabel}</label>
          <input id="rn-name" type="text" value="${esc(p.name)}" maxlength="60" autocomplete="off" autocapitalize="words" enterkeyhint="done">
          <div class="rename-actions">
            <button type="button" class="btn btn-ghost" data-action="rename-cancel">${t.cancel}</button>
            <button type="submit" class="btn btn-primary">${t.save}</button>
          </div>
        </form>`
      : `<h1><button type="button" class="name-btn" data-action="rename-start" title="${t.renameAria}">
            <span>${esc(p.name)}</span>${icon.pencil}<span class="sr-only">${t.renameAria}</span>
          </button></h1>`;

    const chips = quick.length
      ? `<p class="label-sm">${t.classRecent}</p>
         <div class="chips">${quick
           .map((b) => `<button type="button" class="chip" data-action="quick-add" data-book="${esc(b.id)}">${icon.plus}<span>${esc(b.title)}</span></button>`)
           .join('')}</div>`
      : '';

    const shelfHtml = shelf.length
      ? `<ul class="shelf" role="list">${shelf.map((x) => shelfItemHtml(x.b, x.r)).join('')}</ul>`
      : `<div class="empty-shelf">${icon.book}<p>${esc(t.emptyShelf(first))}</p></div>`;

    return `<a class="back" href="#/klasa">${icon.back}<span>${esc(t.className(s.settings.className))}</span></a>
      <section class="child-head">
        ${ui.avatar(p, 'avatar-lg')}
        <div class="child-id">
          ${nameHtml}
          <p class="child-count">${shelf.length ? `${icon.star}<span>${t.books(shelf.length)}</span>` : t.noBooksYet}</p>
          <div class="seg seg-sm" role="group" aria-label="${t.iconLabel}">
            <button type="button" data-action="set-gender" data-g="f" aria-pressed="${p.gender === 'f'}">${t.girl}</button>
            <button type="button" data-action="set-gender" data-g="m" aria-pressed="${p.gender === 'm'}">${t.boy}</button>
          </div>
          <div class="child-tools">
            <button type="button" class="btn btn-ghost btn-sm" data-action="lend-open-book">${icon.book}<span>${t.lendBook}</span></button>
            <a class="btn btn-ghost btn-sm" href="#/raport/${encodeURIComponent(p.id)}">${icon.print}<span>${t.report}</span></a>
          </div>
        </div>
      </section>

      ${loansHtml}
      <section class="panel add-book" aria-labelledby="add-book-title">
        <h2 class="panel-title" id="add-book-title">${t.addBookTitle}</h2>
        ${bookSearchHtml('cb')}
        ${chips}
      </section>

      <section class="shelf-section" aria-labelledby="shelf-title">
        <h2 class="section-title" id="shelf-title">${t.shelfTitle}</h2>
        ${shelfHtml}
      </section>

      <section class="danger-zone">
        <button type="button" class="btn btn-danger" data-action="remove-pupil">${t.removePupil}</button>
        <p class="help">${t.removePupilHelp}</p>
      </section>`;
  }

  function shelfItemHtml(b, r) {
    const fresh = local.justAdded === b.id;
    return `<li class="shelf-item${fresh ? ' pop' : ''}">
        <button type="button" class="book-cover" style="--cv: ${ui.coverColor(b)}" data-action="shelf-book" data-book="${esc(b.id)}">
          <span class="bc-title">${esc(b.title)}</span>
          ${b.author ? `<span class="bc-author">${esc(b.author)}</span>` : ''}
        </button>
        <span class="bc-date">${t.date(r.date)}</span>
        ${fresh ? `<span class="sticker" aria-hidden="true">${icon.star}</span>` : ''}
      </li>`;
  }

  function mountChild(p) {
    const shelfIds = new Set(shelfOf(p.id).map((x) => x.b.id));
    const search = mountBookSearch(els.view.querySelector('[data-search="cb"]'), {
      onShelf: shelfIds,
      onPick: (choice) => addToShelf(p.id, choice, true),
    });
    if (local.renaming) {
      const inp = document.getElementById('rn-name');
      inp.focus();
      inp.select();
    } else if (local.refocusSearch) {
      search.input.focus({ preventScroll: true });
    }
    local.refocusSearch = false;
  }

  function addToShelf(pupilId, choice, fromTyping) {
    local.refocusSearch = !!fromTyping; // keep the keyboard up to add several books in a row
    local.justAdded = choice.id || null;
    const res = store.markRead(choice.id ? { id: choice.id } : choice, [pupilId], { setLast: false });
    const book = S.book(res.bookId);
    if (!local.justAdded) {
      local.justAdded = book.id;
      local.refocusSearch = !!fromTyping;
      render();
    }
    setTimeout(() => (local.justAdded = null), 1500);
    ui.toast(t.bookAdded(book.title), { undo: true });
  }

  function openShelfBook(pupilId, bookId) {
    const b = S.book(bookId);
    const r = store.get().reads.find((x) => x.pupilId === pupilId && x.bookId === bookId);
    if (!b || !r) return;
    ui.openSheet({
      title: b.title,
      body: `<div class="book-sheet">
          <span class="book-cover book-cover-sm" style="--cv: ${ui.coverColor(b)}" aria-hidden="true"></span>
          <div>
            ${b.author ? `<p class="book-sheet-author">${esc(b.author)}</p>` : ''}
            <p>${t.readOn(t.date(r.date))}</p>
            <p class="help">${t.readersMeta(S.readerCount(b.id))}</p>
          </div>
        </div>
        <div class="stack-sm">
          <a class="btn btn-ghost btn-block" href="#/libra/${encodeURIComponent(b.id)}">${t.seeBook}</a>
          <button type="button" class="btn btn-danger btn-block" data-action="remove-read" data-book="${esc(b.id)}" data-close>${t.removeFromShelf}</button>
        </div>`,
    });
  }

  function currentPupil() {
    const r = route();
    return r.name === 'nxenes' ? S.pupil(r.id) : null;
  }

  // ---------------------------------------------------------------- books view (list)
  function sortedBooks() {
    const q = tidy(local.bookQuery);
    if (q) return S.searchBooks(q, 9999);
    const list =
      local.bookSort === 'recent'
        ? S.recentBooks(9999)
        : [...store.get().books].sort((a, b) => a.title.localeCompare(b.title, 'sq', { sensitivity: 'base' }));
    if (!local.loanFilter) return list;
    const lent = new Set(store.get().loans.map((l) => l.bookId));
    return list.filter((b) => lent.has(b.id));
  }

  function booksHtml(s) {
    const lentBooks = new Set(s.loans.map((l) => l.bookId)).size;
    if (!lentBooks) local.loanFilter = false;
    const seg = (key, label) =>
      `<button type="button" data-action="sort-books" data-sort="${key}" aria-pressed="${local.bookSort === key}">${label}</button>`;
    return `<section class="page-head">
        <h1>${t.booksTitle}</h1>
        <p class="sub">${t.books(s.books.length)} · ${t.totalRead(s.reads.length)}</p>
      </section>
      <div class="books-tools">
        <div class="search-field">
          <label class="sr-only" for="bk-q">${t.searchLabel}</label>
          ${icon.search}
          <input id="bk-q" type="text" autocomplete="off" autocapitalize="sentences" spellcheck="false"
                 enterkeyhint="go" placeholder="${t.searchOrAdd}" value="${esc(local.bookQuery)}">
        </div>
        <div class="seg" role="group" aria-label="${t.sortLabel}">${seg('alpha', t.sortAlpha)}${seg('recent', t.sortRecent)}</div>
        ${lentBooks ? `<button type="button" class="chip chip-toggle" data-action="loan-filter" aria-pressed="${local.loanFilter}">${icon.book}<span>${t.loanFilter(lentBooks)}</span></button>` : ''}
      </div>
      <div id="bk-results">${bookListHtml()}</div>`;
  }

  function bookListHtml() {
    const s = store.get();
    const total = s.pupils.length;
    const q = tidy(local.bookQuery);
    const books = sortedBooks();
    const counts = new Map();
    s.reads.forEach((r) => counts.set(r.bookId, (counts.get(r.bookId) || 0) + 1));

    let html = '';
    let addRow = '';
    if (q && !S.bookByTitle(q)) {
      addRow = `<button type="button" class="book-row book-row-new" data-action="create-book">
          <span class="cover cover-new" aria-hidden="true">${icon.plus}</span>
          <span class="br-main"><span class="br-title">${esc(t.addBookOnly(q))}</span>
          <span class="br-author">${t.addNewBookMeta}</span></span>
        </button>`;
    }
    if (!books.length) {
      if (!q) html += `<div class="empty-shelf">${icon.book}<p>${t.noBooksList}</p></div>`;
      return addRow + html;
    }
    // With matches, "add as new" goes after them: most likely she meant an existing book.
    return (
      html +
      `<ul class="book-list" role="list">${books
        .map((b) => {
          const n = counts.get(b.id) || 0;
          const pct = total ? Math.round((n / total) * 100) : 0;
          return `<li><a class="book-row" href="#/libra/${encodeURIComponent(b.id)}">
              ${ui.cover(b)}
              <span class="br-main">
                <span class="br-title">${esc(b.title)}</span>
                ${b.author ? `<span class="br-author">${esc(b.author)}</span>` : ''}
                <span class="br-meta">
                  <span class="progress" aria-hidden="true"><span style="width:${pct}%"></span></span>
                  <span>${n ? t.readBy(n) : t.noReadersYet}</span>
                </span>
                ${whereLineHtml(b)}
              </span>
              ${icon.chevron}
            </a></li>`;
        })
        .join('')}</ul>` +
      addRow
    );
  }

  function createBookFromQuery() {
    const q = tidy(local.bookQuery);
    if (!q) return;
    const res = store.addBook(q, '');
    local.bookQuery = '';
    location.hash = `#/libra/${encodeURIComponent(res.id)}`;
    if (res.created) ui.toast(t.bookCreated(q), { undo: true });
  }

  // ---------------------------------------------------------------- book detail
  function bookDetailHtml(b) {
    const s = store.get();
    const pupils = S.pupilsSorted();
    const readsBy = new Map(s.reads.filter((r) => r.bookId === b.id).map((r) => [r.pupilId, r]));
    const readers = pupils.filter((p) => readsBy.has(p.id));
    const notYet = pupils.filter((p) => !readsBy.has(p.id));
    const total = pupils.length;
    const pct = total ? Math.round((readers.length / total) * 100) : 0;

    const titleBlock = local.editingBook
      ? `<form data-form="edit-book" class="edit-book stack" novalidate>
          <div class="field">
            <label for="eb-title">${t.titleLabel}</label>
            <input id="eb-title" type="text" value="${esc(b.title)}" maxlength="120" autocomplete="off" autocapitalize="sentences">
          </div>
          <div class="field">
            <label for="eb-author">${t.authorLabel}</label>
            <input id="eb-author" type="text" value="${esc(b.author)}" maxlength="120" autocomplete="off" autocapitalize="words">
          </div>
          <p class="help help-error" data-ref="err" hidden></p>
          <div class="rename-actions">
            <button type="button" class="btn btn-ghost" data-action="edit-book-cancel">${t.cancel}</button>
            <button type="submit" class="btn btn-primary">${t.save}</button>
          </div>
        </form>`
      : `<h1><button type="button" class="name-btn" data-action="edit-book" data-field="title" title="${t.editBook}">
            <span>${esc(b.title)}</span>${icon.pencil}<span class="sr-only">${t.editBook}</span>
          </button></h1>
          ${b.author
            ? `<p class="book-author">${esc(b.author)}</p>`
            : `<button type="button" class="btn btn-link" data-action="edit-book" data-field="author">${t.addAuthor}</button>`}`;

    const readersHtml = readers.length
      ? `<ul class="readers" role="list">${readers
          .map((p) => {
            const fresh = local.justMarked.has(p.id) ? ' is-fresh' : '';
            return `<li class="reader${fresh}">
              <a class="reader-link" href="#/nxenes/${encodeURIComponent(p.id)}">
                ${ui.avatar(p, 'avatar-sm')}
                <span class="reader-name">${esc(p.name)}</span>
                <span class="reader-date">${t.date(readsBy.get(p.id).date)}</span>
              </a>
              <button type="button" class="btn btn-ghost btn-sm" data-action="remove-reader" data-pupil="${esc(p.id)}"
                      aria-label="${esc(t.removeReaderAria(p.name))}">${t.remove}</button>
            </li>`;
          })
          .join('')}</ul>`
      : `<div class="empty-shelf">${icon.star}<p>${t.noReaders}</p></div>`;

    const notYetHtml = notYet.length
      ? `<details class="not-yet"${local.notYetOpen ? ' open' : ''}>
          <summary>${t.notYetTitle(notYet.length)}</summary>
          <ul class="name-chips" role="list">${notYet
            .map((p) => `<li><a class="name-chip" href="#/nxenes/${encodeURIComponent(p.id)}">${ui.avatar(p, 'avatar-xs')}<span>${esc(p.name)}</span></a></li>`)
            .join('')}</ul>
        </details>`
      : total
        ? `<p class="all-read">${icon.star}<span>${t.everyoneRead}</span></p>`
        : '';

    return `<a class="back" href="#/libra">${icon.back}<span>${t.tabBooks}</span></a>
      <section class="book-hero">
        <div class="book-cover book-cover-hero" style="--cv: ${ui.coverColor(b)}" aria-hidden="true">
          <span class="bc-title">${esc(b.title)}</span>
        </div>
        <div class="book-hero-info">
          ${titleBlock}
          <div class="hero-progress">
            <span class="progress progress-lg" aria-hidden="true"><span style="width:${pct}%"></span></span>
            <p class="sub">${t.readByOf(readers.length, total)}</p>
          </div>
          <button type="button" class="btn btn-primary only-wide" data-action="mark-readers">${icon.check}<span>${t.markReaders}</span></button>
        </div>
      </section>

      ${whereHtml(b)}

      <section class="readers-section" aria-labelledby="readers-title">
        <h2 class="section-title" id="readers-title">${t.readersTitle(readers.length)}</h2>
        ${readersHtml}
        ${notYetHtml}
      </section>

      <section class="danger-zone">
        <button type="button" class="btn btn-danger" data-action="delete-book">${t.deleteBook}</button>
        <p class="help">${t.deleteBookHelp}</p>
      </section>`;
  }

  function mountBookDetail() {
    if (!local.editingBook) return;
    const inp = document.getElementById(local.editingBook === 'author' ? 'eb-author' : 'eb-title');
    inp.focus();
    inp.select();
  }

  function currentBook() {
    const r = route();
    return r.name === 'libra' && r.id ? S.book(r.id) : null;
  }

  // ---------------------------------------------------------------- class mode (projector)
  // Shared progress only: no names, no per-child numbers, nothing to edit.
  function projectionHtml(s) {
    const total = s.reads.length;
    const goal = Math.max(1, s.settings.goal || 150);
    const filled = Math.min(total, goal);
    const pct = Math.min(100, Math.round((total / goal) * 100));
    const ym = store.util.today().slice(0, 7);
    const thisMonth = s.reads.filter((r) => r.date.slice(0, 7) === ym).length;
    const distinct = new Set(s.reads.map((r) => r.bookId)).size;

    // Books at least half the class has read, most recent first.
    const half = Math.max(1, Math.ceil(s.pupils.length / 2));
    const together = S.recentBooks(9999).filter((b) => S.readerCount(b.id) >= half).slice(0, 8);

    // The sticker wall: one slot per book of the goal (a plain bar for very large goals).
    let wall;
    if (goal <= 400) {
      const cols = Math.min(25, Math.max(10, Math.ceil(Math.sqrt(goal * 1.6))));
      let cells = '';
      for (let i = 0; i < goal; i++) cells += i < filled ? `<span class="slot is-on">${icon.star}</span>` : '<span class="slot"></span>';
      wall = `<div class="wall" style="--cols:${cols};--rows:${Math.ceil(goal / cols)}" aria-hidden="true">${cells}</div>`;
    } else {
      wall = `<span class="progress proj-bar" aria-hidden="true"><span style="width:${pct}%"></span></span>`;
    }

    return `<section class="proj" aria-labelledby="proj-title">
        <div class="proj-tools">
          ${document.fullscreenEnabled ? `<button type="button" class="proj-btn" data-action="fullscreen">${icon.expand}<span>${t.fullscreen}</span></button>` : ''}
          <button type="button" class="proj-btn" data-action="close-projection">${icon.x}<span>${t.close}</span></button>
        </div>
        <div class="proj-grid">
        <div class="proj-head">
          <p class="proj-eyebrow">${t.projEyebrow}</p>
          <h1 id="proj-title">${esc(t.projHeadline(s.settings.className, total))}</h1>
          ${total ? '' : `<p class="proj-sub">${t.projStart}</p>`}
        </div>

        <div class="proj-goal">
          <div class="proj-goal-head">
            <span>${t.projGoal(goal)}</span>
            <strong>${total >= goal ? t.projDone : `${t.projPct(pct)} · ${t.projLeft(goal - total)}`}</strong>
          </div>
          ${wall}
        </div>

        <div class="proj-stats">
          <div class="proj-stat">${icon.star}<span>${t.projMonth(thisMonth)}</span></div>
          <div class="proj-stat">${icon.book}<span>${t.projDistinct(distinct)}</span></div>
        </div>

        ${together.length
          ? `<div class="proj-together"><h2 class="proj-h2">${t.projTogether}</h2>
             <ul class="proj-books" role="list">${together
               .map((b) => `<li><span class="book-cover proj-cover" style="--cv: ${ui.coverColor(b)}"><span class="bc-title">${esc(b.title)}</span></span></li>`)
               .join('')}</ul></div>`
          : ''}
        </div>
      </section>`;
  }

  function closeProjection() {
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    location.hash = '#/klasa';
  }

  // ---------------------------------------------------------------- pupils
  // Accepts pasted lists, incl. numbered ones ("1. Ana Krasniqi") and Excel columns.
  function parseNames(text) {
    return String(text)
      .split(/\r?\n/)
      .map((l) => tidy(l.replace(/^\s*\d+\s*[.)\-:]?\s+/, '')))
      .filter(Boolean);
  }

  function namesFieldHtml(id) {
    return `<div class="field">
        <label for="${id}">${t.namesLabel}</label>
        <p class="help" id="${id}-help">${t.namesHelp}</p>
        <textarea id="${id}" rows="7" data-names aria-describedby="${id}-help ${id}-count"
          placeholder="Ana Krasniqi&#10;Ardit Berisha&#10;…"></textarea>
        <p class="help help-count" id="${id}-count" data-count aria-live="polite"></p>
      </div>`;
  }

  function openAddPupils() {
    ui.openSheet({
      title: t.addPupilsTitle,
      body: `<form data-form="add-pupils" class="stack" novalidate>
          ${namesFieldHtml('ap-names')}
          <div class="sheet-actions">
            <button type="button" class="btn btn-ghost" data-close>${t.cancel}</button>
            <button type="submit" class="btn btn-primary">${icon.plus}<span>${t.add}</span></button>
          </div>
        </form>`,
    }).el.querySelector('textarea').focus();
  }

  // ---------------------------------------------------------------- first use
  function welcomeHtml(s) {
    return `<section class="welcome">
        <div class="welcome-card">
          <div class="welcome-badge" aria-hidden="true">${icon.book}</div>
          <h1>${t.welcomeTitle}</h1>
          <p class="lead">${t.welcomeLead}</p>
          <ol class="steps">
            <li class="step">
              <span class="step-n" aria-hidden="true">1</span>
              <div class="step-body">
                <h2>${t.step1}</h2>
                <form data-form="welcome" class="stack" novalidate>
                  <div class="field field-short">
                    <label for="w-class">${t.classNameLabel}</label>
                    <input id="w-class" type="text" value="${esc(s.settings.className)}" maxlength="20" autocomplete="off">
                  </div>
                  ${namesFieldHtml('w-names')}
                  <button type="submit" class="btn btn-primary">${icon.plus}<span>${t.addPupilsBtn}</span></button>
                </form>
              </div>
            </li>
            <li class="step step-later">
              <span class="step-n" aria-hidden="true">2</span>
              <div class="step-body">
                <h2>${t.step2}</h2>
                <p>${t.step2Text}</p>
              </div>
            </li>
          </ol>
        </div>
        <div class="try-demo">
          <p>${t.tryDemo}</p>
          <button type="button" class="btn btn-ghost" data-action="load-demo">${t.tryDemoBtn}</button>
          <p class="try-restore">${t.haveBackup}
            <button type="button" class="btn btn-link" data-action="import">${t.backupLoad}</button></p>
          <input id="st-import" type="file" accept=".json,application/json" class="sr-only" tabindex="-1" aria-hidden="true">
        </div>
      </section>`;
  }

  // ---------------------------------------------------------------- girl / boy icons for the whole class
  function openGenders() {
    const pupils = S.pupilsSorted();
    const chosen = {};
    pupils.forEach((p) => (chosen[p.id] = p.gender || null));
    const row = (p) => `<li data-row="${esc(p.id)}">
        <span class="gl-name">${ui.avatar(p, 'avatar-sm')}<span>${esc(p.name)}</span></span>
        <span class="seg seg-sm" role="group" aria-label="${esc(p.name)}">
          <button type="button" data-g="f" data-id="${esc(p.id)}" aria-pressed="${p.gender === 'f'}">${t.girl}</button>
          <button type="button" data-g="m" data-id="${esc(p.id)}" aria-pressed="${p.gender === 'm'}">${t.boy}</button>
        </span>
      </li>`;
    const sheet = ui.openSheet({
      title: t.gendersTitle,
      body: `<form class="stack" novalidate data-form="genders">
          <p class="help">${t.gendersHelp}</p>
          <ul class="gender-list" role="list">${pupils.map(row).join('')}</ul>
          <div class="sheet-actions sheet-actions-sticky">
            <button type="button" class="btn btn-ghost" data-close>${t.cancel}</button>
            <button type="submit" class="btn btn-primary">${icon.check}<span>${t.save}</span></button>
          </div>
        </form>`,
    });
    sheet.el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-g][data-id]');
      if (!b) return;
      const id = b.dataset.id;
      chosen[id] = b.dataset.g;
      const li = b.closest('li');
      li.querySelectorAll('button[data-g]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.g === chosen[id])));
      const p = S.pupil(id);
      li.querySelector('.avatar').outerHTML = ui.avatar({ ...p, gender: chosen[id] }, 'avatar-sm');
    });
    sheet.el.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      e.stopPropagation();
      sheet.close();
      store.setGenders(chosen);
      ui.toast(t.gendersSaved, { undo: true });
    });
  }

  // ---------------------------------------------------------------- class library loans
  // Where each class book is: on the shelf, or at home with a child. Teacher-only, never in class mode.
  function loanDays(l) {
    return store.util.daysBetween(l.date, store.util.today());
  }

  // kind 'book': shown on the child's page (cover + title); kind 'pupil': on the book's page (avatar + name).
  function loanRowHtml(l, kind) {
    const b = S.book(l.bookId);
    const p = S.pupil(l.pupilId);
    if (!b || !p) return '';
    const d = loanDays(l);
    const late = d >= store.util.LOAN_LATE_DAYS;
    const since = `<span class="loan-since${late ? ' is-late' : ''}">${t.loanSince(d)}${late ? ` · ${t.loanLate}` : ''}</span>`;
    const who =
      kind === 'pupil'
        ? `<a class="loan-who" href="#/nxenes/${encodeURIComponent(p.id)}">${ui.avatar(p, 'avatar-sm')}
            <span class="loan-text"><span class="loan-name">${esc(p.name)}</span>${since}</span></a>`
        : `<a class="loan-who" href="#/libra/${encodeURIComponent(b.id)}">${ui.cover(b)}
            <span class="loan-text"><span class="loan-name">${esc(b.title)}</span>${since}</span></a>`;
    const data = `data-book="${esc(b.id)}" data-pupil="${esc(p.id)}"`;
    const buttons = S.hasRead(p.id, b.id)
      ? `<button type="button" class="btn btn-primary btn-sm" data-action="return-only" ${data}>${icon.check}<span>${t.returnPlain}</span></button>`
      : `<button type="button" class="btn btn-primary btn-sm" data-action="return-read" ${data}>${icon.check}<span>${t.returnRead}</span></button>
         <button type="button" class="btn btn-link loan-link" data-action="return-only" ${data}>${t.returnOnly}</button>`;
    return `<li class="loan">${who}<div class="loan-actions">${buttons}</div></li>`;
  }

  // One short line under each book in the list.
  function whereLineHtml(b) {
    const loans = S.loansOfBook(b.id);
    if (!loans.length) return `<span class="br-where is-shelf">${t.onShelf}</span>`;
    const late = loans.some((l) => loanDays(l) >= store.util.LOAN_LATE_DAYS);
    const p = loans.length === 1 && S.pupil(loans[0].pupilId);
    const text = p ? t.withPupil(p.name, loanDays(loans[0])) : t.withPupils(loans.length);
    return `<span class="br-where${late ? ' is-late' : ''}">${esc(text)}</span>`;
  }

  function whereHtml(b) {
    const loans = S.loansOfBook(b.id);
    const body = loans.length
      ? `<ul class="loans" role="list">${loans.map((l) => loanRowHtml(l, 'pupil')).join('')}</ul>
         <button type="button" class="btn btn-ghost btn-sm where-more" data-action="lend-open-pupil">${icon.plus}<span>${t.lendAnother}</span></button>`
      : `<div class="where-shelf">
           <span class="status-pill">${icon.check}<span>${t.onShelf}</span></span>
           <button type="button" class="btn btn-ghost btn-sm" data-action="lend-open-pupil">${icon.book}<span>${t.lendToPupil}</span></button>
         </div>`;
    return `<section class="where" aria-labelledby="where-title">
        <h2 class="section-title" id="where-title">${t.whereTitle}</h2>
        ${body}
      </section>`;
  }

  function lendTo(choice, pupilId) {
    const p = S.pupil(pupilId);
    if (!p) return;
    const res = store.lend(choice, pupilId);
    ui.toast(t.lentToast(S.book(res.bookId).title, p.name), { undo: true });
  }

  function giveBack(el, read) {
    const b = S.book(el.dataset.book);
    if (!b) return;
    const res = store.returnLoan(b.id, el.dataset.pupil, { read });
    ui.toast(res.marked ? t.returnReadToast(b.title) : t.returnToast(b.title), { undo: true });
  }

  // From the child's page: which book? (search, recent books, or a new title)
  function openLendBook(p) {
    const lent = new Set(S.loansOfPupil(p.id).map((l) => l.bookId));
    const sheet = ui.openSheet({ title: t.lendSheetBook(p.name.split(' ')[0]), className: 'sheet-picker', body: bookSearchHtml('lb') });
    const search = mountBookSearch(sheet.el.querySelector('[data-search="lb"]'), {
      recentWhenEmpty: true,
      onShelf: lent,
      shelfNote: t.alreadyLent,
      onPick(choice) {
        sheet.close(false);
        lendTo(choice, p.id);
      },
    });
    if (!window.matchMedia('(pointer: coarse)').matches) search.input.focus();
  }

  // From the book's page: which child? (one tap on a name)
  function openLendPupil(b) {
    const lent = new Set(S.loansOfBook(b.id).map((l) => l.pupilId));
    const pupils = S.pupilsSorted().filter((p) => !lent.has(p.id));
    const sheet = ui.openSheet({
      title: t.lendSheetPupil(b.title),
      body: pupils.length
        ? `<div class="lend-pupils">
            <div class="search-field">
              <label class="sr-only" for="lp-q">${t.lendFilterLabel}</label>
              ${icon.search}
              <input id="lp-q" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" placeholder="${t.lendFilter}">
            </div>
            <ul class="name-chips lend-chips" role="list">${pupils
              .map((p) => `<li data-n="${esc(store.util.normalize(p.name))}"><button type="button" class="name-chip" data-action="lend-pick" data-book="${esc(b.id)}" data-pupil="${esc(p.id)}" data-close>${ui.avatar(p, 'avatar-xs')}<span>${esc(p.name)}</span></button></li>`)
              .join('')}</ul>
            <p class="help" data-ref="none" hidden>${t.lendNoMatch}</p>
          </div>`
        : `<p class="help">${t.lendNobody}</p>`,
    });
    const q = sheet.el.querySelector('#lp-q');
    if (!q) return;
    const items = [...sheet.el.querySelectorAll('.lend-chips li')];
    q.addEventListener('input', () => {
      const n = store.util.normalize(q.value);
      let shown = 0;
      items.forEach((li) => {
        li.hidden = !!n && !li.dataset.n.split(' ').some((w) => w.startsWith(n)) && !li.dataset.n.startsWith(n);
        if (!li.hidden) shown++;
      });
      sheet.el.querySelector('[data-ref="none"]').hidden = shown > 0;
    });
    q.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const first = items.find((li) => !li.hidden);
      if (first) first.querySelector('button').click();
    });
    if (!window.matchMedia('(pointer: coarse)').matches) q.focus();
  }

  // ---------------------------------------------------------------- parent report
  // Only this child's own reading: no class average, no rank, no comparison.
  function reportHtml(p) {
    const s = store.get();
    const { today, daysBetween } = store.util;
    const now = today();
    const shelf = shelfOf(p.id);
    const onShelf = new Set(shelf.map((x) => x.b.id));
    const first = p.name.split(' ')[0];
    const last = shelf[0];
    const recent = shelf.filter((x) => daysBetween(x.r.date, now) < 30).length;
    const msg = !last
      ? t.reportMsgNew(first)
      : daysBetween(last.r.date, now) >= 15
        ? t.reportMsgQuiet(first)
        : t.reportMsgActive(first);
    const ideas = S.recentBooks(12).filter((b) => !onShelf.has(b.id)).slice(0, 4);
    const hid = `rp-${esc(p.id)}`;

    const table = shelf.length
      ? `<table class="report-table">
          <thead><tr><th scope="col">${t.reportColTitle}</th><th scope="col">${t.reportColAuthor}</th><th scope="col" class="rt-date">${t.reportColDate}</th></tr></thead>
          <tbody>${shelf
            .map((x) => `<tr><td>${esc(x.b.title)}</td><td>${esc(x.b.author || '—')}</td><td class="rt-date">${esc(t.reportDate(x.r.date))}</td></tr>`)
            .join('')}</tbody>
        </table>`
      : `<p class="report-none">${t.reportNone}</p>`;

    const ideasHtml = ideas.length
      ? `<section class="report-sec">
          <h3>${t.reportIdeasH}</h3>
          <p class="report-help">${t.reportIdeasHelp}</p>
          <ul class="report-ideas" role="list">${ideas
            .map((b) => `<li><span class="report-swatch" style="--cv: ${ui.coverColor(b)}" aria-hidden="true"></span><span>${esc(b.title)}${b.author ? `<small>${esc(b.author)}</small>` : ''}</span></li>`)
            .join('')}</ul>
        </section>`
      : '';

    return `<article class="report" aria-labelledby="${hid}">
        <header class="report-top">
          <span class="report-brand">${icon.star}<span>${t.app} · ${esc(t.className(s.settings.className))}</span></span>
          <span>${esc(t.reportDate(now))}</span>
        </header>
        <div class="report-child">
          ${ui.avatar(p, 'avatar-lg')}
          <div>
            <p class="report-eyebrow">${t.reportTitle}</p>
            <h2 id="${hid}">${esc(p.name)}</h2>
          </div>
        </div>
        <ul class="report-pills" role="list">
          <li>${icon.star}<span>${t.reportTotal(shelf.length)}</span></li>
          <li>${icon.book}<span>${t.reportRecent(recent)}</span></li>
          ${last ? `<li>${icon.check}<span>${esc(t.reportLast(t.reportDate(last.r.date)))}</span></li>` : ''}
        </ul>
        ${S.loansOfPupil(p.id)
          .map((l) => S.book(l.bookId) && `<p class="report-loan">${icon.book}<span>${esc(t.reportLoan(S.book(l.bookId).title, t.reportDate(l.date)))}</span></p>`)
          .filter(Boolean)
          .join('')}
        <section class="report-sec">
          <h3>${t.reportBooksH}</h3>
          ${table}
        </section>
        <section class="report-sec">
          <h3>${t.reportWordsH}</h3>
          <p class="report-edit" contenteditable="true" spellcheck="false">${esc(msg)}</p>
        </section>
        ${ideasHtml}
        <section class="report-sec">
          <h3>${t.reportNoteH}</h3>
          <div class="report-edit report-note" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${t.reportNoteAria}"></div>
        </section>
        <footer class="report-sign">
          <span><span class="sig-line"></span>${t.reportTeacher}</span>
          <span><span class="sig-line"></span>${t.reportParent}</span>
        </footer>
      </article>`;
  }

  function reportBack(r) {
    const p = r.id && S.pupil(r.id);
    return p
      ? { href: `#/nxenes/${encodeURIComponent(p.id)}`, label: p.name }
      : { href: '#/klasa', label: t.className(store.get().settings.className) };
  }

  function reportPageHtml(list, back) {
    return `<div class="report-tools">
        <a class="back" href="${back.href}">${icon.back}<span>${esc(back.label)}</span></a>
        ${list.length ? `<div class="report-tools-right">
          <p class="help">${t.reportHint}</p>
          <button type="button" class="btn btn-primary" data-action="print-report">${icon.print}<span>${t.reportPrint}</span></button>
        </div>` : ''}
      </div>
      ${list.length ? `<div class="reports">${list.map(reportHtml).join('')}</div>` : `<p class="report-none">${t.reportEmpty}</p>`}`;
  }

  // ---------------------------------------------------------------- settings
  function openSettings() {
    const s = store.get();
    ui.openSheet({
      title: t.settings,
      body: `<form data-form="settings" class="stack" novalidate>
          <div class="field">
            <label for="st-class">${t.classNameLabel}</label>
            <input id="st-class" name="className" type="text" value="${esc(s.settings.className)}" maxlength="20" autocomplete="off">
          </div>
          <div class="field">
            <label for="st-goal">${t.goalLabel}</label>
            <p class="help" id="st-goal-help">${t.goalHelp}</p>
            <input id="st-goal" name="goal" type="number" inputmode="numeric" min="1" max="5000"
                   value="${s.settings.goal}" aria-describedby="st-goal-help">
          </div>
          <div class="sheet-actions">
            <button type="button" class="btn btn-ghost" data-close>${t.cancel}</button>
            <button type="submit" class="btn btn-primary">${t.save}</button>
          </div>
        </form>
        <hr class="sep">
        <h3 class="label-sm">${t.dataSection}</h3>
        <div class="stack-sm">
          <button type="button" class="btn btn-ghost btn-block" data-action="report-all">${icon.print}<span>${t.reportAll}</span></button>
          <p class="help">${t.reportAllHelp}</p>
          <button type="button" class="btn btn-ghost btn-block" data-action="genders">${t.gendersSettings}</button>
          <button type="button" class="btn btn-ghost btn-block" data-action="export">${icon.download}<span>${t.backupSave}</span></button>
          <p class="help">${t.backupSaveHelp}</p>
          <button type="button" class="btn btn-ghost btn-block" data-action="import">${icon.upload}<span>${t.backupLoad}</span></button>
          <input id="st-import" type="file" accept=".json,application/json" class="sr-only" tabindex="-1" aria-hidden="true">
          <p class="help">${t.backupLoadHelp}</p>
          ${s.settings.isDemo ? '' : `<button type="button" class="btn btn-ghost btn-block" data-action="load-demo" data-close>${t.loadDemo}</button>
          <p class="help">${t.loadDemoHelp}</p>`}
          <button type="button" class="btn btn-danger btn-block" data-action="clear-all" data-close>${t.clearAll}</button>
          <p class="help">${t.clearAllHelp}</p>
        </div>
        <hr class="sep">
        <button type="button" class="btn btn-ghost btn-block" data-action="logout">${t.logout}</button>`,
    });
  }

  // ---------------------------------------------------------------- stub (later steps)
  function stubHtml(title, pupil, text) {
    return `<section class="stub">
        ${pupil ? ui.avatar(pupil, 'avatar-lg') : ''}
        <h1>${esc(title)}</h1>
        <p>${text || t.stubSoon}</p>
        <a class="btn btn-ghost" href="#/klasa">${t.backToClass}</a>
      </section>`;
  }

  // ---------------------------------------------------------------- events
  const actions = {
    'start-mark': openPicker,
    'change-book': openPicker,
    toggle(el) {
      const m = local.mode;
      if (!m) return;
      const id = el.dataset.id;
      if (m.selected.has(id)) m.selected.delete(id);
      else m.selected.add(id);
      updateMarkUI();
    },
    'toggle-all'() {
      const m = local.mode;
      if (!m) return;
      const ids = selectableIds();
      const all = ids.length > 0 && ids.every((id) => m.selected.has(id));
      m.selected = all ? new Set() : new Set(ids);
      updateMarkUI();
    },
    'cancel-mark'() {
      const back = local.mode && local.mode.returnTo;
      local.mode = null;
      if (back) location.replace(back);
      else render();
    },
    'sort-pupils'(el) {
      local.pupilSort = el.dataset.sort;
      writePref('lexojme.ui.pupilSort', local.pupilSort);
      render();
    },
    'sort-books'(el) {
      local.bookSort = el.dataset.sort;
      writePref('lexojme.ui.bookSort', local.bookSort);
      render();
    },
    'create-book': createBookFromQuery,
    genders: openGenders,
    'set-gender'(el) {
      const p = currentPupil();
      if (!p || p.gender === el.dataset.g) return;
      store.setGenders({ [p.id]: el.dataset.g });
      ui.toast(t.genderChanged(el.dataset.g), { undo: true });
    },
    export() {
      const s = store.get();
      const blob = new Blob([store.exportJSON()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lexojme-${s.settings.className.replace(/[^\w-]+/g, '')}-${store.util.today()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      ui.toast(t.backupSaved);
    },
    import() {
      const inp = document.getElementById('st-import');
      if (inp) inp.click();
    },
    'close-projection': closeProjection,
    fullscreen() {
      const el = document.documentElement;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    },
    'mark-readers'() {
      const b = currentBook();
      if (b) chooseBook({ id: b.id }, `#/libra/${encodeURIComponent(b.id)}`);
    },
    'remove-reader'(el) {
      const b = currentBook();
      const p = S.pupil(el.dataset.pupil);
      if (!b || !p) return;
      store.removeRead(p.id, b.id);
      ui.toast(t.readerRemoved(p.name, b.title), { undo: true });
    },
    'edit-book'(el) {
      local.editingBook = el.dataset.field || 'title';
      render();
    },
    'edit-book-cancel'() {
      local.editingBook = false;
      render();
      const b = els.view.querySelector('.book-hero .name-btn');
      if (b) b.focus();
    },
    'delete-book'() {
      const b = currentBook();
      if (!b) return;
      location.replace('#/libra');
      const n = store.deleteBook(b.id);
      ui.toast(t.bookDeleted(b.title, n), { undo: true });
    },
    'save-mark': saveMark,
    'add-pupils': openAddPupils,
    'quick-add'(el) {
      const p = currentPupil();
      if (p) addToShelf(p.id, { id: el.dataset.book }, false);
    },
    'shelf-book'(el) {
      const p = currentPupil();
      if (p) openShelfBook(p.id, el.dataset.book);
    },
    'remove-read'(el) {
      const p = currentPupil();
      const b = S.book(el.dataset.book);
      if (!p || !b) return;
      store.removeRead(p.id, b.id);
      ui.toast(t.bookRemoved(b.title), { undo: true });
    },
    'rename-start'() {
      local.renaming = true;
      render();
    },
    'rename-cancel'() {
      local.renaming = false;
      render();
      const b = els.view.querySelector('.name-btn');
      if (b) b.focus();
    },
    'remove-pupil'() {
      const p = currentPupil();
      if (!p) return;
      location.replace('#/klasa');
      store.removePupil(p.id);
      ui.toast(t.pupilRemoved(p.name), { undo: true });
    },
    settings: openSettings,
    logout() {
      ui.closeSheet(false);
      store.logout().then(showLogin, (e) => {
        // 401: the session had already ended and the login screen is showing anyway.
        if (e.status !== 401) ui.toast(t.serverOffline, { warn: true });
      });
    },
    'lend-open-book'() {
      const p = currentPupil();
      if (p) openLendBook(p);
    },
    'lend-open-pupil'() {
      const b = currentBook();
      if (b) openLendPupil(b);
    },
    'lend-pick'(el) {
      lendTo({ id: el.dataset.book }, el.dataset.pupil);
    },
    'return-read'(el) {
      giveBack(el, true);
    },
    'return-only'(el) {
      giveBack(el, false);
    },
    'loan-filter'() {
      local.loanFilter = !local.loanFilter;
      render();
      const c = els.view.querySelector('[data-action="loan-filter"]');
      if (c) c.focus();
    },
    'print-report'() {
      const ed = document.activeElement;
      if (ed && ed.isContentEditable) ed.blur();
      window.print();
    },
    'report-all'() {
      ui.closeSheet(false);
      location.hash = '#/raport';
    },
    'load-demo'() {
      store.loadDemo();
      ui.toast(t.demoLoaded, { undo: true });
    },
    'start-real'() {
      store.clearAll();
      ui.toast(t.demoCleared, { undo: true });
    },
    'clear-all'() {
      store.clearAll();
      ui.toast(t.allCleared, { undo: true });
    },
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const fn = actions[el.dataset.action];
    if (fn) {
      e.preventDefault();
      fn(el);
    }
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-form]');
    if (!form) return;
    e.preventDefault();
    const kind = form.dataset.form;

    if (kind === 'login') {
      submitLogin(form);
      return;
    }

    if (kind === 'welcome' || kind === 'add-pupils') {
      const ta = form.querySelector('textarea[data-names]');
      const names = parseNames(ta.value);
      if (!names.length) {
        form.querySelector('[data-count]').textContent = t.namesEmpty;
        ta.focus();
        return;
      }
      const className = kind === 'welcome' ? tidy(form.querySelector('#w-class').value) || '3B' : null;
      ui.closeSheet(false);
      const n = store.addPupils(names, className ? { className } : {});
      ui.toast(t.pupilsAdded(n), { undo: true });
    } else if (kind === 'edit-book') {
      const b = currentBook();
      if (!b) return;
      const title = tidy(form.querySelector('#eb-title').value);
      const author = tidy(form.querySelector('#eb-author').value);
      const err = form.querySelector('[data-ref="err"]');
      const fail = (msg) => {
        err.textContent = msg;
        err.hidden = false;
        form.querySelector('#eb-title').focus();
      };
      if (!title) return fail(t.titleEmpty);
      if (title === b.title && author === (b.author || '')) {
        actions['edit-book-cancel']();
        return;
      }
      local.editingBook = false;
      if (!store.updateBook(b.id, { title, author })) {
        local.editingBook = 'title';
        return fail(t.titleExists);
      }
      ui.toast(t.bookUpdated, { undo: true });
      const nb = els.view.querySelector('.book-hero .name-btn');
      if (nb) nb.focus();
    } else if (kind === 'rename') {
      const p = currentPupil();
      const name = tidy(form.querySelector('#rn-name').value);
      local.renaming = false;
      if (!p || !name || name === p.name) {
        render();
      } else {
        store.renamePupil(p.id, name);
        ui.toast(t.renamed, { undo: true });
      }
      const b = els.view.querySelector('.name-btn');
      if (b) b.focus();
    } else if (kind === 'settings') {
      const className = tidy(form.elements.className.value) || '3B';
      const goal = Math.min(5000, Math.max(1, parseInt(form.elements.goal.value, 10) || 150));
      ui.closeSheet();
      store.updateSettings({ className, goal });
      ui.toast(t.settingsSaved, { undo: true });
    }
  });

  // Restore a backup file.
  document.addEventListener('change', (e) => {
    if (e.target.id !== 'st-import' || !e.target.files || !e.target.files[0]) return;
    const reader = new FileReader();
    reader.onload = () => {
      let ok = false;
      try {
        ok = store.importData(JSON.parse(String(reader.result)));
      } catch (err) {
        ok = false;
      }
      if (ok) {
        ui.closeSheet(false);
        if (route().name !== 'klasa') location.hash = '#/klasa';
        ui.toast(t.backupLoaded, { undo: true });
      } else {
        ui.toast(t.backupBad, { warn: true });
      }
    };
    reader.readAsText(e.target.files[0]);
    e.target.value = '';
  });

  // Live "28 nxënës gati për t'u shtuar" under the names box.
  document.addEventListener('input', (e) => {
    if (e.target.id === 'bk-q') {
      local.bookQuery = e.target.value;
      document.getElementById('bk-results').innerHTML = bookListHtml();
      return;
    }
    if (!e.target.matches('textarea[data-names]')) return;
    const out = e.target.closest('.field').querySelector('[data-count]');
    out.textContent = t.namesCount(parseNames(e.target.value).length);
  });

  document.addEventListener('keydown', (e) => {
    if (ui.isSheetOpen()) return;
    // Arrow keys move around the pupil grid (Space/Enter selects in marking mode).
    const card = document.activeElement && document.activeElement.closest && document.activeElement.closest('.grid .card');
    const step = card && { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 'up', ArrowDown: 'down' }[e.key];
    if (step) {
      e.preventDefault();
      const grid = card.closest('.grid');
      const items = [...grid.children];
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      const d = step === 'up' ? -cols : step === 'down' ? cols : step;
      for (let i = items.indexOf(card.parentElement) + d; i >= 0 && i < items.length; i += d) {
        const next = items[i].querySelector('a.card, button.card');
        if (next) {
          next.focus();
          next.scrollIntoView({ block: 'nearest' });
          break;
        }
      }
      return;
    }
    const ae = document.activeElement;
    const typing = !!ae && (/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) || ae.isContentEditable);
    if (e.key === 'Enter' && e.target.id === 'bk-q') {
      // Enter opens the book if the title exists, otherwise adds it.
      e.preventDefault();
      const exact = S.bookByTitle(local.bookQuery);
      if (exact) {
        local.bookQuery = '';
        location.hash = `#/libra/${encodeURIComponent(exact.id)}`;
      } else createBookFromQuery();
    } else if (e.key === 'Escape' && route().name === 'projektim' && !document.fullscreenElement) {
      closeProjection();
    } else if (e.key === 'Escape' && route().name === 'raport') {
      if (typing) ae.blur();
      else location.hash = reportBack(route()).href;
    } else if (e.key === 'Escape' && local.editingBook) {
      actions['edit-book-cancel']();
    } else if (e.key === 'Escape' && local.renaming) {
      actions['rename-cancel']();
    } else if (e.key === 'Escape' && local.mode) {
      actions['cancel-mark']();
    } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !typing) {
      e.preventDefault();
      if (store.undo()) ui.toast(t.undone);
    }
  });

  // Remember whether "not read yet" is open, so it survives re-renders.
  document.addEventListener(
    'toggle',
    (e) => {
      if (e.target.matches && e.target.matches('.not-yet')) local.notYetOpen = e.target.open;
      if (e.target.matches && e.target.matches('.care')) local.careOpen = e.target.open;
    },
    true
  );

  window.addEventListener('hashchange', () => {
    if (!loaded || locked) return; // still waiting for the server, or the login screen is showing
    if (local.navKeepMode) {
      // We navigated into marking mode ourselves and already rendered it.
      local.navKeepMode = false;
      return;
    }
    local.mode = null;
    local.renaming = false;
    local.editingBook = false;
    local.notYetOpen = false;
    if (route().name !== 'libra' || route().id) local.bookQuery = '';
    ui.closeSheet(false);
    render();
    window.scrollTo(0, 0);
  });

  let loaded = false; // nothing to draw until the server has answered once
  let locked = false; // the login screen is showing (SPEC.md §3.6)
  store.subscribe(() => {
    if (locked) return;
    loaded = true;
    render();
    if (local.mode) updateMarkUI();
  });

  // A change the server refused (the screen was reloaded from it), or no server at all.
  store.onError((kind) => ui.toast(kind === 'offline' ? t.serverOffline : t.syncFailed, { warn: true }));

  // The data lives on the server: show a short message until it arrives, and a retry button if it doesn't.
  function loadFromServer() {
    els.view.innerHTML = `<p class="load-state" role="status">${esc(t.loading)}</p>`;
    store.init().catch((e) => {
      if (e.status === 401) return; // not logged in: showLogin() has already run
      els.view.innerHTML = `<div class="load-state" role="alert"><p>${esc(t.loadFailed)}</p>
        <button type="button" class="btn btn-primary" id="load-retry">${esc(t.loadRetry)}</button></div>`;
      document.getElementById('load-retry').addEventListener('click', loadFromServer);
    });
  }

  // ---------------------------------------------------------------- login (SPEC.md Flow K)
  // Replaces the whole screen, so no class data stays visible behind it. The URL hash is kept,
  // so after logging in the app opens where it was.
  function showLogin() {
    if (locked) return;
    locked = true;
    loaded = false;
    local.mode = null;
    store.forget();
    ui.closeSheet(false);
    document.body.classList.remove('projecting', 'reporting');
    els.banner.innerHTML = '';
    els.top.innerHTML = '';
    setBar('none');
    els.view.innerHTML = `<section class="login">
        <form data-form="login" class="welcome-card login-card stack" novalidate>
          <div class="welcome-badge" aria-hidden="true">${icon.star}</div>
          <h1>${esc(t.app)}</h1>
          <p>${esc(t.loginIntro)}</p>
          <div class="field">
            <label for="login-pw">${esc(t.passwordLabel)}</label>
            <input id="login-pw" name="password" type="password" autocomplete="current-password"
                   maxlength="200" required aria-describedby="login-msg">
            <p class="login-msg" id="login-msg" role="alert"></p>
          </div>
          <button type="submit" class="btn btn-primary btn-block">${esc(t.loginButton)}</button>
        </form>
      </section>`;
    // Focus only with a mouse: on a tablet the keyboard would cover the screen (§5.17).
    if (!window.matchMedia('(pointer: coarse)').matches) document.getElementById('login-pw').focus();
  }

  function submitLogin(form) {
    const input = form.elements.password;
    const button = form.querySelector('button[type="submit"]');
    const msg = form.querySelector('.login-msg');
    if (button.disabled) return; // already sending (double tap)
    if (!input.value) {
      input.focus();
      return;
    }
    button.disabled = true;
    button.textContent = t.loggingIn;
    msg.textContent = '';
    store
      .login(input.value)
      .then(() => {
        locked = false;
        loadFromServer();
      })
      .catch((e) => {
        msg.textContent = e.status === 401 ? t.wrongPassword : e.status === 429 ? t.tooManyAttempts : t.loadFailed;
        input.value = '';
        input.focus();
        button.disabled = false;
        button.textContent = t.loginButton;
      });
  }

  store.onAuthRequired(showLogin);
  loadFromServer();
})();
