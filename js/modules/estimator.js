/**
 * INTERACTIVE SCOPE ESTIMATOR
 * Wires engagement tier CTAs and deliverable toggles into the real FormSubmit dispatch form
 */
export function initScopeEstimator() {
    const estimator = document.getElementById('scope-estimator');
    if (!estimator) return;

    const tierBadge = document.getElementById('est-tier-badge');
    const horizonEl = document.getElementById('est-horizon');
    const pills = Array.from(estimator.querySelectorAll('.estimator-pill'));
    const tierCtas = Array.from(document.querySelectorAll('[data-select-tier]'));

    const tierInput = document.getElementById('input-engagement-tier');
    const deliverablesInput = document.getElementById('input-selected-deliverables');
    const horizonInput = document.getElementById('input-estimated-horizon');

    const syncEstimator = () => {
        let totalWeeks = 0;
        const selectedNames = [];

        pills.forEach((pill) => {
            if (pill.getAttribute('aria-pressed') === 'true') {
                totalWeeks += parseInt(pill.getAttribute('data-weeks') || '0', 10);
                selectedNames.push(pill.getAttribute('data-deliverable') || '');
            }
        });

        const weeksLabel = totalWeeks > 0 ? `${totalWeeks} ${totalWeeks === 1 ? 'Week' : 'Weeks'}` : 'Custom Scope';
        const countLabel = `${selectedNames.length} ${selectedNames.length === 1 ? 'Deliverable' : 'Deliverables'}`;

        if (horizonEl) {
            horizonEl.textContent = `${weeksLabel} · ${countLabel}`;
        }
        if (deliverablesInput) {
            deliverablesInput.value = selectedNames.length ? selectedNames.join(', ') : 'Custom / Discovery';
        }
        if (horizonInput) {
            horizonInput.value = weeksLabel;
        }
    };

    pills.forEach((pill) => {
        pill.addEventListener('click', () => {
            const pressed = pill.getAttribute('aria-pressed') === 'true';
            pill.setAttribute('aria-pressed', pressed ? 'false' : 'true');
            syncEstimator();
        });
    });

    tierCtas.forEach((cta) => {
        cta.addEventListener('click', () => {
            const tier = cta.getAttribute('data-select-tier');
            if (!tier) return;
            if (tierBadge) tierBadge.textContent = tier;
            if (tierInput) tierInput.value = tier;
        });
    });

    syncEstimator();
}
