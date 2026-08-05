# Stability Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立可重复执行的测试体系，修复事件条件失效和跨阶段存档错位，使后续玩法重构建立在可信状态机之上。

**Architecture:** 以 Vitest 取代根目录的临时 `.mjs` 脚本；所有剧情与事件条件统一经过 `engine/conditions.ts`；剧情游标并入 `GameStateData`，自动存档只写入稳定的回合边界。随机数作为依赖注入，以便测试可复现。

**Tech Stack:** Vue 3.5、Pinia 3、TypeScript 5.8、Vite 7、Vitest 3、Node 24。

## Global Constraints

- 不改变现有剧情文本、课题数值或阶段时长；这些属于后续计划。
- 存档版本从 `1` 升为 `2`，必须支持版本 `1` 的平滑迁移。
- 未知条件表达式必须在内容校验时报错，运行时必须判定为 `false`，禁止 fail-open。
- 所有随机测试必须注入固定 RNG，禁止直接依赖全局 `Math.random()`。
- 每个任务独立提交；不得把玩法平衡或内容改写混入本计划。

---

## File Map

- Create `vitest.config.ts`: Vitest 的 Node 环境和测试文件规则。
- Create `tests/helpers/gameTestContext.ts`: localStorage、Pinia、固定 RNG 和自动播放辅助函数。
- Create `tests/engine/conditions.test.ts`: 条件语法、优先级和非法表达式测试。
- Create `tests/engine/saveSystem.test.ts`: V1→V2 迁移和损坏存档测试。
- Create `tests/stores/gameStore.test.ts`: 场景游标、跨阶段自动存档和恢复测试。
- Create `tests/integration/fullJourney.test.ts`: 从本科到教授终局的确定性回归测试。
- Create `src/engine/conditions.ts`: 唯一条件解释器及语法校验入口。
- Create `src/engine/random.ts`: 可注入随机源类型和默认实现。
- Modify `src/engine/types.ts`: 增加可序列化的 `sceneIndex`。
- Modify `src/engine/state.ts`: 删除旧条件解释器，初始化场景游标。
- Modify `src/engine/turnEngine.ts`: 统一条件判断并注入 RNG。
- Modify `src/stores/game.ts`: 以存档状态作为场景游标唯一真源，调整自动存档时机。
- Modify `src/engine/saveSystem.ts`: V2 校验、迁移和克隆。
- Modify `src/mods/validation.ts`: 校验条件语法及所有结束节点引用。
- Modify `package.json`: 增加测试依赖和脚本。
- Delete `smoke-test.mjs`, `content-check.mjs`, `test-store.mjs`, `test-fullcycle.mjs`, `full-run.mjs`: 等价 Vitest 用例通过后删除。

---

### Task 1: Install a Real Test Harness

**Files:**
- Modify: `package.json`
- Create: `vitest.config.ts`
- Create: `tests/helpers/gameTestContext.ts`

**Interfaces:**
- Produces: `installLocalStorage(): Map<string, string>`
- Produces: `sequenceRng(values: number[], fallback?: number): () => number`
- Produces: `playUntilStable(store: ReturnType<typeof useGameStore>, limit?: number): 'turn' | 'ending'`

- [ ] **Step 1: Add the failing harness check**

Create `tests/helpers/harness.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { installLocalStorage, sequenceRng } from './gameTestContext'

describe('game test context', () => {
  it('provides deterministic storage and random values', () => {
    const storage = installLocalStorage()
    localStorage.setItem('x', '1')
    expect(storage.get('x')).toBe('1')
    expect(sequenceRng([0.1, 0.9])()).toBe(0.1)
  })
})
```

Create `tests/helpers/gameTestContext.ts` with temporary test-only stubs that throw `new Error('not implemented')`. This resolves the import while keeping the behavior deliberately red; do not add production code in this step.

- [ ] **Step 2: Add Vitest and verify the test initially fails**

Run: `npm.cmd install --save-dev vitest@^3.2.4`

Add scripts:

```json
"test": "vitest",
"test:run": "vitest run"
```

Run: `npm.cmd run test:run -- tests/helpers/harness.test.ts`

Expected: FAIL at the first helper call with `not implemented`, proving the test executes and is red for the intended missing behavior rather than an import/configuration error.

- [ ] **Step 3: Implement the helper module**

Use a `Map`-backed `Storage` mock, initialize Pinia with `setActivePinia(createPinia())`, and implement `playUntilStable` so it fails after the guard limit instead of silently returning.

```ts
export function sequenceRng(values: number[], fallback = 0.99): () => number {
  let index = 0
  return () => values[index++] ?? fallback
}
```

- [ ] **Step 4: Configure and run the harness**

Set `environment: 'node'`, `include: ['tests/**/*.test.ts']`, and `restoreMocks: true` in `vitest.config.ts`.

Run: `npm.cmd run test:run -- tests/helpers/harness.test.ts`

Expected: 1 test PASS.

- [ ] **Step 5: Commit**

```powershell
git add package.json package-lock.json vitest.config.ts tests/helpers
git commit -m "test: add deterministic vitest harness"
```

---

### Task 2: Unify Condition Evaluation and Fail Closed

**Files:**
- Create: `src/engine/conditions.ts`
- Create: `tests/engine/conditions.test.ts`
- Modify: `src/engine/state.ts`
- Modify: `src/engine/sceneRunner.ts`
- Modify: `src/engine/turnEngine.ts`
- Modify: `src/mods/validation.ts`

**Interfaces:**
- Produces: `validateCondition(expr: ConditionExpr): string[]`
- Produces: `evalCondition(expr: ConditionExpr, state: GameStateData): boolean`
- Produces: `isEventEligible(state: GameStateData, event: RandomEventDef): boolean`
- Consumes: `RandomEventDef.trigger.conditions`

- [ ] **Step 1: Write failing grammar and regression tests**

Cover these exact cases:

```ts
expect(evalCondition('stat:research>=25', stateWith({ research: 24 }))).toBe(false)
expect(evalCondition('stat:research>=25', stateWith({ research: 25 }))).toBe(true)
expect(evalCondition('flag:paperCount>=2 || flag:bestJournal==A', state)).toBe(true)
expect(evalCondition('stat:network>=85 && stat:reputation<60', state)).toBe(false)
expect(evalCondition('stat:research=>25', state)).toBe(false)
expect(validateCondition('stat:research=>25')).toContain('无法识别的条件表达式')
```

Add an event regression test proving `ev_author_stolen` is ineligible at research 10 by calling
`isEventEligible()` directly. Keep this regression deterministic; RNG injection belongs to Task 3.

- [ ] **Step 2: Run tests and confirm the current fail-open behavior**

Run: `npm.cmd run test:run -- tests/engine/conditions.test.ts`

Expected: FAIL because `evalSimpleCondition()` treats `>=` as valid-by-default.

- [ ] **Step 3: Implement the single evaluator**

Move condition handling from `state.ts` into `conditions.ts`. Preserve the currently used grammar: numeric stat/flag comparisons, string flag equality, `!`, `&&`, `||`, and parentheses-free expressions. Apply `&&` with higher precedence than `||` by splitting OR groups first and AND terms second.

Unknown identifiers and malformed syntax return `false`; `validateCondition()` returns explicit diagnostics.

- [ ] **Step 4: Remove the duplicate event evaluator**

Import `evalCondition` in both `sceneRunner.ts` and `turnEngine.ts`; delete `evalSimpleCondition`.
Extract `isEventEligible()` in `turnEngine.ts` and make event selection call it. In `validation.ts`,
validate every scene branch condition and every event trigger condition.

- [ ] **Step 5: Run focused and content tests**

Run: `npm.cmd run test:run -- tests/engine/conditions.test.ts`

Expected: all condition tests PASS and current built-in content returns zero condition warnings.

- [ ] **Step 6: Commit**

```powershell
git add src/engine/conditions.ts src/engine/state.ts src/engine/sceneRunner.ts src/engine/turnEngine.ts src/mods/validation.ts tests/engine/conditions.test.ts
git commit -m "fix: unify condition evaluation and reject invalid syntax"
```

---

### Task 3: Inject Deterministic Randomness

**Files:**
- Create: `src/engine/random.ts`
- Create: `tests/engine/events.test.ts`
- Modify: `src/engine/turnEngine.ts`

**Interfaces:**
- Produces: `export type RandomSource = () => number`
- Produces: `export const systemRandom: RandomSource = () => Math.random()`
- Changes: `useAction(state, data, type, rng = systemRandom): TurnResult`

- [ ] **Step 1: Write a failing deterministic event test**

Use `sequenceRng([0, 0])` to force the first eligible event and `sequenceRng([0.99])` to force no event. Assert exact `eventSceneId` and `eventHistory` values.

- [ ] **Step 2: Verify failure before injection**

Run: `npm.cmd run test:run -- tests/engine/events.test.ts`

Expected: FAIL because `useAction` cannot accept an RNG.

- [ ] **Step 3: Thread `RandomSource` through event selection**

Replace every `Math.random()` call in `turnEngine.ts` with the injected function. Do not change event probabilities in this task.

- [ ] **Step 4: Verify deterministic behavior**

Run: `npm.cmd run test:run -- tests/engine/events.test.ts`

Expected: repeated runs produce identical event IDs.

- [ ] **Step 5: Commit**

```powershell
git add src/engine/random.ts src/engine/turnEngine.ts tests/engine/events.test.ts
git commit -m "refactor: inject deterministic event randomness"
```

---

### Task 4: Make Scene Progress Serializable and Migrate Saves

**Files:**
- Modify: `src/engine/types.ts`
- Modify: `src/engine/state.ts`
- Modify: `src/engine/saveSystem.ts`
- Modify: `src/stores/game.ts`
- Create: `tests/engine/saveSystem.test.ts`
- Create: `tests/stores/gameStore.test.ts`

**Interfaces:**
- Adds: `GameStateData.sceneIndex: number`
- Produces: `migrateSave(input: unknown): SaveData | null`
- Invariant: `stateData.sceneId` and `stateData.sceneIndex` are the only persisted scene cursor.

- [ ] **Step 1: Write the cross-stage save regression**

Start a game, advance to the first turn, create an autosave checkpoint, call
`advanceStage('graduate')`, then explicitly call `saveToSlot('scene-regression')`. Inspect
`ivory_save_scene-regression`, create a fresh Pinia store, load that slot, and continue. Assert:

```ts
expect(saved.state.sceneId).toBe('grad_intro')
expect(loaded.currentSceneId).toBe('grad_intro')
expect(loaded.currentLine?.text).toContain('毕业论文')
```

Also assert that `advanceStage()` does not overwrite `ivory_save_auto` while the graduate intro
is still playing. After the intro is fully resolved and the store returns to `turn`, assert that
the autosave is updated at that stable checkpoint.

Also test loading a V1 fixture with no `sceneIndex`; expected migration result is `sceneIndex: 0`.

- [ ] **Step 2: Run and observe the reproduced failure**

Run: `npm.cmd run test:run -- tests/stores/gameStore.test.ts tests/engine/saveSystem.test.ts`

Expected: the explicit scene save still records `title`, proving the dual-source cursor bug; the
automatic-save timing assertion also fails because `advanceStage()` currently writes mid-scene.

- [ ] **Step 3: Move the cursor into `GameStateData`**

Initialize `sceneIndex: 0`. Replace the writable `currentSceneId` and `nodeIndex` refs in the store with access through `stateData.sceneId` and `stateData.sceneIndex`. A small `enterScene(sceneId)` helper must set `phase`, `sceneId`, `sceneIndex`, and clear `pendingNode` together.

- [ ] **Step 4: Save only stable turn checkpoints**

Remove the save immediately before the quarterly meeting and the save while the next-stage intro is still playing. Call `saveGame('auto', state)` in `backToTurn()` only after pending event actions and pending quarterly stories are fully resolved. This guarantees the autosave can resume without serializing module-global pending actions.

- [ ] **Step 5: Implement V2 migration and validation**

Set `SAVE_VERSION = 2`. `migrateSave()` must:

1. reject non-object or missing-state payloads;
2. migrate `semester` to `quarter`;
3. default `sceneIndex` to `0`;
4. default missing arrays/records to safe empty values;
5. return a structured clone so loaded state cannot alias parsed data.

- [ ] **Step 6: Verify save and store tests**

Run: `npm.cmd run test:run -- tests/engine/saveSystem.test.ts tests/stores/gameStore.test.ts`

Expected: V1 migration, corrupt-save rejection, exact scene resume, and cross-stage autosave tests PASS.

- [ ] **Step 7: Commit**

```powershell
git add src/engine/types.ts src/engine/state.ts src/engine/saveSystem.ts src/stores/game.ts tests/engine/saveSystem.test.ts tests/stores/gameStore.test.ts
git commit -m "fix: persist and migrate the canonical scene cursor"
```

---

### Task 5: Replace Log-Only Scripts with Assertions

**Files:**
- Create: `tests/content/contentIntegrity.test.ts`
- Create: `tests/integration/fullJourney.test.ts`
- Delete: `smoke-test.mjs`
- Delete: `content-check.mjs`
- Delete: `test-store.mjs`
- Delete: `test-fullcycle.mjs`
- Delete: `full-run.mjs`

**Interfaces:**
- Consumes: `playUntilStable`, fixed RNG, `validateContent`
- Produces: a deterministic integration gate that must reach a named final ending.

- [ ] **Step 1: Port structural checks as assertions**

Assert that every stage intro/settle scene exists, every branch/choice/effect target exists, every ending reference exists, every stage has enough projects, and `validateContent()` returns `[]`.

- [ ] **Step 2: Write a full-journey test that fails at loop exhaustion**

Use first-choice story decisions and a fixed RNG that suppresses events. At every stage, select an unpublished project and perform research actions until settlement. The test must assert this exact chain:

```ts
expect(visitedStages).toEqual([
  'undergrad', 'graduate', 'master', 'phd',
  'postdoc', 'lecturer', 'associate', 'professor'
])
expect(store.ended?.mini).toBe(false)
expect(getContent().endings[store.ended!.endingId]).toBeDefined()
```

If any guard limit is reached, throw with stage, quarter, scene and pending-node details.

- [ ] **Step 3: Run the new suite before deleting legacy scripts**

Run: `npm.cmd run test:run`

Expected: all tests PASS, including a real professor-stage final ending.

- [ ] **Step 4: Delete obsolete scripts and verify package entry points**

Remove all five root `.mjs` diagnostic scripts. Run:

```powershell
npm.cmd run test:run
npm.cmd run build
```

Expected: both commands exit 0; no direct Node TypeScript imports remain.

- [ ] **Step 5: Commit**

```powershell
git add tests smoke-test.mjs content-check.mjs test-store.mjs test-fullcycle.mjs full-run.mjs
git commit -m "test: replace diagnostic scripts with asserted regression suite"
```

---

## Acceptance Gate

Run:

```powershell
npm.cmd run test:run
npm.cmd run build
git status --short
```

Expected:

- all Vitest tests pass deterministically on Node 24;
- a cross-stage autosave resumes at `grad_intro`, never `title`;
- `stat:research>=25` is false at 24 and true at 25;
- the integration test reaches a defined non-mini professor ending;
- build succeeds and the worktree contains only intended changes.

