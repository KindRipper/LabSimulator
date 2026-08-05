import { describe, expect, it } from 'vitest'
import { ACTION_DEFS, createInitialState } from '../../src/engine/state'
import { useAction } from '../../src/engine/turnEngine'
import type {
  ActionType,
  GameData,
  GameStateData,
  PipelineStageId,
  ProjectDef
} from '../../src/engine/types'

const project: ProjectDef = {
  id: 'pipeline-project',
  title: 'Pipeline project',
  stage: 'undergrad',
  difficulty: 3,
  targetJournal: 'B',
  reputationReward: 10,
  stages: ['experiment', 'data', 'paper', 'submit', 'publish']
}

function gameData(def: ProjectDef = project): GameData {
  return {
    characters: {},
    stages: {
      undergrad: {
        id: 'undergrad',
        name: 'Undergraduate',
        order: 1,
        introScene: 'intro',
        settleScene: 'settle',
        minQuarters: 12,
        maxQuarters: 12,
        requirements: { projects: 1 }
      }
    },
    scenes: {},
    miniEndings: {},
    endings: {},
    projects: { [def.id]: def },
    events: {}
  }
}

function eventfulData(def: ProjectDef = project): GameData {
  const data = gameData(def)
  data.events.blocked_action_event = {
    id: 'blocked_action_event',
    trigger: { chance: 1 },
    actions: []
  }
  return data
}

function activeState(def: ProjectDef = project, stage: PipelineStageId = def.stages[0]): GameStateData {
  const state = createInitialState()
  state.phase = 'turn'
  state.projects = [{
    projectId: def.id,
    stageIndex: def.stages.indexOf(stage),
    progress: 10,
    frozen: 0,
    authorRank: 1,
    done: false
  }]
  return state
}

function newAction(type: string): ActionType {
  return type as ActionType
}

describe('research actions follow the active pipeline stage', () => {
  it.each([
    ['experiment', 'experiment'],
    ['analyze', 'data'],
    ['write', 'paper'],
    ['submit', 'submit'],
    ['submit', 'publish']
  ] as const)('%s progresses the %s stage', (action, stage) => {
    const state = activeState(project, stage)

    useAction(state, gameData(), newAction(action), () => 0.99)

    expect(state.projects[0].progress).toBeGreaterThan(10)
    expect(state.actionsLeft).toBe(3)
  })

  it('blocks the wrong research action without spending an action point', () => {
    const state = activeState(project, 'data')
    const before = structuredClone(state)
    let rngCalls = 0

    const result = useAction(state, eventfulData(), 'experiment', () => {
      rngCalls += 1
      return 0.99
    })

    expect(state).toEqual(before)
    expect(result.logs).toContain('当前阶段需要整理数据')
    expect(rngCalls).toBe(0)
  })

  it('blocks research without an active project before spending resources or rolling events', () => {
    const state = createInitialState()
    let rngCalls = 0

    const result = useAction(state, gameData(), 'experiment', () => {
      rngCalls += 1
      return 0.99
    })

    expect(result.logs).toContain('没有进行中的课题')
    expect(state.actionsLeft).toBe(4)
    expect(state.stats).toEqual({
      research: 10,
      network: 10,
      mental: 50,
      money: 50,
      reputation: 0
    })
    expect(rngCalls).toBe(0)
  })

  it('starts a literature-review project with data analysis rather than an experiment', () => {
    const reviewProject: ProjectDef = {
      ...project,
      id: 'literature-review',
      stages: ['data', 'paper', 'submit', 'publish']
    }
    const state = activeState(reviewProject)

    const wrong = useAction(state, gameData(reviewProject), 'experiment', () => 0.99)
    const right = useAction(state, gameData(reviewProject), newAction('analyze'), () => 0.99)

    expect(wrong.logs).toContain('当前阶段需要整理数据')
    expect(state.projects[0].progress).toBeGreaterThan(10)
    expect(state.actionsLeft).toBe(3)
  })

  it.each([
    ['experiment', 'experiment', 1],
    ['analyze', 'data', 2],
    ['write', 'paper', 3],
    ['submit', 'submit', 4]
  ] as const)('%s completes only the current %s stage and discards overflow', (
    action,
    stage,
    expectedStageIndex
  ) => {
    const state = activeState(project, stage)
    state.projects[0].progress = 99

    useAction(state, gameData(), newAction(action), () => 0.99)

    expect(state.projects[0]).toMatchObject({
      stageIndex: expectedStageIndex,
      progress: 0,
      done: false
    })
  })
})

describe('research action resource costs', () => {
  it.each([
    [1, 1],
    [3, 1],
    [4, 2],
    [6, 2],
    [7, 4],
    [10, 4]
  ])('charges difficulty %i experiments %i money', (difficulty, expectedCost) => {
    const def = { ...project, difficulty }
    const state = activeState(def, 'experiment')
    state.stats.money = 10

    useAction(state, gameData(def), 'experiment', () => 0.99)

    expect(state.stats.money).toBe(10 - expectedCost)
    expect(state.stats.mental).toBe(49)
  })

  it('blocks an experiment when funds cannot cover its full cost', () => {
    const def = { ...project, difficulty: 7 }
    const state = activeState(def, 'experiment')
    state.stats.money = 3
    state.flags.insight = true
    const before = structuredClone(state)
    let rngCalls = 0

    const result = useAction(state, eventfulData(def), 'experiment', () => {
      rngCalls += 1
      return 0.99
    })

    expect(result.logs).toContain('资金不足')
    expect(state).toEqual(before)
    expect(rngCalls).toBe(0)
  })

  it.each([
    ['analyze', 'data'],
    ['write', 'paper'],
    ['submit', 'submit']
  ] as const)('%s costs one mental without charging money', (action, stage) => {
    const state = activeState(project, stage)

    useAction(state, gameData(), newAction(action), () => 0.99)

    expect(state.stats.mental).toBe(49)
    expect(state.stats.money).toBe(50)
  })
})

describe('study insight and support actions', () => {
  it('study grants research and stores one insight', () => {
    const state = createInitialState()

    useAction(state, gameData(), 'study', () => 0.99)

    expect(state.stats.research).toBe(12)
    expect(state.flags.insight).toBe(true)
  })

  it('applies insight to the next successful research action once', () => {
    const normal = activeState(project, 'data')
    const insightful = activeState(project, 'data')
    insightful.flags.insight = true

    useAction(normal, gameData(), newAction('analyze'), () => 0.99)
    useAction(insightful, gameData(), newAction('analyze'), () => 0.99)

    expect(normal.projects[0].progress).toBe(39)
    expect(insightful.projects[0].progress).toBe(44)
    expect(insightful.flags.insight).toBeUndefined()

    useAction(insightful, gameData(), newAction('analyze'), () => 0.99)
    expect(insightful.projects[0].progress).toBe(73)
  })

  it('keeps social, rest, and work distinct while applying centralized values', () => {
    const social = createInitialState()
    const rest = createInitialState()
    const work = createInitialState()

    useAction(social, gameData(), 'social', () => 0.99)
    rest.stats.mental = 95
    useAction(rest, gameData(), 'rest', () => 0.99)
    work.stats.money = 95
    useAction(work, gameData(), 'work', () => 0.99)

    expect(social.stats.network).toBe(12)
    expect(rest.stats.mental).toBe(100)
    expect(work.stats.money).toBe(100)
    expect(work.stats.mental).toBe(48)
  })

  it('publishes exactly the eight player actions', () => {
    expect(ACTION_DEFS.map((action) => action.type)).toEqual([
      'experiment',
      'analyze',
      'write',
      'submit',
      'study',
      'social',
      'rest',
      'work'
    ])
  })
})
