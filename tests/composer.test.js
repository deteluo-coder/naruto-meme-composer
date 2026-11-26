/**
 * 火影玩家字词组成器 —— 核心词库与造词引擎单元测试
 * 使用 Node.js 原生 node:test，零第三方依赖
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Lexicon = require('../src/lexicon.js');
const { createComposer, normalizeCharList, normalizeComboList, parseTemplate } = require('../src/composer.js');

/**
 * 确定性伪随机数发生器 (LCG)，确保测试可复现
 */
function makeSeededRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('原图核心字库 27 字与 10 个常用组合 100% 精确收录', () => {
  const expectedChars = [
    '雷', '霆', '痞', '绷', '乐', '咪', '塞', '蛋', '猪', '炸', '阴', '爆',
    '刚', '球', '大', '骚', '裂', '爽', '狂', '蒸', '尿', '猖', '闹', '麻',
    '鬼', '飞', '嫩'
  ];
  const expectedCombos = [
    '猪咪', '阴间', '骚刚', '雷霆', '老弟', '闹麻', '舒嫩', '炸绷', '炸刚', '破解'
  ];

  assert.equal(Lexicon.PACKS.original.chars.length, 27);
  assert.deepEqual(Lexicon.PACKS.original.chars, expectedChars);
  assert.equal(Lexicon.PACKS.original.combos.length, 10);
  assert.deepEqual(Lexicon.PACKS.original.combos, expectedCombos);
});

test('ABCCD 模板严格维持中间两位 CC 同字叠字规律，且其他位不重复', () => {
  const composer = createComposer();
  const rng = makeSeededRng(20261126);

  for (let round = 0; round < 30; round++) {
    const batch = composer.generateBatch({
      count: 4,
      comboRate: 0.35,
      enabledPacks: ['original'],
      enabledPatterns: ['abccd'],
      avoidRepeatChars: true,
      rng
    });
    assert.equal(batch.items.length, 4);
    for (const item of batch.items) {
      const chars = Array.from(item.text);
      assert.equal(chars.length, 5, `ABCCD 应为 5 字，实际为: ${item.text}`);
      assert.equal(chars[2], chars[3], `ABCCD 第 3、4 位必须相同，实际为: ${item.text}`);
      assert.notEqual(chars[2], chars[4], `C 与 D 在 avoidRepeatChars 开启时应不同: ${item.text}`);
    }
  }
});

test('AB是个啥CD 模板正确嵌入固定文案并保持 7 字结构', () => {
  const composer = createComposer();
  const rng = makeSeededRng(42);
  const batch = composer.generateBatch({
    count: 6,
    comboRate: 0.3,
    enabledPacks: ['original'],
    enabledPatterns: ['ab_what_cd'],
    rng
  });

  for (const item of batch.items) {
    assert.match(item.text, /^.{2}是个啥.{2}$/, `不符合 AB是个啥CD 结构: ${item.text}`);
  }
});

test('comboRate 严格控制常用组合频率：为 0 时纯随机，默认 0.28 不占满整批', () => {
  const composer = createComposer();
  const rngZero = makeSeededRng(100);
  const zeroBatch = composer.generateBatch({
    count: 10,
    comboRate: 0,
    enabledPacks: ['original'],
    enabledPatterns: ['ab', 'abc', 'abccd', 'ab_what_cd'],
    rng: rngZero
  });
  assert.equal(zeroBatch.meta.comboTriggeredCount, 0);
  for (const item of zeroBatch.items) {
    assert.equal(item.usedCombos.length, 0);
  }

  // 默认 0.28 下连续测试 50 轮，确保每轮 4 个词里绝不会全靠常用组合（保护创意）
  const rngMid = makeSeededRng(999);
  let totalComboWords = 0;
  for (let i = 0; i < 50; i++) {
    const batch = composer.generateBatch({
      count: 4,
      comboRate: 0.28,
      enabledPacks: ['original'],
      enabledPatterns: ['ab', 'abc', 'abccd', 'ab_what_cd'],
      rng: rngMid
    });
    assert.ok(batch.meta.comboTriggeredCount <= 2, `单批 4 词中熟梗数量不应超过 2，实际: ${batch.meta.comboTriggeredCount}`);
    totalComboWords += batch.meta.comboTriggeredCount;
  }
  assert.ok(totalComboWords > 0 && totalComboWords < 100, `50 轮总触梗次数应在合理区间，实际: ${totalComboWords}`);
});

test('所有 4 套风格预设均可稳定生成不重复词语列表', () => {
  const composer = createComposer();
  const rng = makeSeededRng(777);

  for (const preset of Object.values(Lexicon.PRESETS)) {
    const batch = composer.generateBatch({
      count: preset.count,
      comboRate: preset.comboRate,
      enabledPacks: preset.enabledPacks,
      enabledPatterns: preset.enabledPatterns,
      rng
    });
    assert.equal(batch.items.length, preset.count);
    const uniqueTexts = new Set(batch.items.map((x) => x.text));
    assert.equal(uniqueTexts.size, preset.count, `预设 ${preset.id} 批内出现重复词`);
  }
});

test('自定义单字、常用组合（含2/3/4字过滤单字）与自定义 {P} 忍者前缀模板解析正常', () => {
  assert.deepEqual(normalizeCharList('牢、寄 酷,酷'), ['牢', '寄', '酷']);
  assert.deepEqual(normalizeComboList('小猫老弟, 牢, 摸头村, 牢水，牢水'), ['小猫老弟', '摸头村', '牢水']);

  const parsed = parseTemplate('{P}A不A啊B');
  assert.equal(parsed[0].type, 'prefix');
  assert.equal(parsed[1].key, 'A');
  assert.equal(parsed[2].text, '不');
  assert.equal(parsed[3].key, 'A');

  const composer = createComposer();
  const batch = composer.generateBatch({
    count: 3,
    comboRate: 0,
    enabledPacks: ['original'],
    enabledPatterns: [],
    customChars: ['巅'],
    customPatterns: [{ id: 'c1', template: '{P}A不A啊B', label: '{P}A不A啊B', enabled: true }],
    rng: makeSeededRng(12345)
  });

  for (const item of batch.items) {
    assert.ok(item.usedPrefix, '应包含忍者前缀');
    assert.ok(item.text.startsWith(item.usedPrefix));
    assert.ok(item.text.includes('不') && item.text.includes('啊'));
  }

  // 验证 3 字组合能在 ABC 模板中正确嵌合
  const threeBatch = composer.generateBatch({
    count: 4,
    comboRate: 0.85,
    enabledPacks: ['original'],
    enabledPatterns: ['abc'],
    customCombos: ['摸头村', '下水道', '大保底'],
    disabledCombos: Lexicon.PACKS.original.combos.slice(),
    rng: makeSeededRng(2026)
  });
  assert.ok(threeBatch.meta.comboTriggeredCount >= 1, '3 字自定义组合应在 ABC 槽位中正常触发');
});
