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
  REVIEW_ACCEPT_RATE,
  REVIEW_ACCEPT_RATE_MAX,
  REVIEW_ACCEPT_RATE_MIN,
  REVIEW_JOURNAL_DOWNGRADE,
  REVIEW_MAJOR_REVISION_PROGRESS,
  REVIEW_MAJOR_REVISION_RATE,
  REVIEW_NETWORK_BONUS_MAX,
  REVIEW_REJECTION_PROGRESS,
  REVIEW_RESEARCH_BONUS_MAX,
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
  const stageIndexBefore = project.stageIndex
  const stageBefore = def.stages[stageIndexBefore]
  const papersBefore = state.papers.length
  let paper = advanceProject(state, def, amount)
  const logs = [`课题「${def.title}」推进`]
  if (stageBefore === 'submit' && project.stageIndex !== stageIndexBefore) {
    const outcome = resolveReview(state, def, project, rng)
    logs.push(reviewOutcomeLog(project, outcome))
    paper = state.papers[papersBefore] ?? null
  }
  return {
    performed: true,
    logs,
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
    reviewRound: 0,
    reviewStatus: 'not_submitted',
    currentJournal: def.targetJournal,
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

  ps.progress = Math.min(100, ps.progress + amount)
  if (ps.progress < 100) return null

  ps.stageIndex += 1
  if (ps.stageIndex < def.stages.length) {
    ps.progress = 0
    if (def.stages[ps.stageIndex - 1] === 'paper') ps.reviewStatus = 'not_submitted'
    return null
  }

  return publishProject(state, def, ps)
}

/** 同步结算一轮审稿；投稿完成时恰好调用一次。 */
export function resolveReview(
  state: GameStateData,
  def: ProjectDef,
  project: ProjectState,
  rng: RandomSource
): 'accept' | 'major_revision' | 'reject' {
  project.reviewRound += 1
  project.reviewStatus = 'under_review'

  const acceptance = Math.max(
    REVIEW_ACCEPT_RATE_MIN,
    Math.min(
      REVIEW_ACCEPT_RATE_MAX,
      REVIEW_ACCEPT_RATE[project.currentJournal]
        + state.stats.research / 100 * REVIEW_RESEARCH_BONUS_MAX
        + state.stats.network / 100 * REVIEW_NETWORK_BONUS_MAX
    )
  )
  if (rng() < acceptance) {
    publishProject(state, def, project)
    return 'accept'
  }

  const paperStageIndex = def.stages.indexOf('paper')
  project.stageIndex = paperStageIndex >= 0 ? paperStageIndex : 0
  if (rng() < REVIEW_MAJOR_REVISION_RATE) {
    project.progress = REVIEW_MAJOR_REVISION_PROGRESS
    project.reviewStatus = 'major_revision'
    return 'major_revision'
  }

  project.progress = REVIEW_REJECTION_PROGRESS
  project.reviewStatus = 'not_submitted'
  project.currentJournal = REVIEW_JOURNAL_DOWNGRADE[project.currentJournal]
  return 'reject'
}

function publishProject(
  state: GameStateData,
  def: ProjectDef,
  project: ProjectState
): PaperRecord {
  const publishStageIndex = def.stages.indexOf('publish')
  project.stageIndex = publishStageIndex >= 0 ? publishStageIndex : def.stages.length - 1
  project.progress = 100
  project.done = true
  const coeff = AUTHOR_RANK_COEFF[Math.min(project.authorRank, 3) - 1] ?? 0.3
  const paper: PaperRecord = {
    id: `paper_${Date.now()}`,
    projectId: def.id,
    title: def.title,
    journal: project.currentJournal,
    authorRank: project.authorRank,
    reputation: Math.round(def.reputationReward * coeff),
    stage: state.stage
  }
  state.papers.push(paper)
  state.stats.reputation = Math.min(100, state.stats.reputation + paper.reputation)
  // 记录职业累计成果,仅供最终结算使用
  state.flags['paperCount'] = state.papers.length
  if (def.tags?.includes('breakthrough')) {
    const savedCount = state.flags['breakthroughPaperCount']
    const currentCount = typeof savedCount === 'number' && Number.isFinite(savedCount)
      ? Math.max(0, Math.trunc(savedCount))
      : 0
    state.flags['breakthroughPaperCount'] = currentCount + 1
  }
  const tiers = ['C', 'B', 'A', 'top']
  const curIdx = tiers.indexOf(paper.journal)
  const bestIdx = tiers.indexOf(String(state.flags['bestJournal'] ?? 'C'))
  if (curIdx > bestIdx) state.flags['bestJournal'] = paper.journal
  return paper
}

function reviewOutcomeLog(
  project: ProjectState,
  outcome: 'accept' | 'major_revision' | 'reject'
): string {
  switch (outcome) {
    case 'accept':
      return `审稿第${project.reviewRound}轮：稿件被[${project.currentJournal}]接受`
    case 'major_revision':
      return `审稿第${project.reviewRound}轮：收到大修意见，论文需修改后重投`
    case 'reject':
      return `审稿第${project.reviewRound}轮：稿件被拒，转投[${project.currentJournal}]`
  }
}

/** 根据审稿状态与当前流水线段生成玩家提示。 */
export function reviewStatusMessage(project: ProjectState, def: ProjectDef): string | null {
  if (project.reviewRound === 0) return null
  if (project.reviewStatus === 'under_review') return '稿件正在审稿中'

  const stage = def.stages[project.stageIndex]
  if (stage === 'submit') return '待重新投稿'
  if (stage !== 'paper') return null
  if (project.reviewStatus === 'major_revision') return '大修：请修改论文后重新投稿'
  return project.currentJournal === def.targetJournal
    ? '稿件被拒：修改后可重新投稿'
    : '稿件被拒：修改后转投当前期刊'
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
