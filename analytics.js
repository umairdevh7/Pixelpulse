function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
const scores = readJSON('pp_scores', {});
const wishlist = readJSON('wishlist', []);
const prog = PP.progress();
const L = PP.level();
const done = Object.keys(prog.done);
const has = prefix => done.some(k => k.startsWith(prefix));
const GAME_NAMES = { snake: 'Neon Serpent', dodge: 'Meteor Dodge', memory: 'Memory Flip' };

const rounds = Object.values(scores).reduce((sum, r) => sum + (r.plays || 0), 0);
const lessons = done.filter(k => k.startsWith('learn-')).length;
const badges = [!!PP.user(), has('play-'), has('wish-'), prog.done['studio-save'], lessons === 3, prog.done['journey-complete']].filter(Boolean).length;

document.getElementById('empty-note').hidden = !(prog.xp === 0 && rounds === 0);

// ---------- summary tiles ----------
document.getElementById('tiles').innerHTML = [
    [prog.xp, 'Total XP'], [`Lv ${L.level}`, `Rank: ${L.rank}`], [rounds, 'Rounds played'],
    [wishlist.length, 'Games wishlisted'], [`${lessons} / 3`, 'Lessons learned'], [`${badges} / 6`, 'Badges earned']
].map(([v, label]) => `<div class="tile"><b>${v}</b><span>${label}</span></div>`).join('');

// ---------- horizontal bar chart made from plain HTML ----------
function bars(id, rows, unit = '') {
    const max = Math.max(1, ...rows.map(r => r.value));
    const el = document.getElementById(id);
    el.innerHTML = rows.map(r => `
    <div class="hbar">
      <span>${r.label}</span>
      <span class="track"><span class="fill" data-w="${r.value / max * 100}%"></span></span>
      <span class="val">${r.value}${unit}</span>
    </div>`).join('');
    // set the width one moment later so the bars animate from 0
    setTimeout(() => el.querySelectorAll('.fill').forEach(f => f.style.width = f.dataset.w), 60);
}

// 1) where XP came from
const cats = { Account: 0, Games: 0, Wishlist: 0, Studio: 0, Learning: 0, Bonuses: 0 };
done.forEach(k => {
    if (k === 'signup') cats.Account += 50;
    else if (k.startsWith('play-')) cats.Games += 10;
    else if (k.startsWith('wish-')) cats.Wishlist += 5;
    else if (k === 'studio-save') cats.Studio += 15;
    else if (k.startsWith('learn-')) cats.Learning += 10;
    else if (k === 'journey-complete') cats.Bonuses += 50;
    else if (k.startsWith('weekly-')) cats.Bonuses += 25;
    else if (k === 'feedback') cats.Bonuses += 5;
});
bars('chart-xp', Object.entries(cats).map(([label, value]) => ({ label, value })), ' XP');

// 2) rounds per game
bars('chart-plays', Object.keys(GAME_NAMES).map(g => ({ label: GAME_NAMES[g], value: (scores[g] && scores[g].plays) || 0 })));

// 3) rank on each board (compared with the sample players)
const LOWER = { memory: true };
document.getElementById('ranks').innerHTML = Object.keys(GAME_NAMES).map(g => {
    const best = scores[g] ? scores[g].best : null;
    if (best == null) return `<div class="rank-row"><span>${GAME_NAMES[g]}</span><span class="hint">Not ranked yet</span></div>`;
    const better = DEMO[g].filter(([, s]) => LOWER[g] ? s < best : s > best).length;
    return `<div class="rank-row"><span>${GAME_NAMES[g]} <small class="hint">best ${best}</small></span><span>Rank <b>#${better + 1}</b> of ${DEMO[g].length + 1}</span></div>`;
}).join('');

// 4) most wishlisted launches (sample numbers + your own picks)
const SAMPLE_WISHES = { 'metro-2039': 128, 'spyro-realm-beyond': 96, 'ff7-revelation': 184, 'god-of-war-laufey': 211 };
bars('chart-wish', GAMES.filter(g => g.status === 'upcoming').map(g => ({
    label: g.title,
    value: (SAMPLE_WISHES[g.id] || 50) + (wishlist.includes(g.id) ? 1 : 0)
})));