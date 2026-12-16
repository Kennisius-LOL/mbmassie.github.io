/**
 * COMMAND PALETTE (Native <dialog>, Zero Dependencies)
 * Keyboard-first navigation, 3D 創 mode control, shell, X-Ray CAD, and SFX
 */
import { isSfxEnabled, playTick, toggleSfx } from './sfx.js';
import { isXrayActive, toggleXray } from './xray.js';

export function filterCommands(commands, query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((cmd) => {
        const hay = `${cmd.group} ${cmd.label} ${cmd.keywords || ''}`.toLowerCase();
        return q.split(/\s+/).every((term) => hay.includes(term));
    });
}

function collectCommands() {
    const commands = [];
    const onDossier = /dossier\.html/i.test(window.location.pathname);

    // 3D Specimen mode switches (mode-specific keywords so filtering narrows accurately)
    const modeKeywords = {
        ascii: '3d text characters logo render ascii',
        dither: '3d bayer halftone retro logo render dither',
        mesh: '3d wireframe cad outline logo render mesh'
    };
    ['ascii', 'dither', 'mesh'].forEach((mode) => {
        const btn = document.querySelector(`.specimen-mode-btn[data-mode="${mode}"]`);
        if (btn) {
            commands.push({
                id: `mode-${mode}`,
                group: '3D 創',
                label: `Switch 3D logo to ${mode.toUpperCase()}`,
                hint: mode.toUpperCase(),
                keywords: modeKeywords[mode],
                run: () => {
                    btn.click();
                    document.getElementById('home')?.scrollIntoView({ behavior: 'smooth' });
                }
            });
        }
    });

    // Current page sections from nav/HUD ticks
    document.querySelectorAll('#hud-nav .hud-tick').forEach((link) => {
        const href = link.getAttribute('href');
        const title = link.getAttribute('title') || link.getAttribute('aria-label');
        if (!href || !title) return;
        commands.push({
            id: `sec-${href.slice(1)}`,
            group: 'JUMP',
            label: title,
            hint: href,
            keywords: `section goto ${href} ${title}`,
            run: () => {
                document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    // System Lab & Instrument Controls
    commands.push({
        id: 'open-shell',
        group: 'CLI',
        label: 'Open Interactive Mini-Shell',
        hint: '`',
        keywords: 'shell terminal console cli prompt run commands',
        run: () => window.dispatchEvent(new CustomEvent('shell:open'))
    });

    commands.push({
        id: 'run-bench',
        group: 'BENCH',
        label: 'Run Live 100k-Op 3D Micro-Benchmark',
        hint: '$ bench',
        keywords: 'benchmark speed fps performance latency 3d test',
        run: () => window.dispatchEvent(new CustomEvent('shell:open', { detail: { cmd: 'bench' } }))
    });

    commands.push({
        id: 'toggle-xray',
        group: 'CAD',
        label: `${isXrayActive() ? 'Disable' : 'Enable'} X-Ray Blueprint Inspector`,
        hint: 'X',
        keywords: 'xray blueprint cad grid inspector dom nodes wireframe',
        run: () => toggleXray()
    });

    commands.push({
        id: 'toggle-sfx',
        group: 'AUDIO',
        label: `Turn Hardware Micro-Synth ${isSfxEnabled() ? 'OFF' : 'ON'}`,
        hint: isSfxEnabled() ? 'ON' : 'OFF',
        keywords: 'sfx audio sound synth click hardware mute',
        run: () => toggleSfx()
    });

    // Copy CLI clone command
    const cliBox = document.getElementById('cli-copy');
    if (cliBox) {
        commands.push({
            id: 'copy-cli',
            group: 'CLI',
            label: 'Copy SteamForge git clone command',
            hint: '$ git',
            keywords: 'clone copy steamforge repo terminal',
            run: () => cliBox.click()
        });
    }

    // Cross-page navigation (morphs via native @view-transition)
    commands.push({
        id: 'swap-page',
        group: 'PAGE',
        label: onDossier ? 'Open Services Landing' : 'Open Full CV Dossier',
        hint: onDossier ? 'index.html' : 'dossier.html',
        keywords: 'cv resume dossier services landing page',
        run: () => {
            window.location.href = onDossier ? 'index.html' : 'dossier.html';
        }
    });

    commands.push({
        id: 'open-github',
        group: 'EXT',
        label: 'Open GitHub Repositories',
        hint: '↗',
        keywords: 'github code source repositories',
        run: () => window.open('https://github.com/mackenziebirlymassie-lang', '_blank', 'noopener,noreferrer')
    });

    return commands;
}

export function initCommandPalette() {
    const actions = document.querySelector('.hdr-actions');
    if (!actions || typeof HTMLDialogElement === 'undefined') return;

    const isMac = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
    const shortcutLabel = isMac ? '⌘K' : '^K';

    // Header trigger button
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'cmdk-trigger';
    trigger.setAttribute('aria-label', 'Open command palette');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.innerHTML = `<span>CMD</span><kbd>${shortcutLabel}</kbd>`;
    actions.insertBefore(trigger, actions.firstChild);

    // Native <dialog> overlay
    const dialog = document.createElement('dialog');
    dialog.className = 'cmdk-dialog';
    dialog.setAttribute('aria-label', 'Command Palette');
    dialog.innerHTML = `
        <div class="cmdk-head">
            <span class="cmdk-prompt" aria-hidden="true">$</span>
            <input type="text" class="cmdk-input" placeholder="Jump to section, switch 3D mode, copy CLI..." autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-autocomplete="list">
            <button type="button" class="cmdk-esc" aria-label="Close command palette">ESC</button>
        </div>
        <ul class="cmdk-list" id="cmdk-list" role="listbox"></ul>
        <div class="cmdk-foot">
            <span>↑↓ Navigate · ↵ Run</span>
            <span>ESC Close</span>
        </div>
    `;
    document.body.appendChild(dialog);

    const input = dialog.querySelector('.cmdk-input');
    const list = dialog.querySelector('.cmdk-list');
    const escBtn = dialog.querySelector('.cmdk-esc');

    let allCommands = [];
    let filtered = [];
    let activeIdx = 0;

    const renderList = () => {
        list.innerHTML = '';
        if (!filtered.length) {
            const empty = document.createElement('li');
            empty.className = 'cmdk-empty';
            empty.textContent = 'No matching commands.';
            list.appendChild(empty);
            input.removeAttribute('aria-activedescendant');
            return;
        }
        activeIdx = Math.max(0, Math.min(activeIdx, filtered.length - 1));
        filtered.forEach((cmd, idx) => {
            const li = document.createElement('li');
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = `cmdk-opt-${cmd.id}`;
            btn.className = 'cmdk-item';
            btn.setAttribute('role', 'option');
            btn.setAttribute('aria-selected', idx === activeIdx ? 'true' : 'false');
            btn.innerHTML = `
                <span class="cmdk-item__main">
                    <span class="cmdk-item__group">${cmd.group}</span>
                    <span class="cmdk-item__label">${cmd.label}</span>
                </span>
                <span class="cmdk-item__hint">${cmd.hint || ''}</span>
            `;
            btn.addEventListener('click', () => execute(idx));
            btn.addEventListener('pointerenter', () => {
                if (activeIdx !== idx) {
                    activeIdx = idx;
                    syncSelection();
                }
            });
            li.appendChild(btn);
            list.appendChild(li);
        });
        syncSelection();
    };

    const syncSelection = () => {
        const opts = list.querySelectorAll('.cmdk-item');
        opts.forEach((opt, i) => {
            const selected = i === activeIdx;
            opt.setAttribute('aria-selected', selected ? 'true' : 'false');
            if (selected) {
                input.setAttribute('aria-activedescendant', opt.id);
                opt.scrollIntoView({ block: 'nearest' });
            }
        });
    };

    const execute = (idx) => {
        const cmd = filtered[idx];
        playTick(960);
        input.blur();
        // Defer close past the current Enter keypress cycle so restored focus on trigger cannot reopen the dialog
        window.setTimeout(() => {
            dialog.close();
            if (cmd) cmd.run();
        }, 0);
    };

    const open = () => {
        playTick(780);
        allCommands = collectCommands();
        input.value = '';
        filtered = allCommands;
        activeIdx = 0;
        renderList();
        if (!dialog.open) dialog.showModal();
        input.focus();
    };

    trigger.addEventListener('click', open);
    escBtn.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
        if (e.target === dialog) dialog.close();
    });

    input.addEventListener('input', () => {
        filtered = filterCommands(allCommands, input.value);
        activeIdx = 0;
        renderList();
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (filtered.length) {
                activeIdx = (activeIdx + 1) % filtered.length;
                syncSelection();
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (filtered.length) {
                activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
                syncSelection();
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            if (filtered.length) execute(activeIdx);
        }
    });

    window.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (dialog.open) dialog.close();
            else open();
        }
    });
}
