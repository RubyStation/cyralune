const form = document.querySelector('#browser-form');
const address = document.querySelector('#browser-address');
const frame = document.querySelector('#browser-frame');
const empty = document.querySelector('#browser-empty');
const status = document.querySelector('#browser-status');
const reload = document.querySelector('#browser-reload');

const direct = document.querySelector('#browser-direct');

let currentUrl = '';

function resolveAddress(value) {
  const text = value.trim();
  if (!text) return '';
  if (/^[a-z][a-z\d+.-]*:/i.test(text) && !/^https?:\/\//i.test(text)
    && !/^[\w.-]+\.\w+:\d+(?:[/?#]|$)/.test(text)) return '';

  const looksLikeUrl = /^(https?:\/\/|www\.)/i.test(text)
    || (!/\s/.test(text) && /\.[a-z]{2,}(?:[/:?#]|$)/i.test(text));
  const candidate = looksLikeUrl
    ? (/^https?:\/\//i.test(text) ? text : 'https://' + text)
    : 'https://duckduckgo.com/?q=' + encodeURIComponent(text);

  try {
    const url = new URL(candidate);
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    return url.href;
  } catch {
    return '';
  }
}

function loadEmbeddedPage(url) {
  currentUrl = url;
  direct.href = url;
  direct.hidden = false;
  frame.hidden = false;
  empty.hidden = true;
  reload.disabled = false;
  status.textContent = 'If the page cannot display here, use the direct link.';
  frame.src = url;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const url = resolveAddress(address.value);
  if (!url) {
    status.textContent = 'Enter a search or a valid HTTPS website address.';
    address.focus();
    return;
  }
  loadEmbeddedPage(url);
});

reload.addEventListener('click', () => {
  if (!currentUrl) return;
  frame.src = currentUrl;
});
