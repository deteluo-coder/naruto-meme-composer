/**
 * 火影玩家字词组成器 —— 核心词库与梗百科数据
 * 兼容浏览器全局变量 (window.NarutoLexicon) 与 Node.js CommonJS (module.exports)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NarutoLexicon = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /**
   * 词包定义：所有单字与常用组合均按主题分包，支持自由开关与二次扩展
   */
  const PACKS = {
    original: {
      id: 'original',
      name: '原图核心字库',
      badge: '原味必选',
      description: '100% 精准复刻原图指定的 27 个核心单字与 10 个常用组合。',
      defaultEnabled: true,
      chars: [
        '雷', '霆', '痞', '绷', '乐', '咪', '塞', '蛋', '猪', '炸', '阴', '爆',
        '刚', '球', '大', '骚', '裂', '爽', '狂', '蒸', '尿', '猖', '闹', '麻',
        '鬼', '飞', '嫩'
      ],
      combos: [
        '猪咪', '阴间', '骚刚', '雷霆', '老弟', '闹麻', '舒嫩', '炸绷', '炸刚', '破解'
      ]
    },
    streamer: {
      id: 'streamer',
      name: 'Coke & 抽象主播包',
      badge: '直播整活',
      description: '收录 Coke、世一水、拖更云、秋风、FJ、乌鸦等火影主播经典口头禅与红温热词。',
      defaultEnabled: true,
      chars: [
        '汗', '纯', '度', '牢', '红', '温', '破', '防', '猫', '猴',
        '寄', '急', '孝', '典', '烂', '串', '丑', '压', '喘', '马'
      ],
      combos: [
        '小猫', '纯度', '红温', '破防', '汗流', '浃背', '优势', '猴戏',
        '放马', '小丑', '血压', '下饭', '嘴硬', '神手', '圆梦', '非酋',
        '阿玛', '天照', '包子', '羁绊'
      ],
      phrases: [
        '小猫老弟', '阿玛忒拉斯', '汗流浃背', '纯度宝典', '破羁绊火',
        '优势在我', '雷霆红温', '巨婴猪咪', '数值美丽', '精神攻击',
        '卡卡西上', '代抽圆梦', '痛苦面具', '单挑包子'
      ]
    },
    arena: {
      id: 'arena',
      name: '摸头村决斗场黑话',
      badge: '决斗场',
      description: '来自摸头村决斗场排位、策划帕克直播与魔方平衡性吐槽的硬核黑话。',
      defaultEnabled: true,
      chars: [
        '摸', '头', '灌', '伤', '替', '身', '霸', '体', '豆', '抓',
        '摇', '卷', '灵', '奥', '义', '穿', '反', '骗', '顶', '空'
      ],
      combos: [
        '摸头', '超标', '灌伤', '坐牢', '后摇', '替身', '霸体', '秘卷',
        '通灵', '奥义', '骗替', '顶替', '反三', '空大', '平A', '抓取',
        '无敌', '魔方', '帕克', '托斯', '保底', '高招', '气旋', '阳寿',
        '摸头村', '超标怪', '阴间人', '灌伤王', '抓后摇', '顶霸体', '下水道', '大保底'
      ],
      phrases: [
        '摸头村长', '六道托斯', '忍者之神', '你喜我做', '通灵大战',
        '秘卷模拟', '开局霸体', '空接奥义', '保底战神', '无期徒刑',
        '闭眼数值', '全屏抓取', '贴墙平A', '阳寿排位', '下水道忍'
      ]
    }
  };

  /**
   * 忍者限定前缀词库（用于彩蛋魔改模板）
   */
  const NINJA_PREFIXES = [
    '秽土', '须佐', '六道', '仙人', '忍战', '百豪', '青年', '新春',
    '漂泊', '暗部', '晓创', '博人传', '死门', '九喇嘛', '疾风', '摸头'
  ];

  /**
   * 造词句式模板
   * 规则说明：
   * - A, B, C, D, E 为字槽变量：同字母必同字（如 ABCCD 中两个 C 同字），异字母尽量互异
   * - {P} 表示忍者限定前缀（如 秽土/须佐/六道）
   * - {X} 表示火影主播/决斗场四字熟语（当无可用熟语时自动回退为 ABCD 四字组合）
   * - 原图 4 种核心格式默认全部启用并拥有高权重
   */
  const PATTERNS = [
    {
      id: 'ab',
      template: 'AB',
      label: 'AB',
      category: 'original',
      description: '原图经典两字暴击，言简意赅的诡异简称',
      weight: 26,
      defaultEnabled: true
    },
    {
      id: 'abc',
      template: 'ABC',
      label: 'ABC',
      category: 'original',
      description: '原图三字诡异短词，节奏干脆抽象感强',
      weight: 26,
      defaultEnabled: true
    },
    {
      id: 'abccd',
      template: 'ABCCD',
      label: 'ABCCD',
      category: 'original',
      description: '原图五字叠字怪词，中间 CC 重叠魔性洗脑',
      weight: 24,
      defaultEnabled: true
    },
    {
      id: 'ab_what_cd',
      template: 'AB是个啥CD',
      label: 'AB是个啥CD',
      category: 'original',
      description: '原图灵魂反问句式，适合直播间弹幕精准吐槽',
      weight: 24,
      defaultEnabled: true
    },
    {
      id: 'woleige_ab',
      template: '我嘞个AB',
      label: '我嘞个AB',
      category: 'streamer',
      description: '致敬 Coke 经典“我嘞个骚刚”，万能震惊感叹体',
      weight: 14,
      defaultEnabled: false
    },
    {
      id: 'sweat_ab',
      template: '汗流浃背了吧AB',
      label: '汗流浃背了吧AB',
      category: 'streamer',
      description: '致敬决斗场压迫感问候，精准破防对手',
      weight: 12,
      defaultEnabled: false
    },
    {
      id: 'pure_abcd',
      template: '纯纯的ABCD',
      label: '纯纯的ABCD',
      category: 'streamer',
      description: '高血压鉴定体，专治各种花里胡哨',
      weight: 12,
      defaultEnabled: false
    },
    {
      id: 'naoma_dialog',
      template: 'AB，你这CD闹麻了',
      label: 'AB，你这CD闹麻了',
      category: 'streamer',
      description: '主播红温名场面直出，公屏对线气势拉满',
      weight: 10,
      defaultEnabled: false
    },
    {
      id: 'mofang_ab',
      template: '魔方我AB呢',
      label: '魔方我AB呢',
      category: 'arena',
      description: '致敬“魔方我替身呢”，决斗场紧急求救体',
      weight: 12,
      defaultEnabled: false
    },
    {
      id: 'arena_combo',
      template: '开局顶AB，反手接CD',
      label: '开局顶AB，反手接CD',
      category: 'arena',
      description: '决斗场实战解说连招体，一秒进入无差别赛场',
      weight: 10,
      defaultEnabled: false
    },
    {
      id: 'aabb',
      template: 'AABB',
      label: 'AABB',
      category: 'chaos',
      description: '叠词鬼畜结构，读起来直接嘴瓢',
      weight: 10,
      defaultEnabled: false
    },
    {
      id: 'ninja_prefix_ab',
      template: '{P}AB',
      label: '忍者前缀+AB',
      category: 'chaos',
      description: '给诡异词套上秽土/须佐/六道等高招前缀，强度瞬间超标',
      weight: 14,
      defaultEnabled: false
    },
    {
      id: 'ninja_prefix_abc',
      template: '{P}ABC',
      label: '忍者前缀+ABC',
      category: 'chaos',
      description: '全新未曝光高招 S 忍命名生成器',
      weight: 10,
      defaultEnabled: false
    }
  ];

  /**
   * 一键风格预设，让用户既能 100% 复刻原图，也能秒切主播恶搞模式
   */
  const PRESETS = {
    original: {
      id: 'original',
      name: '原图原味模式',
      tagline: '严格使用截图 27 字 + 10 常用组合 + 4 大原图格式',
      count: 4,
      comboRate: 0.28,
      avoidRepeatChars: true,
      enabledPacks: ['original'],
      enabledPatterns: ['ab', 'abc', 'abccd', 'ab_what_cd']
    },
    coke: {
      id: 'coke',
      name: 'Coke 红温直播间',
      tagline: '原图字库 + 抽象主播热梗 + 我嘞个/汗流浃背句式',
      count: 4,
      comboRate: 0.34,
      avoidRepeatChars: true,
      enabledPacks: ['original', 'streamer'],
      enabledPatterns: ['ab', 'abc', 'abccd', 'ab_what_cd', 'woleige_ab', 'sweat_ab', 'pure_abcd', 'naoma_dialog']
    },
    arena: {
      id: 'arena',
      name: '摸头村决斗场',
      tagline: '原图字库 + 决斗场黑话 + 魔方/连招整活体',
      count: 4,
      comboRate: 0.34,
      avoidRepeatChars: true,
      enabledPacks: ['original', 'arena'],
      enabledPatterns: ['ab', 'abc', 'abccd', 'ab_what_cd', 'mofang_ab', 'arena_combo', 'ninja_prefix_ab']
    },
    chaos: {
      id: 'chaos',
      name: '六道终极混沌',
      tagline: '全词库 + 忍者前缀 + 全句式火力全开',
      count: 4,
      comboRate: 0.32,
      avoidRepeatChars: true,
      enabledPacks: ['original', 'streamer', 'arena'],
      enabledPatterns: PATTERNS.map(function (p) { return p.id; })
    }
  };

  /**
   * 抽象评级体系（按忍界段位评定）
   */
  const RANKS = [
    { minScore: 92, tier: 'otsutsuki', label: '大筒木级诡异', seal: '神' },
    { minScore: 80, tier: 'sixpaths', label: '六道级绷不住', seal: '六' },
    { minScore: 68, tier: 'superkage', label: '超影级抽象', seal: '影' },
    { minScore: 52, tier: 'anbu', label: '暗部级阴间', seal: '暗' },
    { minScore: 0, tier: 'genin', label: '下忍级整活', seal: '忍' }
  ];

  /**
   * 主播式随机锐评台词（附带在结果卡片下，增添节目效果）
   */
  const COMMENTARIES = {
    pureChaos: [
      '纯血随机碰撞，策划帕克看完连夜加夜班。',
      '毫无人工痕迹的诡异美感，公屏发出去对面直接愣 3 秒。',
      '这词纯度太高了，建议直接录入《摸头村圣经》。',
      '读完嘴瓢率 99%，已经感受到决斗场血压飙升。',
      '没有任何套路全是感情，真正的抽象艺术品。',
      '建议配合赛后摸头表情食用，精神伤害直接翻倍。'
    ],
    withCombo: [
      '精准混入老熟梗，既地道又不至于审美疲劳。',
      'Coke 直播间弹幕味儿冲出屏幕了，汗流浃背了吧老弟。',
      '带着经典黑话的强力起手，这波属于是数值与机制并存。',
      '熟梗新造，直接给对手干出痛苦面具。',
      '这一手融合技，颇有小豪防反和 FJ 骚话的双重神韵。'
    ],
    withPrefix: [
      '新任高招 S 忍疑似提前泄露，魔方明天就发律师函。',
      '单听名字就知道自带全屏抓取和三段无敌帧。',
      '保底 400 抽都得拿下的版本之爹，决斗场坐牢预定。'
    ]
  };

  /**
   * 火影主播与摸头村梗百科（来源于互联网调研，供用户点击弹窗查阅）
   */
  const GLOSSARY = [
    {
      term: '我嘞个骚刚 / 老弟',
      source: '主播 Coke（Coke老师）',
      category: '主播口头禅',
      meaning: '火影手游圈最具代表性的抽象感叹语与称呼，看到逆天操作、离谱翻车或高能画面时必刷，搭配“汗流浃背了吧，老弟”节目效果翻倍。'
    },
    {
      term: '阿玛忒拉斯（Amaterasu）',
      source: '主播 Coke 经典整活',
      category: '主播口头禅',
      meaning: '宇智波佐助释放天照时的日语空耳，因磁性做作的腔调与抬手开眼动作火遍全网，成为短视频神转折圣经。'
    },
    {
      term: '炸绷 / 炸刚 / 闹麻',
      source: '火影抽象直播圈与弹幕',
      category: '抽象造词',
      meaning: '“炸绷”= 心态炸裂 + 绷不住了；“炸刚”= 局势突然爆裂式反转；“闹麻了”用来吐槽离谱机制或对手瞎叫唤。'
    },
    {
      term: '猪咪 / 舒嫩 / 雷霆',
      source: '原图核心字库 & 抽象圈',
      category: '抽象造词',
      meaning: '“猪咪”常用于反讽憨憨下饭操作；“舒嫩”形容连招或名场面丝滑舒服；“雷霆”形容迅雷不及掩耳的翻车或爆发红温。'
    },
    {
      term: '纯度 / 纯度宝典',
      source: '主播“世一水”与青水玩家',
      category: '主播口头禅',
      meaning: '调侃决斗场里高度公式化的固定打法（如开局霸体、反手技能、贴墙平 A），纯度越高代表套路越“工整”。'
    },
    {
      term: '破羁绊火',
      source: '主播“拖更云”鹰佐教学',
      category: '主播口头禅',
      meaning: '伴随着极其抽象的线下真人肢体动作演示（转身无敌、通灵二尾等）爆红的名场面梗。'
    },
    {
      term: '摸头村',
      source: '火影手游决斗场文化',
      category: '决斗场黑话',
      meaning: '决斗场结算时胜方可发送“笑嘻嘻摸头”表情，因嘲讽效果过于核爆，玩家将木叶村戏称为“摸头村”。'
    },
    {
      term: '阴间 / 超标 / 坐牢 / 灌伤',
      source: '决斗场排位生态',
      category: '决斗场黑话',
      meaning: '形容机制离谱、全屏抓取、爆发伤害极其夸张的版本强势忍者，对上它们就像在决斗场喜提无期徒刑。'
    },
    {
      term: '六道托斯 / 忍者之神',
      source: '玩家二创封神榜',
      category: '决斗场黑话',
      meaning: 'C 忍托斯砧凭借诡异机制打出高光被尊称为“六道托斯”；每当新 S 忍统治版本也会被封为新一代“忍者之神”。'
    },
    {
      term: '帕克 / 你喜我做 / 魔方我替身呢',
      source: '魔方策划互动名梗',
      category: '策划与赛事',
      meaning: '帕克是《策划说》代表发言人；“你喜我做”出自早期策划发言后转为反讽；“魔方我替身呢”则是按不出替身时的灵魂呐喊。'
    },
    {
      term: '卡卡西我们上 / 代抽圆梦 / 骚话解说',
      source: '秋风、乌鸦、FJ、小豪、静静、十四、拔皇',
      category: '策划与赛事',
      meaning: '汇聚了元老主播秋风的卡卡西梗、乌鸦代抽痛苦面具、FJ 极速骚话解说、小豪/十四/静静/拔皇等职业天花板名梗。'
    }
  ];

  return {
    PACKS: PACKS,
    NINJA_PREFIXES: NINJA_PREFIXES,
    PATTERNS: PATTERNS,
    PRESETS: PRESETS,
    RANKS: RANKS,
    COMMENTARIES: COMMENTARIES,
    GLOSSARY: GLOSSARY
  };
});
