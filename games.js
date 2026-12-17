const playGrid = document.getElementById('play-grid');
const soonGrid = document.getElementById('soon-grid');
const playSection = document.getElementById('play-section');
const soonSection = document.getElementById('soon-section');
const search = document.getElementById('search');
const genreSel = document.getElementById('genre');
const sortSel = document.getElementById('sort');
const empty = document.getElementById('empty');
const stats = document.getElementById('stats');
const featured = document.getElementById('featured');
const toast = document.getElementById('toast');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
let wishlist = readJSON('wishlist', []);

// ---------- helpers ----------
const launchDate = g => new Date(g.releaseDate + 'T00:00:00');
const prettyDate = g => launchDate(g).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
function daysLeft(g) { return Math.ceil((launchDate(g) - new Date()) / 86400000); }
function initials(title) {
    const skip = ['of', 'the', 'and', 'a', 'to'];
    return title.split(/[\s:]+/).filter(w => w && !skip.includes(w.toLowerCase()))
        .slice(0, 3).map(w => w[0]).join('').toUpperCase();
}
function officialLink(g) {
    return g.url || 'https://www.google.com/search?q=' + encodeURIComponent(g.title + ' official site');
}
function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => toast.classList.remove('show'), 2200);
}
function bestScoreText(g) {
    const rec = readJSON('pp_scores', {})[g.gameKey];
    return rec && rec.best !== null && rec.best !== undefined
        ? `Your best: ${rec.best}` : 'Be the first to set a score';
}

// ---------- genre dropdown built from the data ----------
[...new Set(GAMES.map(g => g.genre))].forEach(g => {
    genreSel.insertAdjacentHTML('beforeend', `<option value="${g}">${g}</option>`);
});

// ---------- featured banner with live countdown (upcoming games only) ----------
const nextGame = GAMES.filter(g => g.status === 'upcoming' && launchDate(g) > new Date())
    .sort((a, b) => launchDate(a) - launchDate(b))[0];

function renderFeatured() {
    if (!nextGame) return;
    featured.hidden = false;
    featured.style.setProperty('--hue', nextGame.hue);
    featured.innerHTML = `
    <div>
      <p class="eyebrow">Next big launch</p>
      <h2>${nextGame.title}</h2>
      <p class="meta">${nextGame.studio} · ${nextGame.platform} · ${prettyDate(nextGame)}</p>
    </div>
    <div class="countdown" role="timer" aria-label="Time until ${nextGame.title} launches">
      <div><b id="cd-d">0</b><span>days</span></div>
      <div><b id="cd-h">0</b><span>hours</span></div>
      <div><b id="cd-m">0</b><span>min</span></div>
      <div><b id="cd-s">0</b><span>sec</span></div>
    </div>`;
    tick();
    setInterval(tick, 1000);
}
function tick() {
    let s = Math.max(0, Math.floor((launchDate(nextGame) - new Date()) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    document.getElementById('cd-d').textContent = d;
    document.getElementById('cd-h').textContent = String(h).padStart(2, '0');
    document.getElementById('cd-m').textContent = String(m).padStart(2, '0');
    document.getElementById('cd-s').textContent = String(s).padStart(2, '0');
}

// ---------- one card, three kinds ----------
function cardHTML(g, i) {
    let pill, info, actions;

    if (g.status === 'playable') {
        pill = 'Play here';
        info = `<p class="launch">${bestScoreText(g)}</p>`;
        actions = `<a class="btn primary" href="${g.play}">▶ Play now</a>`;
    } else if (g.status === 'launched') {
        pill = 'Live now';
        info = `<p class="launch">Out now · Free to play</p>`;
        actions = `<a class="btn primary" href="${g.url}" target="_blank" rel="noopener">▶ Play on Steam</a>`;
    } else {
        const d = daysLeft(g);
        pill = d > 1 ? `${d} days` : d === 1 ? 'Tomorrow' : 'Out now';
        const on = wishlist.includes(g.id);
        info = `<p class="launch">${prettyDate(g)}</p>`;
        actions = `
      <button class="btn wish ${on ? 'on' : ''}" data-id="${g.id}" aria-pressed="${on}">
        ${on ? '♥ Wishlisted' : '♡ Wishlist'}
      </button>
      <a class="btn" href="${officialLink(g)}" target="_blank" rel="noopener">Find official info</a>`;
    }

    return `
    <article class="card" style="--hue:${g.hue}; --i:${i}">
      <div class="card-top">
        <span class="badge">${g.genre}</span>
        <span class="pill">${pill}</span>
        <span class="mark" aria-hidden="true">${initials(g.title)}</span>
      </div>
      <div class="card-body">
        <h3>${g.title}</h3>
        <p class="meta">${g.studio} · ${g.platform}</p>
        <p>${g.description}</p>
        ${info}
        <div class="card-actions">${actions}</div>
      </div>
    </article>`;
}

function render(firstLoad = false) {
    const q = search.value.toLowerCase().trim();
    const genre = genreSel.value;

    let list = GAMES.filter(g =>
        (genre === 'all' || g.genre === genre) &&
        (g.title + ' ' + g.description + ' ' + g.studio).toLowerCase().includes(q));

    const byTitle = (a, b) => a.title.localeCompare(b.title);
    const byDate = (a, b) => launchDate(a) - launchDate(b);

    const playList = list.filter(g => g.status !== 'upcoming');
    const soonList = list.filter(g => g.status === 'upcoming').sort(byDate);
    if (sortSel.value === 'az') { playList.sort(byTitle); soonList.sort(byTitle); }

    [playGrid, soonGrid].forEach(gr => gr.classList.toggle('enter', firstLoad));
    playGrid.innerHTML = playList.map(cardHTML).join('');
    soonGrid.innerHTML = soonList.map(cardHTML).join('');

    playSection.hidden = playList.length === 0;
    soonSection.hidden = soonList.length === 0;
    empty.hidden = list.length > 0;
    stats.textContent = `${list.length} of ${GAMES.length} games · ${wishlist.length} wishlisted`;
    addTilt();
}

// 3D tilt: the card leans toward the mouse (skipped if the user prefers reduced motion)
function addTilt() {
    if (reduceMotion) return;
    document.querySelectorAll('.card').forEach(card => {
        card.onmousemove = e => {
            const r = card.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5;
            const y = (e.clientY - r.top) / r.height - 0.5;
            card.style.setProperty('--ry', (x * 10) + 'deg');
            card.style.setProperty('--rx', (-y * 10) + 'deg');
        };
        card.onmouseleave = () => {
            card.style.setProperty('--rx', '0deg');
            card.style.setProperty('--ry', '0deg');
        };
    });
}

// One listener on the whole page handles every wishlist button
document.querySelector('main').addEventListener('click', e => {
    const btn = e.target.closest('.wish');
    if (!btn) return;
    const id = btn.dataset.id;
    const game = GAMES.find(g => g.id === id);
    const adding = !wishlist.includes(id);
    wishlist = adding ? [...wishlist, id] : wishlist.filter(x => x !== id);
    try { localStorage.setItem('wishlist', JSON.stringify(wishlist)); } catch { }
    render();
    document.querySelector(`[data-id="${id}"]`)?.focus();   // keep keyboard focus where it was
    showToast(adding ? `♥ ${game.title} added to your wishlist` : `${game.title} removed from your wishlist`);
});

search.oninput = () => render();
genreSel.onchange = () => render();
sortSel.onchange = () => render();

renderFeatured();
render(true);