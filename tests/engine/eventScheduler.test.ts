import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { createInitialState } from '../../src/engine/state'
import { nextQuarter, scheduleEvent, useAction } from '../../src/engine/turnEngine'
import type {
  GameData,
  ProjectDef,
  RandomEventDef
} from '../../src/engine/types'
import { useGameStore } from '../../src/stores/game'
import { installLocalStorage } from '../helpers/gameTestContext'

function gameData(events: Record<string, RandomEventDef>): GameData {
  return {
    characters: {},
    stages: {
      undergrad: {
        id: 'undergrad',
        name: 'Undergraduate',
        order: 1,
        introScene: 'intro',
        settleScene: 'settle',
        minQuarters: 1,
        maxQuarters: 12,
        requirements: { projects: 1 }
      },
      graduate: {
        id: 'graduate',
        name: 'Graduate',
        order: 2,
        introScene: 'graduate_intro',
        settleScene: 'graduate_settle',
        minQuarters: 1,
        maxQuarters: 12,
        requirements: { projects: 1 }
      }
    },
    scenes: {},
    miniEndings: {},
    endings: {},
    projects: {},
    events
  }
}

function event(
  id: string,
  overrides: Partial<RandomEventDef> = {}
): RandomEventDef {
  return {
    id,
    weight: 1,
    trigger: {},
    actions: [],
    ...overrides
  }
}

function tracedRng(values: number[]) {
  const consumed: number[] = []
  let index = 0
  return {
    consumed,
    rng: () => {
      if (index >= values.length) throw new Error('unexpected RNG call')
      const value = values[index++]
      consumed.push(value)
      return value
    }
  }
}

describe('event scheduler', () => {
  it.each([
    [0.119, true, 2],
    [0.121, false, 1]
  ] as const)('uses one global 0.12 roll at %s', (roll, triggers, expectedCalls) => {
    const state = createInitialState()
    const trace = tracedRng([roll, 0.5])

    const selected = scheduleEvent(state, gameData({ event: event('event') }), trace.rng)

    expect(selected?.id ?? null).toBe(triggers ? 'event' : null)
    expect(trace.consumed).toEqual([roll, ...(triggers ? [0.5] : [])])
    expect(trace.consumed).toHaveLength(expectedCalls)
    expect(state.eventTriggeredQuarter).toBe(triggers ? state.quarter : null)
  })

  it('allows at most one selected event per quarter without another RNG call', () => {
    const state = createInitialState()
    const firstTrace = tracedRng([0.1, 0])

    expect(scheduleEvent(state, gameData({ event: event('event') }), firstTrace.rng)?.id)
      .toBe('event')
    expect(state.eventTriggeredQuarter).toBe(1)

    const secondTrace = tracedRng([])
    expect(scheduleEvent(state, gameData({ event: event('event') }), secondTrace.rng)).toBeNull()
    expect(secondTrace.consumed).toEqual([])

    nextQuarter(state)
    const nextQuarterTrace = tracedRng([0.1, 0])
    expect(scheduleEvent(state, gameData({ event: event('event') }), nextQuarterTrace.rng)?.id)
      .toBe('event')
    expect(nextQuarterTrace.consumed).toEqual([0.1, 0])
    expect(state.eventTriggeredQuarter).toBe(2)
  })

  it('filters stage, once-history, and conditions before weighted selection', () => {
    const state = createInitialState()
    state.eventHistory.push('seen_once')
    const data = gameData({
      wrong_stage: event('wrong_stage', {
        weight: 100,
        trigger: { stages: ['graduate'] }
      }),
      seen_once: event('seen_once', { weight: 100, once: true }),
      locked: event('locked', {
        weight: 100,
        trigger: { conditions: ['stat:research>=50'] }
      }),
      eligible_first: event('eligible_first', { weight: 1 }),
      eligible_second: event('eligible_second', { weight: 3 })
    })
    const trace = tracedRng([0.119, 0.3])

    const selected = scheduleEvent(state, data, trace.rng)

    expect(selected?.id).toBe('eligible_second')
    expect(trace.consumed).toEqual([0.119, 0.3])
  })

  it('returns null for no eligible candidates without RNG or cooldown changes', () => {
    const state = createInitialState()
    state.eventHistory.push('seen_once')
    const data = gameData({
      wrong_stage: event('wrong_stage', { trigger: { stages: ['graduate'] } }),
      seen_once: event('seen_once', { once: true }),
      locked: event('locked', { trigger: { conditions: ['stat:research>=50'] } })
    })
    const trace = tracedRng([])

    expect(scheduleEvent(state, data, trace.rng)).toBeNull()
    expect(trace.consumed).toEqual([])
    expect(state.eventTriggeredQuarter).toBeNull()
  })

  it('rejects a JSON mod event whose stages field is not an array without throwing', () => {
    const state = createInitialState()
    const malformed = event('malformed', {
      trigger: { stages: {} }
    } as unknown as Partial<RandomEventDef>)
    const trace = tracedRng([])

    expect(scheduleEvent(state, gameData({ malformed }), trace.rng)).toBeNull()
    expect(trace.consumed).toEqual([])
    expect(state.eventTriggeredQuarter).toBeNull()
  })

  it('records event history only after selection and never repeats once events', () => {
    const state = createInitialState()
    const data = gameData({ once_event: event('once_event', { once: true }) })
    const firstTrace = tracedRng([0.1, 0])

    const first = useAction(state, data, 'study', firstTrace.rng)

    expect(first.eventSceneId).toBeUndefined()
    expect(state.eventHistory).toEqual(['once_event'])
    expect(state.eventTriggeredQuarter).toBe(1)

    nextQuarter(state)
    const repeatTrace = tracedRng([])
    useAction(state, data, 'study', repeatTrace.rng)
    expect(state.eventHistory).toEqual(['once_event'])
    expect(state.eventTriggeredQuarter).toBe(1)
    expect(repeatTrace.consumed).toEqual([])
  })

  it('continues scheduler RNG after both journal-review rolls', () => {
    const project: ProjectDef = {
      id: 'reviewed',
      title: 'Reviewed project',
      stage: 'undergrad',
      difficulty: 3,
      targetJournal: 'top',
      reputationReward: 10,
      stages: ['paper', 'submit', 'publish']
    }
    const data = gameData({ after_review: event('after_review') })
    data.projects[project.id] = project
    const state = createInitialState()
    state.projects = [{
      projectId: project.id,
      stageIndex: 1,
      progress: 99,
      frozen: 0,
      authorRank: 1,
      reviewRound: 0,
      reviewStatus: 'not_submitted',
      currentJournal: 'top',
      done: false
    }]
    const trace = tracedRng([0.99, 0.99, 0.119, 0.5])

    const result = useAction(state, data, 'submit', trace.rng)

    expect(state.projects[0].reviewStatus).toBe('not_submitted')
    expect(result.eventSceneId).toBeUndefined()
    expect(state.eventHistory).toEqual(['after_review'])
    expect(trace.consumed).toEqual([0.99, 0.99, 0.119, 0.5])
  })

  it('clears a quarter-one cooldown when advancing to another stage quarter one', async () => {
    installLocalStorage()
    await loadContent()
    const store = useGameStore()
    store.stateData.eventTriggeredQuarter = 1
    store.stateData.quarter = 1

    store.advanceStage('graduate')

    expect(store.stateData.stage).toBe('graduate')
    expect(store.stateData.quarter).toBe(1)
    expect(store.stateData.eventTriggeredQuarter).toBeNull()
  })
})
