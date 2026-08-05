import { beforeEach, describe, expect, it } from 'vitest'
import { getContent, loadContent } from '../../src/content'
import { performResearchAction } from '../../src/engine/researchEngine'
import * as saveSystem from '../../src/engine/saveSystem'
import type { SaveData } from '../../src/engine/types'
import { installLocalStorage } from '../helpers/gameTestContext'

type SaveSystemWithMigration = typeof saveSystem & {
  migrateSave?: (input: unknown) => SaveData | null
}

function migrate(input: unknown): SaveData | null | undefined {
  return (saveSystem as SaveSystemWithMigration).migrateSave?.(input)
}

function legacyState() {
  return {
    stage: 'undergrad',
    sceneId: 'ch1_turn_start',
    stats: {
      research: 21,
      network: 13,
      mental: 47,
      money: 38,
      reputation: 6
    },
    flags: { motivated: true, projectId: 'proj_wash' },
    miniEndings: {},
    phase: 'turn',
    semester: 3,
    actionsLeft: 2,
    actionPoints: 4,
    projects: [
      {
        projectId: 'proj_wash',
        stageIndex: 1,
        progress: 25,
        frozen: 0,
        authorRank: 1,
        done: false
      }
    ],
    papers: [],
    eventHistory: ['ev_equipment_break']
  }
}

function v2Save(stateOverrides: Record<string, unknown> = {}, slotName = 'semantic') {
  const { semester: _semester, ...state } = legacyState()
  return {
    version: 2,
    savedAt: 1_700_000_000_002,
    slotName,
    state: {
      ...state,
      quarter: 3,
      sceneIndex: 0,
      pendingEventActions: null,
      pendingQuarterStory: null,
      ...stateOverrides
    }
  }
}

function legacyUndergradQuarterSave(version: 1 | 2, quarter: number, slotName: string) {
  if (version === 1) {
    return {
      version,
      savedAt: 1_700_000_000_001,
      slotName,
      state: { ...legacyState(), semester: quarter }
    }
  }
  return v2Save({ quarter }, slotName)
}

describe('save migration', () => {
  beforeEach(async () => {
    installLocalStorage()
    await loadContent()
  })

  it('migrates a real V1 semester save to a V2 quarter cursor', () => {
    const input = {
      version: 1,
      savedAt: 1_700_000_000_000,
      slotName: 'legacy',
      state: legacyState()
    }

    const migrated = migrate(input)

    expect((saveSystem as SaveSystemWithMigration).migrateSave).toBeTypeOf('function')
    expect(migrated).toMatchObject({
      version: 2,
      savedAt: 1_700_000_000_000,
      slotName: 'legacy',
      state: {
        sceneId: 'ch1_turn_start',
        sceneIndex: 0,
        quarter: 3,
        actionsLeft: 2,
        actionPoints: 4,
        eventHistory: ['ev_equipment_break']
      }
    })
    expect(migrated?.state).not.toHaveProperty('semester')
    expect(migrated?.state.projects).not.toBe(input.state.projects)
    expect(migrated?.state.projects[0]).not.toBe(input.state.projects[0])

    input.state.projects[0].progress = 90
    expect(migrated?.state.projects[0].progress).toBe(25)

    localStorage.setItem('ivory_save_legacy', JSON.stringify(input))
    expect(saveSystem.loadGame('legacy')).toMatchObject({
      sceneId: 'ch1_turn_start',
      sceneIndex: 0,
      quarter: 3
    })
  })

  it('defaults optional state collections without aliasing parsed input', () => {
    const input = {
      version: 1,
      savedAt: 1_700_000_000_001,
      slotName: 'sparse-legacy',
      state: {
        ...legacyState(),
        flags: undefined,
        miniEndings: undefined,
        projects: undefined,
        papers: undefined,
        eventHistory: undefined
      }
    }

    const migrated = migrate(input)

    expect((saveSystem as SaveSystemWithMigration).migrateSave).toBeTypeOf('function')
    expect(migrated?.state.flags).toEqual({})
    expect(migrated?.state.miniEndings).toEqual({})
    expect(migrated?.state.projects).toEqual([])
    expect(migrated?.state.papers).toEqual([])
    expect(migrated?.state.eventHistory).toEqual([])
    expect(migrated?.state.pendingEventActions).toBeNull()
    expect(migrated?.state.pendingQuarterStory).toBeNull()
    expect(migrated).not.toBe(input)
    expect(migrated?.state).not.toBe(input.state)
  })

  it('hydrates pre-review V2 projects from their definitions without mutating input', () => {
    const input = v2Save()
    const before = structuredClone(input)

    const hydrated = saveSystem.hydrateSave(input, getContent())

    expect(hydrated?.state.projects[0]).toMatchObject({
      projectId: 'proj_wash',
      reviewRound: 0,
      reviewStatus: 'not_submitted',
      currentJournal: getContent().projects.proj_wash.targetJournal
    })
    expect(hydrated?.version).toBe(2)
    expect(input).toEqual(before)
    expect(hydrated).not.toBe(input)
    expect(hydrated?.state.projects[0]).not.toBe(input.state.projects[0])
  })

  it('defaults a pre-scheduler V2 cooldown to null without mutating input', () => {
    const input = v2Save()
    const before = structuredClone(input)

    const hydrated = saveSystem.hydrateSave(input, getContent())

    expect(hydrated?.state.eventTriggeredQuarter).toBeNull()
    expect(input).toEqual(before)
    expect(hydrated).not.toBe(input)
    expect(hydrated?.state).not.toBe(input.state)
  })

  it('moves unfinished V2 publish cursors to review regardless of review-field completeness', () => {
    const legacyProject = {
      ...legacyState().projects[0],
      stageIndex: 4,
      progress: 20
    }
    const reviewedProject = {
      ...legacyProject,
      reviewRound: 1,
      reviewStatus: 'under_review',
      currentJournal: 'B'
    }
    const legacyInput = v2Save({ projects: [legacyProject] }, 'legacy-publish')
    const reviewedInput = v2Save({ projects: [reviewedProject] }, 'reviewed-publish')
    const legacyBefore = structuredClone(legacyInput)
    const reviewedBefore = structuredClone(reviewedInput)

    const legacy = saveSystem.hydrateSave(legacyInput, getContent())
    const reviewed = saveSystem.hydrateSave(reviewedInput, getContent())

    expect(legacy?.state.projects[0]).toMatchObject({
      stageIndex: 3,
      progress: 99,
      reviewRound: 0,
      reviewStatus: 'not_submitted',
      currentJournal: 'C',
      done: false
    })
    expect(reviewed?.state.projects[0]).toMatchObject({
      stageIndex: 3,
      progress: 99,
      reviewRound: 1,
      reviewStatus: 'under_review',
      currentJournal: 'B',
      done: false
    })
    expect(legacyInput).toEqual(legacyBefore)
    expect(reviewedInput).toEqual(reviewedBefore)

    const result = performResearchAction(legacy!.state, getContent(), 'submit', () => 0)
    const reviewedResult = performResearchAction(reviewed!.state, getContent(), 'submit', () => 0)
    expect(result.paper).toBeDefined()
    expect(reviewedResult.paper).toBeDefined()
    expect(legacy?.state.projects[0]).toMatchObject({ reviewRound: 1, done: true })
    expect(reviewed?.state.projects[0]).toMatchObject({ reviewRound: 2, done: true })
  })

  it.each([
    ['reviewRound only', { reviewRound: 2 }, 2, 'not_submitted', 'C'],
    ['reviewStatus only', { reviewStatus: 'major_revision' }, 0, 'major_revision', 'C'],
    ['currentJournal only', { currentJournal: 'B' }, 0, 'not_submitted', 'B'],
    [
      'reviewRound and reviewStatus',
      { reviewRound: 2, reviewStatus: 'major_revision' },
      2,
      'major_revision',
      'C'
    ],
    [
      'reviewRound and currentJournal',
      { reviewRound: 2, currentJournal: 'B' },
      2,
      'not_submitted',
      'B'
    ],
    [
      'reviewStatus and currentJournal',
      { reviewStatus: 'major_revision', currentJournal: 'B' },
      0,
      'major_revision',
      'B'
    ]
  ] as const)(
    'normalizes unfinished publish with %s while preserving completed and paper cursors',
    (_label, reviewFields, expectedRound, expectedStatus, expectedJournal) => {
      const baseProject = {
        ...legacyState().projects[0],
        stageIndex: 4,
        progress: 20,
        ...reviewFields
      }
      const publishInput = v2Save({ projects: [baseProject] }, 'partial-publish')
      const completedInput = v2Save({
        projects: [{ ...baseProject, done: true }]
      }, 'completed-publish')
      const paperInput = v2Save({
        projects: [{ ...baseProject, stageIndex: 2 }]
      }, 'partial-paper')
      const publishBefore = structuredClone(publishInput)
      const completedBefore = structuredClone(completedInput)
      const paperBefore = structuredClone(paperInput)

      const publish = saveSystem.hydrateSave(publishInput, getContent())
      const completed = saveSystem.hydrateSave(completedInput, getContent())
      const paper = saveSystem.hydrateSave(paperInput, getContent())

      expect(publish?.state.projects[0]).toMatchObject({
        stageIndex: 3,
        progress: 99,
        reviewRound: expectedRound,
        reviewStatus: expectedStatus,
        currentJournal: expectedJournal,
        done: false
      })
      expect(completed?.state.projects[0]).toMatchObject({ stageIndex: 4, progress: 20, done: true })
      expect(paper?.state.projects[0]).toMatchObject({ stageIndex: 2, progress: 20, done: false })
      expect(publishInput).toEqual(publishBefore)
      expect(completedInput).toEqual(completedBefore)
      expect(paperInput).toEqual(paperBefore)

      const result = performResearchAction(publish!.state, getContent(), 'submit', () => 0)
      expect(result.paper).toBeDefined()
      expect(publish?.state.projects[0]).toMatchObject({
        reviewRound: expectedRound + 1,
        done: true
      })
    }
  )

  it.each([
    null,
    [],
    {},
    { version: 1, savedAt: 1, slotName: 'missing-state' },
    { version: 1, savedAt: 1, slotName: 'null-state', state: null },
    { version: 1, savedAt: 1, slotName: 'invalid-state', state: {} },
    {
      version: 1,
      savedAt: 1,
      slotName: 'invalid-project',
      state: { ...legacyState(), projects: [null] }
    },
    {
      version: 1,
      savedAt: 1,
      slotName: 'invalid-paper',
      state: { ...legacyState(), papers: [null] }
    },
    {
      version: 1,
      savedAt: 1,
      slotName: 'invalid-history',
      state: { ...legacyState(), eventHistory: [42] }
    },
    {
      version: 1,
      savedAt: 1,
      slotName: 'invalid-flags',
      state: { ...legacyState(), flags: { unsafe: [] } }
    },
    {
      version: 1,
      savedAt: 1,
      slotName: 'invalid-mini-endings',
      state: { ...legacyState(), miniEndings: { mini_ug_promising: 42 } }
    },
    v2Save({
      pendingEventActions: [{ op: 'modifyStat', stat: 'unknown', delta: 1 }]
    }, 'invalid-pending-event'),
    v2Save({ pendingQuarterStory: 42 }, 'invalid-pending-story'),
    v2Save({ eventTriggeredQuarter: '1' }, 'invalid-event-quarter-type'),
    v2Save({ eventTriggeredQuarter: 0 }, 'invalid-event-quarter-range'),
    v2Save({ eventTriggeredQuarter: 1.5 }, 'invalid-event-quarter-integer')
  ])('rejects corrupt save payload %#', (input) => {
    expect((saveSystem as SaveSystemWithMigration).migrateSave).toBeTypeOf('function')
    expect(migrate(input)).toBeNull()
  })

  it('returns null when stored JSON is corrupt', () => {
    localStorage.setItem('ivory_save_broken', '{not-json')

    expect(saveSystem.loadGame('broken')).toBeNull()
  })

  it.each([
    ['a missing scene', { sceneId: 'missing_scene' }],
    ['an out-of-range scene cursor', { sceneIndex: 999 }],
    ['an extreme action-point budget', { actionPoints: 1_000_000_000 }]
  ])('rejects %s during safe loading', (_label, stateOverrides) => {
    const input = v2Save(stateOverrides)
    localStorage.setItem('ivory_save_semantic', JSON.stringify(input))

    expect(saveSystem.loadGame('semantic')).toBeNull()
  })

  it('keeps content lookups in hydration rather than structural migration', () => {
    expect(migrate(v2Save({ sceneId: 'missing_scene' }))).not.toBeNull()
    expect(migrate(v2Save({ sceneIndex: 999 }))).not.toBeNull()
    expect(migrate(v2Save({ actionPoints: 1_000_000_000 }))).toBeNull()
  })

  it('accepts a stable turn cursor immediately after the scene nodes', () => {
    const input = v2Save({
      stage: 'graduate',
      sceneId: 'grad_intro',
      sceneIndex: getContent().scenes.grad_intro.nodes.length,
      phase: 'turn',
      quarter: 1
    })
    localStorage.setItem('ivory_save_stable-turn', JSON.stringify(input))

    expect(saveSystem.loadGame('stable-turn')).toMatchObject({
      stage: 'graduate',
      sceneId: 'grad_intro',
      phase: 'turn'
    })
  })

  it.each([
    [1, 13], [1, 14], [1, 15], [1, 16],
    [2, 13], [2, 14], [2, 15], [2, 16]
  ] as const)('normalizes V%i undergrad quarter %i to the current settlement boundary', (
    version,
    quarter
  ) => {
    const input = legacyUndergradQuarterSave(version, quarter, `legacy-${version}-${quarter}`)

    const hydrated = saveSystem.hydrateSave(input, getContent())

    expect(hydrated?.state).toMatchObject({
      stage: 'undergrad',
      quarter: 12,
      actionsLeft: 0
    })
    const inputState = input.state as unknown as Record<string, unknown>
    expect(inputState[version === 1 ? 'semester' : 'quarter']).toBe(quarter)
    expect(inputState.actionsLeft).toBe(2)
  })

  it.each([1, 2] as const)('rejects V%i undergrad quarters above the historical maximum', (version) => {
    const input = legacyUndergradQuarterSave(version, 17, `too-late-${version}`)

    expect(saveSystem.hydrateSave(input, getContent())).toBeNull()
  })

  it('keeps normalized legacy quarters visible to load, list, and autosave checks', () => {
    localStorage.setItem(
      'ivory_save_auto',
      JSON.stringify(legacyUndergradQuarterSave(2, 13, 'auto'))
    )
    localStorage.setItem(
      'ivory_save_legacy-manual',
      JSON.stringify(legacyUndergradQuarterSave(1, 16, 'legacy-manual'))
    )

    expect(saveSystem.hasAutosave()).toBe(true)
    expect(saveSystem.loadGame('auto')).toMatchObject({ quarter: 12, actionsLeft: 0 })
    expect(saveSystem.listSaves()).toEqual(expect.arrayContaining([
      expect.objectContaining({ slotName: 'auto', quarter: 12 }),
      expect.objectContaining({ slotName: 'legacy-manual', quarter: 12 })
    ]))
  })

  it('hides semantically corrupt autosaves and save-list entries', () => {
    const invalidAuto = v2Save({ sceneId: 'missing_scene' }, 'auto')
    const validManual = v2Save({}, 'manual')
    localStorage.setItem('ivory_save_auto', JSON.stringify(invalidAuto))
    localStorage.setItem('ivory_save_manual', JSON.stringify(validManual))

    expect(saveSystem.hasAutosave()).toBe(false)
    expect(saveSystem.listSaves().map((save) => save.slotName)).toEqual(['manual'])
  })
})
