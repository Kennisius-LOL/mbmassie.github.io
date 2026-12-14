/**
 * NAVIGATION, RESPONSIVE DRAWER, SCROLL PROGRESS & HUD SCROLL SPY
 */
export function initNavigation() {
    const navbar = document.getElementById('navbar');
    const burger = document.getElementById('burger');
    const sheet  = document.getElementById('sheet');
    const navLinks = Array.from(document.querySelectorAll('.hdr-link'));
    const hudTicks = Array.from(document.querySelectorAll('#hud-nav .hud-tick'));
    const hudReadout = document.getElementById('hud-readout');
    const sections = Array.from(document.querySelectorAll('main section[id]'));

    if (!navbar) return;

    const pad2 = (n) => String(n).padStart(2, '0');
    const totalCount = pad2(sections.length || 1);
    let ticking = false;

    const updateOnScroll = () => {
        ticking = false;
        const scrollY = window.scrollY;
        navbar.classList.toggle('solid', scrollY > 40);

        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
        navbar.style.setProperty('--scroll-progress', progress.toFixed(4));

        let activeIdx = 0;
        const probe = scrollY + 140;
        sections.forEach((sec, idx) => {
            if (probe >= sec.offsetTop) {
                activeIdx = idx;
            }
        });

        const currentSection = sections[activeIdx];
        const currentId = currentSection ? currentSection.getAttribute('id') : '';

        navLinks.forEach((link) => {
            const isActive = link.getAttribute('href') === `#${currentId}`;
            link.style.color = isActive ? 'var(--ink)' : '';
        });

        hudTicks.forEach((tick) => {
            const isActive = tick.getAttribute('href') === `#${currentId}`;
            tick.classList.toggle('active', isActive);
        });

        if (hudReadout && sections.length) {
            hudReadout.textContent = `${pad2(activeIdx + 1)}/${totalCount}`;
        }
    };

    const requestUpdate = () => {
        if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(updateOnScroll);
        }
    };

    window.addEventListener('scroll', requestUpdate, { passive: true });
    updateOnScroll();

    if (!burger || !sheet) return;

    const closeDrawer = (restoreFocus = false) => {
        burger.classList.remove('open');
        sheet.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        if (restoreFocus) burger.focus();
    };

    burger.addEventListener('click', () => {
        const isOpen = burger.classList.toggle('open');
        sheet.classList.toggle('open', isOpen);
        burger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    sheet.querySelectorAll('.sheet-link').forEach((link) => {
        link.addEventListener('click', () => closeDrawer(false));
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && sheet.classList.contains('open')) {
            closeDrawer(true);
        }
    });

    document.addEventListener('click', (e) => {
        if (sheet.classList.contains('open') && !navbar.contains(e.target)) {
            closeDrawer(false);
        }
    });
}
