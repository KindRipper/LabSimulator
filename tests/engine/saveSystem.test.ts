import { beforeEach, describe, expect, it, vi } from 'vitest'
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

describe('save migration', () => {
  beforeEach(() => {
    installLocalStorage()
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
    expect(migrated).not.toBe(input)
    expect(migrated?.state).not.toBe(input.state)
  })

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
    }
  ])('rejects corrupt save payload %#', (input) => {
    expect((saveSystem as SaveSystemWithMigration).migrateSave).toBeTypeOf('function')
    expect(migrate(input)).toBeNull()
  })

  it('returns null when stored JSON is corrupt', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    localStorage.setItem('ivory_save_broken', '{not-json')

    expect(saveSystem.loadGame('broken')).toBeNull()
  })
})
