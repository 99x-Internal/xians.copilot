// Keeps the site short, linked and light: node scripts/check-site.mjs
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const pub = fileURLToPath(new URL('../public/', import.meta.url));
const LIMIT = { 'index.html': 550, 'compare.html': 600, 'trust.html': 600, 'technical.html': 700 };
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
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('Site checked: length, links, images, weight.');
