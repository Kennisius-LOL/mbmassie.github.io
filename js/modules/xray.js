/**
 * X-RAY BLUEPRINT CAD INSPECTOR (Hotkey: X, ⌘K, or shell `xray`)
 * Proves zero-bloat DOM budget, 8pt spacing grid, and real computed geometry live
 */
import { playSwitch } from './sfx.js';

let active = false;
let hud = null;
let rafId = 0;
let frames = 0;
let fpsLast = 0;
let currentFps = 60;
let hoveredLabel = 'HOVER ELEMENT TO INSPECT';

export function isXrayActive() {
    return active;
}

function formatTarget(el) {
    if (!el || el === document.documentElement || el === document.body) return 'BODY';
    const rect = el.getBoundingClientRect();
    const tag = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : '';
    const cls = typeof el.className === 'string' && el.className.trim()
        ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : '';
    return `${tag}${id || cls} · ${Math.round(rect.width)}×${Math.round(rect.height)}px`;
}

function updateHud() {
    if (!hud) return;
    const domEl = hud.querySelector('[data-xray="dom"]');
    const vpEl = hud.querySelector('[data-xray="vp"]');
    const fpsEl = hud.querySelector('[data-xray="fps"]');
    const targetEl = hud.querySelector('[data-xray="target"]');
    if (domEl) domEl.textContent = `${document.getElementsByTagName('*').length} NODES`;
    if (vpEl) vpEl.textContent = `${window.innerWidth}×${window.innerHeight}`;
    if (fpsEl) fpsEl.textContent = `${currentFps} FPS`;
    if (targetEl) targetEl.textContent = hoveredLabel;
}

function fpsLoop(now) {
    if (!active) {
        rafId = 0;
        return;
    }
    frames += 1;
    if (now - fpsLast >= 500) {
        currentFps = Math.round((frames * 1000) / (now - fpsLast));
        frames = 0;
        fpsLast = now;
        updateHud();
    }
    rafId = window.requestAnimationFrame(fpsLoop);
}

function ensureHud() {
    if (hud) return hud;
    hud = document.createElement('aside');
    hud.className = 'xray-hud';
    hud.setAttribute('aria-label', 'X-Ray CAD Blueprint Telemetry');
    hud.hidden = true;
    hud.innerHTML = `
        <div class="xray-hud__row">
            <span class="xray-hud__badge">X-RAY // CAD</span>
            <span class="xray-hud__stat" data-xray="dom">0 NODES</span>
            <span class="xray-hud__stat" data-xray="vp">0×0</span>
            <span class="xray-hud__stat xray-hud__fps" data-xray="fps">60 FPS</span>
            <button type="button" class="xray-hud__close" aria-label="Exit X-Ray mode">ESC ×</button>
        </div>
        <div class="xray-hud__target" data-xray="target">HOVER ELEMENT TO INSPECT</div>
    `;
    hud.querySelector('.xray-hud__close').addEventListener('click', () => toggleXray(false));
    document.body.appendChild(hud);
    return hud;
}

export function toggleXray(force) {
    const next = typeof force === 'boolean' ? force : !active;
    if (next === active) return active;
    active = next;
    document.documentElement.classList.toggle('xray-mode', active);
    const el = ensureHud();
    el.hidden = !active;
    playSwitch(active);

    if (active) {
        frames = 0;
        fpsLast = performance.now();
        hoveredLabel = 'HOVER ELEMENT TO INSPECT';
        updateHud();
        rafId = window.requestAnimationFrame(fpsLoop);
    } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
    }
    window.dispatchEvent(new CustomEvent('xray:change', { detail: { active } }));
    return active;
}

export function initXray() {
    window.addEventListener('pointermove', (e) => {
        if (!active) return;
        const target = document.elementFromPoint(e.clientX, e.clientY);
        if (!target || target.closest('.xray-hud')) return;
        const label = formatTarget(target);
        if (label !== hoveredLabel) {
            hoveredLabel = label;
            const targetEl = hud?.querySelector('[data-xray="target"]');
            if (targetEl) targetEl.textContent = hoveredLabel;
        }
    }, { passive: true });

    window.addEventListener('resize', () => {
        if (active) updateHud();
    }, { passive: true });

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && active && !document.querySelector('dialog[open]')) {
            toggleXray(false);
            return;
        }
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (document.querySelector('dialog[open]')) return;
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
        if (e.key === 'x' || e.key === 'X') {
            e.preventDefault();
            toggleXray();
        }
    });
}
