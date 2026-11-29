import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPrismService, migrateLegacyPrismData } from '../lib/prism-service.mjs';
import { startSidecarWebUi } from '../lib/sidecar-ui.mjs';
import { collectPackage } from '../lib/package.mjs';

test('migrateLegacyPrismData copies legacy Wallpaper Prism config non-destructively once', () => {
  const root = mkdtempSync(join(tmpdir(), 'agy-prism-migrate-'));
  try {
    const legacyDir = join(root, '.gemini', 'antigravity', 'sidecar_data', 'agy-wallpaper-prism', 'prism_studio', 'data');
    const targetDir = join(root, '.gemini', 'antigravity', 'plugin_data', 'agy-powertools', 'prism');
    mkdirSync(join(legacyDir, 'presets'), { recursive: true });
    writeFileSync(join(legacyDir, 'config.json'), JSON.stringify({ preset: 'crystal', skinEnabled: true }), 'utf8');
    writeFileSync(join(legacyDir, 'presets', 'night.json'), JSON.stringify({ id: 'night', name: 'Night' }), 'utf8');

    const first = migrateLegacyPrismData(targetDir, { home: root, env: {} });
    assert.equal(first.migrated, true);
    assert.equal(first.source, legacyDir);
    assert.equal(JSON.parse(readFileSync(join(targetDir, 'config.json'), 'utf8')).preset, 'crystal');
    assert.equal(existsSync(join(targetDir, 'presets', 'night.json')), true);
    assert.equal(existsSync(join(legacyDir, 'config.json')), true);

    const second = migrateLegacyPrismData(targetDir, { home: root, env: {} });
    assert.equal(second.migrated, false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('single-sidecar prismService handles presets, canary trip/reset, and fail-closed HTTP routes', async () => {
  const root = mkdtempSync(join(tmpdir(), 'agy-prism-svc-'));
  const dataDir = join(root, 'plugin_data');
  let pickedRegion = '';
  const prismService = createPrismService({
    dataDir,
    home: root,
    env: {},
    openExternalUrl: async () => {},
    onInspectorPick: info => { pickedRegion = info.regionId; }
  });
  let closeUi = null;
  try {
    const boot = await prismService.getBootstrap();
    assert.equal(boot.ok, true);
    assert.equal(boot.online, true);
    assert.ok(Array.isArray(boot.regions) && boot.regions.length === 12);

    const applied = await prismService.handleRpcCall('prism.applyPreset', { presetId: 'crisp' });
    assert.equal(applied.ok, true);
    assert.equal(applied.config.preset, 'crisp');

    prismService.canary.trip('simulated-crash');
    const trippedPayload = await prismService.getClientPayload();
    assert.equal(trippedPayload.skinEnabled, false);

    await prismService.handleRpcCall('prism.resetCanary', {});
    assert.equal(prismService.canary.get().state, 'idle');

    const picked = await prismService.handleRpcCall('prism.inspectorPicked', { regionId: 'composer' });
    assert.equal(picked.regionId, 'composer');
    assert.equal(pickedRegion, 'composer');

    const testPort = 43000 + Math.floor(Math.random() * 10000);
    closeUi = await startSidecarWebUi({
      port: testPort,
      token: 'unit-sidecar-token',
      version: '2.17.2',
      prismService
    });
    const base = `http://127.0.0.1:${testPort}`;

    const unauthEditor = await fetch(`${base}/prism/visual-editor?cap=wrong-token`);
    assert.equal(unauthEditor.status, 401);

    const authEditor = await fetch(`${base}/prism/visual-editor?cap=${prismService.capToken}&region=sidebar`);
    assert.equal(authEditor.status, 200);
    const html = await authEditor.text();
    assert.match(html, /12 区域液态玻璃可视化编辑器/);

    const badRpc = await fetch(`${base}/prism/host/0000000000000000/rpc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method: 'prism.status' })
    });
    assert.equal(badRpc.status, 401);

    const okRpc = await fetch(`${base}/prism/host/${prismService.capToken}/rpc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method: 'prism.status' })
    });
    assert.equal(okRpc.status, 200);
    const rpcBody = await okRpc.json();
    assert.equal(rpcBody.ok, true);
    assert.equal(rpcBody.preset, 'crisp');
  } finally {
    if (closeUi) await closeUi();
    await prismService.close();
    rmSync(root, { recursive: true, force: true });
  }
});

test('unified release package ships single sidecar and embeds all Prism engine modules', () => {
  const bundle = collectPackage(process.cwd());
  const paths = bundle.files.map(entry => entry.path);
  const sidecarManifests = paths.filter(filePath => filePath.endsWith('/sidecar.json'));
  assert.deepEqual(sidecarManifests, ['sidecars/inspector/sidecar.json']);
  assert.ok(paths.includes('lib/prism-service.mjs'));
  assert.ok(paths.includes('lib/native-appearance-panel.js'));
  assert.ok(paths.includes('lib/native-metrics-capsule.js'));
  assert.ok(paths.includes('lib/native-theme-sync.js'));
  assert.ok(paths.includes('lib/native-healers.js'));
  assert.ok(paths.includes('prism/src/engine/index.mjs'));
  assert.ok(paths.includes('prism/src/host/index.mjs'));
});
