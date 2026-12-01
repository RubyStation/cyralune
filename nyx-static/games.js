// Game artwork is saved locally from PeteZah's public game-cover collection.
// Playable games use self-hosted files (including builds from PeteZah's library).
// Other game covers remain previews until their full files are verified.
const GAMES = [
  {id:'2048', name:'2048', category:'Puzzle', description:'Join matching tiles and reach 2048.', cover:'./games/2048/meta/apple-touch-icon.png', playUrl:'./games/2048/index.html'},
  {id:'snowrider3d', name:'Snow Rider 3D', category:'Arcade', description:'A downhill winter arcade favorite.', playUrl:'./games/snowrider3d/index.html?v=20261201-3'},
  {id:'polytrack', name:'PolyTrack', category:'Driving', description:'Minimal racing, sharp turns, and time trials.', playUrl:'./games/polytrack/index.html'},
  {id:'geometrydash', name:'Geometry Dash', category:'Arcade', description:'A fast-paced rhythm platforming favorite.'},
  {id:'subwaysurfers', name:'Subway Surfers', category:'Arcade', description:'The classic endless-running adventure.', playUrl:'./games/subwaysurfers/index.html'},
  {id:'cookieclicker', name:'Cookie Clicker', category:'Other', description:'The original incremental clicking phenomenon.'},
  {id:'crossyroad', name:'Crossy Road', category:'Arcade', description:'Hop through traffic in this arcade classic.', playUrl:'./games/crossyroad/index.html'},
  {id:'run3', name:'Run 3', category:'Platformer', description:'Run and jump through twisting space tunnels.'},
  {id:'driftboss', name:'Drift Boss', category:'Driving', description:'Precision drifts on a winding track.', playUrl:'./games/driftboss/index.html'},
  {id:'stickmanhook', name:'Stickman Hook', category:'Platformer', description:'Swing across obstacles and keep your momentum.', playUrl:'./games/stickmanhook/index.html'},
  {id:'basketrandom', name:'Basket Random', category:'Sports', description:'Chaotic, playful basketball challenges.', playUrl:'./games/basketrandom/index.html'},
  {id:'soccerrandom', name:'Soccer Random', category:'Sports', description:'Quick matches with unpredictable physics.', playUrl:'./games/soccerrandom/index.html'},
  {id:'retrohighway', name:'Retro Highway', category:'Driving', description:'A pixel-art arcade motorcycle ride.', playUrl:'./games/retrohighway/index.html'}
];

const $ = selector => document.querySelector(selector);
const search = $('#games-query');
const grid = $('#games-grid');
const modal = $('#game-preview-dialog');
const categories = ['Arcade', 'Driving', 'Platformer', 'Sports', 'Puzzle', 'Other'];
const gamesView = document.querySelector('[data-view="games"]');
const normalize = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
let lastTrigger = null;
const player = $('#game-player-dialog');
const frame = $('#game-frame');
const gameStatus = $('#game-player-status');
let selectedGame = null;

function gameArtwork(game) {
  return game.cover || `./assets/games/${game.id}.png`;
}

function gameCard(game) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'game-cover-card';
  button.dataset.gameId = game.id;
  button.setAttribute('aria-label', `View ${game.name}${game.playUrl ? ' game' : ' artwork'}`);

  const artwork = document.createElement('span');
  artwork.className = 'game-cover-artwork';
  const fallback = document.createElement('span');
  fallback.className = 'game-cover-fallback';
  fallback.textContent = game.name;
  const image = document.createElement('img');
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  image.fetchPriority = 'low';
  if (!document.documentElement.classList.contains('low-data-mode')) image.src = gameArtwork(game);
  image.addEventListener('error', () => image.remove());
  artwork.append(fallback);
  if (image.hasAttribute('src')) artwork.append(image);

  const caption = document.createElement('span');
  caption.className = 'game-cover-caption';
  const title = document.createElement('strong');
  title.textContent = game.name;
  const genre = document.createElement('small');
  genre.textContent = game.category;
  caption.append(title, genre);

  button.append(artwork, caption);
  button.addEventListener('click', () => {
    selectedGame = game;
    lastTrigger = button;
    $('#game-preview-image').src = gameArtwork(game);
    $('#game-preview-image').alt = `${game.name} game cover`;
    $('#game-preview-title').textContent = game.name;
    $('#game-preview-description').textContent = game.description;
    $('#game-preview-kicker').textContent = game.playUrl ? 'READY TO PLAY' : 'GAME ARTWORK PREVIEW';
    $('#game-preview-note').textContent = game.id === 'snowrider3d'
      ? 'Snow Rider runs on Cryalune using local Unity game files. The first launch can take a little longer. Use the X in the top-right corner to return here.'
      : game.playUrl
        ? 'Play right here in Cryalune. Select the X in the top-right corner of the game to return to this screen.'
        : 'Gameplay is coming later. This preview shows the original game cover without changing the artwork.';
    $('#game-preview-test').hidden = !game.playUrl;
    $('#game-preview-test').textContent = 'Play';
    modal.showModal();
  });
  return button;
}

function renderGames() {
  const words = normalize(search.value).split(' ').filter(Boolean);
  const matching = GAMES.filter(game => {
    const haystack = normalize(`${game.name} ${game.category} ${game.description}`);
    return words.every(word => haystack.includes(word));
  });
  const shelves = categories.map(category => {
    const items = matching.filter(game => game.category === category);
    if (!items.length) return null;
    const section = document.createElement('section');
    section.className = 'game-shelf';
    const header = document.createElement('div');
    header.className = 'game-shelf-heading';
    const heading = document.createElement('h2');
    heading.id = 'game-genre-' + category.toLowerCase();
    heading.textContent = category === 'Driving' ? 'Racing & Driving' : category;
    section.setAttribute('aria-labelledby', heading.id);
    const count = document.createElement('span');
    count.textContent = `${items.length} game${items.length === 1 ? '' : 's'}`;
    header.append(heading, count);
    const cards = document.createElement('div');
    cards.className = 'games-grid';
    cards.append(...items.map(gameCard));
    section.append(header, cards);
    return section;
  }).filter(Boolean);
  grid.replaceChildren(...shelves);
  $('#games-count').textContent = `${matching.length} of ${GAMES.length} games`;
  $('#games-empty').hidden = matching.length !== 0;
  const playable = GAMES.filter(game => game.playUrl).length;
  $('#games-availability').textContent = `${playable} PLAYABLE GAMES · ${GAMES.length - playable} PREVIEWS`;
}

search.addEventListener('input', renderGames);
$('#game-preview-close').addEventListener('click', () => modal.close());
modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
modal.addEventListener('close', () => { lastTrigger?.focus(); });
$('#game-preview-image').addEventListener('error', event => { event.target.hidden = true; });
modal.addEventListener('close', () => { $('#game-preview-image').hidden = false; });

function loadGame() {
  if (!selectedGame?.playUrl) return;
  gameStatus.textContent = `Loading ${selectedGame.name} from Cryalune…`;
  $('#game-player-title').textContent = selectedGame.name;
  frame.title = `${selectedGame.name} game`;
  frame.src = selectedGame.playUrl;
}

$('#game-preview-test').addEventListener('click', () => {
  if (!selectedGame?.playUrl) return;
  modal.close();
  player.showModal();
  loadGame();
});

frame.addEventListener('load', () => {
  if (!player.open || frame.getAttribute('src') !== selectedGame?.playUrl) return;
  // Give the original 2048 start-up animation a frame to create its first tiles.
  setTimeout(() => {
    if (!player.open || frame.getAttribute('src') !== selectedGame?.playUrl) return;
    try {
      const game = frame.contentDocument;
      if (selectedGame.id === '2048' && (!game?.querySelector('.game-container') || !frame.contentWindow?.GameManager)) {
        gameStatus.textContent = 'The game did not initialize. Close and select Play to try again.';
        return;
      }
      gameStatus.textContent = selectedGame.id === 'snowrider3d'
        ? 'Snow Rider page opened. The game engine is still loading.'
        : selectedGame.id === '2048'
          ? '2048 loaded. Use the arrow keys or swipe to move tiles.'
          : `${selectedGame.name} opened. Follow the in-game instructions to play.`;
      frame.contentWindow.focus();
    } catch {
      gameStatus.textContent = 'The game opened. Check whether the tiles respond to your controls.';
    }
  }, 350);
});

window.addEventListener('message', event => {
  if (!player.open || event.origin !== location.origin || event.source !== frame.contentWindow) return;
  if (event.data?.type !== 'cryalune-game-status' || event.data.game !== selectedGame?.id) return;
  if (event.data.status === 'ready' || event.data.status === 'error') gameStatus.textContent = event.data.text;
});

$('#game-close').addEventListener('click', () => player.close());
player.addEventListener('close', () => {
  frame.removeAttribute('src');
  frame.src = 'about:blank';
  if (selectedGame) {
    modal.showModal();
    $('#game-preview-test').focus();
  }
});

// Do not create game artwork or player resources until this page is opened.
let galleryRendered = false;
function ensureGallery() {
  if (gamesView.hidden || galleryRendered) return;
  galleryRendered = true;
  renderGames();
}
new MutationObserver(ensureGallery).observe(gamesView, {attributes:true, attributeFilter:['hidden']});
new MutationObserver(() => {
  galleryRendered = false;
  ensureGallery();
}).observe(document.documentElement, {attributes:true, attributeFilter:['class']});
ensureGallery();
