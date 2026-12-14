/**
 * INTERACTIVE BUILD PROOF SANDBOX (DOSSIER PAGE)
 * Accessible ARIA tablist + deterministic terminal simulation outputs
 */
export function initBuildSandbox() {
    const root = document.getElementById('build-sandbox');
    if (!root) return;

    const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
    const panels = Array.from(root.querySelectorAll('[role="tabpanel"]'));

    const activateTab = (targetTab, focusTab = false) => {
        tabs.forEach((tab) => {
            const isSelected = tab === targetTab;
            tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
            tab.setAttribute('tabindex', isSelected ? '0' : '-1');
        });

        const targetPanelId = targetTab.getAttribute('aria-controls');
        panels.forEach((panel) => {
            panel.hidden = panel.id !== targetPanelId;
        });

        if (focusTab) targetTab.focus();
    };

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => activateTab(tab, false));
        tab.addEventListener('keydown', (e) => {
            let nextIdx = -1;
            if (e.key === 'ArrowRight') nextIdx = (index + 1) % tabs.length;
            else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + tabs.length) % tabs.length;
            else if (e.key === 'Home') nextIdx = 0;
            else if (e.key === 'End') nextIdx = tabs.length - 1;

            if (nextIdx !== -1) {
                e.preventDefault();
                activateTab(tabs[nextIdx], true);
            }
        });
    });

    const cliOut = document.getElementById('sandbox-cli-out');
    const cliResponses = {
        help: '$ steamforge --help\nUsage: steamforge <command> [options]\n\nCommands:\n  inspect   Resolve dependency & module graph\n  bench     Run deterministic async I/O benchmark',
        inspect: '$ steamforge inspect --tree --deterministic\n[ok] manifest resolved in 14.2ms (0 external telemetry)\n├── core/stream-bus.mjs      (1.8 KB · 100% cov)\n├── core/pipeline-runner.mjs (2.4 KB · 100% cov)\n└── bin/steamforge.mjs       (0.9 KB · ESM)\n[status] deterministic stdout verified · exit 0',
        bench: '$ steamforge bench --async --iterations=1000\n[run] 1,000 async stream transforms...\n[p50] 11.2ms | [p95] 18.7ms | [p99] 24.1ms\n[mem] 14.8 MB RSS · zero external runtime bloat'
    };

    const cliButtons = Array.from(root.querySelectorAll('[data-cli-cmd]'));
    cliButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-cli-cmd');
            if (!cliOut || !cliResponses[key]) return;
            cliOut.textContent = cliResponses[key];
            cliButtons.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        });
    });

    const vosOut = document.getElementById('sandbox-vos-out');
    const vosResponses = {
        proc: 'PID   STATE     FRAME    MODULE\n001   RUNNING   11.4ms   wm-compositor.js\n002   RUNNING   02.1ms   vfs-memory-bus.js\n003   IDLE      00.4ms   microtask-scheduler.js\n[telemetry] 60fps locked · 0 framework dependencies',
        vfs: 'MOUNT       PERMS   SIZE     NODES\n/sys/bin    r-x     42 KB    12\n/usr/home   rwx     128 KB   34\n/dev/dom    rw-     8 KB     4\n[vfs] virtual file system registry mounted cleanly',
        frame: 'FRAME BUDGET // TARGET 16.6ms (60FPS)\n├── pointer-bus      0.6ms\n├── microtask-sched  0.9ms\n├── dom-compositor   3.2ms\n└── headroom        11.9ms  [PASS]'
    };

    const vosButtons = Array.from(root.querySelectorAll('[data-vos-cmd]'));
    vosButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-vos-cmd');
            if (!vosOut || !vosResponses[key]) return;
            vosOut.textContent = vosResponses[key];
            vosButtons.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        });
    });
}
