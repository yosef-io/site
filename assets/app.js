(function () {
  'use strict';

  const SIDEBAR_DEFAULT = 250;
  const SIDEBAR_MIN = 180;
  const SIDEBAR_MAX = 480;

  const state = {
    currentView: 'home',
    themeMode: localStorage.getItem('theme-mode') || 'dark',
    sidebarHidden: localStorage.getItem('sidebar-hidden') === 'true',
    sidebarWidth: parseInt(localStorage.getItem('sidebar-width'), 10) || SIDEBAR_DEFAULT,
    cmdIndex: 0,
    cmdItems: [],
    posts: []
  };

  const el = {
    views: document.querySelectorAll('.page-view'),
    navItems: document.querySelectorAll('.nav-item[data-view]'),
    themeBtns: document.querySelectorAll('.theme-btn'),
    cmdModal: document.getElementById('cmd-modal'),
    cmdInput: document.getElementById('cmd-input'),
    cmdResults: document.getElementById('cmd-results'),
    toastContainer: document.getElementById('toast-container'),
    sidebar: document.querySelector('.sidebar'),
    sidebarResizer: document.getElementById('sidebar-resizer'),
    sidebarCollapseBtn: document.getElementById('sidebar-collapse-btn'),
    sidebarRevealBtn: document.getElementById('sidebar-reveal-btn'),
    mobileMenuBtn: document.getElementById('mobile-menu-toggle'),
    watermelonBadge: document.getElementById('watermelon-badge-btn'),
    sidebarColorMixerBtn: document.getElementById('sidebar-color-mixer-btn'),
    colorMixerModal: document.getElementById('color-mixer-modal'),
    mixerRandomizeBtn: document.getElementById('mixer-randomize-btn'),
    mixerResetBtn: document.getElementById('mixer-reset-btn'),
    mixerCopyBtn: document.getElementById('mixer-copy-btn'),
    mixerSwatchesList: document.getElementById('mixer-swatches-list'),
    mixerPresetsList: document.getElementById('mixer-presets-list')
  };

  // Load embedded post index for Command Palette search
  try {
    const indexEl = document.getElementById('posts-index');
    if (indexEl) state.posts = JSON.parse(indexEl.textContent) || [];
  } catch (_) {}

  // Toast
  function showToast(message) {
    if (!el.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 250);
    }, 3200);
  }

  // Theme
  function applyTheme(mode) {
    state.themeMode = mode;
    localStorage.setItem('theme-mode', mode);
    document.documentElement.setAttribute('data-theme-mode', mode);

    const effective = mode === 'auto'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : mode;

    if (effective === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');

    el.themeBtns.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-theme') === mode);
    });

    if (el.colorMixerModal && el.colorMixerModal.classList.contains('open')) {
      renderMixerSwatches();
      renderMixerPresets();
    }
  }

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (state.themeMode === 'auto') applyTheme('auto');
  });

  // Sidebar
  function applySidebarWidth(width) {
    state.sidebarWidth = width;
    document.documentElement.style.setProperty('--sidebar-width', `${width}px`);
  }

  function saveSidebarWidth(width) {
    try { localStorage.setItem('sidebar-width', width); } catch (_) {}
  }

  function resetSidebarWidth() {
    applySidebarWidth(SIDEBAR_DEFAULT);
    saveSidebarWidth(SIDEBAR_DEFAULT);
    showToast(`Sidebar width reset to ${SIDEBAR_DEFAULT}px`);
  }

  function toggleSidebar(forceState) {
    if (window.innerWidth <= 900) {
      if (!el.sidebar) return;
      if (typeof forceState === 'boolean') el.sidebar.classList.toggle('open', forceState);
      else el.sidebar.classList.toggle('open');
      return;
    }

    const currentlyHidden = document.documentElement.classList.contains('sidebar-hidden') ||
      document.body.classList.contains('sidebar-hidden');
    const shouldHide = typeof forceState === 'boolean' ? forceState : !currentlyHidden;
    state.sidebarHidden = shouldHide;

    document.documentElement.classList.toggle('sidebar-hidden', shouldHide);
    document.body.classList.toggle('sidebar-hidden', shouldHide);
    try { localStorage.setItem('sidebar-hidden', String(shouldHide)); } catch (_) {}
    if (shouldHide) showToast('Sidebar hidden · Press [ or click icon to show');
  }

  function initSidebarResizer() {
    if (!el.sidebarResizer) return;
    let isResizing = false;

    const onMove = (e) => {
      if (!isResizing) return;
      e.preventDefault();
      const maxWidth = Math.min(SIDEBAR_MAX, Math.floor(0.55 * window.innerWidth));
      applySidebarWidth(Math.round(Math.min(Math.max(e.clientX, SIDEBAR_MIN), maxWidth)));
    };

    const onUp = (e) => {
      if (!isResizing) return;
      isResizing = false;
      document.body.classList.remove('is-resizing-sidebar');
      el.sidebarResizer.classList.remove('is-active');
      try { el.sidebarResizer.releasePointerCapture(e.pointerId); } catch (_) {}
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      saveSidebarWidth(state.sidebarWidth);
    };

    el.sidebarResizer.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || window.innerWidth <= 900) return;
      e.preventDefault();
      isResizing = true;
      document.body.classList.add('is-resizing-sidebar');
      el.sidebarResizer.classList.add('is-active');
      try { el.sidebarResizer.setPointerCapture(e.pointerId); } catch (_) {}
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });

    el.sidebarResizer.addEventListener('dblclick', resetSidebarWidth);
  }

  // Color Mixer
  const COLOR_PRESETS = [
    { name: 'Default Palette', id: 'default', isDefault: true, palette: null },
    {
      name: 'Cyberpunk Neon (Default Dark)', id: 'cyberpunk', isDark: true,
      palette: {
        '--bg-primary': '#0a0b16', '--bg-surface': '#161932', '--bg-surface-elevated': '#22274c',
        '--bg-surface-card': '#0e1022', '--bg-surface-soft': '#070810', '--bg-subtle': 'rgba(22, 25, 50, 0.65)',
        '--bg-hover': 'rgba(0, 240, 255, 0.16)', '--text-primary': '#f2f6ff', '--text-secondary': '#93a1c8',
        '--accent-primary': '#00f0ff', '--accent-danger': '#ff0055', '--accent-warning': '#ffb703',
        '--accent-success': '#06d6a0', '--border-subtle': 'rgba(0, 240, 255, 0.2)',
        '--border-strong': 'rgba(0, 240, 255, 0.42)', '--border-active': '#00f0ff',
        '--accent-soft': 'rgba(0, 240, 255, 0.18)', '--accent-hover': '#4df5ff', '--accent-contrast': '#0a0b16',
        '--accent-glow': 'rgba(0, 240, 255, 0.38)', '--danger-soft': 'rgba(255, 0, 85, 0.18)',
        '--badge-bg': 'rgba(0, 240, 255, 0.2)', '--badge-text': '#70f7ff', '--badge-border': 'rgba(0, 240, 255, 0.4)',
        '--card-shadow': '0 2px 8px rgba(0, 0, 0, 0.5)', '--card-shadow-hover': '0 8px 24px rgba(0, 0, 0, 0.7), 0 0 0 1px #00f0ff'
      }
    },
    {
      name: 'Oceanic Slate', id: 'oceanic', isDark: true,
      palette: {
        '--bg-primary': 'rgb(15, 27, 29)', '--bg-surface': 'rgb(34, 55, 82)', '--bg-surface-elevated': 'rgb(44, 70, 102)',
        '--bg-surface-card': 'rgb(22, 38, 54)', '--bg-surface-soft': 'rgb(12, 22, 24)', '--bg-subtle': 'rgba(34, 55, 82, 0.65)',
        '--bg-hover': 'rgba(51, 162, 210, 0.15)', '--text-primary': 'rgb(229, 240, 242)', '--text-secondary': 'rgb(161, 185, 189)',
        '--accent-primary': 'rgb(51, 162, 210)', '--accent-danger': 'rgb(203, 75, 75)', '--accent-warning': 'rgb(238, 155, 90)',
        '--accent-success': 'rgb(81, 120, 68)', '--border-subtle': 'rgba(51, 162, 210, 0.2)',
        '--border-strong': 'rgba(51, 162, 210, 0.4)', '--border-active': 'rgb(51, 162, 210)',
        '--accent-soft': 'rgba(51, 162, 210, 0.18)', '--accent-hover': '#4db0db', '--accent-contrast': 'rgb(15, 27, 29)',
        '--accent-glow': 'rgba(51, 162, 210, 0.35)', '--danger-soft': 'rgba(203, 75, 75, 0.18)',
        '--badge-bg': 'rgba(51, 162, 210, 0.2)', '--badge-text': '#66c0e5', '--badge-border': 'rgba(51, 162, 210, 0.4)',
        '--card-shadow': '0 2px 8px rgba(0, 0, 0, 0.5)', '--card-shadow-hover': '0 8px 24px rgba(0, 0, 0, 0.7), 0 0 0 1px rgb(51, 162, 210)'
      }
    },
    {
      name: 'Nordic Forest', id: 'forest', isDark: true,
      palette: {
        '--bg-primary': '#0c1713', '--bg-surface': '#192e26', '--bg-surface-elevated': '#244237',
        '--bg-surface-card': '#12231d', '--bg-surface-soft': '#08100d', '--bg-subtle': 'rgba(25, 46, 38, 0.65)',
        '--bg-hover': 'rgba(74, 222, 128, 0.16)', '--text-primary': '#e9f5ef', '--text-secondary': '#95b7a7',
        '--accent-primary': '#4ade80', '--accent-danger': '#f87171', '--accent-warning': '#fbbf24',
        '--accent-success': '#4ade80', '--border-subtle': 'rgba(74, 222, 128, 0.2)',
        '--border-strong': 'rgba(74, 222, 128, 0.4)', '--border-active': '#4ade80',
        '--accent-soft': 'rgba(74, 222, 128, 0.18)', '--accent-hover': '#74e69e', '--accent-contrast': '#0c1713',
        '--accent-glow': 'rgba(74, 222, 128, 0.35)', '--danger-soft': 'rgba(248, 113, 113, 0.18)',
        '--badge-bg': 'rgba(74, 222, 128, 0.2)', '--badge-text': '#86efac', '--badge-border': 'rgba(74, 222, 128, 0.38)',
        '--card-shadow': '0 2px 8px rgba(0, 0, 0, 0.5)', '--card-shadow-hover': '0 8px 24px rgba(0, 0, 0, 0.7), 0 0 0 1px #4ade80'
      }
    },
    {
      name: 'Sunset Ember', id: 'sunset', isDark: true,
      palette: {
        '--bg-primary': '#19101d', '--bg-surface': '#321c38', '--bg-surface-elevated': '#45274d',
        '--bg-surface-card': '#241429', '--bg-surface-soft': '#120b15', '--bg-subtle': 'rgba(50, 28, 56, 0.65)',
        '--bg-hover': 'rgba(255, 112, 82, 0.16)', '--text-primary': '#fdf0f4', '--text-secondary': '#cda3be',
        '--accent-primary': '#ff7052', '--accent-danger': '#ff3366', '--accent-warning': '#fca311',
        '--accent-success': '#52b788', '--border-subtle': 'rgba(255, 112, 82, 0.2)',
        '--border-strong': 'rgba(255, 112, 82, 0.4)', '--border-active': '#ff7052',
        '--accent-soft': 'rgba(255, 112, 82, 0.18)', '--accent-hover': '#ff8e75', '--accent-contrast': '#19101d',
        '--accent-glow': 'rgba(255, 112, 82, 0.35)', '--danger-soft': 'rgba(255, 51, 102, 0.18)',
        '--badge-bg': 'rgba(255, 112, 82, 0.2)', '--badge-text': '#ffa491', '--badge-border': 'rgba(255, 112, 82, 0.38)',
        '--card-shadow': '0 2px 8px rgba(0, 0, 0, 0.5)', '--card-shadow-hover': '0 8px 24px rgba(0, 0, 0, 0.7), 0 0 0 1px #ff7052'
      }
    },
    {
      name: 'Matcha & Cream (Default Light)', id: 'matcha', isDark: false,
      palette: {
        '--bg-primary': '#f2f6f1', '--bg-surface': '#d6e4d4', '--bg-surface-elevated': '#c6dac4',
        '--bg-surface-card': '#f8faf7', '--bg-surface-soft': '#e4eee3', '--bg-subtle': 'rgba(214, 228, 212, 0.5)',
        '--bg-hover': 'rgba(56, 128, 62, 0.12)', '--text-primary': '#192b1b', '--text-secondary': '#546b56',
        '--accent-primary': '#38803e', '--accent-danger': '#d93838', '--accent-warning': '#d97706',
        '--accent-success': '#2d6a4f', '--border-subtle': 'rgba(25, 43, 27, 0.14)',
        '--border-strong': 'rgba(25, 43, 27, 0.28)', '--border-active': '#38803e',
        '--accent-soft': 'rgba(56, 128, 62, 0.15)', '--accent-hover': '#2a632f', '--accent-contrast': '#FFFFFF',
        '--accent-glow': 'rgba(56, 128, 62, 0.3)', '--danger-soft': 'rgba(217, 56, 56, 0.14)',
        '--badge-bg': 'rgba(56, 128, 62, 0.14)', '--badge-text': '#245628', '--badge-border': 'rgba(56, 128, 62, 0.3)',
        '--card-shadow': '0 1px 3px rgba(25, 43, 27, 0.05)', '--card-shadow-hover': '0 6px 20px rgba(25, 43, 27, 0.1), 0 0 0 1px #38803e'
      }
    },
    {
      name: 'Desert Dune', id: 'dune', isDark: false,
      palette: {
        '--bg-primary': '#f8f4ed', '--bg-surface': '#e7dcd1', '--bg-surface-elevated': '#ddcfc2',
        '--bg-surface-card': '#fdfaf5', '--bg-surface-soft': '#f0e6dc', '--bg-subtle': 'rgba(231, 220, 209, 0.5)',
        '--bg-hover': 'rgba(196, 90, 39, 0.12)', '--text-primary': '#32251a', '--text-secondary': '#786454',
        '--accent-primary': '#c45a27', '--accent-danger': '#cf3030', '--accent-warning': '#e08a00',
        '--accent-success': '#4d7c0f', '--border-subtle': 'rgba(50, 37, 26, 0.14)',
        '--border-strong': 'rgba(50, 37, 26, 0.28)', '--border-active': '#c45a27',
        '--accent-soft': 'rgba(196, 90, 39, 0.15)', '--accent-hover': '#9e4419', '--accent-contrast': '#FFFFFF',
        '--accent-glow': 'rgba(196, 90, 39, 0.3)', '--danger-soft': 'rgba(207, 48, 48, 0.14)',
        '--badge-bg': 'rgba(196, 90, 39, 0.14)', '--badge-text': '#8c3d15', '--badge-border': 'rgba(196, 90, 39, 0.3)',
        '--card-shadow': '0 1px 3px rgba(50, 37, 26, 0.05)', '--card-shadow-hover': '0 6px 20px rgba(50, 37, 26, 0.1), 0 0 0 1px #c45a27'
      }
    },
    {
      name: 'Tokyo Violet', id: 'violet', isDark: true,
      palette: {
        '--bg-primary': '#121024', '--bg-surface': '#252047', '--bg-surface-elevated': '#352e64',
        '--bg-surface-card': '#1a1633', '--bg-surface-soft': '#0d0b1a', '--bg-subtle': 'rgba(37, 32, 71, 0.65)',
        '--bg-hover': 'rgba(168, 85, 247, 0.16)', '--text-primary': '#f3f0ff', '--text-secondary': '#a8a0cb',
        '--accent-primary': '#a855f7', '--accent-danger': '#f43f5e', '--accent-warning': '#fbbf24',
        '--accent-success': '#10b981', '--border-subtle': 'rgba(168, 85, 247, 0.22)',
        '--border-strong': 'rgba(168, 85, 247, 0.42)', '--border-active': '#a855f7',
        '--accent-soft': 'rgba(168, 85, 247, 0.18)', '--accent-hover': '#c084fc', '--accent-contrast': '#121024',
        '--accent-glow': 'rgba(168, 85, 247, 0.35)', '--danger-soft': 'rgba(244, 63, 94, 0.18)',
        '--badge-bg': 'rgba(168, 85, 247, 0.2)', '--badge-text': '#d8b4fe', '--badge-border': 'rgba(168, 85, 247, 0.38)',
        '--card-shadow': '0 2px 8px rgba(0, 0, 0, 0.5)', '--card-shadow-hover': '0 8px 24px rgba(0, 0, 0, 0.7), 0 0 0 1px #a855f7'
      }
    }
  ];

  const PALETTE_KEYS = [
    '--bg-primary', '--bg-surface', '--bg-surface-elevated', '--bg-surface-card', '--bg-surface-soft',
    '--bg-subtle', '--bg-hover', '--text-primary', '--text-secondary', '--accent-primary',
    '--accent-danger', '--accent-warning', '--accent-success', '--border-subtle', '--border-strong',
    '--border-active', '--accent-soft', '--accent-hover', '--accent-contrast', '--accent-glow',
    '--danger-soft', '--danger-hover', '--danger-contrast', '--badge-bg', '--badge-text', '--badge-border',
    '--tag-bg', '--tag-border', '--tag-text', '--shortcut-bg', '--shortcut-border', '--shortcut-text',
    '--code-bg', '--code-text', '--code-border', '--card-shadow', '--card-shadow-hover'
  ];

  function applyCustomPalette(palette, save = true, message = null) {
    for (const [key, val] of Object.entries(palette)) {
      document.documentElement.style.setProperty(key, val);
    }
    if (save) {
      try { localStorage.setItem('mixed-color-palette', JSON.stringify(palette)); } catch (_) {}
    }
    renderMixerSwatches();
    if (message) showToast(message);
  }

  function resetColorsToDefault(notify = true) {
    PALETTE_KEYS.forEach(prop => document.documentElement.style.removeProperty(prop));
    try { localStorage.removeItem('mixed-color-palette'); } catch (_) {}
    renderMixerSwatches();
    if (notify) showToast('Restored default color scheme');
  }

  function generateHarmonicPalette(isDark) {
    const baseHue = Math.floor(Math.random() * 360);
    const offsets = [180, 150, 120, 210, 45, 90];
    const accentHue = (baseHue + offsets[Math.floor(Math.random() * offsets.length)]) % 360;
    const dangerHue = (accentHue + 140) % 360;
    const successHue = (baseHue + 115) % 360;

    if (isDark) {
      return {
        '--bg-primary': `hsl(${baseHue}, 28%, 8%)`,
        '--bg-surface': `hsl(${(baseHue + 15) % 360}, 32%, 18%)`,
        '--bg-surface-elevated': `hsl(${(baseHue + 15) % 360}, 34%, 25%)`,
        '--bg-surface-card': `hsl(${(baseHue + 10) % 360}, 28%, 13%)`,
        '--bg-surface-soft': `hsl(${baseHue}, 25%, 10%)`,
        '--bg-subtle': `hsla(${(baseHue + 15) % 360}, 32%, 18%, 0.65)`,
        '--bg-hover': `hsla(${accentHue}, 85%, 62%, 0.16)`,
        '--text-primary': `hsl(${baseHue}, 25%, 94%)`,
        '--text-secondary': `hsl(${(baseHue + 10) % 360}, 20%, 68%)`,
        '--accent-primary': `hsl(${accentHue}, 85%, 62%)`,
        '--accent-danger': `hsl(${dangerHue}, 78%, 60%)`,
        '--accent-warning': `hsl(${(accentHue + 50) % 360}, 85%, 62%)`,
        '--accent-success': `hsl(${successHue}, 60%, 55%)`,
        '--border-subtle': `hsla(${(baseHue + 10) % 360}, 20%, 68%, 0.22)`,
        '--border-strong': `hsla(${(baseHue + 10) % 360}, 20%, 68%, 0.42)`,
        '--border-active': `hsl(${accentHue}, 85%, 62%)`,
        '--accent-soft': `hsla(${accentHue}, 85%, 62%, 0.18)`,
        '--accent-hover': `hsl(${accentHue}, 90%, 72%)`,
        '--accent-contrast': `hsl(${baseHue}, 28%, 8%)`,
        '--accent-glow': `hsla(${accentHue}, 85%, 62%, 0.35)`,
        '--danger-soft': `hsla(${dangerHue}, 78%, 60%, 0.2)`,
        '--danger-hover': `hsl(${dangerHue}, 85%, 68%)`,
        '--danger-contrast': `hsl(${baseHue}, 28%, 8%)`,
        '--badge-bg': `hsla(${accentHue}, 85%, 62%, 0.2)`,
        '--badge-text': `hsl(${accentHue}, 90%, 75%)`,
        '--badge-border': `hsla(${accentHue}, 85%, 62%, 0.38)`,
        '--tag-bg': `hsla(${(baseHue + 15) % 360}, 32%, 18%, 0.85)`,
        '--tag-border': `hsla(${(baseHue + 10) % 360}, 20%, 68%, 0.3)`,
        '--tag-text': `hsl(${baseHue}, 25%, 94%)`,
        '--shortcut-bg': `hsla(${(baseHue + 15) % 360}, 32%, 18%, 0.95)`,
        '--shortcut-border': `hsla(${(baseHue + 10) % 360}, 20%, 68%, 0.32)`,
        '--shortcut-text': `hsl(${baseHue}, 25%, 94%)`,
        '--code-bg': `hsl(${baseHue}, 30%, 6%)`,
        '--code-text': `hsl(${baseHue}, 25%, 94%)`,
        '--code-border': `hsla(${(baseHue + 10) % 360}, 20%, 68%, 0.25)`,
        '--card-shadow': '0 2px 8px rgba(0, 0, 0, 0.5)',
        '--card-shadow-hover': `0 8px 24px rgba(0, 0, 0, 0.7), 0 0 0 1px hsl(${accentHue}, 85%, 62%)`
      };
    }

    return {
      '--bg-primary': `hsl(${baseHue}, 32%, 94%)`,
      '--bg-surface': `hsl(${(baseHue + 15) % 360}, 22%, 82%)`,
      '--bg-surface-elevated': `hsl(${(baseHue + 15) % 360}, 24%, 86%)`,
      '--bg-surface-card': `hsl(${baseHue}, 28%, 97%)`,
      '--bg-surface-soft': `hsl(${(baseHue + 15) % 360}, 20%, 85%)`,
      '--bg-subtle': `hsla(${(baseHue + 15) % 360}, 22%, 82%, 0.5)`,
      '--bg-hover': `hsla(${accentHue}, 90%, 38%, 0.12)`,
      '--text-primary': `hsl(${baseHue}, 50%, 16%)`,
      '--text-secondary': `hsl(${(baseHue + 10) % 360}, 22%, 40%)`,
      '--accent-primary': `hsl(${accentHue}, 90%, 38%)`,
      '--accent-danger': `hsl(${dangerHue}, 80%, 52%)`,
      '--accent-warning': `hsl(${(accentHue + 40) % 360}, 85%, 48%)`,
      '--accent-success': `hsl(${successHue}, 55%, 36%)`,
      '--border-subtle': `hsla(${baseHue}, 50%, 16%, 0.14)`,
      '--border-strong': `hsla(${baseHue}, 50%, 16%, 0.28)`,
      '--border-active': `hsl(${accentHue}, 90%, 38%)`,
      '--accent-soft': `hsla(${accentHue}, 90%, 38%, 0.15)`,
      '--accent-hover': `hsl(${accentHue}, 90%, 30%)`,
      '--accent-contrast': '#FFFFFF',
      '--accent-glow': `hsla(${accentHue}, 90%, 38%, 0.32)`,
      '--danger-soft': `hsla(${dangerHue}, 80%, 52%, 0.14)`,
      '--danger-hover': `hsl(${dangerHue}, 85%, 44%)`,
      '--danger-contrast': '#FFFFFF',
      '--badge-bg': `hsla(${accentHue}, 90%, 38%, 0.14)`,
      '--badge-text': `hsl(${accentHue}, 90%, 30%)`,
      '--badge-border': `hsla(${accentHue}, 90%, 38%, 0.3)`,
      '--tag-bg': `hsla(${(baseHue + 15) % 360}, 22%, 82%, 0.55)`,
      '--tag-border': `hsla(${(baseHue + 10) % 360}, 22%, 40%, 0.28)`,
      '--tag-text': `hsl(${baseHue}, 50%, 16%)`,
      '--shortcut-bg': `hsl(${(baseHue + 15) % 360}, 24%, 86%)`,
      '--shortcut-border': `hsla(${(baseHue + 10) % 360}, 22%, 40%, 0.3)`,
      '--shortcut-text': `hsl(${baseHue}, 50%, 16%)`,
      '--code-bg': `hsl(${(baseHue + 15) % 360}, 24%, 88%)`,
      '--code-text': `hsl(${baseHue}, 50%, 16%)`,
      '--code-border': `hsla(${baseHue}, 50%, 16%, 0.15)`,
      '--card-shadow': '0 1px 3px rgba(0, 0, 0, 0.05), 0 4px 12px rgba(0, 0, 0, 0.04)',
      '--card-shadow-hover': `0 6px 20px rgba(0, 0, 0, 0.1), 0 0 0 1px hsl(${accentHue}, 90%, 38%)`
    };
  }

  function mixRandomColors(notify = true) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    applyCustomPalette(
      generateHarmonicPalette(isDark),
      true,
      notify ? '🎨 Mixed colors at random · Press M to mix again' : null
    );
  }

  function colorToHex(str) {
    if (!str) return '';
    str = str.trim();
    if (str.startsWith('#')) return str.toUpperCase();
    const rgb = str.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (rgb) {
      return '#' + [rgb[1], rgb[2], rgb[3]]
        .map(n => parseInt(n, 10).toString(16).padStart(2, '0'))
        .join('').toUpperCase();
    }
    const hsl = str.match(/^hsla?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%?\s*,\s*(\d+(?:\.\d+)?)%/i);
    if (hsl) {
      const h = parseFloat(hsl[1]) % 360;
      const s = parseFloat(hsl[2]) / 100;
      const l = parseFloat(hsl[3]) / 100;
      const a = s * Math.min(l, 1 - l);
      const f = n => {
        const k = (n + h / 30) % 12;
        return Math.round(255 * (l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)))
          .toString(16).padStart(2, '0');
      };
      return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
    }
    return str.length > 12 ? str.substring(0, 10) + '…' : str;
  }

  function renderMixerSwatches() {
    if (!el.mixerSwatchesList) return;
    const computed = getComputedStyle(document.documentElement);
    const swatches = [
      { name: 'Background', key: '--bg-primary' },
      { name: 'Surface', key: '--bg-surface' },
      { name: 'Primary Text', key: '--text-primary' },
      { name: 'Secondary Text', key: '--text-secondary' },
      { name: 'Accent', key: '--accent-primary' },
      { name: 'Danger', key: '--accent-danger' }
    ];
    el.mixerSwatchesList.innerHTML = swatches.map(s => {
      const raw = computed.getPropertyValue(s.key).trim();
      return `
        <div class="mixer-swatch-item">
          <div class="mixer-swatch-circle" style="background-color: ${raw};"></div>
          <span class="mixer-swatch-name">${s.name}</span>
          <span class="mixer-swatch-val" title="${raw}">${colorToHex(raw)}</span>
        </div>`;
    }).join('');
  }

  function renderMixerPresets() {
    if (!el.mixerPresetsList) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    el.mixerPresetsList.innerHTML = COLOR_PRESETS.map(preset => {
      const [c1, c2, c3, c4] = preset.isDefault
        ? (isDark ? ['#0a0b16', '#161932', '#00f0ff', '#ff0055'] : ['#f2f6f1', '#d6e4d4', '#38803e', '#d93838'])
        : [preset.palette['--bg-primary'], preset.palette['--bg-surface'], preset.palette['--accent-primary'], preset.palette['--accent-danger']];
      return `
        <div class="mixer-preset-card" data-preset-id="${preset.id}">
          <div class="mixer-preset-colors">
            <div class="mixer-preset-bar" style="background: ${c1};"></div>
            <div class="mixer-preset-bar" style="background: ${c2};"></div>
            <div class="mixer-preset-bar" style="background: ${c3};"></div>
            <div class="mixer-preset-bar" style="background: ${c4};"></div>
          </div>
          <span class="mixer-preset-name">${preset.name}</span>
        </div>`;
    }).join('');

    el.mixerPresetsList.querySelectorAll('.mixer-preset-card').forEach(card => {
      card.addEventListener('click', () => {
        const preset = COLOR_PRESETS.find(p => p.id === card.getAttribute('data-preset-id'));
        if (!preset) return;
        if (preset.isDefault) {
          resetColorsToDefault(true);
        } else {
          applyTheme(preset.isDark ? 'dark' : 'light');
          applyCustomPalette(preset.palette, true, `🎨 Applied ${preset.name}`);
        }
        renderMixerPresets();
      });
    });
  }

  function copyPaletteCss() {
    const computed = getComputedStyle(document.documentElement);
    const vars = [
      '--bg-primary', '--bg-surface', '--text-primary', '--text-secondary',
      '--accent-primary', '--accent-danger', '--accent-warning', '--accent-success'
    ];
    const css = `:root {\n${vars.map(v => `  ${v}: ${computed.getPropertyValue(v).trim()};`).join('\n')}\n}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(css)
        .then(() => showToast('📋 Palette CSS copied to clipboard!'))
        .catch(() => { showToast('Palette values logged in console'); console.log(css); });
    } else {
      showToast('Palette values logged in console');
      console.log(css);
    }
  }

  // Navigation & Modals
  function navigateTo(viewId) {
    if (!document.getElementById(`view-${viewId}`)) {
      if (el.views.length > 0) viewId = 'home';
      else { window.location.href = `/#${viewId}`; return; }
    }
    state.currentView = viewId;
    if (window.location.hash !== `#${viewId}`) {
      window.location.hash = viewId === 'home' ? '' : viewId;
    }
    el.views.forEach(view => view.classList.toggle('active', view.id === `view-${viewId}`));
    el.navItems.forEach(item => item.classList.toggle('active', item.getAttribute('data-view') === viewId));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (el.sidebar) el.sidebar.classList.remove('open');
  }

  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('open');
    if (!document.querySelector('.modal-overlay.open')) document.body.style.overflow = '';
  }

  // Command Palette (Commands + Blog Post Search)
  function initCommandPalette() {
    const go = (view) => () => el.views.length > 0 ? navigateTo(view) : (window.location.href = `/#${view}`);
    const baseCommands = [
      { type: 'Navigation', label: 'Go to Home', shortcut: '1', action: go('home') },
      { type: 'Navigation', label: 'Go to About', shortcut: '2', action: go('about') },
      { type: 'Navigation', label: 'Go to Writing', shortcut: '3', action: go('writing') },
      { type: 'Theme', label: 'Switch to Light Mode', shortcut: 'L', action: () => { applyTheme('light'); showToast('Theme: LIGHT'); } },
      { type: 'Theme', label: 'Switch to Dark Mode', shortcut: 'D', action: () => { applyTheme('dark'); showToast('Theme: DARK'); } },
      { type: 'Colors', label: 'Mix Colors at Random', shortcut: 'M', action: () => mixRandomColors() }
    ];

    const postCommands = state.posts.map(p => ({
      type: 'Post',
      label: p.title,
      tags: (p.tags || []).join(' '),
      shortcut: '↵',
      action: () => { window.location.href = p.url; }
    }));

    const allItems = [...baseCommands, ...postCommands];

    function render() {
      if (!el.cmdResults) return;
      if (state.cmdItems.length === 0) {
        el.cmdResults.innerHTML = '<div style="padding: 24px 16px; text-align: center; color: var(--text-secondary); font-size: 13px;">No matching command or post found.</div>';
        return;
      }
      el.cmdResults.innerHTML = state.cmdItems.map((item, idx) => `
        <div class="cmd-item ${idx === state.cmdIndex ? 'selected' : ''}" data-cmd-idx="${idx}">
          <div class="cmd-item-left">
            <span class="cmd-item-tag">[${item.type}]</span>
            <span style="font-weight: 500;">${item.label}</span>
          </div>
          <span class="shortcut-badge">${item.shortcut}</span>
        </div>`).join('');

      el.cmdResults.querySelectorAll('.cmd-item').forEach(node => {
        node.addEventListener('click', () => execute(parseInt(node.getAttribute('data-cmd-idx'), 10)));
      });
    }

    function filter(query) {
      const q = query.toLowerCase().trim();
      state.cmdItems = q === ''
        ? allItems
        : allItems.filter(item =>
            item.label.toLowerCase().includes(q) ||
            item.type.toLowerCase().includes(q) ||
            (item.tags && item.tags.toLowerCase().includes(q)) ||
            item.shortcut.toLowerCase() === q
          );
      state.cmdIndex = 0;
      render();
    }

    function execute(idx) {
      const item = state.cmdItems[idx];
      if (!item || !item.action) return;
      closeModal(el.cmdModal);
      item.action();
    }

    if (el.cmdInput) {
      el.cmdInput.addEventListener('input', (e) => filter(e.target.value));
      el.cmdInput.addEventListener('keydown', (e) => {
        if (!e.metaKey && !e.ctrlKey && !e.altKey && el.cmdInput.value === '') {
          const key = e.key.toUpperCase();
          if (['1', '2', '3', 'L', 'D', 'M'].includes(key)) {
            e.preventDefault();
            const match = baseCommands.find(item => item.shortcut === key);
            if (match) { closeModal(el.cmdModal); match.action(); }
            return;
          }
        }
        if (e.key === 'ArrowDown' && state.cmdItems.length) {
          e.preventDefault();
          state.cmdIndex = (state.cmdIndex + 1) % state.cmdItems.length;
          render();
        } else if (e.key === 'ArrowUp' && state.cmdItems.length) {
          e.preventDefault();
          state.cmdIndex = (state.cmdIndex - 1 + state.cmdItems.length) % state.cmdItems.length;
          render();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          execute(state.cmdIndex);
        }
      });
    }

    window.openCommandPalette = () => {
      filter('');
      if (el.cmdInput) el.cmdInput.value = '';
      openModal(el.cmdModal);
      setTimeout(() => el.cmdInput && el.cmdInput.focus(), 50);
    };
  }

  // Watermelon Easter Egg
  function popWatermelons(x, y) {
    for (let i = 0; i < 28; i++) {
      const p = document.createElement('span');
      p.className = 'watermelon-particle';
      p.textContent = '🍉';
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.fontSize = `${Math.floor(Math.random() * 18 + 18)}px`;
      document.body.appendChild(p);

      const angle = (Math.PI / 180) * (Math.random() * 260 + 50);
      const dist = Math.random() * 260 + 80;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist + (Math.random() * 180 + 70);
      const spin = Math.random() * 800 - 400;

      p.animate([
        { transform: 'translate(-50%, -50%) scale(0.2) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${0.4 * dx}px), calc(-50% + ${0.25 * dy - 45}px)) scale(${Math.random() * 0.4 + 1.2}) rotate(${0.35 * spin}deg)`, opacity: 1, offset: 0.3 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${Math.random() * 0.3 + 0.8}) rotate(${spin}deg)`, opacity: 0 }
      ], { duration: Math.random() * 600 + 850, easing: 'cubic-bezier(0.18, 0.9, 0.32, 1)', fill: 'forwards' })
        .onfinish = () => p.remove();
    }
  }

  // Keyboard Shortcuts
  function initKeyboard() {
    window.addEventListener('keydown', (e) => {
      const active = document.activeElement;
      const isInput = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        window.openCommandPalette();
        return;
      }
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.open').forEach(closeModal);
        return;
      }
      if (isInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
        return;
      }

      const go = (view) => el.views.length > 0 ? navigateTo(view) : (window.location.href = `/#${view}`);
      switch (e.key) {
        case '[': case '\\': e.preventDefault(); toggleSidebar(); break;
        case '1': e.preventDefault(); go('home'); break;
        case '2': e.preventDefault(); go('about'); break;
        case '3': e.preventDefault(); go('writing'); break;
        case 'l': case 'L': e.preventDefault(); applyTheme('light'); showToast('Theme: LIGHT'); break;
        case 'd': case 'D': e.preventDefault(); applyTheme('dark'); showToast('Theme: DARK'); break;
        case 't': case 'T': {
          e.preventDefault();
          const next = state.themeMode === 'light' ? 'dark' : 'light';
          applyTheme(next);
          showToast(`Theme: ${next.toUpperCase()}`);
          break;
        }
        case 'm': case 'M': e.preventDefault(); mixRandomColors(); break;
      }
    });
  }

  function setupListeners() {
    el.navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        if (el.views.length > 0) {
          e.preventDefault();
          navigateTo(item.getAttribute('data-view'));
        }
      });
    });

    el.themeBtns.forEach(btn => {
      btn.addEventListener('click', () => applyTheme(btn.getAttribute('data-theme')));
    });

    if (el.mobileMenuBtn && el.sidebar) {
      el.mobileMenuBtn.addEventListener('click', () => el.sidebar.classList.toggle('open'));
    }
    if (el.sidebarCollapseBtn) el.sidebarCollapseBtn.addEventListener('click', () => toggleSidebar());
    if (el.sidebarRevealBtn) el.sidebarRevealBtn.addEventListener('click', () => toggleSidebar(false));
    if (el.sidebarColorMixerBtn) el.sidebarColorMixerBtn.addEventListener('click', () => window.openColorMixer());
    if (el.mixerRandomizeBtn) el.mixerRandomizeBtn.addEventListener('click', () => mixRandomColors());
    if (el.mixerResetBtn) el.mixerResetBtn.addEventListener('click', () => resetColorsToDefault());
    if (el.mixerCopyBtn) el.mixerCopyBtn.addEventListener('click', copyPaletteCss);

    if (el.watermelonBadge) {
      el.watermelonBadge.addEventListener('click', () => {
        el.watermelonBadge.classList.remove('popping');
        void el.watermelonBadge.offsetWidth;
        el.watermelonBadge.classList.add('popping');
        const rect = el.watermelonBadge.getBoundingClientRect();
        popWatermelons(rect.left + rect.width / 2, rect.top + rect.height / 2);
      });
    }

    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(modal); });
    });
    document.querySelectorAll('.modal-close-btn').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.closest('.modal-overlay')));
    });
    document.querySelectorAll('[data-action="open-cmd"]').forEach(btn => {
      btn.addEventListener('click', (e) => { e.preventDefault(); window.openCommandPalette(); });
    });
    document.querySelectorAll('.writing-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        const url = card.getAttribute('data-article-url');
        if (url) window.location.href = url;
      });
    });

    window.addEventListener('hashchange', () => {
      if (el.views.length > 0) navigateTo(window.location.hash.replace('#', '') || 'home');
    });
  }

  function printHeader(title) {
    const border = '='.repeat(40);
    const pad = Math.max(0, Math.floor((border.length - title.length) / 2));
    const centered = ' '.repeat(pad) + title;
    console.log(
      `%c${border}\n${centered}\n${border}`,
      'color: #00f0ff; font-weight: bold; font-family: monospace;'
    );
  }

  function init() {
    printHeader('DEPLOYMENT STARTED');
    applyTheme(state.themeMode);
    initKeyboard();
    initCommandPalette();
    setupListeners();
    initSidebarResizer();

    if (state.sidebarWidth) applySidebarWidth(state.sidebarWidth);
    if (state.sidebarHidden && window.innerWidth > 900) {
      document.documentElement.classList.add('sidebar-hidden');
      document.body.classList.add('sidebar-hidden');
    }

    window.addEventListener('resize', () => {
      const hide = window.innerWidth > 900 && state.sidebarHidden;
      document.documentElement.classList.toggle('sidebar-hidden', hide);
      document.body.classList.toggle('sidebar-hidden', hide);
    });

    renderMixerPresets();
    try {
      const saved = localStorage.getItem('mixed-color-palette');
      if (saved) applyCustomPalette(JSON.parse(saved), false);
      else renderMixerSwatches();
    } catch (_) {
      renderMixerSwatches();
    }

    if (el.views.length > 0) {
      navigateTo(window.location.hash.replace('#', '') || 'home');
    }
  }

  window.toggleSidebar = toggleSidebar;
  window.resetSidebarWidth = resetSidebarWidth;
  window.mixRandomColors = mixRandomColors;
  window.resetColorsToDefault = resetColorsToDefault;
  window.navigateTo = navigateTo;
  window.popWatermelons = popWatermelons;
  window.openColorMixer = () => {
    openModal(el.colorMixerModal);
    renderMixerSwatches();
    renderMixerPresets();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
