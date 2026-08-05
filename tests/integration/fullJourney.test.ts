import { beforeEach, describe, expect, it } from 'vitest'
import { getContent, loadContent } from '../../src/content'
import { useAction } from '../../src/engine/turnEngine'
import type { StageId } from '../../src/engine/types'
import { useGameStore } from '../../src/stores/game'
import {
  installLocalStorage,
  playUntilStable,
  sequenceRng
} from '../helpers/gameTestContext'

const expectedStages: StageId[] = [
  'undergrad',
  'graduate',
  'master',
  'phd',
  'postdoc',
  'lecturer',
  'associate',
  'professor'
]

function journeyContext(store: ReturnType<typeof useGameStore>): string {
  return [
    `stage=${store.stateData.stage}`,
    `quarter=${store.stateData.quarter}`,
    `scene=${store.currentSceneId}`,
    `pending=${store.pendingNode ? JSON.stringify(store.pendingNode) : 'null'}`
  ].join(' ')
}

function stabilize(store: ReturnType<typeof useGameStore>): 'turn' | 'ending' {
  try {
    return playUntilStable(store, 300)
  } catch (error) {
    throw new Error(`scene guard exhausted: ${journeyContext(store)}`, { cause: error })
  }
}

describe('deterministic full journey', () => {
  beforeEach(async () => {
    installLocalStorage()
    await loadContent()
  })

  it('reaches a defined non-mini ending through all eight stages', () => {
    const data = getContent()
    const suppressEvents = sequenceRng([], 0.99)
    const store = useGameStore()
    const visitedStages: StageId[] = []

    store.startNewGame()
    expect(stabilize(store)).toBe('turn')

    for (let stageGuard = 0; stageGuard < expectedStages.length; stageGuard++) {
      visitedStages.push(store.stateData.stage)

      let reachedEnding = false
      for (let actionGuard = 0; actionGuard < 2000; actionGuard++) {
        const state = store.stateData
        const activeProject = state.projects.find((project) => !project.done)
        if (!activeProject) {
          const published = new Set(state.papers.map((paper) => paper.projectId))
          const project = Object.values(data.projects).find(
            (candidate) => candidate.stage === state.stage && !published.has(candidate.id)
          )
          if (!project) {
            throw new Error(`no unpublished project: ${journeyContext(store)}`)
          }
          store.startProject(project.id)
        }

        useAction(store.stateData, data, 'experiment', suppressEvents)
        store.ensureSettlement()

        if (store.stateData.phase !== 'turn') {
          reachedEnding = stabilize(store) === 'ending'
          if (reachedEnding) break
        }
      }

      if (!reachedEnding) {
        throw new Error(`action guard exhausted: ${journeyContext(store)}`)
      }

      const ending = store.ended
      if (!ending?.mini) break

      const nextStage = data.miniEndings[ending.endingId]?.nextStage
      if (!nextStage) {
        throw new Error(`mini ending has no next stage: ${journeyContext(store)}`)
      }
      store.advanceStage(nextStage)
      expect(stabilize(store)).toBe('turn')
    }

    if (!store.ended || store.ended.mini) {
      throw new Error(`stage guard exhausted: ${journeyContext(store)}`)
    }

    expect(visitedStages).toEqual([
      'undergrad', 'graduate', 'master', 'phd',
      'postdoc', 'lecturer', 'associate', 'professor'
    ])
    expect(store.ended?.mini).toBe(false)
    expect(getContent().endings[store.ended!.endingId]).toBeDefined()
  })
})
