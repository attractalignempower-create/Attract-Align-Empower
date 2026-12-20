# "Rising" Interaction Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the five-page Attract Align Empower site feel alive and deliberate: one shared motion layer built on the brand's gold line, with the accessibility and honesty problems fixed first.

**Architecture:** Each page is a self-contained WordPress Custom HTML block (inline CSS, inline JS, base64 images), so nothing can depend on an external file at runtime. The shared motion layer lives once in `src/motion.css` and `src/motion.js`. `scripts/sync-motion.mjs` copies both into every page between marker comments, so the pages stay paste-ready and the code is written once. `scripts/check-site.mjs` is the test suite: plain Node asserts over the five HTML files.

**Tech Stack:** Plain HTML/CSS/vanilla JS. Node 18+ for the two scripts (no npm dependencies). CSS scroll-driven animations and cross-document View Transitions as progressive enhancement, IntersectionObserver as the baseline.

**Spec:** This plan's "Interaction thesis" and "Audit" sections below (the request was: unslop the site, add strong interactions, make it look much more powerful).

---

## Interaction thesis (needs your OK before Task 3)

**Everything rises out of stillness, and the gold line is the thread that pulls it up.** Motion is slow to start and soft to land (`cubic-bezier(.22,1,.36,1)`, 700–1100 ms for reveals, 250–350 ms for hovers), never bouncy. The gold line appears everywhere something "arrives": it grows across the top of the page as you read, it draws the frame around the portrait, it underlines a pillar as you approach it, and it draws the star when you join.

Allowed patterns: mask reveals (text rising from behind a clip), line draws (`scaleX`/stroke), slow scale on photography, pointer-following warm light on dark cards, fill sweeps on buttons. Not allowed: bounce, rotation, scale on cards, parallax on text, confetti, cursor followers, anything that runs while the reader is still.

Every animation uses only `transform`, `opacity`, `clip-path` or CSS custom properties, and every one has a `prefers-reduced-motion: reduce` path that shows the final state.

## Audit (unslop-anything review, home page plus spot checks)

Static review of code and a 960px-wide look in the browser pane. Not profiled; dark mode not applicable (site is light only); 200% zoom not checked.

Ranked, blocking issues first:

1. **The email form lies.** On all five pages the submit handler hides the form and says "Welcome. I'm glad you're here." but sends the address nowhere (`// TODO: Connect to email provider`). Every signup so far is lost. *Ask first: which provider (Mailchimp, ConvertKit, Flodesk, WordPress plugin)?* Task 7 is blocked on this.
2. **Content blanks out on scroll.** `.fade-up` is `opacity:0` until a script adds `.in-view`; on a fast scroll on a phone whole screens are empty (seen on index), and if the script fails, every section stays invisible. Fixed in Task 2.
3. **Zoom disabled.** `maximum-scale=1.0` in the viewport on every page. Fixed in Task 2.
4. **No keyboard focus anywhere.** Hover states on every link and button, no `:focus-visible` style, and `outline: none` on the email input. Fixed in Task 2.
5. **Email input has no label** (placeholder only); menu button has no `aria-expanded` and does not close on Escape. Fixed in Task 2.
6. **Mobile gold line misaligned.** Under 768px the copy is centered but `.gold-line` stays left: the mobile rule `.gold-line { margin-left:auto }` loses to `.aae-root .gold-line`. Fixed in Task 2.

Accepted as brand, not to be changed: the tracked-capital eyebrows, the gold italic phrase in headlines, "Rebuild. Rise. Become.", and the founder's em dashes. The detector flags them as generated-looking; here they are the brand voice.

## Global Constraints

- Every page must stay a single self-contained file that can be pasted into a WordPress Custom HTML block. No `<link>` or `<script src>` to local files.
- No npm dependencies, no animation library. Node scripts use only `node:fs`, `node:path`, `node:assert`.
- Never read or rewrite the base64 image data. Edit by unique text anchors or by the marker blocks only.
- Do not change copy, links, IDs (`aaeNav`, `navToggle`, `navMobilePanel`, `aaeSignupForm`, `aaeEmailInput`, `aaeSignupSuccess`, `join-form`, `notify`, `attract`, `align`, `empower`), or page structure, except where a task says so.
- Animate only `transform`, `opacity`, `clip-path`, `filter: blur` (≤ 8px, once) and custom properties.
- Every motion rule has a `@media (prefers-reduced-motion: reduce)` override that shows the end state.
- Hover-only effects sit inside `@media (hover: hover) and (pointer: fine)`.
- `main` auto-deploys to the live site and the current account cannot push to it: work on branch `feat/rising-interactions`, open a PR.
- Shared easing token: `--ease-rise: cubic-bezier(.22,1,.36,1)`.

## Review Focus

1. **Script fails or loads late (WordPress optimisers defer inline JS).** Every section must still be visible. Pinned by Task 2 test `fade-up hidden only under .js-motion`.
2. **Reduced motion on.** Nothing moves, nothing is hidden. Pinned by Task 1 test `every animation in src/motion.css has a reduced-motion override`.
3. **Touch devices.** The pillar spotlight and button sweep must not stick after a tap. Pinned by Task 5 test `pointer effects are inside a hover:hover media query`.
4. **Sync drift.** Someone edits a page's marker block by hand; the next sync silently overwrites it. Pinned by Task 1 test `marker blocks match src exactly` (the check fails instead of the change vanishing).
5. **Fast scroll to the footer then back up.** Reveals must not replay or leave elements half-shown. Pinned by Task 2 test `observer unobserves after reveal`.

---

## File Structure

- Create `src/motion.css`: all new interaction CSS (progress thread, mask reveals, frame draw, button sweep, pillar light, become zoom, nav reveal, focus ring).
- Create `src/motion.js`: one IIFE; reveal observer, headline splitter, pillar pointer tracking, scroll-progress fallback, nav a11y.
- Create `scripts/sync-motion.mjs`: writes `src/motion.css` and `src/motion.js` into each page between markers.
- Create `scripts/check-site.mjs`: the test suite.
- Modify `package.json`: `"test": "node scripts/check-site.mjs"`, `"sync": "node scripts/sync-motion.mjs"`.
- Modify all five pages: `index.html`, `founder-story.html`, `pillars.html`, `the-journal.html`, `shop.html`.

Marker blocks (inserted once by Task 1, at the end of each page's `<style>` and right before `</script>` closes the page's IIFE-hosting script tag):

```
/* aae-motion:start */ … /* aae-motion:end */        (inside the existing <style>, last thing before </style>)
<script>/* aae-motion:start */ … /* aae-motion:end */</script>   (new tag, directly after the page's existing </script>)
```

---

### Task 1: Sync tooling and test harness

**Files:**
- Create: `scripts/sync-motion.mjs`, `scripts/check-site.mjs`, `src/motion.css`, `src/motion.js`
- Modify: `package.json`, all five pages (insert empty marker blocks)

**Interfaces:**
- Produces: `npm run sync` (idempotent; exit 0), `npm test` (exit 1 with the failing assertion's message on any failure). Each script declares its own `PAGES = ['index.html','founder-story.html','pillars.html','the-journal.html','shop.html']`.
- Produces: helper in `check-site.mjs`: `read(page): string` returns the file with every `data:[^"')\s]+` replaced by `DATAURI` (keeps assertion output readable).

- [ ] **Step 1: Write the failing tests in `scripts/check-site.mjs`**

```js
// for each page:
assert.equal(count(html, '/* aae-motion:start */'), 2, `${page}: two marker blocks`);
assert.ok(cssBlock(html) === readFileSync('src/motion.css','utf8').trim(), `${page}: marker blocks match src exactly`);
assert.ok(jsBlock(html)  === readFileSync('src/motion.js','utf8').trim(),  `${page}: marker blocks match src exactly`);
// once, over src/motion.css:
// every selector that sets animation/transition outside a reduced-motion block is also named inside
// @media (prefers-reduced-motion: reduce) → message: 'every animation in src/motion.css has a reduced-motion override'
```

- [ ] **Step 2:** `node scripts/check-site.mjs` → FAIL `index.html: two marker blocks`.
- [ ] **Step 3: Implement `scripts/sync-motion.mjs`.** If a page has no markers, insert them (CSS block before the first `</style>`, JS `<script>` after the last `</script>`); otherwise replace the text between each `start`/`end` pair. Write with the original line endings. Seed `src/motion.css` with `.aae-root { --ease-rise: cubic-bezier(.22,1,.36,1); }` and `src/motion.js` with an empty IIFE.
- [ ] **Step 4:** `npm run sync && npm test` → PASS. Run `npm run sync` a second time and `git diff --stat` shows no further change.
- [ ] **Step 5:** Commit `chore: shared motion layer sync + site checks`.

### Task 2: Floor fixes (honest visibility, zoom, focus, labels, menu)

**Files:** Modify all five pages (existing `<style>`, nav markup, signup markup); `src/motion.css`, `src/motion.js`; `scripts/check-site.mjs`.

**Interfaces:**
- Produces: class `js-motion` on `#aae-top`, added as the first statement of `src/motion.js`. Later tasks gate every "hidden before reveal" state on `.aae-root.js-motion`.
- Produces: `reveal(el)` inside `motion.js`: adds `in-view` to `el` and `revealed` to any `.gold-line` inside it.

- [ ] **Step 1: Failing tests** (per page):
  - `!html.includes('maximum-scale')` — "zoom allowed"
  - existing `<style>` has no rule `.aae-root .fade-up {` with `opacity: 0` outside `.js-motion` — "fade-up hidden only under .js-motion"
  - `src/motion.css` contains `:focus-visible` — "focus ring exists"
  - `/<label[^>]+for="aaeEmailInput"/` — "email input labelled"
  - `id="navToggle"` tag contains `aria-expanded="false"` and `aria-controls="navMobilePanel"`
  - `src/motion.js` contains `unobserve` — "observer unobserves after reveal"
- [ ] **Step 2:** `npm test` → FAIL on "zoom allowed".
- [ ] **Step 3: Implement.**
  - Viewport meta becomes `width=device-width, initial-scale=1.0` on all pages.
  - In each page's style, `.aae-root .fade-up { opacity:0; transform… }` becomes `.aae-root.js-motion .fade-up { … }` (same for `.in-view`). The pages' own observer stays; `motion.js` adds `js-motion` and its own observer that calls `reveal()` then `unobserve()`, with `threshold: 0.08` and `rootMargin: '0px 0px -8% 0px'`, and on load reveals everything already above the fold.
  - Focus ring in `motion.css`: `.aae-root :focus-visible { outline: 1.5px solid var(--gold); outline-offset: 4px; }`, input variant offset `2px`. Remove `outline: none` from `.signup-form input[type="email"]` in every page.
  - Add `<label for="aaeEmailInput" class="sr-only">Email address</label>` before each email input; `.sr-only` lives in `motion.css`.
  - Nav toggle: add `aria-expanded="false" aria-controls="navMobilePanel"`; `motion.js` keeps `aria-expanded` in sync with `.mobile-open` (MutationObserver on `#aaeNav` class) and closes on `Escape`, returning focus to the toggle.
  - Mobile gold line: `@media (max-width:768px){ .aae-root .aae-section .wrap .gold-line, .aae-root .become-content .gold-line { margin-left:auto; margin-right:auto; } }` in `motion.css`.
- [ ] **Step 4:** `npm run sync && npm test` → PASS. In the browser pane, disable JS (or delete the motion script tag in a scratch copy) and confirm every section of `index.html` is visible.
- [ ] **Step 5:** Commit `fix: content visible without JS, zoom, focus ring, labels, menu a11y`.

### Task 3: The gold thread (reading progress + page transitions)

**Files:** `src/motion.css`, `src/motion.js`, `scripts/check-site.mjs`.

**Interfaces:** Produces element `<div class="aae-thread" aria-hidden="true">` created by `motion.js` and appended to `#aaeNav`.

- [ ] **Step 1: Failing tests:** `motion.css` contains `@view-transition { navigation: auto; }`; contains `.aae-thread`; contains `animation-timeline: scroll(` inside `@supports (animation-timeline: scroll())`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implement.** `.aae-thread`: absolute, bottom of nav, `height:1.5px`, `background: var(--gold)`, `transform-origin:left`, `transform:scaleX(var(--p,0))`. With scroll-timeline support, a keyframe `scaleX(0)→scaleX(1)` on `animation-timeline: scroll(root)`; without it, `motion.js` sets `--p` in a passive scroll listener throttled with `requestAnimationFrame`. View transition: `::view-transition-old(root)` fades out 280 ms, `::view-transition-new(root)` fades in and rises 12px over 520 ms with `--ease-rise`; give the nav `view-transition-name: aae-nav` so it stays put between pages. Reduced motion: thread still shows progress (it is information, not decoration), view transitions disabled.
- [ ] **Step 4:** `npm run sync && npm test` → PASS. In the browser: scroll index top to bottom, thread goes 0 → full width; click "Pillars", nav holds still while the page rises in.
- [ ] **Step 5:** Commit `feat: gold reading thread and page transitions`.

### Task 4: Hero arrival (headline mask rise, frame draw)

**Files:** `src/motion.css`, `src/motion.js`, `scripts/check-site.mjs`.

**Interfaces:** Produces `splitLines(h1: HTMLElement): void` in `motion.js`: splits `h1` on `<br>` into `<span class="rise-line"><span>…</span></span>`, preserving inner markup such as `<em>`, sets `--i` (line index) on each, and sets `aria-label` on the `h1` to its original `textContent` with each child span `aria-hidden="true"`. Runs on `.aae-hero h1` and `.page-hero h1`.

- [ ] **Step 1: Failing tests:** `motion.js` defines `splitLines`; `motion.css` contains `.rise-line` with `overflow: hidden` (or `clip-path`) and a reduced-motion override.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implement.** Each inner line span starts `translateY(105%)` and rises to 0 over 1000 ms, `transition-delay: calc(var(--i) * 110ms + 150ms)`, triggered by adding `is-risen` to the `h1` on the next animation frame. On `index.html` the `<em>` lines are the last ones and land last by construction. Hero frame (`.hero-image-frame`, `.founder-portrait .frame`, `.journal-image`): replace the static border's appearance with four `::before`/`::after` gold lines (two per pseudo element using `border-top`/`border-left` and `border-bottom`/`border-right`) that scale in from opposite corners over 1100 ms when the element is revealed; the photo inside goes from `scale(1.06)` and `filter: blur(6px)` to sharp over 1200 ms. The existing border stays as the no-JS/reduced-motion state.
- [ ] **Step 4:** `npm run sync && npm test` → PASS. Reload each page in the browser pane at 1280 and 375 wide: the headline rises line by line, screen reader text (via `read_page`) reads the whole headline once.
- [ ] **Step 5:** Commit `feat: hero headline rise and gold frame draw`.

### Task 5: Pointer light on pillars, sweep on buttons

**Files:** `src/motion.css`, `src/motion.js`, `scripts/check-site.mjs`.

**Interfaces:** Consumes `.pillar-card`, `.shop-card`, `.btn-solid`, `.btn-outline`, `.nav-cta`, `.card-cta`, `.signup-form button`. Produces custom properties `--mx`, `--my` (px, relative to the card) set by `motion.js` on `pointermove`.

- [ ] **Step 1: Failing tests:** every rule in `motion.css` that uses `--mx` or `:hover` sits inside `@media (hover: hover) and (pointer: fine)` — "pointer effects are inside a hover:hover media query"; `motion.js` listens with `{ passive: true }`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implement.**
  - Pillar cards (dark): `::before` radial gradient `rgba(201,169,110,.16)` 280px at `var(--mx) var(--my)`, `opacity 0→1` on hover. While one card is hovered, siblings drop to `opacity:.55` (`.pillars-grid:has(.pillar-card:hover) .pillar-card:not(:hover)`), the hovered card's `h3` gets a gold underline drawn with `scaleX` 0→1 in 450 ms, and its theme words rise in with 40 ms stagger. Same light on `.shop-card` at `.10` alpha on its light background.
  - Buttons: `.btn-solid` gets a gold `::before` that sweeps from `scaleX(0)` left to `scaleX(1)` in 350 ms behind the label, and the label turns charcoal as it sweeps (charcoal `#2C2B29` on gold `#C9A96E` is about 6.5:1). This replaces the flat background swap. `.btn-outline`, `.nav-cta`, `.card-cta` sweep charcoal the same way. Remove the `translateY(-1px)` lift.
  - Focus-visible gets the same end state as hover for buttons.
- [ ] **Step 4:** `npm run sync && npm test` → PASS. Browser at 1280: light follows the pointer on index pillars and pillars.html; at 375 (touch emulation) nothing sticks after a tap.
- [ ] **Step 5:** Commit `feat: pillar light and button sweeps`.

### Task 6: Become section and mobile menu

**Files:** `src/motion.css`, `src/motion.js`, `scripts/check-site.mjs`.

- [ ] **Step 1: Failing tests:** `motion.css` has `.become-bg img` with `animation-timeline: view()` inside `@supports`; `.nav-mobile-panel` uses `clip-path`; `.nav-toggle span` has a transform for `.mobile-open`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implement.**
  - `.become-bg img` scales `1.14 → 1` across its view range (`animation-range: entry 0% exit 100%`); unsupported browsers keep the static image. The headline in `.become-content h2` uses `splitLines` from Task 4, triggered by reveal instead of load.
  - Mobile panel: always `display:flex` under 1080px but `clip-path: inset(0 0 100% 0)` and `visibility:hidden`; `.mobile-open` animates to `inset(0)` over 450 ms, links rise with 50 ms stagger. Hamburger: the three spans become an X (top/bottom rotate ±45°, middle `scaleX(0)`) in 300 ms.
- [ ] **Step 4:** `npm run sync && npm test` → PASS. Browser at 375: menu opens and closes by tap and by Escape, focus stays in reach, Tab order unchanged.
- [ ] **Step 5:** Commit `feat: become zoom and mobile menu reveal`.

### Task 7: Signup that actually signs people up (BLOCKED on your answer)

**Files:** each page's existing signup handler; `src/motion.css` for states.

Decision needed: the provider and its form action URL or embed. Until then this task is not started, and the plan leaves the current handler untouched.

- [ ] **Step 1: Failing test:** no page contains `TODO: Connect to email provider`; each form has an `action` or the handler calls `fetch(` to the chosen endpoint.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implement** submit → button shows a thin gold progress line (`busy` state, button disabled, `aria-busy`) → on success the form fades and a gold star (the existing ✶) draws in with the success text; on failure the form stays, a message in `role="alert"` says the address was not saved and to try again. The success message only shows after the provider confirms.
- [ ] **Step 4:** `npm test` → PASS, then one real test signup with an address you own, confirmed in the provider's dashboard.
- [ ] **Step 5:** Commit `feat: connect signup to <provider> with loading and error states`.

### Task 8: Verify and ship

- [ ] `node ~/.claude/skills/unslop-anything/scripts/record.js index.html founder-story.html pillars.html the-journal.html shop.html` before Task 2 (run once, early), and `record.js --check` now → exit 0 (no link, form field, ID or handler lost).
- [ ] Detector rerun with `--platform web` on slimmed copies: `zoom-disabled`, `focus-removed`, `placeholder-label`, `hidden-at-rest` gone.
- [ ] Browser pane screenshots of every page at 375, 768, 1280, 1920; then with reduced motion emulated; then keyboard-only pass through nav, buttons and form.
- [ ] Fresh-eyes check: a subagent gets only the after screenshots and one line ("site for a women's rebuilding movement") and reports what reads as generic.
- [ ] Push `feat/rising-interactions`, open a PR against `main` (main deploys live; merge is your call).
