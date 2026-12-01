// Snow Rider's permitted Unity export lives on the same host as Cryalune.
window.__cryaluneSnowBootStarted = true;
// Diagnostics use same-origin HEAD requests only; they do not relay or bypass
// network restrictions, and they never download the large game files twice.
const gameRoot = './build/';
const loading = document.querySelector('#loading');
const message = document.querySelector('#message');
const progress = document.querySelector('#progress');
const details = document.querySelector('#details');
const retry = document.querySelector('#retry');
const diagnostics = document.querySelector('#diagnostics');
const diagnosticReport = document.querySelector('#diagnostic-report');
const checkFilesButton = document.querySelector('#check-files');
const copyReport = document.querySelector('#copy-report');

const requiredFiles = [
  'UnityLoader.js', 'config.json', 'code.unityweb',
  'data.unityweb', 'framework.unityweb'
];
const fileResults = new Map();
const events = [];
let stage = 'Preparing';
let graphics = 'Not checked';
let lastError = 'None';
let lastProgress = 'Not reported';
let ready = false;
let failed = false;
let fileCheckPromise;
let startupTimer;

function shortError(error) {
  const value = error?.message || error?.reason?.message || String(error || 'Unknown error');
  return value.replace(/\s+/g, ' ').slice(0, 240);
}

function updateReport() {
  const lines = [
    'Cryalune / Snow Rider 3D loading report',
    `Stage: ${stage}`,
    `Last progress: ${lastProgress}`,
    `Error: ${lastError}`,
    `Graphics: ${graphics}`,
    `WebAssembly: ${typeof WebAssembly !== 'undefined' ? 'available' : 'unavailable'}`,
    `ChromeOS: ${/CrOS/i.test(navigator.userAgent) ? 'yes' : 'no'}`,
    `Viewport: ${window.innerWidth} x ${window.innerHeight}`,
    'File checks (HEAD only; failed checks can also mean HEAD was denied):',
    ...requiredFiles.map(file => `${file}: ${fileResults.get(file) || 'not checked'}`),
    'Events:',
    ...events
  ];
  diagnosticReport.value = lines.join('\n');
}

function note(text) {
  events.push(`${new Date().toLocaleTimeString()} — ${text}`);
  if (events.length > 10) events.shift();
  updateReport();
}

function setStage(next) {
  stage = next;
  note(next);
}

function report(status, text) {
  if (window.parent !== window) {
    window.parent.postMessage({type:'cryalune-game-status',game:'snowrider3d',status,text}, location.origin);
  }
}

function checkLocalFiles() {
  if (fileCheckPromise) return fileCheckPromise;
  fileCheckPromise = Promise.all(requiredFiles.map(async file => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`${gameRoot}${file}`, {
        method: 'HEAD', cache: 'no-store', signal: controller.signal
      });
      const size = response.headers.get('content-length');
      const kind = response.headers.get('content-type');
      fileResults.set(file, `HTTP ${response.status}${kind ? `, ${kind}` : ''}${size ? `, ${size} bytes` : ''}`);
    } catch (error) {
      fileResults.set(file, error?.name === 'AbortError'
        ? 'timed out (network or policy may be blocking it)'
        : 'request failed (network, browser, or security policy)');
    } finally {
      clearTimeout(timer);
      updateReport();
    }
  })).then(() => note('File checks finished'));
  return fileCheckPromise;
}

function fail(reason, error, canRetry = true, inspectFiles = true) {
  if (ready) return;
  if (failed && lastError === error) return;
  failed = true;
  clearTimeout(startupTimer);
  lastError = shortError(error || reason);
  loading.hidden = false;
  message.textContent = reason;
  details.textContent = 'Check the loading details below, or use the X to return to Games.';
  progress.hidden = true;
  retry.hidden = !canRetry;
  diagnostics.hidden = false;
  diagnostics.open = true;
  note(`Failed: ${lastError}`);
  report('error', `${reason} Open loading details for an error report.`);
  if (inspectFiles) void checkLocalFiles();
}

function markReady() {
  if (ready) return;
  ready = true;
  clearTimeout(startupTimer);
  loading.hidden = true;
  report('ready', 'Snow Rider 3D is ready to play.');
}

function loadScript(url) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Could not load ${url}`));
    document.head.append(script);
  });
}

retry.addEventListener('click', () => location.reload());
checkFilesButton.addEventListener('click', async () => {
  checkFilesButton.disabled = true;
  checkFilesButton.textContent = 'Checking local files…';
  await checkLocalFiles();
  checkFilesButton.textContent = 'File checks complete';
});
copyReport.addEventListener('click', async () => {
  updateReport();
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
    await navigator.clipboard.writeText(diagnosticReport.value);
    copyReport.textContent = 'Report copied!';
  } catch {
    diagnosticReport.focus();
    diagnosticReport.select();
    copyReport.textContent = 'Select the text, then press Ctrl+C';
  }
});

window.addEventListener('error', event => {
  if (ready || event.target instanceof HTMLScriptElement) return;
  const error = shortError(event.error || event.message);
  if (error !== 'Unknown error') fail('Snow Rider encountered a game engine error.', error);
});
window.addEventListener('unhandledrejection', event => {
  if (!ready) fail('Snow Rider encountered a startup error.', shortError(event.reason));
});

async function start() {
  setStage('Checking browser graphics');
  try {
    const canvas = document.createElement('canvas');
    graphics = canvas.getContext('webgl2') ? 'WebGL 2 available'
      : canvas.getContext('webgl') ? 'WebGL 1 available' : 'WebGL unavailable';
    updateReport();
    if (graphics === 'WebGL unavailable') {
      fail('Snow Rider needs WebGL graphics, which are unavailable in this browser.',
        'WebGL not available', false, false);
      return;
    }
    if (typeof WebAssembly === 'undefined') {
      fail('Snow Rider needs WebAssembly, which is unavailable in this browser.',
        'WebAssembly not available', false, false);
      return;
    }

    startupTimer = setTimeout(() => {
      fail('Snow Rider is taking too long to start.',
        'The game did not finish starting within two minutes.');
    }, 120000);

    setStage('Loading local UnityLoader.js');
    await loadScript(`${gameRoot}UnityLoader.js`);
    if (!window.UnityLoader?.instantiate) throw new Error('UnityLoader.js loaded without UnityLoader.instantiate');

    // Unity can detect engine errors that never reject the script-load promise.
    const unityErrorHandler = window.UnityLoader.Error?.handler;
    if (typeof unityErrorHandler === 'function') {
      window.UnityLoader.Error.handler = function(error) {
        fail('Snow Rider reported a Unity engine error.', shortError(error));
        return unityErrorHandler.apply(this, arguments);
      };
    }

    setStage('Reading config and starting Unity engine');
    details.textContent = 'Starting Snow Rider…';
    window.UnityLoader.instantiate('gameContainer', `${gameRoot}config.json`, {
      onProgress(instance, value) {
        if (typeof value !== 'number') return;
        progress.value = Math.round(value * 100);
        lastProgress = `${progress.value}%`;
        updateReport();
        if (!failed) details.textContent = `${progress.value}% loaded`;
        if (value >= 1) markReady();
      },
      Module: {
        onAbort(reason) {
          fail('Snow Rider stopped during initialization.', shortError(reason));
        },
        onRuntimeInitialized() { markReady(); }
      }
    });
  } catch (error) {
    fail('Snow Rider could not load its game files.', shortError(error));
  }
}

start();
