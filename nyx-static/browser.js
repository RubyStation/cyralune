import { playableEmbedUrl } from './core.js';

const form = document.querySelector('#browser-form');
const address = document.querySelector('#browser-address');
const frame = document.querySelector('#browser-frame');
const youtube = document.querySelector('#browser-youtube');
const empty = document.querySelector('#browser-empty');
const status = document.querySelector('#browser-status');
const reload = document.querySelector('#browser-reload');

const direct = document.querySelector('#browser-direct');

let activeFrame = null;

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

function getYouTubeDestination(url) {
  const { hostname, port } = new URL(url);
  if (port || !['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be'].includes(hostname)) {
    return null;
  }
  const embed = playableEmbedUrl(url);
  return /^https:\/\/www\.youtube\.com\/embed\/[\w-]{11}$/.test(embed) ? { embed } : {};
}

function clearViewer() {
  if (activeFrame) {
    activeFrame.hidden = true;
    activeFrame.removeAttribute('src');
    activeFrame = null;
  }
  empty.hidden = false;
  reload.disabled = true;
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
  const video = search ? null : getYouTubeDestination(url);
  clearViewer();
  direct.href = url;
  direct.hidden = false;

  if (search || (video && !video.embed)) {
    direct.textContent = search ? 'Open search results' : 'Open YouTube';
    status.textContent = search ? 'Search results open in a new tab.' : 'Paste a YouTube video link to play it here.';
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }

  activeFrame = video ? youtube : frame;
  activeFrame.src = video ? video.embed : url;
  activeFrame.hidden = false;
  empty.hidden = true;
  reload.disabled = false;
  direct.textContent = video ? 'Watch on YouTube' : 'Open in a new tab';
  status.textContent = 'If the page cannot display here, use the direct link.';
});

reload.addEventListener('click', () => {
  if (activeFrame) activeFrame.src = activeFrame.getAttribute('src');
});
