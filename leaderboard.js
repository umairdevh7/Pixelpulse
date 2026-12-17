const BOARDS = {
    snake: { name: 'Neon Serpent', head: 'Score', lower: false, fmt: v => v + ' pts', target: 20, goal: 'Score 20 points in Neon Serpent' },
    dodge: { name: 'Meteor Dodge', head: 'Time survived', lower: false, fmt: v => v.toFixed(1) + ' s', target: 30, goal: 'Survive 30 seconds in Meteor Dodge' },
    memory: { name: 'Memory Flip', head: 'Moves', lower: true, fmt: v => v + ' moves', target: 14, goal: 'Finish Memory Flip in 14 moves or fewer' },
    xp: { name: 'Overall XP', head: 'XP', lower: false, fmt: v => v + ' XP' }
};

function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const scores = readJSON('pp_scores', {});

// ---------- weekly challenge: one game per week, rotating ----------
function renderChallenge() {
    const games = ['snake', 'dodge', 'memory'];
    const week = Math.floor(Date.now() / (7 * 86400000));
    const key = games[week % 3];
    const b = BOARDS[key];
    const best = scores[key] ? scores[key].best : null;
    const met = best !== null && best !== undefined && (b.lower ? best <= b.target : best >= b.target);
    const pct = best == null ? 0 : met ? 100 : Math.round((b.lower ? b.target / best : best / b.target) * 100);

    const msLeft = (week + 1) * 7 * 86400000 - Date.now();
    const days = Math.floor(msLeft / 86400000), hours = Math.floor(msLeft % 86400000 / 3600000);

    if (met) PP.award('weekly-' + week, 25, 'Weekly challenge complete!');

    document.getElementById('challenge').innerHTML = `
    <div>
      <p class="hint">Weekly challenge · resets in ${days}d ${hours}h</p>
      <h2>${b.goal}</h2>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Challenge progress"><i style="width:${pct}%"></i></div>
      <p class="hint" style="margin-top:6px">${met ? 'Challenge complete! +25 XP' : best == null ? 'Not started yet' : `Your best: ${b.fmt(best)}`}</p>
    </div>
    <a class="btn primary" href="play.html?game=${key}">${met ? 'Play again' : '▶ Play now'}</a>`;
}

// ---------- leaderboard table ----------
function entriesFor(id) {
    const b = BOARDS[id];
    const list = DEMO[id].map(([name, score]) => ({ name, score, you: false }));
    let mine = null;
    if (id === 'xp') { const xp = PP.progress().xp; if (xp > 0) mine = xp; }
    else if (scores[id] && scores[id].best != null) mine = scores[id].best;
    if (mine !== null) {
        const user = PP.user();
        list.push({ name: user ? user.name : 'You (guest)', score: mine, you: true });
    }
    list.sort((x, y) => b.lower ? x.score - y.score : y.score - x.score);
    return { list, hasMine: mine !== null };
}

function showBoard(id) {
    if (!BOARDS[id]) id = 'snake';
    const b = BOARDS[id];
    const { list, hasMine } = entriesFor(id);
    const medals = ['🥇', '🥈', '🥉'];

    document.querySelectorAll('[data-board]').forEach(btn => {
        const on = btn.dataset.board === id;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', on);
    });
    document.getElementById('score-head').textContent = b.head;
    document.getElementById('board-caption').textContent = `${b.name} leaderboard`;
    document.getElementById('rows').innerHTML = list.map((p, i) => `
    <tr class="${p.you ? 'you' : ''}">
      <th scope="row">${i < 3 ? `<span class="medal" aria-hidden="true">${medals[i]}</span> ` : ''}${i + 1}</th>
      <td>${esc(p.name)}${p.you ? ' (you)' : ''}</td>
      <td class="num-col">${b.fmt(p.score)}</td>
    </tr>`).join('');
    document.getElementById('board-note').innerHTML = hasMine ? ''
        : id === 'xp' ? 'Earn some XP to appear on this board. <a href="journey.html" style="color:var(--accent2)">Start the journey</a>'
            : `You are not on this board yet. <a href="play.html?game=${id}" style="color:var(--accent2)">Play ${b.name}</a> to get a rank.`;
    try { history.replaceState(null, '', '?board=' + id); } catch { }
}

document.querySelectorAll('[data-board]').forEach(btn => btn.onclick = () => showBoard(btn.dataset.board));
renderChallenge();
showBoard(new URLSearchParams(location.search).get('board') || 'snake');