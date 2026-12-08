// Keeps the site short, linked and light: node scripts/check-site.mjs
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const pub = fileURLToPath(new URL('../public/', import.meta.url));
const LIMIT = { 'index.html': 550, 'compare.html': 600, 'trust.html': 600, 'technical.html': 700, 'working-with-99x.html': 700 };
const bad = [];
for (const f of readdirSync(pub).filter((x) => x.endsWith('.html'))) {
  const s = readFileSync(join(pub, f), 'utf8');
  const main = s.slice(s.indexOf('<main'), s.indexOf('</main>')).replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '').replace(/<div class="cmp-cards">[\s\S]*?<\/div>/, '').replace(/<div class="flow"[\s\S]*?<div class="grid/, '<div class="grid');
  const words = main.replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, ' ').split(/\s+/).filter((w) => /\w/.test(w)).length;
  console.log(`${f}: ${words} words`);
  if (LIMIT[f] && words > LIMIT[f]) bad.push(`${f}: ${words} words, limit ${LIMIT[f]}`);
  const ids = new Set([...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  if (ids.size !== [...s.matchAll(/\sid="([^"]+)"/g)].length) bad.push(`${f}: an id is used twice`);
  for (const m of s.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const u = m[1];
    if (/^(https?:|mailto:|data:)/.test(u)) continue;
    const [p, h] = u.split('#');
    if (p && p !== './' && !existsSync(join(pub, p))) bad.push(`${f}: ${u} does not exist`);
    if (!p && h && !ids.has(h)) bad.push(`${f}: no #${h}`);
  }
  for (const m of s.matchAll(/<img [^>]*>/g)) if (!/alt="/.test(m[0]) || !/width="/.test(m[0])) bad.push(`${f}: an image without alt text or size`);
  if ([...s.matchAll(/<h1/g)].length !== 1) bad.push(`${f}: needs exactly one h1`);
  for (const t of ['og:title', 'og:image', 'name="description"']) if (!s.includes(t)) bad.push(`${f}: no ${t}`);
  const kb = [...new Set([...s.matchAll(/src="(img\/[^"]+)"/g)].map((m) => m[1]).concat([f, 'site.css']))].reduce((n, x) => n + statSync(join(pub, x)).size, 0) / 1024;
  if (kb > 600) bad.push(`${f}: ${Math.round(kb)} KB, limit 600`);
}
// The documentation, an MkDocs site built in the framework repository (npm run docs:sync): every link and heading it
// points to exists, and each page has one h1 and a description. MkDocs checks the same when it builds; this catches a
// copy that went wrong.
const docs = join(pub, 'docs');
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : n.endsWith('.html') ? [join(d, n)] : []));
if (existsSync(docs)) {
  const pages = walk(docs).filter((f) => !f.endsWith('404.html'));
  const idsOf = new Map(pages.map((f) => [f, new Set([...readFileSync(f, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
  for (const f of pages) {
    const s = readFileSync(f, 'utf8');
    const name = f.slice(pub.length);
    for (const m of s.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|data:|javascript:)/.test(m[1])) continue;
      const [p, h] = m[1].split('?')[0].split('#');
      const target = p ? join(dirname(f), p) : f;
      const file = existsSync(target) && statSync(target).isDirectory() ? join(target, 'index.html') : target;
      if (!existsSync(file)) bad.push(`${name}: ${m[1]} does not exist`);
      else if (h && file.endsWith('.html') && !(idsOf.get(file) ?? new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]))).has(h)) bad.push(`${name}: no #${h} in ${m[1]}`);
    }
    if ([...s.matchAll(/<h1/g)].length !== 1) bad.push(`${name}: needs exactly one h1`);
    if (!s.includes('name="description"')) bad.push(`${name}: no description`);
  }
  console.log(`docs: ${pages.length} pages`);
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('Site checked: length, links, images, weight, and the docs.');
