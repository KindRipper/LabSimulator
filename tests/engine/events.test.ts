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
      forced_event: {
        id: 'forced_event',
        weight: 1,
        trigger: { chance: 0 },
        sceneId: 'forced_event_scene',
        actions: []
      }
    }
  }
}

describe('event randomness', () => {
  it('uses injected random values to select or skip an eligible event', () => {
    const selectedState = createInitialState()
    const selected = useAction(selectedState, eventData(), 'study', sequenceRng([0, 0]))

    expect(selected.eventSceneId).toBe('forced_event_scene')
    expect(selectedState.eventHistory).toEqual(['forced_event'])

    const skippedState = createInitialState()
    const skipped = useAction(skippedState, eventData(), 'study', sequenceRng([0.99]))

    expect(skipped.eventSceneId).toBeUndefined()
    expect(skippedState.eventHistory).toEqual([])
  })
})
