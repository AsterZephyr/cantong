---
name: cantong
description: "参同 (Cantong)：引导用户分 6 步完成纯八字 × 西洋星盘 × 紫微斗数三重交叉验证、A -> A+B 反惯性升级与防 AI 过拟合盲测自省。触发词：参同、三盘互验、三体系拆解、反过拟合解盘、A+B 反惯性、排盘盲测。"
---

# 参同 (Cantong) Agent Skill

本技能把《参同》方法论落实为可执行的 6 步交互式工作流，核心纪律是：**先算死数据、再背靠背隔离盲断、后做参同合议与现实打脸，最后剥离玄学落回个人 OS。**

## 不可违反的五条红线

1. **零估算排盘**：所有四柱、节气、行星度数、宫位、格局容许度与紫微星曜必须由本仓库 CLI 计算产出，严禁模型心算或猜测。
2. **隐私工作区隔离**：用户个人排盘、盲断草稿与现实核对文档**一律写入 `workspace/<profile>/`**（已被 `.gitignore` 屏蔽），绝不写入 `examples/`、`framework/` 或任何会被提交的路径。
3. **背靠背物理隔离**：三体系盲断必须在三个互不可见的独立上下文/子 Agent 中运行，各自只读取对应的单一 JSON 切片（`slices/bazi.json` / `slices/astro.json` / `slices/ziwei.json`）与**对应单一目录的知识库**（`knowledge/bazi/` / `knowledge/astro/` / `knowledge/ziwei/`，按 JSON 命中项按需查行，禁止整库灌入），严禁读取用户日记、记忆、简历或另外两家切片与知识库。
4. **严禁篡改盲断原稿**：Step 4 参同合议与 Step 5 样本外打脸阶段，绝不回头修改 Step 2 生成的三份盲断原稿，分歧与打脸必须如实留痕。
5. **反巴纳姆与白话纪律**：所有输出必须遵守 `references/anti-barnum-rubric.md`（证据指针、首次术语 <=20 字白话翻译、强制反例条件、系统 A 代价配额）。

## 6 步交互式执行流程

每完成一个阶段后主动暂停，不要一口气输出数千字把用户淹没。

### Step 1：入口分诊与建档体检

向用户确认以下最少必要信息（如用户主动提供了无关的背景故事，提醒先不要发，留到 Step 5 做样本外验证）：
- 公历出生日期（`YYYY-MM-DD`）与时间（`HH:MM`，若未知则说明大致时辰或未知）
- 出生地城市（或经纬度 `lat/lon`）与时区（默认 `+08:00`）
- 性别（用于八字大运顺逆与紫微阴阳顺逆）
- 出生时间置信度分级：
  - `A`：有出生证明或明确记录，误差 ±15 分钟内（三体系全开）
  - `B`：仅知 2 小时时辰（星盘自动降级为无宫位模式，禁用十二宫飞星与小限）
  - `C`：不知出生时辰（禁用紫微、八字时柱与星盘宫位，仅输出可信子集）

调用 CLI 生成总盘与三份隔离切片：

```bash
npx tsx src/cli.ts chart \
  --date <YYYY-MM-DD> \
  --time <HH:MM> \
  --tz <+08:00> \
  --city <CityName> \
  --gender <male|female> \
  --confidence <A|B|C> \
  --split \
  --out workspace/<profile>
```

向用户汇报终端输出的**置信度分级、夏令时提醒（1986-1991 中国大陆夏季）、真太阳时偏移、节气边界距离与上升点 ±30 分钟换座警报**。若存在明显边界风险，先请用户核实时间再继续。

### Step 2：三家背靠背盲断（Pass 1A / 1B / 1C）

若宿主环境支持拉起子 Agent（Claude Code / Antigravity / Codex）：
- 并行拉起 3 个**干净、只读背景隔离**的子 Agent：
  - 子 Agent A：仅传入 `workspace/<profile>/slices/bazi.json` 与 `references/blind-bazi-prompt.md` -> 输出保存为 `workspace/<profile>/02-blind-bazi.md`
  - 子 Agent B：仅传入 `workspace/<profile>/slices/astro.json` 与 `references/blind-astro-prompt.md` -> 输出保存为 `workspace/<profile>/02-blind-astro.md`（若为 Tier B/C，确保其遵守无宫位降级声明）
  - 子 Agent C：仅传入 `workspace/<profile>/slices/ziwei.json` 与 `references/blind-ziwei-prompt.md` -> 输出保存为 `workspace/<profile>/02-blind-ziwei.md`（若为 Tier C，跳过并标注）
- 明确约束每个子 Agent：**不得读取任何用户记忆、历史对话、日记文件或另外两个切片文件。**

若宿主环境不支持子 Agent：指导用户打开三个关闭 Memory 的新临时窗口，分别粘贴对应切片 JSON 和 prompt 执行，再把三份结果存回 `workspace/<profile>/`。

### Step 3：盘内验真与 3 题交互核对

用 `references/anti-barnum-rubric.md` 审查三份盲断草稿（拦截空话、补齐白话翻译与反例条件），然后向用户展示精简摘要，并提出 **3 个具体的二选一/三选一现实自检题**（聚焦过满惯性 `A` 与潜在反例），等用户先回复体感后再进下一步。

### Step 4：三家参同与硬冲突摊牌（Pass 2）

读取 `workspace/<profile>/02-blind-bazi.md`、`02-blind-astro.md`、`02-blind-ziwei.md` 以及 `01-chart.json` 中的 `conflicts` 数组，严格按 `references/cantong-judge-prompt.md` 与 `templates/cantong-synthesis.md` 生成：
- `workspace/<profile>/03-cantong-synthesis.md`（三方交叉命中的 3-5 条 `A -> A + B` 升级主轴 + 五大领域四步读宫对读矩阵 + 公开硬冲突清单）

严禁修改 Step 2 原稿，严禁对 180° 唱反调的年份做圆话调和。

### Step 5：样本外现实打脸与校准

邀请用户提供 1 到 3 段此前从未给模型看过的真实素材（近两周日志、或过往 2-3 次关键事业/财务/关系转折的客观事实），对照 `03-cantong-synthesis.md` 填写 `workspace/<profile>/04-reality-audit.md`：
- 强制单列 **「明确打脸修正项」**（至少追问并检视 1 处过度拟合或偏离，若全中则反思是否存在巴纳姆效应或隐性信息泄露）
- 列出 **「样本外命中项」**（绑定具体事件）与 **「待验证项」**

### Step 6：剥离玄学，退场落地

依据 `templates/personal-os-exit.md` 与 `templates/falsifiable-ledger.md` 生成 `workspace/<profile>/05-personal-os-exit.md`：
- **彻底剥离所有命理术语**，将经过 Step 5 校准的洞察改写为 3 张纯现实个人 OS 规则卡（财务风控、关系边界、工作协作与精力节律）；
- 附 1 张 **事前锁定未来可证伪对账表**（3 到 7 个具体公历窗口，写死命中标准与打脸标准，留空实况栏供到期回填）。

提醒用户个人文件均留在本地 `workspace/` 下，不要直接提交到公开仓库；如需去社区讨论，只分享去除真实生日与隐私细节的纯结构冲突或打脸复盘。
