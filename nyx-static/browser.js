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
  if (!text) return null;
  if (/^[a-z][a-z\d+.-]*:/i.test(text) && !/^https?:\/\//i.test(text)
    && !/^[\w.-]+\.\w+:\d+(?:[/?#]|$)/.test(text)) return null;

  const looksLikeUrl = /^(https?:\/\/|www\.)/i.test(text)
    || (!/\s/.test(text) && /\.[a-z]{2,}(?:[/:?#]|$)/i.test(text));
  if (!looksLikeUrl) {
    const search = new URL('https://duckduckgo.com/');
    search.searchParams.set('q', text);
    return { url: search.href, search: true };
  }

  const candidate = /^https?:\/\//i.test(text) ? text : 'https://' + text;

  try {
    const url = new URL(candidate);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return { url: url.href, search: false };
  } catch {
    return null;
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
  const destination = resolveAddress(address.value);
  if (!destination) {
    status.textContent = 'Enter a search or a valid HTTPS website address.';
    address.focus();
    return;
  }
  const { url, search } = destination;
  direct.textContent = search ? 'Open search results' : 'Open in a new tab';
  if (search) {
    currentUrl = '';
    frame.hidden = true;
    frame.removeAttribute('src');
    empty.hidden = false;
    reload.disabled = true;
    direct.href = url;
    direct.hidden = false;
    status.textContent = 'Search results open in a new tab.';
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  loadEmbeddedPage(url);
});

reload.addEventListener('click', () => {
  if (!currentUrl) return;
  frame.src = currentUrl;
});
