const form = document.querySelector('#browser-form');
const address = document.querySelector('#browser-address');
const frame = document.querySelector('#browser-frame');
const empty = document.querySelector('#browser-empty');
const status = document.querySelector('#browser-status');
const back = document.querySelector('#browser-back');
const forward = document.querySelector('#browser-forward');
const reload = document.querySelector('#browser-reload');
const openCurrent = document.querySelector('#browser-open-current');

let currentUrl = '';

function resolveAddress(value) {
  const text = value.trim();
  if (!text) return '';

  const looksLikeUrl = /^(https?:\/\/|www\.)/i.test(text) || (!/\s/.test(text) && /\.[a-z]{2,}(?:[/:?#]|$)/i.test(text));
  const candidate = looksLikeUrl
    ? (/^https?:\/\//i.test(text) ? text : `https://${text}`)
    : `https://duckduckgo.com/?q=${encodeURIComponent(text)}`;

  try {
    const url = new URL(candidate);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return '';
    return url.href;
  } catch {
    return '';
  }
}

function showAddress(url) {
  currentUrl = url;
  address.value = url;
  frame.hidden = false;
  empty.hidden = true;
  status.textContent = 'Loading page inside Cryalune…';
  frame.src = url;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const url = resolveAddress(address.value);
  if (!url) {
    status.textContent = 'Enter a search, or a valid HTTP/HTTPS website address.';
    address.focus();
    return;
  }
  showAddress(url);
});

frame.addEventListener('load', () => {
  if (currentUrl) status.textContent = 'Page loaded. If the panel is blank, this site may block embedded display.';
});

back.addEventListener('click', () => {
  try { frame.contentWindow.history.back(); }
  catch { status.textContent = 'This page does not allow in-panel Back. Use Open in this tab instead.'; }
});

forward.addEventListener('click', () => {
  try { frame.contentWindow.history.forward(); }
  catch { status.textContent = 'This page does not allow in-panel Forward.'; }
});

reload.addEventListener('click', () => {
  if (!currentUrl) return;
  status.textContent = 'Reloading page…';
  frame.src = currentUrl;
});

openCurrent.addEventListener('click', () => {
  if (currentUrl) location.assign(currentUrl);
});

