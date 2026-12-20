// Copies src/motion.css and src/motion.js into every page between marker comments,
// so each page stays a single paste-ready WordPress Custom HTML block. Run: npm run sync
import { readFileSync, writeFileSync } from 'node:fs';

const PAGES = ['index.html', 'founder-story.html', 'pillars.html', 'the-journal.html', 'shop.html'];
const START = '/* aae-motion:start */';
const END = '/* aae-motion:end */';
const css = readFileSync('src/motion.css', 'utf8').trim();
const js = readFileSync('src/motion.js', 'utf8').trim();
const wrap = (code) => `${START}\n${code}\n${END}`;

for (const page of PAGES) {
  let html = readFileSync(page, 'utf8');
  if (!html.includes(START)) {
    const styleEnd = html.indexOf('</style>');
    const scriptEnd = html.lastIndexOf('</script>');
    if (styleEnd < 0 || scriptEnd < 0) throw new Error(`${page}: no </style> or </script> to anchor on`);
    // insert the later anchor first so the earlier index stays valid
    html = html.slice(0, scriptEnd + 9) + `\n<script>\n${wrap(js)}\n</script>` + html.slice(scriptEnd + 9);
    html = html.slice(0, styleEnd) + `\n${wrap(css)}\n` + html.slice(styleEnd);
  } else {
    const parts = html.split(START);
    if (parts.length !== 3) throw new Error(`${page}: expected 2 marker blocks, found ${parts.length - 1}`);
    const fill = [css, js];
    html = parts[0] + parts.slice(1).map((p, i) => wrap(fill[i]) + p.slice(p.indexOf(END) + END.length)).join('');
  }
  writeFileSync(page, html);
}
console.log(`synced motion layer into ${PAGES.length} pages`);
