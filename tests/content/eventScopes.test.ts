import { beforeAll, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { events } from '../../src/content/events'
import { createInitialState } from '../../src/engine/state'
import { isEventEligible } from '../../src/engine/turnEngine'
import type { GameData, RandomEventDef, StageId } from '../../src/engine/types'
import { validateContent } from '../../src/mods/validation'

const expectedScopes: Record<string, StageId[]> = {
  ev_course_clash: ['undergrad', 'graduate', 'master'],
  ev_device_grabbed: ['undergrad', 'graduate', 'master', 'phd'],
  ev_data_scooped: ['master', 'phd', 'postdoc'],
  ev_author_stolen: ['undergrad', 'graduate', 'master', 'phd'],
  ev_mentor_guide: ['undergrad', 'graduate', 'master', 'phd'],
  ev_funding_cut: ['master', 'phd', 'postdoc', 'lecturer', 'associate', 'professor'],
  ev_mate_leave: ['undergrad', 'graduate', 'master', 'phd'],
  ev_dinner: ['undergrad', 'graduate', 'master', 'phd', 'postdoc'],
  ev_group_rivalry: ['master', 'phd', 'postdoc'],
  ev_conference: ['master', 'phd', 'postdoc', 'lecturer', 'associate'],
  ev_postdoc_report: ['postdoc'],
  ev_lecturer_student: ['lecturer'],
  ev_assoc_fund: ['associate'],
  ev_prof_whistle: ['professor']
}

describe('random event career-stage scopes', () => {
  let data: GameData

  beforeAll(async () => {
    data = await loadContent()
  })

  it('uses the canonical scope matrix for every bundled event', () => {
    expect(Object.keys(events).sort()).toEqual(Object.keys(expectedScopes).sort())
    for (const [eventId, stages] of Object.entries(expectedScopes)) {
      expect(events[eventId].trigger.stages, eventId).toEqual(stages)
    }
  })

  it('admits a listed stage and rejects an unlisted stage', () => {
    const state = createInitialState()
    const scopedEvent: RandomEventDef = {
      id: 'scope_probe',
      trigger: { stages: ['master', 'phd'] },
      actions: []
    }

    state.stage = 'master'
    expect(isEventEligible(state, scopedEvent)).toBe(true)
    state.stage = 'undergrad'
    expect(isEventEligible(state, scopedEvent)).toBe(false)
  })

  it('warns about the removed singular stage field in mod events', () => {
    const fixture = structuredClone(data)
    fixture.events.legacy_scope = {
      id: 'legacy_scope',
      trigger: { stage: 'phd' },
      actions: []
    } as unknown as RandomEventDef

    expect(validateContent(fixture)).toContain(
      'event legacy_scope uses removed trigger.stage; use trigger.stages'
    )
  })

  it('reports every unknown entry in an event stage list', () => {
    const fixture = structuredClone(data)
    fixture.events.invalid_scope = {
      id: 'invalid_scope',
      trigger: { stages: ['phd', 'retired'] },
      actions: []
    } as unknown as RandomEventDef

    expect(validateContent(fixture)).toContain('event invalid_scope has unknown stage retired')
  })
})
