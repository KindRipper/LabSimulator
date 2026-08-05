import type { GameStateData, JournalTier, StageDef } from './types'

const JOURNAL_RANK: Record<JournalTier, number> = {
  C: 0,
  B: 1,
  A: 2,
  top: 3
}

export function getStageMetrics(state: GameStateData): {
  papers: number
  bestJournal: JournalTier | null
} {
  const stagePapers = state.papers.filter((paper) => paper.stage === state.stage)
  const bestJournal = stagePapers.reduce<JournalTier | null>((best, paper) => {
    if (best === null || JOURNAL_RANK[paper.journal] > JOURNAL_RANK[best]) return paper.journal
    return best
  }, null)
  return { papers: stagePapers.length, bestJournal }
}

export function getStageStatus(
  state: GameStateData,
  stage: StageDef
): 'in_progress' | 'eligible' | 'failed' {
  const meetsRequirements = getStageMetrics(state).papers >= (stage.requirements?.projects ?? 0)
  if (meetsRequirements && state.quarter >= stage.minQuarters) return 'eligible'
  if (state.quarter >= stage.maxQuarters) return 'failed'
  return 'in_progress'
}
