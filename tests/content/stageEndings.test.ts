import { describe, expect, it } from 'vitest'
import { scenes } from '../../src/content/scenes'
import { careerScenes } from '../../src/content/scenes_career'
import { careerScenes2 } from '../../src/content/scenes_career2'
import { evalCondition, validateCondition } from '../../src/engine/conditions'
import { advance } from '../../src/engine/sceneRunner'
import { createInitialState } from '../../src/engine/state'
import type {
  GameStateData,
  JournalTier,
  PaperRecord,
  Scene,
  StageId
} from '../../src/engine/types'

function paper(id: string, stage: StageId, journal: JournalTier = 'C'): PaperRecord {
  return {
    id,
    projectId: `project-${id}`,
    title: `Paper ${id}`,
    journal,
    authorRank: 1,
    reputation: 10,
    stage
  }
}

function stageState(
  stage: StageId,
  currentJournals: JournalTier[],
  research: number,
  oldStage: StageId = 'undergrad'
): GameStateData {
  const oldPapers = Array.from({ length: 5 }, (_, index) =>
    paper(`old-${index}`, oldStage === stage ? 'graduate' : oldStage, 'top')
  )
  const currentPapers = currentJournals.map((journal, index) =>
    paper(`current-${index}`, stage, journal)
  )

  return {
    ...createInitialState(),
    stage,
    stats: { ...createInitialState().stats, research },
    papers: [...oldPapers, ...currentPapers],
    flags: {
      paperCount: oldPapers.length + currentPapers.length,
      bestJournal: 'top'
    }
  }
}

function branchTarget(scene: Scene, state: GameStateData, index = 0): string {
  const result = advance(scene, state, index)
  expect(result.pending).toBeNull()
  return result.sceneId
}

describe('stage-local condition operands', () => {
  it('does not count five old papers toward the current-stage paper threshold', () => {
    const state = stageState('lecturer', ['C'], 79)

    expect(evalCondition('stage:papers>=2', state)).toBe(false)
    expect(evalCondition('flag:paperCount>=2', state)).toBe(true)
  })

  it('uses only the current stage when comparing the best journal', () => {
    const state = stageState('associate', ['A'], 84)

    expect(evalCondition('stage:bestJournal==top', state)).toBe(false)
    expect(evalCondition('stage:bestJournal==A', state)).toBe(true)
  })

  it('validates known stage operands and fails closed for unknown ones', () => {
    const state = stageState('phd', ['C'], 84)

    expect(validateCondition('stage:papers>=3 || stage:bestJournal==top')).toEqual([])
    expect(validateCondition('stage:unknown>=1')).not.toEqual([])
    expect(evalCondition('stage:unknown>=1', state)).toBe(false)
  })
})

describe('stage settlement branches', () => {
  it('reaches both ordinary and promising undergraduate outcomes without old-paper pollution', () => {
    const ordinary = stageState('undergrad', ['C'], 84, 'graduate')
    const promising = stageState('undergrad', ['A'], 84, 'graduate')

    expect(branchTarget(scenes.settle_check, ordinary, 1)).toBe('settle_check2')
    expect(branchTarget(scenes.settle_check2, ordinary)).toBe('settle_mid')
    expect(branchTarget(scenes.settle_check, promising, 1)).toBe('settle_good')
  })

  it('reaches both ordinary and honor PhD outcomes from current-stage papers', () => {
    const ordinary = stageState('phd', ['C', 'B'], 84)
    const honor = stageState('phd', ['C', 'B', 'A'], 84)

    expect(branchTarget(careerScenes.phd_settle_check, ordinary)).toBe('phd_settle_pass')
    expect(branchTarget(careerScenes.phd_settle_check, honor)).toBe('phd_settle_honor')
  })

  it('reaches both ordinary and promoted lecturer outcomes from current-stage papers', () => {
    const ordinary = stageState('lecturer', ['C'], 79)
    const promoted = stageState('lecturer', ['C', 'B'], 79)

    expect(branchTarget(careerScenes2.lecturer_settle_check, ordinary)).toBe('lecturer_settle_mid')
    expect(branchTarget(careerScenes2.lecturer_settle_check, promoted)).toBe('lecturer_settle_good')
  })

  it('reaches both ordinary and promoted associate outcomes from the current-stage best journal', () => {
    const ordinary = stageState('associate', ['A'], 84)
    const promoted = stageState('associate', ['top'], 84)

    expect(branchTarget(careerScenes2.associate_settle_check, ordinary)).toBe('associate_settle_mid')
    expect(branchTarget(careerScenes2.associate_settle_check, promoted)).toBe('associate_settle_good')
  })
})
