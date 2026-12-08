#!/usr/bin/env node
// HexGL driver: zero-dependency static server + headless Chrome/Edge controlled over raw CDP.
// Usage: node .claude/skills/run-hexgl/driver.mjs <command> [args]   (run from the HexGL/ unit dir)
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, createReadStream, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, resolve, normalize } from 'node:path';

const ROOT = resolve(process.cwd());
const STATE = join(tmpdir(), 'hexgl-driver.json');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.json': 'application/json', '.zip': 'application/zip', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.woff': 'font/woff', '.ttf': 'font/ttf' };
const KEYS = { up: [38, 'ArrowUp'], down: [40, 'ArrowDown'], left: [37, 'ArrowLeft'], right: [39, 'ArrowRight'],
  space: [32, ' '], enter: [13, 'Enter'], escape: [27, 'Escape'] };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const CANDIDATES = [
  process.env.CHROME_BIN,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

function serve(port) {
  createServer((req, res) => {
    const p = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^([\\/])+/, '');
    let f = resolve(ROOT, p || 'index.html');
    if (!f.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { res.writeHead(404).end('nf'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' });
    createReadStream(f).pipe(res);
  }).listen(port, '127.0.0.1');
}

const loadState = () => (existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : null);

async function cdpConnect(st) {
  const targets = await (await fetch(`http://127.0.0.1:${st.cdp}/json`)).json();
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, err) => { ws.onopen = ok; ws.onerror = err; });
  let id = 0; const pending = new Map(); const logs = [];
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { const { ok, err } = pending.get(d.id); pending.delete(d.id); d.error ? err(new Error(d.error.message)) : ok(d.result); }
    else if (d.method === 'Runtime.consoleAPICalled') logs.push(`[${d.params.type}] ` + d.params.args.map(a => a.value ?? a.description).join(' '));
    else if (d.method === 'Runtime.exceptionThrown') logs.push('[exception] ' + d.params.exceptionDetails.text + ' ' + (d.params.exceptionDetails.exception?.description || ''));
  };
  const send = (method, params = {}) => new Promise((ok, err) => { const i = ++id; pending.set(i, { ok, err }); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable'); await send('Page.enable');
  return { send, logs, close: () => ws.close() };
}

const evalJs = async (c, expression) => {
  const r = await c.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};

async function mouse(c, x, y) {
  await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}
async function clickSel(c, sel) {
  const pt = await evalJs(c, `(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  if (!pt) throw new Error('selector not found: ' + sel);
  await mouse(c, pt.x, pt.y);
}
async function key(c, name, holdMs = 80) {
  const [code, k] = KEYS[name] || [name.toUpperCase().charCodeAt(0), name];
  const base = { key: k, code: k, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code };
  await c.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  await sleep(holdMs);
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}
async function shot(c, file) {
  const r = await c.send('Page.captureScreenshot', { format: 'png' });
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, Buffer.from(r.data, 'base64'));
  console.log('screenshot ->', resolve(file));
}

async function start(w = 1280, h = 720) {
  if (loadState()) await stop();
  const bin = CANDIDATES.find(existsSync);
  if (!bin) throw new Error('No Chrome/Edge found. Set CHROME_BIN.');
  const port = 8765, cdp = 9333;
  const srv = spawn(process.execPath, [process.argv[1], '_serve', String(port)], { detached: true, stdio: 'ignore', cwd: ROOT });
  srv.unref();
  const profile = join(tmpdir(), 'hexgl-profile-' + Date.now());
  const br = spawn(bin, ['--headless=new', `--remote-debugging-port=${cdp}`, `--user-data-dir=${profile}`, `--window-size=${w},${h}`,
    '--no-first-run', '--no-default-browser-check', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
    '--autoplay-policy=no-user-gesture-required', 'about:blank'], { detached: true, stdio: 'ignore' });
  br.unref();
  writeFileSync(STATE, JSON.stringify({ port, cdp, srvPid: srv.pid, brPid: br.pid, profile }));
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${cdp}/json/version`); break; } catch { await sleep(200); } }
  console.log(`started: server http://127.0.0.1:${port}/  browser=${bin}`);
}

async function stop() {
  const st = loadState(); if (!st) return console.log('not running');
  for (const pid of [st.brPid, st.srvPid]) {
    try { process.platform === 'win32' ? spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' }) : process.kill(pid); } catch {}
  }
  await sleep(800);
  try { rmSync(st.profile, { recursive: true, force: true }); } catch {}
  rmSync(STATE, { force: true });
  console.log('stopped');
}

const [cmd, ...a] = process.argv.slice(2);
if (cmd === '_serve') { serve(+a[0]); }
else if (cmd === 'start') await start(a[0] && +a[0], a[1] && +a[1]);
else if (cmd === 'stop') await stop();
else if (cmd) {
  const st = loadState(); if (!st) { console.error('run `start` first'); process.exit(1); }
  const c = await cdpConnect(st);
  try {
    if (cmd === 'nav') { await c.send('Page.navigate', { url: `http://127.0.0.1:${st.port}/${a[0] || ''}` }); await sleep(+a[1] || 1500); }
    else if (cmd === 'ss') await shot(c, a[0] || 'hexgl-shot.png');
    else if (cmd === 'click') await clickSel(c, a[0]);
    else if (cmd === 'key') await key(c, a[0], +a[1] || 80);
    else if (cmd === 'eval') console.log(JSON.stringify(await evalJs(c, a.join(' ')), null, 1));
    else if (cmd === 'wait') { const t = Date.now(); while (Date.now() - t < (+a[1] || 60000)) { if (await evalJs(c, a[0])) break; await sleep(300); } console.log('waited', Date.now() - t, 'ms'); }
    else if (cmd === 'smoke') {
      // menu -> Start -> click to continue -> load assets -> in-game -> drive -> screenshots
      const out = a[0] || 'hexgl-shots';
      await c.send('Page.navigate', { url: `http://127.0.0.1:${st.port}/?quality=0` }); await sleep(2000);
      await shot(c, join(out, '1-menu.png'));
      await clickSel(c, '#start'); await sleep(500);
      await clickSel(c, '#step-2'); await sleep(500);
      const t = Date.now();
      while (Date.now() - t < 120000 && !(await evalJs(c, `!!(window.hexGL && hexGL.active && document.getElementById('step-4').style.display==='block')`))) await sleep(500);
      console.log('game active after', Date.now() - t, 'ms');
      await sleep(5000); // countdown
      for (let i = 0; i < 6; i++) { await key(c, 'up', 600); }
      await shot(c, join(out, '2-ingame.png'));
      console.log('state:', JSON.stringify(await evalJs(c, `({active:hexGL.active, hud:!!hexGL.containers.main, ship:hexGL.gameplay && hexGL.gameplay.shipControls ? hexGL.gameplay.shipControls.currentVelocity||null : null})`)));
    } else console.error('unknown command', cmd);
    const shown = process.env.HEXGL_LOGS ? c.logs : c.logs.filter(l => /^\[(error|exception|warning)\]/.test(l));
    if (shown.length) console.log('--- console ---\n' + shown.slice(-15).join('\n'));
  } finally { c.close(); }
} else console.log('commands: start [w h] | stop | nav [path] | ss [file] | click <sel> | key <name> [ms] | eval <js> | wait <js> [ms] | smoke [dir]');
