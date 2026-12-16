/**
 * INTERACTIVE MINI-SHELL ($ CLI Drawer, Zero Dependencies)
 * Real command interpreter with live 3D micro-benchmark, mode/kanji/xray/sfx controls
 */
import { bayerThreshold, projectPoint, rotatePoint } from './specimen3d.js';
import { isSfxEnabled, playSwitch, playTick, setSfxEnabled } from './sfx.js';
import { isXrayActive, toggleXray } from './xray.js';

const REPOS = {
    ext: 'https://github.com/mackenziebirlymassie-lang/EXT',
    cadence: 'https://github.com/Kennisius-LOL/cadence',
    'bill-grid': 'https://github.com/mackenziebirlymassie-lang/bill-grid',
    steamforge: 'https://github.com/mackenziebirlymassie-lang/steamforge-cli-WIP',
    github: 'https://github.com/mackenziebirlymassie-lang'
};

const CAT_DOCS = {
    about: [
        'Mackenzie Birly Massie — Systems Architect & Independent Contractor',
        'Focus: Zero-bloat CLIs (<50ms boot), browser OS sims (<16ms frame), security audits.',
        'Availability: Q4 2026 sprints & retainers · Remote worldwide.'
    ],
    ext: [
        'MOD.01 // EXT (Expense Tracker) — Local-first 4-view treasury & FIRE console',
        'Stack: Vanilla ES6+, Hi-DPI Canvas, localStorage vault, Android API 24+ WebView APK.'
    ],
    cadence: [
        'MOD.02 // Cadence — Offline recurrence radar PWA for subscriptions & cutoffs',
        'Stack: Anchor-day recurrence (1-31/last), integer minor-unit FX, .ICS/.CSV/.JSON export.'
    ],
    'bill-grid': [
        'MOD.03 // Bill-Grid — Zero-backend billing, VAT/WHT tax & A4 print PWA',
        'Stack: Document state machine, integer minor-unit math, PBKDF2 + AES-256-GCM encrypted backups.'
    ],
    steamforge: [
        'MOD.04 // SteamForge CLI — Deterministic Node.js ESM developer orchestration CLI',
        'Stack: Native ESM, async stream transforms, zero external telemetry, sub-50ms boot.'
    ]
};

export function runMicroBenchmark(iterations = 100000) {
    const t0 = performance.now();
    let acc = 0;
    for (let i = 0; i < iterations; i++) {
        const r = rotatePoint(0.65, -0.32, 0.14, 0.4 + (i & 7) * 0.01, 0.8);
        const p = projectPoint(r.x, r.y, r.z, 400, 400);
        if (p) acc += p.sx * bayerThreshold(i & 3, (i >> 2) & 3);
    }
    const ms = Math.max(0.01, performance.now() - t0);
    const opsPerSec = Math.round((iterations / ms) * 1000);
    return { iterations, ms, opsPerSec, checksum: Math.round(acc) };
}

export function execShellCommand(rawInput, hooks = {}) {
    const input = (rawInput || '').trim();
    if (!input) return { lines: [] };

    const [cmdRaw, ...args] = input.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = (args[0] || '').toLowerCase();

    if (cmd === 'help' || cmd === '?') {
        return {
            lines: [
                'AVAILABLE COMMANDS:',
                '  whoami                 profile & Q4 2026 status',
                '  ls                     list builds & pages',
                '  cat <target>           inspect about|ext|cadence|bill-grid|steamforge',
                '  bench                  run live 100k-op 3D + Bayer benchmark',
                '  mode <ascii|dither|mesh> switch live 3D render pipeline',
                '  kanji <char>           morph 3D specimen glyph (e.g. 創 解 作 法 道 信)',
                '  xray [on|off]          toggle live CAD blueprint overlay',
                '  sfx [on|off]           toggle procedural hardware Web Audio SFX',
                '  open <target>          open repo or dossier|landing',
                '  clear | exit           clear output or close shell'
            ]
        };
    }

    if (cmd === 'whoami') return { lines: CAT_DOCS.about };

    if (cmd === 'ls') {
        return {
            lines: [
                'drwxr-xr-x  ext/         (local-first treasury)',
                'drwxr-xr-x  cadence/     (recurrence radar PWA)',
                'drwxr-xr-x  bill-grid/   (billing & AES-256-GCM PWA)',
                'drwxr-xr-x  steamforge/  (sub-50ms Node.js CLI)',
                '-rw-r--r--  index.html   (services architecture)',
                '-rw-r--r--  dossier.html (full CV dossier)'
            ]
        };
    }

    if (cmd === 'cat') {
        const doc = CAT_DOCS[arg];
        if (!doc) return { lines: [`cat: unknown target "${args[0] || ''}". Try: about, ext, cadence, bill-grid, steamforge`] };
        return { lines: doc };
    }

    if (cmd === 'bench') {
        const res = runMicroBenchmark(100000);
        return {
            lines: [
                `[bench] 100,000 × (3D rotate + perspective project + Bayer 4×4)`,
                `  elapsed   : ${res.ms.toFixed(2)} ms`,
                `  throughput: ${res.opsPerSec.toLocaleString()} ops/sec`,
                `  budget    : ${(res.ms / 16 * 100).toFixed(1)}% of single 60fps frame (checksum ${res.checksum})`
            ]
        };
    }

    if (cmd === 'mode') {
        if (!['ascii', 'dither', 'mesh'].includes(arg)) {
            return { lines: ['usage: mode ascii | dither | mesh'] };
        }
        if (hooks.setMode) hooks.setMode(arg);
        return { lines: [`[3d] render pipeline -> ${arg.toUpperCase()}`] };
    }

    if (cmd === 'kanji') {
        const glyph = (args[0] || '').trim();
        if (!glyph) return { lines: ['usage: kanji <char>  (e.g. kanji 創, kanji 解, kanji 作)'] };
        const char = Array.from(glyph)[0];
        if (hooks.setKanji) hooks.setKanji(char);
        return { lines: [`[3d] extruded specimen morphed -> ${char}`] };
    }

    if (cmd === 'xray') {
        const next = arg === 'on' ? true : arg === 'off' ? false : undefined;
        const state = hooks.toggleXray ? hooks.toggleXray(next) : Boolean(next);
        return { lines: [`[cad] X-Ray blueprint overlay -> ${state ? 'ACTIVE' : 'OFF'}`] };
    }

    if (cmd === 'sfx') {
        const next = arg === 'on' ? true : arg === 'off' ? false : !hooks.getSfx?.();
        const state = hooks.setSfx ? hooks.setSfx(next) : Boolean(next);
        return { lines: [`[audio] procedural hardware synth -> ${state ? 'ON' : 'OFF'}`] };
    }

    if (cmd === 'open') {
        if (arg === 'dossier') {
            hooks.navigate?.('dossier.html');
            return { lines: ['[nav] opening dossier.html...'] };
        }
        if (arg === 'landing' || arg === 'home') {
            hooks.navigate?.('index.html');
            return { lines: ['[nav] opening index.html...'] };
        }
        if (REPOS[arg]) {
            hooks.openExternal?.(REPOS[arg]);
            return { lines: [`[ext] opening ${REPOS[arg]}`] };
        }
        return { lines: ['usage: open ext | cadence | bill-grid | steamforge | dossier | landing | github'] };
    }

    if (cmd === 'clear') return { clear: true, lines: [] };
    if (cmd === 'exit' || cmd === 'quit') return { close: true, lines: [] };

    return { lines: [`sh: command not found: ${cmdRaw}  (type "help")`] };
}

export function initMiniShell() {
    const cliBox = document.getElementById('cli-copy');

    // Mount sleek sibling shell trigger next to .cli-box (avoids nested interactive controls & mobile overflow)
    let launcher = null;
    if (cliBox && cliBox.parentNode) {
        const row = document.createElement('div');
        row.className = 'cli-row';
        cliBox.parentNode.insertBefore(row, cliBox);
        row.appendChild(cliBox);

        launcher = document.createElement('button');
        launcher.type = 'button';
        launcher.className = 'cli-shell-btn';
        launcher.textContent = 'SHELL >_';
        launcher.setAttribute('aria-label', 'Open interactive mini-shell');
        launcher.addEventListener('click', () => openShell());
        row.appendChild(launcher);
    }

    const drawer = document.createElement('section');
    drawer.className = 'shell-drawer';
    drawer.setAttribute('aria-label', 'Interactive Portfolio Shell');
    drawer.hidden = true;
    drawer.innerHTML = `
        <div class="shell-head">
            <div class="shell-head__left">
                <span class="shell-dot" aria-hidden="true"></span>
                <span class="shell-title">MASSIE-SH // INTERACTIVE CLI</span>
            </div>
            <div class="shell-head__right">
                <button type="button" class="shell-chip" data-shell-sfx aria-pressed="false">SFX: OFF</button>
                <button type="button" class="shell-chip" data-shell-xray aria-pressed="false">X-RAY: OFF</button>
                <button type="button" class="shell-close" aria-label="Close shell">ESC ×</button>
            </div>
        </div>
        <div class="shell-out" role="log" aria-live="polite"></div>
        <form class="shell-form" autocomplete="off">
            <label class="shell-prompt" for="massie-shell-input">massie@sys:~$</label>
            <input id="massie-shell-input" class="shell-input" type="text" placeholder="type 'help', 'bench', 'xray', 'kanji 作'..." spellcheck="false" autocomplete="off">
        </form>
    `;
    document.body.appendChild(drawer);

    const out = drawer.querySelector('.shell-out');
    const form = drawer.querySelector('.shell-form');
    const input = drawer.querySelector('#massie-shell-input');
    const closeBtn = drawer.querySelector('.shell-close');
    const sfxBtn = drawer.querySelector('[data-shell-sfx]');
    const xrayBtn = drawer.querySelector('[data-shell-xray]');

    const history = [];
    let histIdx = 0;

    const appendLines = (lines, isCmd = false) => {
        lines.forEach((line) => {
            const p = document.createElement('div');
            p.className = isCmd ? 'shell-line shell-line--cmd' : 'shell-line';
            p.textContent = line;
            out.appendChild(p);
        });
        out.scrollTop = out.scrollHeight;
    };

    const syncChips = () => {
        const sOn = isSfxEnabled();
        const xOn = isXrayActive();
        sfxBtn.textContent = `SFX: ${sOn ? 'ON' : 'OFF'}`;
        sfxBtn.setAttribute('aria-pressed', sOn ? 'true' : 'false');
        xrayBtn.textContent = `X-RAY: ${xOn ? 'ON' : 'OFF'}`;
        xrayBtn.setAttribute('aria-pressed', xOn ? 'true' : 'false');
    };

    const runLine = (raw) => {
        const trimmed = (raw || '').trim();
        if (!trimmed) return;
        history.push(trimmed);
        histIdx = history.length;
        appendLines([`$ ${trimmed}`], true);
        playTick(920);

        const result = execShellCommand(trimmed, {
            setMode: (m) => document.querySelector(`.specimen-mode-btn[data-mode="${m}"]`)?.click(),
            setKanji: (k) => window.dispatchEvent(new CustomEvent('specimen:kanji', { detail: { kanji: k, lock: true } })),
            toggleXray: (v) => toggleXray(v),
            setSfx: (v) => setSfxEnabled(v),
            getSfx: () => isSfxEnabled(),
            navigate: (url) => { window.location.href = url; },
            openExternal: (url) => window.open(url, '_blank', 'noopener,noreferrer')
        });

        if (result.clear) {
            out.innerHTML = '';
        } else if (result.lines.length) {
            appendLines(result.lines);
        }
        syncChips();
        if (result.close) closeShell();
    };

    const openShell = (presetCmd = '') => {
        if (drawer.hidden) {
            drawer.hidden = false;
            playSwitch(true);
            if (!out.childElementCount) {
                appendLines([
                    'MASSIE-SH v2.0 · Zero-bloat interactive portfolio runtime',
                    'Try: help | bench | xray | mode mesh | kanji 解 | sfx on'
                ]);
            }
        }
        syncChips();
        input.focus();
        if (presetCmd) runLine(presetCmd);
    };

    const closeShell = () => {
        if (!drawer.hidden) {
            drawer.hidden = true;
            playSwitch(false);
        }
    };

    sfxBtn.addEventListener('click', () => {
        setSfxEnabled(!isSfxEnabled());
        syncChips();
    });
    xrayBtn.addEventListener('click', () => {
        toggleXray();
        syncChips();
    });
    closeBtn.addEventListener('click', closeShell);

    window.addEventListener('sfx:change', syncChips);
    window.addEventListener('xray:change', syncChips);
    window.addEventListener('shell:open', (e) => openShell(e.detail?.cmd || ''));

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = input.value;
        input.value = '';
        runLine(val);
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            closeShell();
        } else if (e.key === 'ArrowUp' && history.length) {
            e.preventDefault();
            histIdx = Math.max(0, histIdx - 1);
            input.value = history[histIdx] || '';
        } else if (e.key === 'ArrowDown' && history.length) {
            e.preventDefault();
            histIdx = Math.min(history.length, histIdx + 1);
            input.value = history[histIdx] || '';
        }
    });

    // Backtick hotkey toggles mini-shell when not typing in an input
    window.addEventListener('keydown', (e) => {
        if (e.key !== '`' || e.metaKey || e.ctrlKey || e.altKey) return;
        if (document.querySelector('dialog[open]')) return;
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
        e.preventDefault();
        if (drawer.hidden) openShell();
        else closeShell();
    });
}
