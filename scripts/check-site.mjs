// Site checks: plain asserts over the five pages and the shared motion layer. Run: npm test
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const PAGES = ['index.html', 'founder-story.html', 'pillars.html', 'the-journal.html', 'shop.html'];
const START = '/* aae-motion:start */';
const END = '/* aae-motion:end */';

const read = (page) => readFileSync(page, 'utf8').replace(/data:[^"')\s]+/g, 'DATAURI');
const count = (s, sub) => s.split(sub).length - 1;
const block = (html, n) => {
  let at = -1;
  for (let i = 0; i <= n; i++) at = html.indexOf(START, at + 1);
  return html.slice(at + START.length, html.indexOf(END, at)).trim();
};
const css = readFileSync('src/motion.css', 'utf8');
const js = readFileSync('src/motion.js', 'utf8');

// Rules of a stylesheet as [selector, body, insideReducedMotion]; nested at-rules flattened.
function rules(sheet) {
  const out = [];
  const src = sheet.replace(/\/\*[\s\S]*?\*\//g, '');
  (function walk(text, reduced, hover) {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf('{', i);
      if (open < 0) break;
      const head = text.slice(i, open).trim();
      let depth = 1, j = open + 1;
      while (depth && j < text.length) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; j++; }
      const body = text.slice(open + 1, j - 1);
      if (head.startsWith('@media') || head.startsWith('@supports')) {
        walk(body, reduced || /prefers-reduced-motion:\s*reduce/.test(head), hover || /hover:\s*hover/.test(head));
      } else if (!head.startsWith('@keyframes')) {
        out.push({ sel: head, body, reduced, hover });
      }
      i = j;
    }
  })(src, false, false);
  return out;
}
const motionRules = rules(css);

const checks = [];
const check = (name, fn) => checks.push([name, fn]);

// ---- Task 1: shared layer is synced into every page
for (const page of PAGES) {
  check(`${page}: two marker blocks`, () => assert.equal(count(read(page), START), 2));
  check(`${page}: marker blocks match src exactly`, () => {
    const html = read(page);
    assert.equal(block(html, 0), css.trim());
    assert.equal(block(html, 1), js.trim());
  });
}
check('every animation in src/motion.css has a reduced-motion override', () => {
  const reducedSel = motionRules.filter((r) => r.reduced).map((r) => r.sel).join(',');
  const blanket = reducedSel.includes('.aae-root *');
  for (const r of motionRules.filter((r) => !r.reduced && /(^|;|\s)(animation|transition)\s*:/.test(r.body))) {
    assert.ok(blanket || reducedSel.includes(r.sel), `no reduced-motion override for ${r.sel}`);
  }
});

// ---- Task 2: floor fixes
for (const page of PAGES) {
  check(`${page}: zoom allowed`, () => assert.ok(!read(page).includes('maximum-scale')));
  check(`${page}: fade-up hidden only under .js-motion`, () => {
    const pageCss = read(page).split('</style>')[0];
    for (const r of rules(pageCss).filter((r) => !r.reduced && /\.fade-up(?![.\w-])/.test(r.sel))) {
      if (/opacity:\s*0(?![.\d])/.test(r.body)) assert.ok(r.sel.includes('.js-motion'), `ungated: ${r.sel}`);
    }
  });
  check(`${page}: email input labelled`, () => assert.match(read(page), /<label[^>]+for="aaeEmailInput"/));
  check(`${page}: email input keeps its focus outline`, () => {
    const input = rules(read(page).split('</style>')[0]).find((r) => r.sel.includes('input[type="email"]') && !r.reduced);
    assert.ok(!/outline:\s*none/.test(input.body));
  });
  check(`${page}: menu toggle exposes its state`, () => {
    const tag = read(page).match(/<button[^>]*id="navToggle"[^>]*>/)[0];
    assert.ok(tag.includes('aria-expanded="false"') && tag.includes('aria-controls="navMobilePanel"'), tag);
  });
}
check('focus ring exists', () => assert.ok(motionRules.some((r) => r.sel.includes(':focus-visible') && /outline:/.test(r.body))));
check('js-motion is set by the motion layer', () => assert.match(js, /classList\.add\('js-motion'\)/));
check('observer unobserves after reveal', () => assert.match(js, /unobserve\(/));
check('menu closes on Escape', () => assert.match(js, /'Escape'/));

// ---- Task 3: gold thread + page transitions
check('page transitions on', () => assert.match(css, /@view-transition\s*{\s*navigation:\s*auto;?\s*}/));
check('thread styled', () => assert.ok(motionRules.some((r) => r.sel.includes('.aae-thread'))));
check('thread uses a scroll timeline where supported', () =>
  assert.match(css, /@supports\s*\(animation-timeline:\s*scroll\(\)\)[\s\S]*animation-timeline:\s*scroll\(/));
check('thread has a JS fallback', () => assert.match(js, /aae-thread/) && assert.match(js, /--p/));

// ---- Task 4: hero arrival
check('splitLines defined', () => assert.match(js, /function splitLines\(/));
check('rise-line clips its text', () =>
  assert.ok(motionRules.some((r) => r.sel.includes('.rise-line') && /overflow:\s*hidden|clip-path/.test(r.body))));
check('rise-line has a reduced-motion final state', () =>
  assert.ok(motionRules.some((r) => r.reduced && r.sel.includes('.rise-line') && /transform:\s*none/.test(r.body))));
check('frames draw with clip-path', () =>
  assert.ok(motionRules.some((r) => r.sel.includes('.hero-image-frame::before') && /clip-path/.test(r.body))));

// ---- Task 5: pointer light + button sweeps
check('pointer effects are inside a hover:hover media query', () => {
  const offenders = motionRules.filter((r) => !r.hover && (/:hover/.test(r.sel) || /var\(--m[xy]/.test(r.body)));
  assert.equal(offenders.length, 0, offenders.map((r) => r.sel).join(' | '));
});
check('pillar light exists', () => assert.ok(motionRules.some((r) => r.hover && r.sel.includes('.pillar-card::before') && /--mx/.test(r.body))));
check('buttons sweep', () => assert.ok(motionRules.some((r) => r.sel.includes('.btn-solid::before') && /scaleX\(0\)/.test(r.body))));
check('pointer listener is passive', () => assert.match(js, /'pointermove'[\s\S]{0,400}passive:\s*true/));

// ---- Task 6: become zoom + mobile menu
check('become photo settles on a view timeline', () =>
  assert.match(css, /@supports\s*\(animation-timeline:\s*view\(\)\)[\s\S]*\.become-bg img[\s\S]*animation-timeline:\s*view\(\)/));
check('mobile panel reveals with clip-path', () =>
  assert.ok(motionRules.some((r) => r.sel.includes('.nav-mobile-panel') && /clip-path/.test(r.body))));
check('hamburger morphs to X', () =>
  assert.ok(motionRules.some((r) => r.sel.includes('.mobile-open .nav-toggle span') && /rotate/.test(r.body))));
check('become headline rises on reveal', () => assert.match(js, /\.become-section h2/));

// ---- Final review fixes
check('fade-up timing keeps the pages\' d1-d3 stagger', () => {
  const r = motionRules.find((r) => !r.reduced && r.sel === '.aae-root.js-motion .fade-up');
  assert.ok(!/(^|[;\s])transition\s*:/.test(r.body), 'transition shorthand resets transition-delay');
});
check('late script settles on-screen content before hiding anything', () => {
  const settle = js.indexOf('aae-still');
  assert.ok(settle > 0 && settle < js.indexOf("classList.add('js-motion')"), 'settle step must run before js-motion is added');
  assert.ok(motionRules.some((r) => r.sel.includes('.aae-still') && /animation:\s*none/.test(r.body)));
});

let failed = 0;
for (const [name, fn] of checks) {
  try { fn(); } catch (e) { failed++; console.error(`FAIL ${name}\n  ${e.message.split('\n')[0]}`); }
}
console.log(`${checks.length - failed}/${checks.length} checks passed`);
process.exit(failed ? 1 : 0);
