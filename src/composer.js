/**
 * 火影玩家字词组成器 —— 核心随机造词与创意防复读引擎
 * 兼容浏览器全局变量 (window.NarutoComposer) 与 Node.js CommonJS (module.exports)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./lexicon.js'));
  } else {
    root.NarutoComposer = factory(root.NarutoLexicon);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Lexicon) {
  'use strict';

  /**
   * 去除空白并拆分为去重后的单字数组（兼容中文及常规 Unicode 字符）
   */
  function normalizeCharList(input) {
    var list = Array.isArray(input) ? input : String(input || '').split(/[\s,，、;；|]+/);
    var seen = new Set();
    var result = [];
    for (var i = 0; i < list.length; i++) {
      var raw = String(list[i] || '').trim();
      if (!raw) continue;
      // 如果用户一次性连续输入多个汉字如 "雷霆痞绷"，拆分为单字
      var chars = Array.from(raw);
      for (var j = 0; j < chars.length; j++) {
        var ch = chars[j].trim();
        if (!ch || /[,，、;；\s]/.test(ch)) continue;
        if (!seen.has(ch)) {
          seen.add(ch);
          result.push(ch);
        }
      }
    }
    return result;
  }

  /**
   * 清洗常用组合数组（按分隔符拆分、去重、过滤长度小于 2 的项）
   */
  function normalizeComboList(input) {
    var list = Array.isArray(input) ? input : String(input || '').split(/[\n,，、;；|]+/);
    var seen = new Set();
    var result = [];
    for (var i = 0; i < list.length; i++) {
      var item = String(list[i] || '').trim();
      if (Array.from(item).length < 2) continue;
      if (!seen.has(item)) {
        seen.add(item);
        result.push(item);
      }
    }
    return result;
  }

  /**
   * 从数组按 RNG 等概率抽取一项
   */
  function pickOne(arr, rng) {
    if (!arr || arr.length === 0) return null;
    var index = Math.floor(rng() * arr.length);
    if (index >= arr.length) index = arr.length - 1;
    return arr[index];
  }

  /**
   * 按权重抽取模板
   */
  function pickWeighted(items, rng) {
    if (!items || items.length === 0) return null;
    var total = 0;
    for (var i = 0; i < items.length; i++) {
      total += Math.max(1, Number(items[i].weight) || 1);
    }
    var r = rng() * total;
    for (var j = 0; j < items.length; j++) {
      r -= Math.max(1, Number(items[j].weight) || 1);
      if (r <= 0) return items[j];
    }
    return items[items.length - 1];
  }

  /**
   * 解析模板字符串，拆分为 Token 列表：
   * - { type: 'prefix' }        对应 {P}
   * - { type: 'slot', key }     对应大写字母 A-Z（保留变量名，确保 CC 同字）
   * - { type: 'literal', text } 对应中文固定文案（如 "是个啥"、"我嘞个"）
   */
  function parseTemplate(template) {
    var src = String(template || 'AB');
    var tokens = [];
    var i = 0;
    while (i < src.length) {
      if (src.slice(i, i + 3) === '{P}') {
        tokens.push({ type: 'prefix', raw: '{P}' });
        i += 3;
        continue;
      }
      var ch = src[i];
      if (/^[A-Z]$/.test(ch)) {
        tokens.push({ type: 'slot', key: ch });
        i += 1;
        continue;
      }
      // 合并连续的固定字面量
      var literal = ch;
      i += 1;
      while (i < src.length && src.slice(i, i + 3) !== '{P}' && !/^[A-Z]$/.test(src[i])) {
        literal += src[i];
        i += 1;
      }
      tokens.push({ type: 'literal', text: literal });
    }
    return tokens;
  }

  /**
   * 查找模板中所有适合嵌入 2 字常用组合的“相邻异字母槽位对”
   * 重要约束：不能破坏同字叠字约束！
   * 例如在 ABCCD 中：
   * - (A, B) 各只出现 1 次 -> 可以整体替换为 2 字常用组合（如 "猪咪" + C + C + D）
   * - (B, C) 中 C 出现了 2 次 -> 若强行替换会破坏 CC 叠字规律，因此跳过
   */
  function findEligibleTwoCharPairs(tokens) {
    var slotCounts = Object.create(null);
    for (var i = 0; i < tokens.length; i++) {
      if (tokens[i].type === 'slot') {
        slotCounts[tokens[i].key] = (slotCounts[tokens[i].key] || 0) + 1;
      }
    }
    var pairs = [];
    for (var j = 0; j < tokens.length - 1; j++) {
      var a = tokens[j];
      var b = tokens[j + 1];
      if (
        a.type === 'slot' &&
        b.type === 'slot' &&
        a.key !== b.key &&
        slotCounts[a.key] === 1 &&
        slotCounts[b.key] === 1
      ) {
        pairs.push({
          firstIndex: j,
          secondIndex: j + 1,
          firstKey: a.key,
          secondKey: b.key
        });
      }
    }
    return pairs;
  }

  /**
   * 查找模板中支持连续 N 异字母槽位替换的片段（支持 3 字组合与 4 字熟语）
   */
  function findEligibleRun(tokens, runLength) {
    var slotCounts = Object.create(null);
    for (var i = 0; i < tokens.length; i++) {
      if (tokens[i].type === 'slot') {
        slotCounts[tokens[i].key] = (slotCounts[tokens[i].key] || 0) + 1;
      }
    }
    var runs = [];
    for (var j = 0; j <= tokens.length - runLength; j++) {
      var slice = tokens.slice(j, j + runLength);
      var keys = new Set();
      var valid = true;
      for (var k = 0; k < runLength; k++) {
        if (slice[k].type !== 'slot' || slotCounts[slice[k].key] !== 1 || keys.has(slice[k].key)) {
          valid = false;
          break;
        }
        keys.add(slice[k].key);
      }
      if (valid) {
        runs.push({ startIndex: j, span: runLength, keys: slice.map(function (t) { return t.key; }) });
      }
    }
    return runs;
  }

  /**
   * 创建造词器实例（内置跨轮冷却记忆，防止常用组合高频复读失去创意）
   */
  function createComposer(initialOptions) {
    var recentCombos = [];
    var recentWords = [];
    var MAX_RECENT_COMBOS = 8;
    var MAX_RECENT_WORDS = 40;

    function rememberCombo(combo) {
      var idx = recentCombos.indexOf(combo);
      if (idx !== -1) recentCombos.splice(idx, 1);
      recentCombos.unshift(combo);
      if (recentCombos.length > MAX_RECENT_COMBOS) {
        recentCombos.length = MAX_RECENT_COMBOS;
      }
    }

    function rememberWord(word) {
      recentWords.unshift(word);
      if (recentWords.length > MAX_RECENT_WORDS) {
        recentWords.length = MAX_RECENT_WORDS;
      }
    }

    /**
     * 汇总当前激活配置下的字库、组合库、熟语库、前缀库与模板库
     */
    function buildPool(config) {
      var enabledPackIds = Array.isArray(config.enabledPacks) && config.enabledPacks.length > 0
        ? config.enabledPacks
        : ['original'];

      var disabledChars = new Set(config.disabledChars || []);
      var disabledCombos = new Set(config.disabledCombos || []);

      var chars = [];
      var combos = [];
      var phrases = [];

      for (var i = 0; i < enabledPackIds.length; i++) {
        var pack = Lexicon.PACKS[enabledPackIds[i]];
        if (!pack) continue;
        chars = chars.concat(pack.chars || []);
        combos = combos.concat(pack.combos || []);
        phrases = phrases.concat(pack.phrases || []);
      }

      if (Array.isArray(config.customChars) && config.customChars.length > 0) {
        chars = chars.concat(config.customChars);
      }
      if (Array.isArray(config.customCombos) && config.customCombos.length > 0) {
        combos = combos.concat(config.customCombos);
      }

      // 清洗并排除用户手动禁用的条目
      chars = normalizeCharList(chars).filter(function (c) { return !disabledChars.has(c); });
      combos = normalizeComboList(combos).filter(function (c) { return !disabledCombos.has(c); });
      phrases = normalizeComboList(phrases).filter(function (c) { return !disabledCombos.has(c); });

      // 保底：若用户不小心把字全关了，回退到原图字库避免崩溃
      if (chars.length === 0) {
        chars = Lexicon.PACKS.original.chars.slice();
      }

      // 分出 2 字、3 字与 4 字及以上长熟语（含 5 字名梗“阿玛忒拉斯”），确保与工坊总数 100% 对齐
      var twoCharCombos = [];
      var threeCharCombos = [];
      var fourCharPhrases = [];
      for (var j = 0; j < combos.length; j++) {
        var len = Array.from(combos[j]).length;
        if (len === 2) twoCharCombos.push(combos[j]);
        else if (len === 3) threeCharCombos.push(combos[j]);
        else if (len >= 4) fourCharPhrases.push(combos[j]);
      }
      for (var k = 0; k < phrases.length; k++) {
        var pLen = Array.from(phrases[k]).length;
        if (pLen === 2 && twoCharCombos.indexOf(phrases[k]) === -1) {
          twoCharCombos.push(phrases[k]);
        } else if (pLen === 3 && threeCharCombos.indexOf(phrases[k]) === -1) {
          threeCharCombos.push(phrases[k]);
        } else if (pLen >= 4 && fourCharPhrases.indexOf(phrases[k]) === -1) {
          fourCharPhrases.push(phrases[k]);
        }
      }

      // 模板汇总：若明确传入空数组，尊重用户选择（以便纯使用自定义模板），最终为空时再兜底
      var enabledPatternIds = new Set(
        Array.isArray(config.enabledPatterns)
          ? config.enabledPatterns
          : ['ab', 'abc', 'abccd', 'ab_what_cd']
      );

      var patterns = Lexicon.PATTERNS.filter(function (p) {
        return enabledPatternIds.has(p.id);
      });

      if (Array.isArray(config.customPatterns) && config.customPatterns.length > 0) {
        for (var m = 0; m < config.customPatterns.length; m++) {
          var cp = config.customPatterns[m];
          if (cp && cp.enabled !== false && String(cp.template || '').trim()) {
            patterns.push({
              id: cp.id || ('custom_' + m),
              template: String(cp.template).trim(),
              label: cp.label || String(cp.template).trim(),
              category: 'custom',
              description: '用户自定义魔改句式',
              weight: Number(cp.weight) || 18
            });
          }
        }
      }

      if (patterns.length === 0) {
        patterns = Lexicon.PATTERNS.slice(0, 4);
      }

      return {
        chars: chars,
        twoCharCombos: twoCharCombos,
        threeCharCombos: threeCharCombos,
        fourCharPhrases: fourCharPhrases,
        prefixes: Lexicon.NINJA_PREFIXES.slice(),
        patterns: patterns
      };
    }

    /**
     * 挑选一个尽量不在最近冷却池里的常用组合（保护创意度！）
     */
    function pickFreshCombo(poolList, batchUsedCombos, rng) {
      if (!poolList || poolList.length === 0) return null;
      // 优先选本轮和近几轮都没出现过的组合
      var fresh = poolList.filter(function (c) {
        return !batchUsedCombos.has(c) && recentCombos.indexOf(c) === -1;
      });
      if (fresh.length > 0) return pickOne(fresh, rng);

      // 其次选至少本轮没出现过的组合
      var notInBatch = poolList.filter(function (c) {
        return !batchUsedCombos.has(c);
      });
      if (notInBatch.length > 0) return pickOne(notInBatch, rng);

      return pickOne(poolList, rng);
    }

    /**
     * 计算单条结果的创意分、忍界段位评级与主播锐评
     */
    function evaluateWord(info, rng) {
      var score = 72;
      // 纯随机单字碰撞给予高创意奖励
      if (info.usedCombos.length === 0) {
        score += 14;
      } else if (info.usedCombos.length === 1) {
        score += 5;
      } else {
        score -= 4;
      }
      // 叠字或反问结构带来额外抽象冲击分
      if (/([A-Z])\1/.test(info.pattern.template)) score += 7;
      if (info.pattern.template.indexOf('是个啥') !== -1) score += 6;
      if (info.usedPrefix) score += 6;

      // 增加微调波动让评级充满开盲盒感
      score += Math.round((rng() * 12) - 4);
      score = Math.max(42, Math.min(99, score));

      var rank = Lexicon.RANKS[Lexicon.RANKS.length - 1];
      for (var i = 0; i < Lexicon.RANKS.length; i++) {
        if (score >= Lexicon.RANKS[i].minScore) {
          rank = Lexicon.RANKS[i];
          break;
        }
      }

      var commentPool = info.usedPrefix
        ? Lexicon.COMMENTARIES.withPrefix
        : (info.usedCombos.length > 0 ? Lexicon.COMMENTARIES.withCombo : Lexicon.COMMENTARIES.pureChaos);

      return {
        creativity: score,
        rank: rank,
        commentary: pickOne(commentPool, rng)
      };
    }

    /**
     * 生成单条词语
     */
    function composeOne(pool, pattern, allowCombo, avoidRepeatChars, batchUsedCombos, rng) {
      var tokens = parseTemplate(pattern.template);
      var slotValues = Object.create(null);
      var usedCharsInWord = new Set();
      var usedCombos = [];
      var usedPrefix = null;
      var comboSlotSpan = Object.create(null); // index -> { text, length, kind }

      // 1. 决定是否按概率掺入常用组合（遵循“不要每次都使用，否则失去创意”）
      if (allowCombo) {
        var fourRuns = findEligibleRun(tokens, 4);
        var threeRuns = findEligibleRun(tokens, 3);
        var pairs = findEligibleTwoCharPairs(tokens);

        if (fourRuns.length > 0 && pool.fourCharPhrases.length > 0 && rng() < 0.45) {
          var chosenFourRun = pickOne(fourRuns, rng);
          var chosenPhrase = pickFreshCombo(pool.fourCharPhrases, batchUsedCombos, rng);
          if (chosenFourRun && chosenPhrase) {
            comboSlotSpan[chosenFourRun.startIndex] = { text: chosenPhrase, span: 4, kind: 'combo' };
            usedCombos.push(chosenPhrase);
            batchUsedCombos.add(chosenPhrase);
            rememberCombo(chosenPhrase);
            Array.from(chosenPhrase).forEach(function (ch) { usedCharsInWord.add(ch); });
          }
        } else if (threeRuns.length > 0 && pool.threeCharCombos.length > 0 && rng() < 0.5) {
          var chosenThreeRun = pickOne(threeRuns, rng);
          var chosenThreeCombo = pickFreshCombo(pool.threeCharCombos, batchUsedCombos, rng);
          if (chosenThreeRun && chosenThreeCombo) {
            comboSlotSpan[chosenThreeRun.startIndex] = { text: chosenThreeCombo, span: 3, kind: 'combo' };
            usedCombos.push(chosenThreeCombo);
            batchUsedCombos.add(chosenThreeCombo);
            rememberCombo(chosenThreeCombo);
            Array.from(chosenThreeCombo).forEach(function (ch) { usedCharsInWord.add(ch); });
          }
        } else if (pairs.length > 0 && pool.twoCharCombos.length > 0) {
          // 最多随机挑 1 处槽位对注入常用组合，保留另一半的随机创意感
          var chosenPair = pickOne(pairs, rng);
          var chosenCombo = pickFreshCombo(pool.twoCharCombos, batchUsedCombos, rng);
          if (chosenPair && chosenCombo) {
            comboSlotSpan[chosenPair.firstIndex] = { text: chosenCombo, span: 2, kind: 'combo' };
            usedCombos.push(chosenCombo);
            batchUsedCombos.add(chosenCombo);
            rememberCombo(chosenCombo);
            Array.from(chosenCombo).forEach(function (ch) { usedCharsInWord.add(ch); });
          }
        }
      }

      // 2. 逐个填充剩余变量槽位、忍者前缀与字面量
      var renderedSegments = [];
      var i = 0;
      while (i < tokens.length) {
        if (comboSlotSpan[i]) {
          var spanInfo = comboSlotSpan[i];
          renderedSegments.push({ text: spanInfo.text, kind: 'combo' });
          i += spanInfo.span;
          continue;
        }

        var token = tokens[i];
        if (token.type === 'literal') {
          renderedSegments.push({ text: token.text, kind: 'literal' });
          i += 1;
          continue;
        }

        if (token.type === 'prefix') {
          usedPrefix = pickOne(pool.prefixes, rng) || '秽土';
          renderedSegments.push({ text: usedPrefix, kind: 'prefix' });
          i += 1;
          continue;
        }

        if (token.type === 'slot') {
          var assigned = slotValues[token.key];
          if (!assigned) {
            var candidates = avoidRepeatChars
              ? pool.chars.filter(function (c) { return !usedCharsInWord.has(c); })
              : pool.chars;
            if (candidates.length === 0) candidates = pool.chars;
            assigned = pickOne(candidates, rng);
            slotValues[token.key] = assigned;
            usedCharsInWord.add(assigned);
          }
          renderedSegments.push({ text: assigned, kind: 'char', slot: token.key });
          i += 1;
        }
      }

      var text = renderedSegments.map(function (s) { return s.text; }).join('');
      var evaluation = evaluateWord({
        pattern: pattern,
        usedCombos: usedCombos,
        usedPrefix: usedPrefix
      }, rng);

      return {
        id: 'w_' + Date.now().toString(36) + '_' + Math.floor(rng() * 1e6).toString(36),
        text: text,
        patternId: pattern.id,
        patternLabel: pattern.label,
        template: pattern.template,
        usedCombos: usedCombos,
        usedPrefix: usedPrefix,
        segments: renderedSegments,
        creativity: evaluation.creativity,
        rank: evaluation.rank,
        commentary: evaluation.commentary,
        createdAt: Date.now()
      };
    }

    /**
     * 批量生成一组词语（默认 4 个）
     * 亮点：
     * - 尽量在一批 4 个结果中涵盖不同句式，观赏性最佳
     * - 严格控制常用组合配额：既会偶尔冒出经典热梗，又绝不会每条都依赖常用组合
     * - 批内严格去重，并尽量避免与最近刚生成过的词撞车
     */
    function generateBatch(options) {
      var opts = Object.assign({
        count: 4,
        comboRate: 0.28,
        avoidRepeatChars: true,
        enabledPacks: ['original'],
        enabledPatterns: ['ab', 'abc', 'abccd', 'ab_what_cd'],
        customChars: [],
        customCombos: [],
        customPatterns: [],
        disabledChars: [],
        disabledCombos: []
      }, initialOptions || {}, options || {});

      var rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
      var count = Math.max(1, Math.min(20, Math.floor(Number(opts.count) || 4)));
      var comboRate = Math.max(0, Math.min(0.85, Number(opts.comboRate)));
      if (Number.isNaN(comboRate)) comboRate = 0.28;

      var pool = buildPool(opts);

      // 计算本轮允许触发常用组合的最大配额，防止单批全部被常用组合占满
      var maxComboItems = comboRate <= 0
        ? 0
        : Math.max(1, Math.min(count, Math.round(count * comboRate) + (count >= 4 && comboRate >= 0.2 ? 0 : 0)));
      if (comboRate > 0 && comboRate < 0.7 && count >= 2) {
        // 至少保证批内一半以上是纯随机单字碰撞，确保创意！
        maxComboItems = Math.min(maxComboItems, Math.max(1, Math.floor(count * 0.5)));
      }

      var results = [];
      var batchTexts = new Set();
      var batchUsedCombos = new Set();
      var comboCountUsed = 0;

      // 先挑一轮尽量多样化的句式序列
      var plannedPatterns = [];
      var shuffledPatterns = pool.patterns.slice();
      for (var s = shuffledPatterns.length - 1; s > 0; s--) {
        var swapIdx = Math.floor(rng() * (s + 1));
        var tmp = shuffledPatterns[s];
        shuffledPatterns[s] = shuffledPatterns[swapIdx];
        shuffledPatterns[swapIdx] = tmp;
      }

      for (var idx = 0; idx < count; idx++) {
        // 如果可用模板 >= 2 且在模板数量内，先轮询展示多样结构，超出后按权重随机
        if (idx < shuffledPatterns.length && count <= shuffledPatterns.length + 2 && rng() < 0.75) {
          plannedPatterns.push(shuffledPatterns[idx]);
        } else {
          plannedPatterns.push(pickWeighted(pool.patterns, rng));
        }
      }

      for (var i = 0; i < count; i++) {
        var pattern = plannedPatterns[i];
        var shouldTryCombo = comboRate > 0 && comboCountUsed < maxComboItems && rng() < comboRate;
        var item = null;

        for (var attempt = 0; attempt < 18; attempt++) {
          var candidate = composeOne(
            pool,
            pattern,
            shouldTryCombo,
            opts.avoidRepeatChars !== false,
            batchUsedCombos,
            rng
          );
          if (!batchTexts.has(candidate.text) && (attempt > 8 || recentWords.indexOf(candidate.text) === -1)) {
            item = candidate;
            break;
          }
          item = candidate;
        }

        if (item) {
          batchTexts.add(item.text);
          rememberWord(item.text);
          if (item.usedCombos.length > 0) {
            comboCountUsed += 1;
          }
          results.push(item);
        }
      }

      return {
        items: results,
        meta: {
          charPoolSize: pool.chars.length,
          comboPoolSize: pool.twoCharCombos.length + pool.threeCharCombos.length + pool.fourCharPhrases.length,
          patternCount: pool.patterns.length,
          comboTriggeredCount: comboCountUsed,
          generatedAt: Date.now()
        }
      };
    }

    function resetCooldown() {
      recentCombos.length = 0;
      recentWords.length = 0;
    }

    function getRecentCombos() {
      return recentCombos.slice();
    }

    return {
      generateBatch: generateBatch,
      buildPool: buildPool,
      parseTemplate: parseTemplate,
      resetCooldown: resetCooldown,
      getRecentCombos: getRecentCombos
    };
  }

  return {
    createComposer: createComposer,
    normalizeCharList: normalizeCharList,
    normalizeComboList: normalizeComboList,
    parseTemplate: parseTemplate
  };
});
