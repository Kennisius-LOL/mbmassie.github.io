/**
 * INTERACTIVE BUILD PROOF SANDBOX (INDEX & DOSSIER)
 * Accessible ARIA tablist + deterministic simulation outputs for EXT, Cadence & Bill-Grid
 */
import { playTick } from './sfx.js';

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

    const outputs = {
        ext: {
            el: document.getElementById('sandbox-ext-out'),
            cmds: {
                ledger: [
                    '$ ext workbench --view=ledger --privacy=localStorage',
                    '[vault] 0 external requests · Android API 24+ ES6 strict mode',
                    'DATE         CATEGORY      FLOW            RUNNING BAL',
                    '2026-12-14   Contract      +18,500,000     54,200,000 IDR',
                    '2026-12-12   Infra/VPS       -420,000      35,700,000 IDR',
                    '2026-12-10   Tax Reserve    -2,775,000     36,120,000 IDR'
                ].join('\n'),
                ratios: [
                    '$ ext budget --operating-ratios --canvas=hidpi',
                    '├── Savings Rate           62.4%   [TARGET >= 40%]',
                    '├── Fixed Burn Ratio       21.8%   [LOW OVERHEAD]',
                    '├── Tax Reserve Coverage   100.0%  [LOCKED]',
                    '└── Survival Runway        14.6 mo [VERIFIED]'
                ].join('\n'),
                forecast: [
                    '$ ext forecast --horizon=1Y,3Y,5Y,10Y --cagr=8%',
                    'HORIZON   BASELINE       COMPOUNDED (8%)   DELTA',
                    '1Y        276.0M IDR     298.1M IDR        +22.1M',
                    '3Y        828.0M IDR     968.9M IDR        +140.9M',
                    '5Y        1.38B IDR      1.78B IDR         +402.4M',
                    '10Y       2.76B IDR      4.42B IDR         +1.66B'
                ].join('\n')
            }
        },
        cadence: {
            el: document.getElementById('sandbox-cadence-out'),
            cmds: {
                radar: [
                    'CADENCE // MORNING RADAR & DANGER ZONE QUEUE',
                    'MONTHLY BURN: $184.50/mo   ANNUAL RUN RATE: $2,214.00/yr',
                    '[TRIAL]  Cloudflare Workers Paid  · cutoff in 2d  (lead: 3d)',
                    '[DUE]    Domain Renewal (.io)     · due in 4d     (anchor: 18)',
                    '[OK]     Scoped undo token armed  · Service Worker offline ready'
                ].join('\n'),
                anchor: [
                    '$ cadence recurrence --anchor=31 --interval=1M',
                    '[cycle 01] 2026-01-31  (anchor: 31)',
                    '[cycle 02] 2026-02-28  (snapped to month-end, drift=0)',
                    '[cycle 03] 2026-03-31  (restored to anchor 31)',
                    '[fx-math]  integer minor-units (IDR/JPY/KRW zero-decimal safe)'
                ].join('\n'),
                export: [
                    '$ cadence export --format=ics,csv,json',
                    '[ics]  cadence-alerts.ics  (12 VEVENT + VALARM -P3D triggers)',
                    '[csv]  cadence-ledger.csv  (UTF-8 · formula-escaped)',
                    '[json] cadence-vault.json  (schema v2 · validated restore ready)'
                ].join('\n')
            }
        },
        billgrid: {
            el: document.getElementById('sandbox-billgrid-out'),
            cmds: {
                lifecycle: [
                    'BILL-GRID // DOCUMENT STATE MACHINE',
                    '[QTN-2026-014] Draft -> Sent -> Accepted (1-click convert)',
                    '   └── [INV-2026-014] Issued -> Paid -> [RCP-2026-014] Auto-Generated',
                    '[PRINT] @media print A4 layout locked · 0 CDN requests'
                ].join('\n'),
                tax: [
                    '$ billgrid calc --currency=IDR --ppn=11% --pph23=2%',
                    'Gross Subtotal       25,000,000 IDR  (minor units: 25000000)',
                    '+ Output VAT (PPN)   +2,750,000 IDR',
                    '- WHT (PPh 23)         -500,000 IDR  (cert tracked)',
                    '= Net Receivable     27,250,000 IDR  [0 FLOAT DRIFT]'
                ].join('\n'),
                vault: [
                    '$ billgrid vault --encrypt --pbkdf2 --aes-256-gcm',
                    '[kdf]     PBKDF2-HMAC-SHA256 (310,000 iterations)',
                    '[cipher]  AES-256-GCM authenticated payload',
                    '[assets]  Signatures & QRIS PNGs compressed (< 50 KB)',
                    '[output]  billgrid-backup-2026-12-14.enc.json [READY]'
                ].join('\n')
            }
        }
    };

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const activeStreams = new WeakMap();

    const streamOutput = (el, text) => {
        const prevTimer = activeStreams.get(el);
        if (prevTimer) window.cancelAnimationFrame(prevTimer);

        if (prefersReduced) {
            el.textContent = text;
            return;
        }

        const lines = text.split('\n');
        const totalFrames = Math.max(8, lines.length * 3);
        let frame = 0;

        const step = () => {
            frame += 1;
            const visibleCount = Math.min(lines.length, Math.ceil((frame / totalFrames) * lines.length));
            if (frame < totalFrames) {
                el.textContent = `${lines.slice(0, visibleCount).join('\n')} ▌`;
                activeStreams.set(el, window.requestAnimationFrame(step));
            } else {
                el.textContent = text;
                activeStreams.delete(el);
            }
        };
        activeStreams.set(el, window.requestAnimationFrame(step));
    };

    const cmdButtons = Array.from(root.querySelectorAll('[data-sandbox-group][data-sandbox-cmd]'));
    cmdButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const group = btn.getAttribute('data-sandbox-group');
            const cmd = btn.getAttribute('data-sandbox-cmd');
            const bucket = outputs[group];
            if (!bucket || !bucket.el || !bucket.cmds[cmd]) return;

            streamOutput(bucket.el, bucket.cmds[cmd]);
            playTick(840);
            cmdButtons
                .filter((b) => b.getAttribute('data-sandbox-group') === group)
                .forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        });
    });
}
