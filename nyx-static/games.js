// Game artwork is saved locally from PeteZah's public game-cover collection.
// Playable games use self-hosted files (including builds from PeteZah's library).
// Other game covers remain previews until their full files are verified.
const GAMES = [
  {id:'2048', name:'2048', category:'Puzzle', description:'Join matching tiles and reach 2048.', cover:'./games/2048/meta/apple-touch-icon.png', playUrl:'./games/2048/index.html'},
  {id:'snowrider3d', name:'Snow Rider 3D', category:'Arcade', description:'A downhill winter arcade favorite.', playUrl:'./games/snowrider3d/index.html?v=20261201-3'},
  {id:'polytrack', name:'PolyTrack', category:'Driving', description:'Minimal racing, sharp turns, and time trials.', playUrl:'./games/polytrack/index.html'},
  {id:'geometrydash', name:'Geometry Dash', category:'Arcade', description:'A fast-paced rhythm platforming favorite.'},
  {id:'subwaysurfers', name:'Subway Surfers', category:'Arcade', description:'The classic endless-running adventure.', playUrl:'./games/subwaysurfers/index.html?v=20261204-1'},
  {id:'cookieclicker', name:'Cookie Clicker', category:'Other', description:'The original incremental clicking phenomenon.'},
  {id:'crossyroad', name:'Crossy Road', category:'Arcade', description:'Hop through traffic in this arcade classic.', playUrl:'./games/crossyroad/index.html'},
  {id:'run3', name:'Run 3', category:'Platformer', description:'Run and jump through twisting space tunnels.'},
  {id:'driftboss', name:'Drift Boss', category:'Driving', description:'Precision drifts on a winding track.', playUrl:'./games/driftboss/index.html'},
  {id:'stickmanhook', name:'Stickman Hook', category:'Platformer', description:'Swing across obstacles and keep your momentum.', playUrl:'./games/stickmanhook/index.html'},
  {id:'basketrandom', name:'Basket Random', category:'Sports', description:'Chaotic, playful basketball challenges.', playUrl:'./games/basketrandom/index.html'},
  {id:'soccerrandom', name:'Soccer Random', category:'Sports', description:'Quick matches with unpredictable physics.', playUrl:'./games/soccerrandom/index.html'},
  {id:'retrohighway', name:'Retro Highway', category:'Driving', description:'A pixel-art arcade motorcycle ride.', playUrl:'./games/retrohighway/index.html'},
  // PeteZah-Games/Games-lib at 1534c55d4771fa93742120c8c0ef29d2ee48f089.
  {"id": "animal-arena", "name": "Animal Arena", "category": "Arcade", "description": "Compete in quick animal arena matches.", "playUrl": "./games/animal-arena/index.html?v=20261201-1", "cover": "./assets/games/animal-arena.webp"},
  {"id": "asmallworldcup", "name": "A Small World Cup", "category": "Sports", "description": "Flick your player to score goals.", "playUrl": "./games/asmallworldcup/index.html", "cover": "./assets/games/asmallworldcup.webp"},
  {"id": "astray", "name": "Astray", "category": "Puzzle", "description": "Guide a ball through a 3D maze.", "playUrl": "./games/astray/index.html", "cover": "./assets/games/astray.webp"},
  {"id": "ball-dodge", "name": "Ball Dodge", "category": "Arcade", "description": "Dodge obstacles and stay in play.", "playUrl": "./games/ball-dodge/index.html", "cover": "./assets/games/ball-dodge.webp"},
  {"id": "bounceback", "name": "Bounce Back", "category": "Arcade", "description": "Explore rooms and battle with a boomerang.", "playUrl": "./games/bounceback/index.html", "cover": "./assets/games/bounceback.webp"},
  {"id": "core-ball", "name": "Core Ball", "category": "Arcade", "description": "Pin each ball to the spinning core without a collision.", "playUrl": "./games/core-ball/index.html", "cover": "./assets/games/core-ball.webp"},
  {"id": "flappy-bird", "name": "Flappy Bird", "category": "Arcade", "description": "Tap to fly between the pipes.", "playUrl": "./games/flappy-bird/index.html", "cover": "./assets/games/flappy-bird.webp"},
  {"id": "google-snake", "name": "Google Snake", "category": "Arcade", "description": "Collect fruit and keep your growing snake clear of obstacles.", "playUrl": "./games/google-snake/index.html", "cover": "./assets/games/google-snake.webp"},
  {"id": "hextris", "name": "Hextris", "category": "Puzzle", "description": "Rotate the hexagon and match incoming blocks.", "playUrl": "./games/hextris/index.html", "cover": "./assets/games/hextris.webp"},
  {"id": "papery-planes", "name": "Papery Planes", "category": "Arcade", "description": "Steer a paper plane past obstacles.", "playUrl": "./games/papery-planes/index.html?v=20261201-1", "cover": "./assets/games/papery-planes.webp"},
  {"id": "shadow-trick", "name": "Shadow Trick", "category": "Platformer", "description": "Switch into a shadow to get through each level.", "playUrl": "./games/shadow-trick/index.html", "cover": "./assets/games/shadow-trick.webp"},
  {"id": "slope", "name": "Slope", "category": "Arcade", "description": "Guide a rolling ball down a fast-moving track.", "playUrl": "./games/slope/index.html", "cover": "./assets/games/slope.webp"},
  {"id": "spacehuggers", "name": "Space Huggers", "category": "Platformer", "description": "Explore procedurally generated levels in a pixel platformer.", "playUrl": "./games/spacehuggers/index.html", "cover": "./assets/games/spacehuggers.webp"},
  {"id": "chicken-merge-2", "name": "Chicken Merge 2", "category": "Other", "description": "Merge chickens and build a stronger defense.", "playUrl": "./games/chicken-merge-2/index.html?v=20261201-1", "cover": "./assets/games/chicken-merge-2.webp"},
  {"id": "super-fowlst-2", "name": "Super Fowlst 2", "category": "Arcade", "description": "Bounce through new rooms with hazards and power-ups.", "playUrl": "./games/super-fowlst-2/index.html?v=20261201-1", "cover": "./assets/games/super-fowlst-2.webp"},
  {"id": "tetris", "name": "Tetris", "category": "Puzzle", "description": "Rotate falling blocks and clear complete rows.", "playUrl": "./games/tetris/index.html", "cover": "./assets/games/tetris.webp"},
  {"id": "tightrope-theatre", "name": "Tightrope Theatre", "category": "Platformer", "description": "Balance a unicycle through tricky theater stages.", "playUrl": "./games/tightrope-theatre/index.html?v=20261201-1", "cover": "./assets/games/tightrope-theatre.webp"},
  {"id": "tunnelrush", "name": "Tunnel Rush", "category": "Arcade", "description": "Steer around obstacles in a twisting tunnel.", "playUrl": "./games/tunnelrush/index.html", "cover": "./assets/games/tunnelrush.webp"},
  {"id": "yokai-dungeon", "name": "Yokai Dungeon", "category": "Arcade", "description": "Push blocks to clear rooms full of yokai.", "playUrl": "./games/yokai-dungeon/index.html?v=20261201-1", "cover": "./assets/games/yokai-dungeon.webp"},
  {"id": "zooplop", "name": "Zooplop", "category": "Puzzle", "description": "Drop matching animals together to create bigger ones.", "playUrl": "./games/zooplop/index.html?v=20261201-1", "cover": "./assets/games/zooplop.webp"},
];

const $ = selector => document.querySelector(selector);
const search = $('#games-query');
const grid = $('#games-grid');
const favoritesGrid = $('#games-favorites-grid');
const favoritesSection = $('#games-favorites');
const favoritesKey = 'cryalune-game-favorites';
const recentKey = 'cryalune-game-recent-v1';
let recent = [];
try { const saved = JSON.parse(localStorage.getItem(recentKey)); if (Array.isArray(saved)) recent = [...new Set(saved.filter(id => typeof id === 'string'))].slice(0,8); } catch { /* optional storage */ }
const recentGrid = $('#games-recent-grid');
const recentSection = $('#games-recent');
let favorites = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(favoritesKey));
  if (Array.isArray(saved)) favorites = new Set(saved.filter(id => typeof id === 'string'));
} catch {
  // Favorites still work for the current page if storage is unavailable.
}
const filters = $('#games-filters');
const modal = $('#game-preview-dialog');
const categories = ['All', 'Arcade', 'Driving', 'Platformer', 'Sports', 'Puzzle', 'Other'];
let category = 'All';
let lastTrigger = null;
const player = $('#game-player-dialog');
const frame = $('#game-frame');
const gameStatus = $('#game-player-status');
let selectedGame = null;

function gameArtwork(game) {
  return game.cover === null ? null : game.cover || `./assets/games/${game.id}.png`;
}

function renderFilters() {
  filters.replaceChildren(...categories.map(name => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `games-filter${category === name ? ' active' : ''}`;
    button.textContent = name;
    button.setAttribute('aria-pressed', String(category === name));
    button.addEventListener('click', () => {
      category = name;
      renderFilters();
      renderGames();
    });
    return button;
  }));
}

function gameCard(game, list) {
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
  const cover = gameArtwork(game);
  if (cover && !document.documentElement.classList.contains('low-data-mode')) image.src = cover;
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

  const overlay = document.createElement('span');
  overlay.className = 'cr-game-hover';
  overlay.textContent = game.playUrl ? '▶ Play' : 'View preview';
  overlay.setAttribute('aria-hidden','true');
  artwork.append(overlay);
  button.append(artwork, caption);
  button.addEventListener('click', () => {
    selectedGame = game;
    lastTrigger = button;
    const previewImage = $('#game-preview-image');
    previewImage.hidden = !cover;
    if (cover) previewImage.src = cover;
    else previewImage.removeAttribute('src');
    previewImage.alt = cover ? `${game.name} game cover` : '';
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
  const star = document.createElement('button');
  star.type = 'button';
  star.className = 'game-favorite-button';
  star.dataset.gameId = game.id;
  const starred = favorites.has(game.id);
  star.textContent = starred ? '★' : '☆';
  star.setAttribute('aria-label', `${game.name} favorite`);
  star.setAttribute('aria-pressed', String(starred));
  star.addEventListener('click', () => {
    if (favorites.has(game.id)) favorites.delete(game.id);
    else favorites.add(game.id);
    try {
      localStorage.setItem(favoritesKey, JSON.stringify([...favorites]));
    } catch {
      // Keep the in-memory selection when storage is unavailable.
    }
    renderGames();
    const selector = `.game-favorite-button[data-game-id="${game.id}"]`;
    (list.querySelector(selector) ?? grid.querySelector(selector))?.focus();
  });

  const card = document.createElement('div');
  card.className = 'game-card';
  card.append(button, star);
  return card;
}

function renderGames() {
  const normalize = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const words = normalize(search.value).split(' ').filter(Boolean);
  const matching = GAMES.filter(game =>
    (words.length > 0 || category === 'All' || category === game.category) &&
    words.every(word => normalize(`${game.name} ${game.category} ${game.description}`).includes(word))
  );
  grid.replaceChildren(...matching.map(game => gameCard(game, grid)));
  const starred = matching.filter(game => favorites.has(game.id));
  favoritesGrid.replaceChildren(...starred.map(game => gameCard(game, favoritesGrid)));
  favoritesSection.hidden = starred.length === 0;
  if (recentGrid && recentSection) {
    const recentGames = recent.map(id => matching.find(game => game.id === id)).filter(Boolean);
    recentGrid.replaceChildren(...recentGames.map(game => gameCard(game, recentGrid)));
    recentSection.hidden = recentGames.length === 0;
  }
  $('#games-count').textContent = `${matching.length} of ${GAMES.length} games`;
  $('#games-empty').hidden = matching.length !== 0;
}

document.addEventListener('zentra:sync-export',event=>{if(event.detail)event.detail.gameFavorites=[...favorites].filter(id=>GAMES.some(g=>g.id===id)).slice(0,300);});
document.addEventListener('zentra:sync-import',event=>{if(!Array.isArray(event.detail?.gameFavorites))return;favorites=new Set(event.detail.gameFavorites.filter(id=>GAMES.some(g=>g.id===id)));try{localStorage.setItem(favoritesKey,JSON.stringify([...favorites]));}catch{}renderGames();});

document.addEventListener('zentra:profile-stats',event=>{
  if(!event.detail)return;
  event.detail.gameFavorites=favorites.size;
  event.detail.recentGames=recent.length;
});

// Count the current game catalog, distinguishing configured playable entries from previews.
document.addEventListener('zentra:portal-counts', event => {
  if (event.detail) {
    event.detail.games = GAMES.length;
    event.detail.playable = GAMES.filter(game => Boolean(game.playUrl)).length;
  }
});

// Read-only game catalog provider for Zentra universal search.
document.addEventListener('zentra:search', event => {
  const request=event.detail;
  if (!request || typeof request.query !== 'string' || !Array.isArray(request.results)) return;
  const norm=value=>String(value).normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const words=norm(request.query).split(' ').filter(Boolean);
  if (!words.length) return;
  for (const game of GAMES.filter(game=>words.every(word=>norm(game.name+' '+game.category+' '+game.description).includes(word)))) {
    request.results.push({kind:'games',name:game.name,meta:game.category+' · '+(game.playUrl?'Playable':'Preview')});
  }
});

search.addEventListener('input', renderGames);
$('#game-preview-close').addEventListener('click', () => modal.close());
modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
modal.addEventListener('close', () => {
  if (!player.open) {
    const id = selectedGame?.id;
    renderGames();
    (id && grid.querySelector('.game-cover-card[data-game-id="'+id+'"]') || lastTrigger)?.focus();
  }
});
$('#game-preview-image').addEventListener('error', event => { event.target.hidden = true; });

let launchGeneration = 0;
let loadTimer = 0;
let reportedStatus = false;
function loadGame() {
  if (!selectedGame?.playUrl) return;
  const generation = ++launchGeneration;
  reportedStatus = false;
  clearTimeout(loadTimer);
  gameStatus.textContent = `Loading ${selectedGame.name}…`;
  $('#game-player-title').textContent = selectedGame.name;
  frame.title = `${selectedGame.name} game`;
  frame.src = selectedGame.playUrl;
  loadTimer = setTimeout(() => {
    if (generation !== launchGeneration || !player.open || reportedStatus) return;
    gameStatus.textContent = 'The game is taking longer than expected. If it has not started, close it and try again. Missing files or access restrictions may prevent playback.';
  }, 20000);
}

$('#game-preview-test').addEventListener('click', () => {
  if (!selectedGame?.playUrl) return;
  recent = [selectedGame.id, ...recent.filter(id => id !== selectedGame.id)].slice(0,8);
  try { localStorage.setItem(recentKey, JSON.stringify(recent)); } catch { /* optional storage */ }
  modal.close();
  player.showModal();
  loadGame();
});

frame.addEventListener('load', () => {
  if (!player.open || frame.getAttribute('src') !== selectedGame?.playUrl) return;
  const generation = launchGeneration;
  setTimeout(() => {
    if (generation !== launchGeneration || !player.open || frame.getAttribute('src') !== selectedGame?.playUrl || reportedStatus) return;
    try {
      const game = frame.contentDocument;
      if (game && (/^\s*(404|page not found|not found)\b/i.test(game.title || '') || game.querySelector('.app-shell'))) {
        reportedStatus = true;
        clearTimeout(loadTimer);
        gameStatus.textContent = 'The game page is missing or returned the site instead. The complete game build is required.';
        return;
      }
      if (selectedGame.id === '2048' && (!game?.querySelector('.game-container') || !frame.contentWindow?.GameManager)) {
        gameStatus.textContent = '2048 has not initialized yet. Close and select Play to retry if it remains stuck.';
        return;
      }
      if (selectedGame.id === '2048') {
        reportedStatus = true; clearTimeout(loadTimer);
        gameStatus.textContent = '2048 loaded. Use the arrow keys or swipe to move tiles.';
      } else {
        gameStatus.textContent = `${selectedGame.name} page opened. Waiting for its game engine; follow the in-game instructions when ready.`;
      }
      frame.contentWindow.focus();
    } catch {
      gameStatus.textContent = 'The game page opened, but Zentra cannot verify that the engine is ready.';
    }
  }, 350);
});

frame.addEventListener('error', () => {
  if (!player.open) return;
  reportedStatus = true;clearTimeout(loadTimer);
  gameStatus.textContent = 'The game page could not load. Check your connection and access permissions.';
});

window.addEventListener('message', event => {
  if (!player.open || event.origin !== location.origin || event.source !== frame.contentWindow) return;
  if (event.data?.type !== 'cryalune-game-status' || event.data.game !== selectedGame?.id) return;
  if ((event.data.status === 'ready' || event.data.status === 'error') && typeof event.data.text === 'string') {
    reportedStatus = true; clearTimeout(loadTimer);
    gameStatus.textContent = event.data.text.slice(0, 400);
  }
});

$('#game-close').addEventListener('click', () => player.close());
player.addEventListener('close', () => {
  launchGeneration++;clearTimeout(loadTimer);reportedStatus=false;
  frame.removeAttribute('src');
  frame.src = 'about:blank';
  if (selectedGame) {
    modal.showModal();
    $('#game-preview-test').focus();
  }
});

const gamesView = document.querySelector('[data-view="games"]');
let galleryRendered = false;
function ensureGallery() {
  if (gamesView.hidden || galleryRendered) return;
  galleryRendered = true;
  renderFilters();
  renderGames();
}
new MutationObserver(ensureGallery).observe(gamesView, {attributes:true, attributeFilter:['hidden']});
new MutationObserver(() => {
  galleryRendered = false;
  ensureGallery();
}).observe(document.documentElement, {attributes:true, attributeFilter:['class']});
ensureGallery();
