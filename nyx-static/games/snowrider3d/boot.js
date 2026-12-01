// PeteZah's game page references a Unity Build directory that is absent from
// its Games-lib checkout. Load the matching public WebGL export by pinned commit.
const cdnRoot = 'https://cdn.jsdelivr.net/gh/drippy-cat/snowrider3D@c82fe583cbffafa502b0aa3ed2da0053972e0c80/';
const loading = document.querySelector('#loading');
const message = document.querySelector('#message');
const progress = document.querySelector('#progress');
const details = document.querySelector('#details');
const retry = document.querySelector('#retry');

function report(status, text) {
  if (window.parent !== window) {
    window.parent.postMessage({type:'cryalune-game-status',game:'snowrider3d',status,text}, location.origin);
  }
}

function fail(reason, canRetry = true) {
  loading.hidden = false;
  message.textContent = reason || 'Snow Rider could not load its game files. Check your connection and try again.';
  details.textContent = 'You can also close this game with the X in the top-right corner.';
  progress.hidden = true;
  retry.hidden = !canRetry;
  report('error', message.textContent);
}

function loadScript(url) {
  return new Promise((resolve,reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

retry.addEventListener('click', () => location.reload());

async function start() {
  try {
    const probe = document.createElement('canvas');
    if (!probe.getContext('webgl2') && !probe.getContext('webgl')) {
      fail('Snow Rider needs WebGL graphics, which are unavailable in this browser.', false);
      return;
    }
    await loadScript(`${cdnRoot}Build/UnityLoader.js`);
    if (!window.UnityLoader?.instantiate) throw new Error('Missing Unity loader');
    details.textContent = 'Starting Snow Rider…';
    window.UnityLoader.instantiate('gameContainer', `${cdnRoot}Build/SnowRider3D-gd-1.json`, {
      onProgress(instance,value) {
        if (typeof value !== 'number') return;
        progress.value = Math.round(value * 100);
        details.textContent = `${progress.value}% loaded`;
        if (value >= 1) {
          loading.hidden = true;
          report('ready', 'Snow Rider 3D is ready to play.');
        }
      },
      Module: {onRuntimeInitialized() {
        loading.hidden = true;
        report('ready', 'Snow Rider 3D is ready to play.');
      }}
    });
  } catch {
    fail();
  }
}

start();
