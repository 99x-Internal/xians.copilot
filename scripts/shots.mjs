// Photographs the real demo for the site: node scripts/shots.mjs   (needs Google Chrome, and Node 22 or newer)
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const pub = fileURLToPath(new URL('../public/', import.meta.url));
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const server = createServer((q, r) => {
  let f = normalize(join(pub, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
  if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(pub) || !existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', types[extname(f)] ?? 'application/octet-stream');
  createReadStream(f).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'shots-'))}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((r) => { let b = ''; proc.stderr.on('data', (d) => { b += d; const m = /ws:\/\/\S+/.exec(b); if (m) r(m[0]); }); });
const port = new URL(wsUrl).port;
const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d); waiting.delete(d.id); };
const cmd = (method, params = {}) => new Promise((r) => { waiting.set(++id, (d) => r(d.result ?? d)); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => (await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await cmd('Page.enable');
async function open(user, questions, width, height) {
  await cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false });
  await cmd('Page.navigate', { url: `${base}/demo/?user=${user}${questions.map((q) => `&ask=${encodeURIComponent(q)}`).join('')}` });
  await wait(2500 + 1800 * questions.length);
  await run(`document.querySelectorAll('.demo-banner, .msg.intro').forEach(e=>e.remove()); document.activeElement?.blur(); document.querySelectorAll('.flash').forEach(e=>e.classList.remove('flash')); window.dispatchEvent(new Event('resize'))`);
  await wait(900);
}
async function shot(name, selector, pad = 0, format = 'webp') {
  const b = selector === 'chat' ? await run(`(()=>{const m=[...document.querySelectorAll('.msg')],a=m[0].getBoundingClientRect(),z=m.at(-1).getBoundingClientRect(),c=document.querySelector('.msgs').getBoundingClientRect();return {x:c.x+4,y:a.y,width:c.width-8,height:Math.min(z.bottom-a.y,300)}})()`) : selector ? await run(`(()=>{const e=${selector};e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()`) : await run('({x:0,y:0,width:innerWidth,height:innerHeight})');
  const clip = { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.width + 2 * pad, height: b.height + 2 * pad, scale: format === 'png' ? 0.5 : 0.75 };
  const { data } = await cmd('Page.captureScreenshot', { format, ...(format === 'png' ? {} : { quality: 82 }), clip });
  const buf = Buffer.from(data, 'base64');
  writeFileSync(join(pub, 'img', name), buf);
  console.log(name, `${Math.round(clip.width)}x${Math.round(clip.height)}`, `${Math.round(buf.length / 1024)} KB`);
}
const Q = 'Why is revenue lower than last year?';
await open('u_maya', [Q], 1280, 820);
await run(`document.getElementById('toggle-report').click()`);
await run(`document.querySelector('.canvas .panel .icon-btn').click()`);
await wait(1200);
await shot('hero.webp', null);
await shot('og.png', null, 0, 'png');
await open('u_maya', [Q], 1280, 1500);
await run(`document.querySelector('.canvas .panel details.src').remove()`);
await run(`document.querySelector('.canvas .panel .icon-btn').click()`);
await wait(1000);
await shot('chart.webp', `document.querySelector('.canvas .panel')`);
await open('u_ava', ['Why is gross profit below budget?'], 1280, 820);
await shot('refused.webp', 'chat', 8);
await open('u_maya', [Q], 1280, 820);
await shot('answer.webp', 'chat', 8);
ws.close(); proc.kill(); server.close(); process.exit(0);
