/**
 * ARCHITECTURAL MOTION & MICRO-INTERACTIONS
 * - Pauses looping ambient animations off-screen
 * - Fine-pointer radial blueprint spotlight (--mx, --my)
 * - Subtle hero specimen parallax gated by fine pointer & reduced motion
 */
export function initMotion() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // 1. Pause off-screen looping animations to conserve GPU cycles
    const ambientNodes = document.querySelectorAll('.hero-halo, .specimen-reticle, .hero-live');
    if (ambientNodes.length && 'IntersectionObserver' in window) {
        const loopObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                entry.target.classList.toggle('is-paused', !entry.isIntersecting);
            });
        }, { threshold: 0.01 });

        ambientNodes.forEach((node) => loopObserver.observe(node));
    }

    if (!finePointer) return;

    // 2. Ambient viewport cursor aurora (fine pointer + full motion, rAF-throttled)
    if (!prefersReduced) {
        let bgRaf = 0;
        let bgX = 0;
        let bgY = 0;
        window.addEventListener('pointermove', (e) => {
            bgX = e.clientX;
            bgY = e.clientY;
            if (!bgRaf) {
                bgRaf = window.requestAnimationFrame(() => {
                    bgRaf = 0;
                    document.body.style.setProperty('--bg-x', `${bgX.toFixed(0)}px`);
                    document.body.style.setProperty('--bg-y', `${bgY.toFixed(0)}px`);
                });
            }
        }, { passive: true });
    }

    // 3. Blueprint Card radial spotlight (fine pointer only)
    const cards = document.querySelectorAll('.blueprint-card');
    cards.forEach((card) => {
        card.addEventListener('pointermove', (e) => {
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
            card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
        }, { passive: true });
    });

    // 3. Subtle Hero Specimen Parallax (fine pointer + full motion only)
    if (prefersReduced) return;
    const hero = document.getElementById('home');
    const specimenImg = document.querySelector('.hero-art-img');
    if (!hero || !specimenImg || specimenImg.closest('.specimen-frame--3d')) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;

    const applyParallax = () => {
        rafId = 0;
        specimenImg.style.transform = `translate3d(${targetX.toFixed(2)}px, ${targetY.toFixed(2)}px, 0)`;
    };

    hero.addEventListener('pointermove', (e) => {
        const rect = hero.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        targetX = nx * 8;
        targetY = ny * 8;
        if (!rafId) rafId = window.requestAnimationFrame(applyParallax);
    }, { passive: true });

    hero.addEventListener('pointerleave', () => {
        targetX = 0;
        targetY = 0;
        if (!rafId) rafId = window.requestAnimationFrame(applyParallax);
    });
}
