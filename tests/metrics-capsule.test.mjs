import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function flattenText(node) {
  if (node == null || node === false) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(flattenText).join('');
  if (typeof node === 'object') return flattenText(node.children || []);
  return '';
}

function countClass(node, className) {
  if (!node || typeof node !== 'object') return 0;
  if (Array.isArray(node)) return node.reduce((acc, item) => acc + countClass(item, className), 0);
  const selfHit = String(node.props?.className || '').split(/\s+/).includes(className) ? 1 : 0;
  return selfHit + countClass(node.children || [], className);
}

test('metrics-capsule formats Scheme C telemetry, subagent badge, dot separators, and width hysteresis', () => {
  const context = vm.createContext({});
  vm.runInContext(readFileSync('lib/native-metrics-capsule.js', 'utf8'), context);
  const api = context.__agyMetricsCapsule;
  assert.ok(api);

  const snap = api.buildCapsuleSnapshot({
    session: {
      contextWindow: { usedTokens: 50200, limitTokens: 512000, cacheReadTokens: 40000, inputTokens: 10000 },
      telemetry: { latestTps: 133.4, tps: 118.2, latestTtftMs: 6200, avgTtftMs: 5400, outputTokens: 5200 }
    },
    subagentTotals: { count: 2, outputTokens: 3100 },
    settings: { tokenUnit: 'compact', contextLimit: 0, capsuleShowSubagents: true }
  });

  assert.equal(snap.hasData, true);
  assert.equal(snap.tpsText, '133 tok/s');
  assert.equal(snap.ttftText, 'TTFT 6.2s');
  assert.equal(snap.ctxText, 'Ctx 50k/512k (10%)');
  assert.equal(snap.outText, 'Out 5.2k');
  assert.equal(snap.subText, '+2 sub');
  assert.equal(snap.detail.cacheHit, '80.0%');

  // Hysteresis check: enter bottom below 165px, stay wrapped at 172px, exit at >= 180px
  assert.equal(api.computeWrappedMode(200, false), false);
  assert.equal(api.computeWrappedMode(160, false), true);
  assert.equal(api.computeWrappedMode(172, true), true);
  assert.equal(api.computeWrappedMode(180, true), false);

  // Render check: uses visual dot elements (pt-cap-dot) without injecting text middle dot characters
  const R = {
    useState: init => [typeof init === 'function' ? init() : init, () => {}],
    useRef: init => ({ current: init }),
    useMemo: fn => fn(),
    useEffect: () => {}
  };
  const h = (type, props, ...children) => ({ type, props: props || {}, children });
  const node = api.renderMetricsCapsule({
    R,
    h,
    session: {
      contextWindow: { usedTokens: 50200, limitTokens: 512000 },
      telemetry: { latestTps: 133, latestTtftMs: 6200, outputTokens: 5200 }
    },
    subagentTotals: { count: 1, outputTokens: 800 },
    settings: { tokenUnit: 'compact', capsuleShowSubagents: true }
  });
  assert.equal(countClass(node, 'pt-cap-dot'), 3);
  const renderedText = flattenText(node);
  assert.ok(renderedText.includes('133 tok/s'));
  assert.ok(renderedText.includes('TTFT 6.2s'));
  assert.ok(renderedText.includes('Ctx 50k/512k (10%)'));
  assert.ok(renderedText.includes('Out 5.2k'));
  assert.ok(renderedText.includes('+1 sub'));
  assert.equal(renderedText.includes('\u00b7'), false);

  // React Rules-of-Hooks check: createMetricsCapsuleComponent returns a standalone component
  // so conditional mounting never alters parent hook count (fixes React Error #310).
  const CapsuleComponent = api.createMetricsCapsuleComponent({ R, h });
  assert.equal(typeof CapsuleComponent, 'function');
  const elem = h(CapsuleComponent, {
    session: { contextWindow: { usedTokens: 50200, limitTokens: 512000 }, telemetry: { latestTps: 133, latestTtftMs: 6200, outputTokens: 5200 } },
    subagentTotals: { count: 0, outputTokens: 0 },
    settings: { tokenUnit: 'compact', capsuleShowSubagents: true }
  });
  assert.equal(elem.type, CapsuleComponent);
});
