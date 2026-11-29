// 视觉、昼夜书卷色板、四层角色字体、输入框三态聚焦外框与 Prism 液态玻璃宿主协调层
(() => {
  const STYLE_ID = 'agy-pt-theme-sync-css';
  const NOT_HOLE = ':not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"]):not(.surface-opaque):not(.browser-hole-ancestor)';

  const LIGHT_PALETTES = {
    'high-contrast': {
      bg: '#FCFCFB',
      sidebar: '#F7F5F0',
      surface: '#F4F1EA',
      fg: '#0A0A0A',
      muted: '#57534E',
      border: 'rgba(28, 25, 23, 0.12)',
      accent: '#7A1F1A',
      wax: '#74221A',
      waxSoft: 'rgba(116, 34, 26, 0.28)'
    },
    'claude-clean': {
      bg: '#FFFFFF',
      sidebar: '#F9F8F6',
      surface: '#F4F3EF',
      fg: '#141413',
      muted: '#5E5D59',
      border: 'rgba(20, 20, 19, 0.10)',
      accent: '#C96442',
      wax: '#B85432',
      waxSoft: 'rgba(184, 84, 50, 0.26)'
    },
    parchment: {
      bg: '#F4EFE4',
      sidebar: '#EBE4D4',
      surface: '#E6DEC9',
      fg: '#1F1A14',
      muted: '#615648',
      border: 'rgba(61, 46, 28, 0.16)',
      accent: '#7A1F1A',
      wax: '#7A1F1A',
      waxSoft: 'rgba(122, 31, 26, 0.30)'
    }
  };

  const DARK_PALETTES = {
    onyx: {
      bg: '#070708',
      sidebar: '#111114',
      surface: '#16171C',
      fg: '#F3F4F6',
      muted: '#9CA3AF',
      border: 'rgba(255, 255, 255, 0.10)',
      accent: '#2F71E3',
      wax: '#2F71E3',
      waxSoft: 'rgba(47, 113, 227, 0.42)'
    },
    'claude-warm': {
      bg: '#242320',
      sidebar: '#1B1A18',
      surface: '#2C2A26',
      fg: '#F3F0E4',
      muted: '#A8A297',
      border: 'rgba(243, 240, 228, 0.11)',
      accent: '#D97757',
      wax: '#D97757',
      waxSoft: 'rgba(217, 119, 87, 0.44)'
    }
  };

  function quoteFont(name) {
    const clean = String(name || '').trim().replaceAll('"', '\\"');
    return clean ? `"${clean}"` : '';
  }

  function detectHostDarkMode() {
    if (typeof document === 'undefined') return false;
    const root = document.documentElement;
    const body = document.body;
    const themeAttr = String(body?.getAttribute?.('data-agy-theme') || root?.getAttribute?.('data-theme') || '').toLowerCase();
    if (themeAttr.includes('dark')) return true;
    if (themeAttr.includes('light')) return false;
    if (root?.classList?.contains('dark') || body?.classList?.contains('dark')) return true;
    if (root?.classList?.contains('light') || body?.classList?.contains('light')) return false;
    return Boolean(globalThis.matchMedia?.('(prefers-color-scheme: dark)')?.matches);
  }

  function buildPaletteRules(settings, prismSkinActive) {
    const lightPreset = LIGHT_PALETTES[settings.themePreset] || null;
    const darkPreset = DARK_PALETTES[settings.darkThemePreset] || null;
    const chunks = [];
    if (lightPreset && !prismSkinActive) {
      chunks.push(`
html:not(.dark) body${NOT_HOLE},
body[data-agy-theme="light"]${NOT_HOLE} {
  --background: ${lightPreset.bg} !important;
  --sidebar: ${lightPreset.sidebar} !important;
  --card: ${lightPreset.surface} !important;
  --foreground: ${lightPreset.fg} !important;
  --muted-foreground: ${lightPreset.muted} !important;
  --border: ${lightPreset.border} !important;
  --pt-wax-accent: ${lightPreset.wax};
  --pt-wax-soft: ${lightPreset.waxSoft};
  background-color: ${lightPreset.bg} !important;
  color: ${lightPreset.fg} !important;
}
html:not(.dark) .bg-sidebar${NOT_HOLE},
body[data-agy-theme="light"] .bg-sidebar${NOT_HOLE} {
  background-color: ${lightPreset.sidebar} !important;
}`);
    } else if (lightPreset) {
      chunks.push(`html:not(.dark) { --pt-wax-accent: ${lightPreset.wax}; --pt-wax-soft: ${lightPreset.waxSoft}; }`);
    }
    if (darkPreset && !prismSkinActive) {
      chunks.push(`
html.dark body${NOT_HOLE},
body.dark${NOT_HOLE},
body[data-agy-theme="dark"]${NOT_HOLE} {
  --background: ${darkPreset.bg} !important;
  --sidebar: ${darkPreset.sidebar} !important;
  --card: ${darkPreset.surface} !important;
  --foreground: ${darkPreset.fg} !important;
  --muted-foreground: ${darkPreset.muted} !important;
  --border: ${darkPreset.border} !important;
  --pt-wax-accent: ${darkPreset.wax};
  --pt-wax-soft: ${darkPreset.waxSoft};
  background-color: ${darkPreset.bg} !important;
  color: ${darkPreset.fg} !important;
}
html.dark .bg-sidebar${NOT_HOLE},
body.dark .bg-sidebar${NOT_HOLE},
body[data-agy-theme="dark"] .bg-sidebar${NOT_HOLE} {
  background-color: ${darkPreset.sidebar} !important;
}`);
    } else if (darkPreset) {
      chunks.push(`html.dark, body.dark { --pt-wax-accent: ${darkPreset.wax}; --pt-wax-soft: ${darkPreset.waxSoft}; }`);
    }
    return chunks.join('\n');
  }

  function buildLayeredFontRules(settings) {
    if (settings.fontProfileMode !== 'layered') return '';
    const uiFont = quoteFont(settings.fontUi);
    const bodyFont = quoteFont(settings.fontBody);
    const monoFont = quoteFont(settings.fontMono);
    const composerFont = quoteFont(settings.fontComposer);
    const rules = [];
    if (uiFont) {
      rules.push(`:root, body, body[data-agy-font] { --font-sans: ${uiFont}, system-ui, -apple-system, sans-serif !important; --vscode-font-family: ${uiFont}, system-ui, sans-serif !important; }`);
    }
    if (bodyFont) {
      rules.push(`[data-markdown-root], .planner-response-text, .markdown-body { font-family: ${bodyFont}, Georgia, serif !important; font-variation-settings: normal !important; }`);
    }
    if (monoFont) {
      rules.push(`:root, body, pre, code, .monaco-editor { --font-mono: ${monoFont}, ui-monospace, SFMono-Regular, Consolas, monospace !important; --editor-font-family: ${monoFont}, ui-monospace, Consolas, monospace !important; }`);
    }
    if (composerFont) {
      rules.push(`[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"], [data-testid="composer-input"] { font-family: ${composerFont}, var(--font-sans) !important; }`);
    }
    return rules.join('\n');
  }

  function buildWaxSealRules(settings) {
    if (!settings.composerWaxSeal) return '';
    return `
:root { --pt-wax-accent: #74221A; --pt-wax-soft: rgba(116, 34, 26, 0.30); }
html.dark, body.dark { --pt-wax-accent: #2F71E3; --pt-wax-soft: rgba(47, 113, 227, 0.42); }
[id="antigravity.agentSidePanelInputBox"] {
  border-width: 1.5px !important;
  transition: border-color 180ms ease, box-shadow 180ms ease;
}
[id="antigravity.agentSidePanelInputBox"]:hover {
  border-color: var(--pt-wax-soft) !important;
}
[id="antigravity.agentSidePanelInputBox"]:focus-within {
  border-color: var(--pt-wax-accent) !important;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--pt-wax-accent) 18%, transparent) !important;
}`;
  }

  function buildPrismInteropRules(prismSkinActive) {
    if (!prismSkinActive) return '';
    return `
/* 统一 Powertools 浮窗与 Prism 液态玻璃材质协同，同时确保底板透明不遮挡 z-index:-1 壁纸层 */
html[data-agy-prism-skin="on"],
html[data-agy-prism-skin="on"] body${NOT_HOLE} {
  background: transparent !important;
  background-color: transparent !important;
}
.pt-pop, .pt-qp-pop, .pt-cap-tip {
  background-color: var(--prism-surface-popover, var(--background)) !important;
  backdrop-filter: var(--prism-popover-backdrop, blur(14px)) !important;
  -webkit-backdrop-filter: var(--prism-popover-backdrop, blur(14px)) !important;
  border-color: var(--prism-border-popover, var(--border)) !important;
}`;
  }

  let currentSettings = {};
  let prismSkinActive = false;
  let lastReportedDark = null;
  let themeObserver = null;
  let escHits = [];
  let keydownHandler = null;
  let requestBridge = null;
  let lastPrismPayload = null;
  const pickListeners = new Set();

  function syncStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    let styleEl = document.getElementById(STYLE_ID);
    if (currentSettings.enabled === false) {
      if (styleEl) styleEl.textContent = '';
      return;
    }
    const cssText = [
      buildPaletteRules(currentSettings, prismSkinActive),
      buildLayeredFontRules(currentSettings),
      buildWaxSealRules(currentSettings),
      buildPrismInteropRules(prismSkinActive)
    ].filter(Boolean).join('\n');
    if (!cssText) {
      if (styleEl) styleEl.textContent = '';
      return;
    }
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = STYLE_ID;
      document.head.appendChild(styleEl);
    }
    if (styleEl.textContent !== cssText) styleEl.textContent = cssText;
  }

  function reportHostTheme(force = false) {
    if (!requestBridge || currentSettings.swarmThemeRelay === false || currentSettings.enabled === false) return;
    const dark = detectHostDarkMode();
    if (!force && dark === lastReportedDark) return;
    lastReportedDark = dark;
    void requestBridge('theme.reportHost', {
      dark,
      themePreset: currentSettings.themePreset || 'native',
      darkThemePreset: currentSettings.darkThemePreset || 'native'
    }).catch(reportErr => { void reportErr; });
  }

  function ensurePrismCallBridge() {
    if (typeof globalThis.__agyPrismCall === 'function') return;
    globalThis.__agyPrismCall = rawMessage => {
      if (!requestBridge) return;
      try {
        const parsed = typeof rawMessage === 'string' ? JSON.parse(rawMessage) : rawMessage;
        const method = parsed?.method || '';
        const params = parsed?.params || {};
        if (!method) return;
        const normalizedMethod = method.startsWith('prism.') ? method : `prism.${method}`;
        void requestBridge(normalizedMethod, params).then(reply => {
          if (parsed?.id && typeof globalThis.__agyPrismPanel?.receive === 'function') {
            globalThis.__agyPrismPanel.receive({ id: parsed.id, result: reply });
          }
        }).catch(bridgeErr => { void bridgeErr; });
      } catch (parseErr) {
        void parseErr;
      }
    };
  }

  function applyPrismPayload(payload) {
    lastPrismPayload = payload || null;
    prismSkinActive = Boolean(payload && payload.skinEnabled !== false && currentSettings.enabled !== false);
    if (payload?.capToken) globalThis.__agyPrismCapToken = payload.capToken;
    if (payload?.rpcUrl) globalThis.__agyPrismRpcUrl = payload.rpcUrl;
    if (payload?.hostOrigin) globalThis.__agyPrismHostBase = `${payload.hostOrigin}/prism/host/${payload.capToken || ''}`;
    ensurePrismCallBridge();
    if (typeof globalThis.__agyPrism?.applyPayload === 'function') {
      try {
        globalThis.__agyPrism.applyPayload(prismSkinActive ? payload : { ...(payload || {}), skinEnabled: false });
      } catch (applyErr) {
        void applyErr;
      }
    }
    if (typeof globalThis.__agyPrismPanel?.syncState === 'function' && payload) {
      try {
        globalThis.__agyPrismPanel.syncState(payload);
      } catch (panelErr) {
        void panelErr;
      }
    }
    syncStyles();
  }

  function handleEmergencyHotkeys(event) {
    if (event.ctrlKey && event.altKey && event.shiftKey && String(event.key || '').toLowerCase() === 'r') {
      event.preventDefault();
      if (requestBridge) void requestBridge('prism.restore', {}).catch(err => { void err; });
      applyPrismPayload({ ...(lastPrismPayload || {}), skinEnabled: false });
      return;
    }
    if (event.ctrlKey && event.altKey && !event.shiftKey && String(event.key || '').toLowerCase() === 'w') {
      if (typeof globalThis.__agyPrismPanel?.toggle === 'function') {
        event.preventDefault();
        globalThis.__agyPrismPanel.toggle();
      }
      return;
    }
    if (event.key === 'Escape' && prismSkinActive) {
      const now = Date.now();
      escHits = escHits.filter(ts => now - ts <= 1200);
      escHits.push(now);
      if (escHits.length >= 4) {
        escHits = [];
        if (requestBridge) void requestBridge('prism.restore', {}).catch(err => { void err; });
        applyPrismPayload({ ...(lastPrismPayload || {}), skinEnabled: false });
      }
    }
  }

  function installObservers() {
    if (typeof document === 'undefined') return;
    if (!themeObserver && typeof MutationObserver === 'function') {
      themeObserver = new MutationObserver(() => {
        syncStyles();
        reportHostTheme(false);
      });
      if (document.documentElement) {
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
      }
      if (document.body) {
        themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-agy-theme'] });
      }
    }
    if (!keydownHandler && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      keydownHandler = handleEmergencyHotkeys;
      window.addEventListener('keydown', keydownHandler, true);
    }
  }

  let hostSyncRequested = false;

  globalThis.__agyThemeSync = {
    configure(nextSettings = {}, bridgeFn = null) {
      if (typeof bridgeFn === 'function') requestBridge = bridgeFn;
      currentSettings = { ...currentSettings, ...nextSettings };
      installObservers();
      if (currentSettings.enabled === false && lastPrismPayload) {
        applyPrismPayload({ ...lastPrismPayload, skinEnabled: false });
      } else {
        syncStyles();
      }
      reportHostTheme(true);
      if (requestBridge && currentSettings.enabled !== false && !hostSyncRequested && !globalThis.__agyPrism) {
        hostSyncRequested = true;
        void requestBridge('prism.syncHost', {}).catch(syncErr => { void syncErr; });
      }
    },
    applyPrismPayload,
    notifyPickedRegion(regionId) {
      for (const listener of pickListeners) {
        try { listener(regionId); } catch (err) { void err; }
      }
    },
    onPickedRegion(listener) {
      if (typeof listener !== 'function') return () => {};
      pickListeners.add(listener);
      return () => pickListeners.delete(listener);
    },
    detectHostDarkMode,
    isPrismSkinActive: () => prismSkinActive,
    dispose() {
      if (themeObserver) {
        themeObserver.disconnect();
        themeObserver = null;
      }
      if (keydownHandler && typeof window !== 'undefined') {
        window.removeEventListener('keydown', keydownHandler, true);
        keydownHandler = null;
      }
      const styleEl = typeof document !== 'undefined' ? document.getElementById(STYLE_ID) : null;
      if (styleEl) styleEl.remove();
      try { globalThis.__agyPrism?.destroy?.(); } catch (err) { void err; }
      try { globalThis.__agyPrismPanel?.destroy?.(); } catch (err) { void err; }
      try { globalThis.__agyPrismInspector?.destroy?.(); } catch (err) { void err; }
      pickListeners.clear();
    }
  };
})();
