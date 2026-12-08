// Photographs the framework's chat sample for the site: a look-up, and an action waiting for Confirm.
//   In the framework repository: PORT=3977 npm run serve      (scripted, no key; nothing is sent)
//   Here:                        node scripts/shots-chat.mjs [http://localhost:3977]
// Needs Google Chrome and Node 22 or newer.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pub = fileURLToPath(new URL('../public/', import.meta.url));
const base = process.argv[2] ?? 'http://localhost:3977';
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'shots-'))}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((r) => { let b = ''; proc.stderr.on('data', (d) => { b += d; const m = /ws:\/\/\S+/.exec(b); if (m) r(m[0]); }); });
const page = (await (await fetch(`http://127.0.0.1:${new URL(wsUrl).port}/json`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d); waiting.delete(d.id); };
const cmd = (method, params = {}) => new Promise((r) => { waiting.set(++id, (d) => r(d.result ?? d)); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => (await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 760, height: 1100, deviceScaleFactor: 2, mobile: false });
await cmd('Page.navigate', { url: base });
await wait(1500);
await run(`(()=>{const s=document.getElementById('user');s.value='u_alice';s.dispatchEvent(new Event('change'));document.getElementById('intro')?.remove();document.getElementById('chips')?.remove()})()`);
await wait(600);
const ask = async (q) => { await run(`(()=>{document.getElementById('q').value=${JSON.stringify(q)};document.getElementById('form').requestSubmit()})()`); await wait(2500); };
await ask('What is the status of order 15?');
await ask('Send the receipt for order 15');
// The scripted stand-in's text for a look-up is its query, not an answer, and its cost is not a measurement: leave them out.
await run(`document.querySelectorAll('.msg.bot details, .msg.bot .meta').forEach((d)=>d.remove()); document.querySelector('.msg.bot .bubble')?.remove(); document.activeElement?.blur()`);
await wait(400);

// From the n-th question to the answer after it.
async function shot(name, n) {
  const b = await run(`(()=>{const u=[...document.querySelectorAll('.msg.user')][${n}],a=u.nextElementSibling;const r1=u.getBoundingClientRect(),r2=a.getBoundingClientRect(),w=document.getElementById('wrap').getBoundingClientRect();return {x:w.x,y:r1.y,width:w.width,height:r2.bottom-r1.y}})()`);
  const pad = 12;
  const clip = { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.width + 2 * pad, height: b.height + 2 * pad, scale: 0.75 };
  const { data } = await cmd('Page.captureScreenshot', { format: 'webp', quality: 82, clip });
  const buf = Buffer.from(data, 'base64');
  writeFileSync(join(pub, 'img', name), buf);
  console.log(name, `${Math.round(clip.width)}x${Math.round(clip.height)}`, `${Math.round(buf.length / 1024)} KB`);
}
// The hero: the whole chat at desktop size, from the top.
await cmd('Emulation.setDeviceMetricsOverride', { width: 900, height: 500, deviceScaleFactor: 2, mobile: false });
await run('window.scrollTo(0, 0)');
await wait(600);
{
  const { data } = await cmd('Page.captureScreenshot', { format: 'webp', quality: 82, clip: { x: 0, y: 0, width: 900, height: 500, scale: 1 } });
  const buf = Buffer.from(data, 'base64');
  writeFileSync(join(pub, 'img', 'hero-chat.webp'), buf);
  console.log('hero-chat.webp 900x500', `${Math.round(buf.length / 1024)} KB`);
}
await cmd('Emulation.setDeviceMetricsOverride', { width: 760, height: 1100, deviceScaleFactor: 2, mobile: false });
await wait(600);
await shot('find.webp', 0);
await shot('act.webp', 1);
ws.close(); proc.kill(); process.exit(0);
