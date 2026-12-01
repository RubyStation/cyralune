// Game artwork is saved locally from PeteZah's public game-cover collection.
// 2048 has an isolated local gameplay test. Other covers remain previews until
// they have been tested on both desktop and Chromebook.
const GAMES = [
  {id:'2048', name:'2048', category:'Puzzle', description:'Join matching tiles and reach 2048.', cover:'./games/2048/meta/apple-touch-icon.png', testUrl:'./games/2048/index.html'},
  {id:'snowrider3d', name:'Snow Rider 3D', category:'Arcade', description:'A downhill winter arcade favorite.'},
  {id:'polytrack', name:'PolyTrack', category:'Driving', description:'Minimal racing, sharp turns, and time trials.'},
  {id:'geometrydash', name:'Geometry Dash', category:'Arcade', description:'A fast-paced rhythm platforming favorite.'},
  {id:'subwaysurfers', name:'Subway Surfers', category:'Arcade', description:'The classic endless-running adventure.'},
  {id:'cookieclicker', name:'Cookie Clicker', category:'Other', description:'The original incremental clicking phenomenon.'},
  {id:'crossyroad', name:'Crossy Road', category:'Arcade', description:'Hop through traffic in this arcade classic.'},
  {id:'run3', name:'Run 3', category:'Platformer', description:'Run and jump through twisting space tunnels.'},
  {id:'driftboss', name:'Drift Boss', category:'Driving', description:'Precision drifts on a winding track.'},
  {id:'stickmanhook', name:'Stickman Hook', category:'Platformer', description:'Swing across obstacles and keep your momentum.'},
  {id:'basketrandom', name:'Basket Random', category:'Sports', description:'Chaotic, playful basketball challenges.'},
  {id:'soccerrandom', name:'Soccer Random', category:'Sports', description:'Quick matches with unpredictable physics.'},
  {id:'retrohighway', name:'Retro Highway', category:'Driving', description:'A pixel-art arcade motorcycle ride.'}
];

const $ = selector => document.querySelector(selector);
const search = $('#games-query');
const grid = $('#games-grid');
const filters = $('#games-filters');
const modal = $('#game-preview-dialog');
const categories = ['All', 'Arcade', 'Driving', 'Platformer', 'Sports', 'Puzzle', 'Other'];
let category = 'All';
let lastTrigger = null;
const player = $('#game-player-dialog');
const frame = $('#game-frame');
const gameStatus = $('#game-player-status');
const TEST_GAME_URL = './games/2048/index.html';

function gameArtwork(game) {
  return game.cover || `./assets/games/${game.id}.png`;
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

function gameCard(game) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'game-cover-card';
  button.dataset.gameId = game.id;
  button.setAttribute('aria-label', `View ${game.name}${game.testUrl ? ' test' : ' artwork'}`);

  const artwork = document.createElement('span');
  artwork.className = 'game-cover-artwork';
  const fallback = document.createElement('span');
  fallback.className = 'game-cover-fallback';
  fallback.textContent = game.name;
  const image = document.createElement('img');
  image.src = gameArtwork(game);
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  image.addEventListener('error', () => image.remove());
  artwork.append(fallback, image);

  const caption = document.createElement('span');
  caption.className = 'game-cover-caption';
  const title = document.createElement('strong');
  title.textContent = game.name;
  const genre = document.createElement('small');
  genre.textContent = game.category;
  caption.append(title, genre);

  button.append(artwork, caption);
  button.addEventListener('click', () => {
    lastTrigger = button;
    $('#game-preview-image').src = gameArtwork(game);
    $('#game-preview-image').alt = `${game.name} game cover`;
    $('#game-preview-title').textContent = game.name;
    $('#game-preview-description').textContent = game.description;
    $('#game-preview-kicker').textContent = game.testUrl ? 'FIRST GAMEPLAY TEST' : 'GAME ARTWORK PREVIEW';
    $('#game-preview-note').textContent = game.testUrl
      ? 'The 2048 game runs from files saved inside Cryalune. Test its controls and score on your Chromebook before we enable the regular Play button.'
      : 'Gameplay is coming later. This preview shows the original game cover without changing the artwork.';
    $('#game-preview-test').hidden = !game.testUrl;
    modal.showModal();
  });
  return button;
}

function renderGames() {
  const query = search.value.trim().toLocaleLowerCase();
  const matching = GAMES.filter(game =>
    (category === 'All' || category === game.category) &&
    (!query || `${game.name} ${game.category}`.toLocaleLowerCase().includes(query))
  );
  grid.replaceChildren(...matching.map(gameCard));
  $('#games-count').textContent = `${matching.length} of ${GAMES.length} games`;
  $('#games-empty').hidden = matching.length !== 0;
}

search.addEventListener('input', renderGames);
$('#game-preview-close').addEventListener('click', () => modal.close());
modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
modal.addEventListener('close', () => { lastTrigger?.focus(); });
$('#game-preview-image').addEventListener('error', event => { event.target.hidden = true; });
modal.addEventListener('close', () => { $('#game-preview-image').hidden = false; });

function loadGameTest() {
  gameStatus.textContent = 'Loading 2048 from Cryalune…';
  frame.src = TEST_GAME_URL;
}

$('#game-preview-test').addEventListener('click', () => {
  modal.close();
  player.showModal();
  loadGameTest();
});

frame.addEventListener('load', () => {
  if (!player.open || frame.getAttribute('src') !== TEST_GAME_URL) return;
  // Give the original 2048 start-up animation a frame to create its first tiles.
  setTimeout(() => {
    if (!player.open || frame.getAttribute('src') !== TEST_GAME_URL) return;
    try {
      const game = frame.contentDocument;
      if (!game?.querySelector('.game-container') || !frame.contentWindow?.GameManager) {
        gameStatus.textContent = 'The game did not initialize. Select Reload to try again.';
        return;
      }
      gameStatus.textContent = '2048 loaded. Use the arrow keys or swipe to move tiles.';
      frame.contentWindow.focus();
    } catch {
      gameStatus.textContent = 'The game opened. Check whether the tiles respond to your controls.';
    }
  }, 350);
});

$('#game-reload').addEventListener('click', loadGameTest);
$('#game-close').addEventListener('click', () => player.close());
$('#game-fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement === player) await document.exitFullscreen();
    else await player.requestFullscreen();
  } catch {
    gameStatus.textContent = 'Fullscreen is unavailable here. You can still play in the window.';
  }
});
player.addEventListener('close', () => {
  if (document.fullscreenElement === player) document.exitFullscreen().catch(() => {});
  frame.removeAttribute('src');
  frame.src = 'about:blank';
  lastTrigger?.focus();
});

renderFilters();
renderGames();
