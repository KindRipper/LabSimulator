# Gameplay and Progression Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将“重复点击做实验”改造成阶段化科研决策循环，并让阶段时长、资源管理、随机事件和阶段结算产生可理解的取舍。

**Architecture:** 阶段完成拆成“成果达标、最低任期达标、最大任期失败”三种状态；科研项目由当前流水线阶段决定可用行动；所有平衡常数集中在 `balance.ts`。事件采用一次总掷骰、条件过滤、权重选择和每季度冷却，不再叠加每个事件的独立概率。

**Tech Stack:** Vue 3.5、Pinia 3、TypeScript 5.8、Vitest 3；依赖上一计划提供的条件解释器、固定 RNG 和状态机测试。

## Global Constraints

- 必须先完成 `2026-08-05-stability-foundation.md`。
- 保留现有五段成果流水线 ID：`experiment → data → paper → submit → publish`。
- 资源值继续限制在 `0..100`，行动点保持每季度 `4` 点。
- 本计划只修改机制和必要 UI 提示；大规模剧情文本由内容计划处理。
- 所有平衡规则必须在 `src/engine/balance.ts` 命名，不允许散落魔法数字。

---

## File Map

- Create `src/engine/balance.ts`: 行动成本、推进量、审稿概率、阶段时长和事件总概率。
- Create `src/engine/stageEngine.ts`: 阶段指标和结算资格判断。
- Create `tests/engine/stageEngine.test.ts`: 最低/最大季度和阶段内成果测试。
- Create `tests/engine/researchActions.test.ts`: 流水线行动、资源成本和审稿结果测试。
- Create `tests/engine/eventScheduler.test.ts`: 总概率、冷却和阶段适用性测试。
- Create `tests/integration/progressionBalance.test.ts`: 三种玩家策略的确定性平衡回归。
- Modify `src/engine/types.ts`: 新行动类型、阶段门槛、项目审稿状态和事件冷却。
- Modify `src/engine/researchEngine.ts`: 按流水线处理行动和审稿。
- Modify `src/engine/turnEngine.ts`: 资源成本、事件调度和阶段状态。
- Modify `src/stores/game.ts`: 结算规则和可用行动。
- Modify `src/content/stages.ts`: 明确最低/最大季度。
- Modify `src/content/projects.ts`: 项目成本及成果标签。
- Modify `src/content/events.ts`: 移除逐事件 `chance`，明确适用阶段。
- Modify `src/ui/TurnScreen.vue`: 显示动态行动和不可用原因。
- Modify `src/ui/ResearchPanel.vue`: 显示当前任务、审稿状态和阶段目标。

---

### Task 1: Separate Stage Success from Stage Timing

**Files:**
- Create: `src/engine/stageEngine.ts`
- Create: `tests/engine/stageEngine.test.ts`
- Modify: `src/engine/types.ts`
- Modify: `src/content/stages.ts`
- Modify: `src/stores/game.ts`

**Interfaces:**
- Adds: `StageDef.minQuarters: number`
- Renames: `StageDef.quarters` → `StageDef.maxQuarters`
- Produces: `getStageMetrics(state): { papers: number; bestJournal: JournalTier | null }`
- Produces: `getStageStatus(state, stage): 'in_progress' | 'eligible' | 'failed'`

- [ ] **Step 1: Write failing timing tests**

Test these exact outcomes:

```ts
expect(status({ stage: 'undergrad', quarter: 4, papers: 1 })).toBe('in_progress')
expect(status({ stage: 'undergrad', quarter: 12, papers: 1 })).toBe('eligible')
expect(status({ stage: 'undergrad', quarter: 12, papers: 0 })).toBe('failed')
expect(getStageMetrics(state).papers).toBe(1)
```

The metrics test must ignore papers published in earlier stages.

- [ ] **Step 2: Verify the current early-completion failure**

Run: `npm.cmd run test:run -- tests/engine/stageEngine.test.ts`

Expected: current logic reports completion solely from paper count.

- [ ] **Step 3: Add explicit stage timing**

Set these values:

| Stage | minQuarters | maxQuarters | Meaning |
|---|---:|---:|---|
| undergrad | 12 | 12 | 本科前三年科研探索 |
| graduate | 4 | 4 | 本科最后一年与毕业设计 |
| master | 8 | 12 | 两年可提前答辩，三年强制结算 |
| phd | 20 | 28 | 五年正常毕业，七年强制结算 |
| postdoc | 4 | 8 | 一至两年出站 |
| lecturer | 8 | 12 | 两至三年首聘期 |
| associate | 12 | 20 | 三至五年正高评审窗口 |
| professor | 16 | 40 | 四年后可终局，十年强制总结 |

- [ ] **Step 4: Integrate status into the store**

`eligible` enters settlement; `failed` enters forced settlement; `in_progress` advances the quarter. When成果提前达标但最低任期未到，display banner `成果已达标，还需完成本阶段最低任期` once per quarter.

- [ ] **Step 5: Run tests and commit**

Run: `npm.cmd run test:run -- tests/engine/stageEngine.test.ts tests/stores/gameStore.test.ts`

```powershell
git add src/engine/stageEngine.ts src/engine/types.ts src/content/stages.ts src/stores/game.ts tests/engine/stageEngine.test.ts
git commit -m "feat: separate stage成果 from minimum career duration"
```

---

### Task 2: Replace Global Career Flags with Stage Metrics

**Files:**
- Modify: `src/engine/researchEngine.ts`
- Modify: `src/engine/conditions.ts`
- Modify: `src/content/scenes.ts`
- Modify: `src/content/scenes_career.ts`
- Modify: `src/content/scenes_career2.ts`
- Create: `tests/content/stageEndings.test.ts`

**Interfaces:**
- Adds condition operands: `stage:papers`, `stage:bestJournal`
- Keeps career operands: `flag:paperCount`, `flag:bestJournal` only for final-career evaluation.

- [ ] **Step 1: Write branch tests for stage-local outcomes**

Construct a state with five old papers and one ordinary current-stage paper. Assert `stage:papers>=2` is false even though `flag:paperCount>=2` is true.

- [ ] **Step 2: Implement stage operands**

Resolve `stage:papers` and `stage:bestJournal` through `getStageMetrics`. Extend validation to recognize both operands.

- [ ] **Step 3: Rewrite settlement conditions**

Use these rules:

- undergraduate promising: `stage:papers>=2 || stage:bestJournal==A`;
- PhD honor: `stat:research>=85 || stage:papers>=3`;
- lecturer promoted: `stat:research>=80 || stage:papers>=2`;
- associate promoted: `stat:research>=85 || stage:bestJournal==top`.

Keep cumulative `paperCount` and `bestJournal` only in `final_settle`.

- [ ] **Step 4: Verify both branches are reachable**

Run: `npm.cmd run test:run -- tests/content/stageEndings.test.ts`

Expected: each settlement has at least one fixture reaching the ordinary branch and one reaching the honor branch.

- [ ] **Step 5: Commit**

```powershell
git add src/engine/researchEngine.ts src/engine/conditions.ts src/content/scenes.ts src/content/scenes_career.ts src/content/scenes_career2.ts tests/content/stageEndings.test.ts
git commit -m "fix: evaluate stage endings from current-stage成果"
```

---

### Task 3: Make Research Actions Match the Pipeline

**Files:**
- Create: `src/engine/balance.ts`
- Create: `tests/engine/researchActions.test.ts`
- Modify: `src/engine/types.ts`
- Modify: `src/engine/state.ts`
- Modify: `src/engine/researchEngine.ts`
- Modify: `src/engine/turnEngine.ts`
- Modify: `src/ui/TurnScreen.vue`
- Modify: `src/ui/ResearchPanel.vue`

**Interfaces:**
- Changes `ActionType` to `experiment | analyze | write | submit | study | social | rest | work`.
- Produces: `requiredAction(stage: PipelineStageId): ActionType | null`
- Produces: `performResearchAction(state, data, action, rng): ResearchActionResult`

- [ ] **Step 1: Write failing action-to-stage tests**

Assert:

- `experiment` progresses only the experiment stage;
- `analyze` progresses only data;
- `write` progresses only paper;
- `submit` progresses submit/review;
- the wrong action consumes no action point and returns a clear reason;
- literature-review projects that begin at `data` never require experiment.

- [ ] **Step 2: Define centralized balance constants**

Use these initial values:

```ts
export const RESEARCH_MENTAL_COST = 1
export const WORK_MENTAL_COST = 2
export const REST_RECOVERY = 10
export const WORK_INCOME = 12
export const EXPERIMENT_MONEY_COST = { low: 1, medium: 2, high: 4 } as const
export const STUDY_INSIGHT_BONUS = 0.15
```

Map difficulty `1..3` to low, `4..6` to medium, and `7..10` to high.

- [ ] **Step 3: Implement context-aware progression**

Research actions reduce mental by 1. Experiment additionally spends money; insufficient funds blocks the action rather than silently halving output. `study` grants research +2 and stores one `insight` flag, consumed by the next research action for +15% progress. `social`, `rest`, and `work` retain their identity but apply the centralized constants.

- [ ] **Step 4: Update the UI**

Show all eight actions in a responsive grid. Highlight the required action with `推荐`, disable wrong research actions, and display the reason: `当前阶段需要整理数据`, `资金不足`, or `没有进行中的课题`.

In `ResearchPanel`, replace generic frozen text with `下一步：做实验/整理数据/写论文/投稿`.

- [ ] **Step 5: Verify and commit**

Run: `npm.cmd run test:run -- tests/engine/researchActions.test.ts`

```powershell
git add src/engine/balance.ts src/engine/types.ts src/engine/state.ts src/engine/researchEngine.ts src/engine/turnEngine.ts src/ui/TurnScreen.vue src/ui/ResearchPanel.vue tests/engine/researchActions.test.ts
git commit -m "feat: align player actions with the research pipeline"
```

---

### Task 4: Add Review, Revision, and Rejection Outcomes

**Files:**
- Modify: `src/engine/types.ts`
- Modify: `src/engine/researchEngine.ts`
- Modify: `src/engine/balance.ts`
- Modify: `src/engine/saveSystem.ts`
- Modify: `src/ui/ResearchPanel.vue`
- Extend: `tests/engine/researchActions.test.ts`
- Extend: `tests/engine/saveSystem.test.ts`

**Interfaces:**
- Adds: `ProjectState.reviewRound: number`
- Adds: `ProjectState.reviewStatus: 'not_submitted' | 'under_review' | 'major_revision'`
- Adds: `ProjectState.currentJournal: JournalTier`
- Produces: `resolveReview(state, def, project, rng): 'accept' | 'major_revision' | 'reject'`

- [ ] **Step 1: Write deterministic review tests**

Also load a pre-review V2 save fixture. Hydration must default `reviewRound` to `0`,
`reviewStatus` to `not_submitted`, and `currentJournal` to the project definition's target journal
without mutating the parsed input. Keep `SAVE_VERSION = 2` because this schema is still part of the
same unreleased V2 implementation.

Use fixed RNG sequences to assert all three outcomes. A major revision returns to `paper` at 60% progress; rejection returns to `paper` at 35% and downgrades `top→A→B→C`; acceptance completes publication.

- [ ] **Step 2: Add initial acceptance rates**

Base rates before research/network modifiers:

```ts
export const REVIEW_ACCEPT_RATE = { C: 0.75, B: 0.55, A: 0.35, top: 0.15 }
export const REVIEW_MAJOR_REVISION_RATE = 0.35
```

Research contributes at most +0.15; network contributes at most +0.05. Clamp final acceptance to `0.1..0.9`.

- [ ] **Step 3: Implement review transitions**

Submitting at 100% resolves one review result immediately and records a player-facing log. Preserve the original target journal on `ProjectDef`, while `currentJournal` records any transfer.

- [ ] **Step 4: Show review state and verify**

Display review round, current journal, and revision/rejection message in `ResearchPanel`.

Run: `npm.cmd run test:run -- tests/engine/researchActions.test.ts`

- [ ] **Step 5: Commit**

```powershell
git add src/engine/types.ts src/engine/researchEngine.ts src/engine/balance.ts src/engine/saveSystem.ts src/ui/ResearchPanel.vue tests/engine/researchActions.test.ts tests/engine/saveSystem.test.ts
git commit -m "feat: add journal review revision and transfer outcomes"
```

---

### Task 5: Replace Event Probability Stacking with a Scheduler

**Files:**
- Modify: `src/engine/types.ts`
- Modify: `src/engine/state.ts`
- Modify: `src/engine/turnEngine.ts`
- Modify: `src/engine/saveSystem.ts`
- Modify: `src/stores/game.ts`
- Modify: `src/content/events.ts`
- Create: `tests/engine/eventScheduler.test.ts`
- Extend: `tests/engine/saveSystem.test.ts`

**Interfaces:**
- Removes: `EventTrigger.chance`
- Adds: `GameStateData.eventTriggeredQuarter: number | null`
- Produces: `scheduleEvent(state, data, rng): RandomEventDef | null`

- [ ] **Step 1: Write scheduler tests**

Assert that:

- RNG `0.119` triggers and `0.121` does not when base chance is `0.12`;
- only one event can occur in a quarter;
- once events never repeat;
- conditions and stage scopes filter before weighted selection;
- no eligible candidates returns null without consuming cooldown.
- a pre-scheduler V2 save defaults `eventTriggeredQuarter` to `null` without mutating input;
- entering a new stage clears the prior stage's quarter cooldown even when both quarters are `1`.

- [ ] **Step 2: Implement a single global roll**

Set `EVENT_CHANCE_PER_ACTION = 0.12`. First filter by stage, once-history and conditions; then perform one global roll; then choose one candidate by weight. After an event is selected, set `eventTriggeredQuarter = state.quarter`; ordinary quarter changes clear the comparison naturally, and `advanceStage()` must explicitly reset it because stage quarters restart at `1`.

- [ ] **Step 3: Remove per-event chances**

Delete all `chance` fields from `events.ts`. Do not rewrite event scenes yet; scope corrections belong to the content plan.

- [ ] **Step 4: Verify the probability contract**

Run: `npm.cmd run test:run -- tests/engine/eventScheduler.test.ts`

Expected: maximum one event per quarter and deterministic weighted selection.

- [ ] **Step 5: Commit**

```powershell
git add src/engine/types.ts src/engine/state.ts src/engine/turnEngine.ts src/engine/saveSystem.ts src/stores/game.ts src/content/events.ts tests/engine/eventScheduler.test.ts tests/engine/saveSystem.test.ts
git commit -m "feat: schedule at most one weighted event per quarter"
```

---

### Task 6: Establish a Deterministic Balance Gate

**Files:**
- Create: `tests/integration/progressionBalance.test.ts`
- Modify: `docs/DESIGN.md`

**Interfaces:**
- Consumes: all mechanisms in Tasks 1–5.
- Produces: three fixed-strategy simulations with bounded completion windows.

- [ ] **Step 1: Implement three strategy bots**

- Focused: follows the recommended research action, rests below mental 25, works when funds cannot pay the next experiment.
- Balanced: spends one action each quarter on the lowest non-reputation stat, otherwise follows research.
- Neglectful: alternates social/work/rest and performs research only once per quarter.

- [ ] **Step 2: Assert initial balance windows**

With fixed RNG sequences:

- Focused completes at least 6 of 8 stages and reaches a final ending in under 340 actions. The
  neutral fixed RNG suppresses random events; do not force action-loss events to game this bound.
- Balanced completes at least 5 stages without mental or money reaching zero.
- Neglectful fails or exits by the PhD stage; it must not reach professor.
- Both ordinary and honor stage endings appear across the three strategies.

- [ ] **Step 3: Tune only named constants**

If assertions fail, modify only `balance.ts` and stage min/max values. Do not embed test-specific branches.

- [ ] **Step 4: Update the design document**

Document the stage-status model, action-to-pipeline mapping, review outcomes, resource costs, and event scheduler using the exact constants that passed tests.

- [ ] **Step 5: Run the full gate and commit**

Run:

```powershell
npm.cmd run test:run
npm.cmd run build
```

```powershell
git add tests/integration/progressionBalance.test.ts docs/DESIGN.md src/engine/balance.ts src/content/stages.ts
git commit -m "test: establish deterministic progression balance gates"
```

---

## Acceptance Gate

- A successful本科 project cannot end the stage before quarter 12.
- Current-stage成果, not career totals, decide stage honors.
- Every pipeline stage has a matching player action and visible next-step hint.
- Submission can accept, revise, or reject deterministically under test.
- At most one random event occurs per quarter.
- Focused, balanced, and neglectful strategies produce meaningfully different outcomes.
- `npm.cmd run test:run` and `npm.cmd run build` both exit 0.

