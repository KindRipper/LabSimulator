import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getContent, loadContent } from '../../src/content'
import * as turnEngine from '../../src/engine/turnEngine'
import type { EventAction, PaperRecord } from '../../src/engine/types'
import { useGameStore } from '../../src/stores/game'
import { installLocalStorage, playUntilStable, sequenceRng } from '../helpers/gameTestContext'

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
      quarter: number
      stats: { money: number }
      eventHistory: string[]
      pendingEventActions: EventAction[] | null
    }
  }
}

function startAtFirstTurn() {
  const store = useGameStore()
  store.startNewGame()
  expect(playUntilStable(store)).toBe('turn')
  return store
}

function currentStagePaper(store: ReturnType<typeof useGameStore>): PaperRecord {
  const projectId = store.stateData.projects[0]?.projectId ?? 'quantum_dot'
  return {
    id: 'stage-paper',
    projectId,
    title: 'Stage paper',
    journal: 'C',
    authorRank: 1,
    reputation: 10,
    stage: store.stateData.stage
  }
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

  afterEach(() => {
    vi.useRealTimers()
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

  it('does not recreate an intro-selected project after advancing to another stage', () => {
    const store = startAtFirstTurn()
    const oldProjectId = store.stateData.projects[0]?.projectId
    expect(oldProjectId).toBeDefined()
    expect(getContent().projects[oldProjectId!].stage).toBe('undergrad')

    store.advanceStage('graduate')
    expect(playUntilStable(store)).toBe('turn')

    expect(store.stateData.stage).toBe('graduate')
    expect(store.stateData.projects).toEqual([])
    expect(store.stateData.flags.projectId).toBe(oldProjectId)
  })

  it('loads an overlong historical quarter into forced settlement', () => {
    const store = startAtFirstTurn()
    const historicalState = JSON.parse(JSON.stringify(store.stateData)) as typeof store.stateData
    historicalState.quarter = 13
    historicalState.actionsLeft = 2
    localStorage.setItem('ivory_save_historical-quarter', JSON.stringify({
      version: 2,
      savedAt: 1_700_000_000_003,
      slotName: 'historical-quarter',
      state: historicalState
    }))

    setActivePinia(createPinia())
    const loaded = useGameStore()
    expect(loaded.loadFromSlot('historical-quarter')).toBe(true)

    expect(loaded.stateData.quarter).toBe(12)
    expect(loaded.currentSceneId).toBe('ch1_settle')
    expect(loaded.stateData.flags.stageFailed).toBe(true)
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

  it('dispatches an injected event before quarter settlement and autosaves its action once', () => {
    const store = startAtFirstTurn()
    const stableAuto = localStorage.getItem('ivory_save_auto')
    const mentalBefore = store.stateData.stats.mental
    store.stateData.actionsLeft = 1

    let rngCalls = 0
    const fixedRng = sequenceRng([0.119, 0.7])
    const trackedRng = () => {
      rngCalls += 1
      return fixedRng()
    }

    store.doAction('study', trackedRng)

    expect(rngCalls).toBe(2)
    expect(store.stateData.phase).toBe('scene')
    expect(store.currentSceneId).toBe('ev_mentor_guide_scene')
    expect(store.stateData.eventHistory).toEqual(['ev_mentor_guide'])
    expect(store.stateData.pendingEventActions).toEqual([
      { op: 'modifyStat', stat: 'research', delta: 3 },
      { op: 'modifyStat', stat: 'mental', delta: 3 }
    ])
    expect(store.stateData.quarter).toBe(1)
    expect(localStorage.getItem('ivory_save_auto')).toBe(stableAuto)

    expect(playUntilStable(store)).toBe('turn')
    expect(store.stateData.quarter).toBe(2)
    expect(store.stateData.stats.mental).toBe(mentalBefore + 3)
    expect(store.stateData.pendingEventActions).toBeNull()

    const saved = parsedSave('auto')
    expect(saved.state).toMatchObject({
      phase: 'turn',
      quarter: 2,
      eventHistory: ['ev_mentor_guide'],
      pendingEventActions: null,
      stats: { mental: mentalBefore + 3 }
    })

    expect(playUntilStable(store)).toBe('turn')
    expect(store.stateData.stats.mental).toBe(mentalBefore + 3)
  })

  it('finishes an injected event before advancing the quarter when成果 are early', () => {
    const store = startAtFirstTurn()
    const project = store.stateData.projects.find((candidate) => !candidate.done)
    expect(project).toBeDefined()
    project!.stageIndex = getContent().projects[project!.projectId].stages.length - 1
    project!.progress = 99
    store.stateData.actionsLeft = 1
    store.doAction(
      'submit',
      sequenceRng([0.119, 0.7])
    )
    const mentalAfterAction = store.stateData.stats.mental

    expect(store.currentSceneId).toBe('ev_mentor_guide_scene')
    expect(store.stateData.papers).toHaveLength(1)
    expect(store.stateData.actionsLeft).toBe(0)
    expect(store.stateData.quarter).toBe(1)

    expect(playUntilStable(store)).toBe('turn')
    expect(store.ended).toBeNull()
    expect(store.stateData.flags.stageFailed).toBeUndefined()
    expect(store.stateData.quarter).toBe(2)
    expect(store.banner).toBe('成果已达标，还需完成本阶段最低任期')
    expect(store.stateData.stats.mental).toBe(mentalAfterAction + 3)
    expect(store.stateData.pendingEventActions).toBeNull()
  })

  it('shows the early成果 banner only after event and milestone finish', () => {
    vi.useFakeTimers()
    const store = startAtFirstTurn()
    const project = store.stateData.projects.find((candidate) => !candidate.done)
    expect(project).toBeDefined()
    project!.stageIndex = getContent().projects[project!.projectId].stages.length - 1
    project!.progress = 99
    store.stateData.actionsLeft = 1

    store.doAction(
      'submit',
      sequenceRng([0.119, 0.7])
    )
    expect(store.currentSceneId).toBe('ev_mentor_guide_scene')
    vi.advanceTimersByTime(5_000)
    expect(store.banner).toBe('')

    for (let guard = 0; guard < 30 && store.currentSceneId !== 'undergrad_q_2'; guard++) {
      if (store.currentLine) store.next()
      else if (store.currentChoices?.[0]) store.select(store.currentChoices[0])
    }
    expect(store.currentSceneId).toBe('undergrad_q_2')
    expect(store.stateData.phase).toBe('scene')
    expect(store.banner).toBe('')

    vi.advanceTimersByTime(5_000)
    expect(playUntilStable(store)).toBe('turn')
    expect(store.banner).toBe('成果已达标，还需完成本阶段最低任期')

    vi.advanceTimersByTime(3_000)
    expect(store.banner).toBe('')
    expect(playUntilStable(store)).toBe('turn')
    expect(store.banner).toBe('')
  })

  it('enters normal settlement when成果 meet the requirement at the minimum duration', () => {
    const store = startAtFirstTurn()
    store.stateData.quarter = 12
    store.stateData.papers = [currentStagePaper(store)]

    store.ensureSettlement()

    expect(store.currentSceneId).toBe('ch1_settle')
    expect(store.stateData.flags.stageFailed).toBe(false)
  })

  it('enters forced settlement at the maximum duration without enough成果', () => {
    const store = startAtFirstTurn()
    store.stateData.quarter = 12
    store.stateData.papers = []
    store.stateData.actionsLeft = 0

    store.ensureSettlement()

    expect(store.currentSceneId).toBe('ch1_settle')
    expect(store.stateData.flags.stageFailed).toBe(true)
  })

  it('does not duplicate ending state into unread semantic flags', () => {
    const store = startAtFirstTurn()
    store.advanceStage('graduate')
    expect(playUntilStable(store)).toBe('turn')
    store.stateData.quarter = 4
    store.stateData.actionsLeft = 0
    store.stateData.papers = []

    store.ensureSettlement()
    expect(playUntilStable(store)).toBe('ending')

    expect(store.stateData.flags.lastEnding).toBeUndefined()
    expect(store.stateData.flags.careerDropout).toBeUndefined()
  })

  it('keeps the remaining actions in the final quarter before forced settlement', () => {
    const store = startAtFirstTurn()
    store.stateData.quarter = 12
    store.stateData.papers = []
    store.stateData.actionsLeft = 2

    store.doAction('rest', sequenceRng([]))

    expect(store.stateData.phase).toBe('turn')
    expect(store.stateData.actionsLeft).toBe(1)
    expect(store.stateData.flags.stageFailed).toBeUndefined()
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

  it('plays a milestone directly and otherwise falls back to at most two consecutive meetings', () => {
    const store = startAtFirstTurn()

    store.stateData.actionsLeft = 0
    store.ensureSettlement()
    expect(store.currentSceneId).toBe('undergrad_q_2')
    expect(store.stateData.pendingQuarterStory).toBeNull()
    expect(playUntilStable(store)).toBe('turn')

    store.stateData.actionsLeft = 0
    store.ensureSettlement()
    expect(store.currentSceneId).toBe('meeting')
    expect(playUntilStable(store)).toBe('turn')

    store.stateData.actionsLeft = 0
    store.ensureSettlement()
    expect(store.currentSceneId).toBe('meeting')
    expect(playUntilStable(store)).toBe('turn')

    store.stateData.actionsLeft = 0
    store.ensureSettlement()
    expect(store.stateData.quarter).toBe(5)
    expect(store.stateData.phase).toBe('turn')
    expect(store.currentSceneId).not.toBe('meeting')
  })
})
