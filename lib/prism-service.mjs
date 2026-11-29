import { execFile } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { atomicWriteFile } from './atomic-fs.mjs';
import { createWallpaperPrismEngine } from '../prism/src/engine/index.mjs';
import {
  buildClientSkinPayload,
  getHostInspectorScript,
  getHostPanelScript,
  getHostSkinScript
} from '../prism/src/host/index.mjs';
import {
  DEFAULT_CONFIG,
  GLASS_STYLES,
  PLUGIN_VERSION as PRISM_ENGINE_VERSION,
  REGION_IDS,
  SCENE_PRESETS,
  SCENE_PRESET_IDS,
  SIDEBAR_LIST_STYLES
} from '../prism/src/shared/schema.mjs';

const MODULE_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_PLUGIN_ROOT = resolve(MODULE_DIR, '..');
const MIGRATABLE_FILES = Object.freeze(['config.json', 'presets', 'uploads', 'intro']);
const CANARY_MAX_STRIKES = 2;

export const PRISM_REGION_IDS = Object.freeze([...REGION_IDS]);
export const PRISM_SCENE_PRESET_IDS = Object.freeze([...SCENE_PRESET_IDS]);
export const PRISM_GLASS_STYLES = Object.freeze([...GLASS_STYLES]);
export const PRISM_SIDEBAR_STYLES = Object.freeze([...SIDEBAR_LIST_STYLES]);

function resolveLegacyPrismDirs({ home = homedir(), env = process.env } = {}) {
  const appDataDir = String(env?.ANTIGRAVITY_APP_DATA_DIR || '').trim()
    ? resolve(String(env.ANTIGRAVITY_APP_DATA_DIR).trim())
    : join(resolve(home), '.gemini', 'antigravity');
  return [
    join(appDataDir, 'sidecar_data', 'agy-powertools', 'prism_studio', 'data'),
    join(appDataDir, 'sidecar_data', 'agy-wallpaper-prism', 'prism_studio', 'data'),
    join(resolve(home), '.agy-wallpaper-prism')
  ];
}

export function migrateLegacyPrismData(targetDir, { home = homedir(), env = process.env } = {}) {
  const targetConfigPath = join(targetDir, 'config.json');
  if (existsSync(targetConfigPath)) {
    return { migrated: false, source: null };
  }
  const sourceDir = resolveLegacyPrismDirs({ home, env }).find(dir => existsSync(join(dir, 'config.json')));
  if (!sourceDir || resolve(sourceDir) === resolve(targetDir)) {
    return { migrated: false, source: null };
  }
  mkdirSync(targetDir, { recursive: true });
  for (const entryName of MIGRATABLE_FILES) {
    const srcEntry = join(sourceDir, entryName);
    const dstEntry = join(targetDir, entryName);
    if (!existsSync(srcEntry) || existsSync(dstEntry)) continue;
    try {
      cpSync(srcEntry, dstEntry, { recursive: true, force: false, errorOnExist: false });
    } catch (copyError) {
      void copyError;
    }
  }
  return { migrated: true, source: sourceDir };
}

function createCanaryStore(prismDataDir) {
  const canaryPath = join(prismDataDir, 'canary.json');
  const readCanary = () => {
    try {
      if (!existsSync(canaryPath)) {
        return { state: 'idle', strikes: 0, trippedAt: 0, reason: '' };
      }
      const parsed = JSON.parse(readFileSync(canaryPath, 'utf8'));
      return {
        state: typeof parsed?.state === 'string' ? parsed.state : 'idle',
        strikes: Number.isInteger(parsed?.strikes) ? parsed.strikes : 0,
        trippedAt: Number(parsed?.trippedAt || 0),
        reason: typeof parsed?.reason === 'string' ? parsed.reason : ''
      };
    } catch (readError) {
      void readError;
      return { state: 'idle', strikes: 0, trippedAt: 0, reason: '' };
    }
  };
  const writeCanary = nextState => {
    try {
      atomicWriteFile(canaryPath, JSON.stringify(nextState, null, 2) + '\n', { mode: 0o600 });
    } catch (writeError) {
      void writeError;
    }
    return nextState;
  };
  return {
    get: readCanary,
    arm(reason = 'boot') {
      const current = readCanary();
      if (current.state === 'tripped') return current;
      const nextStrikes = current.state === 'armed' ? current.strikes + 1 : current.strikes;
      if (nextStrikes >= CANARY_MAX_STRIKES) {
        return writeCanary({ state: 'tripped', strikes: nextStrikes, trippedAt: Date.now(), reason });
      }
      return writeCanary({ state: 'armed', strikes: nextStrikes, trippedAt: 0, reason });
    },
    commit() {
      const current = readCanary();
      if (current.state === 'idle' && current.strikes === 0) return current;
      return writeCanary({ state: 'idle', strikes: 0, trippedAt: 0, reason: '' });
    },
    trip(reason = 'host-error') {
      return writeCanary({ state: 'tripped', strikes: CANARY_MAX_STRIKES, trippedAt: Date.now(), reason });
    },
    reset() {
      return writeCanary({ state: 'idle', strikes: 0, trippedAt: 0, reason: '' });
    }
  };
}

function launchBrowserUrl(targetUrl, { platform = process.platform, openExternalUrl = null } = {}) {
  if (typeof openExternalUrl === 'function') {
    return Promise.resolve(openExternalUrl(targetUrl)).then(() => ({ ok: true, launched: true }));
  }
  const binary = platform === 'win32'
    ? (process.env.SystemRoot ? `${process.env.SystemRoot}\\System32\\rundll32.exe` : 'rundll32.exe')
    : (platform === 'darwin' ? 'open' : 'xdg-open');
  const launchArgs = platform === 'win32' ? ['url.dll,FileProtocolHandler', targetUrl] : [targetUrl];
  return new Promise((resolveLaunch, rejectLaunch) => {
    execFile(binary, launchArgs, { windowsHide: true }, execError => {
      if (execError) rejectLaunch(execError);
      else resolveLaunch({ ok: true, launched: true });
    });
  });
}

function constantTimeTokenMatch(provided, expected) {
  const providedBuf = Buffer.from(String(provided || ''), 'utf8');
  const expectedBuf = Buffer.from(String(expected || ''), 'utf8');
  if (!expectedBuf.length || providedBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(providedBuf, expectedBuf);
}

function normalizePresetCatalog() {
  return PRISM_SCENE_PRESET_IDS.map(presetId => ({
    id: presetId,
    config: SCENE_PRESETS[presetId] || {}
  }));
}

export function createPrismService({
  dataDir = join(homedir(), '.gemini', 'antigravity', 'plugin_data', 'agy-powertools'),
  home = homedir(),
  env = process.env,
  pluginRoot = DEFAULT_PLUGIN_ROOT,
  openExternalUrl = null,
  onStateChange = null,
  onInspectorPick = null
} = {}) {
  const prismDataDir = join(resolve(dataDir), 'prism');
  const capToken = randomBytes(24).toString('hex');
  const canary = createCanaryStore(prismDataDir);
  const listeners = new Set();
  if (typeof onStateChange === 'function') listeners.add(onStateChange);

  let engine = null;
  let initPromise = null;
  let httpOrigin = '';
  let lastPickedRegion = { regionId: '', at: 0 };
  let migrationInfo = { migrated: false, source: null };

  const notifyListeners = eventPayload => {
    for (const listener of listeners) {
      try {
        listener(eventPayload);
      } catch (listenerError) {
        void listenerError;
      }
    }
  };

  async function ensureReady() {
    if (engine) return engine;
    if (initPromise) return initPromise;
    initPromise = (async () => {
      mkdirSync(prismDataDir, { recursive: true });
      migrationInfo = migrateLegacyPrismData(prismDataDir, { home, env });
      const created = await createWallpaperPrismEngine({
        dataDir: prismDataDir,
        pluginRoot,
        allowLegacyMigration: false,
        autoInit: true
      });
      created.events.on('state', payload => notifyListeners(payload));
      engine = created;
      return created;
    })();
    try {
      return await initPromise;
    } catch (initError) {
      initPromise = null;
      throw initError;
    }
  }

  function buildStatusSnapshot(activeEngine) {
    const config = activeEngine.getConfig();
    const activeItem = activeEngine.getActiveItem();
    const introItem = activeEngine.getIntroItem();
    const canaryState = canary.get();
    const skinEnabled = config.skinEnabled !== false && canaryState.state !== 'tripped';
    return {
      ok: true,
      online: true,
      version: PRISM_ENGINE_VERSION,
      skinEnabled,
      preset: config.preset || DEFAULT_CONFIG.preset,
      introEnabled: Boolean(config.introEnabled),
      wallpaperId: activeItem?.id || config.activeWallpaperId || '',
      wallpaperTitle: activeItem?.title || '',
      wallpaperKind: activeItem?.kind || config.kind || 'none',
      mediaOrigin: activeEngine.getMediaOrigin(),
      httpOrigin,
      canary: canaryState,
      migration: migrationInfo,
      stats: activeEngine.getStats(),
      activeItem,
      introItem,
      lastPickedRegion
    };
  }

  async function getBootstrap() {
    const activeEngine = await ensureReady();
    const library = await activeEngine.listLibrary();
    return {
      ...buildStatusSnapshot(activeEngine),
      config: activeEngine.getConfig(),
      effectiveConfig: activeEngine.getEffectiveConfig(),
      library: library.items,
      presets: activeEngine.listPresets(),
      scenePresets: normalizePresetCatalog(),
      regions: PRISM_REGION_IDS,
      glassStyles: PRISM_GLASS_STYLES,
      sidebarStyles: PRISM_SIDEBAR_STYLES
    };
  }

  async function getClientPayload({ forceDisable = false } = {}) {
    const activeEngine = await ensureReady();
    const config = activeEngine.getConfig();
    const canaryState = canary.get();
    const effectiveConfig = forceDisable || canaryState.state === 'tripped'
      ? { ...config, skinEnabled: false }
      : config;
    const activeItem = activeEngine.getActiveItem();
    const introItem = activeEngine.getIntroItem();
    const mediaOrigin = activeEngine.getMediaOrigin();
    const hostBase = httpOrigin ? `${httpOrigin}/prism/host/${capToken}` : '';
    return buildClientSkinPayload(effectiveConfig, activeItem, mediaOrigin, {
      capToken,
      hostOrigin: httpOrigin,
      rpcUrl: hostBase ? `${hostBase}/rpc` : '',
      introItem
    });
  }

  async function handleRpcCall(method, params = {}) {
    const activeEngine = await ensureReady();
    if (method === 'prism.status' || method === 'getStatus') {
      return buildStatusSnapshot(activeEngine);
    }
    if (method === 'prism.bootstrap' || method === 'getBootstrap') {
      return getBootstrap();
    }
    if (method === 'prism.payload' || method === 'getPayload') {
      return { ok: true, payload: await getClientPayload() };
    }
    if (method === 'prism.toggleSkin' || method === 'skin.toggle') {
      const nextEnabled = Boolean(params.enabled);
      if (nextEnabled && canary.get().state === 'tripped') canary.reset();
      await activeEngine.updateConfig({ skinEnabled: nextEnabled }, { flush: true });
      return { ok: true, status: buildStatusSnapshot(activeEngine), config: activeEngine.getConfig() };
    }
    if (method === 'prism.restore' || method === 'skin.restore') {
      await activeEngine.restoreSkin();
      return { ok: true, status: buildStatusSnapshot(activeEngine), config: activeEngine.getConfig() };
    }
    if (method === 'prism.resetConfig' || method === 'config.reset') {
      await activeEngine.resetConfig();
      return { ok: true, status: buildStatusSnapshot(activeEngine), config: activeEngine.getConfig() };
    }
    if (method === 'prism.updateConfig' || method === 'config.patch') {
      const patch = params.patch && typeof params.patch === 'object' ? params.patch : params;
      await activeEngine.updateConfig(patch, { flush: params.flush !== false });
      return { ok: true, status: buildStatusSnapshot(activeEngine), config: activeEngine.getConfig() };
    }
    if (method === 'prism.applyPreset' || method === 'preset.apply') {
      const presetId = String(params.presetId || '').trim();
      if (!PRISM_SCENE_PRESET_IDS.includes(presetId)) {
        throw new Error('不支持的光学预设');
      }
      await activeEngine.applyPreset(presetId);
      return { ok: true, status: buildStatusSnapshot(activeEngine), config: activeEngine.getConfig() };
    }
    if (method === 'prism.listLibrary' || method === 'library.list') {
      const library = await activeEngine.listLibrary({ forceRescan: Boolean(params.rescan) });
      return { ok: true, items: library.items, stats: library.stats };
    }
    if (method === 'prism.applyWallpaper' || method === 'wallpaper.apply') {
      await activeEngine.applyWallpaper(String(params.wallpaperId || params.id || ''));
      return { ok: true, status: buildStatusSnapshot(activeEngine), config: activeEngine.getConfig() };
    }
    if (method === 'prism.stepWallpaper' || method === 'playlist.step') {
      const direction = Number(params.direction) === -1 ? -1 : 1;
      await activeEngine.stepPlaylist(direction, String(params.reason || 'powertools'));
      return { ok: true, status: buildStatusSnapshot(activeEngine), config: activeEngine.getConfig() };
    }
    if (method === 'prism.updateWallpaperProps') {
      await activeEngine.updateUserProps(String(params.wallpaperId || ''), params.props || {});
      return { ok: true, status: buildStatusSnapshot(activeEngine), config: activeEngine.getConfig() };
    }
    if (method === 'prism.removeUpload') {
      const removed = await activeEngine.removeUpload(String(params.wallpaperId || params.id || ''));
      return { ok: true, items: removed.items, status: buildStatusSnapshot(activeEngine) };
    }
    if (method === 'prism.setIntro') {
      await activeEngine.updateConfig({ introEnabled: Boolean(params.enabled) }, { flush: true });
      return { ok: true, status: buildStatusSnapshot(activeEngine), config: activeEngine.getConfig() };
    }
    if (method === 'prism.clearIntro') {
      await activeEngine.clearIntroVideo();
      return { ok: true, status: buildStatusSnapshot(activeEngine), config: activeEngine.getConfig() };
    }
    if (method === 'prism.browseDirs') {
      return { ok: true, ...activeEngine.browseDirs(String(params.path || '')) };
    }
    if (method === 'prism.setStorageDir') {
      const updated = await activeEngine.setStorageDir(String(params.kind || 'local'), String(params.path || ''));
      return { ok: true, items: updated.items, status: buildStatusSnapshot(activeEngine), config: activeEngine.getConfig() };
    }
    if (method === 'prism.listSnapshots') {
      return { ok: true, snapshots: activeEngine.listPresets() };
    }
    if (method === 'prism.saveSnapshot') {
      const saved = await activeEngine.savePreset(params);
      return { ok: true, preset: saved.preset || saved, snapshots: activeEngine.listPresets() };
    }
    if (method === 'prism.renameSnapshot') {
      await activeEngine.renamePreset(String(params.id || ''), String(params.name || ''));
      return { ok: true, snapshots: activeEngine.listPresets() };
    }
    if (method === 'prism.duplicateSnapshot') {
      await activeEngine.duplicatePreset(String(params.id || ''), params.name);
      return { ok: true, snapshots: activeEngine.listPresets() };
    }
    if (method === 'prism.deleteSnapshot') {
      await activeEngine.deletePreset(String(params.id || ''));
      return { ok: true, snapshots: activeEngine.listPresets() };
    }
    if (method === 'prism.exportSnapshot') {
      return { ok: true, payload: activeEngine.exportPreset(params.id) };
    }
    if (method === 'prism.importSnapshot') {
      await activeEngine.importPreset(params.payload || params);
      return { ok: true, snapshots: activeEngine.listPresets(), config: activeEngine.getConfig() };
    }
    if (method === 'prism.resetCanary') {
      canary.reset();
      return { ok: true, status: buildStatusSnapshot(activeEngine) };
    }
    if (method === 'prism.inspectorPicked' || method === 'inspector.picked' || method === 'inspector.pickResult') {
      const regionId = String(params.regionId || params.region || '').trim();
      if (PRISM_REGION_IDS.includes(regionId)) {
        lastPickedRegion = { regionId, at: Date.now() };
        onInspectorPick?.(lastPickedRegion);
      }
      return { ok: true, regionId: lastPickedRegion.regionId };
    }
    if (method === 'prism.openPopout') {
      if (!httpOrigin) {
        return { ok: false, error: '可视化编辑器服务未就绪' };
      }
      const regionParam = PRISM_REGION_IDS.includes(params.region) ? `&region=${encodeURIComponent(params.region)}` : '';
      const popoutUrl = `${httpOrigin}/prism/visual-editor?cap=${encodeURIComponent(capToken)}${regionParam}`;
      await launchBrowserUrl(popoutUrl, { openExternalUrl });
      return { ok: true, url: popoutUrl, launched: true };
    }
    return null;
  }

  return {
    prismDataDir,
    capToken,
    canary,
    ensureReady,
    setHttpOrigin(originUrl) {
      httpOrigin = String(originUrl || '').replace(/\/+$/, '');
    },
    getHttpOrigin: () => httpOrigin,
    verifyCapToken: token => constantTimeTokenMatch(token, capToken),
    onStateChange(listener) {
      if (typeof listener === 'function') listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getStatus: async () => buildStatusSnapshot(await ensureReady()),
    getBootstrap,
    getClientPayload,
    getHostSkinScript,
    getHostPanelScript,
    getHostInspectorScript,
    handleRpcCall,
    async uploadMedia(uploadPayload) {
      const activeEngine = await ensureReady();
      return activeEngine.uploadMedia(uploadPayload);
    },
    async uploadIntroVideo(uploadPayload) {
      const activeEngine = await ensureReady();
      return activeEngine.uploadIntroVideo(uploadPayload);
    },
    async syncLanguage(powertoolsLanguage = 'zh-CN') {
      const activeEngine = await ensureReady();
      const targetLang = String(powertoolsLanguage || '').startsWith('zh-') ? 'zh' : 'en';
      if (activeEngine.getConfig().language === targetLang) return { ok: true, skipped: true };
      await activeEngine.updateConfig({ language: targetLang }, { flush: true });
      return { ok: true, language: targetLang };
    },
    async close() {
      listeners.clear();
      if (!engine) return;
      const closingEngine = engine;
      engine = null;
      initPromise = null;
      await closingEngine.close();
    }
  };
}
