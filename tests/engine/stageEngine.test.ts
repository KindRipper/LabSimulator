import { describe, expect, it } from 'vitest'
import { stages } from '../../src/content/stages'
import { getStageMetrics, getStageStatus } from '../../src/engine/stageEngine'
import { createInitialState } from '../../src/engine/state'
import type { GameStateData, JournalTier, PaperRecord, StageId } from '../../src/engine/types'

function paper(id: string, stage: StageId, journal: JournalTier = 'C'): PaperRecord {
  return {
    id,
    projectId: 'quantum_dot',
    title: `Paper ${id}`,
    journal,
    authorRank: 1,
    reputation: 10,
    stage
  }
}

function stateAt(quarter: number, papers: PaperRecord[]): GameStateData {
  return {
    ...createInitialState(),
    stage: 'undergrad',
    quarter,
    papers
  }
}

function status({ quarter, papers }: { stage: StageId; quarter: number; papers: number }) {
  const state = stateAt(
    quarter,
    Array.from({ length: papers }, (_, index) => paper(`current-${index}`, 'undergrad'))
  )
  return getStageStatus(state, stages.undergrad)
}

describe('stage timing', () => {
  it('does not finish when成果达标 before the minimum duration', () => {
    expect(status({ stage: 'undergrad', quarter: 4, papers: 1 })).toBe('in_progress')
  })

  it('becomes eligible when成果达标 at the minimum duration', () => {
    expect(status({ stage: 'undergrad', quarter: 12, papers: 1 })).toBe('eligible')
  })

  it('fails when the maximum duration arrives without enough成果', () => {
    expect(status({ stage: 'undergrad', quarter: 12, papers: 0 })).toBe('failed')
  })
})

describe('stage metrics', () => {
  it('counts only papers published in the current stage', () => {
    const state = stateAt(12, [
      paper('earlier', 'graduate', 'top'),
      paper('current', 'undergrad', 'B')
    ])

    expect(getStageMetrics(state).papers).toBe(1)
    expect(getStageMetrics(state).bestJournal).toBe('B')
  })
})
