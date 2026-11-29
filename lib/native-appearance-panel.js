// 方案 A 全原生 React「外观与壁纸」一级工作台（零 iframe，统一承载壁纸库、12 区域玻璃、书卷主题字体、动效与快照）
(() => {
  const REGION_META = [
    ['topbar', '顶栏', 'Top Bar'],
    ['wco', '窗口控制', 'Window Controls'],
    ['sidebar', '左侧栏', 'Sidebar'],
    ['workspace', '主工作区', 'Workspace'],
    ['card', '内容卡片', 'Content Card'],
    ['userBubble', '用户气泡', 'User Bubble'],
    ['assistantBubble', '助手回复', 'Assistant Bubble'],
    ['codeBlock', '代码块', 'Code Block'],
    ['controls', '交互控件', 'Controls'],
    ['composer', '底部输入框', 'Composer'],
    ['rightPane', '右侧概览', 'Right Pane'],
    ['popover', '悬浮弹窗', 'Popover']
  ];

  const GLASS_STYLE_META = [
    ['auto', '跟随全局', 'Auto'],
    ['none', '无模糊透明', 'None'],
    ['frosted', '经典磨砂', 'Frosted'],
    ['crystal', '晶透高光', 'Crystal'],
    ['tinted', '色染亚克力', 'Tinted'],
    ['solid', '实底护眼', 'Solid']
  ];

  const PRESET_META = [
    ['crisp', '清透无雾', 'Crisp'],
    ['crystal', '通透流光', 'Crystal'],
    ['islands', '浮岛画境', 'Islands'],
    ['focus', '沉静柔焦', 'Focus'],
    ['eco', '极简省电', 'Eco']
  ];

  const LIGHT_BOOK_PRESETS = [
    ['native', '客户端原生', 'Native'],
    ['high-contrast', '暖纸高对比', 'Warm High-Contrast'],
    ['claude-clean', 'Claude 净白', 'Claude Clean'],
    ['parchment', '复古羊皮纸', 'Parchment']
  ];

  const DARK_BOOK_PRESETS = [
    ['native', '客户端原生', 'Native'],
    ['onyx', '官方碳黑 Onyx', 'Onyx Dark'],
    ['claude-warm', 'Claude 暖炭橙', 'Claude Warm Dark']
  ];

  const PAGE_SIZE = 24;

  function detectExternalThemePatch() {
    if (typeof document === 'undefined' || !document.documentElement) return false;
    return Boolean(document.documentElement.hasAttribute('data-ag-preset') || document.getElementById('ag-live-metrics-pill'));
  }

  function createAppearancePanelFactory({ R, h, env, Uy, XP, UP, Select, text, toggle: legacyToggle, selectControl: legacySelect }) {
    function makeControls(options, update) {
      const renderToggle = (key, label, description) => {
        if (typeof UP === 'function' && typeof XP === 'function') {
          return h(UP, {
            key,
            label,
            description,
            'data-testid': `agy-setting-row-${key}`,
            rightElement: h(XP, {
              checked: Boolean(options?.[key]),
              onCheckedChange: checked => update({ [key]: checked }),
              'aria-label': label
            })
          });
        }
        return typeof legacyToggle === 'function' ? legacyToggle(key, label, description) : null;
      };
      const renderSelect = (label, value, items, onChange, testId) => {
        if (typeof Select === 'function') {
          return h('label', { className: 'pt-ap-field' },
            h('span', null, label),
            h(Select, { value, onChange, label, items, testId }));
        }
        return typeof legacySelect === 'function' ? legacySelect(label, value, items, onChange, testId) : null;
      };
      return { renderToggle, renderSelect };
    }

    function usePrismBootstrap() {
      const [state, setState] = R.useState({
        loading: true,
        online: false,
        config: {},
        library: [],
        snapshots: [],
        activeItem: null,
        introItem: null,
        canary: { state: 'idle' },
        stats: { total: 0 },
        httpOrigin: '',
        mediaOrigin: '',
        error: ''
      });

      const applyReplyPatch = R.useCallback(reply => {
        if (!reply || typeof reply !== 'object' || reply.error) return;
        const st = reply.status || reply;
        setState(prev => ({
          ...prev,
          loading: false,
          online: st.online !== undefined ? Boolean(st.online) : prev.online,
          config: reply.config || prev.config,
          library: Array.isArray(reply.library) ? reply.library : Array.isArray(reply.items) ? reply.items : prev.library,
          snapshots: Array.isArray(reply.presets) ? reply.presets : Array.isArray(reply.snapshots) ? reply.snapshots : prev.snapshots,
          activeItem: st.activeItem !== undefined ? st.activeItem : prev.activeItem,
          introItem: st.introItem !== undefined ? st.introItem : prev.introItem,
          canary: st.canary || prev.canary,
          stats: st.stats || reply.stats || prev.stats,
          httpOrigin: st.httpOrigin || prev.httpOrigin,
          mediaOrigin: st.mediaOrigin || prev.mediaOrigin,
          error: ''
        }));
      }, []);

      const refresh = R.useCallback(async (rescan = false) => {
        try {
          const reply = await env.request('prism.bootstrap', { rescan });
          if (reply && !reply.error) applyReplyPatch(reply);
          else setState(prev => ({ ...prev, loading: false, error: reply?.error || '' }));
        } catch (loadErr) {
          setState(prev => ({ ...prev, loading: false, error: loadErr?.message || '' }));
        }
      }, [applyReplyPatch]);

      R.useEffect(() => {
        void refresh(false);
      }, [refresh]);

      return { state, setState, applyReplyPatch, refresh };
    }

    function LibrarySection({ prism, runAction, busy }) {
      const [query, setQuery] = R.useState('');
      const [kindFilter, setKindFilter] = R.useState('all');
      const [visibleCount, setVisibleCount] = R.useState(PAGE_SIZE);
      const fileInputRef = R.useRef(null);
      const introInputRef = R.useRef(null);
      const cfg = prism.config || {};

      const filtered = R.useMemo(() => {
        const needle = query.trim().toLowerCase();
        return (prism.library || []).filter(item => {
          if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
          if (!needle) return true;
          return String(item.title || '').toLowerCase().includes(needle) || String(item.id || '').toLowerCase().includes(needle);
        });
      }, [prism.library, query, kindFilter]);

      const handleUploadFile = async (file, endpoint) => {
        if (!file || !prism.httpOrigin) return;
        const capToken = globalThis.__agyPrismCapToken || '';
        const url = `${prism.httpOrigin}${endpoint}?filename=${encodeURIComponent(file.name)}&title=${encodeURIComponent(file.name)}`;
        const headers = { 'Content-Type': file.type || 'application/octet-stream' };
        if (capToken) headers['X-Prism-Token'] = capToken;
        const resp = await fetch(url, { method: 'POST', headers, body: file });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      };

      const resolveImgUrl = rawUrl => {
        if (!rawUrl) return '';
        return rawUrl.startsWith('http') ? rawUrl : `${prism.mediaOrigin || ''}${rawUrl}`;
      };
      const activeThumb = resolveImgUrl(prism.activeItem?.thumbUrl);

      return h('div', { className: 'pt-ap-stack', 'data-testid': 'agy-ap-tab-library' },
        h('div', { className: 'pt-ap-preview-banner' },
          activeThumb
            ? h('img', { src: activeThumb, alt: prism.activeItem?.title || '', className: 'pt-ap-preview-img' })
            : h('div', { className: 'pt-ap-preview-empty' }, text('当前未选择壁纸，可从下方壁纸库挑选或上传本地图片/视频', 'No wallpaper selected. Pick one below or upload local media.')),
          h('div', { className: 'pt-ap-preview-hud' },
            h('div', null,
              h('div', { className: 'pt-ap-preview-title' }, prism.activeItem?.title || text('原生外观 / 无壁纸', 'Native Look / No Wallpaper')),
              h('div', { className: 'pt-muted' }, `${text('共收录壁纸', 'Library items')}: ${prism.stats?.total || prism.library.length}  |  Steam WE: ${prism.stats?.weInstalled ? text('已发现', 'Detected') : text('未检测到', 'Not found')}`)),
            h('div', { className: 'pt-ap-actions' },
              h(Uy, { variant: 'secondary', size: 'sm', type: 'button', disabled: busy, onClick: () => runAction('prev', 'prism.stepWallpaper', { direction: -1 }) }, text('上一张', 'Prev')),
              h(Uy, { variant: 'secondary', size: 'sm', type: 'button', disabled: busy, onClick: () => runAction('next', 'prism.stepWallpaper', { direction: 1 }) }, text('下一张', 'Next')),
              h(Uy, { variant: 'secondary', size: 'sm', type: 'button', disabled: busy, onClick: () => runAction('rescan', 'prism.listLibrary', { rescan: true }, null, true) }, text('重新扫描', 'Rescan')),
              h(Uy, { variant: 'primary', size: 'sm', type: 'button', disabled: busy || !prism.httpOrigin, onClick: () => fileInputRef.current?.click() }, text('上传壁纸', 'Upload'))))),
        h('input', {
          ref: fileInputRef,
          type: 'file',
          accept: 'image/*,video/*',
          style: { display: 'none' },
          onChange: e => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void runAction('upload', null, null, () => handleUploadFile(file, '/api/prism/upload'), true);
          }
        }),
        h('div', { className: 'pt-bubble-panel' },
          h('div', { className: 'pt-bubble-head' },
            h('div', { className: 'pt-bubble-meta' },
              h('div', { className: 'pt-bubble-title' }, text('启动开场动画 (Opening Animation)', 'Opening Animation')),
              h('div', { className: 'pt-muted' }, prism.introItem?.title ? `${text('已设置', 'Configured')}: ${prism.introItem.title}` : text('默认关闭；可上传独立视频或绑定动态壁纸', 'Disabled by default; upload a video or bind a live wallpaper'))),
            h('div', { className: 'pt-ap-actions' },
              h(Uy, { variant: cfg.introEnabled ? 'primary' : 'secondary', size: 'sm', type: 'button', disabled: busy, onClick: () => runAction('intro', 'prism.setIntro', { enabled: !cfg.introEnabled }) }, cfg.introEnabled ? text('已开启', 'On') : text('已关闭', 'Off')),
              h(Uy, { variant: 'secondary', size: 'sm', type: 'button', disabled: busy || !prism.httpOrigin, onClick: () => introInputRef.current?.click() }, text('上传视频', 'Upload Video')),
              prism.introItem && h(Uy, { variant: 'ghost', size: 'sm', type: 'button', disabled: busy, onClick: () => runAction('clear-intro', 'prism.clearIntro', {}) }, text('清除', 'Clear')))),
          h('input', {
            ref: introInputRef,
            type: 'file',
            accept: 'video/*',
            style: { display: 'none' },
            onChange: e => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void runAction('intro-upload', null, null, () => handleUploadFile(file, '/api/prism/intro/upload'), true);
            }
          })),
        h('div', { className: 'pt-ap-filter-bar' },
          h('input', {
            className: 'pt-input',
            type: 'search',
            value: query,
            placeholder: text('搜索壁纸名称或 ID…', 'Search wallpaper title or ID…'),
            onChange: e => { setQuery(e.target.value); setVisibleCount(PAGE_SIZE); }
          }),
          h('div', { className: 'pt-ap-pills' },
            ...[['all', text('全部', 'All')], ['image', text('图片', 'Image')], ['video', text('视频', 'Video')], ['scene', text('场景', 'Scene')], ['web', text('网页', 'Web')]].map(([val, lbl]) =>
              h('button', {
                key: val,
                type: 'button',
                className: 'pt-bubble-pill',
                'aria-pressed': kindFilter === val,
                onClick: () => { setKindFilter(val); setVisibleCount(PAGE_SIZE); }
              }, lbl)))),
        h('div', { className: 'pt-ap-grid' },
          ...filtered.slice(0, visibleCount).map(item => {
            const thumb = resolveImgUrl(item.thumbUrl);
            const isSelected = prism.activeItem?.id === item.id;
            return h('div', {
              key: item.id,
              className: `pt-ap-tile ${isSelected ? 'pt-ap-tile-active' : ''}`.trim()
            },
              h('button', {
                type: 'button',
                style: { all: 'unset', cursor: 'pointer', display: 'block', width: '100%' },
                disabled: busy,
                onClick: () => runAction(`apply-${item.id}`, 'prism.applyWallpaper', { wallpaperId: item.id })
              },
                thumb ? h('img', { src: thumb, alt: item.title || item.id, loading: 'lazy', className: 'pt-ap-tile-img' }) : h('div', { className: 'pt-ap-tile-fallback' }, item.kind || 'media'),
                h('div', { className: 'pt-ap-tile-meta' },
                  h('span', { className: 'pt-ap-tile-title' }, item.title || item.id),
                  h('span', { className: 'pt-ap-tile-kind' }, item.kind || 'image'))),
              item.source === 'upload' && h('button', {
                type: 'button',
                title: text('删除本地上传壁纸', 'Remove uploaded wallpaper'),
                style: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 999, border: '1px solid var(--border)', background: 'color-mix(in srgb,var(--background) 78%,transparent)', color: 'var(--foreground)', fontSize: 12, cursor: 'pointer' },
                disabled: busy,
                onClick: e => { e.stopPropagation(); void runAction(`rm-${item.id}`, 'prism.removeUpload', { wallpaperId: item.id }, null, true); }
              }, '×'));
          })),
        filtered.length > visibleCount && h('div', { style: { textAlign: 'center', marginTop: 8 } },
          h(Uy, { variant: 'secondary', size: 'sm', type: 'button', onClick: () => setVisibleCount(c => c + PAGE_SIZE) }, `${text('加载更多', 'Load more')} (${filtered.length - visibleCount})`))
      );
    }

    function GlassSection({ prism, runAction, setPrismState, busy, activeRegion, setActiveRegion }) {
      const cfg = prism.config || {};
      const regionEntry = (cfg.regions && cfg.regions[activeRegion]) || {};
      const debounceTimerRef = R.useRef(null);

      R.useEffect(() => () => {
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      }, []);

      const patchRegion = (patch, immediate = false) => {
        const nextRegions = { ...(cfg.regions || {}), [activeRegion]: { ...regionEntry, ...patch } };
        setPrismState(prev => ({ ...prev, config: { ...(prev.config || {}), regions: nextRegions } }));
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        if (immediate) {
          void runAction('region-patch', 'prism.updateConfig', { patch: { regions: nextRegions }, flush: true });
          return;
        }
        debounceTimerRef.current = setTimeout(() => {
          debounceTimerRef.current = null;
          void runAction('region-patch', 'prism.updateConfig', { patch: { regions: nextRegions }, flush: true });
        }, 80);
      };

      const blurVal = regionEntry.blur ?? cfg.glassBlur ?? 16;
      const opacityPct = Math.round((regionEntry.opacity ?? cfg.glassOpacity ?? 0.76) * 100);
      const satVal = regionEntry.saturation ?? 120;
      const borderPct = Math.round((regionEntry.borderOpacity ?? 0.18) * 100);
      const elevVal = Math.round((regionEntry.elevation ?? 1) * 100);

      return h('div', { className: 'pt-ap-stack', 'data-testid': 'agy-ap-tab-glass' },
        h('div', { className: 'pt-bubble-panel' },
          h('div', { className: 'pt-bubble-head' },
            h('div', { className: 'pt-bubble-meta' },
              h('div', { className: 'pt-bubble-title' }, text('5 大光学场景预设', 'Optical Scene Presets')),
              h('div', { className: 'pt-muted' }, text('一键切换全局材质光学层次，保留你的布局与壁纸', 'Switch global optical profile while preserving layout and wallpaper'))),
            h('div', { className: 'pt-ap-actions' },
              h(Uy, { variant: 'secondary', size: 'sm', type: 'button', disabled: busy, 'data-testid': 'agy-ap-live-pick', onClick: () => runAction('pick', 'prism.inspectorPick', {}) }, text('🎯 拾取真实界面区域', 'Pick Live Region')),
              h(Uy, { variant: 'secondary', size: 'sm', type: 'button', disabled: busy, 'data-testid': 'agy-ap-open-popout', onClick: () => runAction('popout', 'prism.openPopout', { region: activeRegion }) }, text('全屏可视化编辑器', 'Fullscreen Visual Editor')))),
          h('div', { className: 'pt-ap-pills', style: { marginTop: 10 } },
            ...PRESET_META.map(([id, zh, en]) => h('button', {
              key: id,
              type: 'button',
              className: 'pt-bubble-pill',
              disabled: busy,
              'aria-pressed': cfg.preset === id,
              'data-testid': `agy-ap-preset-${id}`,
              onClick: () => runAction(`preset-${id}`, 'prism.applyPreset', { presetId: id })
            }, text(zh, en))))),
        h('div', { className: 'pt-bubble-panel' },
          h('div', { className: 'pt-bubble-title', style: { marginBottom: 8 } }, text('12 区域独立液态玻璃精调', '12-Region Liquid Glass Tuning')),
          h('div', { className: 'pt-ap-region-chips' },
            ...REGION_META.map(([id, zh, en]) => h('button', {
              key: id,
              type: 'button',
              className: 'pt-bubble-pill',
              'aria-pressed': activeRegion === id,
              'data-testid': `agy-ap-region-${id}`,
              onClick: () => setActiveRegion(id)
            }, text(zh, en)))),
          h('div', { className: 'pt-ap-sliders' },
            h('label', { className: 'pt-ap-field' },
              h('span', null, text('玻璃材质', 'Glass Style')),
              h('select', {
                className: 'pt-select',
                value: regionEntry.style || 'auto',
                onChange: e => patchRegion({ style: e.target.value }, true)
              }, ...GLASS_STYLE_META.map(([val, zh, en]) => h('option', { key: val, value: val }, text(zh, en))))),
            h('label', { className: 'pt-ap-field' },
              h('span', null, `${text('模糊半径', 'Blur')}: ${blurVal}px`),
              h('input', { type: 'range', min: 0, max: 40, step: 1, value: blurVal, onChange: e => patchRegion({ blur: Number(e.target.value) }) })),
            h('label', { className: 'pt-ap-field' },
              h('span', null, `${text('不透明度', 'Opacity')}: ${opacityPct}%`),
              h('input', { type: 'range', min: 0, max: 100, step: 1, value: opacityPct, onChange: e => patchRegion({ opacity: Number(e.target.value) / 100 }) })),
            h('label', { className: 'pt-ap-field' },
              h('span', null, `${text('饱和度', 'Saturation')}: ${satVal}%`),
              h('input', { type: 'range', min: 50, max: 220, step: 5, value: satVal, onChange: e => patchRegion({ saturation: Number(e.target.value) }) })),
            h('label', { className: 'pt-ap-field' },
              h('span', null, `${text('边框透明度', 'Border Opacity')}: ${borderPct}%`),
              h('input', { type: 'range', min: 0, max: 100, step: 1, value: borderPct, onChange: e => patchRegion({ borderOpacity: Number(e.target.value) / 100 }) })),
            h('label', { className: 'pt-ap-field' },
              h('span', null, `${text('阴影深度', 'Elevation')}: ${(elevVal / 100).toFixed(1)}x`),
              h('input', { type: 'range', min: 0, max: 200, step: 10, value: elevVal, onChange: e => patchRegion({ elevation: Number(e.target.value) / 100 }) }))),
          h('div', { className: 'pt-ap-actions', style: { marginTop: 10 } },
            h(Uy, { variant: 'ghost', size: 'sm', type: 'button', disabled: busy, onClick: () => patchRegion({ style: 'auto', blur: null, opacity: null, saturation: null, borderOpacity: null, elevation: null, tint: '' }, true) }, text('重置当前区域', 'Reset Region'))))
      );
    }

    function ThemeTypographySection({ options, update }) {
      const { renderToggle, renderSelect } = makeControls(options, update);
      const layered = options.fontProfileMode === 'layered';
      return h('div', { className: 'pt-ap-stack', 'data-testid': 'agy-ap-tab-theme' },
        h('div', { className: 'pt-bubble-panel' },
          h('div', { className: 'pt-bubble-title' }, text('昼夜书卷纯色主题预设', 'Light & Dark Bookish Theme Presets')),
          h('div', { className: 'pt-muted', style: { marginBottom: 10 } }, text('关闭液态玻璃时直接接管界面底色；开启液态玻璃时自动退让为聚焦与语义点缀色', 'Controls solid surfaces when liquid glass is off; yields gracefully when glass skin is active')),
          h('div', { className: 'pt-ap-sliders' },
            renderSelect(text('浅色模式预设', 'Light Preset'), options.themePreset || 'native', LIGHT_BOOK_PRESETS.map(([v, z, e]) => [v, text(z, e)]), v => update({ themePreset: v }), 'agy-ap-light-preset'),
            renderSelect(text('深色模式预设', 'Dark Preset'), options.darkThemePreset || 'native', DARK_BOOK_PRESETS.map(([v, z, e]) => [v, text(z, e)]), v => update({ darkThemePreset: v }), 'agy-ap-dark-preset')),
          h('div', { style: { marginTop: 10 } },
            renderToggle('composerWaxSeal', text('输入框三态聚焦外框', 'Three-state Composer Focus Frame'), text('浅色呈暖纸暗红蜡封、深色随预设呈现陶土橙或品牌蓝聚焦光环', 'Warm wax-seal border in light mode; terracotta or brand blue in dark mode')),
            renderToggle('swarmThemeRelay', text('Swarm 子帧深浅色实时中继', 'Swarm Subframe Theme Relay'), text('实时向 plugin://swarm-- 协作面板同步主窗口深浅色，消除闪白', 'Syncs light/dark theme to Swarm iframes to prevent white flashes')))),
        h('div', { className: 'pt-bubble-panel' },
          h('div', { className: 'pt-bubble-head' },
            h('div', { className: 'pt-bubble-meta' },
              h('div', { className: 'pt-bubble-title' }, text('字体与排版', 'Typography & Layout')),
              h('div', { className: 'pt-muted' }, text('支持全局单字体或四层角色化字体栈（UI / 正文衬线 / 代码等宽 / 输入框）', 'Use a single global font or 4-layer role typography (UI / Body / Mono / Composer)'))),
            h('div', { className: 'pt-ap-pills' },
              h('button', { type: 'button', className: 'pt-bubble-pill', 'aria-pressed': !layered, onClick: () => update({ fontProfileMode: 'single' }) }, text('全局单字体', 'Single')),
              h('button', { type: 'button', className: 'pt-bubble-pill', 'aria-pressed': layered, onClick: () => update({ fontProfileMode: 'layered' }) }, text('四层角色字体', '4-Layer')))),
          layered && h('div', { className: 'pt-ap-sliders', style: { marginTop: 10 } },
            ...[['fontUi', text('UI 控件字体', 'UI Font'), 'Anthropic Sans, Sarasa UI SC'], ['fontBody', text('阅读正文字体', 'Body Font'), 'Anthropic Serif, Noto Serif SC'], ['fontMono', text('代码与终端等宽', 'Code Mono Font'), 'Anthropic Mono, Sarasa Mono SC'], ['fontComposer', text('主输入框字体', 'Composer Font'), 'Sarasa Mono Slab SC']].map(([key, lbl, ph]) =>
              h('label', { key, className: 'pt-ap-field' },
                h('span', null, lbl),
                h('input', { className: 'pt-input', type: 'text', value: options[key] || '', placeholder: ph, onChange: e => update({ [key]: e.target.value }) })))),
          h('div', { style: { marginTop: 10 } },
            renderToggle('compact', text('紧凑排版', 'Compact Layout'), text('收紧正文行高与段落间距，保留客户端字号', 'Tightens line height and spacing while keeping native font size')),
            renderToggle('userBubbleTint', text('用户消息气泡着色', 'User Message Bubble Tint'), text('为你发出的消息添加柔和底色与边框', 'Adds subtle tint and border to user messages'))))
      );
    }

    function MotionSidebarSection({ options, update, prism, runAction, busy }) {
      const { renderToggle, renderSelect } = makeControls(options, update);
      const cfg = prism.config || {};
      return h('div', { className: 'pt-ap-stack', 'data-testid': 'agy-ap-tab-motion' },
        h('div', { className: 'pt-bubble-panel' },
          h('div', { className: 'pt-bubble-title', style: { marginBottom: 8 } }, text('输入框底栏遥测展示', 'Composer Telemetry Layout')),
          renderSelect(
            text('底栏指标风格', 'Indicator Style'),
            options.composerMetricsLayout || 'icons',
            [
              ['icons', text('图标圆环（Powertools 原生）', 'Icon Rings (Native)')],
              ['capsule', text('同行实时指标胶囊（Scheme C）', 'Inline Metrics Capsule (Scheme C)')],
              ['both', text('双模式共存', 'Both')]
            ],
            v => update({ composerMetricsLayout: v }),
            'agy-ap-metrics-layout'
          ),
          h('div', { style: { marginTop: 8 } },
            renderToggle('capsuleShowSubagents', text('胶囊显示子智能体汇总 (+N sub)', 'Show Subagent Count (+N sub)'), text('存在子智能体或 Swarm 子任务时在胶囊末尾追加聚合徽标', 'Appends +N sub badge when subagents are active')))),
        h('div', { className: 'pt-bubble-panel' },
          h('div', { className: 'pt-bubble-title', style: { marginBottom: 8 } }, text('流光动效与侧栏风格', 'Beam Effects & Sidebar')),
          renderToggle('composerWorkingBeam', text('工作时输入框流光', 'Working Composer Beam'), text('Agent 运行时沿输入框边缘平滑旋转 WebGL 流光', 'Animated WebGL beam around composer while working')),
          renderToggle('sidebarRunningBeam', text('侧栏运行中会话流光', 'Sidebar Running Beam'), text('高亮展示正在后台运行的对话条目', 'Highlights running sessions in sidebar')),
          renderToggle('sidebarRunningGroup', text('侧栏进行中会话监控分组', 'Active Sessions Group'), text('在侧栏顶部集中置顶所有运行中的会话与待确认提醒', 'Pins active sessions in a dedicated top group')),
          renderToggle('pinOverview', text('窄窗口固定右侧概览面板', 'Pin Overview in Narrow Window'), text('窄窗口下保持右侧概览展开不自动收起', 'Keeps overview panel open on narrow widths')),
          h('div', { className: 'pt-ap-sliders', style: { marginTop: 10 } },
            renderSelect(
              text('Prism 侧栏列表样式', 'Prism Sidebar Style'),
              cfg.sidebarListStyle || 'capsule',
              [['capsule', text('胶囊', 'Capsule')], ['underline', text('下划线', 'Underline')], ['accordion', text('手风琴', 'Accordion')], ['tree', text('目录树', 'Tree')]],
              val => runAction('sidebar-style', 'prism.updateConfig', { patch: { sidebarListStyle: val }, flush: true }),
              'agy-ap-sidebar-style'
            )),
          h('div', { style: { marginTop: 8 } },
            h(Uy, {
              variant: cfg.hideWelcomeLogo ? 'primary' : 'secondary',
              size: 'sm',
              type: 'button',
              disabled: busy,
              onClick: () => runAction('welcome-logo', 'prism.updateConfig', { patch: { hideWelcomeLogo: !cfg.hideWelcomeLogo }, flush: true })
            }, cfg.hideWelcomeLogo ? text('已隐藏首页欢迎 Logo', 'Welcome Logo Hidden') : text('隐藏首页欢迎 Logo', 'Hide Welcome Logo'))))
      );
    }

    function SnapshotsSection({ prism, runAction, busy }) {
      const [nameInput, setNameInput] = R.useState('');
      const snapshots = prism.snapshots || [];
      return h('div', { className: 'pt-ap-stack', 'data-testid': 'agy-ap-tab-snapshots' },
        h('div', { className: 'pt-bubble-panel' },
          h('div', { className: 'pt-bubble-title', style: { marginBottom: 8 } }, text('保存当前外观快照', 'Save Current Appearance Snapshot')),
          h('div', { className: 'pt-ap-filter-bar' },
            h('input', {
              className: 'pt-input',
              type: 'text',
              value: nameInput,
              placeholder: text('输入快照名称，如：深夜写代码…', 'Snapshot name…'),
              onChange: e => setNameInput(e.target.value)
            }),
            h(Uy, {
              variant: 'primary',
              size: 'sm',
              type: 'button',
              disabled: busy || !nameInput.trim(),
              onClick: () => {
                const clean = nameInput.trim();
                setNameInput('');
                void runAction('save-snap', 'prism.saveSnapshot', { name: clean });
              }
            }, text('保存快照', 'Save')))),
        h('div', { className: 'pt-bubble-panel' },
          h('div', { className: 'pt-bubble-title', style: { marginBottom: 8 } }, `${text('已保存快照', 'Saved Snapshots')} (${snapshots.length})`),
          snapshots.length === 0
            ? h('div', { className: 'pt-muted' }, text('暂无自定义快照', 'No saved snapshots yet'))
            : h('div', { className: 'pt-ap-stack' },
              ...snapshots.map(snap => h('div', { key: snap.id, className: 'pt-bubble-head' },
                h('div', { className: 'pt-bubble-meta' },
                  h('div', { className: 'pt-bubble-title' }, snap.name || snap.id),
                  h('div', { className: 'pt-muted' }, snap.builtin ? text('内置预设', 'Built-in') : text('自定义快照', 'Custom'))),
                h('div', { className: 'pt-ap-actions' },
                  h(Uy, { variant: 'secondary', size: 'sm', type: 'button', disabled: busy, onClick: () => runAction(`use-${snap.id}`, 'prism.applyPreset', { presetId: snap.id }) }, text('应用', 'Apply')),
                  !snap.builtin && h(Uy, { variant: 'ghost', size: 'sm', type: 'button', disabled: busy, onClick: () => runAction(`del-${snap.id}`, 'prism.deleteSnapshot', { id: snap.id }) }, text('删除', 'Delete'))))))),
        prism.canary?.state === 'tripped' && h('div', { className: 'pt-bubble-panel' },
          h('div', { className: 'pt-bubble-head' },
            h('div', { className: 'pt-bubble-meta' },
              h('div', { className: 'pt-bubble-title' }, text('安全熔断已触发（Boot Canary）', 'Boot Canary Safe Mode Tripped')),
              h('div', { className: 'pt-muted' }, text('检测到上次皮肤加载异常，已自动退回原生外观', 'Automatically fell back to native look after previous skin error'))),
            h(Uy, { variant: 'primary', size: 'sm', type: 'button', disabled: busy, onClick: () => runAction('reset-canary', 'prism.resetCanary', {}) }, text('重置安全模式', 'Reset Canary'))))
      );
    }

    return function AppearanceWorkspace({ options, update }) {
      const { state: prism, setState: setPrismState, applyReplyPatch, refresh } = usePrismBootstrap();
      const [subTab, setSubTab] = R.useState('library');
      const [activeRegion, setActiveRegion] = R.useState('workspace');
      const [busyKey, setBusyKey] = R.useState('');
      const [feedback, setFeedback] = R.useState('');

      R.useEffect(() => {
        if (!globalThis.__agyThemeSync?.onPickedRegion) return undefined;
        return globalThis.__agyThemeSync.onPickedRegion(regionId => {
          if (!regionId) return;
          setActiveRegion(regionId);
          setSubTab('glass');
          setFeedback(`${text('已拾取区域', 'Picked region')}: ${regionId}`);
        });
      }, []);

      const runAction = async (key, rpcMethod, params, customFn = null, forceRefresh = false) => {
        setBusyKey(key);
        setFeedback('');
        try {
          if (customFn) {
            await customFn();
            await refresh(true);
          } else {
            const reply = await env.request(rpcMethod, params || {});
            if (reply?.error) setFeedback(reply.error);
            else applyReplyPatch(reply);
            if (forceRefresh) await refresh(Boolean(params?.rescan));
          }
        } catch (actionErr) {
          setFeedback(actionErr?.message || text('操作失败', 'Action failed'));
        } finally {
          setBusyKey('');
        }
      };

      const skinEnabled = prism.config?.skinEnabled !== false && prism.canary?.state !== 'tripped';
      const externalPatchActive = detectExternalThemePatch();
      const subTabs = [
        ['library', text('壁纸与播放', 'Wallpapers')],
        ['glass', text('液态玻璃 (12区)', 'Liquid Glass')],
        ['theme', text('书卷主题与字体', 'Themes & Fonts')],
        ['motion', text('动效与侧栏', 'Motion & Sidebar')],
        ['snapshots', text('配置快照', 'Snapshots')]
      ];

      return h('div', { className: 'pt-ap-root', 'data-testid': 'agy-appearance-workspace' },
        h('div', { className: 'pt-ap-header' },
          h('div', null,
            h('div', { className: 'pt-ap-title' }, text('外观与壁纸工作台', 'Appearance & Wallpaper Studio')),
            h('div', { className: 'pt-muted' }, text('统一管理动态壁纸、12 区域液态玻璃、昼夜书卷色板、四层字体与底栏指标胶囊（快捷键 Ctrl+Alt+W / 紧急恢复 Ctrl+Alt+Shift+R）', 'Unified studio for live wallpapers, 12-region liquid glass, bookish themes, 4-layer typography and metrics capsule (Ctrl+Alt+W / Ctrl+Alt+Shift+R)'))),
          h('div', { className: 'pt-ap-actions' },
            h(Uy, {
              variant: skinEnabled ? 'primary' : 'secondary',
              size: 'sm',
              type: 'button',
              disabled: Boolean(busyKey) || !prism.online,
              'data-testid': 'agy-ap-master-skin',
              onClick: () => runAction('toggle-skin', 'prism.toggleSkin', { enabled: !skinEnabled })
            }, skinEnabled ? text('液态玻璃：已开启', 'Glass Skin: On') : text('液态玻璃：已关闭', 'Glass Skin: Off')),
            h(Uy, {
              variant: 'ghost',
              size: 'sm',
              type: 'button',
              disabled: Boolean(busyKey),
              'data-testid': 'agy-ap-restore-native',
              onClick: () => runAction('restore', 'prism.restore', {})
            }, text('恢复原生外观', 'Restore Native')))),
        externalPatchActive && h('div', { className: 'pt-ap-feedback', 'data-tone': 'error', role: 'alert', 'data-testid': 'agy-ap-theme-patch-warning' },
          text('检测到外部 theme-patch 正在运行并覆写不透明底色，可能遮挡动态壁纸或出现双份指标胶囊；建议停用 theme-patch 以避免冲突。', 'External theme-patch detected overriding opaque background colors, which may hide wallpapers or duplicate the metrics capsule.')),
        h('div', { className: 'pt-ap-subnav', role: 'tablist' },
          ...subTabs.map(([id, lbl]) => h('button', {
            key: id,
            type: 'button',
            role: 'tab',
            'aria-selected': subTab === id,
            className: `pt-ap-tab ${subTab === id ? 'pt-ap-tab-active' : ''}`.trim(),
            'data-testid': `agy-ap-nav-${id}`,
            onClick: () => setSubTab(id)
          }, lbl))),
        feedback && h('div', { className: 'pt-ap-feedback', role: 'status' }, feedback),
        prism.error && h('div', { className: 'pt-ap-feedback', 'data-tone': 'error', role: 'alert' }, prism.error),
        subTab === 'library' && h(LibrarySection, { prism, runAction, busy: Boolean(busyKey) }),
        subTab === 'glass' && h(GlassSection, { prism, runAction, setPrismState, busy: Boolean(busyKey), activeRegion, setActiveRegion }),
        subTab === 'theme' && h(ThemeTypographySection, { options, update }),
        subTab === 'motion' && h(MotionSidebarSection, { options, update, prism, runAction, busy: Boolean(busyKey) }),
        subTab === 'snapshots' && h(SnapshotsSection, { prism, runAction, busy: Boolean(busyKey) })
      );
    };
  }

  globalThis.__agyCreateAppearancePanel = createAppearancePanelFactory;
})();
