const form = document.querySelector('#browser-form');
const address = document.querySelector('#browser-address');
const status = document.querySelector('#browser-status');

function resolveAddress(value) {
  const text = value.trim();
  if (!text) return '';

  const looksLikeUrl = /^(https?:\\/\\/|www\\.)/i.test(text)
    || (!/\\s/.test(text) && /\\.[a-z]{2,}(?:[/:?#]|$)/i.test(text));
  const candidate = looksLikeUrl
    ? (/^https?:\\/\\//i.test(text) ? text : `https://${text}`)
    : `https://duckduckgo.com/?q=${encodeURIComponent(text)}`;

  try {
    const url = new URL(candidate);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return '';
    return url.href;
  } catch {
    return '';
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const destination = resolveAddress(address.value);
  if (!destination) {
    status.textContent = 'Enter a search, or a valid HTTP/HTTPS website address.';
    address.focus();
    return;
  }

  status.textContent = 'Opening in this tab…';
  location.assign(destination);
});
