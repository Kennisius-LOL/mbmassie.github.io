import assert from 'node:assert/strict';
import {
    ASCII_RAMP,
    bayerThreshold,
    extrudeGlyphMask,
    projectPoint,
    rotatePoint,
    sampleAsciiGlyph,
    shadeLuminance
} from '../js/modules/specimen3d.js';
import { filterCommands } from '../js/modules/cmdk.js';
import { execShellCommand, runMicroBenchmark } from '../js/modules/shell.js';

// Rotation preserves vector length
const p = rotatePoint(1, 0.5, -0.25, 0.7, 1.3);
assert.ok(Math.abs(Math.hypot(p.x, p.y, p.z) - Math.hypot(1, 0.5, -0.25)) < 1e-9);

// Perspective projection centers origin and culls behind-camera points
const center = projectPoint(0, 0, 0, 400, 400);
assert.equal(center.sx, 200);
assert.equal(center.sy, 200);
assert.equal(projectPoint(0, 0, 4, 400, 400, 3.2, 3.4), null);

// ASCII ramp clamps out-of-range luminance
assert.equal(sampleAsciiGlyph(-1), ASCII_RAMP[0]);
assert.equal(sampleAsciiGlyph(2), ASCII_RAMP[ASCII_RAMP.length - 1]);

// Bayer 4x4 thresholds stay strictly inside (0, 1) and cover 16 distinct levels
const seen = new Set();
for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
        const t = bayerThreshold(x, y);
        assert.ok(t > 0 && t < 1);
        seen.add(t);
    }
}
assert.equal(seen.size, 16);

// Shading returns bounded luminance
const lit = shadeLuminance(0.48, 0.58, 0.66);
assert.ok(lit.lum > 0.7 && lit.lum <= 1);
const dark = shadeLuminance(-0.48, -0.58, -0.66);
assert.ok(dark.lum >= 0 && dark.lum < lit.lum);

// Glyph extrusion builds front/back faces, side walls, wireframe edges, and handles empty mask
const empty = extrudeGlyphMask(new Uint8Array(16), 4, 4);
assert.equal(empty.surface.length, 0);

const mask = new Uint8Array(25);
for (let y = 1; y <= 3; y++) {
    for (let x = 1; x <= 3; x++) mask[y * 5 + x] = 1;
}
const mesh = extrudeGlyphMask(mask, 5, 5, 0.16);
assert.ok(mesh.surface.some((pt) => pt.z === 0.16 && !pt.side));
assert.ok(mesh.surface.some((pt) => pt.z === -0.16 && !pt.side));
assert.ok(mesh.surface.some((pt) => pt.side && Math.abs(pt.z) < 0.16));
assert.ok(mesh.edges.length > 0);
assert.equal(mesh.orbit.length, 64);

// Command palette multi-term case-insensitive filtering
const sampleCmds = [
    { id: '1', group: '3D 創', label: 'Switch 3D logo to MESH', keywords: 'wireframe' },
    { id: '2', group: 'JUMP', label: 'Selected Builds', keywords: '#builds' },
    { id: '3', group: 'CLI', label: 'Copy SteamForge git clone', keywords: 'repo' }
];
assert.equal(filterCommands(sampleCmds, '').length, 3);
assert.deepEqual(filterCommands(sampleCmds, 'mesh wireframe').map((c) => c.id), ['1']);
assert.deepEqual(filterCommands(sampleCmds, 'cli git').map((c) => c.id), ['3']);
assert.equal(filterCommands(sampleCmds, 'nonexistent').length, 0);

// Mini-shell command interpreter & live micro-benchmark
assert.ok(execShellCommand('help').lines.some((l) => l.includes('bench')));
assert.ok(execShellCommand('ls').lines.some((l) => l.includes('steamforge/')));
assert.ok(execShellCommand('cat ext').lines[0].includes('EXT'));
assert.ok(execShellCommand('cat nope').lines[0].includes('unknown target'));
let setModeVal = '';
assert.ok(execShellCommand('mode dither', { setMode: (m) => { setModeVal = m; } }).lines[0].includes('DITHER'));
assert.equal(setModeVal, 'dither');
let setKanjiVal = '';
execShellCommand('kanji 解', { setKanji: (k) => { setKanjiVal = k; } });
assert.equal(setKanjiVal, '解');
assert.equal(execShellCommand('clear').clear, true);
assert.equal(execShellCommand('exit').close, true);
assert.ok(execShellCommand('boguscmd').lines[0].includes('command not found'));

const bench = runMicroBenchmark(1000);
assert.equal(bench.iterations, 1000);
assert.ok(bench.ms > 0 && bench.opsPerSec > 0);

console.log('specimen3d + cmdk + shell self-check passed');
