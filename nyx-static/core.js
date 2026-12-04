export const STORAGE_KEY = 'cyralune-web-v1';

export function safeUrl(raw, {allowEmpty = false} = {}) {
  if (raw === '' && allowEmpty) return '';
  if (typeof raw !== 'string' || raw.length > 2048) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return url.href;
  } catch { return null; }
}

export function cleanText(value, maximum = 100) {
  return typeof value === 'string' ? value.trim().slice(0, maximum) : '';
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

export function playableEmbedUrl(raw) {
  const url = safeUrl(raw);
  if (!url) return null;
  const parsed = new URL(url);
  const host = parsed.hostname.toLowerCase();
  let id = '';
  if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)) {
    if (parsed.pathname === '/watch') id = parsed.searchParams.get('v') || '';
    else id = parsed.pathname.match(/^\/(?:embed|live|shorts)\/([a-zA-Z0-9_-]{11})(?:\/|$)/)?.[1] || '';
  } else if (host === 'youtu.be' || host === 'www.youtu.be') {
    id = parsed.pathname.match(/^\/([a-zA-Z0-9_-]{11})(?:\/|$)/)?.[1] || '';
  }
  return /^[a-zA-Z0-9_-]{11}$/.test(id) ? `https://www.youtube.com/embed/${id}` : url;
}

export function normalizedSource(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const type = cleanText(raw.type, 10).toLowerCase();
  const url = type === 'embed' ? playableEmbedUrl(raw.url) : safeUrl(raw.url);
  const captions = safeUrl(raw.captions || '', {allowEmpty: true});
  const priority = Number(raw.priority ?? 10);
  if (!['mp4', 'hls', 'embed'].includes(type) || !url || captions === null ||
      !Number.isInteger(priority) || priority < 0 || priority > 999) return null;
  return {id: cleanText(raw.id, 100) || crypto.randomUUID(), name: cleanText(raw.name, 70) || 'Source',
    type, url, captions, priority};
}

export function sortedSources(sources) {
  return sources.filter(Boolean).slice().sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));
}

export function defaultData() {
  return {version: 1, lastPage: 'home', accent: '#abb0ba', favorites: [], progress: {}, sources: {}, websites: [], titles: [],
    animeCache: [], episodeMarks: {}, cinemaMode: false, lowDataMode: false,
    autoNext: false, playbackSpeed: 1, playerVolume: 1};
}

export const PLAYBACK_SPEEDS = Object.freeze([0.75, 1, 1.25, 1.5, 2]);

export function restoreData(raw) {
  const initial = defaultData();
  if (!raw || typeof raw !== 'object') return initial;
  const pages = ['home', 'videos', 'games', 'ai', 'anime', 'movies', 'shows', 'list', 'favorites', 'settings'];
  const color = raw.accent === '#a999ff' ? initial.accent
    : /^#[0-9a-f]{6}$/i.test(raw.accent || '') ? raw.accent : initial.accent;
  return {
    ...initial,
    lastPage: raw.lastPage === 'browser' ? 'ai' : pages.includes(raw.lastPage) ? raw.lastPage : initial.lastPage,
    accent: color,
    cinemaMode: raw.cinemaMode === true,
    lowDataMode: raw.lowDataMode === true,
    autoNext: raw.autoNext === true,
    playbackSpeed: PLAYBACK_SPEEDS.includes(Number(raw.playbackSpeed)) ? Number(raw.playbackSpeed) : 1,
    playerVolume: Number.isFinite(raw.playerVolume) ? Math.min(1, Math.max(0, raw.playerVolume)) : 1,
    episodeMarks: Object.fromEntries(Object.entries(raw.episodeMarks && typeof raw.episodeMarks === 'object' && !Array.isArray(raw.episodeMarks) ? raw.episodeMarks : {})
      .filter(([key, mark]) => key.length <= 150 && ['watched', 'skipped'].includes(mark)).slice(0, 10000)),
    favorites: Array.isArray(raw.favorites) ? raw.favorites.filter(v => typeof v === 'string').slice(0, 3000) : [],
    progress: raw.progress && typeof raw.progress === 'object' && !Array.isArray(raw.progress) ? raw.progress : {},
    sources: Object.fromEntries(Object.entries(raw.sources && typeof raw.sources === 'object' && !Array.isArray(raw.sources) ? raw.sources : {})
      .slice(0, 2000).map(([key, list]) => [key, Array.isArray(list) ? list.map(normalizedSource).filter(Boolean).slice(0, 15) : []])),
    websites: Array.isArray(raw.websites) ? raw.websites.slice(0, 3000).map(v => ({
      id: cleanText(v?.id, 100) || crypto.randomUUID(),
      name: cleanText(v?.name, 70), url: safeUrl(v?.url)
    })).filter(v => v.name && v.url) : [],
    titles: Array.isArray(raw.titles) ? raw.titles.slice(0, 500).map(v => ({
      id: cleanText(v?.id, 100), name: cleanText(v?.name, 100), type: v?.type === 'anime' ? 'anime' : v?.type === 'tv' ? 'tv' : 'movie',
      description: cleanText(v?.description, 700), episodes: Math.max(1, Math.min(300, Number(v?.episodes) || 1))
    })).filter(v => v.id && v.name) : [],
    animeCache: Array.isArray(raw.animeCache) ? raw.animeCache.slice(0, 250).map(v => ({
      id: cleanText(v?.id, 100), name: cleanText(v?.name, 120), type: 'anime',
      format: cleanText(v?.format, 30), genre: cleanText(v?.genre, 100),
      episodes: Number.isInteger(v?.episodes) && v.episodes > 0 ? Math.min(2000, v.episodes) : 0,
      score: Number.isFinite(v?.score) ? Math.max(0, Math.min(100, v.score)) : 0,
      year: Number.isInteger(v?.year) && v.year >= 1900 && v.year <= 2100 ? v.year : 0,
      description: cleanText(v?.description, 1000), cover: safeUrl(v?.cover) || ''
    })).filter(v => (v.id.startsWith('anime:') || v.id.startsWith('offline:')) && v.name) : []
  };
}

export function progressKey(titleId, episode) { return `${titleId}:e${episode}`; }

// Keep player navigation within the episode list, without wrapping at either end.
export function neighboringEpisode(episode, direction, count) {
  if (!Number.isInteger(episode) || ![-1, 1].includes(direction) ||
      !Number.isInteger(count) || count < 1) return null;
  const next = episode + direction;
  return next >= 1 && next <= count ? next : null;
}

export function nextPlayableSource(index, count) {
  return Number.isInteger(index) && Number.isInteger(count) && index >= 0 && index + 1 < count
    ? index + 1 : null;
}

// Prefer real season boundaries when supplied. Otherwise show clearly labelled
// episode ranges instead of inventing season numbers for imported titles.
export function episodeGroups(count, seasons = [], groupSize = 24) {
  if (!Number.isInteger(count) || count < 1 || count > 2000) return [];
  if (Array.isArray(seasons) && seasons.length) {
    const groups = seasons.map((season, index) => ({
      start: season.start, end: season.end,
      label: cleanText(season.name, 80) || `Season ${index + 1}`
    }));
    if (groups.every((group, index) => Number.isInteger(group.start) && Number.isInteger(group.end)
      && group.start === (index ? groups[index - 1].end + 1 : 1)
      && group.end >= group.start && group.end <= count)
      && groups.at(-1).end === count) return groups;
  }
  const size = Number.isInteger(groupSize) && groupSize >= 1 && groupSize <= 100 ? groupSize : 24;
  return Array.from({length: Math.ceil(count / size)}, (_, index) => {
    const start = index * size + 1, end = Math.min(count, start + size - 1);
    return {start, end, label: count <= size ? 'All episodes' : `Episodes ${start}–${end}`};
  });
}
