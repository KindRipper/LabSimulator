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
选择课题 → 分配行动做实验(进度条推进)
    → 实验数据 → 写论文 → 投稿 → 发表(获得成果与声望)
    → 成果达标 → 进入下一阶段
    ↑                    ↑
    └──── 突发事件随时打断这条流水线
```

- **行动点系统**:每学期有固定行动次数,行动分配在做实验 / 学习 / 社交 / 休息之间,休息回复心态
- **课题系统**:课题有难度、周期、潜力(预期期刊档次 C/B/A/顶刊),不同阶段解锁不同课题池
- **成果流水线**:实验 → 数据 → 论文 → 投稿 → 发表,五段进度链;每段消耗行动点,可能因事件受阻或回退
- **署名机制**:成果产出时结算署名,老师/师姐/师兄可能分走贡献,玩家署名权重决定实际收获;被抢一作等是剧情核心冲突
- **声望系统**:由成果数量与档次决定,是各阶段晋升(毕业/升学/评职称)的硬门槛
- **晋升条件**:每阶段有成果 + 数值双门槛,达成进入下一阶段,未达成触发阶段小结局

## 4. 成长阶段(8 个)

本科新生 → 毕业 → 硕士 → 博士 → 博后 → 讲师 → 副教授 → 教授/实验室负责人

每阶段 = 主线课题 1~2 个 + 随机事件若干 + 阶段结算(小结局),单次通关约 30~60 分钟。

## 5. 数值系统

| 属性 | 说明 |
|---|---|
| 科研力 | 影响实验效率、论文质量 |
| 人脉 | 影响导师支持、合作机会、突发事件化解概率 |
| 心态 | 过低触发崩溃类事件,降低实验效率 |
| 资金 | 影响试剂/设备可用性,资金不足课题难产 |
| 声望 | 由成果驱动,决定晋升门槛 |

## 6. 突发事件系统

事件不只是文本选项,还能直接操作成果流水线与资源:

- 课程与科研冲突 → 锁定行动次数
- 被禁止进入实验室 → 课题进度冻结
- 设备被师兄抢用 → 实验进度回退
- 实验结果被师姐抢先发表 → 成果易主
- 老师抢占一作 → 玩家署名降级
- 心态崩溃 / 资金断裂 / 数据造假被发现 …

事件数据格式含 `trigger`(阶段/数值/概率条件)与 `actions`(对流水线、属性、标记的增删改)。

## 7. 双结局系统

- **阶段小结局**:每阶段末结算,2~3 种/阶段(例:本科阶段 → 保研 / 考研 / 就业 / 退学)。小结局决定下一阶段的入口路线,也可能提前终止游戏(如退学)
- **最终大结局**:终局综合结算,8+ 种(诺奖级大牛 / 院士 / 学术掮客 / 躺平教授 / 转行 / 学术丑闻 / 退学 …)
- 小结局与大结局可组合,路线排列组合提供高重玩价值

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
  "stages": ["experiment", "data", "paper", "submit", "publish"],
  "costPerAction": 2 }
```

### 随机事件

```json
{ "id": "event_002",
  "trigger": { "stage": "undergrad", "chance": 0.2, "minResearch": 10 },
  "actions": [
    { "op": "freeze", "target": "project", "duration": 2 },
    { "op": "modifyStat", "target": "mental", "delta": -10 }
  ],
  "scene": { ... } }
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
│  │  ├─ eventScheduler.ts   # 随机事件调度
│  │  ├─ researchEngine.ts   # 成果流水线引擎
│  │  ├─ saveSystem.ts       # 存档系统
│  │  └─ validation.ts       # 内容数据校验
│  ├─ mods/
│  │  ├─ loader.ts           # mod 加载与合并
│  │  └─ manifest.ts
│  ├─ content/               # 内置基础内容(相当于内置 mod)
│  │  ├─ meta.ts             # 游戏元数据
│  │  ├─ characters.ts
│  │  ├─ stages/             # 各阶段剧情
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
   └─ CONTENT_GUIDE.md       # 内容编写指南(数据格式详解)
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
- 22 个小结局(每阶段 2-3 个,决定下一阶段入口或提前终止)、8 个大结局
- 18 个课题(每阶段 1-5 个)、19 个随机事件、111 个场景
- 回归测试:smoke-test.mjs(引擎动作)、content-check.mjs(内容结构)、full-run.mjs(全流程模拟)
