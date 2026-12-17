// ===== PixelPulse Arcade: three small games sharing one page =====
const stage = document.getElementById('stage');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const labelEl = document.getElementById('label');
const helpEl = document.getElementById('help');
const overlay = document.getElementById('over');
const overText = document.getElementById('over-text');
const againBtn = document.getElementById('again');
const tabs = document.querySelectorAll('[data-game]');

const rand = n => Math.floor(Math.random() * n);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- saved scores (shared with the leaderboard we build later) ----------
function loadScores() {
    try { return JSON.parse(localStorage.getItem('pp_scores')) || {}; } catch { return {}; }
}
function saveResult(game, score, lowerIsBetter) {
    const all = loadScores();
    const rec = all[game] || { best: null, plays: 0 };
    const prev = rec.best;
    rec.plays++;
    const isBest = prev === null || (lowerIsBetter ? score < prev : score > prev);
    if (isBest) rec.best = score;
    all[game] = rec;
    try { localStorage.setItem('pp_scores', JSON.stringify(all)); } catch { }
    return { best: rec.best, isBest };
}

// =====================================================================
// GAME 1: Neon Serpent (canvas + a fixed-step game loop)
// =====================================================================
function snakeGame(stage, hud) {
    const N = 20, S = 24;                         // 20x20 grid, 24px per cell
    const c = document.createElement('canvas');
    c.width = c.height = N * S;
    c.className = 'game-canvas';
    c.style.setProperty('--ar', 1);
    stage.appendChild(c);
    const ctx = c.getContext('2d');

    let snake, dir, nextDir, food, score, alive, acc, last, raf;

    function placeFood() {
        do { food = { x: rand(N), y: rand(N) }; }
        while (snake.some(s => s.x === food.x && s.y === food.y));
    }
    function reset() {
        snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
        dir = nextDir = { x: 1, y: 0 };
        score = 0; alive = true; acc = 0; last = performance.now();
        placeFood();
        hud.setScore(0);
    }

    function step() {                              // moves the snake by one cell
        dir = nextDir;
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        const hitWall = head.x < 0 || head.y < 0 || head.x >= N || head.y >= N;
        const hitSelf = snake.some(s => s.x === head.x && s.y === head.y);
        if (hitWall || hitSelf) { alive = false; hud.gameOver(score); return; }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
            score++; hud.setScore(score); placeFood();   // ate: grow (we do not remove the tail)
        } else {
            snake.pop();
        }
    }

    function draw() {
        ctx.fillStyle = '#0b0d17';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.strokeStyle = 'rgba(255,255,255,.04)';
        ctx.lineWidth = 1;
        for (let i = 1; i < N; i++) {
            ctx.beginPath();
            ctx.moveTo(i * S, 0); ctx.lineTo(i * S, c.height);
            ctx.moveTo(0, i * S); ctx.lineTo(c.width, i * S);
            ctx.stroke();
        }
        const pulse = 1 + 0.15 * Math.sin(performance.now() / 160);   // food gently pulses
        ctx.shadowColor = '#ff4d8d'; ctx.shadowBlur = 18; ctx.fillStyle = '#ff4d8d';
        ctx.beginPath();
        ctx.arc(food.x * S + S / 2, food.y * S + S / 2, S * 0.32 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = '#00e5c3'; ctx.shadowBlur = 12;
        snake.forEach((s, i) => {
            ctx.fillStyle = i === 0 ? '#ffffff' : `hsl(${170 - i * 3} 90% ${55 - Math.min(i, 20)}%)`;
            ctx.beginPath();
            ctx.roundRect(s.x * S + 2, s.y * S + 2, S - 4, S - 4, 6);
            ctx.fill();
        });
        ctx.shadowBlur = 0;
    }

    function loop(now) {
        const stepMs = Math.max(55, 130 - score * 3);   // gets faster as you score
        acc += Math.min(now - last, 100);               // cap so a hidden tab can't cause a jump
        last = now;
        while (alive && acc >= stepMs) { acc -= stepMs; step(); }
        draw();
        raf = requestAnimationFrame(loop);
    }

    const KEYS = {
        ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1],
        ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0]
    };
    function turn(dx, dy) {
        if (dx + dir.x === 0 && dy + dir.y === 0) return;   // no instant 180-degree turn
        nextDir = { x: dx, y: dy };
    }
    function onKey(e) {
        const k = KEYS[e.key] || KEYS[e.key.toLowerCase()];
        if (k) { e.preventDefault(); turn(k[0], k[1]); }
    }
    // swipe support for phones
    let sx, sy;
    c.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
    c.addEventListener('pointerup', e => {
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
        Math.abs(dx) > Math.abs(dy) ? turn(Math.sign(dx), 0) : turn(0, Math.sign(dy));
    });

    window.addEventListener('keydown', onKey);
    reset();
    raf = requestAnimationFrame(loop);

    return {
        restart: reset,
        stop() { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); c.remove(); }
    };
}

// =====================================================================
// GAME 2: Meteor Dodge (canvas + delta-time animation)
// =====================================================================
function dodgeGame(stage, hud) {
    const W = 480, H = 600;
    const c = document.createElement('canvas');
    c.width = W; c.height = H; c.className = 'game-canvas';
    c.style.setProperty('--ar', W / H);          // aspect ratio, used by the CSS
    stage.appendChild(c);
    const ctx = c.getContext('2d');

    const P = { w: 56, h: 16, y: H - 44 };
    const stars = Array.from({ length: 50 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 0.5 + Math.random() * 1.5 }));
    let px, meteors, score, spawnT, alive, last, raf, targetX = null;
    const held = { left: false, right: false };

    function reset() {
        px = W / 2; meteors = []; score = 0; spawnT = 0.5; alive = true; last = performance.now();
        hud.setScore('0.0');
    }

    function update(dt) {                           // dt = seconds since the last frame
        score += dt;
        hud.setScore(score.toFixed(1));
        const speedUp = 1 + score / 25;               // difficulty rises with time

        if (held.left) px -= 380 * dt;
        if (held.right) px += 380 * dt;
        if (targetX !== null && !held.left && !held.right) px += (targetX - px) * Math.min(1, dt * 14);
        px = clamp(px, P.w / 2, W - P.w / 2);

        spawnT -= dt;
        if (spawnT <= 0) {
            spawnT = Math.max(0.22, 0.75 - score / 60);
            meteors.push({
                x: Math.random() * W, y: -30, r: 10 + Math.random() * 16,
                vy: (150 + Math.random() * 110) * speedUp, vx: (Math.random() - 0.5) * 70
            });
        }
        for (const m of meteors) { m.x += m.vx * dt; m.y += m.vy * dt; }
        meteors = meteors.filter(m => m.y < H + 50);

        // circle-vs-rectangle collision: find the closest point on the ship to the meteor
        for (const m of meteors) {
            const cx = clamp(m.x, px - P.w / 2, px + P.w / 2);
            const cy = clamp(m.y, P.y, P.y + P.h);
            if (Math.hypot(m.x - cx, m.y - cy) < m.r * 0.9) {
                alive = false;
                hud.gameOver(Math.round(score * 10) / 10);
                break;
            }
        }
    }

    function draw(dt) {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#0b0d17'); g.addColorStop(1, '#1b1640');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = 'rgba(255,255,255,.7)';
        for (const s of stars) {                      // slowly scrolling star field
            s.y += s.s * 25 * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
            ctx.fillRect(s.x, s.y, s.s, s.s);
        }
        for (const m of meteors) {
            const rg = ctx.createRadialGradient(m.x - m.r / 3, m.y - m.r / 3, 2, m.x, m.y, m.r);
            rg.addColorStop(0, '#ffd08a'); rg.addColorStop(1, '#c2410c');
            ctx.fillStyle = rg; ctx.shadowColor = '#ff7a2f'; ctx.shadowBlur = 16;
            ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.shadowColor = '#00e5c3'; ctx.shadowBlur = 18; ctx.fillStyle = '#00e5c3';
        ctx.beginPath();                              // the ship is a triangle
        ctx.moveTo(px, P.y - 14);
        ctx.lineTo(px + P.w / 2, P.y + P.h);
        ctx.lineTo(px - P.w / 2, P.y + P.h);
        ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0;
    }

    function loop(now) {
        const dt = Math.min(0.05, (now - last) / 1000);   // seconds, capped for hidden tabs
        last = now;
        if (alive) update(dt);
        draw(dt);
        raf = requestAnimationFrame(loop);
    }

    function onDown(e) {
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') { held.left = true; e.preventDefault(); }
        if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') { held.right = true; e.preventDefault(); }
    }
    function onUp(e) {
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') held.left = false;
        if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') held.right = false;
    }
    function onMove(e) {
        const r = c.getBoundingClientRect();
        targetX = (e.clientX - r.left) * (W / r.width);
    }
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    c.addEventListener('pointermove', onMove);
    c.addEventListener('pointerdown', onMove);

    reset();
    raf = requestAnimationFrame(loop);

    return {
        restart: reset,
        stop() {
            cancelAnimationFrame(raf);
            window.removeEventListener('keydown', onDown);
            window.removeEventListener('keyup', onUp);
            c.remove();
        }
    };
}

// =====================================================================
// GAME 3: Memory Flip (plain HTML buttons, no canvas)
// =====================================================================
function memoryGame(stage, hud) {
    const wrap = document.createElement('div');
    wrap.className = 'memory';
    stage.appendChild(wrap);
    const icons = ['🎮', '🕹️', '👾', '🚀', '🏆', '⚡', '🔥', '💎'];
    let first = null, lock = false, moves = 0, matched = 0;

    function build() {
        const deck = [...icons, ...icons];
        for (let i = deck.length - 1; i > 0; i--) {   // Fisher-Yates shuffle
            const j = rand(i + 1);
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        wrap.innerHTML = '';
        first = null; lock = false; moves = 0; matched = 0;
        hud.setScore(0);
        deck.forEach((icon, i) => {
            const b = document.createElement('button');
            b.textContent = '?';
            b.dataset.icon = icon;
            b.setAttribute('aria-label', `Card ${i + 1}, face down`);
            b.onclick = () => flip(b, i);
            wrap.appendChild(b);
        });
    }

    function flip(btn, i) {
        if (lock || btn.classList.contains('flipped') || btn.classList.contains('matched')) return;
        btn.classList.add('flipped');
        btn.textContent = btn.dataset.icon;
        btn.setAttribute('aria-label', `Card ${i + 1}, ${btn.dataset.icon}`);
        if (!first) { first = btn; return; }

        moves++; hud.setScore(moves);
        const a = first;                              // keep a safe copy of the first card
        first = null;
        if (a.dataset.icon === btn.dataset.icon) {
            a.classList.add('matched'); btn.classList.add('matched');
            matched++;
            if (matched === icons.length) hud.gameOver(moves);
        } else {
            lock = true;                                // ignore clicks while the wrong pair is shown
            setTimeout(() => {
                [a, btn].forEach(b => { b.classList.remove('flipped'); b.textContent = '?'; });
                lock = false;
            }, 700);
        }
    }

    build();
    return { restart: build, stop() { wrap.remove(); } };
}

// =====================================================================
// Page controller: tabs, score bar, game-over screen
// =====================================================================
const impls = {
    snake: { start: snakeGame, label: 'Score', lower: false, help: 'Arrow keys or WASD to steer (swipe on a phone). Eat the pink pixels.' },
    dodge: { start: dodgeGame, label: 'Seconds', lower: false, help: 'Move with the arrow keys, A/D, or your mouse. Survive as long as you can.' },
    memory: { start: memoryGame, label: 'Moves', lower: true, help: 'Click two cards at a time. Fewer moves is better.' }
};
let active = 'snake', current = null;

const hud = {
    setScore(v) { scoreEl.textContent = v; },
    gameOver(score) {
        const { best, isBest } = saveResult(active, score, impls[active].lower);
        bestEl.textContent = best;
        overText.innerHTML = `${isBest ? 'New best! ' : 'Game over. '}${impls[active].label}: <b>${score}</b>`;
        overlay.hidden = false;
        againBtn.focus();
    }
};

function showBest() {
    const rec = loadScores()[active];
    bestEl.textContent = rec && rec.best !== null ? rec.best : '-';
}

function select(name) {
    if (!impls[name]) name = 'snake';
    if (current) current.stop();
    active = name;
    stage.innerHTML = '';
    overlay.hidden = true;
    tabs.forEach(t => {
        const on = t.dataset.game === name;
        t.classList.toggle('active', on);
        t.setAttribute('aria-pressed', on);
    });
    labelEl.textContent = impls[name].label;
    helpEl.textContent = impls[name].help;
    showBest();
    current = impls[name].start(stage, hud);
    try { history.replaceState(null, '', '?game=' + name); } catch { }
}

tabs.forEach(t => t.onclick = () => select(t.dataset.game));
againBtn.onclick = () => { overlay.hidden = true; current.restart(); };

select(new URLSearchParams(location.search).get('game') || 'snake');