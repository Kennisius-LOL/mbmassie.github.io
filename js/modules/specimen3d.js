/**
 * REAL-TIME 3D & ANIMATED ASCII LOGO SPECIMEN ENGINE
 * Extrudes the brand 創 glyph (and scroll-linked section kanji) into a 3D beveled volume
 * Modes: ASCII (lit character z-buffer), DITHER (Bayer 4x4), MESH (3D wireframe)
 */
import { playDragDetent, playTick } from './sfx.js';

export const ASCII_RAMP = ' .,:;i1tfLCG08@#';
const BRAILLE_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
const LOGO_GLYPH = '創';

export const BAYER_4X4 = [
    [ 0,  8,  2, 10],
    [12,  4, 14,  6],
    [ 3, 11,  1,  9],
    [15,  7, 13,  5]
];

export function bayerThreshold(x, y) {
    return (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
}

export function sampleAsciiGlyph(lum) {
    const clamped = Math.max(0, Math.min(1, lum));
    return ASCII_RAMP[Math.min(ASCII_RAMP.length - 1, Math.floor(clamped * ASCII_RAMP.length))];
}

export function rotatePoint(x, y, z, rx, ry) {
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const cx = Math.cos(rx), sx = Math.sin(rx);
    return {
        x: x1,
        y: y * cx - z1 * sx,
        z: y * sx + z1 * cx
    };
}

export function projectPoint(x, y, z, width, height, fov = 3.2, camDist = 3.4) {
    const depth = camDist - z;
    if (depth <= 0.1) return null;
    const scale = (Math.min(width, height) * 0.42 * fov) / depth;
    return {
        sx: width * 0.5 + x * scale,
        sy: height * 0.5 - y * scale,
        invZ: 1 / depth,
        scale
    };
}

export function shadeLuminance(nx, ny, nz) {
    const lx = 0.48, ly = 0.58, lz = 0.66;
    const diff = Math.max(0, nx * lx + ny * ly + nz * lz);
    const hx = 0.25, hy = 0.30, hz = 0.92;
    const spec = Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), 12);
    const rim = Math.pow(1 - Math.abs(nz), 2.0) * 0.42;
    return {
        lum: Math.min(1, 0.14 + diff * 0.68 + spec * 0.48 + rim * 0.36),
        accent: spec > 0.34 || rim > 0.30
    };
}

function buildOrbitRing() {
    const orbit = [];
    const oSteps = 64;
    for (let i = 0; i < oSteps; i++) {
        const a = (i / oSteps) * Math.PI * 2;
        orbit.push({ x: Math.cos(a) * 1.18, y: 0, z: Math.sin(a) * 1.18, tick: i % 8 === 0 });
    }
    return orbit;
}

// Marching-squares edge table: cell corners [TL, TR, BR, BL] -> midpoints 0:top, 1:right, 2:bottom, 3:left
const MS_EDGES = [
    [], [[3, 2]], [[2, 1]], [[3, 1]], [[0, 1]], [[3, 0], [2, 1]], [[0, 2]], [[3, 0]],
    [[0, 3]], [[0, 2]], [[0, 1], [3, 2]], [[0, 1]], [[1, 3]], [[1, 2]], [[2, 3]], []
];
const MS_MID = [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]];

/**
 * Extrude a binary/alpha 2D glyph mask into a 3D beveled surface + marching-squares wireframe.
 * mask: Uint8Array of length width * height (non-zero = filled pixel)
 */
export function extrudeGlyphMask(mask, width, height, halfDepth = 0.12) {
    const surface = [];
    const edges = [];
    const at = (x, y) => (x >= 0 && x < width && y >= 0 && y < height && mask[y * width + x] > 0 ? 1 : 0);

    // Tight bounding box so the glyph stays centered and fills the orbital frame
    let minX = width, maxX = -1, minY = height, maxY = -1;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (at(x, y)) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }
    if (maxX < minX) return { surface, edges, orbit: buildOrbitRing() };

    const span = Math.max(maxX - minX + 1, maxY - minY + 1);
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const scale = 1.66 / span;
    const sideSlices = 4;

    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            if (!at(x, y)) continue;
            const wx = (x - cx) * scale;
            const wy = -(y - cy) * scale;

            const l = at(x - 1, y), r = at(x + 1, y);
            const u = at(x, y - 1), d = at(x, y + 1);
            const isEdge = !(l && r && u && d);

            const gx = l - r;
            const gy = d - u;
            const glen = Math.hypot(gx, gy) || 1;
            const bnx = isEdge ? (gx / glen) * 0.45 : 0;
            const bny = isEdge ? (gy / glen) * 0.45 : 0;
            const flen = Math.hypot(bnx, bny, 1);

            surface.push({ x: wx, y: wy, z: halfDepth,  nx: bnx / flen, ny: bny / flen, nz:  1 / flen, side: false });
            surface.push({ x: wx, y: wy, z: -halfDepth, nx: bnx / flen, ny: bny / flen, nz: -1 / flen, side: false });

            if (isEdge) {
                const snx = gx / glen;
                const sny = gy / glen;
                for (let s = 1; s < sideSlices; s++) {
                    const z = -halfDepth + (s / sideSlices) * (halfDepth * 2);
                    surface.push({ x: wx, y: wy, z, nx: snx, ny: sny, nz: 0, side: true });
                }
            }
        }
    }

    // Marching-squares contour extraction for smooth diagonal + orthogonal CAD wireframe
    let ribTick = 0;
    for (let y = minY - 1; y <= maxY; y++) {
        for (let x = minX - 1; x <= maxX; x++) {
            const idx = (at(x, y) << 3) | (at(x + 1, y) << 2) | (at(x + 1, y + 1) << 1) | at(x, y + 1);
            const segs = MS_EDGES[idx];
            for (let k = 0; k < segs.length; k++) {
                const [m0, m1] = segs[k];
                const ax = (x + MS_MID[m0][0] - cx) * scale;
                const ay = -(y + MS_MID[m0][1] - cy) * scale;
                const bx = (x + MS_MID[m1][0] - cx) * scale;
                const by = -(y + MS_MID[m1][1] - cy) * scale;
                edges.push({ a: [ax, ay, halfDepth],  b: [bx, by, halfDepth],  accent: false });
                edges.push({ a: [ax, ay, -halfDepth], b: [bx, by, -halfDepth], accent: false });
                if ((ribTick++ % 5) === 0) {
                    edges.push({ a: [ax, ay, halfDepth], b: [ax, ay, -halfDepth], accent: true });
                }
            }
        }
    }

    return { surface, edges, orbit: buildOrbitRing() };
}

function sampleLogoGlyph(glyph = LOGO_GLYPH, grid = 64) {
    const off = document.createElement('canvas');
    off.width = grid;
    off.height = grid;
    const octx = off.getContext('2d');
    if (!octx) return extrudeGlyphMask(new Uint8Array(grid * grid), grid, grid);

    octx.clearRect(0, 0, grid, grid);
    octx.fillStyle = '#ffffff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = `700 ${Math.round(grid * 0.84)}px "Noto Sans JP", sans-serif`;
    octx.fillText(glyph, grid * 0.5, grid * 0.54);

    const px = octx.getImageData(0, 0, grid, grid).data;
    const mask = new Uint8Array(grid * grid);
    for (let i = 0; i < mask.length; i++) {
        mask[i] = px[i * 4 + 3] > 132 ? 1 : 0;
    }
    return extrudeGlyphMask(mask, grid, grid, 0.12);
}

export function initSpecimen3D() {
    const frames = document.querySelectorAll('.specimen-frame');
    if (!frames.length) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const glyphCache = new Map();
    const getGeo = (glyph = LOGO_GLYPH) => {
        if (!glyphCache.has(glyph)) glyphCache.set(glyph, sampleLogoGlyph(glyph));
        return glyphCache.get(glyph);
    };

    let activeKanji = LOGO_GLYPH;
    let geo = getGeo(activeKanji);
    const refreshers = [];
    const onMorphCallbacks = [];

    // Rebuild cached glyphs once Noto Sans JP finishes loading
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
            glyphCache.clear();
            geo = getGeo(activeKanji);
            refreshers.forEach((fn) => fn());
        });
    }

    const setKanji = (nextKanji) => {
        if (!nextKanji || nextKanji === activeKanji) return;
        activeKanji = nextKanji;
        geo = getGeo(activeKanji);
        onMorphCallbacks.forEach((fn) => fn(activeKanji));
    };

    window.addEventListener('specimen:kanji', (e) => {
        const k = e.detail?.kanji;
        if (k) {
            playTick(740);
            setKanji(k);
        }
    });

    frames.forEach((frame) => {
        const canvas = document.createElement('canvas');
        canvas.className = 'specimen-canvas';
        canvas.setAttribute('tabindex', '0');
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', 'Interactive 3D 創 logo rendered in ASCII, Bayer dither, or wireframe mesh. Drag or use arrow keys to orbit.');

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const ditherRes = 156;
        const ditherCanvas = document.createElement('canvas');
        ditherCanvas.width = ditherRes;
        ditherCanvas.height = ditherRes;
        const ditherCtx = ditherCanvas.getContext('2d');
        const ditherImg = ditherCtx.createImageData(ditherRes, ditherRes);
        const ditherZ = new Float32Array(ditherRes * ditherRes);

        const modes = ['ascii', 'dither', 'mesh'];
        let mode = 'ascii';

        const controls = document.createElement('div');
        controls.className = 'specimen-modes';
        controls.setAttribute('role', 'group');
        controls.setAttribute('aria-label', '3D render mode');

        const buttons = modes.map((m) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'specimen-mode-btn';
            btn.textContent = m.toUpperCase();
            btn.dataset.mode = m;
            btn.setAttribute('aria-pressed', m === mode ? 'true' : 'false');
            btn.addEventListener('click', () => {
                mode = m;
                playTick(m === 'ascii' ? 880 : m === 'dither' ? 760 : 980);
                buttons.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
                render(performance.now());
            });
            controls.appendChild(btn);
            return btn;
        });

        const tlTag = frame.querySelector('.specimen-tag--tl');
        const fallbackImg = frame.querySelector('.hero-art-img');
        if (fallbackImg) fallbackImg.setAttribute('aria-hidden', 'true');

        frame.classList.add('specimen-frame--3d');
        frame.appendChild(canvas);
        frame.appendChild(controls);

        let rx = 0.16, ry = -0.34;
        let vx = 0, vy = 0.0085;
        let dragging = false;
        let lastX = 0, lastY = 0;
        let inView = true;
        let rafId = 0;
        let lastHudAt = 0;
        let hudFrame = 0;

        // Higher-density ASCII grid keeps inner counters of 創 razor-sharp
        const cols = 58;
        const rows = 36;
        const asciiZ = new Float32Array(cols * rows);
        const asciiCh = new Array(cols * rows);
        const asciiAcc = new Uint8Array(cols * rows);

        const syncSize = () => {
            const rect = frame.getBoundingClientRect();
            const size = Math.max(220, Math.round(rect.width));
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
                canvas.width = size * dpr;
                canvas.height = size * dpr;
            }
            return { size, dpr };
        };

        const renderAscii = (w, h, now) => {
            asciiZ.fill(-1);
            asciiCh.fill('');
            asciiAcc.fill(0);

            for (let i = 0; i < geo.surface.length; i++) {
                const pt = geo.surface[i];
                const r = rotatePoint(pt.x, pt.y, pt.z, rx, ry);
                const proj = projectPoint(r.x, r.y, r.z, cols, rows * 1.64, 3.05, 3.35);
                if (!proj) continue;
                const cx = Math.floor(proj.sx);
                const cy = Math.floor(proj.sy / 1.64);
                if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) continue;
                const idx = cy * cols + cx;
                if (proj.invZ > asciiZ[idx]) {
                    const n = rotatePoint(pt.nx, pt.ny, pt.nz, rx, ry);
                    const sh = shadeLuminance(n.x, n.y, n.z);
                    asciiZ[idx] = proj.invZ;
                    asciiCh[idx] = sampleAsciiGlyph(sh.lum);
                    // Extruded side walls glow cinnabar to emphasize 3D depth of 創
                    asciiAcc[idx] = (pt.side || sh.accent) ? 1 : 0;
                }
            }

            const orbAng = -now * 0.00055;
            for (let i = 0; i < geo.orbit.length; i++) {
                const o = geo.orbit[i];
                const r = rotatePoint(o.x, o.y, o.z, rx * 0.55 + 0.38, ry * 0.35 + orbAng);
                const proj = projectPoint(r.x, r.y, r.z, cols, rows * 1.64, 3.05, 3.35);
                if (!proj) continue;
                const cx = Math.floor(proj.sx);
                const cy = Math.floor(proj.sy / 1.64);
                if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) continue;
                const idx = cy * cols + cx;
                if (proj.invZ > asciiZ[idx]) {
                    asciiZ[idx] = proj.invZ;
                    asciiCh[idx] = o.tick ? '+' : '·';
                    asciiAcc[idx] = o.tick ? 1 : 2;
                }
            }

            const pad = w * 0.075;
            const cellW = (w - pad * 2) / cols;
            const cellH = (h - pad * 2) / rows;
            ctx.font = `700 ${Math.max(6, Math.round(cellH * 0.95))}px "Space Mono", ui-monospace, monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            for (let y = 0; y < rows; y++) {
                const py = pad + (y + 0.5) * cellH;
                for (let x = 0; x < cols; x++) {
                    const idx = y * cols + x;
                    const ch = asciiCh[idx];
                    if (!ch || ch === ' ') continue;
                    const acc = asciiAcc[idx];
                    if (acc === 1) ctx.fillStyle = '#ce5e32';
                    else if (acc === 2) ctx.fillStyle = 'rgba(205, 196, 186, 0.34)';
                    else ctx.fillStyle = asciiZ[idx] > 0.295 ? '#cdc4ba' : '#857e76';
                    ctx.fillText(ch, pad + (x + 0.5) * cellW, py);
                }
            }
        };

        const renderDither = (w, h, now) => {
            const data = ditherImg.data;
            data.fill(0);
            ditherZ.fill(-1);

            const stamp = (px, py, invZ, lum, isAccent) => {
                for (let dy = -1; dy <= 1; dy++) {
                    const yy = py + dy;
                    if (yy < 0 || yy >= ditherRes) continue;
                    for (let dx = -1; dx <= 1; dx++) {
                        const xx = px + dx;
                        if (xx < 0 || xx >= ditherRes) continue;
                        const idx = yy * ditherRes + xx;
                        if (invZ > ditherZ[idx]) {
                            ditherZ[idx] = invZ;
                            const on = lum > bayerThreshold(xx, yy);
                            const p4 = idx * 4;
                            if (on) {
                                data[p4]     = isAccent ? 206 : 205;
                                data[p4 + 1] = isAccent ? 94  : 196;
                                data[p4 + 2] = isAccent ? 50  : 186;
                                data[p4 + 3] = 248;
                            } else {
                                data[p4 + 3] = 0;
                            }
                        }
                    }
                }
            };

            for (let i = 0; i < geo.surface.length; i++) {
                const pt = geo.surface[i];
                const r = rotatePoint(pt.x, pt.y, pt.z, rx, ry);
                const proj = projectPoint(r.x, r.y, r.z, ditherRes, ditherRes, 3.05, 3.35);
                if (!proj) continue;
                const n = rotatePoint(pt.nx, pt.ny, pt.nz, rx, ry);
                const sh = shadeLuminance(n.x, n.y, n.z);
                stamp(Math.round(proj.sx), Math.round(proj.sy), proj.invZ, sh.lum, pt.side || sh.accent);
            }

            const orbAng = -now * 0.00055;
            for (let i = 0; i < geo.orbit.length; i++) {
                const o = geo.orbit[i];
                const r = rotatePoint(o.x, o.y, o.z, rx * 0.55 + 0.38, ry * 0.35 + orbAng);
                const proj = projectPoint(r.x, r.y, r.z, ditherRes, ditherRes, 3.05, 3.35);
                if (!proj) continue;
                const px = Math.round(proj.sx), py = Math.round(proj.sy);
                if (px < 0 || px >= ditherRes || py < 0 || py >= ditherRes) continue;
                const idx = py * ditherRes + px;
                if (proj.invZ > ditherZ[idx]) {
                    ditherZ[idx] = proj.invZ;
                    const p4 = idx * 4;
                    data[p4] = 206; data[p4 + 1] = 94; data[p4 + 2] = 50; data[p4 + 3] = o.tick ? 255 : 145;
                }
            }

            ditherCtx.putImageData(ditherImg, 0, 0);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(ditherCanvas, 0, 0, w, h);
        };

        const renderMesh = (w, h, now) => {
            ctx.lineWidth = 1;
            for (let i = 0; i < geo.edges.length; i++) {
                const e = geo.edges[i];
                const ra = rotatePoint(e.a[0], e.a[1], e.a[2], rx, ry);
                const rb = rotatePoint(e.b[0], e.b[1], e.b[2], rx, ry);
                const pa = projectPoint(ra.x, ra.y, ra.z, w, h, 3.05, 3.35);
                const pb = projectPoint(rb.x, rb.y, rb.z, w, h, 3.05, 3.35);
                if (!pa || !pb) continue;
                const alpha = Math.max(0.16, Math.min(0.92, ((ra.z + rb.z) * 0.5 + 1.1) * 0.44));
                ctx.strokeStyle = e.accent
                    ? `rgba(206, 94, 50, ${(alpha * 0.85).toFixed(2)})`
                    : `rgba(205, 196, 186, ${alpha.toFixed(2)})`;
                ctx.beginPath();
                ctx.moveTo(pa.sx, pa.sy);
                ctx.lineTo(pb.sx, pb.sy);
                ctx.stroke();
            }

            const orbAng = -now * 0.00055;
            ctx.beginPath();
            geo.orbit.forEach((o, idx) => {
                const r = rotatePoint(o.x, o.y, o.z, rx * 0.55 + 0.38, ry * 0.35 + orbAng);
                const p = projectPoint(r.x, r.y, r.z, w, h, 3.05, 3.35);
                if (!p) return;
                if (idx === 0) ctx.moveTo(p.sx, p.sy);
                else ctx.lineTo(p.sx, p.sy);
            });
            ctx.closePath();
            ctx.strokeStyle = 'rgba(206, 94, 50, 0.52)';
            ctx.stroke();
        };

        const render = (now) => {
            const t0 = performance.now();
            const { size, dpr } = syncSize();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, size, size);

            if (mode === 'ascii') renderAscii(size, size, now);
            else if (mode === 'dither') renderDither(size, size, now);
            else renderMesh(size, size, now);

            const dt = performance.now() - t0;
            if (now - lastHudAt > 140) {
                lastHudAt = now;
                hudFrame = (hudFrame + 1) % BRAILLE_FRAMES.length;
                const spin = prefersReduced ? '◆' : BRAILLE_FRAMES[hudFrame];
                const msText = `${dt.toFixed(1)}ms`;
                if (tlTag) tlTag.textContent = `${spin} ${activeKanji} // ${msText.toUpperCase()}`;
                const simVital = document.querySelector('[data-vital="sim-ms"]');
                if (simVital) {
                    simVital.textContent = msText;
                    simVital.classList.add('vital__n--live');
                }
            }
        };

        refreshers.push(() => render(performance.now()));
        onMorphCallbacks.push(() => {
            vy = 0.085;
            render(performance.now());
            startLoop();
        });

        const tick = (now) => {
            rafId = 0;
            if (!inView || prefersReduced) return;
            if (!dragging) {
                ry += vy;
                rx += vx;
                vx *= 0.94;
                vy = vy * 0.96 + 0.0085 * 0.04;
            }
            render(now);
            rafId = window.requestAnimationFrame(tick);
        };

        const startLoop = () => {
            if (!prefersReduced && inView && !rafId) {
                rafId = window.requestAnimationFrame(tick);
            }
        };

        canvas.addEventListener('pointerdown', (e) => {
            dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
            canvas.setPointerCapture(e.pointerId);
            frame.classList.add('is-dragging');
        });

        canvas.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            lastX = e.clientX;
            lastY = e.clientY;
            ry += dx * 0.012;
            rx += dy * 0.012;
            vy = dx * 0.006;
            vx = dy * 0.006;
            playDragDetent(Math.hypot(dx, dy));
            if (prefersReduced) render(performance.now());
        });

        const endDrag = () => {
            dragging = false;
            frame.classList.remove('is-dragging');
        };
        canvas.addEventListener('pointerup', endDrag);
        canvas.addEventListener('pointercancel', endDrag);

        canvas.addEventListener('keydown', (e) => {
            const step = 0.14;
            if (e.key === 'ArrowLeft') ry -= step;
            else if (e.key === 'ArrowRight') ry += step;
            else if (e.key === 'ArrowUp') rx -= step;
            else if (e.key === 'ArrowDown') rx += step;
            else return;
            e.preventDefault();
            render(performance.now());
        });

        if ('IntersectionObserver' in window) {
            const obs = new IntersectionObserver((entries) => {
                inView = entries[0].isIntersecting;
                if (inView) {
                    render(performance.now());
                    startLoop();
                } else if (rafId) {
                    window.cancelAnimationFrame(rafId);
                    rafId = 0;
                }
            }, { threshold: 0.02 });
            obs.observe(frame);
        }

        render(performance.now());
        startLoop();
    });

    // Scroll-linked floating 3D ASCII Kanji PIP (only runs when hero scrolls offscreen on desktop)
    const sections = Array.from(document.querySelectorAll('section[id]')).map((sec) => ({
        el: sec,
        kanji: sec.querySelector('.sheet-head__kanji')?.textContent.trim() || LOGO_GLYPH,
        label: sec.getAttribute('aria-label') || sec.id
    }));
    if (sections.length < 2 || !('IntersectionObserver' in window)) return;

    const pip = document.createElement('button');
    pip.type = 'button';
    pip.className = 'kanji-pip';
    pip.hidden = true;
    pip.setAttribute('aria-label', 'Active section 3D kanji monitor — click to open command palette');
    pip.innerHTML = `<canvas class="kanji-pip__canvas" width="128" height="128" aria-hidden="true"></canvas><span class="kanji-pip__tag">創</span>`;
    document.body.appendChild(pip);

    const pipCanvas = pip.querySelector('.kanji-pip__canvas');
    const pipTag = pip.querySelector('.kanji-pip__tag');
    const pipCtx = pipCanvas.getContext('2d');
    if (!pipCtx) return;

    const pCols = 22, pRows = 14;
    const pZ = new Float32Array(pCols * pRows);
    const pCh = new Array(pCols * pRows);
    const pAcc = new Uint8Array(pCols * pRows);
    let pipKanji = LOGO_GLYPH;
    let pipGeo = getGeo(pipKanji);
    let pipVisible = false;
    let pipRaf = 0;
    let pipRy = -0.3;
    let pipVy = 0.014;

    const renderPip = () => {
        const w = 128, h = 128;
        pipCtx.clearRect(0, 0, w, h);
        pZ.fill(-1);
        pCh.fill('');
        pAcc.fill(0);

        for (let i = 0; i < pipGeo.surface.length; i += 2) {
            const pt = pipGeo.surface[i];
            const r = rotatePoint(pt.x, pt.y, pt.z, 0.14, pipRy);
            const proj = projectPoint(r.x, r.y, r.z, pCols, pRows * 1.62, 3.0, 3.35);
            if (!proj) continue;
            const cx = Math.floor(proj.sx);
            const cy = Math.floor(proj.sy / 1.62);
            if (cx < 0 || cx >= pCols || cy < 0 || cy >= pRows) continue;
            const idx = cy * pCols + cx;
            if (proj.invZ > pZ[idx]) {
                const n = rotatePoint(pt.nx, pt.ny, pt.nz, 0.14, pipRy);
                const sh = shadeLuminance(n.x, n.y, n.z);
                pZ[idx] = proj.invZ;
                pCh[idx] = sampleAsciiGlyph(sh.lum);
                pAcc[idx] = (pt.side || sh.accent) ? 1 : 0;
            }
        }

        const pad = 8;
        const cw = (w - pad * 2) / pCols;
        const chH = (h - pad * 2) / pRows;
        pipCtx.font = `700 ${Math.round(chH * 0.96)}px "Space Mono", ui-monospace, monospace`;
        pipCtx.textAlign = 'center';
        pipCtx.textBaseline = 'middle';
        for (let y = 0; y < pRows; y++) {
            const py = pad + (y + 0.5) * chH;
            for (let x = 0; x < pCols; x++) {
                const idx = y * pCols + x;
                const ch = pCh[idx];
                if (!ch || ch === ' ') continue;
                pipCtx.fillStyle = pAcc[idx] ? '#ce5e32' : '#cdc4ba';
                pipCtx.fillText(ch, pad + (x + 0.5) * cw, py);
            }
        }
    };

    const pipTick = () => {
        pipRaf = 0;
        if (!pipVisible || prefersReduced) return;
        pipRy += pipVy;
        pipVy = pipVy * 0.94 + 0.014 * 0.06;
        renderPip();
        pipRaf = window.requestAnimationFrame(pipTick);
    };

    const syncPipLoop = () => {
        if (pipVisible) {
            renderPip();
            if (!prefersReduced && !pipRaf) pipRaf = window.requestAnimationFrame(pipTick);
        } else if (pipRaf) {
            window.cancelAnimationFrame(pipRaf);
            pipRaf = 0;
        }
    };

    refreshers.push(() => {
        pipGeo = getGeo(pipKanji);
        if (pipVisible) renderPip();
    });

    pip.addEventListener('click', () => {
        playTick(840);
        document.querySelector('.cmdk-trigger')?.click();
    });

    // Show PIP only when hero specimen has scrolled offscreen
    const heroFrame = frames[0];
    const heroObs = new IntersectionObserver((entries) => {
        const heroShown = entries[0].isIntersecting;
        pipVisible = !heroShown && window.innerWidth >= 960;
        pip.hidden = !pipVisible;
        syncPipLoop();
    }, { threshold: 0.05 });
    heroObs.observe(heroFrame);

    // Morph PIP kanji as sections enter viewport
    const secObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const match = sections.find((s) => s.el === entry.target);
            if (!match || match.kanji === pipKanji) return;
            pipKanji = match.kanji;
            pipGeo = getGeo(pipKanji);
            pipTag.textContent = pipKanji;
            pipVy = 0.095;
            if (pipVisible) renderPip();
        });
    }, { rootMargin: '-30% 0px -55% 0px', threshold: 0 });
    sections.forEach((s) => secObs.observe(s.el));
}
