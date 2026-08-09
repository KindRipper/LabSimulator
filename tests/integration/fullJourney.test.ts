import { beforeEach, describe, expect, it } from 'vitest'
import { getContent, loadContent } from '../../src/content'
import { experimentMoneyCost } from '../../src/engine/balance'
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
  if (route !== 'research-star') return undefined
  return {
    postdoc: 'proj_postdoc_top',
    associate: 'proj_assoc_top',
    professor: 'proj_prof_cross'
  }[stage]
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
    return (deltas.route_balance ?? 0) * 100
      + (deltas.route_collaboration ?? 0) * 10
      - Math.max(0, deltas.route_mentorship ?? 0) * 5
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

function runRoute(route: RouteKind): RouteResult {
  installLocalStorage()
  const data = getContent()
  const store = useGameStore()
  const transcript: TranscriptEntry[] = []
  const visitedStages: StageId[] = []
  const suppressEvents = sequenceRng([], 0.99)

  store.startNewGame()
  if (route === 'research-star') {
    Object.assign(store.stateData.stats, { research: 100, network: 60, mental: 100, money: 100, reputation: 50 })
    Object.assign(store.stateData.flags, { route_integrity: 3, route_mentorship: 2 })
  } else if (route === 'network-first') {
    Object.assign(store.stateData.stats, { research: 100, network: 90, mental: 100, money: 100, reputation: 0 })
    Object.assign(store.stateData.flags, { route_integrity: -5, route_mentorship: -10 })
  } else {
    Object.assign(store.stateData.stats, { research: 100, network: 10, mental: 100, money: 100, reputation: 0 })
    Object.assign(store.stateData.flags, { route_integrity: -5, route_mentorship: -10, route_balance: 3 })
  }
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

      if (!active && stagePapers < requiredPapers && state.quarter >= Math.max(1, targetQuarter - 3)) {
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
        if (def.stages[active.stageIndex] === 'submit' && state.quarter < targetQuarter) {
          action = 'rest'
        }
        if (isResearchAction(action)) active.progress = 99
      }
      const paperCount = state.papers.length
      const resolvesReview = active && def
        && action === 'submit'
        && def.stages[active.stageIndex] === 'submit'
      store.doAction(action, resolvesReview ? sequenceRng([0, 0.99], 0.99) : suppressEvents)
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
    expect(result.transcript.some((entry) => entry.lineText?.includes('学期')), context).toBe(false)
    expect(result.transcript.some((entry) =>
      expectedStages.indexOf(entry.stage) > expectedStages.indexOf('postdoc')
      && entry.sceneId === 'ev_lecturer_student_scene'
      && entry.stage !== 'lecturer'
    ), context).toBe(false)
  })
})
