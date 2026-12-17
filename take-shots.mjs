// Screenshot + playtest driver for the Twin Harbors spot-the-difference, Node stdlib only: serves game/
// on 127.0.0.1, drives the cached Chromium over CDP with the built-in WebSocket,
// and captures real renders of the game's own code.
//
//   node take-shots.mjs shots     -> writes screenshots/1-cover.jpg ... 4-end.jpg
//   node take-shots.mjs playtest  -> keyboard playtest, prints state after each step
import { createServer } from 'node:http';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const gameDir = resolve(here, 'game');
const shotsDir = resolve(here, 'screenshots');
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const PORT = 8147;
const DEBUG_PORT = 9239;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function serve() {
  return createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    let path = decodeURIComponent(url.pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = resolve(join(gameDir, path));
    if (!file.startsWith(gameDir)) {
      res.writeHead(403).end();
      return;
    }
    try {
      const data = readFileSync(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launchChrome() {
  const child = spawn(
    CHROME,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--hide-scrollbars',
      `--remote-debugging-port=${DEBUG_PORT}`,
      '--window-size=1280,720',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  for (let i = 0; i < 50; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
      if (res.ok) return child;
    } catch {
      /* not up yet */
    }
    await sleep(200);
  }
  child.kill();
  throw new Error('chromium did not come up');
}

async function connectPage() {
  const targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolveWs, rejectWs) => {
    ws.onopen = resolveWs;
    ws.onerror = rejectWs;
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id !== undefined && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolveSend) => {
      const mid = (id += 1);
      pending.set(mid, resolveSend);
      ws.send(JSON.stringify({ id: mid, method, params }));
    });
  return { ws, send };
}

async function evalJs(send, expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true });
  if (res.result?.exceptionDetails) throw new Error(JSON.stringify(res.result.exceptionDetails));
  return res.result?.result?.value;
}

async function waitFor(send, expression, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const value = await evalJs(send, expression).catch(() => undefined);
    if (value) return value;
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${expression}`);
}

async function key(send, type, code, keyName) {
  await send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: 13 });
}

async function press(send, code, keyName) {
  await key(send, 'keyDown', code, keyName);
  await sleep(60);
  await key(send, 'keyUp', code, keyName);
  await sleep(250);
}

const SHOTS = [
  { name: '1-cover.jpg', query: '?shot=cover&seed=7' },
  { name: '2-play.jpg', query: '?shot=play&seed=7' },
  { name: '3-hint.jpg', query: '?shot=hint&seed=7' },
  { name: '4-end.jpg', query: '?shot=end&seed=7' },
];

async function runShots() {
  const server = serve();
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const chrome = await launchChrome();
  try {
    const { ws, send } = await connectPage();
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });
    for (const shot of SHOTS) {
      await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/${shot.query}` });
      await waitFor(send, 'window.__shotReady === true');
      await sleep(200);
      const shotRes = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
      const bytes = Buffer.from(shotRes.result.data, 'base64');
      writeFileSync(join(shotsDir, shot.name), bytes);
      const state = await evalJs(send, 'window.__game ? JSON.stringify(window.__game.summary()) : null');
      const errors = await evalJs(send, 'window.__errors ? JSON.stringify(window.__errors) : "[]"');
      console.log(`${shot.name}: ${bytes.length} bytes, state=${state}, errors=${errors}`);
    }
    ws.close();
  } finally {
    chrome.kill();
    server.close();
  }
}

async function runPlaytest() {
  const server = serve();
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const chrome = await launchChrome();
  try {
    const { ws, send } = await connectPage();
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?seed=7` });
    await waitFor(send, 'window.__game !== undefined');
    await sleep(300);
    const show = async (label) => {
      const s = await evalJs(send, 'JSON.stringify(window.__game.summary())');
      console.log(label, s);
    };
    await show('title:');
    await press(send, 'Enter', 'Enter');
    await show('after Enter (playing):');
    // Keyboard magnifier moves, then a hint, then mark diffs via the
    // introspection hook (same code path as a click) and one wrong guess.
    for (const [code, k] of [['ArrowRight', 'ArrowRight'], ['ArrowDown', 'ArrowDown']]) {
      await press(send, code, k);
    }
    await press(send, 'KeyH', 'h');
    await show('after hint:');
    console.log('mark diff 0:', await evalJs(send, 'JSON.stringify(window.__game.markDiff(0))'));
    console.log('wrong guess:', await evalJs(send, 'JSON.stringify(window.__game.markWrong())'));
    for (let i = 1; i < 5; i += 1) {
      console.log(`mark diff ${i}:`, await evalJs(send, `JSON.stringify(window.__game.markDiff(${i}))`));
    }
    await show('after clearing level 1:');
    await press(send, 'Enter', 'Enter');
    await show('after Enter (level 2):');
    await press(send, 'KeyP', 'p');
    await show('paused:');
    await press(send, 'KeyP', 'p');
    await show('resumed:');
    const errs = await evalJs(send, 'window.__errors ? JSON.stringify(window.__errors) : "[]"');
    console.log('errors:', errs);
    ws.close();
  } finally {
    chrome.kill();
    server.close();
  }
}

const mode = process.argv[2] ?? 'shots';
if (mode === 'playtest') await runPlaytest();
else await runShots();
console.log('done');
