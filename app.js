/**
 * SIGMA OS — RESTORE SESSION
 * A dark-web horror hacking game. No external dependencies.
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
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const onion = () => Array.from({ length: 14 }, () => 'abcdefghijklmnopqrstuvwxyz234567'[rand(32)]).join('') + '.onyx';
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const KEY_COUNT = 6, SEG_LEN = 6, KEY_LEN = KEY_COUNT * SEG_LEN;
const FULL_HASH = hex(KEY_LEN);

const CONFIG = {
    FULL_HASH,
    SEGMENTS: Array.from({ length: KEY_COUNT }, (_, i) => FULL_HASH.substring(i * SEG_LEN, (i + 1) * SEG_LEN)),
    DECODED_CODE: `SIGMA-${alnum(4)}-${alnum(4)}`,
    PET: pick(['biscuit', 'nebula', 'pixel', 'waffles', 'mochi', 'gizmo', 'pickles']),
    FREQ: String(3000 + rand(6000)),
    DECOY_FREQS: [String(3000 + rand(6000)), String(3000 + rand(6000))],
    CAPTCHA_WORDS: ['ghost', 'basement', 'hollow', 'neighbor', 'static', 'wither', 'crawl', 'vacant'],
};

const INDEX_URL = 'local://index';
const SITES = {
    dollhouse: 'http://' + onion(),
    lastseen: 'http://' + onion(),
    tenants: 'http://' + onion(),
    signals: 'http://' + onion(),
    mirror: 'http://' + onion(),   // unlisted: only found with `netscan`
    honeypot: 'http://' + onion(),
    dead: [1, 2, 3].map(() => 'http://' + onion()),
};

// ------------------------------------------------------------
// RANDOMIZED HIDING SPOTS: 6 of 9 methods are picked each run
// and shuffled into a random segment order.
// ------------------------------------------------------------
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// ------------------------------------------------------------
// NIGHTS (levels). Same core loop, new puzzles and new threats.
// The night is picked with ?night=N and unlocked by beating the one before.
// ------------------------------------------------------------
const OLD_METHODS = ['doll', 'redact', 'jdoe', 'root', 'radio', 'mirror', 'b64', 'grep', 'vault'];
const NEW_METHODS = ['cam', 'rot', 'strings', 'zip', 'morse', 'ps', 'exif'];
const LEVELS = {
    1: {
        title: 'Apartment 4C', tag: 'NIGHT 1', place: 'apartment 4C',
        sub: 'apartment 4C. 10:00 PM. the key is in pieces, somewhere on the dark net.<br>find it before dawn. and if you hear footsteps, turn off the lights.',
        pick: () => shuffle(OLD_METHODS).slice(0, KEY_COUNT),
        cams: false, power: false, watcher: false, visitorMul: 1,
        win: 'The key is whole. Sunlight is coming.',
    },
    2: {
        title: 'The Night Shift', tag: 'NIGHT 2', place: 'the security office',
        sub: 'you took the night guard job downstairs to find out what walks these halls.<br>new key, new hiding places. and now you can watch it coming on the cameras.',
        pick: () => shuffle(NEW_METHODS).slice(0, KEY_COUNT),
        cams: true, power: false, watcher: false, visitorMul: 0.9,
        win: 'The shift is over. The day guard is late. He is never late.',
    },
    3: {
        title: 'Last Light', tag: 'NIGHT 3', place: 'apartment 4C',
        sub: 'back in 4C. it knows which door is yours now.<br>the power is failing, and something is using your webcam.',
        pick: () => shuffle([...shuffle(NEW_METHODS).slice(0, 3), ...shuffle(OLD_METHODS).slice(0, 3)]),
        cams: true, power: true, watcher: true, visitorMul: 0.8,
        win: 'Sunlight. The footsteps stop. For the first time in three nights, the building is quiet.',
    },
};
const NIGHTS_BEATEN = (() => { try { return JSON.parse(localStorage.getItem('sigma.nightsBeaten')) || 0; } catch (e) { return 0; } })();
const REQUESTED_NIGHT = parseInt(new URLSearchParams(location.search).get('night'), 10) || 1;
const LEVEL_ID = Math.max(1, Math.min(3, REQUESTED_NIGHT, NIGHTS_BEATEN + 1));
const LEVEL = LEVELS[LEVEL_ID];
document.body.dataset.level = LEVEL_ID;
const METHODS = LEVEL.pick();
const has = (m) => METHODS.includes(m);
const segOf = (m) => METHODS.indexOf(m);
const segLabel = (m) => `SEG-0${segOf(m) + 1}`;
const segVal = (m) => CONFIG.SEGMENTS[segOf(m)];
const findBy = (m) => { if (has(m)) markFound(segOf(m)); };
CONFIG.BUILT_YEAR = String(1904 + rand(70));
CONFIG.DOLL_BOX = 12 + rand(3);
CONFIG.ROOT_FILE = '/root/' + pick(['segment', 'piece', 'shard', 'fragment']) + '.key';
CONFIG.ROT = 1 + rand(24);
CONFIG.ZIP_PASS = pick(['lodger', 'tallman', 'neighbor', 'janitor', 'stilts', 'grinner', 'visitor']);
CONFIG.PHOTO = `IMG_${1000 + rand(9000)}.jpg`;
CONFIG.WATCHER_PID = 300 + rand(9000);
SITES.logbook = 'http://' + onion();
SITES.elevator = 'http://' + onion();
SITES.lostfound = 'http://' + onion();
CONFIG.B64 = btoa(has('b64') ? `${segLabel('b64')}: ${segVal('b64')}` : 'nice try. nothing here. go outside.');

const METHOD_INFO = {
    doll: { clue: 'A dollhouse keeps its secrets in the attic.', hint: 'Dollhouse Archive (on the Index) → the stairs → attic → open every box.' },
    redact: { clue: 'The missing have files. Some words are painted over.', hint: 'Last Seen → pass the captcha → case #0451. The black bar is just paint: drag-select it. (Or curl the page.)' },
    jdoe: { clue: 'J. Doe has one. Check your inbox.', hint: 'The mail from J. Doe is backwards. Try: rev <text>' },
    root: { clue: 'Root\'s home directory. Ask the tenants about the man with the cat.', hint: 'sudo ls /root, then sudo cat the key file. The password is d4ve\'s cat\'s name (Tenants Board), lowercase.' },
    radio: { clue: 'A voice on the radio, on odd hours.', hint: 'Lost Signals lists ΣIGMA-6\'s frequency. On an odd hour run: radio <freq>. ~/nato.txt turns the words into hex.' },
    mirror: { clue: 'An address the Index won\'t list. Look at what it\'s made of, not what it shows.', hint: 'netscan → find the UNLISTED service → curl it → read the HTML comments.' },
    b64: { clue: 'Someone on the tenants board posted theirs in a code the mods can\'t read.', hint: 'Tenants Board → cipher_kid\'s post. Decode it in the terminal: base64 -d <text>' },
    grep: { clue: 'Buried in the system log, under a thousand lines of noise.', hint: 'The log is too long to read. Search it: grep SEG /var/log/syslog' },
    vault: { clue: 'Your own vault. Its PIN is the year this building went up.', hint: 'The Tenants Board header says when the building was established. Then: unlock vault.lock <year>' },
    cam: { clue: 'Something is written on the basement wall. The cameras can almost read it.', hint: 'Open Cameras 📹 → click CAM 4 (Basement) → ENHANCE, and wait for it to sharpen.' },
    rot: { clue: 'Caesar intercepted a message. He always shifts his letters by the same number. The guard logbook knows it.', hint: 'Night Shift Logbook (on the Index) says how far Caesar shifts. Then: rot <n> intercepted.txt' },
    strings: { clue: 'The badge reader\'s firmware has words buried in the noise.', hint: 'cat /opt/badge/badge.bin is garbage. Pull out the readable text: strings /opt/badge/badge.bin' },
    zip: { clue: 'The evidence was zipped and locked. The password is what the guards call the thing in the basement.', hint: 'Night Shift Logbook → the guards\' name for it. Then: unzip evidence.zip <name>' },
    morse: { clue: 'The elevator is stuck between floors. Its lamp keeps blinking the same pattern.', hint: 'Elevator Diagnostics (on the Index) → copy the lamp pattern → morse <pattern> in the terminal.' },
    ps: { clue: 'Something is running on this machine that you didn\'t start. Look at every process, not just yours.', hint: 'ps only shows your own processes. Try: ps -a' },
    exif: { clue: 'A photo in the Lost & Found remembers more than it shows. Read what\'s written inside the file.', hint: 'Lost & Found (on the Index) → note the photo\'s file name → exif ' + CONFIG.PHOTO },
};
const MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
const toMorse = (t) => t.split('').map(c => MORSE[c] || '?').join(' ');
const rotate = (t, n) => t.replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + n + 26) % 26 + b); });

const DIFFICULTY = {
    casual: { label: 'CASUAL', minuteMs: 2500, visitorMin: 140, visitorMax: 220, react: 9000, still: 4000, nodes: 8, spawnStart: 1100, spawnEnd: 800, ttlStart: 2800, ttlEnd: 2200, friendly: 0.1, intrusionMin: 150, intrusionMax: 220, bonus: 0 },
    normal: { label: 'NORMAL', minuteMs: 1600, visitorMin: 90, visitorMax: 150, react: 6500, still: 5000, nodes: 12, spawnStart: 900, spawnEnd: 550, ttlStart: 2300, ttlEnd: 1600, friendly: 0.15, intrusionMin: 100, intrusionMax: 160, bonus: 2000 },
    sigma: { label: 'Σ SIGMA', minuteMs: 1000, visitorMin: 55, visitorMax: 95, react: 4500, still: 6500, nodes: 16, spawnStart: 750, spawnEnd: 380, ttlStart: 1900, ttlEnd: 1200, friendly: 0.22, intrusionMin: 70, intrusionMax: 110, bonus: 4500 },
};

const NIGHT_START = 22 * 60;   // 10:00 PM
const NIGHT_END = 30 * 60;     // 6:00 AM

// ============================================================
// STATE
// ============================================================
const State = {
    phase: 'boot', // boot | title | playing | won | over
    difficulty: 'normal',
    zIndexCounter: 20,
    startTime: 0,
    gameMinutes: NIGHT_START,
    found: Array(KEY_COUNT).fill(false),
    minigameActive: false,
    hasBeenHacked: false,
    hintsUsed: 0,
    lightsOff: false,
    visitor: null,
    captchaPassed: false,
    captchaWord: pick(CONFIG.CAPTCHA_WORDS),
    bookmarks: [],
    decrypt: null,
    netDown: false,
    stats: { hits: 0, misses: 0, friendlyHits: 0, defended: 0, breached: 0, wrongDecodes: 0, wrongVerifies: 0, defensePoints: 0, maxCombo: 0, visitorsSurvived: 0, minutesLost: 0 },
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
    lightsBtn: $('#lights-toggle'),
    lights: $('#lights-overlay'),
    lightsMsg: $('#lights-msg'),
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
        sidebar: $('.bookmarks'),
        back: $('#nav-back'),
        fwd: $('#nav-fwd'),
        reload: $('#nav-reload'),
        star: $('#nav-star'),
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
let audioCtx = null, master = null, ambient = null;
function ensureAudio() {
    if (!audioCtx) {
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            master = audioCtx.createGain();
            master.gain.value = isMuted ? 0 : 1;
            master.connect(audioCtx.destination);
        } catch (e) { }
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
function playTone(freq, duration, type = 'sine', delay = 0, vol = 0.08) {
    if (!audioCtx) return;
    try {
        const t = audioCtx.currentTime + delay;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
        osc.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(t + duration);
    } catch (e) { }
}
let noiseBuf = null;
function noise(duration, { delay = 0, vol = 0.2, freq = 400, q = 1, type = 'lowpass' } = {}) {
    if (!audioCtx) return;
    try {
        if (!noiseBuf) {
            noiseBuf = audioCtx.createBuffer(1, audioCtx.sampleRate * 2, audioCtx.sampleRate);
            const d = noiseBuf.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        const t = audioCtx.currentTime + delay;
        const src = audioCtx.createBufferSource();
        src.buffer = noiseBuf;
        const f = audioCtx.createBiquadFilter();
        f.type = type; f.frequency.value = freq; f.Q.value = q;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + duration);
        src.connect(f); f.connect(g); g.connect(master);
        src.start(t, Math.random()); src.stop(t + duration);
    } catch (e) { }
}
function startAmbient() {
    if (!audioCtx || ambient) return;
    try {
        // Low drone with a slow swell
        const drone = audioCtx.createOscillator();
        drone.type = 'sawtooth'; drone.frequency.value = 43;
        const lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 120;
        const g = audioCtx.createGain(); g.gain.value = 0.035;
        const lfo = audioCtx.createOscillator(); lfo.frequency.value = 0.07;
        const lfoG = audioCtx.createGain(); lfoG.gain.value = 0.02;
        lfo.connect(lfoG); lfoG.connect(g.gain);
        drone.connect(lp); lp.connect(g); g.connect(master);
        drone.start(); lfo.start();
        // Rain-like brown noise
        const len = audioCtx.sampleRate * 3;
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const d = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
        const src = audioCtx.createBufferSource(); src.buffer = buf; src.loop = true;
        const rg = audioCtx.createGain(); rg.gain.value = 0.25;
        src.connect(rg); rg.connect(master); src.start();
        // Dissonant second drone that fades in as dread rises
        const drone2 = audioCtx.createOscillator();
        drone2.type = 'sawtooth'; drone2.frequency.value = 45.7;
        const g2 = audioCtx.createGain(); g2.gain.value = 0;
        drone2.connect(lp); lp.connect(g2); g2.connect(master);
        drone2.start();
        ambient = { drone, lfo, src, drone2, g2, lp };
    } catch (e) { }
}
function stopAmbient() {
    if (!ambient) return;
    try { ambient.drone.stop(); ambient.lfo.stop(); ambient.src.stop(); ambient.drone2.stop(); } catch (e) { }
    ambient = null;
}
const Sounds = {
    click: () => playTone(800, 0.05, 'square', 0, 0.04),
    key: () => playTone(1400 + rand(400), 0.02, 'square', 0, 0.012),
    error: () => { playTone(160, 0.25, 'sawtooth'); playTone(110, 0.3, 'sawtooth', 0.1); },
    success: () => [660, 880, 1320].forEach((f, i) => playTone(f, 0.18, 'sine', i * 0.08)),
    alert: () => [600, 450, 600, 450].forEach((f, i) => playTone(f, 0.15, 'square', i * 0.16, 0.06)),
    hit: (combo) => playTone(500 + Math.min(combo, 20) * 60, 0.08, 'triangle', 0, 0.1),
    hurt: () => playTone(90, 0.4, 'sawtooth', 0, 0.12),
    segment: () => [523, 659, 784, 1046].forEach((f, i) => playTone(f, 0.15, 'triangle', i * 0.07)),
    win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => playTone(f, 0.25, 'triangle', i * 0.12, 0.1)),
    lose: () => [400, 300, 200, 100].forEach((f, i) => playTone(f, 0.35, 'sawtooth', i * 0.2, 0.1)),
    mail: () => { playTone(988, 0.1, 'sine'); playTone(1318, 0.15, 'sine', 0.1); },
    step: (loud) => { noise(0.12, { vol: 0.08 + loud * 0.5, freq: 260 }); playTone(70, 0.1, 'sine', 0, 0.05 + loud * 0.25); },
    knock: () => [0, 0.28, 0.56].forEach(t => { noise(0.1, { delay: t, vol: 0.7, freq: 300 }); playTone(110, 0.12, 'sine', t, 0.4); }),
    handle: () => { noise(0.5, { vol: 0.25, freq: 1800, q: 6, type: 'bandpass' }); playTone(300, 0.4, 'square', 0.1, 0.02); },
    heartbeat: () => { playTone(55, 0.12, 'sine', 0, 0.35); playTone(50, 0.14, 'sine', 0.18, 0.28); },
    lightSwitch: () => { noise(0.04, { vol: 0.4, freq: 3000, type: 'highpass' }); },
    scream: () => {
        noise(1.7, { vol: 0.9, freq: 1200, q: 0.7, type: 'bandpass' });
        noise(0.25, { vol: 1, freq: 80 });
        if (!audioCtx) return;
        try {
            const t = audioCtx.currentTime;
            const shaper = audioCtx.createWaveShaper();
            const curve = new Float32Array(1024);
            for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 12); }
            shaper.curve = curve;
            const g = audioCtx.createGain();
            g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.7);
            shaper.connect(g); g.connect(master);
            [[880, 1500], [932, 1700], [60, 55], [1245, 1900]].forEach(([a, b], i) => {
                const o = audioCtx.createOscillator();
                o.type = i === 2 ? 'square' : 'sawtooth';
                o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + 1.6);
                o.connect(shaper); o.start(t); o.stop(t + 1.7);
            });
        } catch (e) { }
    },
    breath: () => {
        noise(1.1, { vol: 0.22, freq: 700, q: 1.5, type: 'bandpass' });
        noise(1.4, { delay: 1.5, vol: 0.16, freq: 500, q: 1.5, type: 'bandpass' });
    },
    creak: () => { if (!audioCtx) return; const t = audioCtx.currentTime; try { const o = audioCtx.createOscillator(), g = audioCtx.createGain(), f = audioCtx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70 + rand(30), t); o.frequency.linearRampToValueAtTime(110 + rand(60), t + 1.2); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 8; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.3); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3); o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 1.4); } catch (e) { } },
    scratch: () => { for (let i = 0; i < 5; i++) noise(0.18, { delay: i * 0.26 + Math.random() * 0.08, vol: 0.09, freq: 2400, q: 3, type: 'bandpass' }); },
    slam: () => { noise(0.6, { vol: 0.5, freq: 140 }); playTone(48, 0.5, 'sine', 0, 0.3); },
    sting: () => { playTone(1760, 0.9, 'sine', 0, 0.05); playTone(1867, 0.9, 'sine', 0, 0.05); noise(0.5, { vol: 0.25, freq: 3000, type: 'highpass' }); },
    static: (ms) => noise(ms / 1000, { vol: 0.12, freq: 2500, type: 'highpass' }),
};
const updateMuteIcon = () => { els.mute.innerText = isMuted ? '🔇' : '🔊'; };
updateMuteIcon();
els.mute.onclick = () => {
    isMuted = !isMuted; Store.set('muted', isMuted); updateMuteIcon();
    if (master) master.gain.value = isMuted ? 0 : 1;
};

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
    survivor: { icon: '🚪', name: 'Hold Your Breath', desc: 'Survive a visit.' },
    deep_diver: { icon: '🕳️', name: 'Deep Diver', desc: 'Find an unlisted hidden service.' },
    not_robot: { icon: '🤖', name: 'Definitely Not a Robot', desc: 'Pass the captcha.' },
    radio: { icon: '📻', name: 'Numbers Station', desc: 'Catch a live transmission.' },
    phished: { icon: '🎣', name: 'Certified Phish', desc: 'Fall for an obvious trap.' },
    rmrf: { icon: '💣', name: 'Chaos Agent', desc: 'Attempt to delete the universe.' },
    neofetch: { icon: '🐧', name: 'I Use Sigma btw', desc: 'Run neofetch.' },
    doom: { icon: '👹', name: 'Can It Run Doom?', desc: 'It cannot.' },
    rootkit: { icon: '#️⃣', name: 'I Am Root', desc: 'Successfully sudo.' },
    collector: { icon: '🧩', name: 'Collector', desc: 'Locate all six key segments.' },
    speedrun: { icon: '⚡', name: 'Speedrunner', desc: 'Win in under 6 real minutes.' },
    untouchable: { icon: '👻', name: 'Untouchable', desc: 'Win without ever losing a firewall fight.' },
    dawn: { icon: '🌅', name: 'Dawn Patrol', desc: 'Win after 5:00 AM.' },
    bigbrain: { icon: '🧠', name: 'Big Brain', desc: 'Win without using hints.' },
    grindset: { icon: 'Σ', name: 'Sigma Grindset', desc: 'Win on Σ SIGMA difficulty.' },
    sigma_rank: { icon: '👑', name: 'Truly Sigma', desc: 'Achieve rank Σ.' },
    night2: { icon: '🔦', name: 'Graveyard Shift', desc: 'Survive Night 2: The Night Shift.' },
    night3: { icon: '🌅', name: 'Last Light', desc: 'Survive all three nights.' },
    caesar: { icon: '🏛️', name: 'Et Tu', desc: 'Undo Caesar\'s shift.' },
    electrician: { icon: '⚡', name: 'Electrician', desc: 'Reset the breaker in a blackout.' },
    unseen: { icon: '🙈', name: 'Unseen', desc: 'Cover the webcam before it sees you.' },
};
let unlocked = Store.get('achievements', {});

function unlock(id) {
    if (!ACHIEVEMENTS[id] || State.runAchievements.includes(id)) return;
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
        : '<li class="lb-empty">No survivors yet.</li>';
}

function showTitle() {
    State.phase = 'title';
    els.title.classList.remove('hidden');
    renderNightPick();
    renderLeaderboard($('#title-leaderboard'));
    $('#title-ach-count').innerText = `${Object.keys(unlocked).filter(k => ACHIEVEMENTS[k]).length} / ${Object.keys(ACHIEVEMENTS).length}`;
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
    $('.os-identity .version').innerText = `${LEVEL.tag} · ${LEVEL.title.toUpperCase()}`;
    if (LEVEL.cams) renderCams();
    const man = $('#pdf-level');
    if (man) man.innerHTML = LEVEL_ID === 1 ? '' : `<h2>6. ${LEVEL.tag}: ${LEVEL.title.toUpperCase()}</h2>
        <p>New hiding places tonight, and new terminal tools to dig them out: <code>rot</code>, <code>strings</code>, <code>unzip</code>, <code>morse</code>, <code>exif</code>, <code>ps</code>. Type <code>help</code> and <code>man &lt;cmd&gt;</code>.</p>
        <p><strong>Cameras 📹:</strong> it comes up from the basement (CAM 4), then the stairwell, then the hallway. When it's on CAM 2, get ready to kill the lights. Click a feed to look closer, but don't stare at it.</p>
        ${LEVEL.power ? `<p><strong>Blackouts:</strong> when the power dies you only see what your flashlight points at. Type <code>breaker</code> to reset it.</p>
        <p><strong>The webcam:</strong> if the <span style="color:#f33">● CAM</span> light turns on, cover it fast: click it, press <b>C</b>, or type <code>camoff</code>. If it sees you, it comes.</p>` : ''}`;
    State.startTime = Date.now();
    document.body.classList.add('playing');
    els.desktop.classList.remove('hidden');
    $$('.window').forEach(w => {
        w.style.top = (4 + Math.random() * 12) + '%';
        w.style.left = (12 + Math.random() * 30) + '%';
    });
    startAmbient();
    const diff = DIFFICULTY[State.difficulty];
    updateClock();
    State.timers.push(setInterval(tickNight, diff.minuteMs));
    State.timers.push(setInterval(updateClock, 1000));
    scheduleIntrusion();
    scheduleVisitor(diff.visitorMin + Math.random() * (diff.visitorMax - diff.visitorMin));
    deliverMail();
    scheduleEvent();
    scheduleAmbience();
    setTimeout(() => focusWindow('pdf-viewer'), 400);
    termBoot();
    toast(`<b>${LEVEL.tag}: ${LEVEL.title}.</b> It's 10:00 PM. You have until <b>dawn</b>. Read <b>How to Play.pdf</b> first.`, 'info', 6000);
    if (LEVEL.power) document.addEventListener('mousemove', (e) => { document.body.style.setProperty('--mx', e.clientX + 'px'); document.body.style.setProperty('--my', e.clientY + 'px'); });
}

// ============================================================
// NIGHT CLOCK
// ============================================================
const nightHour = () => Math.floor(State.gameMinutes / 60) % 24;
function fmtNight(min = State.gameMinutes) {
    const h = Math.floor(min / 60) % 24, m = min % 60;
    return `${h % 12 || 12}:${pad2(m)} ${h < 12 ? 'AM' : 'PM'}`;
}
const isOddHour = () => nightHour() % 2 === 1;

function tickNight() {
    if (State.phase !== 'playing' || State.minigameActive) return;
    const prevHour = nightHour();
    State.gameMinutes++;
    updateClock();
    if (nightHour() !== prevHour) onHourChange();
    if (State.gameMinutes >= NIGHT_END) gameOver('dawn');
}
function onHourChange() {
    const h = nightHour();
    playTone(1046, 0.4, 'sine', 0, 0.04);
    updateAmbientDread();
    if (h === 3) toast('🕒 3:00 AM. The building has gone very quiet.', 'danger', 4500);
    if (h === 4) toast('🌒 4:00 AM. Two hours until the circuit collapses.', 'danger', 4500);
    if (h === 5) toast('🌘 5:00 AM. One hour left.', 'danger', 4500);
    if (currentUrl() === SITES.signals && !els.browser.viewport.querySelector('.dw-loading')) renderPage(SITES.signals);
}
function loseTime(min, why) {
    if (State.phase !== 'playing') return;
    State.gameMinutes += min;
    State.stats.minutesLost += min;
    updateClock();
    toast(`⏱ ${why}: <b>-${min} min</b> (now ${fmtNight()})`, 'danger', 2500);
    if (State.gameMinutes >= NIGHT_END) gameOver('dawn');
}
function updateClock() {
    els.clock.innerText = fmtNight();
    const left = NIGHT_END - State.gameMinutes;
    document.body.dataset.night = left <= 60 ? 'late' : left <= 120 ? 'warn' : 'ok';
    document.body.style.setProperty('--dread', dread().toFixed(2));
    if (State.phase === 'playing' && dread() > 0.45 && !State.visitor && Math.random() < 0.025) {
        els.clock.innerText = '3:33 AM'; els.clock.classList.add('glitch');
        setTimeout(() => { els.clock.classList.remove('glitch'); els.clock.innerText = fmtNight(); }, 700);
        return;
    }
    if (State.phase === 'playing') els.runTimer.innerText = fmtTime((Date.now() - State.startTime) / 1000);
}

// ============================================================
// SEGMENT DISCOVERY
// ============================================================
function markFound(i) {
    if (State.found[i] || State.phase !== 'playing') return;
    State.found[i] = true;
    $(`.seg[data-seg="${i + 1}"]`).classList.add('found');
    toast(`🧩 KEY SEGMENT 0${i + 1} LOCATED`, 'success');
    Sounds.segment();
    if (State.found.every(Boolean)) {
        unlock('collector');
        toast('All six segments located. Join them in order and run <b>decrypt &lt;key&gt;</b> in the terminal.', 'info', 7000);
    }
}

document.addEventListener('selectionchange', () => {
    const s = String(window.getSelection() || '').replace(/\s/g, '').toLowerCase();
    if (s.length < SEG_LEN) return;
    ['doll', 'redact', 'jdoe'].forEach(m => {
        if (!has(m)) return;
        if (s.includes(segVal(m)) || (m === 'jdoe' && s.includes(reverse(segVal(m))))) findBy(m);
    });
});

// ============================================================
// WINDOW MANAGER
// ============================================================
function focusWindow(appId, quiet = false) {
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
    if (appId === 'terminal' && !quiet) setTimeout(() => els.term.input.focus(), 50);
}

function minimizeWindow(appId) {
    const w = document.getElementById(`window-${appId}`);
    w.classList.add('minimized');
    w.classList.remove('focused');
    const icon = $(`.app-icon[data-target="${appId}"]`);
    if (icon) icon.classList.remove('active');
}

$$('.window').forEach(w => {
    w.addEventListener('mousedown', () => { if (!w.classList.contains('focused')) focusWindow(w.dataset.app); });
    w.querySelector('.win-btn.min').onclick = (e) => { e.stopPropagation(); minimizeWindow(w.dataset.app); };
    w.querySelector('.win-btn.close').onclick = (e) => { e.stopPropagation(); minimizeWindow(w.dataset.app); };
    makeDraggable(w);
});

function makeDraggable(el) {
    const header = el.querySelector('.title-bar');
    header.addEventListener('mousedown', (e) => {
        if (e.target.closest('.win-btn')) return;
        e.preventDefault();
        const sx = e.clientX, sy = e.clientY, ox = el.offsetLeft, oy = el.offsetTop;
        focusWindow(el.dataset.app);
        const move = (ev) => {
            const ws = $('#workspace');
            el.style.left = Math.min(Math.max(ox + ev.clientX - sx, -el.offsetWidth + 80), ws.clientWidth - 80) + 'px';
            el.style.top = Math.min(Math.max(oy + ev.clientY - sy, 0), ws.clientHeight - 36) + 'px';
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

const startMenu = $('#start-menu');
$('#start-menu-btn').onclick = (e) => { e.stopPropagation(); Sounds.click(); startMenu.classList.toggle('hidden'); startMenu.style.zIndex = ++State.zIndexCounter; };
document.addEventListener('click', (e) => { if (!startMenu.contains(e.target)) startMenu.classList.add('hidden'); });
$$('#start-menu [data-open]').forEach(b => b.onclick = () => { startMenu.classList.add('hidden'); focusWindow(b.dataset.open); });
$('#menu-reboot').onclick = () => location.reload();

// ============================================================
// LIGHTS & THE VISITOR
// ============================================================
function setLights(off) {
    if (State.phase !== 'playing' || State.lightsOff === off) return;
    State.lightsOff = off;
    Sounds.lightSwitch();
    els.lights.classList.toggle('hidden', !off);
    els.lightsBtn.classList.toggle('off', off);
    document.body.classList.toggle('lights-off', off);
    const v = State.visitor;
    if (off) {
        els.lightsMsg.innerHTML = 'The lights are off.<br><small>Press <b>L</b> or click to turn them back on.</small>';
        if (document.activeElement) document.activeElement.blur();
        if (v && v.stage === 'approach') v.timeouts.push(setTimeout(beginHold, 900));
    } else if (v && v.stage === 'hold') {
        jumpscare();
    }
}
els.lightsBtn.onclick = (e) => { e.stopPropagation(); setLights(!State.lightsOff); };
els.lights.addEventListener('click', () => {
    if (State.visitor && State.visitor.stage === 'hold') return; // movement check handles this
    setLights(false);
});
document.addEventListener('keydown', (e) => {
    if (State.phase !== 'playing') return;
    const typing = e.target.matches && e.target.matches('input, textarea') && !State.lightsOff;
    if ((e.key === 'l' || e.key === 'L') && !typing && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setLights(!State.lightsOff);
        return;
    }
    noticeMovement(999);
});
let lastMouse = null;
document.addEventListener('mousemove', (e) => {
    if (lastMouse) noticeMovement(Math.hypot(e.clientX - lastMouse.x, e.clientY - lastMouse.y));
    lastMouse = { x: e.clientX, y: e.clientY };
});
document.addEventListener('mousedown', () => noticeMovement(999), true);

function noticeMovement(dist) {
    const v = State.visitor;
    if (!v || v.stage !== 'hold' || Date.now() < v.armedAt) return;
    v.moved += dist;
    if (v.moved > 12) jumpscare();
}

function scheduleVisitor(sec) {
    sec *= (1 - dread() * 0.4) * LEVEL.visitorMul;
    State.timers.push(setTimeout(() => startVisitor(false), sec * 1000));
    if (LEVEL.cams) [[24, 'basement'], [15, 'stair'], [7, 'hall']].forEach(([before, where]) => {
        State.timers.push(setTimeout(() => { if (!State.visitor) camSet(where); }, Math.max(0, sec - before) * 1000));
    });
}

function startVisitor(urgent) {
    if (State.phase !== 'playing' || State.visitor) return;
    if (State.minigameActive) { State.timers.push(setTimeout(() => startVisitor(urgent), 3000)); return; }
    const diff = DIFFICULTY[State.difficulty];
    const react = urgent ? diff.react * 0.8 : diff.react;
    const v = State.visitor = { stage: 'approach', timeouts: [], moved: 0, armedAt: 0 };
    camSet('door');
    document.body.classList.add('visitor-near');
    toast(pick(['🚪 Footsteps in the hallway. Getting closer.', '🚪 Someone is on the stairs.', '🚪 Something is walking toward your door.']) + '<br><small>Lights off (<b>L</b>). Don\'t move.</small>', 'danger', 4000);
    const steps = Math.max(4, Math.floor(react / 650));
    for (let i = 0; i < steps; i++) v.timeouts.push(setTimeout(() => Sounds.step(i / steps), i * (react / steps)));
    let beat = 950;
    const pulse = () => { if (State.visitor !== v) return; Sounds.heartbeat(); beat = Math.max(420, beat - 45); v.timeouts.push(setTimeout(pulse, beat)); };
    pulse();
    els.lights.classList.add('gap-flicker');
    if (State.lightsOff) v.timeouts.push(setTimeout(beginHold, 1200));
    v.timeouts.push(setTimeout(() => { if (State.visitor === v && v.stage === 'approach') jumpscare(); }, react));
}

function beginHold() {
    const v = State.visitor;
    if (!v || v.stage !== 'approach' || !State.lightsOff) return;
    v.stage = 'hold';
    v.armedAt = Date.now() + 500;
    v.moved = 0;
    const diff = DIFFICULTY[State.difficulty];
    els.lightsMsg.innerHTML = '<span class="hold-text">Don\'t move.</span>';
    els.lights.classList.remove('gap-flicker');
    els.lights.classList.add('feet');
    Sounds.knock();
    const at = (f, fn) => v.timeouts.push(setTimeout(() => { if (State.visitor === v) fn(); }, diff.still * f));
    const line = (t) => { els.lightsMsg.innerHTML = `<span class="hold-text">${t}</span>`; };
    at(0.2, () => Sounds.breath());
    at(0.45, () => { line(pick(['It\'s listening.', 'It\'s breathing against the door.', 'It knows someone is home.', 'The handle is turning.'])); Sounds.handle(); });
    at(0.6, () => { Sounds.breath(); if (dread() > 0.5) whisper(pick(['i know you are in there', 'open the door', 'i can hear your heart'])); });
    if (dread() > 0.35) at(0.7, () => { line('Don\'t. Move.'); Sounds.knock(); });
    at(0.82, () => { els.lights.classList.remove('feet'); Sounds.step(0.5); });
    v.timeouts.push(setTimeout(() => { if (State.visitor === v) survivedVisitor(); }, diff.still));
}

function clearVisitor() {
    const v = State.visitor;
    if (!v) return;
    v.timeouts.forEach(t => { clearTimeout(t); clearInterval(t); });
    State.visitor = null;
    document.body.classList.remove('visitor-near');
    els.lights.classList.remove('feet', 'gap-flicker');
    camSet(null);
}

function survivedVisitor() {
    clearVisitor();
    State.stats.visitorsSurvived++;
    unlock('survivor');
    els.lightsMsg.innerHTML = 'The footsteps fade away down the hall.<br><small>Press <b>L</b> or click to turn the lights back on.</small>';
    const diff = DIFFICULTY[State.difficulty];
    scheduleVisitor(diff.visitorMin + Math.random() * (diff.visitorMax - diff.visitorMin));
    if (Math.random() < 0.35) State.timers.push(setTimeout(() => creepyMail(pick(AFTER_MAILS)), 9000 + rand(6000)));
}

function jumpscare() {
    if (State.phase !== 'playing') return;
    State.phase = 'over';
    clearVisitor();
    stopTimers();
    stopAmbient();
    els.minigame.overlay.classList.add('hidden');
    const js = $('#jumpscare');
    js.classList.remove('hidden');
    js.classList.remove('flash');
    const c = $('#jumpscare-canvas');
    c.width = window.innerWidth; c.height = window.innerHeight;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height);
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (master && !isMuted) master.gain.value = 0; // a beat of total silence
    setTimeout(() => {
        if (master && !isMuted) master.gain.value = 1;
        Sounds.scream();
        const t0 = performance.now();
        (function frame(t) {
            drawFace(ctx, c.width, c.height, Math.max(0, (t - t0) / 1700));
            if (t - t0 < 1700) requestAnimationFrame(frame);
            else { js.classList.add('hidden'); gameOver('visitor'); }
        })(t0);
    }, 450 + rand(400));
}

function drawFace(ctx, w, h, p) {
    ctx.fillStyle = Math.random() < 0.2 ? '#2a0000' : '#000';
    ctx.fillRect(0, 0, w, h);
    const s = Math.min(w, h) * (0.7 + p * 0.9);
    const cx = w / 2 + (Math.random() - 0.5) * 40, cy = h / 2 + s * 0.05 + (Math.random() - 0.5) * 40;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((Math.random() - 0.5) * 0.12);
    // gaunt head
    const g = ctx.createRadialGradient(0, -s * 0.15, s * 0.02, 0, 0, s * 0.55);
    g.addColorStop(0, '#9c968a'); g.addColorStop(0.45, '#4a463f'); g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.52);
    ctx.bezierCurveTo(s * 0.4, -s * 0.5, s * 0.34, s * 0.1, s * 0.14, s * 0.5);
    ctx.lineTo(-s * 0.14, s * 0.5);
    ctx.bezierCurveTo(-s * 0.34, s * 0.1, -s * 0.4, -s * 0.5, 0, -s * 0.52);
    ctx.fill();
    // hollow eyes with a red glint
    for (const dx of [-1, 1]) {
        const ex = dx * s * 0.12, ey = -s * 0.1;
        const eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, s * 0.11);
        eg.addColorStop(0, '#000'); eg.addColorStop(0.7, '#000'); eg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = eg;
        ctx.beginPath(); ctx.ellipse(ex, ey, s * 0.1, s * 0.13, dx * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff2020';
        ctx.shadowColor = '#ff0000'; ctx.shadowBlur = 25;
        ctx.beginPath(); ctx.arc(ex + (Math.random() - 0.5) * 4, ey + s * 0.01, s * 0.012, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        // streaks below eyes
        ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = s * 0.008;
        ctx.beginPath(); ctx.moveTo(ex, ey + s * 0.1); ctx.lineTo(ex + dx * s * 0.01, ey + s * 0.3); ctx.stroke();
    }
    // stretched mouth with teeth
    const mh = s * (0.12 + p * 0.14), my = s * 0.24;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(0, my, s * 0.09, mh, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9d2bf';
    for (let i = -4; i <= 4; i++) {
        const tx = i * s * 0.018;
        ctx.beginPath(); ctx.moveTo(tx - s * 0.008, my - mh * 0.85); ctx.lineTo(tx + s * 0.008, my - mh * 0.85); ctx.lineTo(tx, my - mh * 0.55); ctx.fill();
        ctx.beginPath(); ctx.moveTo(tx - s * 0.008, my + mh * 0.85); ctx.lineTo(tx + s * 0.008, my + mh * 0.85); ctx.lineTo(tx, my + mh * 0.55); ctx.fill();
    }
    ctx.restore();
    // grain + vignette + tearing
    for (let i = 0; i < 1500; i++) {
        ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.18})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.7);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.9)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
        const y = Math.random() * h, hh = 4 + rand(14);
        ctx.drawImage(ctx.canvas, 0, y, w, hh, (Math.random() - 0.5) * 90, y, w, hh);
    }
}

// ============================================================
// RANDOM NIGHT EVENTS
// ============================================================
const CREEPY_MAILS = shuffle([
    { from: 'unit_5A', addr: '5a@tenants.onyx', subject: 'is your door locked', body: '<p>is your door locked</p><p>check</p>' },
    { from: 'operator', addr: 'operator@4c.local', subject: 'Re: Re: Re: help', body: '<p>This was sent from your own account. You don\'t remember writing it.</p><p class="mono">"if you are reading this i didnt make it. dont trust the knock."</p>' },
    { from: 'Building Management', addr: 'mgmt@1408calder.onyx', subject: 'Scheduled maintenance: hallway lights', body: '<p>Hallway lights on floors 2–4 will be disabled tonight between 10 PM and 6 AM. Residents are advised to remain in their units.</p><p>Please do not open your door for maintenance staff. We have not sent any.</p>' },
    { from: '???', addr: 'null@0.0.0.0', subject: '📷', body: '<p class="mono" style="color:#f55">you look tired.</p>' },
]);
const EVENTS = {
    flicker: () => {
        document.body.classList.add('flicker');
        noise(1, { vol: 0.2, freq: 120 });
        setTimeout(() => document.body.classList.remove('flicker'), 1400);
        toast('💡 The power flickers.', 'info', 2500);
    },
    webcam: () => {
        const c = $('#cam-light');
        c.classList.remove('hidden');
        toast('📷 Your webcam light just turned on. You didn\'t turn it on.', 'danger', 4500);
        State.timers.push(setTimeout(() => c.classList.add('hidden'), 30000));
    },
    outage: () => {
        State.netDown = true;
        document.body.classList.add('net-down');
        toast('📡 Network down. No circuits available.', 'danger', 4000);
        State.timers.push(setTimeout(() => { State.netDown = false; document.body.classList.remove('net-down'); toast('📡 Network restored.', 'info', 2000); }, 20000 + rand(10000)));
    },
    phone: () => {
        [0, 0.45, 1.3, 1.75].forEach(t => playTone(170, 0.32, 'square', t, 0.05));
        toast(pick(['📱 Your phone buzzes. Unknown number. It stops.', '📱 A text from your own number: "behind you"', '📱 Missed call: 1408 Calder St, Unit 4C.']), 'info', 4000);
    },
    whisper: () => {
        const m = CREEPY_MAILS.pop();
        if (!m) return EVENTS.phone();
        creepyMail(m);
    },
    // Footsteps come up the hall... and stop. Or turn back. Was it real?
    fakeout: () => {
        toast(pick(['🚪 Footsteps in the hallway.', '🚪 Someone is on the stairs.']), 'danger', 2500);
        const n = 3 + rand(3);
        for (let i = 0; i < n; i++) setTimeout(() => Sounds.step(i / 8), i * 600);
        setTimeout(() => { Sounds.slam(); toast(pick(['A door slams somewhere below. Then nothing.', 'The footsteps stop. Right outside 4B.', 'The footsteps turn around.']), 'info', 3000); }, n * 600 + 400);
    },
    reflection: () => {
        const r = $('#reflection');
        r.style.right = (6 + rand(50)) + '%';
        r.classList.remove('show'); void r.offsetWidth; r.classList.add('show');
        Sounds.sting();
        setTimeout(() => toast(pick(['For a second you saw someone behind you in the screen.', 'Something moved in the reflection.', 'You check behind you. Nothing there.']), 'info', 3500), 1300);
    },
    possessed: () => {
        focusWindow('terminal', true);
        const msg = pick(['i can hear you typing', 'turn around', 'you left the door unlocked', 'its not a game for me', 'i like your apartment', 'lights off lights off lights off']);
        const div = termPrint('', 'ghost');
        let i = 0;
        const typer = setInterval(() => {
            if (State.phase !== 'playing') return clearInterval(typer);
            div.textContent = msg.slice(0, ++i);
            Sounds.key();
            els.term.root.scrollTop = els.term.root.scrollHeight;
            if (i >= msg.length) { clearInterval(typer); setTimeout(() => { div.classList.add('fade'); setTimeout(() => div.remove(), 2100); }, 2500); }
        }, 110 + rand(80));
    },
    notes: () => {
        const a = els.notes.area;
        a.value += (a.value && !a.value.endsWith('\n') ? '\n' : '') + pick(['DONT OPEN THE DOOR', 'it was here before you', 'who are you writing these for', '4C 4C 4C 4C 4C']);
        focusWindow('notes');
        Sounds.sting();
    },
    voice: () => {
        whisper(pick(['behind you', 'lights off', 'i see you', 'you are not alone in there', 'keep typing']));
        toast('...did you hear that?', 'info', 2500);
    },
    subliminal: () => flashFace(),
};
const LATE_EVENTS = ['subliminal', 'voice', 'possessed', 'reflection'];
if (LEVEL.power) EVENTS.blackout = () => startBlackout();
if (LEVEL.watcher) EVENTS.webcam = () => startWatcher();
if (LEVEL.cams) EVENTS.camghost = () => {
    const where = pick(['basement', 'stair', 'hall']);
    camSet(where);
    State.timers.push(setTimeout(() => { if (!State.visitor && cams.where === where) camSet(null); }, 6000 + rand(5000)));
    toast(pick(['📹 Motion detected on a camera.', '📹 Something moved on the feeds.']), 'info', 3000);
};
const AFTER_MAILS = [
    { from: '???', addr: 'null@0.0.0.0', subject: 'you held your breath', body: '<p>you held your breath. cute.</p><p>next time i\'ll wait longer.</p>' },
    { from: '???', addr: 'null@0.0.0.0', subject: 'nice door', body: '<p>i put my ear against it. your heart is so loud.</p>' },
    { from: 'unit_5A', addr: '5a@tenants.onyx', subject: 'did you see it', body: '<p>it stood outside your door for a long time.</p><p>it was smiling at the peephole.</p>' },
    { from: 'operator', addr: 'operator@4c.local', subject: '(no subject)', body: '<p class="mono">i was here first. i was here first. i was here first.</p>' },
];
function creepyMail(m) {
    if (State.phase !== 'playing') return;
    const mail = { id: 'x' + Date.now() + rand(999), delay: 1, from: m.from, addr: m.addr, subject: m.subject, body: () => m.body };
    MAILS.push(mail);
    mailState.delivered.unshift(mail);
    renderMailList();
    Sounds.mail();
    toast(`✉️ New mail from <b>${escapeHtml(m.from)}</b>: ${escapeHtml(m.subject)}`, 'info');
}

// ============================================================
// DREAD: builds through the night and with every close call
// ============================================================
function dread() {
    const night = (State.gameMinutes - NIGHT_START) / (NIGHT_END - NIGHT_START);
    return Math.max(0, Math.min(1, night * 0.75 + State.stats.visitorsSurvived * 0.07 + State.found.filter(Boolean).length * 0.03));
}
function updateAmbientDread() {
    if (!ambient || !audioCtx) return;
    const d = dread(), t = audioCtx.currentTime;
    ambient.g2.gain.linearRampToValueAtTime(d * 0.04, t + 8);
    ambient.lp.frequency.linearRampToValueAtTime(120 + d * 260, t + 8);
}
function whisper(text) {
    if (isMuted || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    try {
        const u = new SpeechSynthesisUtterance(text);
        u.pitch = 0.1; u.rate = 0.55; u.volume = 0.35;
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
    } catch (e) { }
}
function flashFace() {
    if (State.phase !== 'playing') return;
    const js = $('#jumpscare'), c = $('#jumpscare-canvas');
    c.width = window.innerWidth; c.height = window.innerHeight;
    drawFace(c.getContext('2d'), c.width, c.height, 0.1);
    js.classList.add('flash');
    js.classList.remove('hidden');
    noise(0.12, { vol: 0.4, freq: 2500, type: 'highpass' });
    setTimeout(() => { if (State.phase === 'playing') js.classList.add('hidden'); js.classList.remove('flash'); }, 70);
}
// ============================================================
// NIGHT SELECT
// ============================================================
function renderNightPick() {
    const box = $('#night-pick');
    if (!box) return;
    $('.title-sub').innerHTML = LEVEL.sub;
    box.innerHTML = Object.entries(LEVELS).map(([id, L]) => {
        const locked = +id > NIGHTS_BEATEN + 1;
        return `<button class="night-btn ${+id === LEVEL_ID ? 'selected' : ''} ${locked ? 'locked' : ''}" data-night="${id}" ${locked ? 'disabled' : ''}>
            <span class="night-tag">${L.tag}${+id <= NIGHTS_BEATEN ? ' ✓' : ''}</span>
            <span class="night-name">${locked ? '🔒 ???' : L.title}</span></button>`;
    }).join('');
    $$('.night-btn').forEach(b => b.onclick = () => {
        if (b.disabled || +b.dataset.night === LEVEL_ID) return;
        location.search = '?night=' + b.dataset.night;
    });
}
if (new URLSearchParams(location.search).has('night')) setTimeout(() => { if (typeof finishBoot === 'function') finishBoot(); }, 0);

// ============================================================
// SECURITY CAMERAS (Night 2+)
// ============================================================
const CAMS = [['door', 'CAM 1 · YOUR DOOR'], ['hall', 'CAM 2 · HALLWAY'], ['stair', 'CAM 3 · STAIRWELL B'], ['basement', 'CAM 4 · BASEMENT']];
const cams = { where: null, enhanced: false, big: null };
function renderCams() {
    const grid = $('#cam-grid');
    if (!grid) return;
    grid.innerHTML = CAMS.map(([id, label]) => `
        <div class="cam-feed cam-${id} ${cams.big === id ? 'big' : ''} ${cams.big && cams.big !== id ? 'hidden' : ''}" data-cam="${id}">
            <div class="cam-scene"></div>
            <div class="cam-figure ${cams.where === id ? 'here' : ''}"></div>
            ${id === 'basement' ? `<div class="cam-wall ${cams.enhanced ? 'sharp' : ''}">${has('cam') ? `${segLabel('cam')}<br>${segVal('cam')}` : 'IT SEES<br>YOU'}</div>` : ''}
            <div class="cam-noise"></div>
            <div class="cam-label">${label}</div><div class="cam-rec">● REC <span class="cam-time">${fmtNight()}</span></div>
            ${cams.big === id && id === 'basement' ? `<button class="cam-enhance" id="cam-enhance" ${cams.enhanced ? 'disabled' : ''}>${cams.enhanced ? 'ENHANCED' : '🔍 ENHANCE'}</button>` : ''}
        </div>`).join('') + (cams.big ? '<button class="cam-back" id="cam-back">← ALL CAMERAS</button>' : '');
    $$('.cam-feed').forEach(f => f.onclick = (e) => {
        if (e.target.closest('button') || cams.big) return;
        Sounds.click();
        cams.big = f.dataset.cam;
        renderCams();
        if (cams.where === cams.big && Math.random() < 0.4) setTimeout(() => { flashFace(); toast('It looked straight into the camera.', 'danger', 3000); }, 600 + rand(900));
    });
    const back = $('#cam-back');
    if (back) back.onclick = () => { cams.big = null; renderCams(); };
    const enh = $('#cam-enhance');
    if (enh) enh.onclick = () => {
        enh.disabled = true; enh.innerText = 'ENHANCING...';
        Sounds.static(2500);
        setTimeout(() => {
            cams.enhanced = true;
            if (State.phase !== 'playing') return;
            renderCams();
            if (has('cam')) findBy('cam');
        }, 2800);
    };
}
function camSet(where) {
    if (!LEVEL.cams) return;
    cams.where = where;
    renderCams();
}
if (LEVEL.cams) {
    setInterval(() => { $$('.cam-time').forEach(t => t.innerText = fmtNight()); }, 2000);
}

// ============================================================
// BLACKOUT (Night 3): the power dies, you work by flashlight
// ============================================================
function startBlackout() {
    if (State.blackout || State.phase !== 'playing') return;
    State.blackout = { fixing: false };
    document.body.classList.add('blackout');
    Sounds.slam();
    noise(1.5, { vol: 0.3, freq: 90 });
    toast('⚡ The power just died. Your flashlight still works.<br><small>Reset it from the terminal: <b>breaker</b></small>', 'danger', 6000);
    State.blackout.timer = setTimeout(endBlackout, 120000);
    State.timers.push(State.blackout.timer);
}
function endBlackout() {
    if (!State.blackout) return;
    clearTimeout(State.blackout.timer);
    State.blackout = null;
    document.body.classList.remove('blackout');
    if (State.phase === 'playing') { playTone(60, 1.2, 'sawtooth', 0, 0.05); toast('💡 Power restored.', 'info', 2500); }
}

// ============================================================
// THE WATCHER (Night 3): cover the webcam before it sees you
// ============================================================
function startWatcher() {
    if (State.watcher || State.phase !== 'playing') return;
    const c = $('#cam-light');
    c.classList.remove('hidden');
    c.classList.add('watching');
    Sounds.sting();
    const ms = Math.max(3500, DIFFICULTY[State.difficulty].react * 0.9);
    State.watcher = { timer: setTimeout(() => watcherSaw(), ms) };
    toast(`📷 Your webcam just turned on. <b>Cover it!</b><br><small>Click <b>● CAM</b>, press <b>C</b>, or type <b>camoff</b>. ${Math.round(ms / 1000)} seconds.</small>`, 'danger', ms);
}
function coverWebcam() {
    if (!State.watcher) return false;
    clearTimeout(State.watcher.timer);
    State.watcher = null;
    const c = $('#cam-light');
    c.classList.add('hidden'); c.classList.remove('watching');
    Sounds.lightSwitch();
    unlock('unseen');
    toast(pick(['You covered the camera. Something on the other side sighs.', 'Covered. The light keeps blinking under your thumb for a while.']), 'info', 3000);
    return true;
}
function watcherSaw() {
    if (!State.watcher) return;
    State.watcher = null;
    const c = $('#cam-light');
    c.classList.add('hidden'); c.classList.remove('watching');
    if (State.phase !== 'playing') return;
    toast('👁 It saw you. It knows you\'re awake. It\'s coming.', 'danger', 4000);
    whisper('found you');
    State.timers.push(setTimeout(() => startVisitor(true), 5000 + rand(4000)));
}
$('#cam-light').addEventListener('click', (e) => { e.stopPropagation(); coverWebcam(); });
document.addEventListener('keydown', (e) => {
    if (State.phase !== 'playing' || !State.watcher) return;
    const typing = e.target.matches && e.target.matches('input, textarea');
    if (!typing && (e.key === 'c' || e.key === 'C')) coverWebcam();
}, true);

// Background sounds in the building: creaks, scratching in the walls, distant doors
function scheduleAmbience() {
    State.timers.push(setTimeout(() => {
        if (State.phase !== 'playing') return;
        if (!State.visitor && !State.minigameActive) {
            const d = dread();
            pick([Sounds.creak, Sounds.creak, Sounds.scratch, d > 0.3 ? Sounds.slam : Sounds.creak, d > 0.5 ? Sounds.breath : Sounds.scratch])();
        }
        scheduleAmbience();
    }, (30 - dread() * 18 + Math.random() * 20) * 1000));
}
let lastEvent = null;
function scheduleEvent() {
    State.timers.push(setTimeout(() => {
        if (State.phase !== 'playing') return;
        if (!State.minigameActive && !State.visitor && !State.lightsOff && !State.watcher) {
            const options = Object.keys(EVENTS).filter(e => e !== lastEvent && !(e === 'outage' && State.netDown) && !(e === 'blackout' && State.blackout) && (dread() > 0.3 || !LATE_EVENTS.includes(e)));
            lastEvent = pick(options);
            EVENTS[lastEvent]();
        }
        scheduleEvent();
    }, (45 - dread() * 20 + Math.random() * (60 - dread() * 25)) * 1000));
}

// ============================================================
// BROWSER (Onyx)
// ============================================================
const NATO = { a: 'alfa', b: 'bravo', c: 'charlie', d: 'delta', e: 'echo', f: 'foxtrot', 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine' };
const siteLink = (url, label) => `<a class="dw-link" data-url="${url}">${label}</a>`;
const shortUrl = (url) => url.replace('http://', '');

function captchaHtml() {
    return State.captchaWord.split('').map(ch => {
        const r = rand(50) - 25, y = rand(14) - 7, sz = 26 + rand(14);
        return `<span style="transform:rotate(${r}deg) translateY(${y}px);font-size:${sz}px">${ch}</span>`;
    }).join('');
}

const Pages = {
    [INDEX_URL]: () => `
<div class="dw dw-index">
  <div class="dw-index-head">
    <h1>⛧ THE INDEX ⛧</h1>
    <p>a list of places you should not visit. updated whenever. <span class="blink">●</span> mirrors rotate nightly.</p>
  </div>
  <table class="dw-table">
    <tr><th>service</th><th>address</th><th>notes</th></tr>
    ${INDEX_ROWS.map(([name, url, note]) => `<tr><td>${name}</td><td>${siteLink(url, shortUrl(url))}</td><td>${note}</td></tr>`).join('')}
  </table>
  <p class="dw-foot">not everything is listed. the network remembers what the index forgets.<br>
  operators: the terminal knows how to <b>scan</b> for what's out there.</p>
</div>`,

    [SITES.dollhouse]: () => `
<div class="dw dw-doll">
  <h1>🎎 the dollhouse archive</h1>
  <p class="dw-doll-sub">every object here was found somewhere. every object here belonged to someone.</p>
  <details><summary>🚪 front hall</summary>
    <p>A coat rack. Three coats. One is still warm.</p>
    <p>Lot #${hex(SEG_LEN)}: a single child's shoe. (catalog number, not a key)</p>
  </details>
  <details><summary>🛏️ bedroom</summary>
    <p>The bed is made. Nobody has slept in it in years. The pillow is wet.</p>
    <details><summary>under the bed</summary><p>Dust. A drawing of this house, from the outside, at night. A figure in the window.</p></details>
  </details>
  <details><summary>🕯️ the stairs</summary>
    <p>Thirteen steps up. Fourteen steps down.</p>
    <details><summary>🪜 attic</summary>
      <p>It smells like rain and old paper.</p>
      ${[12, 13, 14].map(n => n === CONFIG.DOLL_BOX
        ? `<details id="attic-box"><summary>📦 box #${n}</summary>${has('doll')
            ? `<p>A porcelain doll in a tiny lab coat. A paper tag is tied around its wrist:</p><p class="doll-tag">KEY ${segLabel('doll')}: <span class="mono">${segVal('doll')}</span></p>`
            : '<p>A porcelain doll in a tiny lab coat. The paper tag on its wrist has been torn off.</p>'}</details>`
        : `<details><summary>📦 box #${n}</summary><p>${{ 12: 'Photographs. All the faces are scratched out.', 13: 'Letters addressed to apartment 4C. All unopened.', 14: 'Empty. The tape was cut from the inside.' }[n]}</p></details>`).join('')}
    </details>
  </details>
</div>`,

    [SITES.lastseen]: (raw) => (!State.captchaPassed && !raw) ? `
<div class="dw dw-lastseen">
  <h1>LAST SEEN</h1>
  <div class="captcha-box">
    <p>Prove you are human. Type the word.</p>
    <div class="captcha-word">${captchaHtml()}</div>
    <input id="captcha-input" type="text" autocomplete="off" spellcheck="false" placeholder="type here">
    <button id="captcha-btn" class="primary-btn">I am human</button>
    <p class="captcha-msg"></p>
  </div>
</div>` : `
<div class="dw dw-lastseen">
  <h1>LAST SEEN</h1>
  <p class="ls-sub">if you know them, say nothing. they are not lost. they were taken.</p>
  <div class="ls-grid">
    <div class="ls-card"><div class="ls-face">👤</div><b>M. Ortega</b><small>last seen: laundromat, 2:14 AM</small></div>
    <div class="ls-card"><div class="ls-face">👤</div><b>"the night clerk"</b><small>last seen: behind the counter. the till was full.</small></div>
    <div class="ls-card"><div class="ls-face">👤</div><b>A. Lindqvist</b><small>last seen: answering a knock</small></div>
    <div class="ls-card case"><div class="ls-face">📁</div><b>CASE #0451: the previous operator</b>
      <small>last seen: this terminal. left a note.</small>
      <p class="ls-note">${has('redact')
        ? `"if anyone finds this, my key piece is <span class="redacted">${segVal('redact')}</span> (${segLabel('redact')}). the black bars are only paint."`
        : '"they took my piece. they took everything. don\'t answer the door."'}</p>
    </div>
    <div class="ls-card you"><div class="ls-face">👁️</div><b>YOU</b><small>last seen: tonight, ${fmtNight()}. still online.</small></div>
  </div>
</div>`,

    [SITES.tenants]: () => `
<div class="dw dw-tenants">
  <h1>tenants board</h1>
  <p class="tb-sub">for residents of 1408 Calder St. (est. ${CONFIG.BUILT_YEAR}). do NOT post your unit number.</p>
  <div class="tb-thread">
    <div class="tb-title">knocking at night??</div>
    <div class="tb-post"><b>unit_3b</b><p>does anyone else hear footsteps in the hall after 11? they stop outside my door. then a knock. three times.</p></div>
    <div class="tb-post"><b>old_marta</b><p>Turn your lights OFF the moment you hear the steps. Then don't move. Don't touch anything. It leaves if it thinks nobody is home.</p></div>
    <div class="tb-post"><b>unit_3b</b><p>what happens if it thinks someone is home</p></div>
    <div class="tb-post"><b>old_marta</b><p>Ask unit 5A. Oh wait.</p></div>
  </div>
  <div class="tb-thread">
    <div class="tb-title">my cat is the only one i trust</div>
    <div class="tb-post"><b>d4ve_sysop</b><p>11 years running the servers for this building. my cat <b>${cap(CONFIG.PET)}</b> is my whole personality. honestly her name is my password for everything, even root lol</p></div>
    <div class="tb-post"><b>old_marta</b><p>Dave you cannot post that.</p></div>
    <div class="tb-post"><b>d4ve_sysop</b><p>it's fine nobody reads this board</p></div>
  </div>
  <div class="tb-thread">
    <div class="tb-title">sent u something</div>
    <div class="tb-post"><b>j_doe</b><p>${has('jdoe') ? 'to whoever has the recovery terminal: check ur mail!! i wrote my piece backwards so the creeps cant read it 😎' : 'the curator never gave me a piece. rude.'}</p></div>
  </div>
  <div class="tb-thread">
    <div class="tb-title">encoded so the mods can't delete it</div>
    <div class="tb-post"><b>cipher_kid</b><p>posting my thing in base64 lol. good luck reading it, normies:</p><p class="mono" style="word-break:break-all">${CONFIG.B64}</p></div>
    <div class="tb-post"><b>old_marta</b><p>I don't know what that is and I don't like it.</p></div>
  </div>
  <div class="tb-thread">
    <div class="tb-title">(no subject)</div>
    <div class="tb-post"><b>???</b><p>i can see your window from here. your monitor is very bright.</p></div>
  </div>
</div>`,

    [SITES.signals]: () => `
<div class="dw dw-signals">
  <h1>📻 LOST SIGNALS</h1>
  <p>Logs of shortwave numbers stations that nobody admits to running.</p>
  <div class="sig-list">
    <div class="sig"><b>ΣIGMA-6</b> · <span class="mono">${CONFIG.FREQ} kHz</span><br><small>Transmits on <b>odd hours only</b> (11 PM, 1 AM, 3 AM, 5 AM). Spoken alphabet, hex. Listeners say it reads out "a piece of something".</small>
      <div class="sig-status ${isOddHour() ? 'live' : ''}">${isOddHour() ? '● ON AIR NOW' : `○ off air. next broadcast at ${fmtNight((Math.floor(State.gameMinutes / 60) + 1) * 60)}`}</div></div>
    <div class="sig"><b>The Lullaby</b> · <span class="mono">${CONFIG.DECOY_FREQS[0]} kHz</span><br><small>a music box, then a child counting backwards from a hundred. never reaches zero.</small></div>
    <div class="sig"><b>Grey Lines</b> · <span class="mono">${CONFIG.DECOY_FREQS[1]} kHz</span><br><small>breathing. occasionally your name.</small></div>
  </div>
  <p class="sig-foot">You need a receiver. Recovery terminals ship with one: <code>radio &lt;freq&gt;</code></p>
</div>`,

    [SITES.mirror]: () => `
<div class="dw dw-mirror">
  <!-- you found the mirror. the browser only shows you the surface. -->
  <!-- ${has('mirror') ? `${segLabel('mirror')}: ${segVal('mirror')}` : 'the mirror is empty tonight. you are looking at yourself.'} -->
  <h1>.ɘɿɘʜ ƨi ǫniʜɈon</h1>
  <p>nothing is here.</p>
  <p class="mirror-small">what a page shows you and what it is made of are different things.</p>
</div>`,

    [SITES.honeypot]: () => `
<div class="dw dw-honey">
  <h1>💰💰 FREE BTC GENERATOR 💰💰</h1>
  <p>connecting your wallet... injecting payload... thank you for your cooperation.</p>
</div>`,
};

const DEAD_POOL = [['Red Ledger', '<s>marketplace</s> seized?'], ['Quiet Room', 'don\'t.'], ['Paper Faces', 'offline since the incident.'], ['Night Shift', 'jobs. no questions. no daylight.'], ['The Cellar', 'members only. new members always welcome.'], ['Glass Eye', 'live feeds from places with no cameras.'], ['Hollow Choir', 'audio uploads. listen with the lights on.']];
const INDEX_ROWS = shuffle([
    ['Dollhouse Archive', SITES.dollhouse, 'collector of "found objects". keeps everything in the attic.'],
    ['Last Seen', SITES.lastseen, 'missing persons board. bot-protected.'],
    ['Tenants Board', SITES.tenants, 'forum for people who live in <i>that</i> building.'],
    ['Lost Signals', SITES.signals, 'numbers station logs. bring a radio.'],
    ['💰 FREE BTC GENERATOR 💰', SITES.honeypot, '100% legit no virus'],
    ...shuffle(DEAD_POOL).slice(0, 3).map(([n, note], i) => [n, SITES.dead[i], note]),
    ...(LEVEL_ID >= 2 ? [
        ['Night Shift Logbook', SITES.logbook, 'guards of 1408 Calder. read before your first shift.'],
        ['Elevator Diagnostics', SITES.elevator, 'car B status. <i>still</i> stuck.'],
        ['Lost &amp; Found', SITES.lostfound, 'things left behind in the building.'],
    ] : []),
]);

Pages[SITES.logbook] = (raw) => `
<div class="dw dw-logbook">
  <h1>NIGHT SHIFT LOGBOOK</h1>
  <p class="lb-sub">1408 Calder St · security desk · <i>do not remove from desk</i></p>
  <div class="lb-entry"><b>Mon</b> — Caesar (days) left his notes for me again. Scrambled, as always. He shifts every letter forward by <b>${CONFIG.ROT}</b>. Says it keeps the tenants out of his business.</div>
  <div class="lb-entry"><b>Tue</b> — elevator B stuck between 3 and 4. The lamp inside keeps blinking. Maintenance says it's "just a pattern".</div>
  <div class="lb-entry"><b>Wed</b> — we don't say what it is out loud. Down here we just call it <b>"${CONFIG.ZIP_PASS}"</b>. If you see ${CONFIG.ZIP_PASS} on CAM 4, don't watch it for too long.</div>
  <div class="lb-entry"><b>Thu</b> — someone's process keeps running on the desk PC. I can't kill it. ${raw ? '<!-- it hides from plain ps. -->' : ''}</div>
  <div class="lb-entry"><b>Fri</b> — R. didn't come back from his round. Found his phone in the Lost &amp; Found. The photo's still on it.</div>
  <div class="lb-entry torn"><b>Sat</b> — if you're reading this, the lights are your friend. turn them OFF. not on. OFF.</div>
</div>`;
Pages[SITES.elevator] = () => `
<div class="dw dw-elevator">
  <h1>ELEVATOR DIAGNOSTICS · CAR B</h1>
  <div class="ev-panel"><span class="ev-lamp"></span> <span class="mono">STATUS: STOPPED BETWEEN FLOORS 3-4 · DOORS: <b>OPEN</b> · LOAD: 0 kg ... 81 kg ... 0 kg</span></div>
  <p>Cabin indicator lamp repeating pattern (short=. long=-, letters split by spaces):</p>
  <p class="mono big ev-pattern">${has('morse') ? toMorse(segVal('morse')) : '... --- ...'}</p>
  <p class="dim">${has('morse') ? `pattern tagged ${segLabel('morse')} by maintenance` : 'maintenance: "it is just SOS. it has always been SOS."'}</p>
  <p class="dim">last call button pressed: floor 3, 03:12 AM. nobody was on floor 3.</p>
</div>`;
Pages[SITES.lostfound] = () => `
<div class="dw dw-lost">
  <h1>LOST &amp; FOUND</h1>
  <p>Items left behind in 1408 Calder. Claim at the security desk. <i>The security desk is usually empty.</i></p>
  <ul class="lf-list">
    <li>🧤 one glove, wet</li>
    <li>🔑 key ring, 14 keys, none fit any door here</li>
    <li>📱 phone, cracked. Owner: R. (night guard). Last photo: <span class="mono">${CONFIG.PHOTO}</span> <div class="lf-photo" title="${CONFIG.PHOTO}"></div><small>the photo is mostly dark. the metadata isn't.</small></li>
    <li>🧸 teddy bear, eyes removed</li>
  </ul>
</div>`;

const nav = { history: [INDEX_URL], index: 0, token: 0 };
const currentUrl = () => nav.history[nav.index];

function normalizeUrl(raw) {
    let u = String(raw || '').trim().toLowerCase();
    if (!u || u === 'index' || u === 'local://index' || u === 'home') return INDEX_URL;
    u = u.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    return 'http://' + u;
}

function renderSidebar() {
    const url = currentUrl();
    const items = [[INDEX_URL, '📑 The Index'], ...State.bookmarks.map(b => [b.url, '★ ' + escapeHtml(b.title)])];
    els.browser.sidebar.innerHTML = items.map(([u, l]) => `<li data-url="${u}" class="${u === url ? 'active' : ''}">${l}</li>`).join('')
        + (State.bookmarks.length ? '' : '<li class="sb-hint">☆ star a page to bookmark it</li>');
    $$('.bookmarks li[data-url]').forEach(li => li.onclick = () => { Sounds.click(); loadPage(li.dataset.url); });
}

function siteTitle(url) {
    const div = document.createElement('div');
    div.innerHTML = Pages[url] ? Pages[url](true) : '';
    const h = div.querySelector('h1');
    return h ? h.textContent.trim().slice(0, 28) : shortUrl(url).slice(0, 16) + '…';
}

function updateChrome() {
    const url = currentUrl();
    els.browser.urlBar.value = url;
    els.browser.back.disabled = nav.index <= 0;
    els.browser.fwd.disabled = nav.index >= nav.history.length - 1;
    els.browser.star.innerText = State.bookmarks.some(b => b.url === url) ? '★' : '☆';
    els.browser.star.disabled = url === INDEX_URL;
    renderSidebar();
}

function renderPage(url) {
    const vp = els.browser.viewport;
    const page = Pages[url];
    vp.innerHTML = page ? page() : `
<div class="dw dw-error">
  <h1>Onion site not found</h1>
  <p>The hidden service descriptor for <span class="mono">${escapeHtml(shortUrl(url))}</span> could not be found.</p>
  <p class="mono small">Error 0xF0: the service is offline, never existed, or does not want to be found.</p>
</div>`;
    vp.scrollTop = 0;
    updateChrome();

    if (url === SITES.dollhouse) {
        const d = $('#attic-box');
        d.addEventListener('toggle', () => { if (d.open) findBy('doll'); });
    }
    if (url === SITES.lastseen && !State.captchaPassed) {
        const inp = $('#captcha-input');
        const submit = () => {
            if (inp.value.trim().toLowerCase() === State.captchaWord) {
                State.captchaPassed = true;
                unlock('not_robot');
                Sounds.success();
                renderPage(url);
            } else {
                Sounds.error();
                State.captchaWord = pick(CONFIG.CAPTCHA_WORDS);
                $('.captcha-word').innerHTML = captchaHtml();
                $('.captcha-msg').innerText = 'Incorrect. New challenge issued.';
                inp.value = '';
            }
        };
        $('#captcha-btn').onclick = submit;
        inp.onkeydown = (e) => { if (e.key === 'Enter') submit(); };
    }
    if (url === SITES.honeypot) {
        unlock('phished');
        toast('🍯 That was a honeypot. They\'re in your machine.', 'danger', 3500);
        setTimeout(() => triggerMinigame(() => { }, () => { }), 1200);
    }
}

function loadPage(raw, push = true) {
    const url = normalizeUrl(raw);
    if (push) {
        nav.history = nav.history.slice(0, nav.index + 1);
        if (nav.history[nav.index] !== url) { nav.history.push(url); nav.index++; }
    }
    const token = ++nav.token;
    const vp = els.browser.viewport;
    els.browser.urlBar.value = url;
    if (url === INDEX_URL) { renderPage(url); return; }
    if (State.netDown) {
        vp.innerHTML = `<div class="dw dw-error"><h1>No circuit available</h1><p>The network is down. Wait for it to come back, then retry.</p><button class="primary-btn" id="retry-btn">Retry</button></div>`;
        $('#retry-btn').onclick = () => loadPage(url, false);
        updateChrome();
        return;
    }

    const relays = ['de', 'nl', 'is', 'ro', 'ch', 'se', 'fi', 'ca', '??'];
    const steps = [`Resolving ${shortUrl(url).slice(0, 10)}…`, `Building circuit: relay 1/3 [${pick(relays)}]`, `Building circuit: relay 2/3 [${pick(relays)}]`, `Building circuit: relay 3/3 [${pick(relays)}]`, 'Handshaking with hidden service…'];
    vp.innerHTML = `<div class="dw-loading"><div class="dw-spinner"></div><div class="dw-steps"></div></div>`;
    const stepsEl = vp.querySelector('.dw-steps');
    const total = 900 + rand(1400);
    steps.forEach((s, i) => setTimeout(() => {
        if (token !== nav.token) return;
        stepsEl.innerHTML += `<div>${s}</div>`;
    }, (total / steps.length) * i));
    setTimeout(() => {
        if (token !== nav.token) return;
        if (Math.random() < 0.08) {
            vp.innerHTML = `<div class="dw dw-error"><h1>Circuit collapsed</h1><p>A relay dropped the connection. It happens. Try again.</p><button class="primary-btn" id="retry-btn">Try a new circuit</button></div>`;
            $('#retry-btn').onclick = () => loadPage(url, false);
            updateChrome();
            return;
        }
        renderPage(url);
    }, total);
}

els.browser.viewport.addEventListener('click', (e) => {
    const a = e.target.closest('[data-url]');
    if (a) { e.preventDefault(); Sounds.click(); loadPage(a.dataset.url); }
});
els.browser.urlBar.addEventListener('keydown', (e) => { if (e.key === 'Enter') { loadPage(els.browser.urlBar.value); els.browser.urlBar.blur(); } });
els.browser.urlBar.addEventListener('focus', () => els.browser.urlBar.select());
els.browser.back.onclick = () => { if (nav.index > 0) { nav.index--; loadPage(currentUrl(), false); } };
els.browser.fwd.onclick = () => { if (nav.index < nav.history.length - 1) { nav.index++; loadPage(currentUrl(), false); } };
els.browser.reload.onclick = () => loadPage(currentUrl(), false);
els.browser.star.onclick = () => {
    const url = currentUrl();
    if (url === INDEX_URL) return;
    const i = State.bookmarks.findIndex(b => b.url === url);
    if (i >= 0) State.bookmarks.splice(i, 1);
    else State.bookmarks.push({ url, title: siteTitle(url) });
    Sounds.click();
    updateChrome();
};
renderPage(INDEX_URL);

// ============================================================
// FIREWALL MINIGAME
// ============================================================
function scheduleIntrusion() {
    const diff = DIFFICULTY[State.difficulty];
    const delay = (diff.intrusionMin + Math.random() * (diff.intrusionMax - diff.intrusionMin)) * 1000;
    State.timers.push(setTimeout(() => {
        if (State.phase !== 'playing') return;
        if (State.minigameActive || State.decrypt || State.visitor || State.lightsOff) { State.timers.push(setTimeout(scheduleIntrusion, 0)); return; }
        triggerMinigame(() => { }, () => { });
        scheduleIntrusion();
    }, delay));
}

function triggerMinigame(onSuccess, onFail) {
    if (State.minigameActive || State.phase !== 'playing') return;
    if (State.visitor || State.lightsOff) { State.timers.push(setTimeout(() => triggerMinigame(onSuccess, onFail), 2000)); return; }
    State.minigameActive = true;
    const diff = DIFFICULTY[State.difficulty];
    const mg = els.minigame;
    const total = diff.nodes;

    let shields = 3, deflected = 0, spawned = 0, combo = 1, points = 0, lostShield = false, over = false;
    const live = new Set();
    const timeouts = [];

    mg.overlay.classList.remove('hidden', 'flash');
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
    mg.sub.innerText = 'CLICK RED · AVOID BLUE · LOSE AND THEY GET YOUR ADDRESS';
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

    const progress = () => Math.min(1, deflected / total);

    function spawnLoop() {
        if (over) return;
        if (spawned < total) spawnNode(spawned > 1 && Math.random() < diff.friendly);
        const next = diff.spawnStart + (diff.spawnEnd - diff.spawnStart) * progress();
        if (spawned < total) timeouts.push(setTimeout(spawnLoop, next * (0.7 + Math.random() * 0.6)));
    }

    function spawnNode(friendly) {
        if (!friendly) spawned++;
        const t = progress();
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
                spawned--; // replace the missed node so the round can finish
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
            mg.sub.innerText = 'YOUR LOCATION IS SAFE. FOR NOW.';
            Sounds.success();
        } else {
            State.stats.breached++;
            mg.title.innerText = '✗ FIREWALL BREACHED';
            mg.sub.innerText = 'YOUR ADDRESS HAS BEEN LEAKED';
            Sounds.lose();
        }
        updateHud();
        setTimeout(() => {
            mg.overlay.classList.add('hidden');
            mg.grid.innerHTML = '';
            State.minigameActive = false;
            if (won) onSuccess();
            else {
                if (State.phase === 'playing') {
                    toast('⚠ They have your address. <b>Someone is on the way.</b>', 'danger', 5000);
                    State.timers.push(setTimeout(() => startVisitor(true), 6000 + rand(6000)));
                }
                onFail();
            }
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
        id: 'curator', from: 'The Curator', addr: 'curator@index.onyx', subject: 'you have until dawn', delay: 0,
        body: () => `<p>Operator,</p>
        <p>The recovery key for this machine was cut into <b>six pieces</b> (6 hex characters each) and scattered. Join them <b>in order, 01 → 06</b>, no spaces. Here's where piece 01, 02, 03... went:</p>
        <ol>${METHODS.map(m => `<li>${METHOD_INFO[m].clue}</li>`).join('')}</ol>
        <p>Then run <code>decrypt &lt;key&gt;</code> in your terminal, and give the code to Verify.</p>
        <p>The circuit collapses at <b>6:00 AM</b>. And if you hear footsteps: lights off. Don't move.</p>
        <p>— C</p>`
    },
    {
        id: 'jdoe', from: 'J. Doe', addr: 'j.doe@tenants.onyx', subject: 're: my piece lol', delay: 0,
        body: () => has('jdoe') ? `<p>hey!! the curator gave me piece #${segOf('jdoe') + 1} and said keep it safe 😅</p>
        <p>i wrote it <b>backwards</b> so the creeps can't read it. genius right??</p>
        <p class="mono big">${reverse(segVal('jdoe'))}</p>
        <p>pls don't tell anyone. also does anyone know how to un-backwards something? the terminal maybe?</p>
        <p>- J</p>` : `<p>hey!! did the curator give you a piece? they skipped me this time 😤</p>
        <p>anyway if u need anything decoded or reversed the terminal has stuff for that. <code>man</code> is ur friend.</p><p>- J</p>`
    },
    {
        id: 'yacht', from: 'Prize Department', addr: 'winner@totally-legit-yachts.biz', subject: '🎉🛥️ YOU HAVE WON A FREE YACHT!!!', delay: 45,
        body: () => `<p style="font-size:1.3em">CONGRATULATIONS OPERATOR!!!</p>
        <p>You are our <b>1,000,000th</b> visitor! Claim your <b>FREE LUXURY YACHT</b> now!!</p>
        <button class="primary-btn" id="yacht-btn">🛥️ CLAIM MY YACHT</button>
        <p><small>by clicking you agree to absolutely everything</small></p>`
    },
    {
        id: 'dayguard', levels: [2], from: 'Caesar (day shift)', addr: 'caesar@1408calder.onyx', subject: 'handover', delay: 20,
        body: () => `<p>New guy. Welcome to nights.</p>
        <p>The <b>Cameras</b> 📹 are on your taskbar. It always comes up from the basement: CAM 4, then the stairwell, then the hall. When you see it on the hall cam, it's about to be at your door. Lights off, then don't move.</p>
        <p>My notes are in the logbook. You'll figure out how to read them.</p>
        <p>— Caesar</p>`
    },
    {
        id: 'marta3', levels: [3], from: 'old_marta', addr: 'marta@tenants.onyx', subject: 'it learned', delay: 40,
        body: () => `<p>It found your door, didn't it. It's been standing in the hall all evening.</p>
        <p>The power in this building goes out when it's close. Your flashlight still works. Find the breaker: <code>breaker</code> on your terminal, the super set that up years ago.</p>
        <p>And if your camera light comes on, <b>cover it</b>. Click it, press <b>C</b>, or type <code>camoff</code>. Don't let it look at you.</p>
        <p>— Marta</p>`
    },
    {
        id: 'marta', levels: [1, 3], from: 'old_marta', addr: 'marta@tenants.onyx', subject: 'are you the new one in 4C?', delay: 60,
        body: () => `<p>I saw your light on. Nobody keeps their light on in this building after dark.</p>
        <p>When you hear the steps, switch it off (press <b>L</b>). Then stay perfectly still until they leave. Don't touch the mouse. Don't touch the keys. I mean it.</p>
        <p>— Marta</p>`
    },
    {
        id: 'unknown', from: '???', addr: 'null@0.0.0.0', subject: 'we see you', delay: 150,
        body: () => `<p class="mono" style="color:#f55">we see you, operator.</p><p class="mono" style="color:#f55">4C. third floor. the light is on.</p><p class="mono" style="color:#f55">tick. tock.</p>`
    },
];
const mailState = { delivered: [], read: new Set(), selected: null };

function deliverMail() {
    MAILS.filter(m => !m.levels || m.levels.includes(LEVEL_ID)).forEach(m => {
        State.timers.push(setTimeout(() => {
            if (State.phase !== 'playing') return;
            mailState.delivered.unshift(m);
            renderMailList();
            if (m.delay > 0) { Sounds.mail(); toast(`✉️ New mail from <b>${m.from}</b>: ${escapeHtml(m.subject)}`, 'info'); }
        }, m.delay * 1000 + 10));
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
            <div class="mail-meta"><b>${m.from}</b> &lt;${m.addr}&gt; → operator@4c.local</div>
        </div>
        <div class="mail-body">${m.body()}</div>`;
    renderMailList();
    if (id === 'jdoe') findBy('jdoe');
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
    '/home/operator/readme.txt': { content: () => 'Sigma recovery shell.\nType `help` for commands, `man <cmd>` for details.\nThe decoder lives here now: `decrypt <key>`.' },
    '/home/operator/notes.txt': { content: () => '- the Index doesn\'t list everything. `netscan` sees more.\n- browsers render pages. `curl` shows what they are made of.\n- the radio only catches ΣIGMA-6 on odd hours.\n- previous operator left in a hurry. door was open.' },
    '/home/operator/nato.txt': { content: () => 'spoken alphabet cheat sheet\n' + Object.entries(NATO).map(([k, v]) => `  ${v.padEnd(8)} = ${k}`).join('\n') },
    '/home/operator/.bash_history': { content: () => 'netscan\ncurl index\nradio 4625\nsudo ls /root\ngrep error /var/log/syslog\nbase64 -d aGVsbG8=\nrev olleh\nlights\nlights\nlights' },
    '/var': { dir: true },
    '/var/log': { dir: true },
    '/var/log/auth.log': { content: () => `[auth] d4ve: sudo session opened for root\n[auth] d4ve: moved ${baseName(CONFIG.ROOT_FILE)} -> /root/\n[auth] operator(prev): session ended abnormally at 03:12 AM\n[auth] unknown: door sensor 4C OPEN` },
    '/etc': { dir: true },
    '/etc/motd': { content: () => 'Σ Sigma OS — Recovery Mode\n"lights off. don\'t move."' },
    '/etc/hosts': { content: () => `127.0.0.1   localhost\n# index      ${INDEX_URL}\n# (unlisted entries removed by admin)` },
    '/etc/shadow': { root: true, content: () => `root:$6$${hex(16)}:same_as_daves_cat\nd4ve:$6$${hex(16)}:see_root` },
    '/root': { dir: true },
    '/var/log/syslog': { content: () => SYSLOG },
    '/root/diary.txt': { root: true, content: () => `Day 4012. ${cap(CONFIG.PET)} won't stop staring at the door. She does that before the knocking starts.` },
};

if (has('root')) FS[CONFIG.ROOT_FILE] = { root: true, content: () => `-----BEGIN SIGMA SEGMENT-----\n${segLabel('root')}: ${segVal('root')}\n-----END SIGMA SEGMENT-----`, onRead: () => findBy('root') };
else FS[CONFIG.ROOT_FILE.replace('.key', '.bak')] = { root: true, content: () => '(empty. someone got here first.)' };
if (has('vault')) FS['/home/operator/vault.lock'] = { content: () => 'VAULT v2 — encrypted. use: unlock vault.lock <pin>\n' + hex(48) };
FS['/opt'] = { dir: true };
FS['/opt/badge'] = { dir: true };
if (LEVEL_ID >= 2) {
    FS['/opt/badge/badge.bin'] = { content: () => BADGE_BIN };
    FS['/home/operator/intercepted.txt'] = { content: () => rotate(has('rot') ? `caesar here. the piece you want is ${segLabel('rot').toLowerCase()} ${segVal('rot')}. burn this.` : 'caesar here. nothing for you this time. burn this.', CONFIG.ROT) };
    FS['/home/operator/evidence.zip'] = { content: () => 'PK\u0003\u0004 [encrypted archive: 1 file, "piece.txt"]\nuse: unzip evidence.zip <password>' };
}
const BADGE_STRINGS = () => ['ELF', 'libc.so.6', 'badge_reader v1.2 (c) 1998', 'door_override_4C', has('strings') ? `${segLabel('strings')}=${segVal('strings')}` : 'SEG=<wiped>', 'DO NOT LET IT IN', 'GCC: 2.95'];
const BADGE_BIN = (() => {
    const junk = (n) => Array.from({ length: n }, () => '▒░▓█¤§¶ÆØ×þ¿¡'[rand(13)]).join('');
    return BADGE_STRINGS().map(t => junk(40 + rand(80)) + t.split('').map(c => rand(3) ? c : junk(1)).join('')).join('') + junk(60);
})();
const SYSLOG = (() => {
    const procs = ['kernel', 'systemd', 'cron', 'sshd', 'netd', 'onyx-relay', 'dbus', 'audit', 'udev'];
    const msgs = ['buffer flushed', 'heartbeat ok', 'link up', 'link down', 'retrying handshake', 'cache miss', 'error: timeout', 'watchdog ping', 'session opened', 'session closed', 'error: checksum mismatch', 'motion sensor: hallway', 'door sensor: 4C idle', 'segfault in libnothing.so'];
    const lines = Array.from({ length: 600 }, (_, i) => `Dec 03 ${pad2(22 + Math.floor(i / 300))}:${pad2(Math.floor(i / 5) % 60)}:${pad2(rand(60))} sigma ${pick(procs)}[${100 + rand(9000)}]: ${pick(msgs)}`);
    lines.splice(250 + rand(300), 0, has('grep')
        ? `Dec 03 23:${pad2(rand(60))}:${pad2(rand(60))} sigma kernel[0]: σ-cache: ${segLabel('grep')}=${segVal('grep')}`
        : `Dec 03 23:${pad2(rand(60))}:${pad2(rand(60))} sigma kernel[0]: σ-cache: SEG=<purged>`);
    return lines.join('\n');
})();

const term = { cwd: '/home/operator', history: [], hIndex: 0, pendingSudo: null, sudoUntil: 0, busy: false };

function termPrint(text, cls = '') {
    const div = document.createElement('div');
    div.className = 'term-out ' + cls;
    div.innerHTML = text;
    els.term.output.appendChild(div);
    els.term.root.scrollTop = els.term.root.scrollHeight;
    return div;
}
const termText = (t, cls) => termPrint(escapeHtml(t), cls);
function termSlow(lines, gap = 250, done) {
    term.busy = true;
    lines.forEach(([t, cls], i) => setTimeout(() => {
        if (State.phase !== 'playing') return;
        termText(t, cls);
        if (i === lines.length - 1) { term.busy = false; if (done) done(); }
    }, gap * (i + 1)));
}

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

const MAN = {
    netscan: 'netscan: probe the hidden network for live onion services, including ones the Index does not list.',
    curl: 'curl <address>: fetch a page\'s raw source (HTML, comments and all) without rendering it.',
    ping: 'ping <address>: check whether a hidden service is reachable.',
    radio: 'radio <freq>: tune the shortwave receiver to a frequency in kHz and listen.',
    decrypt: `decrypt <key>: decrypt the master key (${KEY_LEN} hex chars, segments 01→06 joined). Expect resistance.`,
    sudo: 'sudo <cmd>: run a command as root. Needs the root password.',
    rev: 'rev <text>: reverse text.',
    lights: 'lights: toggle your room lights (same as pressing L).',
    hint: 'hint: ask the Curator for a hint. Costs 20 minutes of night.',
    base64: 'base64 [-d] <text>: encode text, or decode it with -d.',
    grep: 'grep [-i] <pattern> <file>: print lines of a file that contain the pattern.',
    head: 'head <file>: first 10 lines.', tail: 'tail <file>: last 10 lines.', wc: 'wc <file>: count lines.',
    unlock: 'unlock <file> <pin>: open an encrypted vault file.',
    open: 'open <address>: open an address in the browser.',
    rot: 'rot <n> <file|text>: undo a Caesar shift of n letters (each letter moved back by n).',
    strings: 'strings <file>: print the human-readable text hidden inside a binary file.',
    unzip: 'unzip <file.zip> <password>: open an encrypted archive.',
    morse: 'morse <pattern>: decode morse code. Letters split by spaces, words by /.',
    ps: 'ps [-a]: list processes. Without -a you only see your own.',
    kill: 'kill <pid>: stop a process. Not everything wants to be stopped.',
    exif: 'exif <photo>: read a photo\'s metadata (camera, time, place, comments).',
    breaker: 'breaker: remotely reset the building\'s tripped breaker when the power goes out.',
    camoff: 'camoff: cover the webcam (same as pressing C or clicking the CAM light).',
    cams: 'cams: open the security cameras.',
};

const COMMANDS = {
    help: () => termPrint(`<span class="accent">network</span>
  <b>netscan</b>            scan for hidden services
  <b>ping</b> &lt;addr&gt;        is it up?
  <b>curl</b> &lt;addr&gt;        dump raw page source
  <b>open</b> &lt;addr&gt;        open in browser
  <b>radio</b> &lt;freq&gt;       shortwave receiver (kHz)
<span class="accent">crypto</span>
  <b>decrypt</b> &lt;key&gt;      decrypt the master key
  <b>rev</b> &lt;text&gt;         reverse text
  <b>base64</b> [-d] &lt;text&gt; encode / decode
  <b>unlock</b> &lt;file&gt; &lt;pin&gt; open a vault
<span class="accent">files</span>
  <b>grep</b> &lt;pat&gt; &lt;file&gt;  search a file   <b>head</b> / <b>tail</b> / <b>wc</b> &lt;file&gt;
<span class="accent">system</span>
  <b>ls</b> [-a] [dir]  <b>cd</b>  <b>cat</b>  <b>pwd</b>  <b>sudo</b>  <b>whoami</b>  <b>clear</b>  <b>history</b>
  <b>time</b>  <b>lights</b>  <b>status</b>  <b>neofetch</b>  <b>man</b> &lt;cmd&gt;
  <b>hint</b>               ask for help (-20 min)${LEVEL_ID >= 2 ? `
<span class="accent">night shift</span>
  <b>rot</b> &lt;n&gt; &lt;file&gt;  undo a letter shift   <b>morse</b> &lt;pattern&gt;   decode morse
  <b>strings</b> &lt;file&gt;    readable text in a binary   <b>unzip</b> &lt;zip&gt; &lt;pass&gt;
  <b>exif</b> &lt;photo&gt;      photo metadata   <b>ps</b> [-a]   <b>kill</b> &lt;pid&gt;   <b>cams</b>` : ''}${LEVEL.power ? `
  <b>breaker</b>            reset the power   <b>camoff</b>   cover the webcam` : ''}`),
    man: (args) => termText(MAN[args[0]] || (args[0] ? `No manual entry for ${args[0]}` : 'What manual page do you want?'), MAN[args[0]] ? '' : 'err'),
    ls: (args) => {
        const all = args.some(a => a.startsWith('-') && a.includes('a'));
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
        const text = f.content();
        const n = text.split('\n').length;
        if (n > 80) termText(text.split('\n').slice(0, 12).join('\n') + `\n... (${n - 12} more lines. try grep, head or tail)`);
        else termText(text);
        if (f.onRead) f.onRead();
    },
    rev: (args) => termText(reverse(args.join(' '))),
    base64: (args) => {
        const decode = args[0] === '-d' || args[0] === '--decode';
        const text = args.slice(decode ? 1 : 0).join(' ');
        if (!text) return termText('usage: base64 [-d] <text>', 'err');
        if (!decode) return termText(btoa(unescape(encodeURIComponent(text))));
        try {
            const out = atob(text.trim());
            termText(out);
            if (has('b64') && out.includes(segVal('b64'))) findBy('b64');
        } catch (e) { termText('base64: invalid input', 'err'); }
    },
    grep: (args, asRoot) => {
        const flags = args.filter(a => a.startsWith('-'));
        const [pat, file] = args.filter(a => !a.startsWith('-'));
        if (!pat || !file) return termText('usage: grep [-i] <pattern> <file>', 'err');
        const f = FS[resolvePath(file)];
        if (!f || f.dir) return termText(`grep: ${file}: No such file`, 'err');
        if (f.root && !asRoot) return termText(`grep: ${file}: Permission denied`, 'err');
        const ci = flags.includes('-i');
        const hits = f.content().split('\n').filter(l => ci ? l.toLowerCase().includes(pat.toLowerCase()) : l.includes(pat));
        if (!hits.length) return termText('(no matches)', 'dim');
        termText(hits.slice(0, 40).join('\n') + (hits.length > 40 ? `\n... ${hits.length - 40} more matches` : ''));
        if (has('grep') && hits.some(l => l.includes(segVal('grep')))) findBy('grep');
    },
    head: (args, asRoot) => {
        const file = args.find(a => !a.startsWith('-')); const f = FS[resolvePath(file)];
        if (!f || f.dir) return termText(`head: ${file || ''}: No such file`, 'err');
        if (f.root && !asRoot) return termText(`head: ${file}: Permission denied`, 'err');
        termText(f.content().split('\n').slice(0, 10).join('\n'));
    },
    tail: (args, asRoot) => {
        const file = args.find(a => !a.startsWith('-')); const f = FS[resolvePath(file)];
        if (!f || f.dir) return termText(`tail: ${file || ''}: No such file`, 'err');
        if (f.root && !asRoot) return termText(`tail: ${file}: Permission denied`, 'err');
        termText(f.content().split('\n').slice(-10).join('\n'));
    },
    wc: (args) => {
        const f = FS[resolvePath(args.find(a => !a.startsWith('-')))];
        if (!f || f.dir) return termText('wc: no such file', 'err');
        const t = f.content(); termText(`${t.split('\n').length} lines  ${t.length} bytes`);
    },
    unlock: (args) => {
        const [file, pin] = args.length >= 2 ? args : ['vault.lock', args[0]];
        if (!FS[resolvePath(file)] || !file.includes('vault')) return termText(`unlock: ${file || ''}: nothing to unlock`, 'err');
        if (!pin) return termText('usage: unlock vault.lock <pin>', 'err');
        termSlow([['verifying pin...', 'dim']], 600, () => {
            if (pin === CONFIG.BUILT_YEAR) { termText(`VAULT OPEN\n${segLabel('vault')}: ${segVal('vault')}`, 'accent'); findBy('vault'); }
            else { termText('ACCESS DENIED. wrong pin.', 'err'); Sounds.error(); }
        });
    },
    echo: (args) => termText(args.join(' ')),
    rot: (args) => {
        const n = parseInt(args[0], 10);
        if (isNaN(n) || !args[1]) return termText('usage: rot <n> <file|text>', 'err');
        const f = resolvePath(args[1]);
        const text = FS[f] && !FS[f].dir ? FS[f].content() : args.slice(1).join(' ');
        // shifting forward by N means you undo it by going back N
        const out = rotate(text, -n);
        termText(out);
        if (has('rot') && out.includes(segVal('rot'))) { findBy('rot'); unlock('caesar'); }
    },
    strings: (args) => {
        const f = resolvePath(args[0] || '');
        if (!FS[f] || FS[f].dir) return termText(`strings: '${args[0] || ''}': No such file`, 'err');
        if (f !== '/opt/badge/badge.bin') return termText(FS[f].content());
        termSlow([['scanning for printable runs >= 3...', 'dim'], ...BADGE_STRINGS().map(t => [t, t.startsWith('SEG') ? 'warn' : ''])], 160, () => findBy('strings'));
    },
    unzip: (args) => {
        const [file, pass] = args;
        if (!file || !FS[resolvePath(file)] || !file.includes('evidence')) return termText(`unzip: cannot find ${file || 'archive'}`, 'err');
        if (!pass) return termText('unzip: evidence.zip is encrypted. usage: unzip evidence.zip <password>', 'err');
        termSlow([['inflating: piece.txt', 'dim']], 600, () => {
            if (pass.toLowerCase() !== CONFIG.ZIP_PASS) { Sounds.error(); return termText('unzip: incorrect password. (what do the guards call it?)', 'err'); }
            termText(has('zip') ? `piece.txt:\n${segLabel('zip')}: ${segVal('zip')}\n\nwe all saw it on CAM 4. we all said nothing.` : 'piece.txt:\n(empty)', 'accent');
            findBy('zip');
        });
    },
    morse: (args) => {
        if (!args.length) return termText('usage: morse <pattern>   e.g. morse .- -...', 'err');
        const rev = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
        Object.assign(rev, { '...': 's', '---': 'o' });
        const out = args.join(' ').split(/\s+/).map(c => c === '/' ? ' ' : (rev[c] ?? '?')).join('');
        termText(out, 'accent');
        if (has('morse') && out.includes(segVal('morse'))) findBy('morse');
    },
    ps: (args) => {
        const all = args.some(a => /^-?a/.test(a) || a === 'aux');
        const rows = [['PID', 'USER', 'COMMAND'], [1, 'root', 'init'], [212, 'root', 'onyx-relay --circuits 3'], [877, 'operator', 'sigsh'], [880, 'operator', 'onyx-browser'], [901, 'operator', 'notes']];
        if (all) rows.push([44, 'root', 'kworker/0:2'], [CONFIG.WATCHER_PID, '???', has('ps') ? `watcher --tty=none --seg=${segVal('ps')} --tag=${segLabel('ps')}` : 'watcher --tty=none --watching=you'], [666, 'nobody', 'sleep infinity']);
        termText(rows.map(r => `${String(r[0]).padStart(5)}  ${String(r[1]).padEnd(9)} ${r[2]}`).join('\n'));
        if (all) findBy('ps');
        else termText('(showing your processes only)', 'dim');
    },
    kill: (args) => {
        if (String(args[0]) === String(CONFIG.WATCHER_PID)) {
            termSlow([[`kill ${args[0]}: operation not permitted`, 'err'], ['...', 'dim'], ['it noticed.', 'ghost']], 700, () => scheduleVisitor(14));
        } else termText(`kill: (${args[0] || '?'}) - no such process`, 'err');
    },
    exif: (args) => {
        const a = (args[0] || '').toLowerCase();
        if (!a) return termText('usage: exif <photo>', 'err');
        if (!a.includes(CONFIG.PHOTO.toLowerCase().replace('.jpg', ''))) return termText(`exif: ${args[0]}: no such photo`, 'err');
        termSlow([[`fetching ${CONFIG.PHOTO} from Lost & Found...`, 'dim'],
            [`Make: Calder-Phone  Model: R-guard\nDateTime: Dec 03 03:12:44\nGPS: stairwell B, 1408 Calder St\nExposure: 1/4s (too dark)\nComment: ${has('exif') ? `${segLabel('exif')} ${segVal('exif')}  -- if found, i didn't make it` : 'there is someone standing behind me in this one. zoom in.'}`]], 700, () => findBy('exif'));
    },
    breaker: () => {
        if (!State.blackout) return termText('breaker: all circuits on. for now.', 'dim');
        if (State.blackout.fixing) return termText('breaker: already resetting...', 'err');
        State.blackout.fixing = true;
        termSlow([['locating breaker panel (basement, B-7)...', 'dim'], ['remote relay: engaging...', 'dim'], ['[###.......]', 'dim'], ['[######....]', 'dim'], ['[##########] circuit B-7 reset.', 'accent']], 1100, () => { endBlackout(); unlock('electrician'); });
    },
    camoff: () => { if (!coverWebcam()) termText('camoff: camera is already off.', 'dim'); },
    cams: () => focusWindow('cams'),
    whoami: (args, asRoot) => termText(asRoot ? 'root' : 'operator'),
    date: () => termText(`${fmtNight()}. ${NIGHT_END - State.gameMinutes} minutes until dawn.`),
    time: () => COMMANDS.date(),
    clear: () => { els.term.output.innerHTML = ''; },
    history: () => termText(term.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join('\n') || '(empty)'),
    exit: () => minimizeWindow('terminal'),
    lights: () => setLights(!State.lightsOff),
    status: () => termPrint(`time: <b>${fmtNight()}</b> · segments: ${State.found.map((f, i) => f ? `<span class="accent">0${i + 1}✓</span>` : `0${i + 1}·`).join(' ')} · visits survived: ${State.stats.visitorsSurvived}`),
    open: (args) => {
        if (!args[0]) return termText('usage: open <address>', 'err');
        focusWindow('browser'); loadPage(args[0]);
    },
    ping: (args) => {
        if (!args[0]) return termText('usage: ping <address>', 'err');
        const url = normalizeUrl(args[0]);
        const up = !!Pages[url];
        const lines = [[`PING ${shortUrl(url)} via 3 relays`, 'dim']];
        for (let i = 0; i < 3; i++) lines.push(up ? [`reply from ${shortUrl(url).slice(0, 10)}…: seq=${i} time=${400 + rand(900)}ms`] : [`request timeout for seq ${i}`, 'err']);
        lines.push(up ? ['--- service is UP ---', 'accent'] : ['--- 100% packet loss: service is DOWN ---', 'err']);
        termSlow(lines, 350);
    },
    netscan: () => {
        const listed = [SITES.dollhouse, SITES.lastseen, SITES.tenants, SITES.signals, SITES.honeypot, ...(LEVEL_ID >= 2 ? [SITES.logbook, SITES.elevator, SITES.lostfound] : [])];
        const lines = [['Σ netscan 0.9: probing hidden service directory...', 'dim'], ['[##########] 4096 descriptors sampled', 'dim']];
        listed.forEach(u => lines.push([`  UP        ${shortUrl(u)}   (listed)`]));
        SITES.dead.forEach(u => lines.push([`  DOWN      ${shortUrl(u)}   (listed)`, 'dim']));
        lines.push([`  UP        ${shortUrl(SITES.mirror)}   <UNLISTED>  "mirror"`, 'warn']);
        lines.push([`  FILTERED  ${onion()}   (refuses probes)`, 'dim']);
        lines.push(['scan complete. 1 unlisted service found.', 'accent']);
        termSlow(lines, 220, () => unlock('deep_diver'));
    },
    curl: (args) => {
        if (!args[0]) return termText('usage: curl <address>', 'err');
        const url = normalizeUrl(args[0]);
        const page = Pages[url];
        if (!page) { termSlow([[`curl: (97) Can't reach hidden service ${shortUrl(url)}`, 'err']], 600); return; }
        const src = page(true).split('\n').map(l => l.replace(/\s+$/, '')).filter(l => l.trim()).join('\n');
        termSlow([[`HTTP/1.1 200 OK  (${src.length} bytes)`, 'dim']], 500, () => {
            const el = termText(src, 'src');
            el.innerHTML = el.innerHTML.replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="warn">$1</span>');
            els.term.root.scrollTop = els.term.root.scrollHeight;
            ['doll', 'redact', 'mirror'].forEach(m => { if (has(m) && src.includes(segVal(m))) findBy(m); });
        });
    },
    radio: (args) => {
        const f = (args[0] || '').replace(/khz/i, '');
        if (!f) return termText('usage: radio <freq in kHz>', 'err');
        Sounds.static(1500);
        if (f === CONFIG.FREQ && isOddHour() && !has('radio')) {
            termSlow([[`tuning ${f} kHz...`, 'dim'], ['"ΣIGMA-6. ΣIGMA-6. no message tonight. no message tonight."', 'warn'], ['"we are still listening."', 'err']], 800);
        } else if (f === CONFIG.FREQ && isOddHour()) {
            const seg = segVal('radio');
            const lines = [[`tuning ${f} kHz...`, 'dim'], ['...kssshhh...', 'dim'], ['"ΣIGMA-6. ΣIGMA-6. ΣIGMA-6."', 'warn'], ['"message begins."', 'warn']];
            seg.split('').forEach(ch => lines.push([`"${NATO[ch]}."`, 'warn']));
            lines.push(['"message ends. we are listening too."', 'warn'], ['...kssshhh...', 'dim']);
            termSlow(lines, 700, () => { findBy('radio'); unlock('radio'); });
        } else if (f === CONFIG.FREQ) {
            termSlow([[`tuning ${f} kHz...`, 'dim'], ['...static. nothing on this frequency right now.', 'dim']], 600);
        } else if (f === CONFIG.DECOY_FREQS[0]) {
            termSlow([[`tuning ${f} kHz...`, 'dim'], ['a music box. then: "ninety-nine. ninety-eight. ninety-seven..."', 'warn']], 700);
        } else if (f === CONFIG.DECOY_FREQS[1]) {
            termSlow([[`tuning ${f} kHz...`, 'dim'], ['slow breathing.', 'warn'], ['"...operator..."', 'err']], 900);
        } else {
            termSlow([[`tuning ${f} kHz...`, 'dim'], ['...kssshhhhhhhh...', 'dim']], 600);
        }
    },
    decrypt: (args) => startDecrypt(args.join('')),
    neofetch: () => {
        unlock('neofetch');
        const up = fmtTime((Date.now() - State.startTime) / 1000);
        termPrint(`<span class="accent">   _____ </span>   <b>operator</b>@<b>sigma</b>
<span class="accent">  |  ___|</span>   -------------
<span class="accent">   \\ \\   </span>   OS: Sigma OS v4.0.4-RECOVERY
<span class="accent">    > >  </span>   Kernel: 6.6.6-grindset
<span class="accent">   / /   </span>   Uptime: ${up}
<span class="accent">  |_____|</span>   Location: apt 4C, 3rd floor
             Local time: ${fmtNight()}
             Difficulty: ${DIFFICULTY[State.difficulty].label}
             Mood: being watched`);
    },
    doom: () => { unlock('doom'); termText('Loading DOOM.WAD... it\'s already here. it\'s in the hallway.', 'err'); },
    hack: () => termText("You're already hacking. This is the hacking.", 'dim'),
    sigma: () => termText('Σ  rise and grind, operator. Σ', 'accent'),
    hello: () => termText('...hello?', 'dim'),
    rm: (args) => {
        if (args.includes('-rf') || args.includes('-fr')) {
            unlock('rmrf');
            termText('rm: refusing to delete the universe. Something laughs in the walls.', 'err');
        } else termText('rm: permission denied. Nothing here is yours.', 'err');
    },
    hint: () => {
        const i = State.found.findIndex(f => !f);
        const next = i >= 0 ? [i, `SEG-0${i + 1}: ${METHOD_INFO[METHODS[i]].hint}`] : null;
        State.hintsUsed++;
        if (next) termPrint(`<span class="warn">HINT:</span> ${escapeHtml(next[1])}`);
        else termPrint(`<span class="warn">HINT:</span> Join SEG-01..06 (no spaces, ${KEY_LEN} chars) and run decrypt &lt;key&gt;. Then give the code to Verify 🔒.`);
        loseTime(20, 'Hint');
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
COMMANDS.wget = COMMANDS.curl;
COMMANDS.nmap = COMMANDS.netscan;

function runCommand(parts, asRoot = false) {
    const [cmd, ...args] = parts;
    const fn = COMMANDS[cmd.toLowerCase()];
    if (!fn) return termText(`sigsh: command not found: ${cmd}`, 'err');
    if (State.netDown && ['netscan', 'nmap', 'curl', 'wget', 'ping', 'open', 'exif'].includes(cmd.toLowerCase())) return termText(`${cmd}: network unreachable (no circuits available)`, 'err');
    fn(args, asRoot);
}

els.term.input.addEventListener('keydown', (e) => {
    if (State.lightsOff) return;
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
            if (term.busy && !['clear', 'lights', 'status', 'time', 'date'].includes(parts[0])) termText('(busy: wait for the current command to finish)', 'dim');
            else runCommand(parts);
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
        else if (['curl', 'ping', 'open', 'wget'].includes(parts[0])) {
            const known = [SITES.dollhouse, SITES.lastseen, SITES.tenants, SITES.signals, ...SITES.dead].map(shortUrl);
            candidates = known.filter(u => u.startsWith(last.replace(/^https?:\/\//, '')));
        } else {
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
// DECRYPT (terminal)
// ============================================================
function startDecrypt(raw) {
    const input = raw.trim().toLowerCase().replace(/\s/g, '');
    if (State.decrypt) return termText('decrypt: already running', 'err');
    if (!input) return termText(`usage: decrypt <key>   (${KEY_LEN} hex characters)`, 'err');
    if (input.length !== KEY_LEN || !/^[0-9a-f]+$/.test(input)) {
        Sounds.error();
        return termText(`decrypt: key must be exactly ${KEY_LEN} hex characters (0-9, a-f). got ${input.length}.`, 'err');
    }
    const d = State.decrypt = { input, progress: 0, triggered: new Set(), line: null };
    termText('decrypt: connecting to keystore...', 'dim');
    d.line = termPrint('', 'accent');
    runDecrypt();
}

function runDecrypt() {
    const d = State.decrypt;
    const iv = setInterval(() => {
        if (State.phase !== 'playing') { clearInterval(iv); return; }
        if (State.lightsOff || State.minigameActive) return; // paused
        d.progress = Math.min(100, d.progress + 2.5);
        const bars = Math.round(d.progress / 5);
        d.line.innerText = `[${'#'.repeat(bars)}${'.'.repeat(20 - bars)}] ${Math.floor(d.progress)}%  block 0x${hex(4)}`;

        const checkpoints = State.difficulty === 'sigma' ? [40, 75] : [40];
        for (const cp of checkpoints) {
            if (d.progress >= cp && !d.triggered.has(cp)) {
                d.triggered.add(cp);
                if (!State.hasBeenHacked || Math.random() < 0.35) {
                    clearInterval(iv);
                    termText('!! COUNTERMEASURE DETECTED !!', 'err');
                    triggerMinigame(
                        () => { termText('countermeasure neutralized. resuming.', 'dim'); d.line = termPrint(d.line.innerText, 'accent'); runDecrypt(); },
                        () => { termText('decrypt: ABORTED. firewall breached.', 'err'); State.decrypt = null; }
                    );
                    return;
                }
            }
        }

        if (d.progress >= 100) {
            clearInterval(iv);
            State.decrypt = null;
            const result = CONFIG.SEGMENTS.map((seg, i) => d.input.substring(i * SEG_LEN, (i + 1) * SEG_LEN) === seg);
            termPrint(result.map((ok, i) => `<span class="${ok ? 'accent' : 'err'}">SEG-0${i + 1} ${ok ? '✓' : '✗'}</span>`).join('  '));
            if (d.input === CONFIG.FULL_HASH) {
                termPrint(`decrypt: SUCCESS. protocol code: <span class="decoded-code">${CONFIG.DECODED_CODE}</span>`);
                termText('enter this code in System Verify (🔒).', 'dim');
                Sounds.success();
                toast(`Decrypted! Code: <b>${CONFIG.DECODED_CODE}</b>. Now open <b>Verify</b> 🔒`, 'success', 8000);
            } else {
                State.stats.wrongDecodes++;
                termText(`decrypt: HASH MISMATCH. ${result.filter(Boolean).length}/${KEY_COUNT} segments valid.`, 'err');
                Sounds.error();
                const w = $('#window-terminal');
                w.classList.add('shake'); setTimeout(() => w.classList.remove('shake'), 500);
                loseTime(15, 'Failed decrypt');
            }
        }
    }, 150);
}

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
        loseTime(10, 'Wrong code');
    }
};
els.verify.btn.onclick = verifyAttempt;
els.verify.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') verifyAttempt(); });

function stopTimers() {
    document.body.classList.remove('playing', 'blackout');
    if (State.watcher) { clearTimeout(State.watcher.timer); State.watcher = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    State.timers.forEach(t => { clearInterval(t); clearTimeout(t); });
    State.timers = [];
}

function computeScore(elapsed) {
    const diff = DIFFICULTY[State.difficulty];
    const s = State.stats;
    const parts = [
        ['Restoration', 5000],
        ['Difficulty bonus', diff.bonus],
        ['Speed bonus', Math.max(0, Math.round(6000 - elapsed * 8))],
        ['Night remaining', Math.round((NIGHT_END - State.gameMinutes) * 7)],
        ['Visits survived', s.visitorsSurvived * 600],
        ['Firewall points', Math.round(s.defensePoints / 2)],
        ['Hints used', -State.hintsUsed * 600],
        ['Bad attempts', -(s.wrongDecodes + s.wrongVerifies) * 250],
    ];
    const total = Math.max(0, parts.reduce((a, [, v]) => a + v, 0));
    const rank = total >= 17000 ? 'Σ' : total >= 13500 ? 'S' : total >= 10000 ? 'A' : total >= 7500 ? 'B' : total >= 5000 ? 'C' : 'D';
    return { parts, total, rank };
}

function winGame() {
    State.phase = 'won';
    clearVisitor();
    stopTimers();
    stopAmbient();
    const elapsed = (Date.now() - State.startTime) / 1000;
    if (elapsed < 360) unlock('speedrun');
    if (State.stats.breached === 0) unlock('untouchable');
    if (State.gameMinutes >= 29 * 60) unlock('dawn');
    if (State.hintsUsed === 0) unlock('bigbrain');
    if (State.difficulty === 'sigma') unlock('grindset');
    if (LEVEL_ID === 2) unlock('night2');
    if (LEVEL_ID === 3) unlock('night3');
    Store.set('nightsBeaten', Math.max(NIGHTS_BEATEN, LEVEL_ID));
    $('#win-overlay p').innerText = LEVEL.win;
    const next = $('#next-night-btn');
    next.classList.toggle('hidden', LEVEL_ID >= 3);
    next.innerText = LEVEL_ID < 3 ? `${LEVELS[LEVEL_ID + 1].tag}: ${LEVELS[LEVEL_ID + 1].title} →` : '';
    next.onclick = () => { location.search = '?night=' + (LEVEL_ID + 1); };
    const { parts, total, rank } = computeScore(elapsed);
    if (rank === 'Σ') unlock('sigma_rank');

    const board = Store.get('leaderboard', []);
    board.push({ score: total, rank, time: Math.round(elapsed), diff: `N${LEVEL_ID} · ${DIFFICULTY[State.difficulty].label}`, at: Date.now() });
    board.sort((a, b) => b.score - a.score);
    Store.set('leaderboard', board.slice(0, 5));

    $('#win-rank').innerText = rank;
    $('#win-rank').className = 'rank-badge r-' + (rank === 'Σ' ? 'sigma' : rank);
    $('#win-stats').innerHTML = `
        <div class="stat-row"><span>Real time</span><b>${fmtTime(elapsed)}</b></div>
        <div class="stat-row"><span>Finished at</span><b>${fmtNight()}</b></div>
        <div class="stat-row"><span>Visits survived</span><b>${State.stats.visitorsSurvived}</b></div>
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

function gameOver(reason) {
    if (State.phase === 'playing') State.phase = 'over';
    clearVisitor();
    stopTimers();
    stopAmbient();
    els.minigame.overlay.classList.add('hidden');
    els.minigame.grid.innerHTML = '';
    State.minigameActive = false;
    els.lights.classList.add('hidden');
    const elapsed = (Date.now() - State.startTime) / 1000;
    const texts = {
        visitor: ['IT FOUND YOU', 'You should have stayed still.'],
        dawn: ['DAWN', 'The circuit collapsed at 6:00 AM. The key is lost forever.'],
    };
    const [title, sub] = texts[reason] || texts.visitor;
    const h1 = $('#gameover-overlay h1');
    h1.innerText = title; h1.dataset.text = title;
    $('#gameover-overlay p').innerText = sub;
    $('#lose-stats').innerHTML = `
        <div class="stat-row"><span>Survived until</span><b>${fmtNight()}</b></div>
        <div class="stat-row"><span>Real time</span><b>${fmtTime(elapsed)}</b></div>
        <div class="stat-row"><span>Segments found</span><b>${State.found.filter(Boolean).length} / ${KEY_COUNT}</b></div>
        <div class="stat-row"><span>Visits survived</span><b>${State.stats.visitorsSurvived}</b></div>
        <div class="stat-row"><span>Difficulty</span><b>${DIFFICULTY[State.difficulty].label}</b></div>`;
    $('#gameover-overlay').classList.remove('hidden');
    if (reason === 'dawn') Sounds.lose();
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
