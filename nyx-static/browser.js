import { playableEmbedUrl } from './core.js';

const form = document.querySelector('#browser-form');
const address = document.querySelector('#browser-address');
const frame = document.querySelector('#browser-frame');
const youtube = document.querySelector('#browser-youtube');
const empty = document.querySelector('#browser-empty');
const status = document.querySelector('#browser-status');
const reload = document.querySelector('#browser-reload');

let activeFrame = null;

function resolveAddress(value) {
  const text = value.trim();
  if (!text) return null;
  if (/^[a-z][a-z\d+.-]*:/i.test(text) && !/^https?:\/\//i.test(text)
    && !/^[\w.-]+\.\w+:\d+(?:[/?#]|$)/.test(text)) return null;

  const looksLikeUrl = /^(https?:\/\/|www\.)/i.test(text)
    || (!/\s/.test(text) && /\.[a-z]{2,}(?:[/:?#]|$)/i.test(text));
  if (!looksLikeUrl) return null;

  const candidate = /^https?:\/\//i.test(text) ? text : 'https://' + text;

  try {
    const url = new URL(candidate);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return url.href;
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
  const url = resolveAddress(address.value);
  if (!url) {
    status.textContent = 'Enter a valid HTTPS website address or YouTube video link.';
    address.focus();
    return;
  }

  const video = getYouTubeDestination(url);
  clearViewer();
  if (video && !video.embed) {
    status.textContent = 'Paste a YouTube video link to play it here.';
    return;
  }

  activeFrame = video ? youtube : frame;
  activeFrame.src = video ? video.embed : url;
  activeFrame.hidden = false;
  empty.hidden = true;
  reload.disabled = false;
  status.textContent = 'The viewer can display pages that allow embedding.';
});

reload.addEventListener('click', () => {
  if (activeFrame) activeFrame.src = activeFrame.getAttribute('src');
});
