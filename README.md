# 参同 · Cantong

> **典出《周易参同契》「三家相参而同」。全网都在用 AI 算命，这里只做三盘参验。**
>
> 一套面向理性探索者与 AI 时代的 **纯八字 × 西洋星盘 × 紫微斗数** 三重交叉验证、**`A -> A + B` 反惯性升级**与**防 AI 过拟合盲测框架**（附零编译、全 MIT 的 TypeScript 排盘与冲突审计底座）。

[English Overview](./README.en.md) · [6 步新手通关地图](./framework/05-newbie-6-step-guide.md) · [完整方法论手册](./framework/00-epistemic-boundary.md) · [三体系知识库](./knowledge/README.md) · [端到端样板间 (Steve Jobs)](./examples/steve-jobs-1955/README.md) · [零代码网页提示词包](./prompts/web-zero-code-pack.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node >= 20](https://img.shields.io/badge/Node-%3E%3D20-339933.svg)](https://nodejs.org/)
[![Zero C-Compile](https://img.shields.io/badge/Stack-Pure%20TypeScript%20(MIT)-3178C6.svg)](./package.json)

---

## 为什么要写《参同》

把出生时间丢进日常聊过天的 AI 窗口算命，几乎必然得到一份「精准到发麻」的好评报告。原因很简单：

1. **符号自由度太高**：每颗星、每个十神都有 5 到 10 个词义，想圆总能圆上。
2. **上下文标签泄露**：AI 早已从历史对话或 Memory 里读到了你的职业、感情困扰和近期压力，顺着答案倒推盘面。
3. **跨体系串味**：把八字、星盘、紫微塞进同一个对话框一起解，大模型会自动互相抄答案，伪造出「三盘神准共振」的假象。

GitHub 上已经有很多优秀的排盘库与赛博算命外壳。《参同》把**体系**放在首位，把技术退回到底座，只解决一件事：**如何把三套互相独立的符号语言，变成一场可审计、可打脸、最终能退回现实生活的自我解构实验。**

---

## 核心架构：1 个命题 × 3 重交叉验证

先坦诚声明口径：把八字「喜用神（制衡过满能量）」与现代进化占星「南北交点轴线」、紫微「主干与外围制衡」打通，**并非古典原教旨术语**，而是借《道德经》「反者道之动，弱者道之用」建立的现代跨界自省模型。正因为它是跨界假设，必须接受三重交叉验证：

```text
               [ 输入闸门: Tier A / B / C 自动降级 + 中国夏令时 + 真太阳时 ]
                                           |
                    +----------------------+----------------------+
                    v                      v                      v
           slices/bazi.json       slices/astro.json      slices/ziwei.json
           (tyme4ts 秒级节气)     (astronomy-engine)     (iztro 安全 timeIndex)
                    |                      |                      |
                    v                      v                      v
          [ Pass 1A 独立盲断 ]    [ Pass 1B 独立盲断 ]   [ Pass 1C 独立盲断 ]
          仅查 knowledge/bazi/    仅查 knowledge/astro/  仅查 knowledge/ziwei/
          (互不可见 · 零背景)     (互不可见 · 零背景)     (互不可见 · 零背景)
                    |                      |                      |
                    +----------------------+----------------------+
                                           v
                  [ Pass 2 三家参同合议 (严禁回改三份盲断原稿) ]
                     /                                     \
                    v                                       v
       《A -> A + B 共振升级地图》                   《公开硬冲突池》
     (旧系统 A -> 接入稀缺补丁 B)               (历法/命宫/换挡/180°唱反调)
                    \                                       /
                     +------------------+------------------+
                                        v
           [ 第三重: 样本外真实记录打脸复盘 + 事前锁定未来可证伪对账表 ]
                                        |
                                        v
                  [ 退出机制: 剥离全部玄学词汇 -> 现实个人 OS 规则卡 ]
```

- **第一重 · 盘内交叉验证**（[详见 02 号手册](./framework/02-intra-chart-verification.md)）：拒绝单点标签。八字查精确节气、暗合、空亡与刑冲合害穿；星盘查昼夜盘（Sect）、Placidus/Whole Sign 双宫制换宫、定位星树与庙旺互容、空相行星、以及严格 vs 宽松双口径格局审计；紫微查 `timeIndex` 校验与主干四宫 vs 外围八宫的「力与功分布」。所有领域强制走完 **四步读宫**（`理想底色 -> 实际结构 -> 盲区陷阱 -> 盘内解药`）。
- **第二重 · 跨体系背靠背参同**（[详见 03 号手册](./framework/03-cross-system-cantong.md)）：CLI 把排盘切成三份互不包含彼此字段的独立 JSON（`--split`），三路在隔离上下文各自交卷，合议阶段只找真共振和揪硬冲突，严禁回改原稿或对 180° 唱反调的年份圆话。
- **第三重 · 盘外现实打脸与退场**（[详见 04 号手册](./framework/04-anti-overfitting-harness.md)）：用盲测时从未给 AI 看过的真实记录做样本外回测，强制单列「明确打脸修正项」；锁定未来关键窗口的命中/打脸标准；最后彻底拆掉玄学脚手架，落回纯现实的财务、关系与协作规则卡。

---

## 新手 6 步通关（两种入口）

不懂任何命理术语也能直接上手。完整图文步骤见 [零基础新手 6 步通关地图](./framework/05-newbie-6-step-guide.md)。

### 入口 A：AI Agent 自动驾驶（推荐，适配 Claude Code / Antigravity / Codex / Cursor）

```bash
git clone https://github.com/AsterZephyr/cantong.git
cd cantong
npm install
npm run build
```

1. 把 `skills/cantong/` 挂载到你的 Agent 技能目录，或直接让 Agent 阅读 `skills/cantong/SKILL.md`。
2. 对 Agent 说：「按 `cantong` 技能帮我走 6 步三体系拆解」。
3. Agent 会引导你确认 **出生时间置信度（Tier A / B / C）**，调用 CLI 把结果写入已被 `.gitignore` 隔离的 `workspace/<profile>/`，拉起 3 个干净子 Agent 背靠背盲断，每步暂停给 3 道现实核对题，最终导出你的个人 OS 规则卡与未来对账表。

### 入口 B：纯网页端零代码（ChatGPT / Claude / Gemini 网页版）

如果本地装了 Node，先跑一条命令生成三份隔离切片：

```bash
node dist/src/cli.js chart \
  --date 1995-08-20 \
  --time 14:30 \
  --tz +08:00 \
  --city Beijing \
  --gender female \
  --confidence A \
  --split \
  --out workspace/my-profile
```

随后打开网页版的 **临时对话 / 无痕对话（务必关闭 Memory）**，按顺序复制 [web-zero-code-pack.md](./prompts/web-zero-code-pack.md) 里的 4 段提示词在 4 个独立窗口执行即可。

> **隐私保护**：个人排盘、盲断草稿与日记复盘一律存放在 `workspace/` 下（已加入 `.gitignore`）。提交 PR 或分享案例前可运行 `npm run privacy-check` 确认无个人跟踪文件与本地绝对路径。

---

## 入口分诊：出生时间置信度自动降级

很多新手不知道精确到分钟的出生时间，直接硬排星盘十二宫会导致全盘飞星失真。`cantong` 在入口自动分诊：

| 档位 | 时间精确度 | 八字 | 西洋星盘 | 紫微斗数 |
| :--- | :--- | :--- | :--- | :--- |
| **`Tier A`** | 明确到 ±15 分钟内（如出生证明） | 完整四柱 + 大运流年 | 全盘开启 + ±30 分上升换座扫描 | 完整十二宫 + 大限 |
| **`Tier B`** | 仅知两小时时辰 | 完整四柱 + 大运流年 | **自动降级无宫位**（禁用飞星与小限） | 完整十二宫 + 大限 |
| **`Tier C`** | 不知出生时辰（省略 `--time` 自动触发） | 仅前三柱 | **自动降级无宫位** | **自动禁用** |

内置约 35 个中英文常用城市经纬度、真太阳时与跨时辰边界提醒，以及 **1986-1991 中国大陆夏令时**官方窗口自动核查。

---

## 实算精度验证（全 MIT、零 C 编译依赖）

底层仅依赖 `tyme4ts`（MIT）、`iztro`（MIT）、`astronomy-engine`（MIT），无需 Python 环境或 `pyswisseph` C 源码编译，也没有 AGPL 传染风险。

在公开公证基准 **Steve Jobs（1955-02-24 19:15 -08:00，旧金山，Rodden Rating AA）** 上与 Astro-Databank（Swiss Ephemeris）逐项对标：

| 天体 / 轴点 | `cantong` 实算 | Swiss Ephemeris 基准 | 绝对误差 |
| :--- | :--- | :--- | :--- |
| 太阳 / 月亮 | `335.748°` / `7.748°` | `335.750°` / `7.750°` | **`0.002°`** |
| 水星（逆）/ 金星 | `314.361°` / `291.172°` | `314.367°` / `291.167°` | **`0.006°` / `0.005°`** |
| 火星 / 木星（逆）/ 土星 | `29.090°` / `110.507°` / `231.163°` | `29.083°` / `110.500°` / `231.167°` | **`≤ 0.007°`** |
| 上升点 ASC / 天顶 MC | `172.291°` / `81.315°` | `172.283°` / `81.317°` | **`0.008°` / `0.002°`** |

同时全部自动化测试（含 J2000 太阳基准、2024 立春精确到秒换年柱、1986-1991 夏令时、全 24 小时 `timeIndex` 映射、硬冲突检测与切片零串味校验）一键运行：

```bash
npm test            # 13/13 tests pass
npm run privacy-check
```

想看一份真实跑完 6 步（且诚实写出 **3 条明确打脸修正项**）的完整示范，直接打开 [examples/steve-jobs-1955/](./examples/steve-jobs-1955/README.md)。

---

## 仓库目录导览

```text
cantong/
├── framework/          # ★ 完整体系正文（00 边界 -> 01 A+B -> 02 盘内 -> 03 参同 -> 04 盲测 -> 05 六步指南）
├── knowledge/          # ★ 三体系按需结构化知识库（原创 MIT + 公版典籍，10 份高密度速查表）
│   ├── bazi/           #   十神/暗合空亡词典、子平格局与十干×十二月令调候表、神煞与 A+B 映射
│   ├── astro/          #   行星尊贵与昼夜盘、双口径容许度规范、南北交 12 轴线 A+B 映射
│   └── ziwei/          #   十四主星词典、十干四化流派对照与格局破格条件、主干外围 A+B 映射
├── skills/cantong/     # ★ 开箱即用 Agent Skill + 三路隔离 Prompt + 反巴纳姆红线 + 四套空白模板
├── prompts/            # ★ 纯网页端零代码 4 段复制即用 Prompt 包
├── examples/           # ★ 公证历史人物端到端样板间（Steve Jobs，1955，零私人数据）
├── src/                # ☆ 确定性 TypeScript CLI、输入闸门、三引擎与硬冲突检测器
├── tests/              # ☆ 精度对标与边界/隔离单元测试（node:test）
├── scripts/            # ☆ 脱敏隐私自检脚本（privacy-check.sh）
└── .github/            # ☆ 贡献指南、Discussions 分区与盲测打脸/硬冲突 Issue 模板
```

---

## 社区共建与免责声明

欢迎在 Issues / Discussions 分享**脱敏后的盲测打脸复盘**与**三盘 180° 唱反调打卡**（模板见 `.github/ISSUE_TEMPLATE/`，分区建议见 [DISCUSSIONS.md](./.github/DISCUSSIONS.md)）。

**版权与边界**：本项目代码、框架文档与结构化知识库均以 **MIT 协议**开源，传统典籍参考仅取自 1912 年前公共领域文献，不含任何受限现代注疏或个人隐私数据。所有命理推演仅作自我观察与决策校准假设，**严禁用于医疗诊断、极端投资决策或替代专业心理与法律支持**。
