import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { getContent, loadContent } from '../../src/content'
import * as turnEngine from '../../src/engine/turnEngine'
import type { EventAction } from '../../src/engine/types'
import { useGameStore } from '../../src/stores/game'
import { installLocalStorage, playUntilStable } from '../helpers/gameTestContext'

function parsedSave(slotName: string) {
  const raw = localStorage.getItem(`ivory_save_${slotName}`)
  expect(raw).not.toBeNull()
  return JSON.parse(raw!) as {
    version: number
    state: {
      stage: string
      phase: string
      sceneId: string
      sceneIndex?: number
    }
  }
}

function startAtFirstTurn() {
  const store = useGameStore()
  store.startNewGame()
  expect(playUntilStable(store)).toBe('turn')
  return store
}

function legacyPendingEventSlot() {
  return (turnEngine as typeof turnEngine & {
    pendingEventActions?: {
      value: { actions: EventAction[]; data: ReturnType<typeof getContent> } | null
    }
  }).pendingEventActions
}

describe('game store save checkpoints', () => {
  beforeEach(async () => {
    installLocalStorage()
    await loadContent()
    const legacyPending = legacyPendingEventSlot()
    if (legacyPending) legacyPending.value = null
  })

  it('restores the exact nonzero line of a cross-stage scene save', () => {
    const store = startAtFirstTurn()

    store.advanceStage('graduate')
    expect(store.currentLine?.text).toContain('毕业论文')
    store.next()
    expect(store.currentLine?.text).toContain('毕业设计')
    store.saveToSlot('scene-regression')

    const saved = parsedSave('scene-regression')
    expect(saved.state.sceneId).toBe('grad_intro')
    expect(saved.state.sceneIndex).toBe(1)

    setActivePinia(createPinia())
    const loaded = useGameStore()
    expect(loaded.loadFromSlot('scene-regression')).toBe(true)
    expect(loaded.currentSceneId).toBe('grad_intro')
    expect(loaded.stateData.sceneIndex).toBe(1)
    expect(loaded.currentLine?.text).toContain('毕业设计')
  })

  it('keeps the prior autosave during an intro and updates it at the stable turn', () => {
    const store = startAtFirstTurn()
    store.manualSave()
    const stableAuto = localStorage.getItem('ivory_save_auto')
    expect(stableAuto).not.toBeNull()

    store.advanceStage('graduate')

    expect(store.stateData.phase).toBe('scene')
    expect(localStorage.getItem('ivory_save_auto')).toBe(stableAuto)

    expect(playUntilStable(store)).toBe('turn')
    const updatedAuto = localStorage.getItem('ivory_save_auto')
    expect(updatedAuto).not.toBe(stableAuto)
    expect(parsedSave('auto').state).toMatchObject({
      stage: 'graduate',
      phase: 'turn',
      sceneId: 'grad_intro'
    })
  })

  it('restores pending event actions and applies them exactly once after the scene', () => {
    const store = startAtFirstTurn()
    const pendingState = store.stateData
    const mentalBefore = pendingState.stats.mental
    pendingState.phase = 'scene'
    pendingState.sceneId = 'ev_data_scooped_scene'
    pendingState.sceneIndex = 0
    pendingState.pendingEventActions = [
      { op: 'modifyStat', stat: 'mental', delta: -8 }
    ]
    store.saveToSlot('pending-event')

    setActivePinia(createPinia())
    const loaded = useGameStore()
    expect(loaded.loadFromSlot('pending-event')).toBe(true)
    expect(playUntilStable(loaded)).toBe('turn')
    expect(loaded.stateData.stats.mental).toBe(mentalBefore - 8)
    expect(loaded.stateData.pendingEventActions).toBeNull()

    setActivePinia(createPinia())
    const reloaded = useGameStore()
    expect(reloaded.continueGame()).toBe(true)
    expect(reloaded.stateData.stats.mental).toBe(mentalBefore - 8)
  })

  it('does not leak legacy module pending actions into a new game', () => {
    const legacyPending = legacyPendingEventSlot()
    if (legacyPending) {
      legacyPending.value = {
        actions: [{ op: 'modifyStat', stat: 'mental', delta: -8 }],
        data: getContent()
      }
    }

    const store = startAtFirstTurn()

    expect(store.stateData.stats.mental).toBe(52)
    expect(store.stateData.pendingEventActions).toBeNull()
  })

  it('restores the pending quarterly story after loading during a meeting', () => {
    const store = startAtFirstTurn()
    const pendingState = store.stateData
    pendingState.phase = 'scene'
    pendingState.sceneId = 'meeting'
    pendingState.sceneIndex = 0
    pendingState.quarter = 2
    pendingState.pendingQuarterStory = 'undergrad_q_2'
    store.saveToSlot('pending-quarter-story')

    setActivePinia(createPinia())
    const loaded = useGameStore()
    expect(loaded.loadFromSlot('pending-quarter-story')).toBe(true)

    for (let guard = 0; guard < 20 && loaded.currentSceneId !== 'undergrad_q_2'; guard++) {
      if (loaded.currentLine) {
        loaded.next()
      } else if (loaded.currentChoices?.[0]) {
        loaded.select(loaded.currentChoices[0])
      }
    }

    expect(loaded.currentSceneId).toBe('undergrad_q_2')
    expect(loaded.stateData.phase).toBe('scene')
    expect(loaded.stateData.pendingQuarterStory).toBeNull()
    expect(playUntilStable(loaded)).toBe('turn')
  })
})
