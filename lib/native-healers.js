// 轻量级宿主自愈模块（缩放快捷键防双倍修复 + 冷启动内嵌兜底包 ETag 零流量安全自愈）
(() => {
  const ZOOM_STEP = 0.5;
  const ZOOM_MIN = -3;
  const ZOOM_MAX = 4;

  let zoomHandler = null;
  let bootHealTimer = null;
  let bootEtagSnapshot = '';
  let lastSettings = {};

  function hasUnsavedComposerDraft() {
    if (typeof document === 'undefined') return false;
    const editable = document.querySelector('[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"], [data-testid="composer-input"]');
    if (!editable) return false;
    const textContent = String(editable.textContent || editable.value || '').trim();
    return textContent.length > 0;
  }

  function hasBlockingOverlay() {
    if (typeof document === 'undefined') return false;
    return Boolean(document.querySelector('[role="dialog"], [role="alertdialog"], [data-testid="modal-backdrop"]'));
  }

  function installZoomShortcutFix() {
    if (zoomHandler || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    zoomHandler = event => {
      if (lastSettings.enabled === false || lastSettings.zoomShortcutsFix === false) return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const nativeApi = globalThis.electronNative;
      if (!nativeApi || typeof nativeApi.getZoomLevel !== 'function' || typeof nativeApi.setZoomLevel !== 'function') return;
      const code = event.code || '';
      const key = event.key || '';
      let delta = 0;
      let isReset = false;
      if (code === 'Equal' || code === 'NumpadAdd' || key === '+' || key === '=') delta = ZOOM_STEP;
      else if (code === 'Minus' || code === 'NumpadSubtract' || key === '-') delta = -ZOOM_STEP;
      else if (code === 'Digit0' || code === 'Numpad0' || key === '0') isReset = true;
      else return;
      event.preventDefault();
      event.stopPropagation();
      try {
        if (isReset) {
          if (typeof nativeApi.resetZoom === 'function') nativeApi.resetZoom();
          else nativeApi.setZoomLevel(0);
          return;
        }
        const currentLevel = Number(nativeApi.getZoomLevel() || 0);
        const clamped = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round((currentLevel + delta) * 10) / 10));
        nativeApi.setZoomLevel(clamped);
      } catch (zoomErr) {
        void zoomErr;
      }
    };
    window.addEventListener('keydown', zoomHandler, true);
  }

  async function probeMainBundleEtag() {
    if (typeof fetch !== 'function') return '';
    try {
      const response = await fetch('/main.js', { method: 'HEAD', cache: 'no-store' });
      if (!response?.ok) return '';
      return String(response.headers?.get?.('etag') || response.headers?.get?.('last-modified') || '').trim();
    } catch (probeErr) {
      void probeErr;
      return '';
    }
  }

  function scheduleColdBootHealer() {
    if (bootHealTimer || lastSettings.enabled === false || !lastSettings.coldBootHealer) return;
    if (typeof location === 'undefined' || !/^https?:\/\/(?:127\.0\.0\.1|localhost)/i.test(location.origin || '')) return;
    void probeMainBundleEtag().then(initialTag => {
      if (!initialTag) return;
      bootEtagSnapshot = initialTag;
      bootHealTimer = setTimeout(async () => {
        bootHealTimer = null;
        if (lastSettings.enabled === false || !lastSettings.coldBootHealer) return;
        const freshTag = await probeMainBundleEtag();
        if (!freshTag || freshTag === bootEtagSnapshot) return;
        if (hasUnsavedComposerDraft() || hasBlockingOverlay()) return;
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
        try {
          location.reload();
        } catch (reloadErr) {
          void reloadErr;
        }
      }, 4500);
    });
  }

  globalThis.__agyNativeHealers = {
    configure(settings = {}) {
      lastSettings = { ...lastSettings, ...settings };
      if (lastSettings.enabled !== false && lastSettings.zoomShortcutsFix !== false) {
        installZoomShortcutFix();
      }
      if (lastSettings.enabled !== false && lastSettings.coldBootHealer) {
        scheduleColdBootHealer();
      } else if (bootHealTimer) {
        clearTimeout(bootHealTimer);
        bootHealTimer = null;
      }
    },
    hasUnsavedComposerDraft,
    dispose() {
      if (zoomHandler && typeof window !== 'undefined') {
        window.removeEventListener('keydown', zoomHandler, true);
        zoomHandler = null;
      }
      if (bootHealTimer) {
        clearTimeout(bootHealTimer);
        bootHealTimer = null;
      }
    }
  };
})();
