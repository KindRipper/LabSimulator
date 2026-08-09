import type {
  ActionType,
  EffectMap,
  GameStateData,
  StatKey,
  StatValue
} from './types'

export const DEFAULT_STATS: StatValue = {
  research: 10,
  network: 10,
  mental: 50,
  money: 50,
  reputation: 0
}

export const STAT_LABELS: Record<StatKey, string> = {
  research: '科研力',
  network: '人脉',
  mental: '心态',
  money: '资金',
  reputation: '声望'
}

/** 每季度行动点数 */
export const DEFAULT_ACTION_POINTS = 4

/** 行动定义 */
export const ACTION_DEFS: {
  type: ActionType
  label: string
  desc: string
  cost: number
}[] = [
  { type: 'experiment', label: '做实验', desc: '推进课题进度', cost: 1 },
  { type: 'analyze', label: '整理数据', desc: '分析实验数据', cost: 1 },
  { type: 'write', label: '写论文', desc: '撰写研究成果', cost: 1 },
  { type: 'submit', label: '投稿', desc: '投稿并跟进审稿', cost: 1 },
  { type: 'study', label: '上课学习', desc: '科研力 +', cost: 1 },
  { type: 'social', label: '社交应酬', desc: '人脉 +', cost: 1 },
  { type: 'rest', label: '休息放松', desc: '心态 +', cost: 1 },
  { type: 'work', label: '打工赚钱', desc: '资金 +', cost: 1 }
]

export function createInitialState(): GameStateData {
  return {
    stage: 'undergrad',
    sceneId: 'title',
    sceneIndex: 0,
    stats: { ...DEFAULT_STATS },
    flags: {},
    miniEndings: {},
    phase: 'scene',
    quarter: 1,
    actionsLeft: DEFAULT_ACTION_POINTS,
    actionPoints: DEFAULT_ACTION_POINTS,
    projects: [],
    papers: [],
    eventHistory: [],
    eventTriggeredQuarter: null,
    pendingEventActions: null,
    pendingQuarterStory: null
  }
}

/** 应用效果映射到状态 */
export function applyEffects(state: GameStateData, effects: EffectMap): string[] {
  const logs: string[] = []
  if (effects.stats) {
    for (const [rawKey, delta] of Object.entries(effects.stats)) {
      const k = rawKey as StatKey
      state.stats[k] = Math.max(0, Math.min(100, state.stats[k] + (delta ?? 0)))
      logs.push(`${STAT_LABELS[k]} ${(delta ?? 0) >= 0 ? '+' : ''}${delta}`)
    }
  }
  if (effects.flags) {
    for (const [key, value] of Object.entries(effects.flags)) {
      state.flags[key] = value
    }
  }
  if (effects.flagDeltas) {
    for (const [key, delta] of Object.entries(effects.flagDeltas)) {
      const current = state.flags[key]
      state.flags[key] = (typeof current === 'number' && Number.isFinite(current) ? current : 0) + delta
    }
  }
  return logs
}
