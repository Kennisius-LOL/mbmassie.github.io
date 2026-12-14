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

document.addEventListener('DOMContentLoaded', () => {
    initScrollReveal();
    initNavigation();
    initContactForm();
    initCliBox();
    initKeyNav();
    initFaqAccordion();
    initMotion();
    initScopeEstimator();
    initBuildSandbox();
});
