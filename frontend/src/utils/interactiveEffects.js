/**
 * Interactive Effects Engine
 * Provides global click ripples, particle bursts, and interactive animations
 */

const isEffectsEnabled = () => {
  try {
    const s = localStorage.getItem('app-settings');
    if (s) {
      const parsed = JSON.parse(s);
      return parsed.interactiveEffects !== false;
    }
  } catch {}
  return true;
};

// ── 1. Global Click Ripple Effect ─────────────────────────────────────────────
export const initClickRipple = () => {
  if (typeof document === 'undefined') return;

  const handlePointerDown = (e) => {
    if (!isEffectsEnabled()) return;

    // Find closest interactive element
    const target = e.target.closest(
      'button, .btn, .card, .stat-card, .sidebar__nav-item, .courses-filter-btn, ' +
      '.course-card, .dashboard-course-card, .task-item, .app-header__icon-btn, ' +
      '.settings-theme-btn, .settings-duration-btn, .settings-toggle-btn'
    );

    if (!target) return;

    // Ensure relative positioning
    const computed = window.getComputedStyle(target);
    if (computed.position === 'static') {
      target.style.position = 'relative';
    }
    if (computed.overflow !== 'hidden') {
      target.style.overflow = 'hidden';
    }

    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2;
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;

    const ripple = document.createElement('span');
    ripple.className = 'interactive-ripple-wave';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;

    target.appendChild(ripple);

    setTimeout(() => {
      ripple.remove();
    }, 600);
  };

  document.addEventListener('pointerdown', handlePointerDown, { passive: true });
};

// ── 2. Confetti Particle Burst on Task / Goal Complete ────────────────────────
export const triggerConfettiBurst = (element) => {
  if (!element || typeof document === 'undefined') return;
  if (!isEffectsEnabled()) return;

  const rect = element.getBoundingClientRect();
  const originX = rect.left + rect.width / 2;
  const originY = rect.top + rect.height / 2;

  const colors = ['#6366f1', '#22c55e', '#f59e0b', '#38bdf8', '#ec4899', '#a855f7'];

  for (let i = 0; i < 14; i++) {
    const particle = document.createElement('div');
    particle.className = 'confetti-particle';

    const color = colors[Math.floor(Math.random() * colors.length)];
    const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5);
    const distance = 30 + Math.random() * 45;
    const destX = Math.cos(angle) * distance;
    const destY = Math.sin(angle) * distance;
    const size = 5 + Math.random() * 5;

    particle.style.cssText = `
      position: fixed;
      left: ${originX}px;
      top: ${originY}px;
      width: ${size}px;
      height: ${size}px;
      background-color: ${color};
      border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
      pointer-events: none;
      z-index: 9999;
      --dest-x: ${destX}px;
      --dest-y: ${destY}px;
      animation: particleExplode 0.65s cubic-bezier(0.25, 1, 0.5, 1) forwards;
    `;

    document.body.appendChild(particle);

    setTimeout(() => {
      particle.remove();
    }, 700);
  }
};

// ── 3. Circular Favicon Generator ─────────────────────────────────────────────
export const initCircularFavicon = () => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const icoUrl = process.env.PUBLIC_URL ? `${process.env.PUBLIC_URL}/favicon(1).ico` : '/favicon(1).ico';

  fetch(icoUrl)
    .then((res) => {
      if (!res.ok) throw new Error('Favicon not found');
      return res.blob();
    })
    .then((blob) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Data = reader.result;
        const svgString = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
          <defs>
            <clipPath id="circle-clip">
              <circle cx="256" cy="256" r="248" />
            </clipPath>
          </defs>
          <circle cx="256" cy="256" r="256" fill="#0c0e16" />
          <image href="${base64Data}" x="0" y="0" width="512" height="512" preserveAspectRatio="xMidYMid slice" clip-path="url(#circle-clip)" />
          <circle cx="256" cy="256" r="246" fill="none" stroke="rgba(212, 122, 50, 0.75)" stroke-width="14" />
        </svg>`;

        const encodedSvg = 'data:image/svg+xml;utf8,' + encodeURIComponent(svgString);

        let iconLink = document.querySelector("link[rel='icon']");
        if (!iconLink) {
          iconLink = document.createElement('link');
          iconLink.rel = 'icon';
          document.head.appendChild(iconLink);
        }
        iconLink.type = 'image/svg+xml';
        iconLink.href = encodedSvg;

        let shortcutLink = document.querySelector("link[rel='shortcut icon']");
        if (shortcutLink) {
          shortcutLink.type = 'image/svg+xml';
          shortcutLink.href = encodedSvg;
        }
      };
      reader.readAsDataURL(blob);
    })
    .catch((err) => {
      console.warn('Could not transform favicon to circle:', err);
    });
};
