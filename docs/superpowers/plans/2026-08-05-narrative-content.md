# Narrative and Content Coherence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 统一学术生涯时间线、人物与研究方向，补足关键季度内容，限制事件适用阶段，并让所有保留结局可达且符合玩家长期选择。

**Architecture:** 内容仍保持数据驱动，不向引擎硬编码剧情。以一条“能源与功能材料”主线贯穿课题，以阶段里程碑场景替代每季度重复文本；事件通过明确阶段数组和角色语境分组；终局条件由可测试的长期指标组合决定。

**Tech Stack:** TypeScript 内容数据、现有 Scene/Choice/Condition 系统、Vitest 内容图验证；依赖稳定性计划和玩法计划。

## Global Constraints

- 必须先完成 `2026-08-05-stability-foundation.md` 和 `2026-08-05-gameplay-progression.md`。
- 保持八阶段 ID 不变，以兼容存档和现有 UI。
- 主线研究方向统一为“能源与功能材料”，跨方向必须在剧情中有导师、合作或转向解释。
- 每个阶段至少有入口、一个中期里程碑、一个临近结算里程碑和结算场景。
- 早期退出继续使用无 `nextStage` 的小结局；教授阶段大结局只保留实际可达的定义。
- 不新增图片资产；新场景复用现有背景和角色。

---

## File Map

- Create `docs/CONTENT_TIMELINE.md`: 阶段年份、主角年龄区间、研究方向、人物关系和里程碑表。
- Create `tests/content/timeline.test.ts`: 场景季度、人物称谓和里程碑覆盖测试。
- Create `tests/content/eventScopes.test.ts`: 每个事件阶段范围和场景语境测试。
- Create `tests/content/endingReachability.test.ts`: 每个保留结局的可达状态夹具。
- Modify `src/engine/types.ts`: 事件支持 `stages?: StageId[]`；课题支持 `tags?: string[]`。
- Modify `src/content/characters.ts`: 固化人物姓名和随阶段变化的称谓数据。
- Modify `src/content/projects.ts`: 统一课题主线及项目标签。
- Modify `src/content/events.ts`: 重设阶段范围和一次性规则。
- Modify `src/content/scenes.ts`: 本科、通用组会及学生阶段事件文本。
- Modify `src/content/scenes_career.ts`: 毕业、硕士、博士和教授终局。
- Modify `src/content/scenes_career2.ts`: 博后、讲师、副教授及教师阶段事件。
- Modify `src/content/endings.ts`: 删除死结局并校准终局描述。
- Modify `src/engine/researchEngine.ts`: 发表时累计突破性成果计数。
- Modify `src/mods/validation.ts`: 里程碑、事件阶段和结局可达性静态检查。

---

### Task 1: Lock the Canonical Timeline and Character Bible

**Files:**
- Create: `docs/CONTENT_TIMELINE.md`
- Create: `tests/content/timeline.test.ts`
- Modify: `src/content/characters.ts`
- Modify: `src/content/scenes.ts`
- Modify: `src/content/scenes_career.ts`

**Interfaces:**
- Produces: the canonical mapping used by all later content tasks.
- Keeps character IDs: `mentor`, `senior`, `dean`, `colleague`, `student`.

- [ ] **Step 1: Write the timeline contract**

Document this exact chronology:

| Stage | Career meaning | Duration | Narrative focus |
|---|---|---|---|
| undergrad | 本科前三年 | 12 quarters | 入组、基础训练、方向选择 |
| graduate | 本科第四年 | 4 quarters | 毕业设计、升学或退出 |
| master | 硕士 | 8–12 quarters | 独立子课题、首次正式投稿 |
| phd | 博士 | 20–28 quarters | 原创课题、合作竞争、毕业压力 |
| postdoc | 博士后 | 4–8 quarters | 独立方向、基金和教职选择 |
| lecturer | 讲师 | 8–12 quarters | 教学科研冲突、非升即走 |
| associate | 副教授 | 12–20 quarters | 团队、基金、正高评审 |
| professor | 教授/PI | 16–40 quarters | 学术传承、伦理、最终影响 |

Fix identities: mentor is always `陈教授`; `林师姐` is the senior; `老赵` addresses the player as `老周`, which establishes the player surname as 周.

- [ ] **Step 2: Add failing copy-consistency tests**

Assert no dialogue contains `林教授`; every speaker ID exists; the PhD normal settlement does not claim five years before quarter 20; undergrad completion text does not claim the entire degree ended before the graduate stage.

- [ ] **Step 3: Correct contradictory copy**

Change the opening reference from `林教授` to `陈教授`. Rewrite undergrad settlement as“前三年的科研探索告一段落，毕业年即将开始”。Keep graduate settlement as the actual bachelor graduation. Align PhD normal and forced endings with five-year and seven-year boundaries.

- [ ] **Step 4: Run and commit**

Run: `npm.cmd run test:run -- tests/content/timeline.test.ts`

```powershell
git add docs/CONTENT_TIMELINE.md src/content/characters.ts src/content/scenes.ts src/content/scenes_career.ts tests/content/timeline.test.ts
git commit -m "content: establish a consistent academic career timeline"
```

---

### Task 2: Unify the Research Identity

**Files:**
- Modify: `src/engine/types.ts`
- Modify: `src/content/projects.ts`
- Modify: `src/content/scenes.ts`
- Modify: `src/content/scenes_career.ts`
- Modify: `src/content/scenes_career2.ts`
- Create: `tests/content/projects.test.ts`

**Interfaces:**
- Adds: `ProjectDef.tags?: ('energy-materials' | 'device' | 'theory' | 'industry' | 'breakthrough')[]`
- Produces: a coherent project progression used by final-ending conditions.

- [ ] **Step 1: Write project coherence tests**

Assert each stage has at least one `energy-materials` project; every `top` project has either `breakthrough` or `device`; teaching is not represented as a journal research pipeline project.

- [ ] **Step 2: Apply the canonical project progression**

Keep or rename projects to this sequence:

- undergraduate: detergent basics → nanomaterial synthesis → perovskite stability;
- graduate: perovskite sample preparation and instrument optimization;
- master: lithium-ion anode modification / photocatalytic pollutant degradation;
- PhD: 2D heterojunction photoelectric transport / perovskite interface mechanisms;
- postdoc: interface passivation / quantum-dot electroluminescence;
- lecturer: flexible perovskite device integration / operando characterization;
- associate: heterojunction water splitting / single-molecule transport as a collaboration branch;
- professor: photovoltaic pilot scale / AI-assisted materials discovery.

Replace `教学相长:翻转课堂实验教学改革` with `原位表征揭示器件衰减机制`; preserve teaching pressure as a lecturer event rather than a paper pipeline.

Tag `proj_postdoc_top`, `proj_assoc_top`, and `proj_prof_cross` with `breakthrough`; tag all remaining projects with at least one non-breakthrough domain tag.

- [ ] **Step 3: Add transition explanations**

At the PhD and associate entrances, add one or two lines explaining the move from chemistry experiments to condensed-matter characterization and the single-molecule collaboration. This prevents unexplained discipline hopping.

- [ ] **Step 4: Verify and commit**

Run: `npm.cmd run test:run -- tests/content/projects.test.ts tests/content/contentIntegrity.test.ts`

```powershell
git add src/engine/types.ts src/content/projects.ts src/content/scenes.ts src/content/scenes_career.ts src/content/scenes_career2.ts tests/content/projects.test.ts
git commit -m "content: unify projects around an energy materials career"
```

---

### Task 3: Add Milestone Stories without Repeating Every Quarter

**Files:**
- Modify: `src/content/scenes.ts`
- Modify: `src/content/scenes_career.ts`
- Modify: `src/content/scenes_career2.ts`
- Modify: `src/stores/game.ts`
- Extend: `tests/content/timeline.test.ts`

**Interfaces:**
- Adds optional milestone lookup convention: `{stage}_q_{quarter}`.
- Keeps quarterly meeting as fallback when no milestone exists.

- [ ] **Step 1: Add failing milestone coverage assertions**

Assert these scene IDs exist:

```text
undergrad_q_2, undergrad_q_6, undergrad_q_10, undergrad_q_12
graduate_q_2, graduate_q_4
master_q_2, master_q_6, master_q_10
phd_q_3, phd_q_10, phd_q_20, phd_q_26
postdoc_q_2, postdoc_q_6
lecturer_q_2, lecturer_q_6, lecturer_q_10
associate_q_2, associate_q_8, associate_q_16
professor_q_4, professor_q_12, professor_q_24, professor_q_36
```

- [ ] **Step 2: Write milestone purposes**

Each scene must advance one of these threads rather than merely announcing a quarter:

- competence: learning instruments, owning a method, mentoring others;
- relationship: mentor trust, senior rivalry, student responsibility;
- institution: grants, hiring, assessment, ethics and leadership;
- life: health, family, geographic mobility and work-life choices.

Every milestone contains at least one choice whose effect is later read by another scene or ending condition. Remove flags such as `motivated` and `grantApplied` unless a later scene consumes them.

Move the substance of the existing `undergrad_q_13` and `undergrad_q_16` scenes into `graduate_q_2` and `graduate_q_4`, then delete the obsolete IDs so the 12-quarter undergraduate stage has no unreachable year-four scenes.

- [ ] **Step 3: Reduce mandatory meeting fatigue**

Change quarterly scheduling so milestone quarters play the milestone first and skip the generic meeting unless the milestone explicitly chains to it. On non-milestone quarters, play the generic meeting. This limits repetitive meetings to at most two consecutive appearances.

- [ ] **Step 4: Verify milestone and flag use**

Extend content validation to report flags that are written but never read. Run:

`npm.cmd run test:run -- tests/content/timeline.test.ts tests/content/contentIntegrity.test.ts`

- [ ] **Step 5: Commit**

```powershell
git add src/content/scenes.ts src/content/scenes_career.ts src/content/scenes_career2.ts src/stores/game.ts src/mods/validation.ts tests/content/timeline.test.ts
git commit -m "content: add career milestones and reduce meeting repetition"
```

---

### Task 4: Scope Events to Plausible Career Stages

**Files:**
- Modify: `src/engine/types.ts`
- Modify: `src/engine/turnEngine.ts`
- Modify: `src/content/events.ts`
- Modify: `src/content/scenes.ts`
- Modify: `src/content/scenes_career2.ts`
- Create: `tests/content/eventScopes.test.ts`

**Interfaces:**
- Replaces: `EventTrigger.stage?: StageId`
- With: `EventTrigger.stages?: StageId[]`

- [ ] **Step 1: Write the scope matrix as tests**

Use these exact scopes:

| Event | Stages |
|---|---|
| course clash | undergrad, graduate, master |
| device grabbed | undergrad, graduate, master, phd |
| data scooped | master, phd, postdoc |
| author stolen | undergrad, graduate, master, phd |
| mentor guide | undergrad, graduate, master, phd |
| funding cut | master, phd, postdoc, lecturer, associate, professor |
| mate leave | undergrad, graduate, master, phd |
| dinner | undergrad, graduate, master, phd, postdoc |
| group rivalry | master, phd, postdoc |
| conference | master, phd, postdoc, lecturer, associate |
| postdoc report | postdoc |
| lecturer student | lecturer |
| associate fund | associate |
| professor whistle | professor |

- [ ] **Step 2: Support multi-stage triggers**

Filter candidates with `stages.includes(state.stage)`. Migration of mod content is not needed because `stage` was never persisted; validation should warn when a mod still uses the old field.

- [ ] **Step 3: Correct event narration**

Ensure every event speaker relationship matches its allowed stages. Professor-stage funding cuts must refer to the player’s lab budget, not the player’s wallet; lecturer-student events must position the player as teacher.

- [ ] **Step 4: Verify and commit**

Run: `npm.cmd run test:run -- tests/content/eventScopes.test.ts tests/engine/eventScheduler.test.ts`

```powershell
git add src/engine/types.ts src/engine/turnEngine.ts src/content/events.ts src/content/scenes.ts src/content/scenes_career2.ts tests/content/eventScopes.test.ts
git commit -m "content: scope random events to plausible career stages"
```

---

### Task 5: Make Choices Persistent and Consequential

**Files:**
- Modify: `src/engine/types.ts`
- Modify: `src/engine/state.ts`
- Modify: `src/mods/validation.ts`
- Modify: `src/content/scenes.ts`
- Modify: `src/content/scenes_career.ts`
- Modify: `src/content/scenes_career2.ts`
- Create: `tests/content/choiceConsequences.test.ts`

**Interfaces:**
- Produces flags: `route_integrity`, `route_collaboration`, `route_mentorship`, `route_balance`, each stored as integer counters.
- Consumes these flags in later milestone and ending conditions.
- Adds: `EffectMap.flagDeltas?: Record<string, number>`.

- [ ] **Step 1: Define four long-term axes**

Use numeric flags initialized implicitly at zero:

- integrity: transparent data handling, responsible investigation;
- collaboration: sharing credit, conferences, cross-team work;
- mentorship: helping juniors and protecting students;
- balance: rest, boundaries and sustainable career choices.

- [ ] **Step 2: Add consequence tests**

For each axis, assert at least three choices increase it and at least one later scene branches on it. Assert no route flag is write-only.

- [ ] **Step 3: Add additive flag effects**

Extend `applyEffects()` so `flagDeltas` adds to the numeric current value, defaulting missing flags to zero. Reject non-finite deltas during content validation. Route choices must use `flagDeltas`, not overwrite counters through `flags`.

- [ ] **Step 4: Rewrite repeated no-consequence choices**

The generic meeting’s boast option must require actual project progress to receive a benefit; otherwise it reduces reputation or mentor trust. Event choices should update one route axis in addition to immediate stats.

- [ ] **Step 5: Verify and commit**

Run: `npm.cmd run test:run -- tests/content/choiceConsequences.test.ts tests/content/contentIntegrity.test.ts`

```powershell
git add src/engine/types.ts src/engine/state.ts src/mods/validation.ts src/content/scenes.ts src/content/scenes_career.ts src/content/scenes_career2.ts tests/content/choiceConsequences.test.ts
git commit -m "content: carry player choices across the academic career"
```

---

### Task 6: Rebuild Final Ending Reachability

**Files:**
- Modify: `src/content/endings.ts`
- Modify: `src/content/scenes_career.ts`
- Modify: `src/engine/researchEngine.ts`
- Modify: `src/mods/validation.ts`
- Create: `tests/content/endingReachability.test.ts`

**Interfaces:**
- Consumes: career paper totals, reputation, network, mental, project `breakthrough` tags, and four route flags.
- Produces: five professor-stage final endings plus terminal mini endings for early exits.

- [ ] **Step 1: Remove dead final definitions**

Delete `end_industry`, `end_work`, and `end_dropout`; early industry, employment and dropout outcomes remain terminal mini endings. Keep `end_nobel`, `end_academician`, `end_tower`, `end_layflat`, and `end_broker`.

- [ ] **Step 2: Define reachable and distinct conditions**

Evaluate in this order:

1. Nobel: at least two published papers tagged `breakthrough`, reputation ≥90, integrity ≥3.
2. Academician: reputation ≥85, network ≥60, mentorship ≥2.
3. Broker: network ≥85, integrity ≤0.
4. Lay-flat professor: mental ≥70, balance ≥3, reputation <85.
5. Tower: fallback for any professor-stage completion.

Add a career counter `breakthroughPaperCount` when a tagged project publishes; do not infer Nobel-worthiness solely from journal tier.

- [ ] **Step 3: Write one fixture per ending**

Each fixture must enter `final_settle`, auto-play branches, and assert its exact ending ID. Also enumerate `endings` and assert every ID is reached by one fixture.

- [ ] **Step 4: Validate terminal content**

Extend validation to report final endings with no referencing `end` node and referenced ending IDs with no definition.

- [ ] **Step 5: Run and commit**

Run: `npm.cmd run test:run -- tests/content/endingReachability.test.ts tests/content/contentIntegrity.test.ts`

```powershell
git add src/content/endings.ts src/content/scenes_career.ts src/engine/researchEngine.ts src/mods/validation.ts tests/content/endingReachability.test.ts
git commit -m "content: make every final ending distinct and reachable"
```

---

### Task 7: Full Narrative QA and Documentation Sync

**Files:**
- Modify: `docs/DESIGN.md`
- Modify: `docs/CONTENT_TIMELINE.md`
- Extend: `tests/integration/fullJourney.test.ts`
- Extend: `tests/integration/progressionBalance.test.ts`

**Interfaces:**
- Consumes: all content and mechanics from previous tasks.
- Produces: reproducible route transcripts for at least three careers.

- [ ] **Step 1: Add route transcript collection**

Record stage, quarter, scene ID, choice text, project, paper, mini ending and final ending for each integration run. On failure, print the last 20 transitions.

- [ ] **Step 2: Verify three coherent routes**

- Research-star route reaches Nobel or Academician without skipping required milestones.
- Network-first low-integrity route reaches Broker.
- Balanced route reaches Lay-flat Professor or Tower.

No route may display student-only events after postdoc or replay the undergraduate title scene after a save/load cycle.

- [ ] **Step 3: Run copy scans**

Search for contradictory names and obsolete terminology:

```powershell
rg -n "林教授|学期|nextquarter|本科结束|五年之期" src docs
```

Every match must either be intentionally documented or corrected. Search for unused content IDs via the content integrity test.

- [ ] **Step 4: Synchronize documentation**

Update `DESIGN.md` with the final timeline, action pipeline, event scope, route axes and five final endings. Ensure `CONTENT_TIMELINE.md` matches actual stage constants.

- [ ] **Step 5: Run the release gate and commit**

Run:

```powershell
npm.cmd run test:run
npm.cmd run build
git status --short
```

```powershell
git add docs src tests
git commit -m "docs: synchronize narrative design and verified career routes"
```

---

## Acceptance Gate

- 本科前三年与毕业年不再重复计时，博士文本与20/28季度边界一致。
- 陈教授、林师姐、老赵和玩家“老周”的称谓全程一致。
- 每个阶段都有入口、中期、临近结算和结算内容。
- 研究主线具有连续性，跨领域项目有明确合作剧情。
- 学生事件不会在教授阶段出现，每季度最多一个事件。
- 所有长期选择轴至少被一个后续场景和一个终局条件读取。
- 五个大结局各有一条自动化可达路径；所有早退结果由终止型小结局承载。
- 三条完整路线通过测试，生产构建成功。
