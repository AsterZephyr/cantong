<div align="center">
<img src="assets/logo.svg" alt="参同" width="84" height="84">

# 参同

**八字、星盘、紫微，各算各的，再对着现实打分。**

排盘交给代码，盲断交给隔离窗口，打脸交给真实记录。

[![License: MIT](https://img.shields.io/badge/license-MIT-b5651d?style=flat-square)](./LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-5c6b4a?style=flat-square)](https://nodejs.org/)
[![Three systems](https://img.shields.io/badge/systems-BaZi%20%C3%97%20Astro%20%C3%97%20Ziwei-8a6a4f?style=flat-square)](./package.json)

**中文** | [English](./README.en.md)

[30 秒开始](#30-秒直接开始不懂代码不懂命理也能用) · [6 步上手指南](./framework/05-newbie-6-step-guide.md) · [边界与方法论](./framework/00-epistemic-boundary.md) · [三体系知识库](./knowledge/README.md) · [乔布斯样板间](./examples/steve-jobs-1955/README.md) · [零代码聊天引导](./prompts/chat-guide-zero-code.md)
</div>

---

## 30 秒直接开始（不懂代码、不懂命理也能用）

**方式一（推荐）：一行命令装进你常用的 AI 工具**

电脑上装有 Node.js 20 或更新版本就行，不用克隆仓库，也不用手动复制文件夹：

```bash
npx github:AsterZephyr/cantong skill install
```

默认装到 `~/.agents/skills/cantong`，知识库一起打包进去。用 Claude Code、Cursor 或 Codex 的，在后面加 `--target claude`、`--target cursor`、`--target codex`，或者 `--target all` 一次装齐；`skill status` 查看装在哪，`skill uninstall` 卸载。发布到 npm 之后，`npx cantong skill install` 同样可用。也可以用通用技能管理器 `npx skills add AsterZephyr/cantong`，这种方式只装技能文件，知识库由 AI 首次使用时自动定位。

装好后打开你的 AI，说一句：

> 用参同帮我看看。先拿我过去的大事印证，全程说人话，需要跑的命令你自己在后台跑。

**方式二：拉下仓库，用 AI 或 IDE 直接打开**

```bash
git clone https://github.com/AsterZephyr/cantong.git
```

用 Claude Code、Cursor、Trae、Antigravity、Codex、Windsurf 等任意一个打开这个文件夹，直接发：

> 按这个仓库的指引，一步步带我算一下，先拿我的过去大事印证，全程说人话，需要跑的命令你自己在后台跑。

根目录的 [AGENTS.md](./AGENTS.md) 和 [CLAUDE.md](./CLAUDE.md) 会让 AI 自动接管：装依赖、排盘、分三路盲断都在后台完成，你只需要回答几个家常问题。

**方式三：只有手机上的豆包、DeepSeek、Kimi 或 ChatGPT**

把 [零代码聊天引导提示词](./prompts/chat-guide-zero-code.md) 整段复制进一个新对话就能开始，不碰命令行，也不用处理 JSON。聊天窗口跑不了排盘程序，节气和真太阳时可能有误差，提示词会让 AI 先把这一点说清楚。

**AI 会怎么带你走**

1. 问你生日是阳历还是农历、出生时间大概有多准、在哪个城市出生。每次只问一两句，不让你填参数。
2. 在后台排盘，让八字、星盘、紫微三路各看各的，谁也看不到另外两家，也看不到你的任何经历。
3. 先猜你过去的 3 到 5 个转折年份让你打分，再请你补几件真实的大事逐条对账，对不上的如实记下。
4. 对完过去，从 6 个常见话题里挑一个聊：工作与转行、搞钱与防坑、感情与关系、精力与拖延、未来 2 到 3 年节奏、全面体检。
5. 最后只留几条不带算命词的日常小规矩，和几个以后能回头打分的时间点。

下面是方法论和技术细节，想深究再往下看。

## 为什么会有这个仓库

把出生时间贴进平时聊天的 AI 窗口，多半能收到一份读起来很准的报告。准的原因并不神秘：一颗星、一个十神本来就有好几种传统说法，总有一句对得上；窗口里留着你的职业、关系和近况，模型会顺着答案倒推盘面；三套体系再塞进同一个对话，术语互相借，最后拼出一种听上去很和谐的共识。

《参同》反过来做。三套系统先各自算清楚，再背靠背各说各话，最后拿没给模型看过的真实经历打分。代码只干一件事：把确定性的数据算准，把三份盘切干净，把冲突摆到桌面上。

## 三套体系，各算各的

| 体系 | 算出来的东西 | 这一路回答什么 | 配套知识库 |
| :--- | :--- | :--- | :--- |
| **八字** | 四柱、藏干、暗合、空亡、刑冲合害穿，节气精确到秒，大运与流年 | 天干地支的旺衰，月令给的气候 | [`knowledge/bazi/`](./knowledge/bazi/) |
| **西洋星盘** | 行星与轴点度数、Placidus 与 Whole Sign 双宫制、昼夜盘、定位星、互容、空相、两套容许度 | 行星结构，人际与舞台的分工 | [`knowledge/astro/`](./knowledge/astro/) |
| **紫微斗数** | 十二宫、十四主星与辅星、四化、大限流年、主干四宫与外围八宫 | 宫位分布，人生阶段的换挡 | [`knowledge/ziwei/`](./knowledge/ziwei/) |

知识库按需查行，不整库灌入。每个体系只翻自己那一本，避免术语串味。

## A -> A + B：先把惯性看清楚

传统术语里只有八字讲「喜用神」。把喜用神（制衡过满能量的那一行）、进化占星的南北交轴线、紫微的主干与外围分布放到一起看，是借《道德经》「反者道之动，弱者道之用」搭起来的现代跨界模型，属于待验证的假设，不冒充古书原话。

说得直白些：默认用得最顺的那套习惯叫 A，用来拉住它的补丁叫 B。盘面只负责指出 A 和 B 大致长什么样，B 该不该加、加多少，得用现实记录来定。

- 八字：喜用神指向制衡过满能量的那一行，是 B 的候选方向。
- 星盘：南北交轴线指向从旧习惯走向新出口的路。
- 紫微：主干四宫与外围八宫的资源分布，提示该补哪一类支持。

## 三层隔离

![参同三重交叉验证架构图](./assets/architecture-zh.svg)

图从上到下就是三次隔离：算数、盲断、对账。每一层都有独立文档，没有一步靠模型自由发挥。

**第一层 盘内验真**（[02 号手册](./framework/02-intra-chart-verification.md)），不拿单个太阳星座、日主或命宫主星下结论。八字对节气、暗合、空亡与刑冲合害穿；星盘对昼夜盘、双宫制换宫、定位星树、互容、空相行星与两套容许度；紫微对 `timeIndex` 边界和主干外围的资源分布。

**第二层 三家背靠背**（[03 号手册](./framework/03-cross-system-cantong.md)），`--split` 把三份盘切成互不包含对方字段的 JSON。三路推演各在独立上下文里写完，各自只翻自己那本知识库。第四个视角只比对共识、记录冲突，不改前三份原稿，也不给唱反调的年份圆话。

**第三层 盘外对账与退场**（[04 号手册](./framework/04-anti-overfitting-harness.md)），拿盲测时没给模型看过的记录回测，打脸项单独列出来并修正权重。未来的时间窗先写死命中与打脸标准，到期先填事实再打分。通过校准的结论剥掉全部术语，落成财务、关系和工作协作的日常规则。

## 先看一段真实输出

```bash
node dist/src/cli.js chart \
  --date 1955-02-24 --time 19:15 --tz -08:00 \
  --city "San Francisco" --gender male --confidence A \
  --years 1976-2011 --split --out workspace/jobs-demo
```

```text
参同 cantong · 三重交叉验证
输入  1955-02-24 19:15 (-08:00) San Francisco 37.7749, -122.4194 男 A档
闸门  八字 full · 星盘 full · 紫微 full
八字  乙未 戊寅 丙辰 戊戌 · 日主 丙 · 强度 偏弱 · 气候 暖
星盘  太阳 5°45' Pisces (第6宫) · 月亮 7°45' Aries (第7宫) · 上升 22°17' Virgo · 天顶 21°19' Gemini
紫微  命宫 巳 · 身宫 丑 · 五行局 金四局 · 吉星 2 煞星 2
冲突  3 项
  [低] 八字与紫微「命宫」同落 巳，但计算公式不同
  [高] 月柱历法分歧：八字节气月 戊寅 vs 紫微农历月 己卯
  [中] 大运与大限换挡存在时间差（最大偏差 3 年）
提示
  True solar time 18:52 crosses a 时辰 boundary relative to civil time 19:15 (offset -23.32 min); verify the hour pillar.
```

这是乔布斯（Astro-Databank，Rodden AA）跑了 6 步之后的实际画面。有三处特别反直觉：

- 紫微疾厄宫是「天机庙化禄 + 文昌 + 天魁」，按词典直读像健康顺遂；他在 2003 年确诊胰腺神经内分泌肿瘤，2011 年病逝，56 岁，正走在这个大限里。化禄落在疾厄宫，从来不等于长寿。
- 命宫「廉贞陷、贪狼陷」，古籍常断成贪欢、漂泊；现实里的他穿黑套头衫、练禅修、把产品线砍到只剩几条。
- 钟表时间 19:15 是戌时，旧金山真太阳时 18:52 却落在酉时，跨过时辰线。同一个出生时间，八字节气月是戊寅，紫微农历月是己卯，两边月柱本就不一致。这不是 bug，是历法口径不同，各记各的账。

完整样板间在 [examples/steve-jobs-1955/](./examples/steve-jobs-1955/README.md)，打脸修正表也一并留在里面。历史名人不算真正的零泄露盲测，文档开头写得很清楚。

## 6 步上手

![参同 6 步通关路径](./assets/six-steps-zh.svg)

六步是：建档体检、背靠背盲断、盘内验真、三家参同、现实打脸、退场落地。每步做完停下来，回答 3 道现实核对题，别让 AI 一口气刷几千字。完整操作见 [05 号指南](./framework/05-newbie-6-step-guide.md)。

对话版的 [SKILL.md](./skills/cantong/SKILL.md) 把这 6 步折成 5 轮聊天：建档、后台排盘与盲断、过去大事印证、话题菜单、白话落地。方法论不变，只是先拿过去对答案，再谈现在和未来。

### 让 Agent 带你走

```bash
git clone https://github.com/AsterZephyr/cantong.git
cd cantong
npm install          # prepare 脚本会自动构建 dist/
```

在仓库里打开任意 AI 工具，[AGENTS.md](./AGENTS.md) 会让它自动加载 [SKILL.md](./skills/cantong/SKILL.md)；不在仓库里时，用上面的 `npx github:AsterZephyr/cantong skill install` 把技能装进工具的技能目录。Agent 会先核对出生时间的可靠程度，调 CLI 把产物写进 `workspace/<profile>/`（已在 `.gitignore` 里），再拉起三个干净的子 Agent 背靠背盲断，每完成一步暂停等你核对。

### 网页端零代码

本地有 Node 时，先跑一次 CLI，把三份隔离切片导出来：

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

农历生日把 `--date` 换成农历日期并加 `--lunar`，闰月再加 `--leap-month`，例如 `--date 1995-07-25 --lunar` 会按农历乙亥年七月廿五换算成公历 1995-08-20 再排盘。

然后开 4 个独立的临时对话或无痕窗口，关掉账号记忆，按顺序粘贴 [web-zero-code-pack.md](./prompts/web-zero-code-pack.md) 里的 4 段提示词。个人排盘和复盘文件全部留在 `workspace/` 下，对外分享前跑一次 `npm run privacy-check`。完全不想碰命令行的话，用 [chat-guide-zero-code.md](./prompts/chat-guide-zero-code.md)。

### 也可以直接这样跟 AI 说

> 按参同的 6 步带我做一次三盘互验。出生信息：1995-08-20 14:30，北京，女，时间来自出生证明，A 档。先调 CLI 出切片，再分三路盲断，每完成一步停下来等我核对。

不熟悉这些说法也没关系，只说「用参同帮我看看，先拿我过去的大事印证，全程说人话」就够了，AI 会一句句问你。

## 出生时间不确定也能用

拿模糊的时间硬排十二宫，上升点差几度，整套结论就换了。入口会按时间的可靠程度自动收窄范围：

| 档位 | 时间精确度 | 八字 | 西洋星盘 | 紫微斗数 |
| :--- | :--- | :--- | :--- | :--- |
| `Tier A` | 明确到 ±15 分钟内，如出生证明 | 完整四柱与大运流年 | 全盘开启，附 ±30 分钟换座扫描 | 完整十二宫与大限 |
| `Tier B` | 只知道两小时时辰 | 完整四柱与大运流年 | 降级为无宫位模式，关闭飞星与小限 | 完整十二宫与大限 |
| `Tier C` | 不知道出生时辰，省略 `--time` 自动触发 | 仅前三柱 | 降级为无宫位模式 | 关闭 |

CLI 内置全国 333 个地级行政区与 4 个直辖市的经纬度（含自治州、地区、盟），外加港澳台主要城市和常用海外城市，共 330 多个中国地点。「绵阳」「绵阳市」「四川绵阳」「四川省绵阳市」「大理白族自治州」都能认，拼音不分大小写，同名城市（比如福州和抚州的拼音都是 fuzhou）会请你补上省份，不瞎猜。农历生日用 `--lunar`，闰月加 `--leap-month`，由 `tyme4ts` 历表换算成公历，不存在的闰月或日期会直接报错。CLI 还会提示真太阳时偏移和跨时辰风险，并核查 1986 至 1991 年中国大陆夏令时的官方窗口。

## 精度与测试

底层只依赖三个 MIT 包：`tyme4ts`、`iztro`、`astronomy-engine`。不需要 Python 环境，不用编译 `pyswisseph` 的 C 源码，也没有 AGPL 许可传染的问题。

以乔布斯这份公证记录为基准，对照 Swiss Ephemeris 的实算误差：

| 天体 / 轴点 | `cantong` 实算 | Swiss Ephemeris 基准 | 绝对误差 |
| :--- | :--- | :--- | :--- |
| 太阳 / 月亮 | `335.748°` / `7.748°` | `335.750°` / `7.750°` | `0.002°` |
| 水星（逆）/ 金星 | `314.361°` / `291.172°` | `314.367°` / `291.167°` | `0.006°` / `0.005°` |
| 火星 / 木星（逆）/ 土星 | `29.090°` / `110.507°` / `231.163°` | `29.083°` / `110.500°` / `231.167°` | `≤ 0.007°` |
| 上升点 ASC / 天顶 MC | `172.291°` / `81.315°` | `172.283°` / `81.317°` | `0.008°` / `0.002°` |

```bash
npm test              # 31 项测试全部通过
npm run privacy-check
```

测试覆盖这份基准、J2000 太阳位置、2024 立春换年柱、1986 至 1991 年夏令时、24 小时 `timeIndex` 映射、硬冲突检测与切片隔离，以及地级市解析、农历与闰月换算、技能安装与卸载的安全检查。

## 仓库结构

```text
cantong/
├── AGENTS.md           # 任何 AI 工具打开仓库时的自动接管说明
├── CLAUDE.md           # Claude Code 入口，引用 AGENTS.md
├── assets/             # logo、中英文架构图与 6 步路径图（SVG）
├── framework/          # 6 篇方法论正文，从边界声明到 6 步指南
├── knowledge/          # 三体系按需知识库，每个体系 3 份
│   ├── bazi/           #   十神、暗合、空亡、调候、神煞与 A+B 映射
│   ├── astro/          #   尊贵与昼夜盘、容许度规范、南北交 12 轴线
│   └── ziwei/          #   十四主星、四化流派、主干外围 A+B 映射
├── skills/cantong/     # 对话版 Agent Skill、三路盲断提示词、反巴纳姆规则、4 份模板
├── prompts/            # 零代码聊天引导，以及网页端 4 窗口提示词
├── examples/           # 乔布斯端到端样板间，公开档案，无私人数据
├── src/                # TypeScript 排盘 CLI、三体系引擎、冲突检测、城市表、农历换算、技能安装器
├── tests/              # 精度基准与边界测试（node:test）
├── scripts/            # 隐私自检脚本
└── .github/            # 贡献指南与 Issue 模板
```

## 交流与免责

欢迎在 Issues 或 Discussions 分享脱敏后的盲测复盘和流年冲突打卡，模板在 `.github/ISSUE_TEMPLATE/`，分区建议见 [DISCUSSIONS.md](./.github/DISCUSSIONS.md)。分享前请去掉真实姓名和完整出生时间。

命盘给的是结构假设，不是既定命运。三套体系说得一致，只说明三套规则恰好收束到同一方向，不构成科学证明；说得不一致，也不用圆回来，冲突本身就暴露了每套规则的盲区。若盘面里的「凶星」「化忌」「冲克」已经让你持续焦虑，先停下来，回到现实里的支持系统。这个仓库不用于医疗与心理诊断，也不替代专业意见。

代码、文档与知识库均以 **MIT 协议** 开源，传统典籍参考只取 1912 年前进入公版的内容。
