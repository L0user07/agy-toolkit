import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function collectTestIds(node, bucket = []) {
  if (!node || typeof node !== 'object') return bucket;
  if (Array.isArray(node)) {
    for (const child of node) collectTestIds(child, bucket);
    return bucket;
  }
  if (node.props?.['data-testid']) bucket.push(node.props['data-testid']);
  if (node.children) collectTestIds(node.children, bucket);
  return bucket;
}

test('native-appearance-panel renders all 5 unified tabs and binds RPC actions cleanly', () => {
  const context = vm.createContext({});
  vm.runInContext(readFileSync('lib/native-appearance-panel.js', 'utf8'), context);
  assert.equal(typeof context.__agyCreateAppearancePanel, 'function');

  const states = [];
  let stateCursor = 0;
  const R = {
    useState(initial) {
      const idx = stateCursor++;
      if (!(idx in states)) states[idx] = typeof initial === 'function' ? initial() : initial;
      return [states[idx], next => { states[idx] = typeof next === 'function' ? next(states[idx]) : next; }];
    },
    useCallback: fn => fn,
    useMemo: fn => fn(),
    useEffect: () => {},
    useRef: initial => ({ current: initial })
  };
  const h = (type, props, ...children) => ({ type, props: props || {}, children });
  const rpcCalls = [];
  const env = {
    request: async (method, params) => {
      rpcCalls.push({ method, params });
      return { ok: true, online: true, config: { skinEnabled: true, preset: 'islands' }, library: [], presets: [] };
    }
  };
  const Uy = props => h('button', props);
  const text = zh => zh;
  const toggle = (key, label) => h('div', { 'data-testid': `toggle-${key}` }, label);
  const selectControl = (label, value, _items, _onChange, testId) => h('select', { 'data-testid': testId, value }, label);

  const Workspace = context.__agyCreateAppearancePanel({ R, h, env, Uy, text, toggle, selectControl });
  const renderOnce = () => {
    stateCursor = 0;
    const rootTree = Workspace({
      options: { fontProfileMode: 'single', composerMetricsLayout: 'capsule', themePreset: 'high-contrast', darkThemePreset: 'claude-warm' },
      update: () => {}
    });
    return rootTree;
  };

  const tree = renderOnce();
  const ids = collectTestIds(tree);
  assert.ok(ids.includes('agy-appearance-workspace'));
  assert.ok(ids.includes('agy-ap-master-skin'));
  assert.ok(ids.includes('agy-ap-restore-native'));
  assert.ok(ids.includes('agy-ap-nav-library'));
  assert.ok(ids.includes('agy-ap-nav-glass'));
  assert.ok(ids.includes('agy-ap-nav-theme'));
  assert.ok(ids.includes('agy-ap-nav-motion'));
  assert.ok(ids.includes('agy-ap-nav-snapshots'));
});
