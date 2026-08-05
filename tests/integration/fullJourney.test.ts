import { beforeEach, describe, expect, it } from 'vitest'
import { getContent, loadContent } from '../../src/content'
import { experimentMoneyCost } from '../../src/engine/balance'
import { isResearchAction, requiredAction } from '../../src/engine/researchEngine'
import { getStageMetrics } from '../../src/engine/stageEngine'
import type { ActionType, ProjectDef, StageId } from '../../src/engine/types'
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
  const activeProject = store.stateData.projects.find((project) => !project.done)
  return [
    `stage=${store.stateData.stage}`,
    `quarter=${store.stateData.quarter}`,
    `actions=${store.stateData.actionsLeft}`,
    `research=${store.stateData.stats.research}`,
    `mental=${store.stateData.stats.mental}`,
    `money=${store.stateData.stats.money}`,
    `project=${activeProject ? JSON.stringify(activeProject) : 'none'}`,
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

function nextJourneyAction(
  store: ReturnType<typeof useGameStore>,
  def: ProjectDef
): ActionType {
  if (store.stateData.stats.mental < 25) return 'rest'
  const project = store.stateData.projects.find((candidate) => !candidate.done)
  const stage = def.stages[project?.stageIndex ?? 0]
  const action = requiredAction(stage) ?? 'rest'
  if (
    action === 'experiment'
    && store.stateData.stats.money < experimentMoneyCost(def.difficulty)
  ) {
    return 'work'
  }
  return action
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
        let action: ActionType = 'rest'
        const requiredPapers = data.stages[state.stage].requirements?.projects ?? 0
        const stageRequirementMet = getStageMetrics(state).papers >= requiredPapers
        if (stageRequirementMet) {
          action = 'rest'
        } else if (!activeProject) {
          const published = new Set(state.papers.map((paper) => paper.projectId))
          const project = Object.values(data.projects).find(
            (candidate) => candidate.stage === state.stage && !published.has(candidate.id)
          )
          if (project) {
            store.startProject(project.id)
            action = nextJourneyAction(store, project)
          }
        } else {
          action = nextJourneyAction(store, data.projects[activeProject.projectId])
        }

        const preparedProject = state.projects.find((project) => !project.done)
        const completesSubmission = preparedProject
          && action === 'submit'
          && data.projects[preparedProject.projectId].stages[preparedProject.stageIndex] === 'submit'
        if (preparedProject && isResearchAction(action)) {
          preparedProject.progress = 99
        }

        store.doAction(
          action,
          completesSubmission ? sequenceRng([0, 0.99], 0.99) : suppressEvents
        )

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
