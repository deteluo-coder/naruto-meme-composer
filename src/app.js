/**
 * 火影玩家字词组成器 —— 浏览器交互控制器
 * 负责状态持久化、事件监听、DOM 渲染、无障碍播报、语音朗读与弹窗回退
 */
(function () {
  'use strict';

  var Lexicon = window.NarutoLexicon;
  var ComposerMod = window.NarutoComposer;
  var PosterMod = window.NarutoPoster;
  if (!Lexicon || !ComposerMod) return;

  var STORAGE_KEY = 'naruto_meme_composer_state_v1';
  var composer = ComposerMod.createComposer();

  /**
   * 构造出厂默认状态（默认严格对齐原图：27 字 + 10 常用组合 + 4 格式 + 4 词）
   */
  function createDefaultState() {
    var preset = Lexicon.PRESETS.original;
    return {
      theme: 'scroll',
      activePreset: preset.id,
      count: preset.count,
      comboRate: preset.comboRate,
      avoidRepeatChars: preset.avoidRepeatChars,
      enabledPacks: preset.enabledPacks.slice(),
      enabledPatterns: preset.enabledPatterns.slice(),
      customChars: [],
      customCombos: [],
      customPatterns: [],
      disabledChars: [],
      disabledCombos: [],
      favorites: [],
      history: [],
      speechRate: 1.05,
      speechPitch: 1.0
    };
  }

  /**
   * 读取并校验本地持久化状态
   */
  function loadState() {
    var base = createDefaultState();
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      return Object.assign(base, parsed);
    } catch (_err) {
      return base;
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // 忽略隐私模式或配额不足异常
    }
  }

  var state = loadState();
  var currentBatch = [];
  var toastTimer = null;

  // 缓存高频 DOM 引用
  var els = {
    root: document.documentElement,
    generateBtn: document.getElementById('generate-btn'),
    copyAllBtn: document.getElementById('copy-all-btn'),
    exportPosterBtn: document.getElementById('export-poster-btn'),
    stopSpeechBtn: document.getElementById('stop-speech-btn'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    themeToggleLabel: document.getElementById('theme-toggle-label'),
    openWorkshopBtn: document.getElementById('open-workshop-btn'),
    openGlossaryBtn: document.getElementById('open-glossary-btn'),
    workshopDialog: document.getElementById('workshop-dialog'),
    glossaryDialog: document.getElementById('glossary-dialog'),
    resultsGrid: document.getElementById('results-grid'),
    statChars: document.getElementById('stat-chars'),
    statCombos: document.getElementById('stat-combos'),
    statPatterns: document.getElementById('stat-patterns'),
    statTriggered: document.getElementById('stat-triggered'),
    countRange: document.getElementById('count-range'),
    countOutput: document.getElementById('count-output'),
    comboRateRange: document.getElementById('combo-rate-range'),
    comboRateOutput: document.getElementById('combo-rate-output'),
    avoidRepeatCheckbox: document.getElementById('avoid-repeat-checkbox'),
    resetCooldownBtn: document.getElementById('reset-cooldown-btn'),
    packToggles: document.getElementById('pack-toggles'),
    patternToggles: document.getElementById('pattern-toggles'),
    speechRateRange: document.getElementById('speech-rate-range'),
    speechRateOutput: document.getElementById('speech-rate-output'),
    speechPitchRange: document.getElementById('speech-pitch-range'),
    speechPitchOutput: document.getElementById('speech-pitch-output'),
    tabFavorites: document.getElementById('tab-favorites'),
    tabHistory: document.getElementById('tab-history'),
    panelFavorites: document.getElementById('panel-favorites'),
    panelHistory: document.getElementById('panel-history'),
    favCount: document.getElementById('fav-count'),
    historyCount: document.getElementById('history-count'),
    favoritesList: document.getElementById('favorites-list'),
    historyList: document.getElementById('history-list'),
    copyFavoritesBtn: document.getElementById('copy-favorites-btn'),
    clearFavoritesBtn: document.getElementById('clear-favorites-btn'),
    clearHistoryBtn: document.getElementById('clear-history-btn'),
    addCharsForm: document.getElementById('add-chars-form'),
    customCharsInput: document.getElementById('custom-chars-input'),
    addCombosForm: document.getElementById('add-combos-form'),
    customCombosInput: document.getElementById('custom-combos-input'),
    addPatternForm: document.getElementById('add-pattern-form'),
    customPatternInput: document.getElementById('custom-pattern-input'),
    wsCharCloud: document.getElementById('ws-char-cloud'),
    wsComboCloud: document.getElementById('ws-combo-cloud'),
    wsCharsSummary: document.getElementById('ws-chars-summary'),
    wsCombosSummary: document.getElementById('ws-combos-summary'),
    exportConfigBtn: document.getElementById('export-config-btn'),
    importConfigInput: document.getElementById('import-config-input'),
    resetAllBtn: document.getElementById('reset-all-btn'),
    glossaryList: document.getElementById('glossary-list'),
    toastBanner: document.getElementById('toast-banner'),
    liveAnnouncer: document.getElementById('live-announcer')
  };

  /**
   * 集中提示：视觉 Toast + 单一礼貌无障碍 Live Region 播报
   */
  function notify(message) {
    if (!message) return;
    els.toastBanner.textContent = message;
    els.toastBanner.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toastBanner.classList.remove('is-visible');
    }, 2200);

    // 轻微延迟后写入 polite 播报区，避免与按钮聚焦播报撞车
    els.liveAnnouncer.textContent = '';
    setTimeout(function () {
      els.liveAnnouncer.textContent = message;
    }, 60);
  }

  /**
   * 复制文本到剪贴板（兼容现代 HTTPS 与本地 file:// 双击场景）
   */
  function copyText(text, successMsg) {
    var content = String(text || '').trim();
    if (!content) return;

    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = content;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (_err) {
        ok = false;
      }
      document.body.removeChild(ta);
      notify(ok ? (successMsg || ('已复制：' + content)) : '复制失败，请手动选中复制');
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(content).then(function () {
        notify(successMsg || ('已复制：' + content));
      }).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  /**
   * 语音整活朗读（严格按 WCAG 1.4.2 仅由用户点击手动触发，绝不自动播放）
   */
  function speakWord(text) {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      notify('当前浏览器暂不支持语音合成朗读');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = Number(state.speechRate) || 1.05;
      utter.pitch = Number(state.speechPitch) || 1.0;

      var voices = window.speechSynthesis.getVoices() || [];
      var zhVoice = voices.find(function (v) { return /zh|cn/i.test(v.lang); });
      if (zhVoice) utter.voice = zhVoice;

      utter.onstart = function () {
        els.stopSpeechBtn.hidden = false;
      };
      utter.onend = function () {
        els.stopSpeechBtn.hidden = true;
      };
      utter.onerror = function () {
        els.stopSpeechBtn.hidden = true;
      };

      window.speechSynthesis.speak(utter);
      notify('正在语音播报：' + text);
    } catch (_err) {
      els.stopSpeechBtn.hidden = true;
      notify('语音朗读启动失败');
    }
  }

  function stopSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    els.stopSpeechBtn.hidden = true;
  }

  /**
   * 应用主题（木叶和纸卷 / 月读暗色）
   */
  function applyTheme(theme) {
    var normalized = theme === 'tsukuyomi' ? 'tsukuyomi' : 'scroll';
    state.theme = normalized;
    els.root.setAttribute('data-theme', normalized);
    var isDark = normalized === 'tsukuyomi';
    els.themeToggleBtn.setAttribute('aria-pressed', String(isDark));
    els.themeToggleLabel.textContent = isDark ? '和纸亮色' : '月读暗色';
  }

  /**
   * 同步预设高亮状态
   */
  function renderPresetPills() {
    var pills = document.querySelectorAll('.preset-pill');
    for (var i = 0; i < pills.length; i++) {
      var btn = pills[i];
      var active = btn.getAttribute('data-preset') === state.activePreset;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  /**
   * 渲染词包开关卡片
   */
  function renderPackToggles() {
    els.packToggles.textContent = '';
    var packKeys = Object.keys(Lexicon.PACKS);
    for (var i = 0; i < packKeys.length; i++) {
      var pack = Lexicon.PACKS[packKeys[i]];
      var isChecked = state.enabledPacks.indexOf(pack.id) !== -1;
      var inputId = 'pack-check-' + pack.id;

      var label = document.createElement('label');
      label.className = 'pack-card';
      label.setAttribute('for', inputId);

      var top = document.createElement('div');
      top.className = 'pack-card-top';

      var titleWrap = document.createElement('span');
      titleWrap.className = 'pack-card-title';

      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.id = inputId;
      cb.value = pack.id;
      cb.checked = isChecked;
      cb.addEventListener('change', handlePackToggle);

      var titleText = document.createElement('span');
      titleText.textContent = pack.name;

      titleWrap.appendChild(cb);
      titleWrap.appendChild(titleText);

      var badge = document.createElement('span');
      badge.className = 'pack-badge';
      badge.textContent = pack.badge;

      top.appendChild(titleWrap);
      top.appendChild(badge);

      var counts = document.createElement('span');
      counts.className = 'pack-counts';
      var comboTotal = (pack.combos ? pack.combos.length : 0) + (pack.phrases ? pack.phrases.length : 0);
      counts.textContent = pack.chars.length + ' 单字 · ' + comboTotal + ' 组合热梗';

      label.appendChild(top);
      label.appendChild(counts);
      els.packToggles.appendChild(label);
    }
  }

  function handlePackToggle(e) {
    var packId = e.target.value;
    var checked = e.target.checked;
    var next = state.enabledPacks.slice();
    var idx = next.indexOf(packId);
    if (checked && idx === -1) {
      next.push(packId);
    } else if (!checked && idx !== -1) {
      if (next.length <= 1) {
        e.target.checked = true;
        notify('至少需保留一个激活词库包');
        return;
      }
      next.splice(idx, 1);
    }
    state.enabledPacks = next;
    state.activePreset = 'custom';
    renderPresetPills();
    updateTelemetryOnly();
    saveState();
    runGenerate(false);
  }

  /**
   * 渲染格式模板 Chips（含内置 + 用户自定义模板）
   */
  function renderPatternToggles() {
    els.patternToggles.textContent = '';

    Lexicon.PATTERNS.forEach(function (pattern) {
      var inputId = 'pat-' + pattern.id;
      var label = document.createElement('label');
      label.className = 'pattern-chip';
      label.setAttribute('for', inputId);

      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.id = inputId;
      cb.value = pattern.id;
      cb.checked = state.enabledPatterns.indexOf(pattern.id) !== -1;
      cb.addEventListener('change', handlePatternToggle);

      var span = document.createElement('span');
      span.textContent = pattern.label;

      label.appendChild(cb);
      label.appendChild(span);
      els.patternToggles.appendChild(label);
    });

    state.customPatterns.forEach(function (cp, idx) {
      var inputId = 'pat-custom-' + idx;
      var wrap = document.createElement('label');
      wrap.className = 'pattern-chip';
      wrap.setAttribute('for', inputId);

      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.id = inputId;
      cb.checked = cp.enabled !== false;
      cb.addEventListener('change', function () {
        cp.enabled = cb.checked;
        state.activePreset = 'custom';
        renderPresetPills();
        updateTelemetryOnly();
        saveState();
      });

      var span = document.createElement('span');
      span.textContent = cp.template + '（自定）';

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'pattern-chip-del';
      delBtn.setAttribute('aria-label', '删除自定义模板 ' + cp.template);
      delBtn.textContent = '×';
      delBtn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        state.customPatterns.splice(idx, 1);
        renderPatternToggles();
        updateTelemetryOnly();
        saveState();
        notify('已移除自定义模板：' + cp.template);
      });

      wrap.appendChild(cb);
      wrap.appendChild(span);
      wrap.appendChild(delBtn);
      els.patternToggles.appendChild(wrap);
    });
  }

  function handlePatternToggle(e) {
    var id = e.target.value;
    var checked = e.target.checked;
    var next = state.enabledPatterns.slice();
    var idx = next.indexOf(id);

    if (checked && idx === -1) {
      next.push(id);
    } else if (!checked && idx !== -1) {
      var hasCustomEnabled = state.customPatterns.some(function (p) { return p.enabled !== false; });
      if (next.length <= 1 && !hasCustomEnabled) {
        e.target.checked = true;
        notify('至少需勾选一种造词格式');
        return;
      }
      next.splice(idx, 1);
    }
    state.enabledPatterns = next;
    state.activePreset = 'custom';
    renderPresetPills();
    updateTelemetryOnly();
    saveState();
  }

  /**
   * 同步滑块与勾选控件的 UI 展示
   */
  function syncControlsUI() {
    els.countRange.value = String(state.count);
    els.countOutput.textContent = state.count + ' 个';

    var ratePct = Math.round(state.comboRate * 100);
    els.comboRateRange.value = String(ratePct);
    var rateTag = ratePct === 0
      ? '0%（纯血随机）'
      : (ratePct <= 35 ? ratePct + '%（推荐）' : ratePct + '%（高梗浓度）');
    els.comboRateOutput.textContent = rateTag;

    els.avoidRepeatCheckbox.checked = state.avoidRepeatChars !== false;

    els.speechRateRange.value = String(state.speechRate);
    els.speechRateOutput.textContent = Number(state.speechRate).toFixed(2) + 'x';
    els.speechPitchRange.value = String(state.speechPitch);
    els.speechPitchOutput.textContent = Number(state.speechPitch).toFixed(2);
  }

  function updateTelemetryOnly() {
    var pool = composer.buildPool(state);
    els.statChars.textContent = String(pool.chars.length);
    els.statCombos.textContent = String(pool.twoCharCombos.length + pool.threeCharCombos.length + pool.fourCharPhrases.length);
    els.statPatterns.textContent = String(pool.patterns.length);
  }

  function isFavorite(text) {
    return state.favorites.some(function (item) { return item.text === text; });
  }

  function toggleFavorite(item) {
    var idx = state.favorites.findIndex(function (f) { return f.text === item.text; });
    if (idx !== -1) {
      state.favorites.splice(idx, 1);
      notify('已移出圣经收藏：' + item.text);
    } else {
      state.favorites.unshift({
        text: item.text,
        patternLabel: item.patternLabel,
        rankLabel: item.rank ? item.rank.label : '影级抽象',
        savedAt: Date.now()
      });
      notify('已收入《摸头村圣经》：' + item.text);
    }
    saveState();
    renderResults(currentBatch, false);
    renderArchive();
  }

  /**
   * 渲染本次生成的词牌卡片列表
   */
  function renderResults(items, animate) {
    els.resultsGrid.textContent = '';

    items.forEach(function (item, index) {
      var li = document.createElement('li');
      li.className = 'word-card';
      li.setAttribute('data-has-combo', String(item.usedCombos && item.usedCombos.length > 0));
      if (animate) {
        li.style.animationDelay = (index * 45) + 'ms';
      } else {
        li.style.animation = 'none';
      }

      // 顶栏：句式配方 + 忍界评级
      var head = document.createElement('div');
      head.className = 'word-card-head';

      var patBadge = document.createElement('span');
      patBadge.className = 'pattern-badge';
      patBadge.textContent = '式 · ' + item.patternLabel;

      var rankSeal = document.createElement('span');
      rankSeal.className = 'rank-seal';
      rankSeal.setAttribute('data-tier', item.rank ? item.rank.tier : 'superkage');
      rankSeal.textContent = (item.rank ? item.rank.label : '超影级抽象');

      head.appendChild(patBadge);
      head.appendChild(rankSeal);

      // 主词条按钮（点击直接复制，支持按成分高亮）
      var wordBtn = document.createElement('button');
      wordBtn.type = 'button';
      wordBtn.className = 'word-display-btn';
      wordBtn.setAttribute('aria-label', '点击复制词语：' + item.text);

      (item.segments || [{ text: item.text, kind: 'char' }]).forEach(function (seg) {
        var span = document.createElement('span');
        span.textContent = seg.text;
        if (seg.kind === 'combo') span.className = 'seg-combo';
        else if (seg.kind === 'prefix') span.className = 'seg-prefix';
        else if (seg.kind === 'literal') span.className = 'seg-literal';
        wordBtn.appendChild(span);
      });

      wordBtn.addEventListener('click', function () {
        copyText(item.text);
      });

      // 中部元数据：创意条 + 熟梗标注 + 主播锐评
      var meta = document.createElement('div');
      meta.className = 'word-meta';

      var creRow = document.createElement('div');
      creRow.className = 'creativity-row';

      var originSpan = document.createElement('span');
      originSpan.textContent = item.usedCombos && item.usedCombos.length > 0
        ? '混入常用梗：' + item.usedCombos.join(' + ')
        : '纯血随机碰撞 · 0 熟梗套路';

      var scoreSpan = document.createElement('span');
      scoreSpan.textContent = '创意 ' + item.creativity + '%';

      creRow.appendChild(originSpan);
      creRow.appendChild(scoreSpan);

      var track = document.createElement('div');
      track.className = 'creativity-track';
      track.setAttribute('aria-hidden', 'true');
      var fill = document.createElement('div');
      fill.className = 'creativity-fill';
      fill.style.setProperty('--creativity-pct', item.creativity + '%');
      track.appendChild(fill);

      var comment = document.createElement('p');
      comment.className = 'word-commentary';
      comment.textContent = item.commentary;

      meta.appendChild(creRow);
      meta.appendChild(track);
      meta.appendChild(comment);

      // 底部操作按钮行（可见文本精确包含在无障碍名称中，满足 WCAG 2.5.3）
      var actions = document.createElement('div');
      actions.className = 'word-card-actions';

      var copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'card-action-btn';
      copyBtn.textContent = '复制';
      copyBtn.setAttribute('aria-label', '复制 ' + item.text);
      copyBtn.addEventListener('click', function () {
        copyText(item.text);
      });

      var speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'card-action-btn';
      speakBtn.textContent = '朗读';
      speakBtn.setAttribute('aria-label', '朗读 ' + item.text);
      speakBtn.addEventListener('click', function () {
        speakWord(item.text);
      });

      var faved = isFavorite(item.text);
      var favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = 'card-action-btn';
      favBtn.setAttribute('aria-pressed', String(faved));
      favBtn.textContent = faved ? '已收圣经' : '收圣经';
      favBtn.setAttribute('aria-label', (faved ? '已收圣经 ' : '收圣经 ') + item.text);
      favBtn.addEventListener('click', function () {
        toggleFavorite(item);
      });

      actions.appendChild(copyBtn);
      actions.appendChild(speakBtn);
      actions.appendChild(favBtn);

      li.appendChild(head);
      li.appendChild(wordBtn);
      li.appendChild(meta);
      li.appendChild(actions);
      els.resultsGrid.appendChild(li);
    });
  }

  /**
   * 渲染圣经收藏夹与历史结印记录
   */
  function renderArchive() {
    els.favCount.textContent = String(state.favorites.length);
    els.historyCount.textContent = String(state.history.length);

    // 收藏列表
    els.favoritesList.textContent = '';
    if (state.favorites.length === 0) {
      var emptyFav = document.createElement('li');
      emptyFav.className = 'archive-empty';
      emptyFav.textContent = '圣经收藏夹还是空的，遇到爆笑神词记得点卡片上的“收圣经”！';
      els.favoritesList.appendChild(emptyFav);
    } else {
      state.favorites.forEach(function (entry, idx) {
        var li = document.createElement('li');
        li.className = 'archive-item';

        var wordBtn = document.createElement('button');
        wordBtn.type = 'button';
        wordBtn.className = 'archive-word-btn';
        wordBtn.setAttribute('aria-label', '复制收藏词 ' + entry.text);

        var t = document.createElement('span');
        t.className = 'archive-word-text';
        t.textContent = entry.text;

        var sub = document.createElement('span');
        sub.className = 'archive-word-sub';
        sub.textContent = entry.patternLabel + ' · ' + (entry.rankLabel || '影级抽象');

        wordBtn.appendChild(t);
        wordBtn.appendChild(sub);
        wordBtn.addEventListener('click', function () {
          copyText(entry.text);
        });

        var rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.className = 'btn btn-xs btn-danger-ghost';
        rmBtn.textContent = '移除';
        rmBtn.setAttribute('aria-label', '移除收藏 ' + entry.text);
        rmBtn.addEventListener('click', function () {
          state.favorites.splice(idx, 1);
          saveState();
          renderResults(currentBatch, false);
          renderArchive();
          notify('已移出收藏：' + entry.text);
        });

        li.appendChild(wordBtn);
        li.appendChild(rmBtn);
        els.favoritesList.appendChild(li);
      });
    }

    // 历史记录列表
    els.historyList.textContent = '';
    if (state.history.length === 0) {
      var emptyHis = document.createElement('li');
      emptyHis.className = 'archive-empty';
      emptyHis.textContent = '暂无结印历史记录。';
      els.historyList.appendChild(emptyHis);
    } else {
      state.history.forEach(function (entry) {
        var li = document.createElement('li');
        li.className = 'archive-item';

        var wordBtn = document.createElement('button');
        wordBtn.type = 'button';
        wordBtn.className = 'archive-word-btn';
        wordBtn.setAttribute('aria-label', '复制历史词 ' + entry.text);

        var t = document.createElement('span');
        t.className = 'archive-word-text';
        t.textContent = entry.text;

        var sub = document.createElement('span');
        sub.className = 'archive-word-sub';
        sub.textContent = entry.patternLabel + (entry.usedCombos && entry.usedCombos.length ? ' · 含梗：' + entry.usedCombos.join('/') : ' · 纯血随机');

        wordBtn.appendChild(t);
        wordBtn.appendChild(sub);
        wordBtn.addEventListener('click', function () {
          copyText(entry.text);
        });

        var faved = isFavorite(entry.text);
        var favBtn = document.createElement('button');
        favBtn.type = 'button';
        favBtn.className = 'btn btn-xs';
        favBtn.textContent = faved ? '已收' : '收藏';
        favBtn.setAttribute('aria-label', (faved ? '已收 ' : '收藏 ') + entry.text);
        favBtn.addEventListener('click', function () {
          toggleFavorite({
            text: entry.text,
            patternLabel: entry.patternLabel,
            rank: { label: entry.rankLabel || '影级抽象' }
          });
        });

        li.appendChild(wordBtn);
        li.appendChild(favBtn);
        els.historyList.appendChild(li);
      });
    }
  }

  /**
   * 核心执行：生成新一轮词语
   */
  function runGenerate(announceResult) {
    var result = composer.generateBatch(state);
    currentBatch = result.items;

    els.statChars.textContent = String(result.meta.charPoolSize);
    els.statCombos.textContent = String(result.meta.comboPoolSize);
    els.statPatterns.textContent = String(result.meta.patternCount);
    els.statTriggered.textContent = String(result.meta.comboTriggeredCount);

    // 写入最近 40 条历史
    for (var i = result.items.length - 1; i >= 0; i--) {
      var w = result.items[i];
      state.history.unshift({
        text: w.text,
        patternLabel: w.patternLabel,
        usedCombos: w.usedCombos,
        rankLabel: w.rank ? w.rank.label : '影级抽象',
        createdAt: w.createdAt
      });
    }
    if (state.history.length > 40) {
      state.history.length = 40;
    }
    saveState();

    renderResults(currentBatch, true);
    renderArchive();

    if (announceResult) {
      var preview = currentBatch.map(function (item) { return item.text; }).join('、');
      notify('结印完成：' + preview);
    }
  }

  /**
   * 渲染词库工坊内的交互字云与组合云
   */
  function renderWorkshopClouds() {
    var allActivePackChars = [];
    var allActivePackCombos = [];

    state.enabledPacks.forEach(function (packId) {
      var pack = Lexicon.PACKS[packId];
      if (!pack) return;
      allActivePackChars = allActivePackChars.concat(pack.chars || []);
      allActivePackCombos = allActivePackCombos.concat(pack.combos || [], pack.phrases || []);
    });

    var mergedChars = ComposerMod.normalizeCharList(allActivePackChars.concat(state.customChars));
    var mergedCombos = ComposerMod.normalizeComboList(allActivePackCombos.concat(state.customCombos));
    var customCharSet = new Set(state.customChars);
    var customComboSet = new Set(state.customCombos);
    var disabledCharSet = new Set(state.disabledChars);
    var disabledComboSet = new Set(state.disabledCombos);

    var enabledCharCount = mergedChars.filter(function (c) { return !disabledCharSet.has(c); }).length;
    var enabledComboCount = mergedCombos.filter(function (c) { return !disabledComboSet.has(c); }).length;
    els.wsCharsSummary.textContent = '已启用 ' + enabledCharCount + ' / ' + mergedChars.length + ' 枚单字';
    els.wsCombosSummary.textContent = '已启用 ' + enabledComboCount + ' / ' + mergedCombos.length + ' 组常用梗';

    els.wsCharCloud.textContent = '';
    mergedChars.forEach(function (ch) {
      var enabled = !disabledCharSet.has(ch);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'token-btn' + (customCharSet.has(ch) ? ' is-custom' : '');
      btn.setAttribute('aria-pressed', String(enabled));
      btn.textContent = ch;
      btn.addEventListener('click', function () {
        var idx = state.disabledChars.indexOf(ch);
        if (idx === -1) {
          if (enabledCharCount <= 2) {
            notify('单字库至少需要保留 2 个字才能正常造词');
            return;
          }
          state.disabledChars.push(ch);
        } else {
          state.disabledChars.splice(idx, 1);
        }
        saveState();
        renderWorkshopClouds();
        updateTelemetryOnly();
      });
      els.wsCharCloud.appendChild(btn);
    });

    els.wsComboCloud.textContent = '';
    mergedCombos.forEach(function (combo) {
      var enabled = !disabledComboSet.has(combo);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'token-btn' + (customComboSet.has(combo) ? ' is-custom' : '');
      btn.setAttribute('aria-pressed', String(enabled));
      btn.textContent = combo;
      btn.addEventListener('click', function () {
        var idx = state.disabledCombos.indexOf(combo);
        if (idx === -1) {
          state.disabledCombos.push(combo);
        } else {
          state.disabledCombos.splice(idx, 1);
        }
        saveState();
        renderWorkshopClouds();
        updateTelemetryOnly();
      });
      els.wsComboCloud.appendChild(btn);
    });
  }

  /**
   * 渲染火影主播梗百科内容
   */
  function renderGlossary() {
    els.glossaryList.textContent = '';
    Lexicon.GLOSSARY.forEach(function (entry) {
      var card = document.createElement('div');
      card.className = 'glossary-card';

      var dt = document.createElement('dt');
      dt.textContent = entry.term;

      var src = document.createElement('span');
      src.className = 'glossary-source';
      src.textContent = entry.category + ' · ' + entry.source;

      var dd = document.createElement('dd');
      dd.textContent = entry.meaning;

      card.appendChild(dt);
      card.appendChild(src);
      card.appendChild(dd);
      els.glossaryList.appendChild(card);
    });
  }

  /**
   * 为不支持原生 closedby="any" 的浏览器（如 Safari）提供强制坐标检测 light-dismiss 回退
   * 并按指南在 close 事件中清空 dialog.returnValue 防止陈旧返回值泄漏
   */
  function setupNativeDialogs() {
    var dialogs = [els.workshopDialog, els.glossaryDialog];
    var supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;

    function isOutsideDialog(e, dialog) {
      var rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    }

    dialogs.forEach(function (dialog) {
      if (!dialog) return;

      dialog.addEventListener('close', function () {
        dialog.returnValue = '';
      });

      if (!supportsClosedBy) {
        var pressedOutside = false;
        dialog.addEventListener('pointerdown', function (e) {
          pressedOutside = isOutsideDialog(e, dialog);
        });
        dialog.addEventListener('pointerup', function (e) {
          if (pressedOutside && isOutsideDialog(e, dialog)) {
            dialog.close();
          }
          pressedOutside = false;
        });
      }
    });
  }

  /**
   * 切换右侧圣经/历史 Tabs（带完整 ARIA 键盘支持）
   */
  function switchArchiveTab(target) {
    var isFav = target === 'favorites';
    els.tabFavorites.classList.toggle('is-active', isFav);
    els.tabFavorites.setAttribute('aria-selected', String(isFav));
    els.panelFavorites.hidden = !isFav;

    els.tabHistory.classList.toggle('is-active', !isFav);
    els.tabHistory.setAttribute('aria-selected', String(!isFav));
    els.panelHistory.hidden = isFav;
  }

  /**
   * 应用风格预设
   */
  function applyPreset(presetId) {
    var preset = Lexicon.PRESETS[presetId];
    if (!preset) return;

    state.activePreset = preset.id;
    state.count = preset.count;
    state.comboRate = preset.comboRate;
    state.avoidRepeatChars = preset.avoidRepeatChars;
    state.enabledPacks = preset.enabledPacks.slice();
    state.enabledPatterns = preset.enabledPatterns.slice();

    syncControlsUI();
    renderPresetPills();
    renderPackToggles();
    renderPatternToggles();
    saveState();
    runGenerate(true);
  }

  /**
   * 绑定全部事件监听器（遵循现代 Web 规范，零内联事件处理）
   */
  function bindEvents() {
    els.generateBtn.addEventListener('click', function () {
      runGenerate(true);
    });

    els.copyAllBtn.addEventListener('click', function () {
      if (currentBatch.length === 0) return;
      var text = currentBatch.map(function (item, idx) {
        return (idx + 1) + '. ' + item.text;
      }).join('\n');
      copyText(text, '已复制本批全部 ' + currentBatch.length + ' 条抽象词');
    });

    els.exportPosterBtn.addEventListener('click', function () {
      if (!PosterMod || currentBatch.length === 0) return;
      var presetObj = Lexicon.PRESETS[state.activePreset];
      var ok = PosterMod.exportBatchPoster(currentBatch, {
        theme: state.theme === 'tsukuyomi' ? 'dark' : 'light',
        presetName: presetObj ? presetObj.name : '自定义魔改忍法'
      });
      notify(ok ? '已导出高清《摸头村抽象战报》PNG！' : '导出失败，请重试');
    });

    els.stopSpeechBtn.addEventListener('click', function () {
      stopSpeech();
      notify('已停止语音播报');
    });

    els.themeToggleBtn.addEventListener('click', function () {
      var next = state.theme === 'tsukuyomi' ? 'scroll' : 'tsukuyomi';
      applyTheme(next);
      saveState();
      notify(next === 'tsukuyomi' ? '已切换至月读写轮暗色主题' : '已切换至木叶和纸忍卷主题');
    });

    els.openWorkshopBtn.addEventListener('click', function () {
      renderWorkshopClouds();
      els.workshopDialog.showModal();
    });

    els.openGlossaryBtn.addEventListener('click', function () {
      els.glossaryDialog.showModal();
    });

    // 预设按钮点击
    var presetBtns = document.querySelectorAll('.preset-pill');
    for (var i = 0; i < presetBtns.length; i++) {
      presetBtns[i].addEventListener('click', function (e) {
        applyPreset(e.currentTarget.getAttribute('data-preset'));
      });
    }

    // 滑块与复选框
    els.countRange.addEventListener('input', function () {
      state.count = Number(els.countRange.value) || 4;
      syncControlsUI();
      saveState();
    });

    els.countRange.addEventListener('change', function () {
      runGenerate(false);
    });

    els.comboRateRange.addEventListener('input', function () {
      state.comboRate = (Number(els.comboRateRange.value) || 0) / 100;
      state.activePreset = 'custom';
      syncControlsUI();
      renderPresetPills();
      saveState();
    });

    els.avoidRepeatCheckbox.addEventListener('change', function () {
      state.avoidRepeatChars = els.avoidRepeatCheckbox.checked;
      saveState();
    });

    els.resetCooldownBtn.addEventListener('click', function () {
      composer.resetCooldown();
      notify('常用组合防复读冷却池已清空，下轮可重新抽到所有热梗');
    });

    // 语音参数调节
    els.speechRateRange.addEventListener('input', function () {
      state.speechRate = Number(els.speechRateRange.value) || 1.05;
      syncControlsUI();
      saveState();
    });

    els.speechPitchRange.addEventListener('input', function () {
      state.speechPitch = Number(els.speechPitchRange.value) || 1.0;
      syncControlsUI();
      saveState();
    });

    var voicePresetBtns = document.querySelectorAll('[data-voice-preset]');
    for (var v = 0; v < voicePresetBtns.length; v++) {
      voicePresetBtns[v].addEventListener('click', function (e) {
        var mode = e.currentTarget.getAttribute('data-voice-preset');
        if (mode === 'amaterasu') {
          state.speechRate = 0.75;
          state.speechPitch = 0.65;
          notify('已切换：阿玛忒拉斯磁性慢腔');
        } else if (mode === 'fj') {
          state.speechRate = 1.55;
          state.speechPitch = 1.15;
          notify('已切换：FJ 极速骚话解说');
        } else {
          state.speechRate = 1.05;
          state.speechPitch = 1.0;
          notify('已恢复标准播报人声');
        }
        syncControlsUI();
        saveState();
      });
    }

    // 右侧圣经/历史 Tab 切换
    els.tabFavorites.addEventListener('click', function () { switchArchiveTab('favorites'); });
    els.tabHistory.addEventListener('click', function () { switchArchiveTab('history'); });

    [els.tabFavorites, els.tabHistory].forEach(function (tab) {
      tab.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var nextTab = tab === els.tabFavorites ? els.tabHistory : els.tabFavorites;
          switchArchiveTab(nextTab === els.tabFavorites ? 'favorites' : 'history');
          nextTab.focus();
        }
      });
    });

    els.copyFavoritesBtn.addEventListener('click', function () {
      if (state.favorites.length === 0) {
        notify('圣经收藏夹暂无可复制内容');
        return;
      }
      var allText = state.favorites.map(function (f, i) { return (i + 1) + '. ' + f.text; }).join('\n');
      copyText(allText, '已复制《摸头村圣经》全部 ' + state.favorites.length + ' 条收藏');
    });

    els.clearFavoritesBtn.addEventListener('click', function () {
      if (state.favorites.length === 0) return;
      state.favorites = [];
      saveState();
      renderResults(currentBatch, false);
      renderArchive();
      notify('已清空圣经收藏夹');
    });

    els.clearHistoryBtn.addEventListener('click', function () {
      if (state.history.length === 0) return;
      state.history = [];
      saveState();
      renderArchive();
      notify('已清空历史结印记录');
    });

    // 工坊表单：追加自定义单字
    els.addCharsForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var added = ComposerMod.normalizeCharList(els.customCharsInput.value);
      if (added.length === 0) return;
      state.customChars = ComposerMod.normalizeCharList(state.customChars.concat(added));
      // 若曾被禁用则自动恢复启用
      state.disabledChars = state.disabledChars.filter(function (c) { return added.indexOf(c) === -1; });
      els.customCharsInput.value = '';
      saveState();
      renderWorkshopClouds();
      updateTelemetryOnly();
      notify('成功追加 ' + added.length + ' 枚自定义单字');
    });

    // 工坊表单：追加自定义常用组合
    els.addCombosForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var added = ComposerMod.normalizeComboList(els.customCombosInput.value);
      if (added.length === 0) {
        notify('请输入至少 2 个字的常用组合（多个可用逗号分隔）');
        return;
      }
      state.customCombos = ComposerMod.normalizeComboList(state.customCombos.concat(added));
      state.disabledCombos = state.disabledCombos.filter(function (c) { return added.indexOf(c) === -1; });
      els.customCombosInput.value = '';
      saveState();
      renderWorkshopClouds();
      updateTelemetryOnly();
      notify('成功追加 ' + added.length + ' 组常用热梗');
    });

    // 工坊表单：新增自定义格式模板
    els.addPatternForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var tpl = els.customPatternInput.value.trim();
      if (!/[A-Z]/.test(tpl)) {
        notify('格式模板中请至少包含一个大写字母槽位（如 A、B、C）');
        return;
      }
      state.customPatterns.push({
        id: 'custom_' + Date.now().toString(36),
        template: tpl,
        label: tpl,
        enabled: true,
        weight: 20
      });
      state.activePreset = 'custom';
      els.customPatternInput.value = '';
      saveState();
      renderPresetPills();
      renderPatternToggles();
      updateTelemetryOnly();
      notify('已新增自定义句式：' + tpl);
    });

    // 导出 JSON 配置
    els.exportConfigBtn.addEventListener('click', function () {
      var payload = JSON.stringify(state, null, 2);
      var blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'naruto-meme-composer-config.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify('已导出词库配置文件 JSON');
    });

    // 导入 JSON 配置
    els.importConfigInput.addEventListener('change', function () {
      var file = els.importConfigInput.files && els.importConfigInput.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var imported = JSON.parse(String(reader.result || '{}'));
          if (!imported || typeof imported !== 'object') throw new Error('invalid');
          state = Object.assign(createDefaultState(), imported);
          saveState();
          applyTheme(state.theme);
          syncControlsUI();
          renderPresetPills();
          renderPackToggles();
          renderPatternToggles();
          renderWorkshopClouds();
          runGenerate(false);
          notify('词库配置导入成功！');
        } catch (_err) {
          notify('导入失败：JSON 文件格式不正确');
        } finally {
          els.importConfigInput.value = '';
        }
      };
      reader.readAsText(file);
    });

    // 恢复原图出厂设置
    els.resetAllBtn.addEventListener('click', function () {
      var prevTheme = state.theme;
      state = createDefaultState();
      state.theme = prevTheme;
      composer.resetCooldown();
      saveState();
      syncControlsUI();
      renderPresetPills();
      renderPackToggles();
      renderPatternToggles();
      renderWorkshopClouds();
      runGenerate(false);
      notify('已恢复原图 27 字 + 10 组合出厂默认设置');
    });

    // 全局空格键快速结印（确保不与输入框、原生按钮或打开的模态框冲突）
    document.addEventListener('keydown', function (e) {
      if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (els.workshopDialog.open || els.glossaryDialog.open) return;
      var active = document.activeElement;
      if (active && /^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY)$/.test(active.tagName)) return;
      e.preventDefault();
      runGenerate(true);
    });
  }

  // 初始化入口
  function init() {
    applyTheme(state.theme);
    syncControlsUI();
    renderPresetPills();
    renderPackToggles();
    renderPatternToggles();
    renderGlossary();
    setupNativeDialogs();
    bindEvents();
    runGenerate(false);
  }

  init();
})();
