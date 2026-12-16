/**
 * MAIN JAVASCRIPT ENTRYPOINT
 * Modular architectural orchestrator
 */
import { initScrollReveal }   from './modules/reveal.js';
import { initNavigation }     from './modules/navigation.js';
import { initContactForm }    from './modules/contact.js';
import { initCliBox }         from './modules/cli.js';
import { initKeyNav }         from './modules/keynav.js';
import { initFaqAccordion }   from './modules/faq.js';
import { initMotion }         from './modules/motion.js';
import { initScopeEstimator } from './modules/estimator.js';
import { initBuildSandbox }   from './modules/sandbox.js';
import { initSpecimen3D }     from './modules/specimen3d.js';
import { initCommandPalette } from './modules/cmdk.js';
import { initSfx }            from './modules/sfx.js';
import { initXray }           from './modules/xray.js';
import { initMiniShell }      from './modules/shell.js';

document.addEventListener('DOMContentLoaded', () => {
    initSfx();
    initScrollReveal();
    initNavigation();
    initContactForm();
    initCliBox();
    initKeyNav();
    initFaqAccordion();
    initSpecimen3D();
    initCommandPalette();
    initXray();
    initMiniShell();
    initMotion();
    initScopeEstimator();
    initBuildSandbox();
});
