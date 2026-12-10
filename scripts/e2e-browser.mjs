// End-to-end check of requirement 4: the frontend reads and writes through the API and the data
// survives a page refresh. Drives headless Edge over the DevTools protocol (no extra packages).
// Usage: node scripts/e2e-browser.mjs <msedge.exe or chrome.exe> [screenshot-dir]
// Needs the containers running. It REPLACES the data with the sample class (start and end).
// Logs in with TEACHER_PASSWORD from the environment or from the repo's .env.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [edge, shotDir = tmpdir()] = process.argv.slice(2);
if (!edge) throw new Error('Give the path to msedge.exe or chrome.exe');
const APP = 'http://localhost:3000';
const PORT = 9333;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, extra = '') => {
  results.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
};
if (!process.env.TEACHER_PASSWORD) {
  try {
    process.loadEnvFile(path.join(import.meta.dirname, '..', '.env'));
  } catch {}
}
const PASSWORD = process.env.TEACHER_PASSWORD;
if (!PASSWORD) throw new Error('TEACHER_PASSWORD is not set (in the environment or .env)');

// The script's own session, for checking what the server stored.
const loginRes = await fetch(`${APP}/api/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ password: PASSWORD }),
});
if (loginRes.status !== 204) throw new Error(`login failed: ${loginRes.status}`);
const COOKIE = loginRes.headers.get('set-cookie').split(';')[0];
const api = (p, init = {}) => fetch(`${APP}/api${p}`, { ...init, headers: { Cookie: COOKIE, ...init.headers } });
const server = async () => (await api('/state')).json();

const profile = mkdtempSync(path.join(tmpdir(), 'lexojme-e2e-'));
const browser = spawn(edge, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=1280,900', '--no-first-run', 'about:blank'], { stdio: 'ignore' });

try {
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try {
      target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page');
    } catch {}
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let seq = 0;
  const waiting = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && waiting.has(m.id)) waiting.get(m.id)(m);
  });
  const cdp = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      waiting.set(id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
  const js = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const open = async (url) => {
    await cdp('Page.navigate', { url });
    for (let i = 0; i < 50; i++) {
      await sleep(200);
      if (await js(`!!(window.Lex && Lex.store.get().pupils.length >= 0 && !document.querySelector('.load-state'))`).catch(() => false)) return;
    }
    throw new Error('page did not finish loading');
  };
  const shot = async (name) => {
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path.join(shotDir, name), Buffer.from(data, 'base64'));
  };
  await cdp('Page.enable');
  await cdp('Runtime.enable');

  // Start from the sample class on the server.
  await api('/state/demo', { method: 'POST' });

  // 0. Login screen first, with no class data; a wrong password is refused; the right one opens the class
  await open(`${APP}/#/klasa`);
  const gate = await js(`({ login: !!document.querySelector('form[data-form="login"]'), pupils: Lex.store.get().pupils.length, cards: document.querySelectorAll('.card').length })`);
  check('the login screen shows first, with no class data', gate.login && gate.pupils === 0 && gate.cards === 0);
  await shot('0-login.png');
  const typeAndSubmit = (pw) =>
    js(`(() => { const f = document.querySelector('form[data-form="login"]'); f.elements.password.value = ${JSON.stringify(pw)}; f.requestSubmit(); })()`);
  await typeAndSubmit('gabim-ky-nuk-eshte');
  await sleep(800);
  const wrong = await js(`document.getElementById('login-msg')?.textContent || ''`);
  check('a wrong password shows a message', /gabuar/.test(wrong), wrong);
  await typeAndSubmit(PASSWORD);
  for (let i = 0; i < 25 && !(await js(`Lex.store.get().pupils.length > 0`)); i++) await sleep(200);

  // 1. Reads through the API
  await js(`location.hash = '#/klasa'`);
  await sleep(300);
  const first = await js(`({ h1: document.querySelector('h1')?.textContent, pupils: Lex.store.get().pupils.length, cards: document.querySelectorAll('[data-pupil], .pupil-card, .card').length })`);
  check('page loads the class from GET /api/state', first.pupils === 28, `heading "${first.h1}", ${first.pupils} pupils`);
  check('no localStorage data key is used', await js(`localStorage.getItem('lexojme.v1') === null`));
  await shot('1-class-view.png');

  // 2. Writes through the API: a new book marked for two pupils (as Flow A does)
  await js(`Lex.store.markRead({ title: 'Libri i Provës E2E', author: 'Testues' }, ['p1', 'p2'])`);
  await sleep(800);
  let s = await server();
  let book = s.books.find((b) => b.title === 'Libri i Provës E2E');
  check('new book is saved on the server', !!book);
  check('both reading records are saved', s.reads.filter((r) => r.bookId === book?.id).length === 2);
  check('the book became lastBookId on the server', s.settings.lastBookId === book?.id);

  // 3. Survives a refresh, and the login too (same browser, still open)
  await cdp('Page.reload', { ignoreCache: true });
  for (let i = 0; i < 25 && !(await js(`!!window.Lex && Lex.store.get().pupils.length > 0`).catch(() => false)); i++) await sleep(200);
  const after = await js(`(() => { const b = Lex.store.sel.bookByTitle('libri i proves e2e'); return b && Lex.store.sel.readerCount(b.id); })()`);
  check('after a page refresh the book and its 2 readers are still there', after === 2);
  check('and the teacher is still logged in', !(await js(`!!document.querySelector('form[data-form="login"]')`)));

  // 4. Rename, lend, return, settings, gender
  await js(`Lex.store.updateBook(Lex.store.sel.bookByTitle('Libri i Provës E2E').id, { title: 'Libri i Provës (ndryshuar)' })`);
  await js(`Lex.store.lend({ id: Lex.store.sel.bookByTitle('Libri i Provës (ndryshuar)').id }, 'p3')`);
  await js(`Lex.store.updateSettings({ goal: 175 })`);
  await sleep(800);
  s = await server();
  book = s.books.find((b) => b.id === book.id);
  check('rename reached the server', book?.title === 'Libri i Provës (ndryshuar)');
  check('loan reached the server', s.loans.some((l) => l.bookId === book.id && l.pupilId === 'p3'));
  check('settings reached the server', s.settings.goal === 175);
  await js(`Lex.store.returnLoan('${book.id}', 'p3', { read: true })`);
  await sleep(600);
  s = await server();
  check('return + "read" reached the server', !s.loans.some((l) => l.bookId === book.id) && s.reads.some((r) => r.bookId === book.id && r.pupilId === 'p3'));

  // 5. Undo (Zhbëj) is saved too
  await js(`Lex.store.undo()`);
  await sleep(800);
  s = await server();
  check('undo restored the loan on the server', s.loans.some((l) => l.bookId === book.id && l.pupilId === 'p3'));

  // 6. Delete the book through the UI's store action
  const deleted = await js(`Lex.store.deleteBook('${book.id}')`);
  await sleep(600);
  s = await server();
  check('delete reached the server', !s.books.some((b) => b.id === book.id), `${deleted} records went with it`);

  // 7. A change the server refuses: the page reloads the saved data and warns
  await js(`Lex.store.renamePupil('p1', '${'x'.repeat(101)}')`); // too long: the server says 400
  await sleep(1200);
  const refused = await js(`({ name: Lex.store.sel.pupil('p1').name, toast: document.getElementById('toasts').textContent })`);
  check('a refused change is rolled back to the server data', refused.name === 'Ana Krasniqi', `name now "${refused.name}"`);
  check('and the teacher sees a warning', /nuk u ruajt/.test(refused.toast), refused.toast.trim().slice(0, 80));
  await shot('2-refused-change.png');

  // 8. Server down at load time: message + retry button
  await cdp('Network.enable');
  await cdp('Network.setBlockedURLs', { urls: ['*/api/*'] });
  await cdp('Page.reload', { ignoreCache: true }); // a real reload (same-URL navigation keeps the page)
  await sleep(1500);
  const down = await js(`({ text: document.querySelector('.load-state')?.textContent.trim(), retry: !!document.getElementById('load-retry') })`);
  check('without the API the page says so and offers a retry', down.retry, down.text?.slice(0, 70));
  await shot('3-server-down.png');
  await cdp('Network.setBlockedURLs', { urls: [] });

  // 9. Logout (Settings → Dil): back to the login screen, and the page's session no longer works
  await cdp('Page.reload', { ignoreCache: true });
  for (let i = 0; i < 25 && !(await js(`!!window.Lex && Lex.store.get().pupils.length > 0`).catch(() => false)); i++) await sleep(200);
  await js(`document.querySelector('[data-action="settings"]').click()`);
  await sleep(300);
  await js(`document.querySelector('[data-action="logout"]').click()`);
  await sleep(800);
  const out = await js(`(async () => ({ login: !!document.querySelector('form[data-form="login"]'), pupils: Lex.store.get().pupils.length, status: (await fetch('/api/state')).status }))()`);
  check('logout shows the login screen and forgets the class data', out.login && out.pupils === 0);
  check('after logout the browser gets 401 from the API', out.status === 401, `status ${out.status}`);
  await shot('4-logged-out.png');

  ws.close();
} finally {
  browser.kill();
  await api('/state/demo', { method: 'POST' }).catch(() => {});
  await api('/auth/logout', { method: 'POST' }).catch(() => {});
}
const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} checks passed`);
process.exitCode = passed === results.length ? 0 : 1;
