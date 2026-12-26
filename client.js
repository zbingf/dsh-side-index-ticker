window.__ModuleLoader__.load({
  id: '@local/dsh-side-index-ticker',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useEffect, useMemo, useRef, useState } = React;

    const NS = 'dsh-side-index-ticker';
    const STORAGE_KEY = 'dsh-side-index-ticker.config.v2';
    const LEGACY_STORAGE_KEY = 'dsh-side-index-ticker.config.v1';
    const GOLD_SECID = '101.GC00Y';
    const QUOTES_ENDPOINT = '/dsh-index-ticker/quotes';
    const TURNOVER_ENDPOINT = '/dsh-index-ticker/turnover';
    const TURNOVER_KEY = '__a_share_turnover__';
    const POLL_MS = 30000;
    const MAX_INDICES = 12;
    const DEFAULT_MARKER_WIDTH = 20;
    const MIN_MARKER_WIDTH = 14;
    const MAX_MARKER_WIDTH = 48;
    const SECID_RE = /^\d{1,3}\.[A-Za-z0-9]{1,12}$/;
    const UP_COLOR = 'var(--dsw-alias-state-error-primary, #e0433f)';
    const DOWN_COLOR = 'var(--dsw-alias-state-success-primary, #1fa463)';
    const FLAT_COLOR = 'var(--dsw-alias-label-secondary, #8a8f98)';

    const DEFAULT_CONFIG = {
      indices: [
        { secid: '1.000001', name: '上证指数', short: '上' },
        { secid: '1.000688', name: '科创50', short: '科' },
        { secid: '101.GC00Y', name: 'COMEX黄金', short: '金' },
      ],
      depthMaxPct: 3,
      turnoverEnabled: true,
      showMarkers: true,
      quoteMode: 'simple',
      markerStyle: 'block',
      draggable: true,
      side: 'right',
      topPct: 50,
      markerWidth: DEFAULT_MARKER_WIDTH,
    };

    const ZH = {
      title: '侧边行情',
      subtitle: 'A股 / COMEX黄金 · 多源行情',
      settingsSubtitle: '品种、标记、样式与布局',
      settingsNav: '侧边行情',
      saved: '已保存',
      refresh: '刷新',
      refreshing: '刷新中…',
      settings: '设置',
      collapse: '收起',
      loading: '正在获取行情…',
      updated: '行情时间 {time}',
      source: '仅供参考 · 不构成投资建议',
      error: '行情获取失败：{message}',
      stale: '当前显示的是上次成功获取的数据',
      open: '今开',
      high: '最高',
      low: '最低',
      prevClose: '昨收',
      noData: '暂无数据',
      turnoverTitle: 'A股成交额',
      turnoverCode: '沪深京',
      turnoverShort: '额',
      turnoverToggleLabel: '显示A股成交额',
      turnoverToggleNote: '在侧边增加「额」标记块：汇总沪市、深市、北交所实时成交额；点击查看分市场明细及与上一交易日全天的增减对比',
      turnoverMarkerAria: 'A股成交额 {value}，点击查看明细',
      turnoverSh: '沪市',
      turnoverSz: '深市',
      turnoverBj: '北证',
      turnoverShSz: '沪深',
      turnoverCompareUp: '较上日全天 放量 {amount}',
      turnoverCompareDown: '较上日全天 缩量 {amount}',
      turnoverCompareFlat: '与上日全天持平',
      turnoverComparePending: '较上日全天 —',
      turnoverCompareSameUp: '较昨日此时 放量 {amount}',
      turnoverCompareSameDown: '较昨日此时 缩量 {amount}',
      turnoverCompareSameFlat: '较昨日此时 持平',
      turnoverRefresh: '数据每 30 秒自动刷新',
      markersAria: '{name} {pct}，点击查看行情',
      expand: '展开',
      collapseAction: '收起',
      pickIndexTitle: '指数 / 品种列表（可增删替换）',
      pickIndexNote: '代码格式：市场.代码（1=沪市，0=深市，101=COMEX等外盘期货），如 1.000001、1.000688、101.GC00Y',
      shortLabel: '标记字',
      shortPlaceholder: '字',
      shortNote: '每个指数/品种对应一个右侧标记块，块上标注 1 个字；留空则自动取名称首字（如 上、科、金）',
      namePlaceholder: '名称',
      codePlaceholder: '1.000001',
      remove: '删除',
      addIndex: '＋ 添加指数',
      maxDepthLabel: '满色涨跌幅阈值（%）',
      maxDepthNote: '单个品种涨跌幅绝对值达到该值时，其标记块颜色最深，范围 0.5–20',
      quoteModeLabel: '小框显示模式',
      quoteModeSimple: '简介模式',
      quoteModeDetailed: '详细模式',
      quoteModeNote: '简介模式不显示今开、最高、最低、昨收；详细模式显示完整行情',
      markerStyleLabel: '隐藏块样式',
      markerStyleBar: '柱状水线',
      markerStyleBlock: '方块底色',
      markerStyleNote: '柱状水线：方块中间横线为 0% 基准，红柱向上表示上涨、绿柱向下表示下跌，柱越长涨跌幅越大；柱体与水线为背景，单字保持居中不变。方块底色：整个方块由灰白随涨跌幅度渐变到红色或绿色',
      markerSizeLabel: '隐藏块大小',
      markerSizeNote: '默认 20×22 px；调整宽度后高度、单字字号与柱状水线会按比例缩放，范围 14–48',
      showMarkersLabel: '显示侧边栏隐藏块',
      showMarkersNote: '关闭后不显示侧边栏的所有隐藏块（包括成交额「额」块）；品种、样式与停靠位置等配置会保留，重新勾选并保存即可恢复显示',
      draggableLabel: '可拖动',
      draggableNote: '勾选后可直接拖动隐藏块组到界面左侧或右侧的任意高度；松手吸附到最近一侧并记住位置',
      save: '保存',
      cancel: '取消',
      restoreDefaults: '恢复默认',
      errSecid: '第 {row} 行代码格式不正确：{value}',
      errEmptyValue: '（空）',
      errDuplicate: '品种代码重复：{value}',
      errMaxDepth: '满色阈值需为 0.5–20 之间的数字',
      errMarkerWidth: '隐藏块大小需为 14–48 之间的整数（px）',
    };

    const EN = {
      title: '侧边行情',
      subtitle: 'A-shares / COMEX gold · multi-source',
      settingsSubtitle: 'Symbols, markers, style and layout',
      settingsNav: '侧边行情',
      saved: 'Saved',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      settings: 'Settings',
      collapse: 'Collapse',
      loading: 'Loading quotes…',
      updated: 'Quote time {time}',
      source: 'For reference only · not investment advice',
      error: 'Quote fetch failed: {message}',
      stale: 'Showing the last successful fetch',
      open: 'Open',
      high: 'High',
      low: 'Low',
      prevClose: 'Prev close',
      noData: 'No data',
      turnoverTitle: 'A-share turnover',
      turnoverCode: 'SH+SZ+BJ',
      turnoverShort: '额',
      turnoverToggleLabel: 'Show A-share turnover',
      turnoverToggleNote: 'Adds a turnover marker block: combined real-time turnover of Shanghai, Shenzhen and Beijing markets; click for the breakdown and comparison with the previous trading day',
      turnoverMarkerAria: 'A-share turnover {value}. Click to view details',
      turnoverSh: 'Shanghai',
      turnoverSz: 'Shenzhen',
      turnoverBj: 'Beijing',
      turnoverShSz: 'SH+SZ',
      turnoverCompareUp: 'vs prior day full day · higher by {amount}',
      turnoverCompareDown: 'vs prior day full day · lower by {amount}',
      turnoverCompareFlat: 'Flat vs prior day full day',
      turnoverComparePending: 'vs prior day full day —',
      turnoverCompareSameUp: 'vs prior day same time · higher by {amount}',
      turnoverCompareSameDown: 'vs prior day same time · lower by {amount}',
      turnoverCompareSameFlat: 'Flat vs prior day same time',
      turnoverRefresh: 'Auto-refreshes every 30 seconds',
      markersAria: '{name} {pct}. Click to view quote',
      expand: 'expand',
      collapseAction: 'collapse',
      pickIndexTitle: 'Indices / symbols (add, remove, replace)',
      pickIndexNote: 'Code format: market.code (1 = Shanghai, 0 = Shenzhen, 101 = COMEX and other global futures), e.g. 1.000001, 1.000688, 101.GC00Y',
      shortLabel: 'Marker letter',
      shortPlaceholder: 'A',
      shortNote: 'One marker block per index or symbol, labelled with a single character. Leave blank to use the first character of the name (e.g. 上, 科, 金).',
      namePlaceholder: 'Name',
      codePlaceholder: '1.000001',
      remove: 'Remove',
      addIndex: '+ Add index',
      maxDepthLabel: 'Full-depth change threshold (%)',
      maxDepthNote: 'Each instrument’s own marker reaches the deepest color when its absolute change reaches this value; 0.5–20',
      quoteModeLabel: 'Small box mode',
      quoteModeSimple: 'Simple',
      quoteModeDetailed: 'Detailed',
      quoteModeNote: 'Simple hides Open, High, Low and Prev close; Detailed shows the full quote',
      markerStyleLabel: 'Marker style',
      markerStyleBar: 'Baseline bar',
      markerStyleBlock: 'Shaded block',
      markerStyleNote: 'Baseline bar: a horizontal 0% line across the middle; red bars rise for gains and green bars fall for losses, with bar length growing with the change. The bar and baseline sit behind the centered single-character label. Shaded block: the whole block shifts from gray-white into deeper red or green as the change grows.',
      markerSizeLabel: 'Hidden block size',
      markerSizeNote: 'Default 20×22 px. Height, label font size and baseline bar scale with width; range 14–48.',
      showMarkersLabel: 'Show sidebar markers',
      showMarkersNote: 'When unchecked, all sidebar marker blocks (including the turnover marker) are hidden. Instruments, style and position are kept; check again and save to restore them.',
      draggableLabel: 'Draggable',
      draggableNote: 'When checked, drag the hidden block group to the left or right edge at any height. It snaps to the nearest side and remembers the position.',
      save: 'Save',
      cancel: 'Cancel',
      restoreDefaults: 'Restore defaults',
      errSecid: 'Row {row} has an invalid code: {value}',
      errEmptyValue: '(empty)',
      errDuplicate: 'Duplicate symbol code: {value}',
      errMaxDepth: 'Full-depth threshold must be a number between 0.5 and 20',
      errMarkerWidth: 'Hidden block size must be a whole number between 14 and 48 px',
    };

    const CSS = `
    .dsit-root{position:fixed;right:0;top:50%;transform:translateY(-50%);--dsit-marker-w:20px;--dsit-marker-h:22px;display:flex;align-items:center;pointer-events:none;z-index:30;font-family:inherit;line-height:1.4;text-align:left}
    .dsit-markers{position:relative;display:flex;flex-direction:column;gap:4px;align-items:flex-end;pointer-events:auto;padding:2px 0}
    .dsit-root.is-left .dsit-markers{align-items:flex-start}
    .dsit-root.is-draggable .dsit-markers{cursor:grab;touch-action:none}
    .dsit-root.is-draggable .dsit-marker{cursor:grab}
    .dsit-root.is-dragging .dsit-markers,.dsit-root.is-dragging .dsit-marker{cursor:grabbing}
    .dsit-marker{width:var(--dsit-marker-w);height:var(--dsit-marker-h);padding:0;border:0;border-radius:calc(var(--dsit-marker-h) * .318) 0 0 calc(var(--dsit-marker-h) * .318);cursor:pointer;background:rgba(128,128,128,.35);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),-1px 1px 4px rgba(0,0,0,.18);transition:width .16s ease,filter .16s ease;display:flex;align-items:center;justify-content:center;font:inherit;font-size:calc(var(--dsit-marker-w) * .55);font-weight:700;line-height:1;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.65);user-select:none;flex-shrink:0}
    .dsit-root.is-left .dsit-marker{border-radius:0 calc(var(--dsit-marker-h) * .318) calc(var(--dsit-marker-h) * .318) 0}
    .dsit-marker:hover{width:calc(var(--dsit-marker-w) + 6px);filter:brightness(1.08) saturate(1.05)}
    .dsit-marker.is-active{width:calc(var(--dsit-marker-w) + 6px);filter:brightness(1.06)}
.dsit-marker:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4d6bfe);outline-offset:2px}
.dsit-marker.is-bar{position:relative;background:rgba(128,128,128,.24);color:var(--dsw-alias-label-primary,#fff);overflow:hidden}
    .dsit-marker-bar{position:absolute;left:50%;width:calc(var(--dsit-marker-w) * .7);transform:translateX(-50%);z-index:1;pointer-events:none}
.dsit-marker-bar.is-up{border-radius:3px 3px 1px 1px}
.dsit-marker-bar.is-down{border-radius:1px 1px 3px 3px}
.dsit-marker-baseline{position:absolute;left:2px;right:2px;top:50%;height:1.5px;margin-top:-.75px;z-index:2;border-radius:2px;background:rgba(190,196,205,.8);pointer-events:none}
.dsit-marker-label{position:relative;z-index:3;display:block;line-height:1;font-size:inherit;font-weight:inherit;color:inherit;text-shadow:inherit;pointer-events:none}
    .dsit-panel{position:absolute;right:100%;top:50%;margin-right:8px;width:198px;max-width:calc(100vw - 56px);max-height:70vh;overflow-y:auto;box-sizing:border-box;padding:7px 8px;border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.28));border-radius:10px;background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-label-primary,#1f2328);box-shadow:0 8px 22px rgba(0,0,0,.2);opacity:0;visibility:hidden;pointer-events:none;transform:translateY(-50%) translateX(18px);transition:transform .2s cubic-bezier(.2,.8,.2,1),opacity .18s ease,visibility .2s}
    .dsit-panel.is-open{opacity:1;visibility:visible;pointer-events:auto;transform:translateY(-50%) translateX(0)}
    .dsit-root.is-left .dsit-panel{right:auto;left:100%;margin-right:0;margin-left:8px;transform:translateY(-50%) translateX(-18px)}
    .dsit-root.is-left .dsit-panel.is-open{transform:translateY(-50%) translateX(0)}
.dsit-panel .dsit-quote{margin-top:0;padding:0;border:0;background:transparent}
.dsit-btn{font:inherit;font-size:11px;line-height:1;height:24px;padding:0 8px;border-radius:6px;border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.28));background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;white-space:nowrap;transition:background .15s ease,color .15s ease}
.dsit-btn:hover{background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.1));color:var(--dsw-alias-label-primary,#1f2328)}
.dsit-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4d6bfe);outline-offset:1px}
.dsit-btn:disabled{opacity:.45;cursor:default}
.dsit-btn-primary{background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary,#111827));border-color:transparent;color:var(--dsw-alias-label-primary-inverted,#fff)}
    .dsit-btn-primary:hover{background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-brand-primary,#111827));color:var(--dsw-alias-label-primary-inverted,#fff)}
.dsit-btn.is-selected{background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary,#111827));border-color:transparent;color:var(--dsw-alias-label-primary-inverted,#fff)}
.dsit-btn.is-selected:hover{background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-brand-primary,#111827));color:var(--dsw-alias-label-primary-inverted,#fff)}
.dsit-mode-switch{display:flex;gap:4px;flex-shrink:0}
.dsit-quote{margin-top:6px;padding:7px 8px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.18));background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.06))}
.dsit-quote-head{display:flex;align-items:center;gap:6px;min-width:0}
.dsit-name{font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsit-code{font-size:9px;color:var(--dsw-alias-label-secondary,#6b7280);font-variant-numeric:tabular-nums}
.dsit-price-row{display:flex;align-items:baseline;gap:6px;margin-top:4px;flex-wrap:wrap}
.dsit-price{font-size:18px;font-weight:650;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
.dsit-delta{font-size:10px;font-weight:600;padding:1px 5px;border-radius:5px;font-variant-numeric:tabular-nums;white-space:pre}
.dsit-grid{display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;margin-top:5px;font-size:10px;color:var(--dsw-alias-label-secondary,#6b7280);font-variant-numeric:tabular-nums}
.dsit-grid b{font-weight:500;color:var(--dsw-alias-label-primary,#1f2328)}
.dsit-foot{display:flex;justify-content:space-between;gap:8px;margin-top:6px;font-size:9px;color:var(--dsw-alias-label-secondary,#6b7280)}
.dsit-error{margin-top:8px;font-size:11px;color:var(--dsw-alias-state-error-primary,#e0433f);word-break:break-word}
.dsit-loading,.dsit-empty{margin-top:6px;font-size:11px;color:var(--dsw-alias-label-secondary,#6b7280)}
.dsit-turnover-note{margin-top:5px;font-size:10px;line-height:1.35;font-variant-numeric:tabular-nums}
.dsit-settings-page{display:flex;flex-direction:column;gap:18px;max-width:720px;padding:4px 0 24px;box-sizing:border-box;color:var(--dsw-alias-label-primary,#1f2328)}
.dsit-settings-title{margin:0;font-size:18px;line-height:28px;font-weight:500;color:var(--dsw-alias-label-primary,#1f2328)}
.dsit-settings-desc{margin:4px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary,#6b7280)}
.dsit-settings-card{padding:14px 16px;border:0.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2,rgba(128,128,128,.28)));border-radius:var(--dsw-radius-xl,12px);background:var(--dsw-alias-settings-card-fill,transparent);box-sizing:border-box}
.dsit-settings-page .dsit-settings{margin-top:0}
.dsit-saved{font-size:11px;color:var(--dsw-alias-state-success-primary,#1fa463)}
.dsit-settings{margin-top:10px}
.dsit-section{font-size:12px;font-weight:600;margin-bottom:6px}
.dsit-note{font-size:10px;color:var(--dsw-alias-label-secondary,#6b7280);margin-top:4px;line-height:1.45}
.dsit-edit-row{display:flex;align-items:center;gap:4px;margin-bottom:5px}
.dsit-edit-row .dsit-input-short{flex:0 0 32px;width:32px;padding:0;text-align:center;font-weight:600}
.dsit-edit-row .dsit-input-name{flex:1 1 100px;width:100px;min-width:48px}
.dsit-edit-row .dsit-input-code{flex:0 0 84px;width:84px;font-variant-numeric:tabular-nums}
.dsit-input{height:26px;box-sizing:border-box;padding:0 7px;border-radius:6px;border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.28));background:var(--dsw-alias-bg-layer-1,rgba(128,128,128,.06));color:var(--dsw-alias-label-primary,#1f2328);font:inherit;font-size:12px;min-width:0}
.dsit-input:focus{outline:none;border-color:var(--dsw-alias-brand-primary,#4d6bfe)}
.dsit-del{width:24px;padding:0;text-align:center;flex-shrink:0}
    .dsit-field{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px;font-size:12px}
    .dsit-field .dsit-input{width:86px;text-align:right}
    .dsit-switch{display:inline-flex;align-items:center;gap:7px;font-size:12px;color:var(--dsw-alias-label-primary,#1f2328);cursor:pointer;user-select:none}
    .dsit-switch input{width:15px;height:15px;margin:0;accent-color:var(--dsw-alias-brand-primary,#111827);cursor:pointer}
.dsit-settings-actions{display:flex;gap:6px;margin-top:12px;align-items:center}
.dsit-settings-actions .dsit-spacer{flex:1}
.dsit-settings-error{margin-top:8px;font-size:11px;line-height:1.45;color:var(--dsw-alias-state-error-primary,#e0433f);word-break:break-word}
`;

    function formatTemplate(template, vars) {
      return String(template).replace(/\{(\w+)\}/g, (match, key) =>
        vars && Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match,
      );
    }

    function firstChar(value) {
      const chars = Array.from(String(value == null ? '' : value).trim());
      return chars.length > 0 ? chars[0] : '';
    }

    function deriveShort(name) {
      return firstChar(name) || '指';
    }

    function normalizeShort(value, name) {
      return firstChar(value) || deriveShort(name);
    }

    function clampMarkerWidth(value) {
      const width = Number(value);
      if (!Number.isFinite(width)) return DEFAULT_MARKER_WIDTH;
      return Math.round(Math.min(MAX_MARKER_WIDTH, Math.max(MIN_MARKER_WIDTH, width)));
    }

    function markerHeightFor(width) {
      return Math.round(clampMarkerWidth(width) * 1.1);
    }

    function sanitizeConfig(input) {
      const out = {
        indices: DEFAULT_CONFIG.indices.map((item) => ({ ...item })),
        depthMaxPct: DEFAULT_CONFIG.depthMaxPct,
        turnoverEnabled: DEFAULT_CONFIG.turnoverEnabled,
        showMarkers: DEFAULT_CONFIG.showMarkers,
        quoteMode: DEFAULT_CONFIG.quoteMode,
        markerStyle: DEFAULT_CONFIG.markerStyle,
        draggable: DEFAULT_CONFIG.draggable,
        side: DEFAULT_CONFIG.side,
        topPct: DEFAULT_CONFIG.topPct,
        markerWidth: DEFAULT_CONFIG.markerWidth,
      };
      if (!input || typeof input !== 'object') return out;

      const list = [];
      if (Array.isArray(input.indices)) {
        for (const raw of input.indices) {
          if (!raw || typeof raw !== 'object') continue;
          const secid = String(raw.secid == null ? '' : raw.secid).trim();
          if (!SECID_RE.test(secid)) continue;
          if (list.some((item) => item.secid === secid)) continue;
          const name = String(raw.name == null ? '' : raw.name).trim().slice(0, 24);
          list.push({ secid, name, short: normalizeShort(raw.short, name) });
          if (list.length >= MAX_INDICES) break;
        }
      }
      if (list.length > 0) out.indices = list;

      const maxPct = Number(input.depthMaxPct);
      if (Number.isFinite(maxPct)) out.depthMaxPct = Math.round(Math.min(20, Math.max(0.5, maxPct)) * 100) / 100;
      if (typeof input.turnoverEnabled === 'boolean') out.turnoverEnabled = input.turnoverEnabled;
      if (typeof input.showMarkers === 'boolean') out.showMarkers = input.showMarkers;
      if (input.quoteMode === 'detailed' || input.quoteMode === 'simple') out.quoteMode = input.quoteMode;
      if (input.markerStyle === 'bar' || input.markerStyle === 'block') out.markerStyle = input.markerStyle;
      if (typeof input.draggable === 'boolean') out.draggable = input.draggable;
      if (input.side === 'left' || input.side === 'right') out.side = input.side;
      const topPct = Number(input.topPct);
      if (Number.isFinite(topPct)) out.topPct = Math.round(Math.min(100, Math.max(0, topPct)) * 100) / 100;
      if (input.markerWidth !== undefined && input.markerWidth !== null && input.markerWidth !== '') {
        out.markerWidth = clampMarkerWidth(input.markerWidth);
      }

      return out;
    }

    function loadConfig() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) return sanitizeConfig(JSON.parse(raw));
        const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
        if (!legacyRaw) return sanitizeConfig(null);
        const migrated = sanitizeConfig(JSON.parse(legacyRaw));
        if (
          migrated.indices.length < MAX_INDICES &&
          !migrated.indices.some((item) => item.secid === GOLD_SECID)
        ) {
          migrated.indices = [
            ...migrated.indices,
            { secid: GOLD_SECID, name: 'COMEX黄金', short: '金' },
          ];
        }
        if (persistConfig(migrated)) {
          try {
            window.localStorage.removeItem(LEGACY_STORAGE_KEY);
          } catch {
            // keep legacy key when removal fails
          }
        }
        return migrated;
      } catch {
        return sanitizeConfig(null);
      }
    }

    function persistConfig(config) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
        return true;
      } catch {
        return false;
      }
    }

    let currentConfig = loadConfig();
    const configSubscribers = new Set();

    function getConfig() {
      return currentConfig;
    }

    function subscribeConfig(listener) {
      configSubscribers.add(listener);
      return () => {
        configSubscribers.delete(listener);
      };
    }

    function commitConfig(next) {
      currentConfig = next;
      persistConfig(next);
      for (const listener of Array.from(configSubscribers)) {
        try {
          listener();
        } catch {
          // keep other subscribers alive
        }
      }
    }

    function fmtNum(value) {
      return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(2) : '—';
    }

    function fmtChange(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
      return `${value > 0 ? '+' : ''}${value.toFixed(2)}`;
    }

    function fmtPct(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
      return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
    }

    function fmtTurnover(yuan) {
      if (typeof yuan !== 'number' || !Number.isFinite(yuan) || yuan < 0) return '—';
      const yi = yuan / 1e8;
      if (yi >= 10000) return `${(yi / 10000).toFixed(2)}万亿`;
      if (yi >= 1000) return `${Math.round(yi)}亿`;
      if (yi >= 100) return `${yi.toFixed(0)}亿`;
      return `${yi.toFixed(2)}亿`;
    }

    function fmtTurnoverDelta(yuan) {
      const abs = Math.abs(typeof yuan === 'number' && Number.isFinite(yuan) ? yuan : 0);
      return fmtTurnover(abs) === '—' ? '—' : fmtTurnover(abs);
    }

    function fmtStamp(unixSeconds) {
      if (typeof unixSeconds !== 'number' || !Number.isFinite(unixSeconds) || unixSeconds <= 0) return '—';
      const d = new Date(unixSeconds * 1000);
      const pad = (n) => String(n).padStart(2, '0');
      return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    }

    function trendColor(pct) {
      if (typeof pct !== 'number' || !Number.isFinite(pct) || pct === 0) return FLAT_COLOR;
      return pct > 0 ? UP_COLOR : DOWN_COLOR;
    }

    function trendTint(pct) {
      if (typeof pct !== 'number' || !Number.isFinite(pct) || pct === 0) return 'rgba(128,128,128,.12)';
      return pct > 0 ? 'rgba(224,67,63,.12)' : 'rgba(31,164,99,.12)';
    }

    const MARKER_NEUTRAL = { r: 192, g: 198, b: 207 };
    const MARKER_UP = { r: 185, g: 28, b: 28 };
    const MARKER_DOWN = { r: 14, g: 143, b: 78 };

    function markerPaint(pct, maxPct) {
      let rgb = MARKER_NEUTRAL;
      if (typeof pct === 'number' && Number.isFinite(pct) && pct !== 0) {
        const limit = typeof maxPct === 'number' && maxPct > 0 ? maxPct : 3;
        const ratio = Math.min(1, Math.abs(pct) / limit);
        const target = pct > 0 ? MARKER_UP : MARKER_DOWN;
        rgb = {
          r: Math.round(MARKER_NEUTRAL.r + (target.r - MARKER_NEUTRAL.r) * ratio),
          g: Math.round(MARKER_NEUTRAL.g + (target.g - MARKER_NEUTRAL.g) * ratio),
          b: Math.round(MARKER_NEUTRAL.b + (target.b - MARKER_NEUTRAL.b) * ratio),
        };
      }
      const channel = (value) => {
        const v = value / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      const luminance = 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
      const whiteContrast = 1.05 / (luminance + 0.05);
      const darkContrast = (luminance + 0.05) / 0.066;
      const useWhiteText = whiteContrast >= darkContrast;
      return {
        backgroundColor: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
        color: useWhiteText ? '#fff' : '#1f2328',
        textShadow: useWhiteText ? '0 1px 2px rgba(0,0,0,.65)' : '0 1px 0 rgba(255,255,255,.28)',
      };
    }

    function markerBar(pct, maxPct, markerHeight) {
      if (typeof pct !== 'number' || !Number.isFinite(pct) || pct === 0) return null;
      const limit = typeof maxPct === 'number' && maxPct > 0 ? maxPct : 3;
      const ratio = Math.min(1, Math.abs(pct) / limit);
      const light = pct > 0 ? { r: 230, g: 82, b: 76 } : { r: 47, g: 180, b: 96 };
      const deep = pct > 0 ? MARKER_UP : MARKER_DOWN;
      const color = `rgb(${Math.round(light.r + (deep.r - light.r) * ratio)}, ${Math.round(light.g + (deep.g - light.g) * ratio)}, ${Math.round(light.b + (deep.b - light.b) * ratio)})`;
      const height = typeof markerHeight === 'number' && Number.isFinite(markerHeight) && markerHeight > 0 ? markerHeight : 22;
      const maxBar = Math.max(2, (height * 10) / 22);
      return {
        dir: pct > 0 ? 'up' : 'down',
        height: Math.max(2, ratio * maxBar),
        color,
      };
    }

    function IndexTicker(props) {
      const t = typeof props.t === 'function' ? props.t : (key, vars) => formatTemplate(ZH[key] || key, vars);
      const [config, setConfig] = useState(getConfig);
      const [activeSecid, setActiveSecid] = useState(null);
      const [data, setData] = useState({ quotes: [], fetchedAt: null, loading: true, error: null });
      const [turnover, setTurnover] = useState({ data: null, loading: true, error: null, stale: false });
      const [dragPos, setDragPos] = useState(null);
      const [dragging, setDragging] = useState(false);
      const [viewportHeight, setViewportHeight] = useState(() =>
        typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 900,
      );
      const rootRef = useRef(null);
      const dragRef = useRef(null);
      const dragCleanupRef = useRef(null);
      const suppressClickRef = useRef(false);

      const secidsKey = useMemo(() => config.indices.map((item) => item.secid).join(','), [config.indices]);

      useEffect(() => subscribeConfig(() => setConfig(getConfig())), []);

      useEffect(() => {
        const onResize = () => setViewportHeight(window.innerHeight || 900);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
      }, []);

      useEffect(() => () => {
        if (dragCleanupRef.current) dragCleanupRef.current();
      }, []);

      useEffect(() => {
        let cancelled = false;
        let timer = null;
        let retryTimer = null;
        let missingRetries = 0;
        const wantedSecids = secidsKey ? secidsKey.split(',') : [];
        const load = async (force) => {
          if (!secidsKey) return;
          const params = new URLSearchParams();
          params.set('secids', secidsKey);
          if (force) params.set('refresh', '1');
          setData((prev) => ({ ...prev, loading: true }));
          try {
            const response = await fetch(`${QUOTES_ENDPOINT}?${params.toString()}`, {
              credentials: 'same-origin',
              headers: { Accept: 'application/json' },
            });
            const payload = await response.json().catch(() => null);
            if (cancelled) return;
            if (!response.ok || !payload || payload.ok !== true) {
              throw new Error((payload && payload.error) || `HTTP ${response.status}`);
            }
            const quotes = Array.isArray(payload.quotes) ? payload.quotes : [];
            setData({
              quotes,
              fetchedAt: typeof payload.fetchedAt === 'number' ? payload.fetchedAt : Date.now(),
              loading: false,
              error: payload.error ? String(payload.error) : null,
              stale: Boolean(payload.stale),
            });
            const missing = wantedSecids.some(
              (secid) => !quotes.some((quote) => quote && quote.secid === secid && !quote.missing),
            );
            if (!missing) {
              missingRetries = 0;
            } else if (missingRetries < 2) {
              missingRetries += 1;
              if (retryTimer !== null) window.clearTimeout(retryTimer);
              retryTimer = window.setTimeout(() => {
                if (!cancelled) load(true);
              }, 1200 * missingRetries);
            }
          } catch (error) {
            if (cancelled) return;
            setData((prev) => ({
              ...prev,
              loading: false,
              error: error && error.message ? error.message : String(error),
            }));
          }
        };

        const onVisibility = () => {
          if (document.visibilityState === 'visible') load(false);
        };
        load(false);
        timer = window.setInterval(() => {
          if (document.visibilityState === 'visible') load(false);
        }, POLL_MS);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
          cancelled = true;
          if (timer !== null) window.clearInterval(timer);
          if (retryTimer !== null) window.clearTimeout(retryTimer);
          document.removeEventListener('visibilitychange', onVisibility);
        };
      }, [secidsKey]);

      const turnoverEnabled = config.turnoverEnabled !== false;

      useEffect(() => {
        if (!turnoverEnabled) {
          setTurnover({ data: null, loading: false, error: null, stale: false });
          return undefined;
        }
        let cancelled = false;
        let timer = null;
        let retryTimer = null;
        let retries = 0;
        const load = async (force) => {
          if (!cancelled) setTurnover((prev) => (prev.data ? prev : { ...prev, loading: true }));
          try {
            const response = await fetch(`${TURNOVER_ENDPOINT}${force ? '?refresh=1' : ''}`, {
              credentials: 'same-origin',
              headers: { Accept: 'application/json' },
            });
            const payload = await response.json().catch(() => null);
            if (cancelled) return;
            if (!response.ok || !payload || payload.ok !== true) {
              throw new Error((payload && payload.error) || `HTTP ${response.status}`);
            }
            retries = 0;
            const next = payload.turnover && typeof payload.turnover === 'object' ? payload.turnover : null;
            setTurnover({
              data: next,
              loading: false,
              error: payload.error ? String(payload.error) : null,
              stale: Boolean(payload.stale),
            });
          } catch (error) {
            if (cancelled) return;
            setTurnover((prev) => ({
              ...prev,
              loading: false,
              error: error && error.message ? error.message : String(error),
            }));
            if (retries < 2) {
              retries += 1;
              if (retryTimer !== null) window.clearTimeout(retryTimer);
              retryTimer = window.setTimeout(() => {
                if (!cancelled) load(true);
              }, 1200 * retries);
            }
          }
        };
        const onVisibility = () => {
          if (document.visibilityState === 'visible') load(false);
        };
        load(false);
        timer = window.setInterval(() => {
          if (document.visibilityState === 'visible') load(false);
        }, POLL_MS);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
          cancelled = true;
          if (timer !== null) window.clearInterval(timer);
          if (retryTimer !== null) window.clearTimeout(retryTimer);
          document.removeEventListener('visibilitychange', onVisibility);
        };
      }, [turnoverEnabled]);

      useEffect(() => {
        if (config.showMarkers === false) setActiveSecid(null);
      }, [config.showMarkers]);

      useEffect(() => {
        if (!activeSecid) return;
        if (activeSecid === TURNOVER_KEY) {
          if (!turnoverEnabled) setActiveSecid(null);
          return;
        }
        if (!config.indices.some((item) => item.secid === activeSecid)) {
          setActiveSecid(null);
        }
      }, [activeSecid, config.indices, turnoverEnabled]);

      useEffect(() => {
        if (!activeSecid) return undefined;
        const onPointerDown = (event) => {
          if (rootRef.current && !rootRef.current.contains(event.target)) setActiveSecid(null);
        };
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setActiveSecid(null);
        };
        document.addEventListener('pointerdown', onPointerDown, true);
        document.addEventListener('keydown', onKeyDown);
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true);
          document.removeEventListener('keydown', onKeyDown);
        };
      }, [activeSecid]);

      const quoteBySecid = useMemo(() => {
        const map = new Map();
        for (const quote of data.quotes) {
          if (quote && quote.secid && !quote.missing) map.set(quote.secid, quote);
        }
        return map;
      }, [data.quotes]);

      const activeItem = activeSecid
        ? config.indices.find((item) => item.secid === activeSecid) || null
        : null;
      const activeQuote = activeItem ? quoteBySecid.get(activeItem.secid) || null : null;
      const activeIsTurnover = activeSecid === TURNOVER_KEY && turnoverEnabled;

      const stamp = useMemo(() => {
        if (activeQuote && typeof activeQuote.time === 'number' && activeQuote.time > 0) {
          return fmtStamp(activeQuote.time);
        }
        return '—';
      }, [activeQuote]);

      const markerWidth = clampMarkerWidth(config.markerWidth);
      const markerHeight = markerHeightFor(markerWidth);
      const markerCount = config.indices.length + (turnoverEnabled ? 1 : 0);
      const stackHeight = markerCount * (markerHeight + 4) + 4;
      const reservedHalf = Math.max(stackHeight / 2, 76) + 8;
      const minCenter = Math.min(viewportHeight / 2, reservedHalf);
      const maxCenter = Math.max(minCenter, viewportHeight - reservedHalf);
      const clampCenter = (value) => Math.min(maxCenter, Math.max(minCenter, value));
      const configuredCenter = (viewportHeight * (Number(config.topPct) || 0)) / 100;
      const effectiveTopPct = (clampCenter(configuredCenter) / viewportHeight) * 100;

      const beginDrag = (event) => {
        if (!config.draggable || dragRef.current) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        const target = event.target;
        if (!target || typeof target.closest !== 'function' || !target.closest('.dsit-marker')) return;
        if (!rootRef.current) return;
        const rect = rootRef.current.getBoundingClientRect();
        const session = {
          pointerId: event.pointerId,
          captureEl: event.currentTarget,
          captured: false,
          startX: event.clientX,
          startY: event.clientY,
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          moved: false,
          lastLeft: rect.left,
          lastTop: rect.top,
          side: config.side === 'left' ? 'left' : 'right',
        };
        dragRef.current = session;
        let suppressTimer = null;
        const onMove = (moveEvent) => {
          const current = dragRef.current;
          if (!current || moveEvent.pointerId !== session.pointerId) return;
          const dx = moveEvent.clientX - session.startX;
          const dy = moveEvent.clientY - session.startY;
          if (!session.moved && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
          if (!session.moved) {
            session.moved = true;
            try {
              if (session.captureEl && typeof session.captureEl.setPointerCapture === 'function') {
                session.captureEl.setPointerCapture(session.pointerId);
                session.captured = true;
              }
            } catch {
              // pointer capture is best-effort; window listeners still handle the drag
            }
          }
          if (moveEvent.cancelable) moveEvent.preventDefault();
          setDragging(true);
          setActiveSecid(null);
          const maxLeft = Math.max(0, window.innerWidth - session.width);
          const maxTop = Math.max(0, window.innerHeight - session.height);
          const left = Math.min(maxLeft, Math.max(0, session.left + dx));
          const top = Math.min(maxTop, Math.max(0, session.top + dy));
          const side = left + session.width / 2 < window.innerWidth / 2 ? 'left' : 'right';
          session.lastLeft = left;
          session.lastTop = top;
          session.side = side;
          setDragPos({ left, top, side });
        };
        const finish = () => {
          const current = dragRef.current;
          dragRef.current = null;
          if (dragCleanupRef.current === cleanup) dragCleanupRef.current = null;
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', finish);
          window.removeEventListener('pointercancel', finish);
          if (current && current.captured) {
            try {
              if (current.captureEl && typeof current.captureEl.releasePointerCapture === 'function') {
                current.captureEl.releasePointerCapture(current.pointerId);
              }
            } catch {
              // already released
            }
          }
          if (current && current.moved) {
            suppressClickRef.current = true;
            window.clearTimeout(suppressTimer);
            suppressTimer = window.setTimeout(() => {
              suppressClickRef.current = false;
            }, 180);
            const height = window.innerHeight || 900;
            const centerY = clampCenter(current.lastTop + current.height / 2);
            const topPct = Math.round((centerY / height) * 10000) / 100;
            commitConfig({
              ...getConfig(),
              side: current.side === 'left' ? 'left' : 'right',
              topPct,
            });
          }
          setDragging(false);
          setDragPos(null);
        };
        const cleanup = () => finish();
        dragCleanupRef.current = cleanup;
        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', finish);
        window.addEventListener('pointercancel', finish);
      };

      const renderActiveQuote = () => {
        if (!activeItem) return null;
        const quote = activeQuote;
        const name = activeItem.name || (quote && quote.name) || activeItem.secid;
        const pct = quote && typeof quote.pct === 'number' ? quote.pct : null;
        const color = trendColor(pct);
        const code = activeItem.secid.includes('.')
          ? activeItem.secid.slice(activeItem.secid.indexOf('.') + 1)
          : activeItem.secid;
        const cardChildren = [
          h('div', { key: 'head', className: 'dsit-quote-head' },
            h('span', { className: 'dsit-name', title: `${name} ${activeItem.secid}` }, name),
            h('span', { className: 'dsit-code' }, code),
          ),
        ];
        if (quote) {
          cardChildren.push(h('div', { key: 'price', className: 'dsit-price-row' },
            h('span', { className: 'dsit-price', style: { color } }, fmtNum(quote.price)),
            h('span', { className: 'dsit-delta', style: { color, backgroundColor: trendTint(pct) } },
              `${fmtChange(quote.change)}  ${fmtPct(pct)}`,
            ),
          ));
          if (config.quoteMode === 'detailed') {
            cardChildren.push(h('div', { key: 'grid', className: 'dsit-grid' },
              h('span', null, `${t('open')} `, h('b', null, fmtNum(quote.open))),
              h('span', null, `${t('high')} `, h('b', null, fmtNum(quote.high))),
              h('span', null, `${t('low')} `, h('b', null, fmtNum(quote.low))),
              h('span', null, `${t('prevClose')} `, h('b', null, fmtNum(quote.prevClose))),
            ));
          }
        } else if (data.loading && !data.error) {
          cardChildren.push(h('div', { key: 'loading', className: 'dsit-loading' }, t('loading')));
        } else {
          cardChildren.push(h('div', { key: 'empty', className: 'dsit-empty' }, t('noData')));
        }
        if (data.error) {
          cardChildren.push(
            h('div', { key: 'error', className: 'dsit-error', role: 'alert' },
              t('error', { message: data.error }),
              data.stale ? ` · ${t('stale')}` : null,
            ),
          );
        }
        cardChildren.push(
          h('div', { key: 'foot', className: 'dsit-foot' },
            h('span', null, t('updated', { time: stamp })),
          ),
        );
        return h('div', { key: activeItem.secid, className: 'dsit-quote' }, cardChildren);
      };

      const renderTurnover = () => {
        const info = turnover.data;
        const total = info && typeof info.total === 'number' && Number.isFinite(info.total) ? info.total : null;
        const prevFull = info && typeof info.prevTotal === 'number' && Number.isFinite(info.prevTotal) ? info.prevTotal : null;
        const prevSame = info && typeof info.prevSameTotal === 'number' && Number.isFinite(info.prevSameTotal) ? info.prevSameTotal : null;
        const usingSame = prevSame !== null && prevSame > 0;
        const prev = usingSame ? prevSame : prevFull;
        const diff = total !== null && prev !== null && prev > 0 ? total - prev : null;
        const pct = diff !== null && prev > 0 ? (diff / prev) * 100 : null;
        const compareColor = diff === null || diff === 0 ? FLAT_COLOR : diff > 0 ? UP_COLOR : DOWN_COLOR;
        const compareTint = diff === null || diff === 0
          ? 'rgba(128,128,128,.12)'
          : diff > 0 ? 'rgba(224,67,63,.12)' : 'rgba(31,164,99,.12)';
        const timeText = info && typeof info.time === 'number' && info.time > 0 ? fmtStamp(info.time) : '—';
        const shSz = info && typeof info.sh === 'number' && typeof info.sz === 'number' ? info.sh + info.sz : null;
        const cardChildren = [
          h('div', { key: 'head', className: 'dsit-quote-head' },
            h('span', { className: 'dsit-name' }, t('turnoverTitle')),
            h('span', { className: 'dsit-code' }, t('turnoverCode')),
          ),
        ];
        if (info && total !== null) {
          let compareText = t('turnoverComparePending');
          if (diff !== null) {
            const upKey = usingSame ? 'turnoverCompareSameUp' : 'turnoverCompareUp';
            const downKey = usingSame ? 'turnoverCompareSameDown' : 'turnoverCompareDown';
            const flatKey = usingSame ? 'turnoverCompareSameFlat' : 'turnoverCompareFlat';
            if (diff > 0) compareText = t(upKey, { amount: fmtTurnoverDelta(diff) });
            else if (diff < 0) compareText = t(downKey, { amount: fmtTurnoverDelta(diff) });
            else compareText = t(flatKey);
          }
          cardChildren.push(
            h('div', { key: 'price', className: 'dsit-price-row' },
              h('span', { className: 'dsit-price' }, fmtTurnover(total)),
              h('span', { className: 'dsit-delta', style: { color: compareColor, backgroundColor: compareTint } },
                diff !== null && pct !== null ? `${diff > 0 ? '+' : ''}${pct.toFixed(1)}%` : '—',
              ),
            ),
            h('div', { key: 'grid', className: 'dsit-grid' },
              h('span', null, `${t('turnoverSh')} `, h('b', null, fmtTurnover(info.sh))),
              h('span', null, `${t('turnoverSz')} `, h('b', null, fmtTurnover(info.sz))),
              h('span', null, `${t('turnoverBj')} `, h('b', null, fmtTurnover(info.bj))),
              h('span', null, `${t('turnoverShSz')} `, h('b', null, fmtTurnover(shSz))),
            ),
            h('div', { key: 'compare', className: 'dsit-turnover-note', style: { color: compareColor } }, compareText),
          );
        } else if (turnover.loading && !turnover.error) {
          cardChildren.push(h('div', { key: 'loading', className: 'dsit-loading' }, t('loading')));
        } else {
          cardChildren.push(h('div', { key: 'empty', className: 'dsit-empty' }, t('noData')));
        }
        if (turnover.error) {
          cardChildren.push(
            h('div', { key: 'error', className: 'dsit-error', role: 'alert' },
              t('error', { message: turnover.error }),
              turnover.stale ? ` · ${t('stale')}` : null,
            ),
          );
        }
        cardChildren.push(
          h('div', { key: 'foot', className: 'dsit-foot' },
            h('span', null, t('updated', { time: timeText })),
          ),
        );
        return h('div', { key: TURNOVER_KEY, className: 'dsit-quote' }, cardChildren);
      };

      const markers = [];
      for (const item of config.indices) {
        const quote = quoteBySecid.get(item.secid);
        const name = item.name || (quote && quote.name) || item.secid;
        const pct = quote && typeof quote.pct === 'number' ? quote.pct : null;
        const short = normalizeShort(item.short, name);
        const active = activeItem !== null && activeItem.secid === item.secid;
        const label = t('markersAria', { name, pct: fmtPct(pct) });
        const barMode = config.markerStyle === 'bar';
        const bar = barMode ? markerBar(pct, config.depthMaxPct, markerHeight) : null;
        markers.push(
          h('button', {
            key: item.secid,
            type: 'button',
            className: `dsit-marker${barMode ? ' is-bar' : ''}${active ? ' is-active' : ''}`,
            style: barMode ? undefined : markerPaint(pct, config.depthMaxPct),
            title: label,
            'aria-label': label,
            'aria-expanded': active ? 'true' : 'false',
            onClick: () => setActiveSecid((prev) => (prev === item.secid ? null : item.secid)),
          },
            barMode ? [
              bar ? h('span', {
                key: 'bar',
                className: `dsit-marker-bar is-${bar.dir}`,
                'aria-hidden': 'true',
                style: {
                  height: `${bar.height}px`,
                  background: bar.color,
                  [bar.dir === 'up' ? 'bottom' : 'top']: '50%',
                },
              }) : null,
              h('span', { key: 'baseline', className: 'dsit-marker-baseline', 'aria-hidden': 'true' }),
              h('span', { key: 'label', className: 'dsit-marker-label', 'aria-hidden': 'true' }, short),
            ] : short
          ),
        );
      }
      if (turnoverEnabled) {
        const barMode = config.markerStyle === 'bar';
        const total = turnover.data && typeof turnover.data.total === 'number' ? fmtTurnover(turnover.data.total) : '—';
        const label = t('turnoverMarkerAria', { value: total });
        markers.push(
          h('button', {
            key: TURNOVER_KEY,
            type: 'button',
            className: `dsit-marker${barMode ? ' is-bar' : ''}${activeIsTurnover ? ' is-active' : ''}`,
            style: barMode ? undefined : markerPaint(null, config.depthMaxPct),
            title: label,
            'aria-label': label,
            'aria-expanded': activeIsTurnover ? 'true' : 'false',
            onClick: () => setActiveSecid((prev) => (prev === TURNOVER_KEY ? null : TURNOVER_KEY)),
          },
            barMode ? [
              h('span', { key: 'baseline', className: 'dsit-marker-baseline', 'aria-hidden': 'true' }),
              h('span', { key: 'label', className: 'dsit-marker-label', 'aria-hidden': 'true' }, t('turnoverShort')),
            ] : t('turnoverShort')
          ),
        );
      }

      const displaySide = dragPos ? dragPos.side : config.side === 'left' ? 'left' : 'right';
      const rootStyle = {
        '--dsit-marker-w': `${markerWidth}px`,
        '--dsit-marker-h': `${markerHeight}px`,
        ...(dragPos
          ? { left: `${dragPos.left}px`, top: `${dragPos.top}px`, right: 'auto', transform: 'none' }
          : {
              left: displaySide === 'left' ? '0px' : 'auto',
              right: displaySide === 'left' ? 'auto' : '0px',
              top: `${effectiveTopPct}%`,
            }),
      };
      const rootClass = `dsit-root${displaySide === 'left' ? ' is-left' : ''}${config.draggable ? ' is-draggable' : ''}${dragging ? ' is-dragging' : ''}`;

      if (config.showMarkers === false) {
        return h(React.Fragment, null, h('style', { key: 'style' }, CSS));
      }

      return h(
        React.Fragment,
        null,
        h('style', { key: 'style' }, CSS),
        h('div', {
          key: 'root',
          ref: rootRef,
          className: rootClass,
          style: rootStyle,
          onClickCapture: (event) => {
            if (suppressClickRef.current) {
              suppressClickRef.current = false;
              event.preventDefault();
              event.stopPropagation();
            }
          },
        },
          h('div', { className: 'dsit-markers', onPointerDown: config.draggable ? beginDrag : undefined },
            h('div', {
              className: `dsit-panel${activeItem || activeIsTurnover ? ' is-open' : ''}`,
              role: 'region',
              'aria-label': activeIsTurnover
                ? `${t('title')} · ${t('turnoverTitle')}`
                : activeItem ? `${t('title')} · ${activeItem.name || activeItem.secid}` : t('title'),
              'aria-hidden': activeItem || activeIsTurnover ? 'false' : 'true',
            },
              activeIsTurnover ? renderTurnover() : renderActiveQuote(),
            ),
            markers,
          ),
        ),
      );
    }

    function draftFromConfig(config) {
      return {
        indices: config.indices.map((item) => ({
          secid: item.secid,
          name: item.name,
          short: item.short,
        })),
        depthMaxPct: String(config.depthMaxPct),
        turnoverEnabled: config.turnoverEnabled !== false,
        showMarkers: config.showMarkers !== false,
        quoteMode: config.quoteMode === 'detailed' ? 'detailed' : 'simple',
        markerStyle: config.markerStyle === 'block' ? 'block' : 'bar',
        draggable: config.draggable !== false,
        side: config.side === 'left' ? 'left' : 'right',
        topPct: Number.isFinite(Number(config.topPct)) ? Number(config.topPct) : 50,
        markerWidth: String(clampMarkerWidth(config.markerWidth)),
      };
    }

    function TickerSettingsPage(props) {
      const t = typeof props.t === 'function' ? props.t : (key, vars) => formatTemplate(ZH[key] || key, vars);
      const [draft, setDraft] = useState(() => draftFromConfig(getConfig()));
      const [settingsError, setSettingsError] = useState(null);
      const [saved, setSaved] = useState(false);

      const markEdited = () => {
        setSettingsError(null);
        setSaved(false);
      };

      const restoreDefaults = () => {
        setDraft(draftFromConfig(sanitizeConfig(null)));
        setSettingsError(null);
        setSaved(false);
      };

      const cancelDraft = () => {
        setDraft(draftFromConfig(getConfig()));
        setSettingsError(null);
        setSaved(false);
      };

      const updateDraftIndex = (index, patch) => {
        markEdited();
        setDraft((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            indices: prev.indices.map((item, i) => (i === index ? { ...item, ...patch } : item)),
          };
        });
      };

      const removeDraftIndex = (index) => {
        markEdited();
        setDraft((prev) => {
          if (!prev || prev.indices.length <= 1) return prev;
          return { ...prev, indices: prev.indices.filter((_, i) => i !== index) };
        });
      };

      const addDraftIndex = () => {
        markEdited();
        setDraft((prev) => {
          if (!prev || prev.indices.length >= MAX_INDICES) return prev;
          return { ...prev, indices: [...prev.indices, { secid: '', name: '', short: '' }] };
        });
      };

      const saveDraft = () => {
        if (!draft) return;
        const indices = [];
        const seen = new Set();
        for (let i = 0; i < draft.indices.length; i += 1) {
          const secid = String(draft.indices[i].secid || '').trim();
          if (!SECID_RE.test(secid)) {
            setSaved(false);
            setSettingsError(t('errSecid', { row: i + 1, value: secid || t('errEmptyValue') }));
            return;
          }
          if (seen.has(secid)) {
            setSaved(false);
            setSettingsError(t('errDuplicate', { value: secid }));
            return;
          }
          seen.add(secid);
          const name = String(draft.indices[i].name || '').trim().slice(0, 24);
          indices.push({
            secid,
            name,
            short: normalizeShort(draft.indices[i].short, name),
          });
        }
        const maxPct = Number(draft.depthMaxPct);
        if (!Number.isFinite(maxPct) || maxPct < 0.5 || maxPct > 20) {
          setSaved(false);
          setSettingsError(t('errMaxDepth'));
          return;
        }
        const markerWidth = Number(draft.markerWidth);
        if (
          !Number.isInteger(markerWidth) ||
          markerWidth < MIN_MARKER_WIDTH ||
          markerWidth > MAX_MARKER_WIDTH
        ) {
          setSaved(false);
          setSettingsError(t('errMarkerWidth'));
          return;
        }
        const next = {
          indices,
          depthMaxPct: Math.round(maxPct * 100) / 100,
          turnoverEnabled: draft.turnoverEnabled !== false,
          showMarkers: draft.showMarkers !== false,
          quoteMode: draft.quoteMode === 'detailed' ? 'detailed' : 'simple',
          markerStyle: draft.markerStyle === 'block' ? 'block' : 'bar',
          draggable: draft.draggable !== false,
          side: draft.side === 'left' ? 'left' : 'right',
          topPct: Math.min(100, Math.max(0, Number(draft.topPct))),
          markerWidth,
        };
        commitConfig(next);
        setDraft(draftFromConfig(next));
        setSettingsError(null);
        setSaved(true);
      };

      const draftMarkerWidth = clampMarkerWidth(draft.markerWidth);
      const draftMarkerHeight = markerHeightFor(draftMarkerWidth);

      return h('div', { className: 'dsit-settings-page' },
        h('div', null,
          h('h2', { className: 'dsit-settings-title' }, t('title')),
          h('p', { className: 'dsit-settings-desc' }, t('settingsSubtitle')),
        ),
        h('div', { className: 'dsit-settings-card' },
          h('div', { className: 'dsit-settings' },
            h('div', { className: 'dsit-section' }, t('pickIndexTitle')),
            h('div', { className: 'dsit-note' }, t('shortNote')),
            draft.indices.map((item, index) =>
              h('div', { className: 'dsit-edit-row', key: index },
                h('input', {
                  className: 'dsit-input dsit-input-short',
                  value: item.short,
                  placeholder: deriveShort(item.name) || t('shortPlaceholder'),
                  maxLength: 1,
                  spellCheck: false,
                  'aria-label': `${t('shortLabel')} ${index + 1}`,
                  title: t('shortLabel'),
                  onChange: (event) => updateDraftIndex(index, { short: event.target.value }),
                }),
                h('input', {
                  className: 'dsit-input dsit-input-name',
                  value: item.name,
                  placeholder: t('namePlaceholder'),
                  maxLength: 24,
                  'aria-label': `${t('namePlaceholder')} ${index + 1}`,
                  onChange: (event) => updateDraftIndex(index, { name: event.target.value }),
                }),
                h('input', {
                  className: 'dsit-input dsit-input-code',
                  value: item.secid,
                  placeholder: t('codePlaceholder'),
                  spellCheck: false,
                  'aria-label': `${t('codePlaceholder')} ${index + 1}`,
                  onChange: (event) => updateDraftIndex(index, { secid: event.target.value }),
                }),
                h('button', {
                  type: 'button',
                  className: 'dsit-btn dsit-del',
                  disabled: draft.indices.length <= 1,
                  title: t('remove'),
                  'aria-label': `${t('remove')} ${index + 1}`,
                  onClick: () => removeDraftIndex(index),
                }, '×'),
              ),
            ),
            h('button', {
              type: 'button',
              className: 'dsit-btn',
              disabled: draft.indices.length >= MAX_INDICES,
              onClick: addDraftIndex,
            }, t('addIndex')),
            h('div', { className: 'dsit-note' }, t('pickIndexNote')),
            h('div', { className: 'dsit-field' },
              h('span', null, t('maxDepthLabel')),
              h('input', {
                className: 'dsit-input',
                type: 'number',
                min: 0.5,
                max: 20,
                step: 0.5,
                value: draft.depthMaxPct,
                'aria-label': t('maxDepthLabel'),
                onChange: (event) => {
                  markEdited();
                  setDraft((prev) => (prev ? { ...prev, depthMaxPct: event.target.value } : prev));
                },
              }),
            ),
            h('div', { className: 'dsit-note' }, t('maxDepthNote')),
            h('div', { className: 'dsit-field' },
              h('span', null, t('markerStyleLabel')),
              h('div', { className: 'dsit-mode-switch', role: 'group', 'aria-label': t('markerStyleLabel') },
                h('button', {
                  type: 'button',
                  className: `dsit-btn${draft.markerStyle === 'bar' ? ' is-selected' : ''}`,
                  'aria-pressed': draft.markerStyle === 'bar',
                  onClick: () => {
                    markEdited();
                    setDraft((prev) => (prev ? { ...prev, markerStyle: 'bar' } : prev));
                  },
                }, t('markerStyleBar')),
                h('button', {
                  type: 'button',
                  className: `dsit-btn${draft.markerStyle === 'block' ? ' is-selected' : ''}`,
                  'aria-pressed': draft.markerStyle === 'block',
                  onClick: () => {
                    markEdited();
                    setDraft((prev) => (prev ? { ...prev, markerStyle: 'block' } : prev));
                  },
                }, t('markerStyleBlock')),
              ),
            ),
            h('div', { className: 'dsit-note' }, t('markerStyleNote')),
            h('div', { className: 'dsit-field' },
              h('label', { className: 'dsit-switch' },
                h('input', {
                  type: 'checkbox',
                  checked: draft.showMarkers !== false,
                  'aria-label': t('showMarkersLabel'),
                  onChange: (event) => {
                    markEdited();
                    const checked = event.target.checked;
                    setDraft((prev) => (prev ? { ...prev, showMarkers: checked } : prev));
                  },
                }),
                h('span', null, t('showMarkersLabel')),
              ),
            ),
            h('div', { className: 'dsit-note' }, t('showMarkersNote')),
            h('div', { className: 'dsit-field' },
              h('label', { className: 'dsit-switch' },
                h('input', {
                  type: 'checkbox',
                  checked: draft.draggable !== false,
                  'aria-label': t('draggableLabel'),
                  onChange: (event) => {
                    markEdited();
                    const checked = event.target.checked;
                    setDraft((prev) => (prev ? { ...prev, draggable: checked } : prev));
                  },
                }),
                h('span', null, t('draggableLabel')),
              ),
            ),
            h('div', { className: 'dsit-note' }, t('draggableNote')),
            h('div', { className: 'dsit-field' },
              h('label', { className: 'dsit-switch' },
                h('input', {
                  type: 'checkbox',
                  checked: draft.turnoverEnabled !== false,
                  'aria-label': t('turnoverToggleLabel'),
                  onChange: (event) => {
                    markEdited();
                    const checked = event.target.checked;
                    setDraft((prev) => (prev ? { ...prev, turnoverEnabled: checked } : prev));
                  },
                }),
                h('span', null, t('turnoverToggleLabel')),
              ),
            ),
            h('div', { className: 'dsit-note' }, t('turnoverToggleNote')),
            h('div', { className: 'dsit-field' },
              h('span', null, `${t('markerSizeLabel')} · ${draftMarkerWidth} × ${draftMarkerHeight} px`),
              h('input', {
                className: 'dsit-input',
                type: 'number',
                min: MIN_MARKER_WIDTH,
                max: MAX_MARKER_WIDTH,
                step: 1,
                value: draft.markerWidth,
                'aria-label': t('markerSizeLabel'),
                onChange: (event) => {
                  markEdited();
                  const value = event.target.value;
                  setDraft((prev) => (prev ? { ...prev, markerWidth: value } : prev));
                },
              }),
            ),
            h('div', { className: 'dsit-note' }, t('markerSizeNote')),
            h('div', { className: 'dsit-field' },
              h('span', null, t('quoteModeLabel')),
              h('div', { className: 'dsit-mode-switch', role: 'group', 'aria-label': t('quoteModeLabel') },
                h('button', {
                  type: 'button',
                  className: `dsit-btn${draft.quoteMode === 'simple' ? ' is-selected' : ''}`,
                  'aria-pressed': draft.quoteMode === 'simple',
                  onClick: () => {
                    markEdited();
                    setDraft((prev) => (prev ? { ...prev, quoteMode: 'simple' } : prev));
                  },
                }, t('quoteModeSimple')),
                h('button', {
                  type: 'button',
                  className: `dsit-btn${draft.quoteMode === 'detailed' ? ' is-selected' : ''}`,
                  'aria-pressed': draft.quoteMode === 'detailed',
                  onClick: () => {
                    markEdited();
                    setDraft((prev) => (prev ? { ...prev, quoteMode: 'detailed' } : prev));
                  },
                }, t('quoteModeDetailed')),
              ),
            ),
            h('div', { className: 'dsit-note' }, t('quoteModeNote')),
            settingsError ? h('div', { className: 'dsit-settings-error', role: 'alert' }, settingsError) : null,
            h('div', { className: 'dsit-settings-actions' },
              h('button', { type: 'button', className: 'dsit-btn', onClick: restoreDefaults }, t('restoreDefaults')),
              h('span', { className: 'dsit-spacer' }),
              h('button', { type: 'button', className: 'dsit-btn', onClick: cancelDraft }, t('cancel')),
              h('button', { type: 'button', className: 'dsit-btn dsit-btn-primary', onClick: saveDraft }, t('save')),
            ),
          ),
        ),
        saved ? h('div', { className: 'dsit-saved', role: 'status' }, t('saved')) : null,
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { zh: ZH, en: EN }),
          'dsh-side-index-ticker: locale dictionaries',
        );
        const t = ctx.locale.bind(NS);
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({
            name: 'shell.overlay',
            id: 'dsh-side-index-ticker',
            order: 45,
            locale: NS,
            inject: () => ({ t }),
          }, IndexTicker),
        );
        ctx.slots.inject('settings.section', () =>
          ctx.slots.register({
            name: 'settings.section',
            id: 'dsh-side-index-ticker-settings',
            order: 50,
            label: () => t('settingsNav'),
            locale: NS,
            inject: () => ({ t }),
          }, TickerSettingsPage),
        );
      },
    };
  },
});
