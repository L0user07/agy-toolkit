function escapeHtml(rawText) {
  return String(rawText ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderPrismVisualEditorHtml({ capToken = '', initialRegion = 'workspace', version = '' } = {}) {
  const safeRegion = /^[a-zA-Z]+$/.test(initialRegion) ? initialRegion : 'workspace';
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Agy Powertools · 12 区域液态玻璃可视化编辑器</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #0f1116;
      --panel: #161a22;
      --panel-2: #1d2330;
      --border: rgba(255,255,255,0.1);
      --text: #eef1f7;
      --muted: #98a2b3;
      --accent: #4c8dff;
      --radius: 12px;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, "Segoe UI", "Microsoft YaHei UI", sans-serif;
      background: var(--bg);
      color: var(--text);
      height: 100vh;
      display: grid;
      grid-template-rows: 54px 1fr;
      overflow: hidden;
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 20px;
      border-bottom: 1px solid var(--border);
      background: var(--panel);
    }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 14px; }
    .badge { font-size: 11px; color: var(--muted); padding: 2px 8px; border-radius: 999px; background: rgba(255,255,255,0.06); }
    .toolbar { display: flex; align-items: center; gap: 8px; }
    button, select, input[type="color"] {
      font: inherit;
      color: var(--text);
      background: var(--panel-2);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 6px 12px;
      cursor: pointer;
    }
    button.primary { background: var(--accent); border-color: transparent; color: #fff; font-weight: 600; }
    button:hover { filter: brightness(1.08); }
    main {
      display: grid;
      grid-template-columns: 1fr 360px;
      min-height: 0;
    }
    .canvas-stage {
      padding: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: radial-gradient(circle at 20% 20%, rgba(76,141,255,0.18), transparent 45%),
                  radial-gradient(circle at 80% 80%, rgba(168,85,247,0.18), transparent 45%),
                  #0b0d12;
      overflow: auto;
    }
    .mockup {
      width: min(920px, 100%);
      aspect-ratio: 16 / 10;
      border-radius: 16px;
      border: 1px solid rgba(255,255,255,0.16);
      padding: 12px;
      display: grid;
      grid-template-rows: 38px 1fr;
      gap: 10px;
      background: linear-gradient(135deg, rgba(31,41,62,0.55), rgba(17,22,34,0.72));
      box-shadow: 0 24px 60px rgba(0,0,0,0.45);
    }
    .mock-top {
      display: grid;
      grid-template-columns: 1fr 120px;
      gap: 10px;
    }
    .mock-body {
      display: grid;
      grid-template-columns: 190px 1fr 200px;
      gap: 10px;
      min-height: 0;
    }
    .mock-center {
      display: grid;
      grid-template-rows: 1fr 94px;
      gap: 10px;
      padding: 10px;
    }
    .mock-chat {
      display: flex;
      flex-direction: column;
      gap: 8px;
      overflow: hidden;
    }
    .region-node {
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(24,29,40,0.68);
      padding: 8px 10px;
      font-size: 12px;
      color: var(--text);
      position: relative;
      cursor: pointer;
      transition: outline-color 0.15s ease, transform 0.15s ease;
    }
    .region-node[data-active="true"] {
      outline: 2px solid var(--accent);
      outline-offset: 1px;
    }
    .region-tag { font-size: 11px; color: var(--muted); display: block; margin-bottom: 4px; }
    .mock-bubbles { display: flex; flex-direction: column; gap: 6px; }
    .mock-user { align-self: flex-end; width: 65%; }
    .mock-assistant { align-self: flex-start; width: 82%; }
    .mock-controls { display: flex; gap: 6px; align-items: center; }
    .inspector {
      border-left: 1px solid var(--border);
      background: var(--panel);
      padding: 16px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .field { display: flex; flex-direction: column; gap: 6px; }
    .field-row { display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: var(--muted); }
    input[type="range"] { width: 100%; accent-color: var(--accent); }
    .status-line { font-size: 12px; color: var(--muted); min-height: 18px; }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <span>Agy Powertools · 12 区域液态玻璃可视化编辑器</span>
      <span class="badge">v${escapeHtml(version || '2.17.2')}</span>
    </div>
    <div class="toolbar">
      <button id="btn-preset-crisp" type="button">清透无雾</button>
      <button id="btn-preset-islands" type="button">浮岛画境</button>
      <button id="btn-preset-crystal" type="button">通透流光</button>
      <button id="btn-reset-region" type="button">重置当前区域</button>
      <button id="btn-toggle-skin" class="primary" type="button">皮肤开关</button>
    </div>
  </header>
  <main>
    <section class="canvas-stage">
      <div class="mockup" id="mockup">
        <div class="mock-top">
          <div class="region-node" data-region="topbar"><span class="region-tag">顶栏 (topbar)</span></div>
          <div class="region-node" data-region="wco"><span class="region-tag">窗口控制 (wco)</span></div>
        </div>
        <div class="mock-body">
          <div class="region-node" data-region="sidebar">
            <span class="region-tag">左侧栏 (sidebar)</span>
            <div class="region-node" data-region="controls" style="margin-top:8px"><span class="region-tag">交互控件 (controls)</span></div>
          </div>
          <div class="region-node mock-center" data-region="workspace">
            <div class="mock-chat">
              <span class="region-tag">主工作区 (workspace)</span>
              <div class="mock-bubbles">
                <div class="region-node mock-user" data-region="userBubble"><span class="region-tag">用户气泡 (userBubble)</span></div>
                <div class="region-node mock-assistant" data-region="assistantBubble">
                  <span class="region-tag">助手回复 (assistantBubble)</span>
                  <div class="region-node" data-region="codeBlock" style="margin-top:6px"><span class="region-tag">代码块 (codeBlock)</span></div>
                </div>
                <div class="region-node" data-region="card"><span class="region-tag">内容卡片 (card)</span></div>
              </div>
            </div>
            <div class="region-node" data-region="composer"><span class="region-tag">底部输入框 (composer)</span></div>
          </div>
          <div class="region-node" data-region="rightPane">
            <span class="region-tag">右侧概览 (rightPane)</span>
            <div class="region-node" data-region="popover" style="margin-top:12px"><span class="region-tag">悬浮层/弹窗 (popover)</span></div>
          </div>
        </div>
      </div>
    </section>
    <aside class="inspector">
      <div class="field">
        <div class="field-row"><span>编辑区域</span><strong id="active-region-label">${escapeHtml(safeRegion)}</strong></div>
        <select id="region-select"></select>
      </div>
      <div class="field">
        <div class="field-row"><span>玻璃材质 (style)</span></div>
        <select id="ctrl-style">
          <option value="auto">跟随全局 (auto)</option>
          <option value="none">无模糊透明 (none)</option>
          <option value="frosted">经典磨砂 (frosted)</option>
          <option value="crystal">晶透高光 (crystal)</option>
          <option value="tinted">色染亚克力 (tinted)</option>
          <option value="solid">实底护眼 (solid)</option>
        </select>
      </div>
      <div class="field">
        <div class="field-row"><span>背景模糊 (blur)</span><span id="val-blur">16px</span></div>
        <input id="ctrl-blur" type="range" min="0" max="40" step="1" />
      </div>
      <div class="field">
        <div class="field-row"><span>不透明度 (opacity)</span><span id="val-opacity">76%</span></div>
        <input id="ctrl-opacity" type="range" min="0" max="100" step="1" />
      </div>
      <div class="field">
        <div class="field-row"><span>饱和度 (saturation)</span><span id="val-saturation">120%</span></div>
        <input id="ctrl-saturation" type="range" min="50" max="220" step="5" />
      </div>
      <div class="field">
        <div class="field-row"><span>边框透明度 (borderOpacity)</span><span id="val-border">18%</span></div>
        <input id="ctrl-border" type="range" min="0" max="100" step="1" />
      </div>
      <div class="field">
        <div class="field-row"><span>阴影深度 (elevation)</span><span id="val-elevation">1.0x</span></div>
        <input id="ctrl-elevation" type="range" min="0" max="200" step="10" />
      </div>
      <div class="field">
        <div class="field-row"><span>表面染色 (tint)</span><button id="btn-clear-tint" type="button" style="padding:2px 8px;font-size:11px">清除</button></div>
        <input id="ctrl-tint" type="color" value="#1e293b" />
      </div>
      <div class="status-line" id="status-line">正在连接统一 Sidecar…</div>
    </aside>
  </main>
  <script>
    const CAP_TOKEN = ${JSON.stringify(capToken)};
    const RPC_URL = '/prism/host/' + encodeURIComponent(CAP_TOKEN) + '/rpc';
    const REGION_LABELS = {
      topbar: '顶栏 (topbar)',
      wco: '窗口控制 (wco)',
      sidebar: '左侧栏 (sidebar)',
      workspace: '主工作区 (workspace)',
      card: '内容卡片 (card)',
      userBubble: '用户气泡 (userBubble)',
      assistantBubble: '助手回复 (assistantBubble)',
      codeBlock: '代码块 (codeBlock)',
      controls: '交互控件 (controls)',
      composer: '底部输入框 (composer)',
      rightPane: '右侧概览 (rightPane)',
      popover: '悬浮弹窗 (popover)'
    };
    let activeRegion = ${JSON.stringify(safeRegion)};
    let currentConfig = {};
    let saveTimer = null;

    async function callRpc(method, params) {
      const response = await fetch(RPC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Prism-Token': CAP_TOKEN },
        body: JSON.stringify({ method, params: params || {} })
      });
      return response.json();
    }

    function setStatus(msg) {
      document.getElementById('status-line').textContent = msg;
    }

    function renderRegionControls() {
      const regionsMap = currentConfig.regions || {};
      const entry = regionsMap[activeRegion] || {};
      document.getElementById('active-region-label').textContent = REGION_LABELS[activeRegion] || activeRegion;
      document.getElementById('region-select').value = activeRegion;
      document.getElementById('ctrl-style').value = entry.style || 'auto';
      const blurVal = entry.blur ?? currentConfig.glassBlur ?? 16;
      const opacityVal = Math.round(((entry.opacity ?? currentConfig.glassOpacity ?? 0.76)) * 100);
      const satVal = entry.saturation ?? 120;
      const borderVal = Math.round(((entry.borderOpacity ?? 0.18)) * 100);
      const elevVal = Math.round(((entry.elevation ?? 1)) * 100);
      document.getElementById('ctrl-blur').value = blurVal;
      document.getElementById('val-blur').textContent = blurVal + 'px';
      document.getElementById('ctrl-opacity').value = opacityVal;
      document.getElementById('val-opacity').textContent = opacityVal + '%';
      document.getElementById('ctrl-saturation').value = satVal;
      document.getElementById('val-saturation').textContent = satVal + '%';
      document.getElementById('ctrl-border').value = borderVal;
      document.getElementById('val-border').textContent = borderVal + '%';
      document.getElementById('ctrl-elevation').value = elevVal;
      document.getElementById('val-elevation').textContent = (elevVal / 100).toFixed(1) + 'x';
      if (typeof entry.tint === 'string' && /^#[0-9a-fA-F]{6}$/.test(entry.tint)) {
        document.getElementById('ctrl-tint').value = entry.tint;
      }
      for (const node of document.querySelectorAll('.region-node')) {
        node.dataset.active = node.dataset.region === activeRegion ? 'true' : 'false';
      }
      document.getElementById('btn-toggle-skin').textContent = currentConfig.skinEnabled === false ? '皮肤：已关闭' : '皮肤：已开启';
    }

    function scheduleRegionPatch(patchObj) {
      const nextRegions = { ...(currentConfig.regions || {}), [activeRegion]: { ...(currentConfig.regions?.[activeRegion] || {}), ...patchObj } };
      currentConfig = { ...currentConfig, regions: nextRegions };
      renderRegionControls();
      clearTimeout(saveTimer);
      setStatus('正在实时同步到客户端…');
      saveTimer = setTimeout(async () => {
        const reply = await callRpc('prism.updateConfig', { patch: { regions: nextRegions }, flush: true });
        if (reply?.config) currentConfig = reply.config;
        setStatus(reply?.ok ? '已同步生效' : ('同步失败：' + (reply?.error || '未知错误')));
      }, 120);
    }

    async function boot() {
      const selectEl = document.getElementById('region-select');
      for (const [id, label] of Object.entries(REGION_LABELS)) {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = label;
        selectEl.appendChild(opt);
      }
      selectEl.addEventListener('change', e => { activeRegion = e.target.value; renderRegionControls(); });
      document.getElementById('mockup').addEventListener('click', e => {
        const hit = e.target.closest('.region-node');
        if (!hit) return;
        e.stopPropagation();
        activeRegion = hit.dataset.region;
        renderRegionControls();
      });
      document.getElementById('ctrl-style').addEventListener('change', e => scheduleRegionPatch({ style: e.target.value }));
      document.getElementById('ctrl-blur').addEventListener('input', e => scheduleRegionPatch({ blur: Number(e.target.value) }));
      document.getElementById('ctrl-opacity').addEventListener('input', e => scheduleRegionPatch({ opacity: Number(e.target.value) / 100 }));
      document.getElementById('ctrl-saturation').addEventListener('input', e => scheduleRegionPatch({ saturation: Number(e.target.value) }));
      document.getElementById('ctrl-border').addEventListener('input', e => scheduleRegionPatch({ borderOpacity: Number(e.target.value) / 100 }));
      document.getElementById('ctrl-elevation').addEventListener('input', e => scheduleRegionPatch({ elevation: Number(e.target.value) / 100 }));
      document.getElementById('ctrl-tint').addEventListener('input', e => scheduleRegionPatch({ tint: e.target.value }));
      document.getElementById('btn-clear-tint').addEventListener('click', () => scheduleRegionPatch({ tint: '' }));
      document.getElementById('btn-reset-region').addEventListener('click', () => scheduleRegionPatch({ style: 'auto', blur: null, opacity: null, saturation: null, borderOpacity: null, elevation: null, tint: '' }));
      document.getElementById('btn-toggle-skin').addEventListener('click', async () => {
        const reply = await callRpc('prism.toggleSkin', { enabled: currentConfig.skinEnabled === false });
        if (reply?.config) currentConfig = reply.config;
        renderRegionControls();
        setStatus('已切换液态玻璃皮肤状态');
      });
      for (const presetId of ['crisp', 'islands', 'crystal']) {
        document.getElementById('btn-preset-' + presetId).addEventListener('click', async () => {
          const reply = await callRpc('prism.applyPreset', { presetId });
          if (reply?.config) currentConfig = reply.config;
          renderRegionControls();
          setStatus('已应用预设：' + presetId);
        });
      }
      const bootData = await callRpc('prism.bootstrap', {});
      if (bootData?.config) {
        currentConfig = bootData.config;
        renderRegionControls();
        setStatus('已连接到统一 Sidecar');
      } else {
        setStatus('加载配置失败');
      }
    }
    boot();
  </script>
</body>
</html>`;
}
