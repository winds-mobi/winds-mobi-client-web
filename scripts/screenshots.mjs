#!/usr/bin/env node
// Regenerates docs/screenshots/winds-mobi-mobile-<look>.png from the local dev
// server, one image per Appearance look: three phone-framed screenshots side
// by side. The README shows the Light one.
//
//   1. the map around Interlaken, with "you are here" on the Harder Kulm
//   2. the Höhematte station panel at full size
//   3. the Nearby page with compact cards
//
// Run it with the dev server up:
//
//   docker compose exec ui pnpm screenshots
//
// Self-contained: needs only Node 22+ (built-in fetch/WebSocket) and Chrome or
// Chromium. It drives the browser over the DevTools protocol, emulating an
// iPhone-sized screen (390x844 @3x), then lays the three shots out in CSS phone
// frames and screenshots that page.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE_URL = 'http://localhost:4200';
const OUT_DIR = join(ROOT, 'docs/screenshots');
// How long to let each page load and draw.
const SETTLE_MS = 9000;

// Every Appearance look, as THEME_NAMES in app/utils/color-scheme.ts lists
// them (this script has no build step, so it can't import that file): keep
// the two in step when adding a look.
const LOOKS = ['light', 'dark', 'eighties', 'retro', 'xmas'];

// The Harder Kulm restaurant, above Interlaken.
const HERE = { latitude: 46.6967, longitude: 7.8514 };
const STATION_ID = 'holfuy-1804'; // Höhematte
// Zoomed out far enough to show the arrows around the lakes and valleys.
const MAP_VIEW = `latitude=${HERE.latitude}&longitude=${HERE.longitude}&zoom=10`;

const PHONE = { width: 390, height: 844, deviceScaleFactor: 3 };
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

// Each shot starts from a fresh tab with these app settings in localStorage
// (the app stores them JSON-encoded, see app/services/settings.ts). The look
// goes in both Appearance slots, so it's worn whatever mode the browser is in.
const shotsFor = (look) => {
  const appearance = {
    'settings.lightTheme': look,
    'settings.darkTheme': look,
  };
  return [
    {
      name: 'map',
      path: `/map?${MAP_VIEW}`,
      look,
      settings: { ...appearance },
    },
    {
      name: 'station',
      path: `/map/${STATION_ID}?${MAP_VIEW}`,
      look,
      settings: { ...appearance, 'settings.stationPanelSize': 'full' },
    },
    {
      name: 'nearby',
      path: '/nearby',
      look,
      settings: { ...appearance, 'settings.nearbyCompactList': true },
    },
  ];
};

function findChrome() {
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ];
  const found = candidates.find((path) => existsSync(path));
  if (!found) {
    throw new Error(
      `No Chrome/Chromium found. Tried:\n  ${candidates.join('\n  ')}`,
    );
  }
  return found;
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function launchChrome(profileDir) {
  const args = [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profileDir}`,
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-dev-shm-usage',
    // Chromium refuses to sandbox as root, which is how the dev container runs.
    ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
    'about:blank',
  ];
  const chrome = spawn(findChrome(), args, { stdio: 'ignore' });
  const portFile = join(profileDir, 'DevToolsActivePort');
  for (let i = 0; i < 100; i++) {
    if (existsSync(portFile)) {
      const [port] = (await readFile(portFile, 'utf8')).split('\n');
      if (port) return { chrome, port };
    }
    await sleep(100);
  }
  chrome.kill();
  throw new Error('Chrome did not start (no DevToolsActivePort file).');
}

// A minimal DevTools protocol client for one tab.
async function openTab(port) {
  const target = await (
    await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {
      method: 'PUT',
    })
  ).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((open, fail) => {
    ws.addEventListener('open', open, { once: true });
    ws.addEventListener('error', fail, { once: true });
  });
  let lastId = 0;
  const pending = new Map();
  ws.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    const callbacks = pending.get(message.id);
    if (!callbacks) return;
    pending.delete(message.id);
    if (message.error) {
      callbacks.fail(
        new Error(`${callbacks.method}: ${message.error.message}`),
      );
    } else {
      callbacks.done(message.result);
    }
  });
  const send = (method, params = {}) =>
    new Promise((done, fail) => {
      const id = ++lastId;
      pending.set(id, { done, fail, method });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const close = async () => {
    ws.close();
    await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`);
  };
  return { send, close };
}

async function shootPhone(port, { path, look, settings }) {
  const tab = await openTab(port);
  try {
    await tab.send('Emulation.setDeviceMetricsOverride', {
      ...PHONE,
      mobile: true,
    });
    await tab.send('Emulation.setTouchEmulationEnabled', {
      enabled: true,
      maxTouchPoints: 5,
    });
    await tab.send('Emulation.setUserAgentOverride', { userAgent: IPHONE_UA });
    await tab.send('Emulation.setGeolocationOverride', {
      ...HERE,
      accuracy: 10,
    });
    await tab.send('Browser.grantPermissions', {
      origin: new URL(BASE_URL).origin,
      permissions: ['geolocation'],
    });
    const seed = Object.entries(settings)
      .map(
        ([key, value]) =>
          `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(value))});`,
      )
      .join('\n');
    await tab.send('Page.enable');
    await tab.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `if (location.origin === ${JSON.stringify(new URL(BASE_URL).origin)}) {\n${seed}\n}`,
    });
    await tab.send('Page.navigate', { url: BASE_URL + path });
    await sleep(SETTLE_MS);
    // What the page wears: the classes the apply-color-scheme modifier put on
    // <html> (the mode, plus the look's own class besides Light and Dark),
    // and the colour behind the status bar.
    const { result } = await tab.send('Runtime.evaluate', {
      expression: `JSON.stringify({
        classes: [...document.documentElement.classList],
        background: [document.body, document.documentElement]
          .map((el) => getComputedStyle(el).backgroundColor)
          .find((colour) => !/^(transparent|rgba\\(.*, 0\\))$/.test(colour)),
      })`,
      returnByValue: true,
    });
    const page = JSON.parse(result.value);
    if (!page.classes.includes(look)) {
      throw new Error(
        `${BASE_URL}${path} doesn't wear the ${look} look (<html> has ` +
          `"${page.classes.join(' ')}"). Is the dev server up to date?`,
      );
    }
    const { data } = await tab.send('Page.captureScreenshot', {
      format: 'png',
    });
    return { png: data, dark: page.classes.includes('dark'), ...page };
  } finally {
    await tab.close();
  }
}

// Three generic phone frames (no real device's branding) on a transparent
// background, so the image sits well on both light and dark GitHub themes.
// Each status bar sits on its page's own background, in white for a dark look.
function composeHtml(shots) {
  const phones = shots
    .map(
      ({ png, dark, background }) => `
      <div class="phone">
        <div class="screen${dark ? ' dark' : ''}" style="background: ${background ?? '#fff'}">
          <div class="status">
            <span class="time">9:41</span>
            <span class="island"></span>
            <span class="icons"><i class="signal"></i><i class="battery"></i></span>
          </div>
          <img src="data:image/png;base64,${png}">
        </div>
      </div>`,
    )
    .join('');
  return `<!doctype html><html><head><style>
    * { box-sizing: border-box; margin: 0; }
    html, body { background: transparent; }
    body { display: flex; gap: 48px; padding: 40px; width: max-content;
      font-family: -apple-system, system-ui, 'Helvetica Neue', sans-serif; }
    .phone { width: 422px; padding: 14px; border-radius: 68px; background: #1b1b1d;
      box-shadow: inset 0 0 0 2px #3a3a3e, 0 24px 48px rgb(0 0 0 / 0.28); }
    .screen { overflow: hidden; border-radius: 54px; background: #fff; }
    .status { position: relative; height: 54px; display: flex; align-items: center;
      justify-content: space-between; padding: 6px 34px 0 50px; }
    .time { font-weight: 600; font-size: 17px; }
    .island { position: absolute; left: 50%; top: 11px; width: 125px; height: 37px;
      margin-left: -62.5px; border-radius: 20px; background: #000; }
    .icons { display: flex; gap: 6px; align-items: center; }
    .signal { width: 17px; height: 11px;
      background: linear-gradient(to right, #000 0 3px, transparent 3px 4.6px, #000 4.6px 7.6px,
        transparent 7.6px 9.2px, #000 9.2px 12.2px, transparent 12.2px 13.8px, #000 13.8px);
      clip-path: polygon(0 100%, 100% 0, 100% 100%); }
    .battery { width: 25px; height: 12px; border: 1.5px solid #000; border-radius: 4px;
      position: relative; background: linear-gradient(#000, #000) 1.5px 1.5px / 70% calc(100% - 3px) no-repeat; }
    .battery::after { content: ''; position: absolute; right: -4px; top: 3px; width: 2px;
      height: 4px; border-radius: 0 1px 1px 0; background: #000; }
    .dark .time { color: #fff; }
    .dark .signal { filter: invert(1); }
    .dark .battery { border-color: #fff;
      background: linear-gradient(#fff, #fff) 1.5px 1.5px / 70% calc(100% - 3px) no-repeat; }
    .dark .battery::after { background: #fff; }
    img { display: block; width: ${PHONE.width}px; height: ${PHONE.height}px; }
  </style></head><body>${phones}</body></html>`;
}

async function composeImage(port, shots) {
  const tab = await openTab(port);
  try {
    await tab.send('Emulation.setDeviceMetricsOverride', {
      width: 1600,
      height: 1100,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await tab.send('Emulation.setDefaultBackgroundColorOverride', {
      color: { r: 0, g: 0, b: 0, a: 0 },
    });
    const { frameTree } = await tab.send('Page.getFrameTree');
    await tab.send('Page.setDocumentContent', {
      frameId: frameTree.frame.id,
      html: composeHtml(shots),
    });
    await sleep(500);
    const { result } = await tab.send('Runtime.evaluate', {
      expression:
        'JSON.stringify([document.body.scrollWidth, document.body.scrollHeight])',
      returnByValue: true,
    });
    const [width, height] = JSON.parse(result.value);
    const { data } = await tab.send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width, height, scale: 1 },
      captureBeyondViewport: true,
    });
    return Buffer.from(data, 'base64');
  } finally {
    await tab.close();
  }
}

const profileDir = await mkdtemp(join(tmpdir(), 'winds-mobi-screenshots-'));
const { chrome, port } = await launchChrome(profileDir);
try {
  await mkdir(OUT_DIR, { recursive: true });
  for (const look of LOOKS) {
    const shots = [];
    for (const shot of shotsFor(look)) {
      console.log(`Shooting ${look} ${shot.name}: ${BASE_URL}${shot.path}`);
      shots.push(await shootPhone(port, shot));
    }
    const out = join(OUT_DIR, `winds-mobi-mobile-${look}.png`);
    await writeFile(out, await composeImage(port, shots));
    console.log(`Wrote ${out}`);
  }
} finally {
  chrome.kill();
  await sleep(300);
  await rm(profileDir, { recursive: true, force: true });
}
