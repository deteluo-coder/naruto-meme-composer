<div align="center">

# 火影玩家字词组成器

**摸头村抽象造词秘卷 · 决斗场公屏防词穷神器**

[![在线直接玩](https://img.shields.io/badge/立即在线玩-GitHub%20Pages-b8291e?style=for-the-badge)](https://deteluo-coder.github.io/naruto-meme-composer/)
[![零依赖](https://img.shields.io/badge/运行依赖-零依赖%20双击即玩-c85a17?style=for-the-badge)](#方式二离线下载双击即玩不需要装任何环境)
[![License](https://img.shields.io/badge/License-MIT-1b4f6e?style=for-the-badge)](./LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/deteluo-coder/naruto-meme-composer?style=for-the-badge&color=ebb05b)](https://github.com/deteluo-coder/naruto-meme-composer/stargazers)

<h3>👉 <a href="https://deteluo-coder.github.io/naruto-meme-composer/">点这里直接在线开玩（手机 / 电脑免安装）</a> 👈</h3>

*“决斗场又被摸头？骂人词穷憋到红温？空格一键结印，汗流浃背了吧老弟！”*

</div>

---

## 界面实拍（木叶和纸 × 月读暗黑双主题）

| 木叶和纸 · 卷轴亮色模式 | 月读写轮 · 暗黑暴走模式 |
| :---: | :---: |
| ![木叶和纸卷轴模式](./assets/preview-light.png) | ![月读写轮暗黑模式](./assets/preview-dark.png) |

---

## 快速上手（3 种方式，按需任选）

### 方式一：直接在线玩（最推荐 · 0 秒免安装）

不用下载任何文件，电脑或手机浏览器直接打开就能玩：

- **在线地址**：https://deteluo-coder.github.io/naruto-meme-composer/
- **小技巧**：电脑端直接按键盘 **空格键（`Space`）** 可无限快速结印出词，点击任意词语即可一键复制！

---

### 方式二：离线下载双击即玩（不需要装任何环境）

适合完全不懂编程的火影玩家离线收藏：

1. 点击本页面右上角的绿色 **`<> Code`** 按钮 → 选择 **`Download ZIP`** 下载压缩包；
2. 解压到任意文件夹；
3. **Windows 用户**直接双击 **`start-web.bat`**（或直接双击 **`index.html`**）；**macOS / Linux 用户**双击 **`index.html`** 或运行 `./start.sh` 即可离线畅玩！

---

### 方式三：程序员 / 终端玩家（命令行一行体验）

电脑已安装 Node.js 18+ 时，可以直接在终端体验命令行版：

```bash
# 免克隆，一行命令直接进入终端交互抽词模式（按回车连抽，1-4 切换模式）
npx github:deteluo-coder/naruto-meme-composer --interactive
```

或者克隆到本地游玩与二次开发：

```bash
git clone https://github.com/deteluo-coder/naruto-meme-composer.git
cd naruto-meme-composer

# 交互式无限结印抽词（Windows 也可直接双击 start-cli.bat）
npm run cli:play

# 单次生成指定模式
node cli.js --mode original          # 原图原味模式（默认 4 个词）
node cli.js --mode coke --count 6    # Coke 红温直播间模式生成 6 个词
node cli.js --mode chaos --json      # 六道混沌模式输出 JSON
node cli.js --pattern "{P}AB是个啥CC" # 自定义句式即时测试

# 运行全部单元测试
npm test
```

---

## 核心玩法与特色

- **100% 还原原图经典字库**：
  - 完整内嵌 **27 个核心单字**：`雷、霆、痞、绷、乐、咪、塞、蛋、猪、炸、阴、爆、刚、球、大、骚、裂、爽、狂、蒸、尿、猖、闹、麻、鬼、飞、嫩`。
  - 完整内嵌 **10 个常用组合**：`猪咪、阴间、骚刚、雷霆、老弟、闹麻、舒嫩、炸绷、炸刚、破解`。
  - 默认生成 **4 个词语**，精准支持 `AB`、`ABC`、`ABCCD`（严格约束中间两位 `CC` 叠字规律）、`AB是个啥CD` 四大结构。
- **常用组合防复读冷却池**：
  - 支持自由调节常用组合掺入率（默认 `28%`，可调至 `0%` 纯血随机），结合批内限流与跨轮冷却队列，既出老梗又绝不失创意。
- **火影主播 & 摸头村恶搞扩展词库**：
  - 融合 Coke（我嘞个骚刚、汗流浃背了吧老弟、阿玛忒拉斯、小猫老弟）、世一水（纯度宝典）、拖更云（破羁绊火）、秋风、FJ、乌鸦、小豪、十四、拔皇及策划帕克 / 摸头村决斗场黑话。
- **4 套一键切换风格预设**：

| 预设模式 | 特点说明 |
| :--- | :--- |
| **原图原味模式** | 严格锁定原图 27 字 + 10 常用梗 + 4 种核心格式 |
| **Coke 红温直播间** | 加入主播热梗与「我嘞个AB」「汗流浃背了吧AB」「AB，你这CD闹麻了」等经典红温体 |
| **摸头村决斗场** | 融合决斗场排位黑话与「魔方我AB呢」「开局顶AB，反手接CD」等实战解说体 |
| **六道终极混沌** | 全词库 + 全句式 + 秽土 / 须佐 / 六道 / 百豪 / 忍战等高招忍者前缀大乱炖 |

- **高节目效果实用工具**：
  - **摸头战报图导出**：纯前端 Canvas 一键生成高清木叶卷轴风 PNG 分享海报，发群整活超方便。
  - **整活语音朗读**：内置「阿玛忒拉斯磁性慢腔」「FJ 极速骚话解说」等声线参数（点击卡片「朗读」手动触发）。
  - **字库与句式工坊**：点选开关任意单字/熟梗、自由追加自定义字词和自定义格式（支持 `A-Z` 叠字槽位和 `{P}` 忍者前缀），支持 JSON 导入导出与本地自动保存。
  - **圣经收藏夹 & 主播梗百科**：遇到爆笑神词一键收藏进《摸头村圣经》，附带主播梗出处速查弹窗。

---

## 目录结构

```text
naruto-meme-composer/
├── index.html          # 网页版主入口（双击直接打开）
├── start-web.bat       # Windows 一键打开网页版
├── start-cli.bat       # Windows 一键启动终端交互版
├── start.sh            # macOS / Linux 一键打开网页版
├── cli.js              # Node.js 命令行版本（支持 -i 交互模式）
├── package.json        # 脚本配置与元信息（零外部依赖）
├── assets/             # README 双主题预览图
├── src/
│   ├── lexicon.js      # 原图字库 + 火影主播扩展词包 + 梗百科数据
│   ├── composer.js     # 随机造词、叠字约束与常用组合防复读核心引擎
│   ├── poster.js       # 本地 Canvas 摸头战报 PNG 海报生成器
│   ├── app.js          # 页面交互、语音朗读与 localStorage 持久化
│   └── styles.css      # 现代 CSS 分层架构（木叶和纸 / 月读暗黑双主题）
└── tests/
    └── composer.test.js # Node 原生单元测试（6 项核心用例）
```

---

## 欢迎投稿新梗 / PR 贡献

觉得还缺某位火影主播的灵魂口头禅？欢迎直接提 Issue 或 PR！
核心词库全部集中在 [`src/lexicon.js`](./src/lexicon.js) 中，只需在对应词包的 `chars`、`combos` 或 `PATTERNS` 里追加条目，再跑一遍 `npm test` 确认通过即可。

如果这个项目把你逗乐了，别忘了点一下右上角的 **⭐ Star** 帮它早日突破 0 星大关！

---

## 免责声明

本项目纯属《火影忍者》手游玩家社区娱乐整活与开源技术练习作品，词库内容均源自公开网络玩梗文化，与游戏官方及各位主播本人无直接关联。
