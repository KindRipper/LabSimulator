# 《象牙塔:生存手记》设计文档

一个运行于浏览器、完全离线的视觉小说式模拟游戏,模拟玩家在高校实验室中从本科生成长到教授/实验室负责人的生存与发展。

## 1. 技术选型

- Vite + Vue 3 (Composition API) + Pinia + TypeScript
- 纯前端离线,所有内容打包进 `public/`
- 存档存 localStorage,多存档槽 + 自动存档
- 视觉小说式布局:全屏背景图 + 角色立绘 + 底部对话栏 + 侧边数值面板
- 美术资源:AI 生成(背景 / 角色立绘 / 剧情 CG),初期用色块占位图

## 2. 整体架构(分层)

```
┌─────────────────────────────────────┐
│ 表现层 UI (Vue 组件)                  │
│  TitleScreen / DialogueBox / Choices │
│  StatsPanel / ResearchPanel          │
│  SaveMenu / EventLog / EndingScreen  │
├─────────────────────────────────────┤
│ 游戏引擎 (Engine)                     │
│  SceneRunner    场景执行器            │
│  EventScheduler 随机事件调度          │
│  ResearchEngine 成果流水线引擎        │
│  GameState      玩家状态              │
│  SaveSystem     存档系统              │
│  Validation     内容数据校验          │
├─────────────────────────────────────┤
│ 内容数据层 (Content)                  │
│  场景 / 课题 / 事件 / 角色            │
│  阶段 / 小结局 / 大结局               │
├─────────────────────────────────────┤
│ Mod 加载器 (Loader)                   │
│  manifest 校验 → 内容合并             │
│  (同 id 覆盖 / 新 id 追加)           │
└─────────────────────────────────────┘
```

**核心原则**:引擎完全不认识具体剧情,只按数据格式执行;剧情全部是数据文件,改内容与加 Mod 不需要动代码。

## 3. 核心玩法:成果驱动循环

```
选择课题 → 做实验 → 整理数据 → 写论文 → 投稿/审稿 → 发表
    → 当前阶段成果达标 + 最低任期达标 → 进入下一阶段
    ↑                    ↑
    └──── 突发事件随时打断这条流水线
```

- **行动点系统**:每季度 4 点,可分配给做实验 / 整理数据 / 写论文 / 投稿 / 学习 / 社交 / 休息 / 工作
- **课题系统**:课题有难度、周期、潜力(预期期刊档次 C/B/A/顶刊),不同阶段解锁不同课题池
- **成果流水线**:`experiment → data → paper → submit → publish`;对应推荐行动为 `experiment / analyze / write / submit / submit`,审稿接受后立即完成 `publish`
- **署名机制**:成果产出时结算署名,老师/师姐/师兄可能分走贡献,玩家署名权重决定实际收获;被抢一作等是剧情核心冲突
- **声望系统**:由成果数量与档次决定,是各阶段晋升(毕业/升学/评职称)的硬门槛
- **晋升条件**:阶段状态分为 `in_progress / eligible / failed`。当前阶段成果达标且达到 `minQuarters` 为 `eligible`;到 `maxQuarters` 仍未达标为 `failed`;`eligible` 优先于 `failed`。阶段荣誉只读取当前阶段论文,职业累计成果只用于最终结局

## 4. 成长阶段(8 个)

本科前三年 → 本科毕业年 → 硕士 → 博士 → 博后 → 讲师 → 副教授 → 教授/实验室负责人

每阶段 = 主线课题 1~2 个 + 随机事件若干 + 阶段结算(小结局),单次通关约 30~60 分钟。

| 阶段 | `minQuarters` | `maxQuarters` | 成果要求 |
|---|---:|---:|---:|
| 本科前三年 | 12 | 12 | 1 篇 |
| 本科毕业年 | 4 | 4 | 1 篇 |
| 硕士 | 8 | 12 | 1 篇 |
| 博士 | 20 | 28 | 2 篇 |
| 博后 | 4 | 8 | 2 篇 |
| 讲师 | 8 | 12 | 1 篇 |
| 副教授 | 12 | 20 | 2 篇 |
| 教授 | 16 | 40 | 1 篇 |

## 5. 数值系统

| 属性 | 说明 |
|---|---|
| 科研力 | 影响实验效率、论文质量 |
| 人脉 | 影响导师支持、合作机会、突发事件化解概率 |
| 心态 | 过低触发崩溃类事件,降低实验效率 |
| 资金 | 影响试剂/设备可用性,资金不足课题难产 |
| 声望 | 由成果驱动,决定晋升门槛 |

所有资源限制在 `0..100`。科研行动消耗心态 1;工作获得资金 12 并消耗心态 2;休息恢复心态 10;学习增加科研力 2 并提供一次 `+15%` 科研推进洞见;社交增加人脉 2;实验额外增加科研力 1。实验资金成本按难度 `1..3 / 4..6 / 7..10` 分别为 `1 / 2 / 4`,资金不足时行动被阻止且不消耗行动点。

单次科研推进量为 `round(max(15, 35 - 3 × 难度) × (1 + 科研力 / 80) × 心态系数 × 洞见系数)`:心态低于 20 时心态系数为 `0.5`,否则为 `1`;有洞见时洞见系数为 `1.15`,否则为 `1`。

投稿完成后立即结算一轮审稿。C/B/A/top 基础接受率分别为 `0.75 / 0.55 / 0.35 / 0.15`;科研力最多加 `0.15`,人脉最多加 `0.05`,最终接受率限制在 `0.1..0.9`。未接受时以 `0.35` 概率大修并退回 paper 进度 `60`;否则拒稿,退回进度 `35`,并按 `top→A→B→C` 转投(C 保持 C)。

## 6. 突发事件系统

事件不只是文本选项,还能直接操作成果流水线与资源:

- 课程与科研冲突 → 锁定行动次数
- 被禁止进入实验室 → 课题进度冻结
- 设备被师兄抢用 → 实验进度回退
- 实验结果被师姐抢先发表 → 成果易主
- 老师抢占一作 → 玩家署名降级
- 心态崩溃 / 资金断裂 / 数据造假被发现 …

事件调度先按阶段、`once` 历史和条件筛选候选池,再为每次已执行行动做一次全局 `0.12` 掷骰;命中后按 `weight` 选择一个事件。同一季度最多一个随机事件,进入下一阶段时显式清除季度冷却。事件数据的 `trigger` 不含独立 `chance`,避免多个事件概率叠加。

事件使用 `trigger.stages` 限定职业语境：课程冲突只覆盖本科至硕士，设备占用与署名冲突覆盖学生阶段，数据抢先和组间竞争覆盖硕士至博后，会议覆盖硕士至副教授；博后考核、讲师学生、副教授基金和教授举报事件分别只在对应阶段出现。经费削减可覆盖硕士至教授，但教师阶段描述的是课题组预算，而不是个人钱包。

长期选择通过四个整数路线轴累计，缺省值为 `0`：`route_integrity`（科研诚信）、`route_collaboration`（合作）、`route_mentorship`（培养学生）和 `route_balance`（可持续生活）。选择使用 `flagDeltas` 加减这些轴，后续里程碑与终局共同读取，避免一次性选项成为无后果文本。

## 7. 双结局系统

- **阶段小结局**:每阶段末结算,2~3 种/阶段(例:本科阶段 → 保研 / 考研 / 就业 / 退学)。小结局决定下一阶段的入口路线,也可能提前终止游戏(如退学)
- **最终大结局**:教授阶段 `final_settle` 按顺序判定 5 种：诺奖级大牛、院士、学术掮客、躺平教授、象牙塔常规终局。转行、就业和退学由无 `nextStage` 的终止型小结局承载，不再重复定义为教授终局
- 小结局与大结局可组合,路线排列组合提供高重玩价值

终局条件依次为：至少 2 篇 `breakthrough` 标签论文且声望 ≥90、诚信 ≥3；声望 ≥85、人脉 ≥60、培养学生 ≥2；人脉 ≥85、诚信 ≤0；心态 ≥70、平衡 ≥3、声望 <85；最后以象牙塔结局兜底。突破论文数在论文实际发表时累计，不以期刊档次代替。

## 8. 内容数据格式

### 场景(剧本)

```json
{ "id": "ch1_lab_tour",
  "bg": "lab_room",
  "lines": [
    { "speaker": "mentor", "text": "欢迎来到实验室……", "face": "smile" },
    { "type": "choice", "choices": [
      { "text": "认真请教", "effects": { "research": 2 }, "goto": "ch1_ok" },
      { "text": "敷衍了事", "effects": { "network": -1 }, "goto": "ch1_bad" }
    ]},
    { "type": "branch", "condition": "stat:research>=10", "goto": "..." }
  ] }
```

### 课题(成果流水线)

```json
{ "id": "project_001",
  "title": "纳米材料合成",
  "stage": "undergrad",
  "difficulty": 3,
  "targetJournal": "B",
  "reputationReward": 18,
  "stages": ["experiment", "data", "paper", "submit", "publish"] }
```

### 随机事件

```json
{ "id": "event_002",
  "weight": 1,
  "once": true,
  "trigger": { "stages": ["undergrad", "graduate", "master"], "conditions": ["stat:research>=10"] },
  "actions": [
    { "op": "freezeProject", "turns": 2 },
    { "op": "modifyStat", "stat": "mental", "delta": -10 }
  ],
  "sceneId": "event_002_scene" }
```

## 9. Mod 机制

Mod = 文件夹:`manifest.json`(id / 名称 / 版本 / 依赖)+ 数据文件。放入 `public/mods/` 自动扫描加载:同 id 覆盖内置内容,新 id 自动追加,加载时校验格式防报错。

## 10. 存档系统

- localStorage,多存档槽 + 自动存档(每次阶段结算自动写)
- 存档含版本号与迁移函数,格式变化时可平滑升级

## 11. 目录结构

```
labsimulator/
├─ index.html
├─ package.json / vite.config.ts / tsconfig.json
├─ public/
│  ├─ mods/                  # 用户放置的 mod 包
│  └─ assets/ → 由 src/assets 构建输出
├─ src/
│  ├─ main.ts / App.vue
│  ├─ engine/
│  │  ├─ types.ts            # 核心类型定义
│  │  ├─ state.ts            # 游戏状态 (Pinia)
│  │  ├─ sceneRunner.ts      # 场景执行器
│  │  ├─ balance.ts          # 集中的玩法与概率常量
│  │  ├─ stageEngine.ts      # 阶段指标与状态
│  │  ├─ turnEngine.ts       # 行动结算与随机事件调度
│  │  ├─ researchEngine.ts   # 成果流水线引擎
│  │  ├─ saveSystem.ts       # 存档系统
│  │  └─ conditions.ts       # 条件表达式求值
│  ├─ mods/
│  │  ├─ loader.ts           # mod 加载与合并
│  │  └─ validation.ts       # 内容数据校验
│  ├─ content/               # 内置基础内容(相当于内置 mod)
│  │  ├─ meta.ts             # 游戏元数据
│  │  ├─ characters.ts
│  │  ├─ scenes*.ts          # 各阶段剧情
│  │  ├─ stages.ts           # 阶段任期与要求
│  │  ├─ projects.ts         # 课题数据
│  │  ├─ events.ts           # 随机事件
│  │  └─ endings.ts          # 小结局与大结局
│  ├─ ui/
│  │  ├─ TitleScreen.vue
│  │  ├─ GameStage.vue
│  │  ├─ DialogueBox.vue
│  │  ├─ ChoicePanel.vue
│  │  ├─ StatsPanel.vue
│  │  ├─ ResearchPanel.vue   # 课题/流水线操作界面
│  │  ├─ SaveMenu.vue
│  │  └─ EndingScreen.vue
│  └─ assets/images/
│     ├─ backgrounds/
│     ├─ characters/
│     └─ cg/
└─ docs/
   ├─ DESIGN.md              # 本文档
   └─ ART_GUIDE.md           # 美术资产约定
```

## 12. 开发里程碑

| 阶段 | 内容 | 状态 |
|---|---|---|
| M0 | 脚手架 + 场景引擎 + 占位 UI(标题→对话→选项跑通) | ✅ 完成 |
| M1 | 数值系统 + 事件调度 + 成果流水线 + 存档 + Mod 加载器 | ✅ 完成 |
| M2 | 本科阶段完整内容(课题/事件/小结局) + 占位图 | ✅ 完成 |
| M3 | 全 8 阶段 + 双结局系统 + 插图 + 打磨 | ✅ 完成 |

## 13. 内容总量(当前)

- 8 个成长阶段,阶段链完整可达:本科 → 毕业 → 硕士 → 博士 → 博后 → 讲师 → 副教授 → 教授
- 阶段小结局决定下一阶段入口或提前终止；教授阶段保留 5 个互斥且有兜底的最终大结局
- 研究课题统一围绕能源与功能材料，并以 `energy-materials`、`device`、`theory`、`industry`、`breakthrough` 标签说明主线、合作支线与突破成果
- 回归测试使用 Vitest:引擎与内容测试位于 `tests/engine`、`tests/content`,真实 store 全流程和平衡模拟位于 `tests/integration`;完整门禁为 `npm.cmd run test:run` 与 `npm.cmd run build`

## 14. 确定性平衡门禁

`progressionBalance.test.ts` 用固定策略驱动真实的 `store.doAction`、`requiredAction`、场景推进和 `advanceStage`,不直接写阶段、资源、成果或结局。审稿接受掷骰固定为 `0`,随后事件掷骰固定为中性 `0.99`;普通行动的事件掷骰也固定为 `0.99`,因此不会用负面事件缩短季度。

- Focused:按流水线推荐行动科研,心态低于 25 时休息,实验资金不足时工作。
- Balanced:每季度一次改善最低的非声望属性,其余时间按流水线科研。
- Neglectful:每季度最多一次科研,其余行动按社交 / 工作 / 休息轮换。

门禁中的 `completedStages` 只记录正常 `eligible` 结算;被最大任期强制结算的阶段单独记入 `forcedFailedStages`。`visitedStages` 记录实际进入过的阶段,`stageEndings` 记录走到的阶段小结局,`finalEndingId` 只记录非小结局的最终结局。

中性事件下,进入八阶段最低任期季度需要 `Σ(4 × (minQuarters - 1)) = 304` 次玩家行动:上一季度耗尽行动后,`nextQuarter()` 先进入最低任期季度,meeting 场景结束时 `backToTurn()` 会在新季度行动前检查 `eligible`。因此 Focused 的 `<340` 窗口在纯任期下限之上保留 36 次行动的科研与资源管理余量;当前固定策略实际使用 321 次。`<260` 仍与既定最低任期不相容,不能通过强制触发扣行动点事件规避。

叙事发布门禁另以固定 RNG 运行三条完整路线，并记录阶段、季度、场景、选择、课题、论文、小结局和最终结局：研究明星路线到诺奖或院士，低诚信人脉路线到学术掮客，平衡路线到躺平教授或象牙塔。失败信息附最后 20 条转移；路线还验证全部职业里程碑、博后之后的学生事件语境，以及存档读档不会重播本科开场。
