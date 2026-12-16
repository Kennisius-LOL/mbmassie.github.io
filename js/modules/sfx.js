/**
 * PROCEDURAL HARDWARE MICRO-SYNTH (Opt-in Web Audio API, 0 KB assets)
 * Subtle tactile clicks and resonant detents for instrument-like UI feedback
 */

let audioCtx = null;
let enabled = false;
let lastDragAt = 0;

function ensureCtx() {
    if (!enabled) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
}

export function isSfxEnabled() {
    return enabled;
}

export function setSfxEnabled(next) {
    enabled = Boolean(next);
    if (enabled) {
        ensureCtx();
        playSwitch(true);
    }
    window.dispatchEvent(new CustomEvent('sfx:change', { detail: { enabled } }));
    return enabled;
}

export function toggleSfx() {
    return setSfxEnabled(!enabled);
}

export function playTick(freq = 860, gainPeak = 0.032) {
    const ctx = ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.018);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.024);
}

export function playSwitch(up = true) {
    const ctx = ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(up ? 580 : 760, now);
    osc.frequency.exponentialRampToValueAtTime(up ? 1040 : 420, now + 0.028);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.038, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.038);
}

export function playDragDetent(speed = 1) {
    const now = performance.now();
    if (!enabled || now - lastDragAt < 55) return;
    lastDragAt = now;
    const freq = Math.min(1280, Math.max(320, 420 + Math.abs(speed) * 28));
    playTick(freq, 0.018);
}

export function initSfx() {
    // Opt-in only; stays off until toggled via ⌘K, mini-shell, or specimen HUD
    enabled = false;
}
