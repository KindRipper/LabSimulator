import type { JournalTier } from './types'

export const RESEARCH_MENTAL_COST = 1
export const WORK_MENTAL_COST = 2
export const REST_RECOVERY = 10
export const WORK_INCOME = 12
export const EXPERIMENT_MONEY_COST = { low: 1, medium: 2, high: 4 } as const
export const STUDY_INSIGHT_BONUS = 0.15
export const EVENT_CHANCE_PER_ACTION = 0.12

export const STUDY_RESEARCH_GAIN = 2
export const SOCIAL_NETWORK_GAIN = 2
export const EXPERIMENT_RESEARCH_GAIN = 1

export const LOW_MENTAL_THRESHOLD = 20
export const LOW_MENTAL_PROGRESS_MULTIPLIER = 0.5
export const MIN_RESEARCH_PROGRESS = 15
export const RESEARCH_PROGRESS_BASE = 35
export const DIFFICULTY_PROGRESS_PENALTY = 3
export const RESEARCH_PROGRESS_STAT_SCALE = 80

export const REVIEW_ACCEPT_RATE: Record<JournalTier, number> = {
  C: 0.75,
  B: 0.55,
  A: 0.35,
  top: 0.15
}
export const REVIEW_MAJOR_REVISION_RATE = 0.35
export const REVIEW_RESEARCH_BONUS_MAX = 0.15
export const REVIEW_NETWORK_BONUS_MAX = 0.05
export const REVIEW_ACCEPT_RATE_MIN = 0.1
export const REVIEW_ACCEPT_RATE_MAX = 0.9
export const REVIEW_MAJOR_REVISION_PROGRESS = 60
export const REVIEW_REJECTION_PROGRESS = 35
export const REVIEW_JOURNAL_DOWNGRADE: Record<JournalTier, JournalTier> = {
  top: 'A',
  A: 'B',
  B: 'C',
  C: 'C'
}

export function experimentMoneyCost(difficulty: number): number {
  if (difficulty <= 3) return EXPERIMENT_MONEY_COST.low
  if (difficulty <= 6) return EXPERIMENT_MONEY_COST.medium
  return EXPERIMENT_MONEY_COST.high
}
