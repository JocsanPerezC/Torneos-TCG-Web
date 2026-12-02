// Capturas de una ruta de la app con Chrome headless, sin dependencias nuevas.
// Lo usan las skills `captura` de Claude Code (.claude/skills) y Codex (.agents/skills).
//
//   node scripts/captura.mjs muestrario#counter --view desktop,mobile --lang es,en --out <carpeta>
//
// Escribe la ruta sin la barra inicial (Git Bash convierte "/muestrario" en una ruta de Windows).
// Sin --url levanta Vite en un puerto libre y lo detiene al terminar.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const viewports = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  tablet: { width: 768, height: 1024, deviceScaleFactor: 2, mobile: true },
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
};

const usage = `Uso: node scripts/captura.mjs <ruta> [opciones]
  <ruta>                 por ejemplo muestrario, muestrario#counter o t/mi-torneo
  --view desktop,mobile  tamaños: ${Object.keys(viewports).join(', ')}
  --lang es,en           idiomas
  --out <carpeta>        dónde guardar los PNG (por defecto, la carpeta temporal del sistema)
  --selector <css>       recorta la captura a ese elemento
  --full                 página completa en vez de solo la ventana
  --reduce-motion        desactiva las animaciones de la app
  --dark                 modo oscuro (agrega -dark al nombre del archivo)
  --wait-for <css>       espera a que exista ese elemento (pantallas que cargan tarde)
  --wait <ms>            espera extra después de cargar (por defecto 1200)
  --url <base>           usa un servidor ya levantado (por ejemplo http://localhost:5173)`;

function parseArgs(argv) {
  const options = {
    views: ['desktop', 'mobile'],
    langs: ['es', 'en'],
    out: join(tmpdir(), 'edh-capturas'),
    selector: '',
    full: false,
    reduceMotion: false,
    dark: false,
    wait: 1200,
    waitFor: '',
    url: '',
    route: '',
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = () => {
      const value = argv[++index];
      if (value === undefined) throw new Error(`Falta el valor de ${arg}`);
      return value;
    };
    if (arg === '--view') options.views = next().split(',');
    else if (arg === '--lang') options.langs = next().split(',');
    else if (arg === '--out') options.out = next();
    else if (arg === '--selector') options.selector = next();
    else if (arg === '--full') options.full = true;
    else if (arg === '--reduce-motion') options.reduceMotion = true;
    else if (arg === '--dark') options.dark = true;
    else if (arg === '--wait') options.wait = Number(next());
    else if (arg === '--wait-for') options.waitFor = next();
    else if (arg === '--url') options.url = next().replace(/\/$/, '');
    else if (arg === '--help' || arg === '-h') {
      console.log(usage);
      process.exit(0);
    } else if (arg.startsWith('--')) throw new Error(`Opción desconocida: ${arg}`);
    else options.route = arg;
  }
  if (!options.route) throw new Error(usage);
  // Si Git Bash convirtió "/muestrario" en "C:/Program Files/Git/muestrario", recupera la ruta.
  options.route = options.route.replace(/^[A-Za-z]:[\\/].*?[\\/]Git[\\/]/, '').replace(/^\/+/, '');
  for (const view of options.views)
    if (!viewports[view]) throw new Error(`Tamaño desconocido: ${view}`);
  return options;
}

function freePort() {
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolvePort(port));
    });
  });
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function waitForServer(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Todavía arrancando.
    }
    await sleep(300);
  }
  throw new Error(`El servidor no respondió en ${url}`);
}

async function startVite() {
  const port = await freePort();
  const vite = spawn(
    process.execPath,
    [
      join(root, 'node_modules/vite/bin/vite.js'),
      '--port',
      String(port),
      '--strictPort',
      '--bypass-lock',
    ],
    { cwd: root, stdio: 'ignore' },
  );
  const base = `http://localhost:${port}`;
  await waitForServer(base);
  return { base, stop: () => vite.kill() };
}

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (process.platform === 'win32') return 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  if (process.platform === 'darwin')
    return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  return 'google-chrome';
}

function launchChrome() {
  const profile = mkdtempSync(join(tmpdir(), 'edh-chrome-'));
  const chrome = spawn(
    chromePath(),
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const endpoint = new Promise((resolveEndpoint, reject) => {
    let output = '';
    chrome.once('error', reject);
    chrome.stderr.on('data', (chunk) => {
      output += chunk;
      const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) resolveEndpoint(match[1]);
    });
    setTimeout(() => reject(new Error('Chrome no abrió el protocolo de DevTools')), 20000);
  });
  const cleanup = () => {
    chrome.kill();
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      // Chrome a veces tarda en soltar el perfil temporal; no es grave.
    }
  };
  return { endpoint, cleanup };
}

/** Cliente mínimo del protocolo de DevTools sobre el WebSocket de Node 22. */
class Cdp {
  constructor(url) {
    this.socket = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Set();
    this.socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolveCall, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolveCall(message.result);
      } else if (message.method) {
        for (const listener of this.listeners) listener(message);
      }
    });
  }

  open() {
    return new Promise((done, reject) => {
      this.socket.addEventListener('open', () => done(), { once: true });
      this.socket.addEventListener('error', () => reject(new Error('No se pudo conectar')), {
        once: true,
      });
    });
  }

  send(method, params = {}, sessionId) {
    const id = this.nextId++;
    this.socket.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((resolveCall, reject) => this.pending.set(id, { resolveCall, reject }));
  }

  once(method, sessionId, timeoutMs = 30000) {
    return new Promise((done) => {
      const listener = (message) => {
        if (message.method === method && message.sessionId === sessionId) finish();
      };
      const timer = setTimeout(() => finish(), timeoutMs);
      const finish = () => {
        clearTimeout(timer);
        this.listeners.delete(listener);
        done();
      };
      this.listeners.add(listener);
    });
  }

  close() {
    this.socket.close();
  }
}

async function capture(cdp, sessionId, url, view, lang, options) {
  const send = (method, params) => cdp.send(method, params, sessionId);
  await send('Emulation.setDeviceMetricsOverride', viewports[view]);
  const storage = [`localStorage.setItem('torneos-tcg.language', '${lang}');`];
  if (options.reduceMotion) storage.push(`localStorage.setItem('torneos-tcg.reduce-motion', '1');`);
  if (options.dark) storage.push(`localStorage.setItem('torneos-tcg.theme', 'dark');`);
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', {
    source: storage.join('\n'),
  });
  // Pasar por about:blank obliga a cargar un documento nuevo aunque la URL (con #) se repita.
  await send('Page.navigate', { url: 'about:blank' });
  const loaded = cdp.once('Page.loadEventFired', sessionId);
  await send('Page.navigate', { url });
  await loaded;
  await send('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true });
  if (options.waitFor) {
    const start = Date.now();
    const exists = `Boolean(document.querySelector(${JSON.stringify(options.waitFor)}))`;
    while (!(await send('Runtime.evaluate', { expression: exists })).result.value) {
      if (Date.now() - start > 15000) throw new Error(`No apareció ${options.waitFor} en ${url}`);
      await sleep(50);
    }
  }
  await sleep(options.wait);
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });

  const hash = new URL(url).hash;
  if (hash && !options.selector)
    await send('Runtime.evaluate', {
      expression: `document.getElementById(${JSON.stringify(decodeURIComponent(hash.slice(1)))})?.scrollIntoView()`,
    });

  const params = { format: 'png' };
  if (options.selector) {
    const { result } = await send('Runtime.evaluate', {
      expression: `(() => {
        const element = document.querySelector(${JSON.stringify(options.selector)});
        if (!element) return null;
        const box = element.getBoundingClientRect();
        return { x: box.x + scrollX, y: box.y + scrollY, width: box.width, height: box.height };
      })()`,
      returnByValue: true,
    });
    if (!result.value) throw new Error(`No existe ${options.selector} en ${url}`);
    params.clip = { ...result.value, scale: 1 };
    params.captureBeyondViewport = true;
  } else if (options.full) {
    const { cssContentSize } = await send('Page.getLayoutMetrics');
    params.clip = {
      x: 0,
      y: 0,
      width: cssContentSize.width,
      height: cssContentSize.height,
      scale: 1,
    };
    params.captureBeyondViewport = true;
  }
  const { data } = await send('Page.captureScreenshot', params);
  return Buffer.from(data, 'base64');
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  mkdirSync(options.out, { recursive: true });
  const slug = options.route.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'inicio';

  const server = options.url ? { base: options.url, stop: () => {} } : await startVite();
  const chrome = launchChrome();
  let cdp;
  try {
    cdp = new Cdp(await chrome.endpoint);
    await cdp.open();
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    if (options.reduceMotion)
      await cdp.send(
        'Emulation.setEmulatedMedia',
        { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] },
        sessionId,
      );

    const url = `${server.base}/${options.route}`;
    for (const lang of options.langs)
      for (const view of options.views) {
        const image = await capture(cdp, sessionId, url, view, lang, options);
        const file = resolve(
          options.out,
          `${slug}-${lang}-${view}${options.dark ? '-dark' : ''}.png`,
        );
        writeFileSync(file, image);
        console.log(file);
      }
    await cdp.send('Browser.close').catch(() => {});
  } finally {
    cdp?.close();
    chrome.cleanup();
    server.stop();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
