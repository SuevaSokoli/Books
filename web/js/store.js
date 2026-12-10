/* State, persistence (through the API) and undo.
   Each action updates the in-memory state at once (the teacher has 10–20 seconds), then sends
   the same change to the server. Requests go one after another, in order. If one fails, the
   state is reloaded from the server so the screen never shows something that isn't saved. */
(function () {
  'use strict';
  const Lex = (window.Lex = window.Lex || {});

  const API = '/api';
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
  // Case- and accent-insensitive: "carli" matches "Çarli", "lisi" matches "Lisi". Same rule as the server.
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

  // ---------- server ----------
  async function api(method, path, body) {
    const res = await fetch(API + path, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) {
      let detail = '';
      try {
        detail = (await res.json()).error;
      } catch (e) {
        /* not JSON */
      }
      const err = new Error(`${method} ${path} → ${res.status} ${detail}`);
      err.status = res.status;
      err.code = detail;
      // The session is missing or over: the app shows the login screen (a wrong password is not this).
      if (res.status === 401 && path !== '/auth/login') authListeners.forEach((fn) => fn());
      throw err;
    }
    return res.status === 204 ? null : res.json();
  }

  let state = emptyState();
  let history = [];
  const listeners = new Set();
  const errorListeners = new Set();
  const authListeners = new Set();
  const emit = () => listeners.forEach((fn) => fn(state));

  // Requests run one after another. After a failure the rest of the queue is skipped
  // (it was built on a state the server refused) and everything is reloaded.
  let queue = Promise.resolve();
  let pending = 0;
  let failed = null;

  function send(request) {
    pending++;
    queue = queue
      .then(() => (failed ? undefined : request()))
      .catch((e) => {
        failed = e;
        console.warn('Lexojmë: not saved:', e.message);
      })
      .finally(() => {
        pending--;
        if (pending === 0 && failed) {
          // Not logged in: the login screen is already showing, and logging in reloads everything.
          if (failed.status === 401) failed = null;
          else resync();
        }
      });
  }

  async function resync() {
    const reason = failed;
    failed = null;
    try {
      state = await api('GET', '/state');
      history = [];
      emit();
      errorListeners.forEach((fn) => fn('sync', reason));
    } catch (e) {
      if (e.status !== 401) errorListeners.forEach((fn) => fn('offline', e));
    }
  }

  // ---------- login (SPEC-API §3.0) ----------
  // The session lives in an HttpOnly cookie the browser sends by itself; nothing is stored here.
  async function login(password) {
    await api('POST', '/auth/login', { password });
  }

  // Forget the class data in memory too, so nothing of it is left behind the login screen.
  async function logout() {
    await api('POST', '/auth/logout');
    forget();
  }

  function forget() {
    state = emptyState();
    history = [];
  }

  // First load: the page shows nothing until the server answers.
  async function init() {
    state = await api('GET', '/state');
    history = [];
    emit();
  }

  // Every change goes through commit: snapshot → mutate → notify (→ the caller sends it).
  function commit(label, mutate) {
    const snap = JSON.stringify(state);
    const result = mutate(state);
    history.push({ label, snap });
    if (history.length > MAX_HISTORY) history.shift();
    emit();
    return result;
  }

  // Undo: put back the snapshot here, and on the server as a whole (one transaction there).
  function undo() {
    const h = history.pop();
    if (!h) return false;
    state = JSON.parse(h.snap);
    const snapshot = JSON.parse(h.snap);
    send(() => api('PUT', '/state', snapshot));
    emit();
    return true;
  }

  // ---------- selectors ----------
  const findByTitle = (s, title) => {
    const n = normalize(title);
    return n ? s.books.find((b) => normalize(b.title) === n) || null : null;
  };

  const newestFirst = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

  // { id } for an existing book, or { title, author } to create it inside the same commit.
  // Returns the book's id and, if it was created, the book (so the caller can send it).
  const ensureBook = (s, book) => {
    if (book.id) return { id: book.id, created: null };
    const existing = findByTitle(s, book.title);
    if (existing) return { id: existing.id, created: null };
    const created = { id: uid(), title: tidy(book.title), author: tidy(book.author), createdAt: today() };
    s.books.push(created);
    return { id: created.id, created };
  };
  const sendNewBook = (b) => b && send(() => api('POST', '/books', { id: b.id, title: b.title, author: b.author }));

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
    const className = opts.className ? tidy(opts.className) : undefined;
    const added = commit('add-pupils', (s) => {
      if (className) s.settings.className = className;
      return clean.map((name) => {
        const p = { id: uid(), name, colorIndex: s.pupils.length % AVATAR_COLORS, createdAt: today() };
        s.pupils.push(p);
        return p;
      });
    });
    send(() => api('POST', '/pupils', { pupils: added.map((p) => ({ id: p.id, name: p.name })), className }));
    return clean.length;
  }

  // book: { id } for an existing book, or { title, author } to create it in the same step
  // (so a single "Zhbëj" removes both the new book and its marks).
  function markRead(book, pupilIds, opts = {}) {
    const setLast = opts.setLast !== false;
    const res = commit('mark', (s) => {
      const { id, created } = ensureBook(s, book);
      const known = new Set(s.pupils.map((p) => p.id));
      const have = new Set(s.reads.filter((r) => r.bookId === id).map((r) => r.pupilId));
      const date = today();
      const addedIds = [];
      pupilIds.forEach((pid) => {
        if (known.has(pid) && !have.has(pid)) {
          s.reads.push({ pupilId: pid, bookId: id, date });
          have.add(pid);
          addedIds.push(pid);
        }
      });
      if (setLast) s.settings.lastBookId = id;
      return { bookId: id, added: addedIds.length, created, addedIds };
    });
    sendNewBook(res.created);
    if (res.addedIds.length) {
      send(() => api('POST', '/reads', { bookId: res.bookId, pupilIds: res.addedIds, setLast }));
    } else if (setLast) {
      send(() => api('PATCH', '/settings', { lastBookId: res.bookId }));
    }
    return { bookId: res.bookId, added: res.added };
  }

  const path = (...ids) => ids.map(encodeURIComponent).join('/');

  function removeRead(pupilId, bookId) {
    commit('unmark', (s) => {
      s.reads = s.reads.filter((r) => !(r.pupilId === pupilId && r.bookId === bookId));
    });
    send(() => api('DELETE', `/reads/${path(pupilId, bookId)}`));
  }

  function renamePupil(id, name) {
    const clean = tidy(name);
    commit('rename', (s) => {
      const p = s.pupils.find((x) => x.id === id);
      if (p) p.name = clean;
    });
    send(() => api('PATCH', `/pupils/${path(id)}`, { name: clean }));
  }

  // genders: { pupilId: 'f' | 'm' } — one commit, one "Zhbëj".
  function setGenders(genders) {
    const valid = {};
    commit('genders', (s) => {
      s.pupils.forEach((p) => {
        const g = genders[p.id];
        if (g === 'f' || g === 'm') {
          p.gender = g;
          valid[p.id] = g;
        }
      });
    });
    if (Object.keys(valid).length) send(() => api('PATCH', '/pupils/genders', { genders: valid }));
  }

  function removePupil(id) {
    commit('remove-pupil', (s) => {
      s.pupils = s.pupils.filter((p) => p.id !== id);
      s.reads = s.reads.filter((r) => r.pupilId !== id);
      s.loans = s.loans.filter((l) => l.pupilId !== id);
    });
    send(() => api('DELETE', `/pupils/${path(id)}`));
  }

  function addBook(title, author) {
    const existing = findByTitle(state, title);
    if (existing) return { id: existing.id, created: false };
    const book = commit('add-book', (s) => ensureBook(s, { title, author }).created);
    sendNewBook(book);
    return { id: book.id, created: true };
  }

  // Returns false if another book already has this title.
  function updateBook(id, patch) {
    if (patch.title != null) {
      const other = findByTitle(state, patch.title);
      if (other && other.id !== id) return false;
    }
    const body = {};
    commit('edit-book', (s) => {
      const b = s.books.find((x) => x.id === id);
      if (!b) return;
      if (patch.title != null) b.title = body.title = tidy(patch.title);
      if (patch.author != null) b.author = body.author = tidy(patch.author);
    });
    if (Object.keys(body).length) send(() => api('PATCH', `/books/${path(id)}`, body));
    return true;
  }

  // Deletes the book and its reading records; returns how many records went with it.
  function deleteBook(id) {
    const n = commit('delete-book', (s) => {
      const count = s.reads.filter((r) => r.bookId === id).length;
      s.books = s.books.filter((b) => b.id !== id);
      s.reads = s.reads.filter((r) => r.bookId !== id);
      s.loans = s.loans.filter((l) => l.bookId !== id);
      if (s.settings.lastBookId === id) s.settings.lastBookId = null;
      return count;
    });
    send(() => api('DELETE', `/books/${path(id)}`));
    return n;
  }

  // ---------- class library loans ----------
  function lend(book, pupilId) {
    const res = commit('lend', (s) => {
      const { id, created } = ensureBook(s, book);
      let lent = false;
      if (s.pupils.some((p) => p.id === pupilId) && !s.loans.some((l) => l.bookId === id && l.pupilId === pupilId)) {
        s.loans.push({ bookId: id, pupilId, date: today() });
        lent = true;
      }
      return { bookId: id, created, lent };
    });
    sendNewBook(res.created);
    if (res.lent) send(() => api('POST', '/loans', { bookId: res.bookId, pupilId }));
    return { bookId: res.bookId };
  }

  // Back on the class shelf; with { read: true } it is also marked as read (one "Zhbëj" for both).
  function returnLoan(bookId, pupilId, opts = {}) {
    const read = !!opts.read;
    const res = commit('return', (s) => {
      s.loans = s.loans.filter((l) => !(l.bookId === bookId && l.pupilId === pupilId));
      let marked = false;
      if (read && !s.reads.some((r) => r.bookId === bookId && r.pupilId === pupilId)) {
        s.reads.push({ pupilId, bookId, date: today() });
        marked = true;
      }
      return { marked };
    });
    send(() => api('DELETE', `/loans/${path(bookId, pupilId)}?read=${read}`));
    return res;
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
    const snapshot = JSON.parse(JSON.stringify(state));
    send(() => api('PUT', '/state', snapshot));
    return true;
  }

  function updateSettings(patch) {
    commit('settings', (s) => {
      Object.assign(s.settings, patch);
    });
    send(() => api('PATCH', '/settings', patch));
  }

  // The sample class now comes from the server (api/src/db/demo-data.ts). Undo still works:
  // the snapshot taken here is what "Zhbëj" puts back.
  function loadDemo() {
    history.push({ label: 'demo', snap: JSON.stringify(state) });
    if (history.length > MAX_HISTORY) history.shift();
    send(async () => {
      state = await api('POST', '/state/demo');
      emit();
    });
  }

  function clearAll() {
    commit('clear', (s) => {
      Object.assign(s, emptyState());
    });
    send(() => api('DELETE', '/state'));
  }

  Lex.store = {
    init,
    get: () => state,
    subscribe: (fn) => listeners.add(fn),
    // fn(kind, error): kind 'sync' = a change was refused and the state was reloaded,
    // 'offline' = the server can't be reached.
    onError: (fn) => errorListeners.add(fn),
    // fn() runs when the server answers 401: no session, or it ended.
    onAuthRequired: (fn) => authListeners.add(fn),
    login,
    logout,
    forget,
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
