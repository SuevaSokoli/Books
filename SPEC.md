# SPEC — "Lexojmë!" · Class 3B reading chart

> A small web app for Ms Dervishi to track which books each pupil in class 3B has read.
> The interface is entirely in Albanian. This document is in English, and the UI copy is quoted in Albanian.

---

## 1. Client persona

**Ms Dervishi**, class teacher of **3B** (28 pupils, ages 8–9).

| | |
|---|---|
| **Goal** | "I want to keep track of which books each child in my class has read." |
| **Context of use** | Between lessons, standing up, often with a child next to her. Sessions last **10–20 seconds**. |
| **Devices** | Mostly a **tablet or phone**. Sometimes a **laptop**, and sometimes the laptop is **projected** in front of the class. |
| **Tech comfort** | Low to medium. She uses messaging apps and a browser but won't read instructions. Anything that looks like a "system" with settings and forms puts her off. |
| **Reading pattern** | Often the **whole class or a group reads the same book**. Sometimes one child brings back a book of their own choice. |
| **Values** | Encourages every child and doesn't compare them. She wants to know who is falling behind **without the children seeing it**. |
| **Fears** | Losing her data, pressing the wrong thing, and a screen that embarrasses a child when it's projected. |

**Design test for each decision:** *Can she do it in one hand, in under 20 seconds, while a child is talking to her?*

---

## 2. Main user flows

### Flow A: Mark a book for many pupils (the main action)
Target: **≤ 4 taps** for "the whole class read X".

1. **Class view** → the large primary button **"Shëno një libër"** ("Mark a book"). It is always visible: on mobile it sits fixed at the bottom, and on large screens in the header.
2. A **book picker** opens (bottom sheet on mobile, popover on desktop):
   - At the top, a large chip for the **last book used**: "Vazhdo me «Princi i Vogël»" ("Continue with…"), because the class usually works on the same book for several days.
   - Below it, a text field **"Shkruaj titullin…"** with autocomplete over existing books.
   - If the title doesn't exist, the last suggestion is **"＋ Shto «Titulli i ri»"** ("Add «New title»"). A tap creates the book on the spot. There is an optional **"Autori (opsional)"** field that can be filled in now or left empty.
3. The **class grid switches to selection mode** (same layout and positions as always, so she remembers where each child is):
   - Tap a child to select them (check mark plus coloured border).
   - Pupils who **already read** this book show a ⭐ and **"e ka lexuar"**. They are visible but not selectable, so a book can't be removed by mistake here.
   - A sticky bottom bar shows **«Princi i Vogël» · 6 të zgjedhur**, plus **[Zgjidh të gjithë]** ("Select all") / **[Hiq zgjedhjen]** ("Clear selection") and **[Ruaj]** ("Save"), which is the primary button.
   - "Zgjidh të gjithë" selects only the pupils who haven't read the book yet.
4. **Ruaj** → back to the normal grid. The counts update with a small "sticker" animation, and a toast reads:
   **"U shënua «Princi i Vogël» për 6 nxënës."  [Zhbëj]** ("Undo")

Cancel at any time with **"Anulo"** or Esc. Nothing is saved until Ruaj.

### Flow B: One child brought back a book
1. **Class view** → tap the child's card → **child view** (their shelf).
2. **"＋ Shto libër"** field at the top (same autocomplete and same inline creation as Flow A).
3. Choose or create the book → it is added **immediately** to the shelf → toast **"U shtua «Matilda» te Ardita." [Zhbëj]**.

### Flow C: From a book
**Books view** → tap a book → the list of who read it, with **"Shëno lexuesit"** ("Mark readers"), which opens Flow A step 3 with the book already chosen.

### Flow D: Correct a mistake
- Immediately: tap **Zhbëj** in the toast.
- Later: in the child view, each book has a **"Hiq"** ("Remove") action. In the book view, each reader has **"Hiq"**. Both show an undo toast.

### Flow E: Manage books
**Books view**: tap a title to rename it inline (the input replaces the text, and Enter or blur saves). **"Fshi"** deletes the book together with its reading records. The toast reads **"U fshi «X» (u hoqën 12 shënime)." [Zhbëj]**.

### Flow F: Manage pupils
- **Add**: **"＋ Shto nxënës"**. The field accepts **several names, one per line**, so she can paste the whole class list at once.
- **Rename**: inline, from the child view (tap the name).
- **Remove**: from the child view → **"Hiq nga klasa"** → undo toast. Their reading records go with them, and undo restores everything.

### Flow G: Project for the class
Header → **"Shfaq në klasë"** ("Show to the class") → full-screen **class mode** (see §3.4). Exit with a discreet **"Mbyll"** button or Esc.

### Flow H: First use / demo data
See §3.5.

### Flow J: Class library loans ("Ku është libri?")
- **Lend**: book page → **"Jepja hua një nxënësi"** → tap a name (filter field on top). Or child page → **"Jepi një libër hua"** → search, recent books, or a new title created on the spot. Undo toast.
- **Return**: one tap. **"E lexoi dhe e ktheu"** puts the book back on the shelf *and* marks it as read; **"E ktheu pa e lexuar"** only puts it back. If the child had already read it, there is just **"E ktheu"**.
- **See**: the books list shows "Në raft" or "Te Ana · 3 ditë" / "Te 3 nxënës" on every book, with a **"Te nxënësit (n)"** filter. Pupil cards get a small book badge. After 21 days the time turns amber ("po vonon"). The parent report reminds parents which book to bring back. Several children can have the same title (class sets).

### Flow I: Report for parents
Child view → **"Raport për prindërit"** → a clean A4 page: the child's name and icon, how many books (total, last 30 days, last read on), the list of books with dates, a few warm words for parents (chosen by the 15-day rule: reading regularly / a gentle nudge / just starting), up to 4 books the class read recently that the child hasn't, an empty "Shënim nga mësuesja" box and signature lines. The words and the note are editable on screen before printing (not saved). **"Printo / Ruaj si PDF"** prints it or saves it as a PDF to send home. Settings → **"Raportet për të gjithë klasën"** prints every pupil A–Zh, one per page, for a parent meeting.

### Flow K: Log in and out
- **Log in**: when the browser opens the app, the login screen (§3.6) comes first. She types the teacher password and taps **"Hyr"**, and the app opens where it was (the URL hash is kept). The login lasts until the browser closes, and at most 12 hours.
- **Session over**: if the server answers 401 while she works (12 hours passed, or she logged out on this device), the login screen comes back. Once she logs in again, the app reloads the saved data from the server. A change the server never received is lost, as after any other refused request, and she sees the usual warning.
- **Log out**: Settings → **"Dil"** ("Log out"), at the bottom. No confirmation dialog: logging out loses nothing. Afterwards the login screen shows. If her session had already ended, the server answers 401 and she lands on the login screen anyway.

---

## 3. Views

Navigation: **Klasa · Librat** as a segmented control in the header (on its own row on mobile, inline on ≥ 900px), plus a **Shfaq në klasë** button and a settings button. The bottom of the screen on mobile is reserved for the single primary action **"Shëno një libër"**, so the thumb zone has one obvious action rather than a tab bar competing with it. Routing uses the URL hash (`#/klasa`, `#/nxenes/:id`, `#/libra`, `#/libra/:id`, `#/projektim`) so the browser Back button works as expected.

### 3.1 Class view ("Klasa 3B")
- Header: **"Klasa 3B"**, a small line **"87 libra të lexuar gjithsej"** ("87 books read in total"), and a settings icon.
- **Grid of 28 cards** in **alphabetical order, always**. It is never sorted by number of books.
  - Each card has a round avatar with **initials** on a soft colour (stable per pupil), the pupil's **full name** (wraps to two lines if needed), and the count **"5 libra"** / **"1 libër"** / **"ende asnjë"** ("none yet").
  - Every card looks the same whatever the count: no gold/silver, no bigger cards, no red.
  - Columns: 3 on phone, 4–5 on tablet, 6–7 on laptop. Cards are at least 96px tall.
- **"Për t'u kujdesur"** ("Worth some attention"), the quiet encouragement panel (§5.6). It is collapsed by default and shows only a count, e.g. *"3 nxënës"*.
- Primary action: **"Shëno një libër"**.

### 3.2 Child view: the shelf ("Rafti i Ardit B.")
- Large avatar, full name (tap to rename), and **"7 libra"**.
- **"＋ Shto libër"** autocomplete field at the top, the main action of this view.
- **The shelf**: books as coloured "spines/covers" (the colour comes from the title, with the title and author on it), newest first, each with the date ("12 nëntor"). Tap a book for its actions **"Hiq"** and **"Shko te libri"** ("Go to book").
- Empty state: *"Rafti është ende bosh. Shto librin e parë që lexoi Ardit."*
- At the bottom, subtle: **"Hiq nga klasa"**.

### 3.3 Books view ("Librat")
- A search/add field at the top, **"Kërko ose shto libër…"**. If the title doesn't exist, it offers to add it.
- A list of books (alphabetical, or "most recent" via a small toggle). Each row shows the title, author (if any), and **"lexuar nga 18 nxënës"** ("read by 18 pupils") with a thin progress bar of x/28.
- **Book detail**: the title and author (both editable inline), **"Shëno lexuesit"**, a list of readers (avatars) with "Hiq", and a quiet **"Nuk e kanë lexuar ende: 10"** ("Haven't read it yet: 10") line that expands. This answers "who still needs to read the class book?" **"Fshi librin"** sits at the bottom.

### 3.4 Class mode (projection)
A full-screen, high-contrast, large-type view **with no individual data**.
- Headline: **"Klasa 3B ka lexuar 87 libra!"**
- **Goal**: "Qëllimi ynë: 150" ("Our goal: 150"), shown as a **wall of stickers**: 150 star slots, 87 of them filled. It reads like the paper chart on the wall. Shown as a percentage too.
- **"Këtë muaj lexuam 14 libra"** ("This month we read 14 books").
- **"Librat që lexuam bashkë"** ("Books we read together"): covers of books read by ≥ 50% of the class.
- No names, no counts per child, no encouragement panel, no edit actions.
- The goal is set in Settings (default 150) and can be edited.

### 3.5 First-use screen (empty app)
A friendly single screen, no forms at first:

> **Mirë se erdhët, mësuese!** 📚
> Këtu do të mbani shënim librat që lexon çdo nxënës.
>
> **1. Shtoni nxënësit** → opens a large textarea: *"Shkruani ose ngjitni emrat, një për rresht"* ("Type or paste the names, one per line") + **[Shto nxënësit]**
> **2. Shtoni librin e parë** → this step unlocks after step 1 and opens Flow A.
>
> *Doni ta provoni më parë?* **[Shiko me të dhëna shembull]** ("Try it with sample data")

- **Demo mode**: 28 fictional Albanian pupils, ~15 children's books, and ~90 reading records spread over the last 2 months.
  - A thin, persistent banner reads: **"Po shikoni të dhëna shembull. [Fillo me klasën time]"** ("You're viewing sample data. [Start with my class]").
  - "Fillo me klasën time" clears everything and returns to the first-use screen. There is an undo toast here too.
- **Settings** (gear icon) has: class name ("3B"), goal (150), **"Ruaj një kopje"** (download a JSON backup), **"Ngarko kopjen"** (restore it), **"Ngarko të dhëna shembull"** (load sample data), **"Fshi të gjitha të dhënat"** (delete all data, with undo), and at the bottom **"Dil"** (log out, Flow K).

### 3.6 Login screen
A single calm card on the paper background, with no class data behind it:

> **Lexojmë!** 📚
> *Shkruani fjalëkalimin e mësueses për të vazhduar.* ("Type the teacher's password to continue.")
> [ Fjalëkalimi ] (password field, `autocomplete="current-password"`, focused on devices with a mouse only, as in §5.17)
> **[Hyr]**

- Wrong password: **"Fjalëkalim i gabuar. Provoni përsëri."** under the field, and the field is emptied.
- Too many tries (429): **"Shumë përpjekje. Provoni përsëri pas 15 minutash."**
- Server unreachable: the existing offline message.
- The button shows it is working while the request runs, so a double tap doesn't send it twice.

---

## 4. Visual direction

### Metaphor
**The reading chart on the classroom wall**: warm paper, coloured stickers, book spines on a shelf. The tone is that of a well-organised teacher's notebook, not a children's game: restrained colour, no cartoon mascots, no confetti storms.

### Colour (CSS tokens; WCAG AA checked at build)
| Token | Value | Use |
|---|---|---|
| `--paper` | `#FBF7EF` | page background (warm paper) |
| `--card` | `#FFFFFF` | cards, sheets |
| `--ink` | `#2A2833` | main text (~14:1 on paper) |
| `--ink-soft` | `#5E5A66` | secondary text (≥ 4.5:1) |
| `--line` | `#E8E0D0` | borders, dividers |
| `--primary` | `#B5472E` | brick red: primary buttons, selection (white text ≈ 5.5:1) |
| `--primary-soft` | `#F6E1D9` | selected card background |
| `--sticker` | `#E9A825` | gold star stickers (decorative only, never the only signal) |
| `--ok` | `#2F7550` | success toast accent |
| Avatars | 8 muted pastels (sage, sky, apricot, lilac, sand, rose, mint, butter) with dark ink initials | each assigned stably per pupil |

Class mode uses the same palette with a darker "chalkboard green" (`#20372F`) background and cream text for projector legibility. Dark mode for the teacher view comes later and is not in v1 scope.

### Typography
- **Nunito** (rounded, warm, full support for ë/ç). Self-hosted woff2 in `fonts/` (SIL Open Font License) so it works offline, with a system-ui fallback.
- Base size **18px** on mobile and **17px** on desktop, line height 1.5. Names and counts on cards are 18–20px semibold. Class mode headline is 6–8vw.
- Numbers use tabular figures so counts don't jitter.

### Shapes and motion
- 14–16px radius on cards, 999px on chips and buttons, and soft paper shadows (a 1–2px offset, no heavy blur).
- One micro-animation: when a book is saved, a small star "sticks" onto each marked card (≤ 300ms). `prefers-reduced-motion` turns it off.

---

## 5. UX decisions and rationale

| # | Decision | Why |
|---|---|---|
| 5.1 | **The selection grid is the class grid itself** (same positions, it just switches into "selection mode") | She already knows where each child is on the screen. A separate checklist would make her search again, so muscle memory saves seconds. |
| 5.2 | **"Continue with «last book»" chip first** in the book picker | The class reads the same book for days. The commonest case becomes a single tap, with no typing on a tablet keyboard. |
| 5.3 | **Autocomplete ignores case and diacritics** ("lisi" matches «Lisi», "carli" matches «Çarli») and blocks near-duplicates | Teachers type quickly on tablets without ë/ç. Duplicate books would split the data and confuse her. |
| 5.4 | **Inline book creation with an optional author** | Adding a book should never interrupt marking. The author can be filled in later from the Books view. |
| 5.5 | **Explicit "Ruaj" in the multi-select flow, but instant save in the child view** | Selecting many children is a batch, and one save gives one clear undo. Adding one book to one child is already a single decision. |
| 5.6 | **"Për t'u kujdesur" panel: collapsed, count only, teacher view only.** It lists pupils with *no new book in the last 15 days* (including those with none yet), with neutral wording ("Pa libër të ri prej 15 ditësh", "No new book for 15 days") | It helps her notice who needs encouragement. It is collapsed so that if the teacher view is accidentally projected, no names are exposed. The wording describes the situation, not the child. |
| 5.7 | **Class mode never ranks**: no names, only the shared total. *Updated at the client's request:* her own class grid can be sorted **"Më shumë libra" (default) or "A–Zh"**, since only she sees that view. Quick marking keeps the same order so every child stays in the same place | The shared goal ("we read 87") builds group identity in front of the children. The client confirmed the teacher view is never shown to the class, and she wants to see at a glance who reads most and least. |
| 5.8 | **No confirmation dialogs: every action gives an 8-second toast with "Zhbëj"** (Ctrl+Z also works on laptop, with history of the last 20 actions in the session) | Dialogs slow the 99% case down to protect against the 1%. Undo protects her just as well and is faster. |
| 5.9 | **Removals happen only in the child or book views**, never in quick-marking mode (already-read pupils are locked there) | It prevents the most likely accident: tapping a child who had already read the book and silently unmarking them. |
| 5.10 | **Paste many names at once** when adding pupils | Setting up 28 pupils one by one would take minutes. Pasting from the school register takes seconds. |
| 5.11 | **Initials + colour avatars**, no photos | They're fast to scan, there are no privacy issues with children's images, and the initials still work for colour-blind users. |
| 5.12 | **Touch targets ≥ 48px** (above the 44px minimum), primary actions in the thumb zone (bottom on mobile) | She uses it with one hand, standing, often in a hurry. |
| 5.13 | **Reading date stored automatically** (today), not asked for | It costs her nothing and powers "this month", the 15-day encouragement hint, and the shelf order. |
| 5.14 | **Backup export/import** in Settings | The data now lives on the server, but a file she keeps herself still protects a whole year's work (and moves it to another server). |
| 5.15 | **Demo data behind an explicit button, with a persistent banner** | It makes previewing possible without mixing fake pupils into her real class, and the way out ("Fillo me klasën time") is always visible. |
| 5.16 | **Plain Albanian, polite form, teacher-to-teacher tone** ("Mirë se erdhët, mësuese!") with correct singular and plural (1 libër / 2 libra) | It must feel made for her. Grammatical slips look careless in a school tool. |
| 5.17 | **The book field gets focus automatically only on devices with a mouse**, not on touch screens | On a tablet, auto-focus would pop up the keyboard and cover the "Continue with…" chip, which is the most common choice. |
| 5.18 | **Child view: up to 3 one-tap chips for the class's most recent books** that the child doesn't have yet, under the "Shto libër" field. No bottom bar on this screen | A child usually brings back the book the class is reading, so one tap with no keyboard is enough. The field is the only main action here, so a class-wide button would only compete with it. |
| 5.19 | **The parent report shows only the child's own reading**: no class average, no rank, no comparison with classmates. "All reports" are in A–Zh order | Parents compare children quickly. Numbers about other children would turn an encouraging note into a league table. |
| 5.20 | **Returning a borrowed book also marks it as read by default** (one tap, with undo); "without reading" is the secondary link. Late books (21+ days) are shown in amber only in the teacher's views, never in class mode | When a child brings a book back it is almost always because they finished it, so the common case is one tap. Lateness is a reminder for the teacher, not something to show the class. |

Accessibility: AA contrast, visible focus rings, `aria-pressed` on selectable cards, an `aria-live` toast, full keyboard use on laptop (arrow keys in the grid, Space or Enter to select a pupil, then the Ruaj button to save), and `lang="sq"`.

---

## 6. Technical approach

- **Plain HTML + CSS + vanilla JavaScript (classic scripts sharing one `Lex` namespace), no build step and no framework.** Classic scripts were chosen when the app ran from `file://`; the page is now served by the API at `http://localhost:3000` (see [SPEC-API.md](SPEC-API.md) and [README.md](README.md)).
  *Why*: the app is small (3 views, about 3 entities). With no build step it opens straight from a folder or any static host and stays maintainable by anyone, with no dependencies to rot.
- **Structure**: `index.html`, `css/styles.css`, `js/i18n.js` (all Albanian strings and plurals), `js/store.js` (state, saving through the API, undo), `js/ui.js` (toast, sheet, icons, avatars), `js/app.js` (router and views).
- **State**: one in-memory object, loaded from `GET /api/state` when the page opens. Each action updates it at once and then sends the same change to the API; requests run in order, and if the server refuses one the page reloads the saved data and shows a warning. Undo keeps **snapshots** of the state before each action and sends the snapshot back with `PUT /api/state`. The sample class comes from the server (`POST /api/state/demo`). `localStorage` keeps only per-device view preferences (sort order). The server asks for the teacher password first (Flow K). The session lives in an `HttpOnly` cookie that the browser sends by itself; the JavaScript never sees the token or stores the password.
- **Data model**
  ```
  pupils: [{ id, name, colorIndex, createdAt }]
  books:  [{ id, title, author?, createdAt }]
  reads:  [{ pupilId, bookId, date }]          // unique pair
  settings: { className: "3B", goal: 150, isDemo: false, lastBookId }
  ```
- **Out of scope for now**: offline use (the client confirmed that needing the server is fine) and a PWA.

---

## 7. Build plan (after approval)

1. **Skeleton + store**: data model, persistence, undo stack, toast, design tokens.
2. **Class view + quick marking (Flow A)**: grid, book picker with autocomplete/inline creation, selection mode, save, undo.
3. **First-use screen + demo data + bulk add pupils.**
4. **Child view (Flow B)**: shelf, add/remove book, rename/remove pupil.
5. **Books view (Flows C, E)**: list, detail, rename/delete.
6. **Class mode** + goal setting.
7. **Encouragement panel, settings (backup), keyboard and accessibility pass, responsive polish.**
8. *(Optional)* PWA/offline.

---

## 8. Decisions confirmed by the client
1. App name: **"Lexojmë!"**
2. Encouragement: **no new book in 15 days** (the only rule).
3. Default class goal: **150 books** (editable in Settings).
4. Cards show the pupil's **full name**.
