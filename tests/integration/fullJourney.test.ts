import { beforeEach, describe, expect, it } from 'vitest'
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
import { isResearchAction, requiredAction } from '../../src/engine/researchEngine'
import { getStageMetrics } from '../../src/engine/stageEngine'
import type { ActionType, Choice, ProjectDef, StageId } from '../../src/engine/types'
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

const requiredMilestones = [
  'undergrad_q_2', 'undergrad_q_6', 'undergrad_q_10', 'undergrad_q_12',
  'graduate_q_2', 'graduate_q_4',
  'master_q_2', 'master_q_6', 'master_q_10',
  'phd_q_3', 'phd_q_10', 'phd_q_20', 'phd_q_26',
  'postdoc_q_2', 'postdoc_q_6',
  'lecturer_q_2', 'lecturer_q_6', 'lecturer_q_10',
  'associate_q_2', 'associate_q_8', 'associate_q_16',
  'professor_q_4', 'professor_q_12', 'professor_q_24', 'professor_q_36'
] as const

const settlementQuarter: Record<StageId, number> = {
  undergrad: 12,
  graduate: 4,
  master: 10,
  phd: 26,
  postdoc: 6,
  lecturer: 10,
  associate: 16,
  professor: 36
}

type RouteKind = 'research-star' | 'network-first' | 'balanced'

interface TranscriptEntry {
  stage: StageId
  quarter: number
  sceneId: string
  lineText?: string
  choiceText?: string
  project?: string
  paper?: string
  miniEnding?: string
  finalEnding?: string
  eventId?: string
}

interface RouteResult {
  route: RouteKind
  transcript: TranscriptEntry[]
  visitedStages: StageId[]
  finalEndingId: string
}

function transcriptTail(entries: TranscriptEntry[]): string {
  return JSON.stringify(entries.slice(-20), null, 2)
}

function preferredProject(stage: StageId, route: RouteKind): string | undefined {
  const projects: Partial<Record<StageId, Record<RouteKind, string>>> = {
    postdoc: {
      'research-star': 'proj_postdoc_top',
      'network-first': 'proj_postdoc_ind',
      balanced: 'proj_postdoc_ind'
    },
    associate: {
      'research-star': 'proj_assoc_top',
      'network-first': 'proj_assoc_nsfc',
      balanced: 'proj_assoc_nsfc'
    },
    professor: {
      'research-star': 'proj_prof_cross',
      'network-first': 'proj_prof_center',
      balanced: 'proj_prof_center'
    }
  }
  return projects[stage]?.[route]
}

function routeChoice(route: RouteKind, stage: StageId, choices: Choice[]): Choice {
  const preferred = preferredProject(stage, route)
  const projectChoice = preferred
    ? choices.find((choice) => choice.effects?.flags?.projectId === preferred)
    : undefined
  if (projectChoice) return projectChoice

  const score = (choice: Choice): number => {
    const deltas = choice.effects?.flagDeltas ?? {}
    if (route === 'research-star') {
      return (deltas.route_integrity ?? 0) * 100
        + (deltas.route_mentorship ?? 0) * 20
        + (deltas.route_collaboration ?? 0) * 5
    }
    if (route === 'network-first') {
      return -(deltas.route_integrity ?? 0) * 100
        - Math.max(0, deltas.route_mentorship ?? 0) * 20
        + (deltas.route_collaboration ?? 0) * 10
        + (choice.effects?.stats?.network ?? 0)
    }
    return (deltas.route_balance ?? 0) * 1000
      + (deltas.route_collaboration ?? 0) * 10
      - Math.max(0, deltas.route_integrity ?? 0) * 100
      - (deltas.route_mentorship ?? 0) * 2000
  }
  return [...choices].sort((a, b) => score(b) - score(a))[0]
}

function stabilizeRoute(
  store: ReturnType<typeof useGameStore>,
  route: RouteKind,
  transcript: TranscriptEntry[]
): 'turn' | 'ending' {
  for (let guard = 0; guard < 300; guard++) {
    if (store.ended) return 'ending'
    if (store.stateData.phase === 'turn') return 'turn'
    if (store.currentLine) {
      transcript.push({
        stage: store.stateData.stage,
        quarter: store.stateData.quarter,
        sceneId: store.currentSceneId,
        lineText: store.currentLine.text
      })
      store.next()
      continue
    }
    const choices = store.currentChoices
    if (choices?.length) {
      const choice = routeChoice(route, store.stateData.stage, choices)
      transcript.push({
        stage: store.stateData.stage,
        quarter: store.stateData.quarter,
        sceneId: store.currentSceneId,
        choiceText: choice.text
      })
      store.select(choice)
    }
  }
  throw new Error(`route did not stabilize; last transitions:\n${transcriptTail(transcript)}`)
}

function projectedResearchProgress(
  store: ReturnType<typeof useGameStore>,
  def: ProjectDef
): number {
  const state = store.stateData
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

function fillerAction(route: RouteKind, store: ReturnType<typeof useGameStore>): ActionType {
  if (route === 'network-first') return 'social'
  if (route === 'research-star') return store.stateData.stats.mental < 80 ? 'rest' : 'study'
  const actions: Array<[keyof typeof store.stateData.stats, ActionType]> = [
    ['research', 'study'], ['network', 'social'], ['mental', 'rest'], ['money', 'work']
  ]
  return actions.reduce((lowest, candidate) =>
    store.stateData.stats[candidate[0]] < store.stateData.stats[lowest[0]] ? candidate : lowest
  )[1]
}

function actionRng(
  store: ReturnType<typeof useGameStore>,
  def: ProjectDef | undefined,
  action: ActionType,
  triggerEvent: boolean,
  selectLastEvent: boolean
): () => number {
  const active = store.stateData.projects.find((project) => !project.done)
  const resolvesReview = action === 'submit'
    && active !== undefined
    && def !== undefined
    && def.stages[active.stageIndex] === 'submit'
    && active.progress + projectedResearchProgress(store, def) >= 100
  if (triggerEvent) {
    const selection = selectLastEvent ? 0.999 : 0
    return sequenceRng(resolvesReview ? [0, 0, selection] : [0, selection], 0.99)
  }
  return sequenceRng(resolvesReview ? [0, 0.99] : [0.99], 0.99)
}

function runRoute(route: RouteKind): RouteResult {
  installLocalStorage()
  const data = getContent()
  const store = useGameStore()
  const transcript: TranscriptEntry[] = []
  const visitedStages: StageId[] = []
  const eventStages = new Set<StageId>()
  const eventQuarters = new Set<string>()

  store.startNewGame()
  expect(stabilizeRoute(store, route, transcript), transcriptTail(transcript)).toBe('turn')

  const titleEntries = transcript.filter((entry) => entry.sceneId === 'undergrad_intro').length
  store.saveToSlot('route-checkpoint')
  expect(store.loadFromSlot('route-checkpoint')).toBe(true)
  expect(stabilizeRoute(store, route, transcript), transcriptTail(transcript)).toBe('turn')
  expect(transcript.filter((entry) => entry.sceneId === 'undergrad_intro')).toHaveLength(titleEntries)

  for (let stageGuard = 0; stageGuard < expectedStages.length; stageGuard++) {
    visitedStages.push(store.stateData.stage)
    for (let actionGuard = 0; actionGuard < 2000; actionGuard++) {
      const state = store.stateData
      const targetQuarter = settlementQuarter[state.stage]
      const requiredPapers = data.stages[state.stage].requirements?.projects ?? 0
      const stagePapers = getStageMetrics(state).papers
      let active = state.projects.find((project) => !project.done)

      if (!active && stagePapers < requiredPapers) {
        const published = new Set(state.papers.map((paper) => paper.projectId))
        const preferred = preferredProject(state.stage, route)
        const project = (preferred && !published.has(preferred) ? data.projects[preferred] : undefined)
          ?? Object.values(data.projects).find(
            (candidate) => candidate.stage === state.stage && !published.has(candidate.id)
          )
        if (project) {
          store.startProject(project.id)
          transcript.push({
            stage: state.stage,
            quarter: state.quarter,
            sceneId: store.currentSceneId,
            project: project.id
          })
          active = state.projects.find((candidate) => !candidate.done)
        }
      }

      let action: ActionType = 'rest'
      const def = active ? data.projects[active.projectId] : undefined
      if (active && def) {
        action = nextJourneyAction(store, def)
        const publishingRequiredPaper = def.stages[active.stageIndex] === 'submit'
          && stagePapers === requiredPapers - 1
        if (publishingRequiredPaper && state.quarter < targetQuarter) {
          action = fillerAction(route, store)
        }
      } else {
        action = fillerAction(route, store)
      }
      const paperCount = state.papers.length
      const afterPostdoc = expectedStages.indexOf(state.stage) > expectedStages.indexOf('postdoc')
      const eventQuarter = `${state.stage}:${state.quarter}`
      const integrity = typeof state.flags.route_integrity === 'number'
        ? state.flags.route_integrity
        : 0
      const triggerEvent = afterPostdoc
        && (route === 'network-first'
          ? !eventQuarters.has(eventQuarter)
          : route === 'balanced'
            ? ((state.stage === 'lecturer')
                || (state.stage === 'professor' && integrity >= 3))
              && !eventQuarters.has(eventQuarter)
            : eventStages.size === 0)
      store.doAction(action, actionRng(store, def, action, triggerEvent, route !== 'research-star'))
      const event = triggerEvent
        ? Object.values(data.events).find((candidate) => candidate.sceneId === store.currentSceneId)
        : undefined
      if (event) {
        eventStages.add(state.stage)
        eventQuarters.add(eventQuarter)
        transcript.push({
          stage: state.stage,
          quarter: state.quarter,
          sceneId: store.currentSceneId,
          eventId: event.id
        })
      }
      if (state.papers.length > paperCount) {
        const paper = state.papers.at(-1)!
        transcript.push({
          stage: state.stage,
          quarter: state.quarter,
          sceneId: store.currentSceneId,
          project: paper.projectId,
          paper: `${paper.projectId}:${paper.journal}`
        })
      }

      if (store.stateData.phase !== 'turn') stabilizeRoute(store, route, transcript)
      if (!store.ended) continue

      const ending = store.ended
      transcript.push({
        stage: store.stateData.stage,
        quarter: store.stateData.quarter,
        sceneId: store.currentSceneId,
        ...(ending.mini ? { miniEnding: ending.endingId } : { finalEnding: ending.endingId })
      })
      if (!ending.mini) {
        return { route, transcript, visitedStages, finalEndingId: ending.endingId }
      }
      const nextStage = data.miniEndings[ending.endingId]?.nextStage
      if (!nextStage) throw new Error(`${route} exited early; last transitions:\n${transcriptTail(transcript)}`)
      store.advanceStage(nextStage)
      expect(stabilizeRoute(store, route, transcript), transcriptTail(transcript)).toBe('turn')
      break
    }
  }
  throw new Error(`${route} did not reach a final ending; last transitions:\n${transcriptTail(transcript)}`)
}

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

  it.each([
    ['research-star', ['end_nobel', 'end_academician']],
    ['network-first', ['end_broker']],
    ['balanced', ['end_layflat', 'end_tower']]
  ] as const)('records a coherent %s route transcript', (route, allowedEndings) => {
    const result = runRoute(route)
    const repeated = runRoute(route)
    const context = transcriptTail(result.transcript)
    expect(result.visitedStages, context).toEqual(expectedStages)
    expect(allowedEndings, context).toContain(result.finalEndingId)
    expect(requiredMilestones.every((sceneId) =>
      result.transcript.some((entry) => entry.sceneId === sceneId)
    ), context).toBe(true)
    expect(result.transcript.some((entry) => entry.choiceText), context).toBe(true)
    expect(result.transcript.some((entry) => entry.project), context).toBe(true)
    expect(result.transcript.some((entry) => entry.paper), context).toBe(true)
    expect(result.transcript.some((entry) => entry.miniEnding), context).toBe(true)
    expect(result.transcript.some((entry) => entry.finalEnding), context).toBe(true)
    expect(repeated.finalEndingId, context).toBe(result.finalEndingId)
    expect(repeated.transcript, context).toEqual(result.transcript)
    const careerEvents = result.transcript.filter((entry) => entry.eventId)
    expect(careerEvents.length, context).toBeGreaterThan(0)
    for (const entry of careerEvents) {
      expect(getContent().events[entry.eventId!].trigger.stages, context).toContain(entry.stage)
    }
    const studentOnlyEvents = Object.values(getContent().events)
      .filter((event) => event.trigger.stages?.every((stage) =>
        expectedStages.indexOf(stage) <= expectedStages.indexOf('postdoc')
      ))
      .map((event) => event.id)
    expect(careerEvents.some((entry) => studentOnlyEvents.includes(entry.eventId!)), context).toBe(false)
    expect(result.transcript.some((entry) => entry.lineText?.includes('学期')), context).toBe(false)
    expect(result.transcript.some((entry) =>
      expectedStages.indexOf(entry.stage) > expectedStages.indexOf('postdoc')
      && entry.sceneId === 'ev_lecturer_student_scene'
      && entry.stage !== 'lecturer'
    ), context).toBe(false)
  })
})
