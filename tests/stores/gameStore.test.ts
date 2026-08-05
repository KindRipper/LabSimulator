import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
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

describe('game store save checkpoints', () => {
  beforeEach(async () => {
    installLocalStorage()
    await loadContent()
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
})
