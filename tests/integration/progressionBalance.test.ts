import { beforeAll, describe, expect, it } from 'vitest'
import { getContent, loadContent } from '../../src/content'
import {
  DIFFICULTY_PROGRESS_PENALTY,
  LOW_MENTAL_PROGRESS_MULTIPLIER,
  LOW_MENTAL_THRESHOLD,
  MIN_RESEARCH_PROGRESS,
  RESEARCH_PROGRESS_BASE,
  RESEARCH_PROGRESS_STAT_SCALE,
  STUDY_INSIGHT_BONUS,
  experimentMoneyCost
} from '../../src/engine/balance'
import { requiredAction } from '../../src/engine/researchEngine'
import type {
  ActionType,
  GameData,
  ProjectDef,
  StageId,
  StatKey
} from '../../src/engine/types'
import { DEFAULT_ACTION_POINTS } from '../../src/engine/state'
import { useGameStore } from '../../src/stores/game'
import {
  installLocalStorage,
  playUntilStable,
  sequenceRng
} from '../helpers/gameTestContext'

type Strategy = 'focused' | 'balanced' | 'neglectful'

interface SimulationResult {
  strategy: Strategy
  actionCount: number
  completedStages: StageId[]
  forcedFailedStages: StageId[]
  visitedStages: StageId[]
  stageEndings: string[]
  finalEndingId: string | null
  exitedBeforeFinal: boolean
  terminalStage: StageId
  minMental: number
  minMoney: number
  transitions: string[]
}

interface StrategyController {
  improvedQuarter: string | null
  researchedQuarter: string | null
  neglectfulRotation: number
}

const NON_REPUTATION_STATS: StatKey[] = ['research', 'network', 'mental', 'money']
const NEGLECTFUL_ACTIONS: ActionType[] = ['social', 'work', 'rest']
const EVENT_SUPPRESSION_ROLL = 0.99
const REVIEW_ACCEPT_ROLL = 0
const STAGE_ORDER: StageId[] = [
  'undergrad',
  'graduate',
  'master',
  'phd',
  'postdoc',
  'lecturer',
  'associate',
  'professor'
]
const HONOR_STAGE_ENDINGS = new Set([
  'mini_ug_promising',
  'mini_grad_honor',
  'mini_master_honor',
  'mini_phd_honor',
  'mini_postdoc_lecturer',
  'mini_lecturer_promoted',
  'mini_associate_professor'
])
const ORDINARY_STAGE_ENDINGS = new Set([
  'mini_ug_ordinary',
  'mini_grad_pass',
  'mini_master_pass',
  'mini_phd_pass',
  'mini_postdoc_pass',
  'mini_lecturer_stuck',
  'mini_associate_pass'
])

function simulationContext(
  store: ReturnType<typeof useGameStore>,
  actionCount: number
): string {
  const activeProject = store.stateData.projects.find((project) => !project.done)
  return [
    `actions=${actionCount}`,
    `stage=${store.stateData.stage}`,
    `quarter=${store.stateData.quarter}`,
    `actionsLeft=${store.stateData.actionsLeft}`,
    `stats=${JSON.stringify(store.stateData.stats)}`,
    `project=${activeProject ? JSON.stringify(activeProject) : 'none'}`,
    `scene=${store.currentSceneId}`,
    `ending=${store.ended ? JSON.stringify(store.ended) : 'none'}`
  ].join(' ')
}

function stabilize(
  store: ReturnType<typeof useGameStore>,
  actionCount: number
): 'turn' | 'ending' {
  try {
    return playUntilStable(store, 300)
  } catch (error) {
    throw new Error(`simulation did not stabilize: ${simulationContext(store, actionCount)}`, {
      cause: error
    })
  }
}

function ensureActiveProject(
  store: ReturnType<typeof useGameStore>,
  data: GameData
): ProjectDef | null {
  const active = store.stateData.projects.find((project) => !project.done)
  if (active) return data.projects[active.projectId] ?? null

  const published = new Set(store.stateData.papers.map((paper) => paper.projectId))
  const next = Object.values(data.projects).find(
    (project) => project.stage === store.stateData.stage && !published.has(project.id)
  )
  if (!next) return null

  store.startProject(next.id)
  return next
}

function recommendedResearchAction(
  store: ReturnType<typeof useGameStore>,
  def: ProjectDef | null
): ActionType | null {
  const active = store.stateData.projects.find((project) => !project.done)
  if (!active || !def) return null
  return requiredAction(def.stages[active.stageIndex])
}

function lowestStatAction(store: ReturnType<typeof useGameStore>): ActionType {
  const lowest = NON_REPUTATION_STATS.reduce((candidate, stat) =>
    store.stateData.stats[stat] < store.stateData.stats[candidate] ? stat : candidate
  )
  const actions: Record<StatKey, ActionType> = {
    research: 'study',
    network: 'social',
    mental: 'rest',
    money: 'work',
    reputation: 'study'
  }
  return actions[lowest]
}

function chooseAction(
  strategy: Strategy,
  store: ReturnType<typeof useGameStore>,
  def: ProjectDef | null,
  controller: StrategyController
): ActionType {
  const quarterKey = `${store.stateData.stage}:${store.stateData.quarter}`
  const researchAction = recommendedResearchAction(store, def)

  if (strategy === 'focused') {
    if (store.stateData.stats.mental < 25) return 'rest'
    if (
      researchAction === 'experiment'
      && def
      && store.stateData.stats.money < experimentMoneyCost(def.difficulty)
    ) {
      return 'work'
    }
    return researchAction ?? 'rest'
  }

  if (strategy === 'balanced') {
    if (controller.improvedQuarter !== quarterKey) {
      controller.improvedQuarter = quarterKey
      return lowestStatAction(store)
    }
    return researchAction ?? 'rest'
  }

  if (controller.researchedQuarter !== quarterKey && researchAction) {
    controller.researchedQuarter = quarterKey
    return researchAction
  }
  const action = NEGLECTFUL_ACTIONS[controller.neglectfulRotation % NEGLECTFUL_ACTIONS.length]
  controller.neglectfulRotation += 1
  return action
}

function nextResearchProgress(state: ReturnType<typeof useGameStore>['stateData'], def: ProjectDef): number {
  const mentalFactor = state.stats.mental < LOW_MENTAL_THRESHOLD
    ? LOW_MENTAL_PROGRESS_MULTIPLIER
    : 1
  const insightFactor = state.flags.insight ? 1 + STUDY_INSIGHT_BONUS : 1
  const base = Math.max(
    MIN_RESEARCH_PROGRESS,
    RESEARCH_PROGRESS_BASE - def.difficulty * DIFFICULTY_PROGRESS_PENALTY
  )
  return Math.round(
    base * (1 + state.stats.research / RESEARCH_PROGRESS_STAT_SCALE) * mentalFactor * insightFactor
  )
}

function fixedRngForAction(
  store: ReturnType<typeof useGameStore>,
  def: ProjectDef | null,
  action: ActionType
): () => number {
  const active = store.stateData.projects.find((project) => !project.done)
  const pipelineStage = active && def ? def.stages[active.stageIndex] : null
  const resolvesReview = action === 'submit'
    && pipelineStage === 'submit'
    && active !== undefined
    && def !== null
    && active.progress + nextResearchProgress(store.stateData, def) >= 100

  // A resolving submission consumes the acceptance roll first and the neutral
  // event roll second. Every other action consumes only the neutral event roll.
  return sequenceRng(
    resolvesReview
      ? [REVIEW_ACCEPT_ROLL, EVENT_SUPPRESSION_ROLL]
      : [EVENT_SUPPRESSION_ROLL],
    EVENT_SUPPRESSION_ROLL
  )
}

function simulate(strategy: Strategy): SimulationResult {
  installLocalStorage()
  const data = getContent()
  const store = useGameStore()
  const completedStages: StageId[] = []
  const forcedFailedStages: StageId[] = []
  const visitedStages: StageId[] = []
  const stageEndings: string[] = []
  const controller: StrategyController = {
    improvedQuarter: null,
    researchedQuarter: null,
    neglectfulRotation: 0
  }
  let actionCount = 0
  let minMental = Number.POSITIVE_INFINITY
  let minMoney = Number.POSITIVE_INFINITY
  let finalEndingId: string | null = null
  let exitedBeforeFinal = false
  const transitions: string[] = []

  const observeResources = () => {
    minMental = Math.min(minMental, store.stateData.stats.mental)
    minMoney = Math.min(minMoney, store.stateData.stats.money)
  }

  store.startNewGame()
  expect(stabilize(store, actionCount)).toBe('turn')
  visitedStages.push(store.stateData.stage)
  observeResources()

  for (let guard = 0; guard < 1000; guard++) {
    const def = ensureActiveProject(store, data)
    const action = chooseAction(strategy, store, def, controller)
    const stageBeforeAction = store.stateData.stage

    store.doAction(action, fixedRngForAction(store, def, action))
    actionCount += 1
    observeResources()

    if (store.stateData.phase !== 'turn') stabilize(store, actionCount)
    observeResources()

    const latestPaper = store.stateData.papers.at(-1)
    const transition = [
      `stage=${store.stateData.stage}`,
      `quarter=${store.stateData.quarter}`,
      `scene=${store.currentSceneId}`,
      `action=${action}`,
      `project=${def?.id ?? 'none'}`,
      `paper=${latestPaper ? `${latestPaper.projectId}:${latestPaper.journal}` : 'none'}`,
      `ending=${store.ended?.endingId ?? 'none'}`
    ].join(' ')
    transitions.push(transition)
    if (transitions.length > 20) transitions.shift()

    if (!store.ended) continue

    const ending = store.ended
    const forced = store.stateData.flags.stageFailed === true
    if (forced) forcedFailedStages.push(stageBeforeAction)
    else completedStages.push(stageBeforeAction)

    if (!ending.mini) {
      finalEndingId = ending.endingId
      break
    }

    stageEndings.push(ending.endingId)
    const nextStage = data.miniEndings[ending.endingId]?.nextStage
    if (!nextStage) {
      exitedBeforeFinal = true
      break
    }

    store.advanceStage(nextStage)
    expect(stabilize(store, actionCount)).toBe('turn')
    visitedStages.push(store.stateData.stage)
    observeResources()
  }

  if (actionCount >= 1000) {
    throw new Error(`simulation action guard exhausted: ${simulationContext(store, actionCount)}`)
  }

  return {
    strategy,
    actionCount,
    completedStages,
    forcedFailedStages,
    visitedStages,
    stageEndings,
    finalEndingId,
    exitedBeforeFinal,
    terminalStage: store.stateData.stage,
    minMental,
    minMoney,
    transitions
  }
}

function summary(result: SimulationResult): string {
  return JSON.stringify(result)
}

describe('deterministic progression balance', () => {
  let focused: SimulationResult
  let balanced: SimulationResult
  let neglectful: SimulationResult

  beforeAll(async () => {
    await loadContent()
    focused = simulate('focused')
    balanced = simulate('balanced')
    neglectful = simulate('neglectful')
  })

  it('requires 304 actions to enter every configured minimum quarter before settlement checks', () => {
    // Exhausting the quarter before minQuarters calls nextQuarter(), then the
    // meeting scene returns through backToTurn(), which checks eligible before
    // any action is taken in the newly entered minimum quarter.
    const actionsBeforeMinimumQuarters = STAGE_ORDER.reduce(
      (total, stage) => total + (getContent().stages[stage].minQuarters - 1) * DEFAULT_ACTION_POINTS,
      0
    )

    expect(actionsBeforeMinimumQuarters).toBe(304)
  })

  it('lets the focused strategy complete at least six stages and reach a final ending under 340 actions', () => {
    expect(focused.completedStages.length, summary(focused)).toBeGreaterThanOrEqual(6)
    expect(focused.finalEndingId, summary(focused)).not.toBeNull()
    expect(focused.actionCount, summary(focused)).toBeLessThan(340)
  })

  it('lets the balanced strategy complete at least five stages without mental or money reaching zero', () => {
    expect(balanced.completedStages.length, summary(balanced)).toBeGreaterThanOrEqual(5)
    expect(balanced.minMental, summary(balanced)).toBeGreaterThan(0)
    expect(balanced.minMoney, summary(balanced)).toBeGreaterThan(0)
  })

  it('makes the neglectful strategy fail or exit no later than the PhD stage', () => {
    expect(neglectful.visitedStages, summary(neglectful)).not.toContain('professor')
    expect(STAGE_ORDER.indexOf(neglectful.terminalStage), summary(neglectful)).toBeLessThanOrEqual(
      STAGE_ORDER.indexOf('phd')
    )
    expect(
      neglectful.forcedFailedStages.length > 0 || neglectful.exitedBeforeFinal,
      summary(neglectful)
    ).toBe(true)
  })

  it('covers both ordinary and honor stage endings across the three strategies', () => {
    const endings = [focused, balanced, neglectful].flatMap((result) => result.stageEndings)
    expect(endings.some((ending) => ORDINARY_STAGE_ENDINGS.has(ending)), endings.join(',')).toBe(true)
    expect(endings.some((ending) => HONOR_STAGE_ENDINGS.has(ending)), endings.join(',')).toBe(true)
  })

  it('retains a bounded diagnostic transition transcript for every strategy', () => {
    for (const result of [focused, balanced, neglectful]) {
      expect(result.transitions.length, summary(result)).toBeGreaterThan(0)
      expect(result.transitions.at(-1), summary(result)).toContain(`stage=${result.terminalStage}`)
    }
  })
})
