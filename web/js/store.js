/* State, persistence (localStorage) and undo. */
(function () {
  'use strict';
  const Lex = (window.Lex = window.Lex || {});

  const KEY = 'lexojme.v1';
  const MAX_HISTORY = 20;
  const AVATAR_COLORS = 8;

  // ---------- helpers ----------
  const pad = (n) => String(n).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => isoDate(new Date());
  const daysAgo = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return isoDate(d);
  };
  // Whole days between two ISO dates (yyyy-mm-dd).
  const daysBetween = (a, b) => {
    const [y1, m1, d1] = a.split('-').map(Number);
    const [y2, m2, d2] = b.split('-').map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const tidy = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  // Case- and accent-insensitive: "carli" matches "Çarli", "lisi" matches "Lisi".
  const normalize = (s) => tidy(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  function emptyState() {
    return {
      version: 1,
      pupils: [],
      books: [],
      reads: [],
      loans: [], // class-library books a child has at home: { bookId, pupilId, date }
      settings: { className: '3B', goal: 150, isDemo: false, lastBookId: null },
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return emptyState();
      const s = JSON.parse(raw);
      const base = emptyState();
      return {
        ...base,
        ...s,
        pupils: s.pupils || [],
        books: s.books || [],
        reads: s.reads || [],
        loans: s.loans || [],
        settings: { ...base.settings, ...(s.settings || {}) },
      };
    } catch (e) {
      return emptyState();
    }
  }

  let state = load();
  let history = [];
  let saveOk = true;
  const listeners = new Set();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      saveOk = true;
    } catch (e) {
      saveOk = false;
    }
  }
  const emit = () => listeners.forEach((fn) => fn(state));

  // Every change goes through commit: snapshot → mutate → save → notify.
  function commit(label, mutate) {
    const snap = JSON.stringify(state);
    const result = mutate(state);
    history.push({ label, snap });
    if (history.length > MAX_HISTORY) history.shift();
    save();
    emit();
    return result;
  }

  function undo() {
    const h = history.pop();
    if (!h) return false;
    state = JSON.parse(h.snap);
    save();
    emit();
    return true;
  }

  // Keep several open tabs in sync.
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    state = load();
    history = [];
    emit();
  });

  // ---------- selectors ----------
  const findByTitle = (s, title) => {
    const n = normalize(title);
    return n ? s.books.find((b) => normalize(b.title) === n) || null : null;
  };

  const newestFirst = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

  // { id } for an existing book, or { title, author } to create it inside the same commit.
  const ensureBook = (s, book) => {
    if (book.id) return book.id;
    const existing = findByTitle(s, book.title);
    if (existing) return existing.id;
    const id = uid();
    s.books.push({ id, title: tidy(book.title), author: tidy(book.author), createdAt: today() });
    return id;
  };

  const sel = {
    pupil: (id) => state.pupils.find((p) => p.id === id) || null,
    book: (id) => state.books.find((b) => b.id === id) || null,
    pupilsSorted: () =>
      [...state.pupils].sort((a, b) => a.name.localeCompare(b.name, 'sq', { sensitivity: 'base' })),
    countsByPupil() {
      const m = new Map();
      state.reads.forEach((r) => m.set(r.pupilId, (m.get(r.pupilId) || 0) + 1));
      return m;
    },
    readersOf: (bookId) => new Set(state.reads.filter((r) => r.bookId === bookId).map((r) => r.pupilId)),
    readerCount: (bookId) => state.reads.filter((r) => r.bookId === bookId).length,
    bookByTitle: (title) => findByTitle(state, title),
    searchBooks(q, limit = 6) {
      const nq = normalize(q);
      if (!nq) return [];
      const scored = [];
      state.books.forEach((b) => {
        const t = normalize(b.title);
        const a = normalize(b.author);
        let score = -1;
        if (t.startsWith(nq)) score = 0;
        else if (t.split(' ').some((w) => w.startsWith(nq))) score = 1;
        else if (t.includes(nq)) score = 2;
        else if (a && a.includes(nq)) score = 3;
        if (score >= 0) scored.push({ b, score });
      });
      scored.sort((x, y) => x.score - y.score || x.b.title.localeCompare(y.b.title, 'sq'));
      return scored.slice(0, limit).map((x) => x.b);
    },
    // Pupils with no new book for `days` days (counted from when they joined if they have none yet).
    // Alphabetical on purpose: it is a gentle reminder, not a ranking.
    needsCare(days = 15) {
      const last = new Map();
      state.reads.forEach((r) => {
        if (!last.has(r.pupilId) || last.get(r.pupilId) < r.date) last.set(r.pupilId, r.date);
      });
      const now = today();
      return sel
        .pupilsSorted()
        .map((p) => {
          const lr = last.get(p.id);
          return { p, never: !lr, days: daysBetween(lr || p.createdAt || now, now) };
        })
        .filter((x) => x.days >= days);
    },
    loansOfPupil: (id) => state.loans.filter((l) => l.pupilId === id).sort(newestFirst),
    loansOfBook: (id) => state.loans.filter((l) => l.bookId === id).sort(newestFirst),
    hasRead: (pupilId, bookId) => state.reads.some((r) => r.pupilId === pupilId && r.bookId === bookId),
    recentBooks(limit = 6, excludeId = null) {
      const last = new Map();
      state.reads.forEach((r) => {
        if (!last.has(r.bookId) || last.get(r.bookId) < r.date) last.set(r.bookId, r.date);
      });
      return state.books
        .filter((b) => b.id !== excludeId)
        .map((b) => ({ b, d: last.get(b.id) || b.createdAt || '' }))
        .sort((x, y) => (y.d > x.d ? 1 : y.d < x.d ? -1 : x.b.title.localeCompare(y.b.title, 'sq')))
        .slice(0, limit)
        .map((x) => x.b);
    },
  };

  // ---------- actions ----------
  function addPupils(names, opts = {}) {
    const clean = names.map(tidy).filter(Boolean);
    if (!clean.length) return 0;
    commit('add-pupils', (s) => {
      if (opts.className) s.settings.className = tidy(opts.className);
      clean.forEach((name) => {
        s.pupils.push({ id: uid(), name, colorIndex: s.pupils.length % AVATAR_COLORS, createdAt: today() });
      });
    });
    return clean.length;
  }

  // book: { id } for an existing book, or { title, author } to create it in the same step
  // (so a single "Zhbëj" removes both the new book and its marks).
  function markRead(book, pupilIds, opts = {}) {
    return commit('mark', (s) => {
      const id = ensureBook(s, book);
      const known = new Set(s.pupils.map((p) => p.id));
      const have = new Set(s.reads.filter((r) => r.bookId === id).map((r) => r.pupilId));
      const date = today();
      let added = 0;
      pupilIds.forEach((pid) => {
        if (known.has(pid) && !have.has(pid)) {
          s.reads.push({ pupilId: pid, bookId: id, date });
          have.add(pid);
          added++;
        }
      });
      if (opts.setLast !== false) s.settings.lastBookId = id;
      return { bookId: id, added };
    });
  }

  function removeRead(pupilId, bookId) {
    commit('unmark', (s) => {
      s.reads = s.reads.filter((r) => !(r.pupilId === pupilId && r.bookId === bookId));
    });
  }

  function renamePupil(id, name) {
    commit('rename', (s) => {
      const p = s.pupils.find((x) => x.id === id);
      if (p) p.name = tidy(name);
    });
  }

  // genders: { pupilId: 'f' | 'm' } — one commit, one "Zhbëj".
  function setGenders(genders) {
    commit('genders', (s) => {
      s.pupils.forEach((p) => {
        const g = genders[p.id];
        if (g === 'f' || g === 'm') p.gender = g;
      });
    });
  }

  function removePupil(id) {
    commit('remove-pupil', (s) => {
      s.pupils = s.pupils.filter((p) => p.id !== id);
      s.reads = s.reads.filter((r) => r.pupilId !== id);
      s.loans = s.loans.filter((l) => l.pupilId !== id);
    });
  }

  function addBook(title, author) {
    const existing = findByTitle(state, title);
    if (existing) return { id: existing.id, created: false };
    return commit('add-book', (s) => {
      const id = uid();
      s.books.push({ id, title: tidy(title), author: tidy(author), createdAt: today() });
      return { id, created: true };
    });
  }

  // Returns false if another book already has this title.
  function updateBook(id, patch) {
    if (patch.title != null) {
      const other = findByTitle(state, patch.title);
      if (other && other.id !== id) return false;
    }
    commit('edit-book', (s) => {
      const b = s.books.find((x) => x.id === id);
      if (!b) return;
      if (patch.title != null) b.title = tidy(patch.title);
      if (patch.author != null) b.author = tidy(patch.author);
    });
    return true;
  }

  // Deletes the book and its reading records; returns how many records went with it.
  function deleteBook(id) {
    return commit('delete-book', (s) => {
      const n = s.reads.filter((r) => r.bookId === id).length;
      s.books = s.books.filter((b) => b.id !== id);
      s.reads = s.reads.filter((r) => r.bookId !== id);
      s.loans = s.loans.filter((l) => l.bookId !== id);
      if (s.settings.lastBookId === id) s.settings.lastBookId = null;
      return n;
    });
  }

  // ---------- class library loans ----------
  function lend(book, pupilId) {
    return commit('lend', (s) => {
      const id = ensureBook(s, book);
      if (s.pupils.some((p) => p.id === pupilId) && !s.loans.some((l) => l.bookId === id && l.pupilId === pupilId)) {
        s.loans.push({ bookId: id, pupilId, date: today() });
      }
      return { bookId: id };
    });
  }

  // Back on the class shelf; with { read: true } it is also marked as read (one "Zhbëj" for both).
  function returnLoan(bookId, pupilId, opts = {}) {
    return commit('return', (s) => {
      s.loans = s.loans.filter((l) => !(l.bookId === bookId && l.pupilId === pupilId));
      let marked = false;
      if (opts.read && !s.reads.some((r) => r.bookId === bookId && r.pupilId === pupilId)) {
        s.reads.push({ pupilId, bookId, date: today() });
        marked = true;
      }
      return { marked };
    });
  }

  function exportJSON() {
    return JSON.stringify({ app: 'lexojme', version: 1, exportedAt: today(), data: state }, null, 2);
  }

  // Replaces everything with a backup. Returns false if the file isn't a Lexojmë backup.
  function importData(obj) {
    const d = obj && (obj.data || obj);
    if (!d || !Array.isArray(d.pupils) || !Array.isArray(d.books) || !Array.isArray(d.reads)) return false;
    const str = (x) => typeof x === 'string';
    const pupils = d.pupils
      .filter((p) => p && str(p.id) && str(p.name))
      .map((p, i) => ({ id: p.id, name: tidy(p.name), gender: p.gender === 'f' || p.gender === 'm' ? p.gender : undefined, colorIndex: Number.isInteger(p.colorIndex) ? p.colorIndex : i % AVATAR_COLORS, createdAt: str(p.createdAt) ? p.createdAt : today() }));
    const books = d.books
      .filter((b) => b && str(b.id) && str(b.title))
      .map((b) => ({ id: b.id, title: tidy(b.title), author: tidy(b.author), createdAt: str(b.createdAt) ? b.createdAt : today() }));
    const pids = new Set(pupils.map((p) => p.id));
    const bids = new Set(books.map((b) => b.id));
    const reads = d.reads.filter((r) => r && pids.has(r.pupilId) && bids.has(r.bookId) && /^\d{4}-\d{2}-\d{2}$/.test(r.date));
    const loans = (Array.isArray(d.loans) ? d.loans : [])
      .filter((l) => l && pids.has(l.pupilId) && bids.has(l.bookId) && /^\d{4}-\d{2}-\d{2}$/.test(l.date))
      .map((l) => ({ bookId: l.bookId, pupilId: l.pupilId, date: l.date }));
    commit('import', (s) => {
      const base = emptyState();
      Object.assign(s, base, { pupils, books, reads, loans, settings: { ...base.settings, ...(d.settings || {}) } });
      if (s.settings.lastBookId && !bids.has(s.settings.lastBookId)) s.settings.lastBookId = null;
    });
    return true;
  }

  function updateSettings(patch) {
    commit('settings', (s) => {
      Object.assign(s.settings, patch);
    });
  }

  function loadDemo() {
    commit('demo', (s) => {
      Object.assign(s, Lex.demo.build());
    });
  }

  function clearAll() {
    commit('clear', (s) => {
      Object.assign(s, emptyState());
    });
  }

  Lex.store = {
    get: () => state,
    subscribe: (fn) => listeners.add(fn),
    saveOk: () => saveOk,
    undo,
    sel,
    addPupils,
    markRead,
    removeRead,
    lend,
    returnLoan,
    renamePupil,
    removePupil,
    setGenders,
    addBook,
    updateBook,
    deleteBook,
    updateSettings,
    exportJSON,
    importData,
    loadDemo,
    clearAll,
    util: { today, daysAgo, daysBetween, tidy, normalize, LOAN_LATE_DAYS: 21 },
  };
})();
