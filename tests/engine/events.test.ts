import { describe, expect, it } from 'vitest'
import { createInitialState } from '../../src/engine/state'
import { useAction } from '../../src/engine/turnEngine'
import type { GameData } from '../../src/engine/types'
import { sequenceRng } from '../helpers/gameTestContext'

function eventData(): GameData {
  return {
    characters: {},
    stages: {
      undergrad: {
        id: 'undergrad',
        name: 'Undergraduate',
        order: 1,
        introScene: 'intro',
        settleScene: 'settle',
        requirements: { projects: 1 }
      }
    },
    scenes: {},
    miniEndings: {},
    endings: {},
    projects: {},
    events: {
      first_event: {
        id: 'first_event',
        weight: 1,
        trigger: { chance: 0 },
        sceneId: 'first_event_scene',
        actions: []
      },
      second_event: {
        id: 'second_event',
        weight: 1,
        trigger: { chance: 0 },
        sceneId: 'second_event_scene',
        actions: []
      }
    }
  }
}

describe('event randomness', () => {
  it('uses the injected weighted-selection value to select an eligible event', () => {
    const selectedState = createInitialState()
    const selected = useAction(selectedState, eventData(), 'study', sequenceRng([0, 0, 0.75]))

    expect(selected.eventSceneId).toBe('second_event_scene')
    expect(selectedState.eventHistory).toEqual(['second_event'])
  })

  it('uses the injected chance value to skip eligible events', () => {
    const skippedState = createInitialState()
    const skipped = useAction(skippedState, eventData(), 'study', sequenceRng([0.99]))

    expect(skipped.eventSceneId).toBeUndefined()
    expect(skippedState.eventHistory).toEqual([])
  })
})
