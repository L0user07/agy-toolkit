import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { mergeThinkingPromptRule, syncThinkingPromptRule } from '../lib/thinking-prompt-rule.mjs';

function createMockDom() {
  const elements = new Map();
  const listeners = new Map();
  const head = {
    appendChild(el) {
      if (el.id) elements.set(el.id, el);
      return el;
    }
  };
  const document = {
    head,
    documentElement: { classList: { contains: cls => cls === 'dark' }, getAttribute: () => 'dark' },
    body: { classList: { contains: cls => cls === 'dark' }, getAttribute: () => 'dark' },
    createElement: tag => ({
      tagName: tag.toUpperCase(),
      id: '',
      textContent: '',
      remove() { if (this.id) elements.delete(this.id); }
    }),
    getElementById: id => elements.get(id) || null,
    querySelector: () => null
  };
  const windowObj = {
    addEventListener(type, fn) {
      const list = listeners.get(type) || [];
      list.push(fn);
      listeners.set(type, list);
    },
    removeEventListener(type, fn) {
      const list = listeners.get(type) || [];
      listeners.set(type, list.filter(item => item !== fn));
    },
    dispatchKey(event) {
      for (const fn of listeners.get('keydown') || []) fn(event);
    }
  };
  return { document, windowObj, elements };
}

test('native-theme-sync injects bookish presets, 4-layer fonts, browser-hole exclusions, and coordinates Prism skin', () => {
  const { document, windowObj, elements } = createMockDom();
  const reported = [];
  const context = vm.createContext({ document, window: windowObj });
  vm.runInContext(readFileSync('lib/native-theme-sync.js', 'utf8'), context);

  context.__agyThemeSync.configure({
    enabled: true,
    themePreset: 'high-contrast',
    darkThemePreset: 'claude-warm',
    fontProfileMode: 'layered',
    fontUi: 'Anthropic Sans',
    fontBody: 'Anthropic Serif',
    fontMono: 'Anthropic Mono',
    fontComposer: 'Sarasa Mono Slab SC',
    composerWaxSeal: true,
    swarmThemeRelay: true
  }, async (method, params) => {
    reported.push({ method, params });
    return { ok: true };
  });

  const styleEl = elements.get('agy-pt-theme-sync-css');
  assert.ok(styleEl);
  assert.match(styleEl.textContent, /#FCFCFB/);
  assert.match(styleEl.textContent, /#242320/);
  assert.match(styleEl.textContent, /Anthropic Serif/);
  assert.match(styleEl.textContent, /data-has-browser-hole="true"/);
  assert.match(styleEl.textContent, /--pt-wax-accent/);
  assert.equal(reported[0]?.method, 'theme.reportHost');
  assert.equal(reported[0]?.params?.dark, true);

  // When Prism liquid glass becomes active, solid background overrides yield cleanly
  context.__agyThemeSync.applyPrismPayload({ skinEnabled: true, capToken: 'abc123456789012345' });
  assert.equal(context.__agyThemeSync.isPrismSkinActive(), true);
  assert.doesNotMatch(styleEl.textContent, /background-color: #242320/);
  assert.match(styleEl.textContent, /--prism-surface-popover/);

  // Emergency Ctrl+Alt+Shift+R strips skin immediately
  let prevented = false;
  windowObj.dispatchKey({ ctrlKey: true, altKey: true, shiftKey: true, key: 'r', preventDefault: () => { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(context.__agyThemeSync.isPrismSkinActive(), false);
  context.__agyThemeSync.dispose();
});

test('native-healers normalizes Ctrl/Cmd zoom shortcuts without double-stepping', () => {
  const { document, windowObj } = createMockDom();
  let zoomLevel = 0;
  let resetCalls = 0;
  const context = vm.createContext({
    document,
    window: windowObj,
    electronNative: {
      getZoomLevel: () => zoomLevel,
      setZoomLevel: next => { zoomLevel = next; },
      resetZoom: () => { resetCalls += 1; zoomLevel = 0; }
    }
  });
  vm.runInContext(readFileSync('lib/native-healers.js', 'utf8'), context);
  context.__agyNativeHealers.configure({ enabled: true, zoomShortcutsFix: true, coldBootHealer: false });

  windowObj.dispatchKey({ ctrlKey: true, altKey: false, code: 'Equal', key: '=', preventDefault() {}, stopPropagation() {} });
  assert.equal(zoomLevel, 0.5);
  windowObj.dispatchKey({ ctrlKey: true, altKey: false, code: 'Digit0', key: '0', preventDefault() {}, stopPropagation() {} });
  assert.equal(resetCalls, 1);
  assert.equal(zoomLevel, 0);
  context.__agyNativeHealers.dispose();
});

test('thinking-prompt-rule merges and removes managed language block cleanly', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-rule-'));
  try {
    mkdirSync(join(dir, 'rules'), { recursive: true });
    writeFileSync(join(dir, 'plugin.json'), JSON.stringify({ name: 'agy-powertools' }), 'utf8');
    writeFileSync(join(dir, 'rules', 'AGENTS.md'), '# Base Rule\n', 'utf8');

    const added = syncThinkingPromptRule({ pluginDir: dir, enabled: true, nativeThinkingPrompt: true, language: 'zh-CN' });
    assert.equal(added.changed, true);
    assert.match(readFileSync(join(dir, 'rules', 'AGENTS.md'), 'utf8'), /全流程使用中文/);

    const removed = syncThinkingPromptRule({ pluginDir: dir, enabled: true, nativeThinkingPrompt: false, language: 'zh-CN' });
    assert.equal(removed.changed, true);
    assert.equal(readFileSync(join(dir, 'rules', 'AGENTS.md'), 'utf8'), '# Base Rule\n');
    assert.equal(mergeThinkingPromptRule('# Base\n', { enabled: false }), '# Base\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
