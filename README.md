# 参同 · Cantong

典出《周易参同契》「三家相参而同」。项目把纯八字、西洋星盘、紫微斗数放进同一套盲测与对账流程，用 `A -> A + B` 反惯性模型做自我拆解，配套全 MIT、零编译的 TypeScript 排盘底座与按需知识库。

[English](./README.en.md) · [6 步上手指南](./framework/05-newbie-6-step-guide.md) · [方法论手册](./framework/00-epistemic-boundary.md) · [三体系知识库](./knowledge/README.md) · [Steve Jobs 完整样例](./examples/steve-jobs-1955/README.md) · [网页端提示词包](./prompts/web-zero-code-pack.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node >= 20](https://img.shields.io/badge/Node-%3E%3D20-339933.svg)](https://nodejs.org/)
[![Pure TypeScript MIT](https://img.shields.io/badge/Stack-TypeScript%20(MIT)-3178C6.svg)](./package.json)

## 为什么直接让 AI 解盘容易失真

把出生时间发到平时聊过天的 AI 窗口里，模型通常能给出一份读起来很准的报告。这种准感多半来自三个环节的叠加：每颗星和每个十神都有五到十种传统词义，总能挑出贴合的说法；模型能从历史对话或账号记忆里读到你的职业、关系和近期困扰，顺着已知答案倒推盘面；如果把八字、星盘、紫微塞进同一个对话框一起解，模型还会在三套体系之间互相借词，拼出看似一致的共振。

GitHub 上已有不少成熟的排盘库和 AI 算命工具。《参同》把重点放在验证体系本身，代码只负责算出确定性数据、切开上下文并暴露冲突，让整个拆解过程可查证、可打脸，最后退出玄学语言回到日常规则。

## 核心设计：三重交叉验证与 A -> A + B 模型

先交代清楚口径。传统术语里只有八字讲「喜用神」，把喜用神（制衡过满能量）与进化占星的南北交轴线、紫微的主干外围分布打通，是借《道德经》「反者道之动，弱者道之用」搭起来的现代跨界自省模型，属于待验证的假设，不冒充古典原教旨。

![参同三重交叉验证架构图](./assets/architecture-zh.svg)

整套流程按三层隔离依次推进，每层各有独立文档：

**第一重：盘内验真**（[02 号手册](./framework/02-intra-chart-verification.md)），不拿单个太阳星座、日主或命宫主星下结论。八字核对精确节气、暗合、空亡与刑冲合害穿；星盘核对昼夜盘（Sect）、Placidus 与 Whole Sign 双宫制换宫、定位星树、互容、空相行星，以及严格与宽松两套容许度下的格局成立情况；紫微核对 `timeIndex` 边界与主干四宫、外围八宫的资源分布。具体领域统一按四步展开：理想底色、实际结构、盲区陷阱、盘内解药。

**第二重：三家背靠背参同**（[03 号手册](./framework/03-cross-system-cantong.md)），CLI 用 `--split` 生成三份互不包含彼此字段的 JSON 切片。三路推演在独立上下文里各自完稿，且各自只按命中项查阅对应目录的知识库。第四个合议视角只负责比对共识与记录冲突，不许回头修改前三份原稿，也不许对 180 度唱反调的年份做圆话调和。

**第三重：盘外现实对账与退场**（[04 号手册](./framework/04-anti-overfitting-harness.md)），用盲测时未给模型看过的真实记录回测，单独列出明确打脸的条目并修正权重。未来关键时间窗提前写死命中与打脸标准，到期先填事实再打分。通过校准的结论最后剥离全部命理术语，转写成财务、关系和工作协作的日常规则卡。

## 6 步上手

![参同 6 步通关路径](./assets/six-steps-zh.svg)

首次使用按上面的顺序推进即可，每步附带 3 道现实核对题，完整操作说明见 [05-newbie-6-step-guide.md](./framework/05-newbie-6-step-guide.md)。仓库支持两种跑法：

### 用 AI Agent 跑（Claude Code / Antigravity / Codex / Cursor）

```bash
git clone https://github.com/AsterZephyr/cantong.git
cd cantong
npm install
npm run build
```

把 `skills/cantong/` 接入你的 Agent 技能目录，或直接让 Agent 读取 [SKILL.md](./skills/cantong/SKILL.md)，告诉它按 `cantong` 流程走 6 步拆解。Agent 会先确认出生时间精确度，调 CLI 把产物写进被 `.gitignore` 屏蔽的 `workspace/<profile>/`，并行拉起 3 个干净子 Agent 做背靠背盲断，每走完一步暂停核对。

### 用网页端模型零代码跑（ChatGPT / Claude / Gemini）

本地有 Node 时，先跑一次 CLI 导出三份隔离切片：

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

然后打开 4 个独立的**临时对话或无痕对话（关闭账号记忆）**，按顺序复制 [web-zero-code-pack.md](./prompts/web-zero-code-pack.md) 里的 4 段提示词执行。个人排盘与复盘文件请全部留在 `workspace/` 下，提交 PR 或对外分享前可跑 `npm run privacy-check` 确认没有误带入本地路径或私有文件。

## 出生时间置信度自动降级

拿模糊估算的时间硬排星盘十二宫，上升点偏差几度就会改写整套飞星。入口闸门按时间可靠度自动裁剪启用范围：

| 档位 | 时间精确度 | 八字 | 西洋星盘 | 紫微斗数 |
| :--- | :--- | :--- | :--- | :--- |
| `Tier A` | 明确到 ±15 分钟内（如出生证明） | 完整四柱与大运流年 | 全盘开启，附 ±30 分钟换座扫描 | 完整十二宫与大限 |
| `Tier B` | 仅知两小时时辰 | 完整四柱与大运流年 | 降级为无宫位模式（关闭飞星与小限） | 完整十二宫与大限 |
| `Tier C` | 不知出生时辰（省略 `--time` 自动触发） | 仅前三柱 | 降级为无宫位模式 | 关闭 |

CLI 内置约 35 个中英文常用城市经纬度、真太阳时与跨时辰边界提醒，以及 **1986-1991 中国大陆夏令时** 官方窗口核查。

## 星历精度与测试验证

底层只依赖三个 MIT 包：`tyme4ts`、`iztro`、`astronomy-engine`，不需要 Python 环境或 `pyswisseph` 的 C 源码编译，也没有 AGPL 许可传染问题。

以 Astro-Databank 公证记录 **Steve Jobs（1955-02-24 19:15 -08:00，旧金山，Rodden AA）** 为基准，对照 Swiss Ephemeris 数值的结果如下：

| 天体 / 轴点 | `cantong` 实算 | Swiss Ephemeris 基准 | 绝对误差 |
| :--- | :--- | :--- | :--- |
| 太阳 / 月亮 | `335.748°` / `7.748°` | `335.750°` / `7.750°` | `0.002°` |
| 水星（逆）/ 金星 | `314.361°` / `291.172°` | `314.367°` / `291.167°` | `0.006°` / `0.005°` |
| 火星 / 木星（逆）/ 土星 | `29.090°` / `110.507°` / `231.163°` | `29.083°` / `110.500°` / `231.167°` | `≤ 0.007°` |
| 上升点 ASC / 天顶 MC | `172.291°` / `81.315°` | `172.283°` / `81.317°` | `0.008°` / `0.002°` |

运行全量测试（涵盖上述基准、J2000 太阳位置、2024 立春精确到秒换年柱、1986-1991 夏令时、全 24 小时 `timeIndex` 映射、硬冲突检测与切片零串味校验）：

```bash
npm test            # 4 个套件 / 13 项测试全部通过
npm run privacy-check
```

完整的 6 步示范见 [examples/steve-jobs-1955/](./examples/steve-jobs-1955/README.md)。文档开头已注明历史名人不能替代真正的未知样本盲测，并在回测表里保留了 3 条明确打脸修正项。

## 仓库结构

```text
cantong/
├── assets/             # README 与文档使用的 SVG 架构图和流程图
├── framework/          # 6 篇体系正文（边界、A->A+B、盘内、参同、盲测、6 步指南）
├── knowledge/          # 10 份按需结构化知识库（原创 MIT + 1912 年前公版典籍口径）
│   ├── bazi/           #   十神暗合空亡词典、子平格局与十干×十二月令调候表、神煞与 A+B 映射
│   ├── astro/          #   行星尊贵与昼夜盘、双口径容许度规范、南北交 12 轴线 A+B 映射
│   └── ziwei/          #   十四主星词典、十干四化流派分歧与格局破格条件、主干外围 A+B 映射
├── skills/cantong/     # Agent Skill、三路隔离提示词、反巴纳姆审稿规则、4 套空白模板
├── prompts/            # 网页端 4 段复制即用提示词包
├── examples/           # 公证历史人物端到端样例（Steve Jobs，1955，零私人数据）
├── src/                # TypeScript CLI、输入闸门、三体系引擎与硬冲突检测器
├── tests/              # 精度基准与边界/隔离单元测试（node:test）
├── scripts/            # 隐私自检脚本（privacy-check.sh）
└── .github/            # 贡献指南、Discussions 分区建议与 Issue 模板
```

## 交流与免责声明

欢迎在 Issues 或 Discussions 分享脱敏后的盲测打脸复盘和流年冲突打卡（模板在 `.github/ISSUE_TEMPLATE/`，分区建议见 [DISCUSSIONS.md](./.github/DISCUSSIONS.md)）。分享前请去掉真实姓名和完整出生时间。

仓库代码、框架文档与知识库均按 **MIT 协议** 开源，传统典籍参考仅取自 1912 年前公共领域文献，不包含受限现代注疏或任何私人数据。所有推演结果仅作自我观察与决策复盘的参考假设，不能用于医疗诊断、极端投资决策，也不能替代专业心理与法律支持。
