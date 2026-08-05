import type {
  ActionType,
  GameData,
  GameStateData,
  PaperRecord,
  PipelineStageId,
  ProjectDef,
  ProjectState
} from './types'
import type { RandomSource } from './random'
import {
  DIFFICULTY_PROGRESS_PENALTY,
  EXPERIMENT_RESEARCH_GAIN,
  LOW_MENTAL_PROGRESS_MULTIPLIER,
  LOW_MENTAL_THRESHOLD,
  MIN_RESEARCH_PROGRESS,
  RESEARCH_MENTAL_COST,
  RESEARCH_PROGRESS_BASE,
  RESEARCH_PROGRESS_STAT_SCALE,
  STUDY_INSIGHT_BONUS,
  experimentMoneyCost
} from './balance'

export const PIPELINE_LABELS: Record<string, string> = {
  experiment: '实验',
  data: '数据整理',
  paper: '撰写论文',
  submit: '投稿',
  publish: '发表'
}

/** 署名系数:一作 100%,共作 60%,参与 30% */
export const AUTHOR_RANK_COEFF = [1, 0.6, 0.3]

export interface ResearchActionResult {
  performed: boolean
  logs: string[]
  reason?: string
  paper?: PaperRecord
}

const REQUIRED_ACTION_REASONS: Record<Exclude<ActionType, 'study' | 'social' | 'rest' | 'work'>, string> = {
  experiment: '当前阶段需要做实验',
  analyze: '当前阶段需要整理数据',
  write: '当前阶段需要写论文',
  submit: '当前阶段需要投稿'
}

type ResearchAction = keyof typeof REQUIRED_ACTION_REASONS

export function isResearchAction(action: ActionType): action is ResearchAction {
  return action in REQUIRED_ACTION_REASONS
}

export function requiredAction(stage: PipelineStageId): ActionType | null {
  switch (stage) {
    case 'experiment':
      return 'experiment'
    case 'data':
      return 'analyze'
    case 'paper':
      return 'write'
    case 'submit':
    case 'publish':
      return 'submit'
  }
}

export function researchActionBlockReason(
  state: GameStateData,
  data: GameData,
  action: ResearchAction
): string | null {
  const def = findActiveProject(state, data)
  const project = getActiveProjectState(state)
  if (!def || !project) return '没有进行中的课题'

  const stage = def.stages[project.stageIndex]
  const required = requiredAction(stage)
  if (action !== required) {
    return required && isResearchAction(required)
      ? REQUIRED_ACTION_REASONS[required]
      : '当前课题无法继续推进'
  }

  if (action === 'experiment' && state.stats.money < experimentMoneyCost(def.difficulty)) {
    return '资金不足'
  }
  return null
}

export function performResearchAction(
  state: GameStateData,
  data: GameData,
  action: Extract<ActionType, 'experiment' | 'analyze' | 'write' | 'submit'>,
  rng: RandomSource
): ResearchActionResult {
  void rng
  const reason = researchActionBlockReason(state, data, action)
  if (reason) return { performed: false, logs: [], reason }

  const def = findActiveProject(state, data)
  const project = getActiveProjectState(state)
  if (!def || !project) return { performed: false, logs: [], reason: '没有进行中的课题' }

  const experimentCost = action === 'experiment' ? experimentMoneyCost(def.difficulty) : 0

  const mentalFactor = state.stats.mental < LOW_MENTAL_THRESHOLD
    ? LOW_MENTAL_PROGRESS_MULTIPLIER
    : 1
  const insightFactor = state.flags.insight ? 1 + STUDY_INSIGHT_BONUS : 1
  const base = Math.max(
    MIN_RESEARCH_PROGRESS,
    RESEARCH_PROGRESS_BASE - def.difficulty * DIFFICULTY_PROGRESS_PENALTY
  )
  const amount = Math.round(
    base * (1 + state.stats.research / RESEARCH_PROGRESS_STAT_SCALE) * mentalFactor * insightFactor
  )
  state.stats.mental = Math.max(0, state.stats.mental - RESEARCH_MENTAL_COST)
  state.stats.money = Math.max(0, state.stats.money - experimentCost)
  if (state.flags.insight) delete state.flags.insight
  if (action === 'experiment') {
    state.stats.research = Math.min(100, state.stats.research + EXPERIMENT_RESEARCH_GAIN)
  }
  const paper = advanceProject(state, def, amount)
  return {
    performed: true,
    logs: [`课题「${def.title}」推进`],
    ...(paper ? { paper } : {})
  }
}

/** 开始一个新课题(同时只能进行一个) */
export function addProject(state: GameStateData, def: ProjectDef): void {
  const ps: ProjectState = {
    projectId: def.id,
    stageIndex: 0,
    progress: 0,
    frozen: 0,
    authorRank: 1,
    done: false
  }
  state.projects = state.projects.filter((p) => !p.done)
  state.projects.push(ps)
}

/** 推进当前课题进度,返回是否完成发表 */
export function advanceProject(
  state: GameStateData,
  def: ProjectDef,
  amount: number
): PaperRecord | null {
  const ps = state.projects.find((p) => !p.done && p.projectId === def.id)
  if (!ps) return null

  if (ps.frozen > 0) {
    ps.frozen -= 1
    return null
  }

  ps.progress += amount

  while (ps.progress >= 100) {
    ps.progress -= 100
    ps.stageIndex += 1
    if (ps.stageIndex >= def.stages.length) {
      // 全部完成,发表!
      ps.stageIndex = def.stages.length - 1
      ps.progress = 100
      ps.done = true
      const coeff = AUTHOR_RANK_COEFF[Math.min(ps.authorRank, 3) - 1] ?? 0.3
      const paper: PaperRecord = {
        id: `paper_${Date.now()}`,
        projectId: def.id,
        title: def.title,
        journal: def.targetJournal,
        authorRank: ps.authorRank,
        reputation: Math.round(def.reputationReward * coeff),
        stage: state.stage
      }
      state.papers.push(paper)
      state.stats.reputation = Math.min(100, state.stats.reputation + paper.reputation)
      // 记录职业累计成果,仅供最终结算使用
      state.flags['paperCount'] = state.papers.length
      const tiers = ['C', 'B', 'A', 'top']
      const curIdx = tiers.indexOf(paper.journal)
      const bestIdx = tiers.indexOf(String(state.flags['bestJournal'] ?? 'C'))
      if (curIdx > bestIdx) state.flags['bestJournal'] = paper.journal
      return paper
    }
  }
  return null
}

/** 实验进度回退(设备被抢、数据丢失等) */
export function regressProject(state: GameStateData, def: ProjectDef, amount: number): void {
  const ps = state.projects.find((p) => !p.done && p.projectId === def.id)
  if (!ps) return
  ps.progress = Math.max(0, ps.progress - amount)
}

/** 冻结课题指定行动数 */
export function freezeProject(state: GameStateData, def: ProjectDef, turns: number): void {
  const ps = state.projects.find((p) => !p.done && p.projectId === def.id)
  if (!ps) return
  ps.frozen += turns
}

/** 署名降级(老师抢一作等),一作→共作→参与 */
export function downgradeAuthor(state: GameStateData, def: ProjectDef): void {
  const ps = state.projects.find((p) => !p.done && p.projectId === def.id)
  if (!ps) return
  ps.authorRank = Math.min(3, ps.authorRank + 1)
}

export function findActiveProject(state: GameStateData, data: GameData): ProjectDef | null {
  const ps = state.projects.find((p) => !p.done)
  if (!ps) return null
  return data.projects[ps.projectId] ?? null
}

export function getActiveProjectState(state: GameStateData): ProjectState | null {
  return state.projects.find((p) => !p.done) ?? null
}

/** 目标期刊展示名 */
export const JOURNAL_LABELS: Record<string, string> = {
  C: '普刊',
  B: '核心期刊',
  A: '顶会/顶刊',
  top: 'Nature/Science 级'
}
