// Scheme C 模型名称同行实时指标胶囊（tok/s · TTFT · Ctx/Limit (%) · Out + 子代理聚合 + Hover 详情卡）
(() => {
  const MIDDLE_ENTER_BOTTOM_PX = 165;
  const MIDDLE_EXIT_BOTTOM_PX = 180;

  function formatCompactCount(rawValue, tokenUnit = 'compact') {
    const num = Number(rawValue || 0);
    if (!Number.isFinite(num) || num <= 0) return '0';
    if (tokenUnit === 'zh') {
      if (num >= 1e8) return `${(num / 1e8).toFixed(num >= 1e9 ? 1 : 2).replace(/\.0+$/, '')}亿`;
      if (num >= 1e4) return `${(num / 1e4).toFixed(num >= 1e5 ? 0 : 1).replace(/\.0$/, '')}万`;
      return String(Math.round(num));
    }
    if (num >= 1e9) return `${(num / 1e9).toFixed(1).replace(/\.0$/, '')}B`;
    if (num >= 1e6) return `${(num / 1e6).toFixed(num >= 1e7 ? 0 : 1).replace(/\.0$/, '')}m`;
    if (num >= 1e3) return `${(num / 1e3).toFixed(num >= 1e4 ? 0 : 1).replace(/\.0$/, '')}k`;
    return String(Math.round(num));
  }

  function formatSeconds(rawMs) {
    const ms = Number(rawMs);
    if (!Number.isFinite(ms) || ms < 0) return '--';
    return `${(ms / 1000).toFixed(1)}s`;
  }

  function resolveContextRatio(usedTokens, limitTokens) {
    if (!Number.isFinite(usedTokens) || usedTokens <= 0 || !Number.isFinite(limitTokens) || limitTokens <= 0) {
      return 0;
    }
    return Math.min(999, Math.round((usedTokens / limitTokens) * 100));
  }

  function buildCapsuleSnapshot({ session, subagentTotals, settings }) {
    const telemetry = session?.telemetry || {};
    const ctxWindow = session?.contextWindow || {};
    const tokenUnit = settings?.tokenUnit || 'compact';
    const limitTokens = Number(settings?.contextLimit || 0) > 0
      ? Number(settings.contextLimit)
      : Number(ctxWindow.limitTokens || ctxWindow.maxTokens || 256000);
    const usedTokens = Number(ctxWindow.usedTokens || telemetry.lastContextTokens || 0);
    const outputTokens = Number(telemetry.outputTokens || 0);
    const displayTps = Number(telemetry.latestTps ?? telemetry.tps ?? 0);
    const ttftMs = Number(telemetry.latestTtftMs ?? telemetry.avgTtftMs ?? NaN);
    const cacheRead = Number(ctxWindow.cacheReadTokens ?? telemetry.cacheReadTokens ?? 0);
    const inputTotal = Number(ctxWindow.inputTokens ?? telemetry.inputTokens ?? 0);
    const cacheRate = (cacheRead + inputTotal) > 0
      ? Math.round((cacheRead / (cacheRead + inputTotal)) * 1000) / 10
      : null;
    const subCount = Number(subagentTotals?.count || 0);
    const subOut = Number(subagentTotals?.outputTokens || 0);
    const ratioPct = resolveContextRatio(usedTokens, limitTokens);
    const remainTokens = Math.max(0, limitTokens - usedTokens);
    return {
      hasData: usedTokens > 0 || outputTokens > 0 || displayTps > 0,
      tpsText: displayTps > 0 ? `${Math.round(displayTps)} tok/s` : '-- tok/s',
      ttftText: Number.isFinite(ttftMs) ? `TTFT ${formatSeconds(ttftMs)}` : 'TTFT --',
      ctxText: `Ctx ${formatCompactCount(usedTokens, tokenUnit)}/${formatCompactCount(limitTokens, tokenUnit)} (${ratioPct}%)`,
      outText: `Out ${formatCompactCount(outputTokens, tokenUnit)}`,
      subText: settings?.capsuleShowSubagents !== false && subCount > 0 ? `+${subCount} sub` : '',
      ratioPct,
      detail: {
        streamTps: telemetry.tps != null ? `${Number(telemetry.tps).toFixed(1)} tok/s` : '--',
        latestTps: telemetry.latestTps != null ? `${Number(telemetry.latestTps).toFixed(1)} tok/s` : '--',
        avgTtft: formatSeconds(telemetry.avgTtftMs),
        remainCtx: formatCompactCount(remainTokens, tokenUnit),
        cacheHit: cacheRate != null ? `${cacheRate.toFixed(1)}%` : '--',
        totalOut: formatCompactCount(outputTokens + subOut, tokenUnit),
        subOut: subCount > 0 ? `${subCount} (${formatCompactCount(subOut, tokenUnit)})` : ''
      }
    };
  }

  function computeWrappedMode(availableWidthPx, currentlyWrapped) {
    if (!Number.isFinite(availableWidthPx) || availableWidthPx <= 0) return currentlyWrapped;
    if (!currentlyWrapped && availableWidthPx < MIDDLE_ENTER_BOTTOM_PX) return true;
    if (currentlyWrapped && availableWidthPx >= MIDDLE_EXIT_BOTTOM_PX) return false;
    return currentlyWrapped;
  }

  function createMetricsCapsuleComponent({ R, h }) {
    return function MetricsCapsule({ session, subagentTotals, settings, textFn }) {
      const label = typeof textFn === 'function' ? textFn : (zh => zh);
      const [wrapped, setWrapped] = R.useState(false);
      const [hovered, setHovered] = R.useState(false);
      const rootRef = R.useRef(null);
      const snapshot = R.useMemo(
        () => buildCapsuleSnapshot({ session, subagentTotals, settings }),
        [session, subagentTotals, settings?.tokenUnit, settings?.contextLimit, settings?.capsuleShowSubagents]
      );

      R.useEffect(() => {
        const node = rootRef.current;
        const hostRow = node?.parentElement;
        if (!hostRow || typeof ResizeObserver !== 'function') return undefined;
        const observer = new ResizeObserver(entries => {
          const entry = entries[0];
          if (!entry) return;
          const width = entry.contentRect?.width || hostRow.clientWidth || 0;
          setWrapped(prev => computeWrappedMode(width, prev));
        });
        observer.observe(hostRow);
        return () => observer.disconnect();
      }, []);

      if (!snapshot.hasData) return null;
      const toneClass = snapshot.ratioPct >= 85 ? 'pt-cap-crit' : snapshot.ratioPct >= 65 ? 'pt-cap-warn' : '';
      const dot = key => h('span', { key, className: 'pt-cap-dot', 'aria-hidden': 'true' });

      return h('div', {
        ref: rootRef,
        className: `pt-metrics-capsule ${wrapped ? 'pt-cap-wrapped' : ''} ${toneClass}`.trim(),
        'data-testid': 'agy-metrics-capsule',
        'data-wrapped': wrapped ? 'true' : 'false',
        onMouseEnter: () => setHovered(true),
        onMouseLeave: () => setHovered(false)
      },
        h('span', { className: 'pt-cap-divider', 'aria-hidden': 'true' }),
        h('span', { className: 'pt-cap-seg' }, snapshot.tpsText),
        dot('d1'),
        h('span', { className: 'pt-cap-seg' }, snapshot.ttftText),
        dot('d2'),
        h('span', { className: 'pt-cap-seg pt-cap-ctx' }, snapshot.ctxText),
        dot('d3'),
        h('span', { className: 'pt-cap-seg' }, snapshot.outText),
        snapshot.subText ? h('span', { className: 'pt-cap-sub' }, snapshot.subText) : null,
        hovered && h('div', { className: 'pt-cap-tip', role: 'tooltip', 'data-testid': 'agy-metrics-capsule-tip' },
          h('div', { className: 'pt-cap-tip-row' }, h('span', null, label('平均流式速度', 'Avg speed')), h('strong', null, snapshot.detail.streamTps)),
          h('div', { className: 'pt-cap-tip-row' }, h('span', null, label('最近请求速度', 'Latest speed')), h('strong', null, snapshot.detail.latestTps)),
          h('div', { className: 'pt-cap-tip-row' }, h('span', null, label('平均首字延迟', 'Avg TTFT')), h('strong', null, snapshot.detail.avgTtft)),
          h('div', { className: 'pt-cap-tip-row' }, h('span', null, label('剩余上下文', 'Remaining ctx')), h('strong', null, snapshot.detail.remainCtx)),
          h('div', { className: 'pt-cap-tip-row' }, h('span', null, label('缓存命中率', 'Cache hit')), h('strong', null, snapshot.detail.cacheHit)),
          snapshot.detail.subOut && h('div', { className: 'pt-cap-tip-row' }, h('span', null, label('子智能体汇总', 'Subagents')), h('strong', null, snapshot.detail.subOut))
        )
      );
    };
  }

  function renderMetricsCapsule({ R, h, session, subagentTotals, settings, textFn }) {
    const Component = createMetricsCapsuleComponent({ R, h });
    return Component({ session, subagentTotals, settings, textFn });
  }

  globalThis.__agyMetricsCapsule = {
    MIDDLE_ENTER_BOTTOM_PX,
    MIDDLE_EXIT_BOTTOM_PX,
    formatCompactCount,
    buildCapsuleSnapshot,
    computeWrappedMode,
    createMetricsCapsuleComponent,
    renderMetricsCapsule
  };
})();
