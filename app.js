/**
 * SIGMA OS — RESTORE SESSION
 * A fake-OS hacking puzzle game. No external dependencies.
 */

// ============================================================
// RANDOM RUN DATA
// ============================================================
const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];
const hex = (len) => Array.from({ length: len }, () => rand(16).toString(16)).join('');
const alnum = (len) => Array.from({ length: len }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[rand(31)]).join('');
const reverse = (s) => s.split('').reverse().join('');
const pad2 = (n) => String(n).padStart(2, '0');
const fmtTime = (sec) => `${pad2(Math.floor(sec / 60))}:${pad2(Math.floor(sec % 60))}`;
const escapeHtml = (s) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const FULL_HASH = hex(32);
const PET = pick(['biscuit', 'nebula', 'pixel', 'waffles', 'mochi', 'gizmo', 'pickles']);

const CONFIG = {
    FULL_HASH,
    SEGMENTS: [0, 1, 2, 3].map(i => FULL_HASH.substring(i * 8, i * 8 + 8)),
    DECODED_CODE: `SIGMA-${alnum(4)}-${alnum(4)}`,
    PET,
    DECODE_TIME_MS: 6000,
};

const DIFFICULTY = {
    casual: { label: 'CASUAL', traceEveryMs: 0, nodes: 8, spawnStart: 1100, spawnEnd: 800, ttlStart: 2800, ttlEnd: 2200, friendly: 0.1, intrusionMin: 150, intrusionMax: 220, bonus: 0 },
    normal: { label: 'NORMAL', traceEveryMs: 6000, nodes: 12, spawnStart: 900, spawnEnd: 550, ttlStart: 2300, ttlEnd: 1600, friendly: 0.15, intrusionMin: 100, intrusionMax: 160, bonus: 2000 },
    sigma: { label: 'Σ SIGMA', traceEveryMs: 3500, nodes: 16, spawnStart: 750, spawnEnd: 380, ttlStart: 1900, ttlEnd: 1200, friendly: 0.22, intrusionMin: 70, intrusionMax: 110, bonus: 4500 },
};

// ============================================================
// STATE
// ============================================================
const State = {
    phase: 'boot', // boot | title | playing | won | over
    difficulty: 'normal',
    zIndexCounter: 20,
    trace: 0,
    startTime: 0,
    found: [false, false, false, false],
    minigameActive: false,
    hasBeenHacked: false,
    hintsUsed: 0,
    hintIndex: 0,
    decode: { running: false, progress: 0, input: '', paused: false, result: null, logs: [] },
    stats: { hits: 0, misses: 0, friendlyHits: 0, defended: 0, breached: 0, wrongDecodes: 0, wrongVerifies: 0, defensePoints: 0, maxCombo: 0 },
    runAchievements: [],
    timers: [],
};

const Store = {
    get(key, fallback) {
        try { const v = localStorage.getItem('sigma.' + key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    },
    set(key, val) {
        try { localStorage.setItem('sigma.' + key, JSON.stringify(val)); } catch (e) { }
    }
};

// ============================================================
// DOM
// ============================================================
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const els = {
    boot: $('#boot-sequence'),
    title: $('#title-screen'),
    desktop: $('#desktop'),
    clock: $('#clock'),
    runTimer: $('#run-timer'),
    mute: $('#mute-toggle'),
    traceFill: $('#trace-fill'),
    tracePct: $('#trace-pct'),
    statusDot: $('.status-dot'),
    toasts: $('#toasts'),
    minigame: {
        overlay: $('#intrusion-overlay'),
        grid: $('#defense-grid'),
        title: $('#intrusion-title'),
        sub: $('#intrusion-sub'),
        score: $('#defense-score'),
        target: $('#defense-target'),
        shields: $('#defense-shields'),
        combo: $('#defense-combo'),
        points: $('#defense-points'),
    },
    browser: {
        viewport: $('#browser-viewport'),
        urlBar: $('.url-bar'),
        links: $$('.bookmarks li'),
        back: $('#nav-back'),
        fwd: $('#nav-fwd'),
        reload: $('#nav-reload'),
    },
    notes: { area: $('#notes-area'), clear: $('#notes-clear'), copy: $('#notes-copy') },
    verify: { input: $('#verify-input'), btn: $('#verify-btn'), msg: $('#verify-msg') },
    term: { root: $('#term'), output: $('#term-output'), input: $('#term-input'), prompt: $('#term-prompt') },
    mail: { list: $('#mail-list'), view: $('#mail-view'), badge: $('#mail-badge') },
};

// ============================================================
// AUDIO
// ============================================================
let isMuted = Store.get('muted', false);
let audioCtx = null;
function ensureAudio() {
    if (!audioCtx) {
        try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { }
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
function playTone(freq, duration, type = 'sine', delay = 0, vol = 0.08) {
    if (isMuted || !audioCtx) return;
    try {
        const t = audioCtx.currentTime + delay;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + duration);
    } catch (e) { }
}
const Sounds = {
    click: () => playTone(800, 0.05, 'square', 0, 0.04),
    key: () => playTone(1400 + rand(400), 0.02, 'square', 0, 0.015),
    error: () => { playTone(160, 0.25, 'sawtooth'); playTone(110, 0.3, 'sawtooth', 0.1); },
    success: () => [660, 880, 1320].forEach((f, i) => playTone(f, 0.18, 'sine', i * 0.08)),
    alert: () => [600, 450, 600, 450].forEach((f, i) => playTone(f, 0.15, 'square', i * 0.16, 0.06)),
    hit: (combo) => playTone(500 + Math.min(combo, 20) * 60, 0.08, 'triangle', 0, 0.1),
    hurt: () => playTone(90, 0.4, 'sawtooth', 0, 0.12),
    segment: () => [523, 659, 784, 1046].forEach((f, i) => playTone(f, 0.15, 'triangle', i * 0.07)),
    win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => playTone(f, 0.25, 'triangle', i * 0.12, 0.1)),
    lose: () => [400, 300, 200, 100].forEach((f, i) => playTone(f, 0.35, 'sawtooth', i * 0.2, 0.1)),
    mail: () => { playTone(988, 0.1, 'sine'); playTone(1318, 0.15, 'sine', 0.1); },
};
const updateMuteIcon = () => { els.mute.innerText = isMuted ? '🔇' : '🔊'; };
updateMuteIcon();
els.mute.onclick = () => { isMuted = !isMuted; Store.set('muted', isMuted); updateMuteIcon(); };

// ============================================================
// TOASTS
// ============================================================
function toast(html, kind = 'info', ms = 3500) {
    const t = document.createElement('div');
    t.className = `toast toast-${kind}`;
    t.innerHTML = html;
    els.toasts.appendChild(t);
    while (els.toasts.children.length > 5) els.toasts.firstChild.remove();
    setTimeout(() => t.classList.add('out'), ms);
    setTimeout(() => t.remove(), ms + 400);
}

// ============================================================
// ACHIEVEMENTS
// ============================================================
const ACHIEVEMENTS = {
    first_blood: { icon: '🩸', name: 'First Blood', desc: 'Deflect your first hostile node.' },
    flawless: { icon: '🛡️', name: 'Flawless Firewall', desc: 'Repel an intrusion without losing a shield.' },
    combo10: { icon: '🔥', name: 'Combo Breaker', desc: 'Reach a x10 combo.' },
    phished: { icon: '🎣', name: 'Certified Phish', desc: 'Click the yacht link. Really?' },
    rmrf: { icon: '💣', name: 'Chaos Agent', desc: 'Attempt to delete the universe.' },
    neofetch: { icon: '🐧', name: 'I Use Sigma btw', desc: 'Run neofetch.' },
    doom: { icon: '👹', name: 'Can It Run Doom?', desc: 'It cannot.' },
    rootkit: { icon: '#️⃣', name: 'I Am Root', desc: 'Successfully sudo.' },
    collector: { icon: '🧩', name: 'Collector', desc: 'Recover all four key segments.' },
    speedrun: { icon: '⚡', name: 'Speedrunner', desc: 'Win in under 4 minutes.' },
    ghost: { icon: '👻', name: 'Ghost Protocol', desc: 'Win with trace under 30%.' },
    clutch: { icon: '😰', name: 'Clutch', desc: 'Win with trace at 85% or higher.' },
    bigbrain: { icon: '🧠', name: 'Big Brain', desc: 'Win without using hints.' },
    grindset: { icon: 'Σ', name: 'Sigma Grindset', desc: 'Win on Σ SIGMA difficulty.' },
    sigma_rank: { icon: '👑', name: 'Truly Sigma', desc: 'Achieve rank Σ.' },
};
let unlocked = Store.get('achievements', {});

function unlock(id) {
    if (State.runAchievements.includes(id)) return;
    State.runAchievements.push(id);
    if (unlocked[id]) return;
    unlocked[id] = Date.now();
    Store.set('achievements', unlocked);
    const a = ACHIEVEMENTS[id];
    toast(`<div class="ach-wrap"><span class="ach-icon">${a.icon}</span><div><b>ACHIEVEMENT UNLOCKED</b><br>${a.name}<br><small>${a.desc}</small></div></div>`, 'ach', 4500);
    playTone(1568, 0.12, 'triangle', 0); playTone(2093, 0.2, 'triangle', 0.1);
}

// ============================================================
// BOOT & TITLE
// ============================================================
let bootDone = false;
function finishBoot() {
    if (bootDone) return;
    bootDone = true;
    els.boot.classList.add('hidden');
    showTitle();
}
setTimeout(finishBoot, 5000);
els.boot.addEventListener('click', finishBoot);

function renderLeaderboard(ol) {
    const board = Store.get('leaderboard', []);
    ol.innerHTML = board.length
        ? board.map(r => `<li><span class="lb-rank r-${r.rank === 'Σ' ? 'sigma' : r.rank}">${r.rank}</span> ${r.score.toLocaleString()} pts <small>${fmtTime(r.time)} · ${r.diff}</small></li>`).join('')
        : '<li class="lb-empty">No records yet. Be the first.</li>';
}

function showTitle() {
    State.phase = 'title';
    els.title.classList.remove('hidden');
    renderLeaderboard($('#title-leaderboard'));
    $('#title-ach-count').innerText = `${Object.keys(unlocked).length} / ${Object.keys(ACHIEVEMENTS).length}`;
    const lastDiff = Store.get('difficulty', 'normal');
    $$('.diff-btn').forEach(b => b.classList.toggle('selected', b.dataset.diff === lastDiff));
    State.difficulty = lastDiff;
}

$$('.diff-btn').forEach(b => b.onclick = () => {
    ensureAudio(); Sounds.click();
    $$('.diff-btn').forEach(x => x.classList.remove('selected'));
    b.classList.add('selected');
    State.difficulty = b.dataset.diff;
    Store.set('difficulty', State.difficulty);
});

$('#start-btn').onclick = () => {
    ensureAudio();
    Sounds.success();
    els.title.classList.add('hidden');
    startRun();
};

function startRun() {
    State.phase = 'playing';
    State.startTime = Date.now();
    els.desktop.classList.remove('hidden');
    $$('.window').forEach(w => {
        w.style.top = (5 + Math.random() * 15) + '%';
        w.style.left = (12 + Math.random() * 35) + '%';
    });
    updateClock();
    setTrace(0);
    State.timers.push(setInterval(updateClock, 1000));
    const diff = DIFFICULTY[State.difficulty];
    if (diff.traceEveryMs) State.timers.push(setInterval(() => addTrace(1, true), diff.traceEveryMs));
    scheduleIntrusion();
    // Deliver mail over time for a sense of life
    deliverMail();
    setTimeout(() => focusWindow('pdf-viewer'), 400);
    termBoot();
    toast(`Session started on <b>${diff.label}</b>. Read <b>How to Play.pdf</b> first.`, 'info', 5000);
}

function updateClock() {
    const now = new Date();
    els.clock.innerText = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (State.phase === 'playing') els.runTimer.innerText = fmtTime((Date.now() - State.startTime) / 1000);
}

// ============================================================
// TRACE
// ============================================================
function setTrace(v) {
    State.trace = Math.max(0, Math.min(100, v));
    els.traceFill.style.width = State.trace + '%';
    els.tracePct.innerText = Math.floor(State.trace) + '%';
    const level = State.trace >= 75 ? 'crit' : State.trace >= 45 ? 'warn' : 'ok';
    document.body.dataset.trace = level;
    if (State.trace >= 100 && State.phase === 'playing') gameOver();
}
function addTrace(v, passive = false) {
    if (State.phase !== 'playing') return;
    if (passive && State.minigameActive) return;
    const before = State.trace;
    setTrace(State.trace + v);
    if (!passive && v > 0) {
        toast(`TRACE +${v}%`, 'danger', 1800);
    }
    if (before < 75 && State.trace >= 75) {
        toast('⚠ TRACE CRITICAL. They are close.', 'danger', 4000);
        Sounds.alert();
    }
}

// ============================================================
// SEGMENT DISCOVERY
// ============================================================
function markFound(i) {
    if (State.found[i] || State.phase !== 'playing') return;
    State.found[i] = true;
    const el = $(`.seg[data-seg="${i + 1}"]`);
    el.classList.add('found');
    toast(`🧩 KEY SEGMENT 0${i + 1} LOCATED`, 'success');
    Sounds.segment();
    if (State.found.every(Boolean)) {
        unlock('collector');
        toast('All 4 segments located. Assemble them in order and run the <b>Decoder</b>.', 'info', 6000);
    }
}

// Selecting/copying a segment anywhere counts as finding it
document.addEventListener('selectionchange', () => {
    const s = String(window.getSelection() || '').replace(/\s/g, '').toLowerCase();
    if (s.length < 8) return;
    CONFIG.SEGMENTS.forEach((seg, i) => {
        if (s.includes(seg) || (i === 2 && s.includes(reverse(seg)))) markFound(i);
    });
});

// ============================================================
// WINDOW MANAGER
// ============================================================
function focusWindow(appId) {
    if (State.minigameActive) return;
    const w = document.getElementById(`window-${appId}`);
    if (!w) return;
    if (w.classList.contains('minimized')) {
        w.classList.remove('minimized');
        const icon = $(`.app-icon[data-target="${appId}"]`);
        if (icon) icon.classList.add('active');
    }
    $$('.window').forEach(x => x.classList.remove('focused'));
    w.classList.add('focused');
    w.style.zIndex = ++State.zIndexCounter;
    if (appId === 'terminal') setTimeout(() => els.term.input.focus(), 50);
}

function minimizeWindow(appId) {
    const w = document.getElementById(`window-${appId}`);
    w.classList.add('minimized');
    w.classList.remove('focused');
    const icon = $(`.app-icon[data-target="${appId}"]`);
    if (icon) icon.classList.remove('active');
}

$$('.window').forEach(w => {
    w.addEventListener('mousedown', () => {
        if (!w.classList.contains('focused')) focusWindow(w.dataset.app);
    });
    w.querySelector('.win-btn.min').onclick = (e) => { e.stopPropagation(); minimizeWindow(w.dataset.app); };
    w.querySelector('.win-btn.close').onclick = (e) => { e.stopPropagation(); minimizeWindow(w.dataset.app); };
    makeDraggable(w);
});

function makeDraggable(el) {
    const header = el.querySelector('.title-bar');
    let sx = 0, sy = 0, ox = 0, oy = 0;
    header.addEventListener('mousedown', (e) => {
        if (e.target.closest('.win-btn')) return;
        e.preventDefault();
        sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop;
        focusWindow(el.dataset.app);
        const move = (ev) => {
            const ws = $('#workspace');
            const nx = Math.min(Math.max(ox + ev.clientX - sx, -el.offsetWidth + 80), ws.clientWidth - 80);
            const ny = Math.min(Math.max(oy + ev.clientY - sy, 0), ws.clientHeight - 36);
            el.style.left = nx + 'px';
            el.style.top = ny + 'px';
        };
        const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    });
}

$$('.app-icon').forEach(icon => {
    icon.onclick = () => {
        Sounds.click();
        const target = icon.dataset.target;
        const w = document.getElementById(`window-${target}`);
        if (w.classList.contains('minimized')) focusWindow(target);
        else if (w.classList.contains('focused')) minimizeWindow(target);
        else focusWindow(target);
    };
});

$$('.desktop-icon').forEach(icon => {
    icon.ondblclick = () => { Sounds.click(); focusWindow(icon.dataset.target); };
    icon.onclick = (e) => {
        e.stopPropagation();
        $$('.desktop-icon').forEach(i => i.classList.remove('selected'));
        icon.classList.add('selected');
    };
});
$('#workspace').addEventListener('click', () => $$('.desktop-icon').forEach(i => i.classList.remove('selected')));

// Start menu
const startMenu = $('#start-menu');
$('#start-menu-btn').onclick = (e) => { e.stopPropagation(); Sounds.click(); startMenu.classList.toggle('hidden'); startMenu.style.zIndex = ++State.zIndexCounter; };
document.addEventListener('click', (e) => { if (!startMenu.contains(e.target)) startMenu.classList.add('hidden'); });
$$('#start-menu [data-open]').forEach(b => b.onclick = () => { startMenu.classList.add('hidden'); focusWindow(b.dataset.open); });
$('#menu-reboot').onclick = () => location.reload();

// ============================================================
// BROWSER
// ============================================================
const Pages = {
    'local://home': () => `
        <h1>🚀 Intranet Portal</h1>
        <div class="news-feed">
            <h3>📢 Company Announcements</h3>
            <p><strong>IT Alert:</strong> The printer on 3rd floor is ON FIRE. Do not use.</p>
            <p><strong>HR Update:</strong> "Casual Fridays" are suspended until morale improves.</p>
            <p><strong>Security Warning:</strong> Phishing attempts are up 300%. If an email offers you a yacht, it is not a real yacht.</p>
            <p><strong>Security Notice:</strong> The master key has been split into 4 segments per Procedure 7-Σ. See your inbox.</p>
        </div>
        <hr>
        <h3>My Tickets</h3>
        <ul>
            <li>[OPEN] Reset password for user 'admin' (Ticket #992)</li>
            <li>[OPEN] Someone keeps leaving secrets in email (Ticket #1337)</li>
            <li>[CLOSED] Install 'Doom' on server (Ticket #666) - REJECTED</li>
        </ul>
        <p><em>System Status: <span style="color:red">CRITICAL FAILURE</span></em></p>
    `,
    'local://project-alpha': () => `
        <h1>🗂 Project Repository</h1>
        <p>Index of active and archived work streams.</p>
        <details>
            <summary>📂 <strong>Project Beta (Active)</strong></summary>
            <p>Status: On Track</p>
            <p>Developing next-gen AI that refuses to open pod bay doors. Beta testing phase.</p>
        </details>
        <details>
            <summary>📂 <strong>Project Gamma (Planning)</strong></summary>
            <p>Status: Ideation</p>
            <p>Blockchain-based toaster. Funding pending.</p>
            <details>
                <summary>Build Artifacts</summary>
                <p>No builds yet. Toaster refuses to compile.</p>
                <p style="font-size:0.8em;color:#666">Manifest Checksum: <span style="font-family:monospace">${hex(8)}</span> (draft — not a key segment)</p>
            </details>
        </details>
        <details>
            <summary>📂 <strong>Project Alpha (DEPRECATED)</strong></summary>
            <div style="border: 1px solid #555; padding: 10px; background: #111; color:#ccc">
                <p style="color:#ccc"><strong>⚠ ARCHIVED ⚠</strong></p>
                <p style="color:#ccc">This codebase has been moved to cold storage.</p>
                <details>
                    <summary>View Technical Specs</summary>
                    <p>Architecture: Monolithic</p>
                    <p>Legacy Compiler: v1.0.2</p>
                </details>
                <details id="alpha-artifacts">
                    <summary>View Build Artifacts</summary>
                    <p>Build 2024-01-15: FAILED</p>
                    <p>Build 2024-01-14: SUCCESS</p>
                    <p style="font-size: 0.8em; color: #666;">
                        Manifest Checksum [SEG-01]:
                        <span class="hash-fragment" style="font-family: monospace; color: #444;">${CONFIG.SEGMENTS[0]}</span>
                    </p>
                </details>
            </div>
        </details>
    `,
    'local://hash-tool': () => `
        <div class="hash-tool-container">
            <h1>🔐 Cryptographic Decoder</h1>
            <p>Secure terminal for hash verification. Input: 32 hex characters (SEG-01 → SEG-04).</p>
            <input type="text" id="hash-tool-input" class="hash-input" placeholder="Paste composed hash key..." spellcheck="false" maxlength="64">
            <div class="hash-counter"><span id="hash-count">0</span>/32</div>
            <button id="hash-tool-btn" class="primary-btn">INITIALIZE DECODE</button>
            <div class="progress-bar"><div class="progress-bar-fill"></div></div>
            <div class="seg-check"></div>
            <div class="log-output"></div>
        </div>
    `,
    'local://hr-portal': () => `
        <h1>👔 Human Resources</h1>
        <p>Welcome, Employee #42.</p>
        <div class="spotlight">
            <div class="spotlight-pic">🧔🐈</div>
            <div>
                <h3>⭐ Employee Spotlight: Dave (SysAdmin)</h3>
                <p>Dave has kept our servers running for 11 years using nothing but duct tape and spite.
                In his spare time he enjoys long walks with his beloved cat, <strong>${PET[0].toUpperCase() + PET.slice(1)}</strong>,
                who he says "is basically my whole personality, and also my password for everything."</p>
                <p><em>HR reminder: please do not share passwords in Spotlight interviews. — HR</em></p>
            </div>
        </div>
        <details>
            <summary>Employee Handbook</summary>
            <p>Rule 1: The beatings will continue until morale improves.</p>
            <p>Rule 2: No fish in the microwave.</p>
            <p>Rule 3: Never write passwords down. Memorize your pet's name instead.</p>
        </details>
        <details>
            <summary>Holiday Calendar</summary>
            <p>Next holiday: 2029 (tentative).</p>
        </details>
    `,
    'local://sys-admin': () => `
        <h1>⚙ System Administration</h1>
        <p><strong>UNAUTHORIZED ACCESS IS A FELONY.</strong></p>
        <details>
            <summary>Network Topology</summary>
            <pre>
[Gateway] <--> [Firewall] <--> [You]
                |
             [Server App]
            </pre>
        </details>
        <details>
            <summary>Live Server Logs</summary>
            <div style="font-family: monospace; font-size: 10px; color: #0f0; background: #000; padding: 5px; height: 100px; overflow-y: scroll;">
                [INFO] Daemon started<br>
                [WARN] High memory usage in sector 7G<br>
                [INFO] User 'guest' timed out<br>
                [ERR] Kernel panic in module: verify.js<br>
                [INFO] Garbage collection...<br>
                [INFO] Build integrity check passed.<br>
                [DEBUG] Loaded config.sys<br>
                [DEBUG] Key segment 04 moved to /root (terminal). Root only.<br>
                [TRACE] Null pointer exception<br>
                ...
            </div>
        </details>
        <details>
            <summary>Legacy Recovery</summary>
            <p>Use in case of emergency only.</p>
            <div style="margin-top: 10px; padding: 8px; border: 1px dashed red;">
                <p><strong>System Override Key [SEG-02]:</strong></p>
                <p>ID: <span class="redacted">${CONFIG.SEGMENTS[1]}</span></p>
                <p style="font-size:0.75em;color:#999">Redaction applied by intern via CSS. "It's totally secure," he said.</p>
            </div>
        </details>
    `,
    'local://legacy-docs': () => `
        <h1>📚 Archive</h1>
        <p>Old documentation. Most of this is wrong.</p>
        <p>Search results for "Hash":</p>
        <ul>
            <li>Hash Browns (Cafeteria Menu)</li>
            <li>#HashTag (Social Media Policy)</li>
            <li>System Hash (v1.0) - <span style="text-decoration: line-through;">${hex(8)}</span> (EXPIRED)</li>
            <li>Procedure 7-Σ: "Split the key into four. Hide them where nobody looks. Pray."</li>
        </ul>
        <p style="color:#bbb;font-size:0.8em">Fun fact: the terminal has a <code>rev</code> command for people who write things backwards.</p>
    `,
};

const nav = { history: ['local://home'], index: 0 };

function renderPage(url) {
    const page = Pages[url];
    els.browser.viewport.innerHTML = page ? page() : '<h1>404 Not Found</h1>';
    els.browser.urlBar.value = url;
    els.browser.links.forEach(l => l.classList.toggle('active', l.dataset.url === url));
    els.browser.back.disabled = nav.index <= 0;
    els.browser.fwd.disabled = nav.index >= nav.history.length - 1;
    els.browser.viewport.scrollTop = 0;

    if (url === 'local://hash-tool') initHashTool();
    if (url === 'local://project-alpha') {
        const d = $('#alpha-artifacts');
        d.addEventListener('toggle', () => { if (d.open) markFound(0); });
    }
}

function loadPage(url) {
    nav.history = nav.history.slice(0, nav.index + 1);
    if (nav.history[nav.index] !== url) { nav.history.push(url); nav.index++; }
    renderPage(url);
}
els.browser.links.forEach(l => l.onclick = () => { Sounds.click(); loadPage(l.dataset.url); });
els.browser.back.onclick = () => { if (nav.index > 0) { nav.index--; renderPage(nav.history[nav.index]); } };
els.browser.fwd.onclick = () => { if (nav.index < nav.history.length - 1) { nav.index++; renderPage(nav.history[nav.index]); } };
els.browser.reload.onclick = () => renderPage(nav.history[nav.index]);
renderPage('local://home');

// ============================================================
// DECODER (persistent across page navigation)
// ============================================================
function initHashTool() {
    const input = $('#hash-tool-input');
    const btn = $('#hash-tool-btn');
    const count = $('#hash-count');
    input.value = State.decode.input;
    const updateCount = () => {
        const n = input.value.trim().length;
        count.innerText = n;
        count.parentElement.classList.toggle('ok', n === 32);
    };
    input.oninput = updateCount;
    input.onkeydown = (e) => { if (e.key === 'Enter') btn.click(); };
    updateCount();
    btn.onclick = () => startDecoding(input.value);
    renderDecode();
}

function renderDecode() {
    const btn = $('#hash-tool-btn');
    if (!btn) return; // decoder page not open
    const d = State.decode;
    const prog = $('.progress-bar'), fill = $('.progress-bar-fill'), logs = $('.log-output'), segs = $('.seg-check');
    btn.disabled = d.running;
    btn.innerText = d.running ? 'DECODING...' : 'INITIALIZE DECODE';
    $('#hash-tool-input').disabled = d.running;
    if (d.running || d.logs.length) {
        prog.style.display = 'block';
        logs.style.display = 'block';
    }
    fill.style.width = d.progress + '%';
    logs.innerHTML = d.logs.join('<br>');
    logs.scrollTop = logs.scrollHeight;
    segs.innerHTML = d.result ? d.result.map((ok, i) => `<span class="${ok ? 'ok' : 'bad'}">SEG-0${i + 1} ${ok ? '✓' : '✗'}</span>`).join('') : '';
}

function decodeLog(line) {
    State.decode.logs.push(line);
    if (State.decode.logs.length > 60) State.decode.logs.shift();
}

let decodeInterval = null;
function startDecoding(raw) {
    const input = raw.trim().toLowerCase().replace(/\s/g, '');
    const d = State.decode;
    if (d.running) return;
    if (!input) { toast('Decoder needs a hash. Paste your assembled key.', 'danger'); Sounds.error(); return; }
    if (!/^[0-9a-f]{32}$/.test(input)) {
        toast(`Key must be exactly 32 hex characters (0-9, a-f). You have ${input.length}.`, 'danger', 4000);
        Sounds.error();
        return;
    }
    d.input = input;
    d.running = true;
    d.progress = 0;
    d.result = null;
    d.logs = ['> CONNECTING TO KEYSTORE...'];
    d.triggeredAt = new Set();
    runDecodeLoop();
}

function runDecodeLoop() {
    const d = State.decode;
    clearInterval(decodeInterval);
    renderDecode();
    decodeInterval = setInterval(() => {
        if (State.phase !== 'playing') { clearInterval(decodeInterval); return; }
        d.progress = Math.min(100, d.progress + 2.5);
        if (Math.random() > 0.6) decodeLog(`> Analyzing block 0x${hex(4)}...`);

        // Firewall triggers
        const checkpoints = State.difficulty === 'sigma' ? [40, 75] : [40];
        for (const cp of checkpoints) {
            if (d.progress >= cp && !d.triggeredAt.has(cp)) {
                d.triggeredAt.add(cp);
                const shouldTrigger = !State.hasBeenHacked || Math.random() < 0.35;
                if (shouldTrigger) {
                    clearInterval(decodeInterval);
                    decodeLog('> <span style="color:#f55">!! COUNTERMEASURE DETECTED !!</span>');
                    renderDecode();
                    triggerMinigame(
                        () => { decodeLog('> Countermeasure neutralized. Resuming.'); runDecodeLoop(); },
                        () => { d.running = false; decodeLog('> <span style="color:#f55">DECODE ABORTED. Firewall breached.</span>'); renderDecode(); }
                    );
                    return;
                }
            }
        }

        if (d.progress >= 100) {
            clearInterval(decodeInterval);
            d.running = false;
            d.result = CONFIG.SEGMENTS.map((seg, i) => d.input.substring(i * 8, i * 8 + 8) === seg);
            if (d.input === CONFIG.FULL_HASH) {
                decodeLog('> SUCCESS. DECRYPTED.');
                decodeLog(`> PROTOCOL CODE: <span class="decoded-code">${CONFIG.DECODED_CODE}</span>`);
                decodeLog('> Enter this code in System Verify (🔒).');
                Sounds.success();
                toast(`Decrypted! Code: <b>${CONFIG.DECODED_CODE}</b> — now open <b>Verify</b> 🔒`, 'success', 8000);
            } else {
                State.stats.wrongDecodes++;
                const good = d.result.filter(Boolean).length;
                decodeLog(`> ERROR: HASH MISMATCH. ${good}/4 segments valid.`);
                Sounds.error();
                addTrace(5);
                const body = $('.browser-body');
                if (body) { body.classList.add('shake'); setTimeout(() => body.classList.remove('shake'), 500); }
            }
        }
        renderDecode();
    }, CONFIG.DECODE_TIME_MS / 40);
}

// ============================================================
// FIREWALL MINIGAME
// ============================================================
function scheduleIntrusion() {
    const diff = DIFFICULTY[State.difficulty];
    const delay = (diff.intrusionMin + Math.random() * (diff.intrusionMax - diff.intrusionMin)) * 1000;
    State.timers.push(setTimeout(() => {
        if (State.phase !== 'playing') return;
        if (State.minigameActive || State.decode.running) { scheduleIntrusion(); return; }
        triggerMinigame(() => { }, () => { });
        scheduleIntrusion();
    }, delay));
}

function triggerMinigame(onSuccess, onFail) {
    if (State.minigameActive || State.phase !== 'playing') return;
    State.minigameActive = true;
    const diff = DIFFICULTY[State.difficulty];
    const mg = els.minigame;
    const total = diff.nodes;

    let shields = 3, deflected = 0, spawned = 0, combo = 1, points = 0, lostShield = false, over = false;
    const live = new Set();
    const timeouts = [];

    mg.overlay.classList.remove('hidden');
    mg.overlay.classList.remove('flash');
    mg.grid.innerHTML = '';
    const updateHud = () => {
        mg.shields.innerText = '♥'.repeat(shields) + '♡'.repeat(3 - shields);
        mg.score.innerText = deflected;
        mg.target.innerText = total;
        mg.combo.innerText = 'x' + combo;
        mg.combo.classList.toggle('hot', combo >= 5);
        mg.points.innerText = points;
    };
    updateHud();
    Sounds.alert();

    let countdown = 3;
    mg.title.innerText = `BREACH IN ${countdown}...`;
    mg.sub.innerText = 'CLICK RED · AVOID BLUE';
    const countInterval = setInterval(() => {
        countdown--;
        if (countdown > 0) { mg.title.innerText = `BREACH IN ${countdown}...`; Sounds.click(); }
        else {
            clearInterval(countInterval);
            mg.title.innerText = '⚠ INTRUSION DETECTED ⚠';
            mg.sub.innerText = 'FIREWALL BREACH IN PROGRESS';
            spawnLoop();
        }
    }, 800);

    function difficultyT() { return Math.min(1, deflected / total); }

    function spawnLoop() {
        if (over) return;
        const hostilesRemaining = total - spawned;
        if (hostilesRemaining > 0) {
            const friendly = spawned > 1 && Math.random() < diff.friendly;
            spawnNode(friendly);
        }
        const t = difficultyT();
        const next = diff.spawnStart + (diff.spawnEnd - diff.spawnStart) * t;
        if (spawned < total) timeouts.push(setTimeout(spawnLoop, next * (0.7 + Math.random() * 0.6)));
    }

    function spawnNode(friendly) {
        if (!friendly) spawned++;
        const t = difficultyT();
        const ttl = (diff.ttlStart + (diff.ttlEnd - diff.ttlStart) * t) * (friendly ? 1.1 : 1);
        const size = 56 + Math.random() * 34 - t * 12;
        const node = document.createElement('div');
        node.className = 'defense-circle ' + (friendly ? 'friendly' : 'hostile');
        node.innerHTML = `<div class="ring" style="animation-duration:${ttl}ms"></div><span>${friendly ? 'ACK' : '✕'}</span>`;
        const x = window.innerWidth * (0.1 + Math.random() * 0.8) - size / 2;
        const y = window.innerHeight * (0.25 + Math.random() * 0.65) - size / 2;
        Object.assign(node.style, { width: size + 'px', height: size + 'px', left: x + 'px', top: y + 'px' });
        live.add(node);

        let done = false;
        node.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
            if (done || over) return;
            done = true;
            live.delete(node);
            if (friendly) {
                State.stats.friendlyHits++;
                burst(e.clientX, e.clientY, '#2f81f7');
                popText(e.clientX, e.clientY, 'FRIENDLY FIRE!', 'bad');
                node.remove();
                damage();
            } else {
                deflected++;
                State.stats.hits++;
                const gained = 50 * Math.min(combo, 10);
                points += gained;
                combo++;
                State.stats.maxCombo = Math.max(State.stats.maxCombo, combo - 1);
                if (combo - 1 >= 10) unlock('combo10');
                unlock('first_blood');
                Sounds.hit(combo);
                burst(e.clientX, e.clientY, '#ff4d4d');
                popText(e.clientX, e.clientY, `+${gained}`, combo >= 5 ? 'hot' : '');
                node.classList.add('pop');
                setTimeout(() => node.remove(), 180);
                updateHud();
                if (deflected >= total) finish(true);
            }
        });

        timeouts.push(setTimeout(() => {
            if (done || over) return;
            done = true;
            live.delete(node);
            if (friendly) {
                node.classList.add('fade');
                setTimeout(() => node.remove(), 250);
                points += 25;
                updateHud();
            } else {
                State.stats.misses++;
                const r = node.getBoundingClientRect();
                popText(r.left + r.width / 2, r.top, 'BREACH', 'bad');
                node.remove();
                // A missed hostile still needs to be replaced so the round can finish
                spawned--;
                damage();
                if (!over) timeouts.push(setTimeout(spawnLoop, 300));
            }
        }, ttl));

        mg.grid.appendChild(node);
    }

    function damage() {
        shields--;
        lostShield = true;
        combo = 1;
        Sounds.hurt();
        mg.overlay.classList.remove('flash');
        void mg.overlay.offsetWidth;
        mg.overlay.classList.add('flash');
        updateHud();
        if (shields <= 0) finish(false);
    }

    function finish(won) {
        if (over) return;
        over = true;
        timeouts.forEach(clearTimeout);
        clearInterval(countInterval);
        live.forEach(n => n.remove());
        State.stats.defensePoints += won ? points : Math.floor(points / 3);
        if (won) {
            State.stats.defended++;
            State.hasBeenHacked = true;
            if (!lostShield) { unlock('flawless'); points += 500; State.stats.defensePoints += 500; }
            mg.title.innerText = lostShield ? '✓ INTRUSION REPELLED' : '✓ FLAWLESS DEFENSE (+500)';
            mg.sub.innerText = 'TRACE -8%';
            Sounds.success();
            setTrace(State.trace - 8);
        } else {
            State.stats.breached++;
            mg.title.innerText = '✗ FIREWALL BREACHED';
            mg.sub.innerText = 'TRACE +20%';
            Sounds.lose();
        }
        updateHud();
        setTimeout(() => {
            mg.overlay.classList.add('hidden');
            mg.grid.innerHTML = '';
            State.minigameActive = false;
            if (won) onSuccess();
            else { addTrace(20); onFail(); }
        }, 1400);
    }
}

function burst(x, y, color) {
    for (let i = 0; i < 14; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        const a = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 70;
        p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.background = color;
        p.style.setProperty('--dx', Math.cos(a) * dist + 'px');
        p.style.setProperty('--dy', Math.sin(a) * dist + 'px');
        els.minigame.grid.appendChild(p);
        setTimeout(() => p.remove(), 600);
    }
}
function popText(x, y, text, cls) {
    const p = document.createElement('div');
    p.className = 'pop-text ' + cls;
    p.innerText = text;
    p.style.left = x + 'px'; p.style.top = y + 'px';
    els.minigame.grid.appendChild(p);
    setTimeout(() => p.remove(), 900);
}

// ============================================================
// MAIL
// ============================================================
const MAILS = [
    {
        id: 'sec', from: 'IT Security', addr: 'security@sigma.corp', subject: 'MANDATORY: Procedure 7-Σ (Key Split)', delay: 0,
        body: () => `<p>All staff,</p>
        <p>Following last week's "incident", the master recovery key (32 hex) has been split into <b>four 8-character segments</b>. Assemble them <b>in order 01 → 04</b> only in an emergency.</p>
        <ul>
            <li><b>SEG-01</b> — where dead projects go to rest. Dig through the build artifacts.</li>
            <li><b>SEG-02</b> — the admins keep theirs in Legacy Recovery. It has been "redacted".</li>
            <li><b>SEG-03</b> — entrusted to J. Doe. God help us.</li>
            <li><b>SEG-04</b> — root's home directory on the terminal. Root access only.</li>
        </ul>
        <p>— IT Security<br><small>This message will not self-destruct because the budget was cut.</small></p>`
    },
    {
        id: 'jdoe', from: 'J. Doe', addr: 'j.doe@sigma.corp', subject: 're: my segment lol', delay: 0,
        body: () => `<p>hey!! so security gave me SEG-03 and told me to keep it safe 😅</p>
        <p>i wrote it <b>backwards</b> so hackers can't read it. genius right??</p>
        <p class="mono big">${reverse(CONFIG.SEGMENTS[2])}</p>
        <p>pls don't tell anyone. also does anyone know how to un-backwards something? asking for me</p>
        <p>- J</p>`
    },
    {
        id: 'dave', from: 'Dave (SysAdmin)', addr: 'dave@sigma.corp', subject: 'terminal root access', delay: 20,
        body: () => `<p>If you need root on the recovery terminal, use <code>sudo</code>.</p>
        <p>The password is the usual. I'm not putting it in an email, I'm not an idiot.</p>
        <p>(Hint for future me: it's the name of my best friend, all lowercase. HR put her in the Spotlight. 🐈)</p>
        <p>— Dave</p>`
    },
    {
        id: 'yacht', from: 'Prize Department', addr: 'winner@totally-legit-yachts.biz', subject: '🎉🛥️ YOU HAVE WON A FREE YACHT!!!', delay: 45,
        body: () => `<p style="font-size:1.3em">CONGRATULATIONS OPERATOR!!!</p>
        <p>You are our <b>1,000,000th</b> visitor! Claim your <b>FREE LUXURY YACHT</b> now!!</p>
        <button class="primary-btn" id="yacht-btn">🛥️ CLAIM MY YACHT</button>
        <p><small>by clicking you agree to absolutely everything</small></p>`
    },
    {
        id: 'hr', from: 'HR', addr: 'hr@sigma.corp', subject: 'Mandatory fun event (attendance required)', delay: 90,
        body: () => `<p>Reminder: the Mandatory Fun Event is this Friday. Fun is mandatory. Attendance will be tracked. Smiling will be audited.</p><p>— HR</p>`
    },
    {
        id: 'unknown', from: '???', addr: 'null@0.0.0.0', subject: 'we see you', delay: 150,
        body: () => `<p class="mono" style="color:#f55">we see you, operator.</p><p class="mono" style="color:#f55">every second you spend here, we get closer.</p><p class="mono" style="color:#f55">tick. tock.</p>`
    },
];
const mailState = { delivered: [], read: new Set(), selected: null };

function deliverMail() {
    MAILS.forEach(m => {
        State.timers.push(setTimeout(() => {
            if (State.phase !== 'playing') return;
            mailState.delivered.unshift(m);
            renderMailList();
            if (m.delay > 0) { Sounds.mail(); toast(`✉️ New mail from <b>${m.from}</b>: ${escapeHtml(m.subject)}`, 'info'); }
        }, m.delay * 1000 + (m.delay ? 0 : 10)));
    });
}

function renderMailList() {
    els.mail.list.innerHTML = mailState.delivered.map(m => `
        <li data-id="${m.id}" class="${mailState.read.has(m.id) ? '' : 'unread'} ${mailState.selected === m.id ? 'sel' : ''}">
            <div class="mail-from">${m.from}</div>
            <div class="mail-subj">${escapeHtml(m.subject)}</div>
        </li>`).join('');
    $$('#mail-list li').forEach(li => li.onclick = () => openMail(li.dataset.id));
    const unread = mailState.delivered.filter(m => !mailState.read.has(m.id)).length;
    els.mail.badge.innerText = unread;
    els.mail.badge.classList.toggle('hidden', unread === 0);
}

function openMail(id) {
    const m = MAILS.find(x => x.id === id);
    mailState.read.add(id);
    mailState.selected = id;
    Sounds.click();
    els.mail.view.innerHTML = `
        <div class="mail-head">
            <div class="mail-subject">${escapeHtml(m.subject)}</div>
            <div class="mail-meta"><b>${m.from}</b> &lt;${m.addr}&gt; → operator@sigma.corp</div>
        </div>
        <div class="mail-body">${m.body()}</div>`;
    renderMailList();
    if (id === 'jdoe') markFound(2);
    if (id === 'yacht') {
        $('#yacht-btn').onclick = () => {
            unlock('phished');
            toast('🎣 That was obviously phishing. The firewall is not amused.', 'danger', 4000);
            triggerMinigame(() => { }, () => { });
        };
    }
}

// ============================================================
// TERMINAL
// ============================================================
const FS = {
    '/': { dir: true },
    '/home': { dir: true },
    '/home/operator': { dir: true },
    '/home/operator/readme.txt': { content: () => 'Welcome to the Sigma recovery shell.\nType `help` for commands. Type `hint` if you are stuck (costs trace).' },
    '/home/operator/todo.txt': { content: () => '- [x] split master key (Procedure 7-Σ)\n- [ ] stop J. Doe from emailing secrets\n- [ ] change root password from my cat\'s name (lowercase). someday.\n  -- dave' },
    '/home/operator/.bash_history': { content: () => 'ls\ncd /root\ncat segment04.key\nsudo cat segment04.key\nrev hello\nsudo make me a sandwich' },
    '/var': { dir: true },
    '/var/log': { dir: true },
    '/var/log/auth.log': { content: () => `[auth] dave: sudo session opened for root\n[auth] dave: moved segment04.key -> /root/\n[auth] j.doe: emailed something to operator?? flagged.\n[auth] unknown: connection from 0.0.0.0 (TRACE INITIATED)` },
    '/etc': { dir: true },
    '/etc/motd': { content: () => 'Σ Sigma OS — Recovery Mode\n"We do not negotiate with firewalls."' },
    '/etc/shadow': { root: true, content: () => `root:$6$${hex(16)}:pet_name_lol\ndave:$6$${hex(16)}:see_root` },
    '/root': { dir: true },
    '/root/segment04.key': { root: true, content: () => `-----BEGIN SIGMA SEGMENT-----\nSEG-04: ${CONFIG.SEGMENTS[3]}\n-----END SIGMA SEGMENT-----`, onRead: () => markFound(3) },
    '/root/dave_diary.txt': { root: true, content: () => `Day 4012. ${PET} knocked the coffee onto the server again. I've started to believe she does it on purpose.` },
};

const term = { cwd: '/home/operator', history: [], hIndex: 0, pendingSudo: null, sudoUntil: 0 };

function termPrint(text, cls = '') {
    const div = document.createElement('div');
    div.className = 'term-out ' + cls;
    div.innerHTML = text;
    els.term.output.appendChild(div);
    els.term.root.scrollTop = els.term.root.scrollHeight;
}
const termText = (t, cls) => termPrint(escapeHtml(t), cls);

function termBoot() {
    els.term.output.innerHTML = '';
    termText(FS['/etc/motd'].content(), 'accent');
    termText('Type `help` to get started.', 'dim');
    updatePrompt();
}

function updatePrompt() {
    const home = '/home/operator';
    const short = term.cwd === home ? '~' : term.cwd.startsWith(home + '/') ? '~' + term.cwd.slice(home.length) : term.cwd;
    els.term.prompt.innerText = term.pendingSudo ? '[sudo] password for operator:' : `operator@sigma:${short}$`;
    els.term.input.type = term.pendingSudo ? 'password' : 'text';
    $('#window-terminal .window-title').innerText = `operator@sigma: ${short}`;
}

function resolvePath(p) {
    if (!p) return term.cwd;
    if (p === '~' || p.startsWith('~/')) p = '/home/operator' + p.slice(1);
    const parts = (p.startsWith('/') ? p : term.cwd + '/' + p).split('/');
    const out = [];
    for (const part of parts) {
        if (!part || part === '.') continue;
        if (part === '..') out.pop(); else out.push(part);
    }
    return '/' + out.join('/');
}
const listDir = (dir) => Object.keys(FS).filter(k => k !== dir && k.startsWith(dir === '/' ? '/' : dir + '/') && !k.slice(dir === '/' ? 1 : dir.length + 1).includes('/'));
const baseName = (p) => p.split('/').pop();

const COMMANDS = {
    help: () => termPrint(`<span class="accent">Available commands:</span>
  <b>ls</b> [dir]        list files (use <b>ls -a</b> for hidden)
  <b>cd</b> &lt;dir&gt;        change directory
  <b>cat</b> &lt;file&gt;      print a file
  <b>pwd</b>             where am I
  <b>sudo</b> &lt;cmd&gt;      run as root (needs password)
  <b>rev</b> &lt;text&gt;      reverse text
  <b>echo</b> &lt;text&gt;     print text
  <b>whoami</b>, <b>date</b>, <b>clear</b>, <b>trace</b>, <b>neofetch</b>
  <b>hint</b>            get a hint (+8% trace)
  <b>exit</b>            close terminal`),
    ls: (args) => {
        const all = args.includes('-a');
        const target = resolvePath(args.find(a => !a.startsWith('-')));
        if (!FS[target]) return termText(`ls: cannot access '${target}': No such file or directory`, 'err');
        if (!FS[target].dir) return termText(baseName(target));
        const items = listDir(target).filter(k => all || !baseName(k).startsWith('.'));
        termPrint(items.map(k => FS[k].dir ? `<span class="accent">${baseName(k)}/</span>` : FS[k].root ? `<span class="warn">${baseName(k)}</span>` : baseName(k)).join('  ') || '<span class="dim">(empty)</span>');
    },
    cd: (args) => {
        const target = resolvePath(args[0] || '~');
        if (!FS[target]) return termText(`cd: ${args[0]}: No such file or directory`, 'err');
        if (!FS[target].dir) return termText(`cd: ${args[0]}: Not a directory`, 'err');
        term.cwd = target;
    },
    pwd: () => termText(term.cwd),
    cat: (args, asRoot) => {
        if (!args[0]) return termText('cat: missing file operand', 'err');
        const target = resolvePath(args[0]);
        const f = FS[target];
        if (!f) return termText(`cat: ${args[0]}: No such file or directory`, 'err');
        if (f.dir) return termText(`cat: ${args[0]}: Is a directory`, 'err');
        if (f.root && !asRoot) return termText(`cat: ${args[0]}: Permission denied (try sudo)`, 'err');
        termText(f.content());
        if (f.onRead) f.onRead();
    },
    rev: (args) => termText(reverse(args.join(' '))),
    echo: (args) => termText(args.join(' ')),
    whoami: (args, asRoot) => termText(asRoot ? 'root' : 'operator'),
    date: () => termText(new Date().toString()),
    clear: () => { els.term.output.innerHTML = ''; },
    exit: () => minimizeWindow('terminal'),
    trace: () => termPrint(`Trace level: <span class="${State.trace >= 75 ? 'err' : State.trace >= 45 ? 'warn' : 'accent'}">${Math.floor(State.trace)}%</span> · Segments: ${State.found.map((f, i) => f ? `0${i + 1}✓` : `0${i + 1}·`).join(' ')}`),
    neofetch: () => {
        unlock('neofetch');
        const up = fmtTime((Date.now() - State.startTime) / 1000);
        termPrint(`<span class="accent">   _____ </span>   <b>operator</b>@<b>sigma</b>
<span class="accent">  |  ___|</span>   -------------
<span class="accent">   \\ \\   </span>   OS: Sigma OS v4.0.4-RECOVERY
<span class="accent">    > >  </span>   Kernel: 6.6.6-grindset
<span class="accent">   / /   </span>   Uptime: ${up}
<span class="accent">  |_____|</span>   Shell: sigsh 1.0
             Difficulty: ${DIFFICULTY[State.difficulty].label}
             Trace: ${Math.floor(State.trace)}%
             Mood: unbothered`);
    },
    doom: () => { unlock('doom'); termText('Loading DOOM.WAD... ERROR: Ticket #666 was REJECTED. Ask IT.', 'err'); },
    hack: () => termText("You're already hacking. This is the hacking.", 'dim'),
    sigma: () => termText('Σ  rise and grind, operator. Σ', 'accent'),
    hello: () => termText('hi :)'),
    rm: (args) => {
        if (args.includes('-rf') || args.includes('-fr')) {
            unlock('rmrf');
            termText('rm: refusing to delete the universe. This incident will be reported.', 'err');
            addTrace(3);
        } else termText('rm: permission denied. Nothing here is yours.', 'err');
    },
    hint: () => {
        const hints = [
            [0, 'SEG-01: The Projects page. Deprecated project. Expand everything.'],
            [1, 'SEG-02: Sys Admin → Legacy Recovery. Black bars hide nothing from a mouse drag (select the text).'],
            [2, 'SEG-03: Check Mail from J. Doe. It\'s backwards — try: rev <text>'],
            [3, 'SEG-04: `sudo cat /root/segment04.key`. Password: Dave\'s cat\'s name (HR Portal), lowercase.'],
        ];
        const next = hints.find(([i]) => !State.found[i]);
        State.hintsUsed++;
        addTrace(8);
        if (next) termPrint(`<span class="warn">HINT:</span> ${escapeHtml(next[1])}`);
        else termPrint('<span class="warn">HINT:</span> You have all segments. Paste SEG-01..04 together (no spaces) into the Intranet Decoder, then put the code into Verify 🔒.');
    },
    sudo: (args) => {
        if (!args.length) return termText('usage: sudo <command>', 'err');
        if (args.join(' ') === 'make me a sandwich') return termText('Okay. 🥪', 'accent');
        if (Date.now() < term.sudoUntil) return runCommand(args, true);
        term.pendingSudo = args;
        term.sudoTries = 0;
    },
};
COMMANDS.dir = COMMANDS.ls;
COMMANDS.cls = COMMANDS.clear;
COMMANDS.type = COMMANDS.cat;

function runCommand(parts, asRoot = false) {
    const [cmd, ...args] = parts;
    const fn = COMMANDS[cmd];
    if (!fn) return termText(`sigsh: command not found: ${cmd}`, 'err');
    fn(args, asRoot);
}

els.term.input.addEventListener('keydown', (e) => {
    Sounds.key();
    const input = els.term.input;
    if (e.key === 'Enter') {
        const raw = input.value;
        input.value = '';
        if (term.pendingSudo) {
            termText(`[sudo] password for operator: ${'*'.repeat(raw.length)}`, 'dim');
            if (raw.trim().toLowerCase() === CONFIG.PET) {
                const cmd = term.pendingSudo;
                term.pendingSudo = null;
                term.sudoUntil = Date.now() + 5 * 60 * 1000;
                unlock('rootkit');
                updatePrompt();
                runCommand(cmd, true);
            } else {
                term.sudoTries++;
                termText('Sorry, try again.', 'err');
                addTrace(2);
                if (term.sudoTries >= 3) {
                    termText('sudo: 3 incorrect password attempts', 'err');
                    term.pendingSudo = null;
                }
            }
            updatePrompt();
            return;
        }
        termPrint(`<span class="dim">${escapeHtml(els.term.prompt.innerText)}</span> ${escapeHtml(raw)}`);
        const parts = raw.trim().split(/\s+/).filter(Boolean);
        if (parts.length) {
            term.history.push(raw);
            term.hIndex = term.history.length;
            runCommand(parts);
        }
        updatePrompt();
    } else if (e.key === 'ArrowUp' && !term.pendingSudo) {
        e.preventDefault();
        if (term.hIndex > 0) input.value = term.history[--term.hIndex];
    } else if (e.key === 'ArrowDown' && !term.pendingSudo) {
        e.preventDefault();
        if (term.hIndex < term.history.length - 1) input.value = term.history[++term.hIndex];
        else { term.hIndex = term.history.length; input.value = ''; }
    } else if (e.key === 'Tab') {
        e.preventDefault();
        const parts = input.value.split(' ');
        const last = parts[parts.length - 1];
        let candidates;
        if (parts.length === 1) candidates = Object.keys(COMMANDS).filter(c => c.startsWith(last));
        else {
            const slash = last.lastIndexOf('/');
            const dirPart = slash >= 0 ? last.slice(0, slash + 1) : '';
            const dir = resolvePath(dirPart || '.');
            const prefix = last.slice(slash + 1);
            candidates = listDir(dir).map(k => dirPart + baseName(k) + (FS[k].dir ? '/' : '')).filter(n => n.startsWith(last) && (prefix.startsWith('.') || !baseName(n.replace(/\/$/, '')).startsWith('.')));
        }
        if (candidates.length === 1) { parts[parts.length - 1] = candidates[0]; input.value = parts.join(' ') + (candidates[0].endsWith('/') ? '' : ' '); }
        else if (candidates.length > 1) termText(candidates.join('  '), 'dim');
    } else if (e.key === 'l' && e.ctrlKey) {
        e.preventDefault();
        els.term.output.innerHTML = '';
    }
});
els.term.root.addEventListener('mouseup', () => { if (!String(window.getSelection())) els.term.input.focus(); });

// ============================================================
// NOTES
// ============================================================
els.notes.clear.onclick = () => {
    if (els.notes.clear.dataset.confirm) {
        els.notes.area.value = '';
        delete els.notes.clear.dataset.confirm;
        els.notes.clear.innerText = 'Clear';
    } else {
        els.notes.clear.dataset.confirm = '1';
        els.notes.clear.innerText = 'Really?';
        setTimeout(() => { delete els.notes.clear.dataset.confirm; els.notes.clear.innerText = 'Clear'; }, 2500);
    }
};
els.notes.copy.onclick = async () => {
    try { await navigator.clipboard.writeText(els.notes.area.value); }
    catch (e) { els.notes.area.select(); document.execCommand('copy'); }
    toast('Notes copied to clipboard', 'info', 1800);
};

// ============================================================
// VERIFY / WIN / LOSE
// ============================================================
const verifyAttempt = () => {
    const input = els.verify.input.value.trim().toUpperCase();
    if (State.phase !== 'playing') return;
    if (input === CONFIG.DECODED_CODE) {
        winGame();
    } else {
        State.stats.wrongVerifies++;
        els.verify.msg.innerText = 'ACCESS DENIED';
        els.verify.msg.style.color = 'var(--danger)';
        const w = $('#window-verify');
        w.classList.add('shake');
        setTimeout(() => w.classList.remove('shake'), 500);
        Sounds.error();
        addTrace(4);
    }
};
els.verify.btn.onclick = verifyAttempt;
els.verify.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') verifyAttempt(); });

function stopTimers() {
    State.timers.forEach(t => { clearInterval(t); clearTimeout(t); });
    State.timers = [];
    clearInterval(decodeInterval);
}

function computeScore(elapsed) {
    const diff = DIFFICULTY[State.difficulty];
    const s = State.stats;
    const parts = [
        ['Restoration', 5000],
        ['Difficulty bonus', diff.bonus],
        ['Speed bonus', Math.max(0, Math.round(6000 - elapsed * 12))],
        ['Stealth bonus', Math.round((100 - State.trace) * 30)],
        ['Firewall points', Math.round(s.defensePoints / 2)],
        ['Hints used', -State.hintsUsed * 600],
        ['Bad attempts', -(s.wrongDecodes + s.wrongVerifies) * 250],
    ];
    const total = Math.max(0, parts.reduce((a, [, v]) => a + v, 0));
    const rank = total >= 15500 ? 'Σ' : total >= 12500 ? 'S' : total >= 9500 ? 'A' : total >= 7000 ? 'B' : total >= 5000 ? 'C' : 'D';
    return { parts, total, rank };
}

function winGame() {
    State.phase = 'won';
    stopTimers();
    const elapsed = (Date.now() - State.startTime) / 1000;
    if (elapsed < 240) unlock('speedrun');
    if (State.trace < 30) unlock('ghost');
    if (State.trace >= 85) unlock('clutch');
    if (State.hintsUsed === 0) unlock('bigbrain');
    if (State.difficulty === 'sigma') unlock('grindset');
    const { parts, total, rank } = computeScore(elapsed);
    if (rank === 'Σ') unlock('sigma_rank');

    const board = Store.get('leaderboard', []);
    board.push({ score: total, rank, time: Math.round(elapsed), diff: DIFFICULTY[State.difficulty].label, at: Date.now() });
    board.sort((a, b) => b.score - a.score);
    Store.set('leaderboard', board.slice(0, 5));

    $('#win-rank').innerText = rank;
    $('#win-rank').className = 'rank-badge r-' + (rank === 'Σ' ? 'sigma' : rank);
    $('#win-stats').innerHTML = `
        <div class="stat-row"><span>Time</span><b>${fmtTime(elapsed)}</b></div>
        <div class="stat-row"><span>Final trace</span><b>${Math.floor(State.trace)}%</b></div>
        <div class="stat-row"><span>Nodes deflected / missed</span><b>${State.stats.hits} / ${State.stats.misses + State.stats.friendlyHits}</b></div>
        <div class="stat-row"><span>Best combo</span><b>x${State.stats.maxCombo}</b></div>
        <hr>
        ${parts.map(([k, v]) => [k, v || 0]).map(([k, v]) => `<div class="stat-row"><span>${k}</span><b class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : ''}${v.toLocaleString()}</b></div>`).join('')}
        <div class="stat-row total"><span>SCORE</span><b>${total.toLocaleString()}</b></div>`;
    $('#win-ach').innerHTML = State.runAchievements.length
        ? '<h3>This run</h3>' + State.runAchievements.map(id => `<span class="ach-chip" title="${ACHIEVEMENTS[id].desc}">${ACHIEVEMENTS[id].icon} ${ACHIEVEMENTS[id].name}</span>`).join('')
        : '';
    renderLeaderboard($('#win-leaderboard'));
    $('#win-overlay').classList.remove('hidden');
    Sounds.win();
    confetti();
}

function gameOver() {
    State.phase = 'over';
    stopTimers();
    // Tear down any running minigame
    els.minigame.overlay.classList.add('hidden');
    els.minigame.grid.innerHTML = '';
    State.minigameActive = false;
    const elapsed = (Date.now() - State.startTime) / 1000;
    $('#lose-stats').innerHTML = `
        <div class="stat-row"><span>Survived</span><b>${fmtTime(elapsed)}</b></div>
        <div class="stat-row"><span>Segments found</span><b>${State.found.filter(Boolean).length} / 4</b></div>
        <div class="stat-row"><span>Intrusions repelled</span><b>${State.stats.defended}</b></div>
        <div class="stat-row"><span>Difficulty</span><b>${DIFFICULTY[State.difficulty].label}</b></div>`;
    $('#gameover-overlay').classList.remove('hidden');
    Sounds.lose();
}

$$('.restart-btn').forEach(b => b.onclick = () => location.reload());

function confetti() {
    const colors = ['#2f81f7', '#238636', '#e3b341', '#ff5f56', '#a371f7', '#fff'];
    for (let i = 0; i < 120; i++) {
        const c = document.createElement('div');
        c.className = 'confetti';
        c.style.left = Math.random() * 100 + 'vw';
        c.style.background = pick(colors);
        c.style.animationDelay = Math.random() * 1.5 + 's';
        c.style.animationDuration = 2.5 + Math.random() * 2 + 's';
        c.style.setProperty('--rot', rand(720) + 'deg');
        document.body.appendChild(c);
        setTimeout(() => c.remove(), 5000);
    }
}
