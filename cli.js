#!/usr/bin/env node
/**
 * 火影玩家字词组成器 —— Node.js 命令行工具 (CLI)
 * 用法示例：
 *   node cli.js
 *   node cli.js --mode coke --count 6
 *   node cli.js --mode chaos --combo-rate 0.35 --json
 */
'use strict';

const Lexicon = require('./src/lexicon.js');
const { createComposer } = require('./src/composer.js');

function printHelp() {
  console.log([
    '火影玩家字词组成器 (Naruto Meme Composer CLI)',
    '',
    '用法:',
    '  node cli.js [选项]',
    '',
    '选项:',
    '  -m, --mode <preset>       预设模式: original | coke | arena | chaos (默认: original)',
    '  -n, --count <number>      生成词语数量 1-20 (默认: 4)',
    '  -r, --combo-rate <0..0.8> 常用组合掺入概率 (默认随模式设定，0 表示纯随机)',
    '  -p, --pattern <tpl>       临时指定自定义格式，例如 "AB是个啥CD" 或 "{P}AB"',
    '  --json                    以 JSON 格式输出结果',
    '  -h, --help                显示帮助信息'
  ].join('\n'));
}

function parseArgs(argv) {
  const opts = {
    mode: 'original',
    count: null,
    comboRate: null,
    pattern: null,
    json: false,
    help: false
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if ((arg === '-m' || arg === '--mode') && argv[i + 1]) {
      opts.mode = argv[++i];
    } else if ((arg === '-n' || arg === '--count') && argv[i + 1]) {
      opts.count = Number(argv[++i]);
    } else if ((arg === '-r' || arg === '--combo-rate') && argv[i + 1]) {
      opts.comboRate = Number(argv[++i]);
    } else if ((arg === '-p' || arg === '--pattern') && argv[i + 1]) {
      opts.pattern = argv[++i];
    }
  }
  return opts;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    process.exit(0);
  }

  const preset = Lexicon.PRESETS[args.mode] || Lexicon.PRESETS.original;
  const config = {
    count: args.count !== null && !Number.isNaN(args.count) ? args.count : preset.count,
    comboRate: args.comboRate !== null && !Number.isNaN(args.comboRate) ? args.comboRate : preset.comboRate,
    avoidRepeatChars: true,
    enabledPacks: preset.enabledPacks.slice(),
    enabledPatterns: preset.enabledPatterns.slice(),
    customPatterns: []
  };

  if (args.pattern) {
    config.enabledPatterns = [];
    config.customPatterns = [{ id: 'cli_custom', template: args.pattern, label: args.pattern, enabled: true, weight: 100 }];
  }

  const composer = createComposer();
  const batch = composer.generateBatch(config);

  if (args.json) {
    console.log(JSON.stringify(batch, null, 2));
    return;
  }

  console.log(`\n【火影玩家字词组成器 · ${preset.name}】`);
  console.log(`单字池 ${batch.meta.charPoolSize} 枚 | 常用组合 ${batch.meta.comboPoolSize} 组 | 本轮触梗 ${batch.meta.comboTriggeredCount} 条\n`);
  batch.items.forEach((item, index) => {
    const comboNote = item.usedCombos.length > 0 ? `含梗:${item.usedCombos.join('/')}` : '纯血随机';
    console.log(`  ${index + 1}. ${item.text}`);
    console.log(`     [${item.patternLabel}] · ${item.rank.label} · 创意 ${item.creativity}% · ${comboNote}`);
  });
  console.log('');
}

main();
