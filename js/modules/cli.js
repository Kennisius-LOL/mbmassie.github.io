/**
 * CLI COMMAND SNIPPET UTILITIES
 * One-click clipboard copy with in-place confirmation
 */
export function initCliBox() {
    const cliBox = document.getElementById('cli-copy');
    const badge = document.getElementById('cli-badge');

    if (!cliBox || !badge) return;

    let timer = 0;

    const showCopied = () => {
        window.clearTimeout(timer);
        badge.textContent = 'COPIED!';
        badge.style.borderColor = 'var(--sun)';
        badge.style.color = 'var(--sun)';

        timer = window.setTimeout(() => {
            badge.textContent = 'COPY';
            badge.style.borderColor = '';
            badge.style.color = '';
        }, 2500);
    };

    const copyCommand = async () => {
        const cmd = cliBox.getAttribute('data-command') || 'git clone https://github.com/mackenziebirlymassie-lang/steamforge-cli-WIP.git';

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(cmd);
            } else {
                const ta = document.createElement('textarea');
                ta.value = cmd;
                ta.setAttribute('readonly', '');
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            }
            showCopied();
        } catch (err) {
            console.error('Failed to copy CLI command:', err);
        }
    };

    cliBox.addEventListener('click', copyCommand);
    cliBox.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            copyCommand();
        }
    });
}
