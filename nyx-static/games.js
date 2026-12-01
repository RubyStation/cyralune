// Game artwork is saved locally from PeteZah's public game-cover collection.
// This section previews the collection; it intentionally does not claim that
// the corresponding games are hosted or playable on Cryalune yet.
const GAMES = [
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
const categories = ['All', 'Arcade', 'Driving', 'Platformer', 'Sports', 'Other'];
let category = 'All';
let lastTrigger = null;

function gameArtwork(game) {
  return `./assets/games/${game.id}.png`;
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
  button.setAttribute('aria-label', `Preview ${game.name} artwork`);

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

renderFilters();
renderGames();
