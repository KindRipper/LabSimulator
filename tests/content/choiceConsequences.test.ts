import { beforeAll, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { evalCondition } from '../../src/engine/conditions'
import { advance, choose } from '../../src/engine/sceneRunner'
import { applyEffects, createInitialState } from '../../src/engine/state'
import type { EffectMap, GameData, Scene } from '../../src/engine/types'
import { validateContent } from '../../src/mods/validation'

const ROUTE_FLAGS = [
  'route_integrity',
  'route_collaboration',
  'route_mentorship',
  'route_balance'
] as const

describe('persistent choice consequences', () => {
  let data: GameData

  beforeAll(async () => {
    data = await loadContent()
  })

  it('adds numeric flag deltas from an implicit zero without overwriting prior choices', () => {
    const state = createInitialState()

    applyEffects(state, { flagDeltas: { route_integrity: 2 } })
    applyEffects(state, { flagDeltas: { route_integrity: -1, route_balance: 1 } })

    expect(state.flags.route_integrity).toBe(1)
    expect(state.flags.route_balance).toBe(1)
  })

  it('rejects malformed or non-finite flag deltas during content validation', () => {
    const fixture = structuredClone(data)
    fixture.scenes.invalid_delta = {
      id: 'invalid_delta',
      nodes: [
        {
          type: 'choice',
          choices: [
            { text: 'invalid number', effects: { flagDeltas: { route_integrity: Number.NaN } }, goto: 'end' },
            { text: 'invalid shape', effects: { flagDeltas: [] } as unknown as EffectMap, goto: 'end' }
          ]
        }
      ]
    }

    expect(validateContent(fixture)).toEqual(expect.arrayContaining([
      'scene invalid_delta choice flagDeltas.route_integrity must be a finite number',
      'scene invalid_delta choice flagDeltas must be a record'
    ]))
  })

  it('offers at least three positive choices for every route without overwriting counters', () => {
    const positiveCounts = Object.fromEntries(ROUTE_FLAGS.map((flag) => [flag, 0])) as Record<string, number>
    for (const scene of Object.values(data.scenes)) {
      for (const node of scene.nodes) {
        if (node.type === 'choice') {
          for (const choice of node.choices) {
            for (const flag of ROUTE_FLAGS) {
              if ((choice.effects?.flagDeltas?.[flag] ?? 0) > 0) positiveCounts[flag] += 1
              expect(choice.effects?.flags?.[flag], `${scene.id}: ${choice.text}`).toBeUndefined()
            }
          }
        }
      }
    }

    for (const flag of ROUTE_FLAGS) {
      expect(positiveCounts[flag], flag).toBeGreaterThanOrEqual(3)
    }
    expect(validateContent(data)).toEqual([])
  })

  it('carries each route through reachable choices into a later career branch', () => {
    const routes = [
      {
        flag: 'route_integrity', writers: [['undergrad_q_2', 0], ['undergrad_q_12', 0]],
        settle: 'master_settle', reader: 'master_integrity_reflection', high: 'master_integrity_high'
      },
      {
        flag: 'route_collaboration', writers: [['undergrad_q_2', 1], ['undergrad_q_6', 0], ['undergrad_q_12', 1]],
        settle: 'phd_settle', reader: 'phd_collaboration_reflection', high: 'phd_collaboration_high'
      },
      {
        flag: 'route_mentorship', writers: [['master_q_6', 1], ['lecturer_q_2', 0]],
        settle: 'lecturer_settle', reader: 'lecturer_mentorship_reflection', high: 'lecturer_mentorship_high'
      },
      {
        flag: 'route_balance', writers: [['undergrad_q_10', 0], ['phd_q_20', 0], ['lecturer_q_10', 0]],
        settle: 'associate_settle', reader: 'associate_balance_reflection', high: 'associate_balance_high'
      }
    ] as const

    for (const route of routes) {
      const state = createInitialState()
      for (const [sceneId, choiceIndex] of route.writers) {
        const scene = data.scenes[sceneId]
        const node = scene.nodes.find((candidate) => candidate.type === 'choice')
        expect(node?.type, `${route.flag} writer ${sceneId}`).toBe('choice')
        if (node?.type !== 'choice') continue
        const result = choose(scene, state, node.choices[choiceIndex])
        expect(result.sceneId, `${sceneId} reachable exit`).toBe('milestone_done')
        expect(advance(data.scenes[result.sceneId], state, 0).pending?.type).toBe('end')
      }

      expect(state.flags[route.flag]).toBe(route.writers.length)
      const settle = data.scenes[route.settle]
      const settleBranch = settle.nodes.find((node) => node.type === 'branch')
      expect(settleBranch?.type).toBe('branch')
      if (settleBranch?.type !== 'branch') continue
      expect(advance(settle, state, settle.nodes.indexOf(settleBranch)).sceneId).toBe(route.reader)
      expect(advance(data.scenes[route.reader], state, 0).sceneId).toBe(route.high)
    }
  })

  it('reads every long-term route in the reachable final settlement graph', () => {
    const reachable = new Set<string>()
    const pending = ['final_settle']
    const readFlags = new Set<string>()

    while (pending.length > 0) {
      const sceneId = pending.pop()!
      if (reachable.has(sceneId)) continue
      reachable.add(sceneId)
      for (const node of data.scenes[sceneId].nodes) {
        if (node.type !== 'branch') continue
        for (const match of node.condition.matchAll(/flag:([\w.-]+)/g)) readFlags.add(match[1])
        pending.push(node.then, node.otherwise)
      }
    }

    expect([...readFlags]).toEqual(expect.arrayContaining([...ROUTE_FLAGS]))
  })

  it('makes every random-event choice affect a long-term route', () => {
    const eventSceneIds = new Set(Object.values(data.events).map((event) => event.sceneId).filter(Boolean))
    const choices: Array<{ scene: Scene; text: string; flagDeltas?: Record<string, number> }> = []

    for (const sceneId of eventSceneIds) {
      const scene = data.scenes[sceneId!]
      for (const node of scene.nodes) {
        if (node.type === 'choice') {
          for (const choice of node.choices) {
            choices.push({ scene, text: choice.text, flagDeltas: choice.effects?.flagDeltas })
          }
        }
      }
    }

    expect(choices.length).toBeGreaterThan(0)
    for (const choice of choices) {
      expect(
        ROUTE_FLAGS.some((flag) => typeof choice.flagDeltas?.[flag] === 'number'),
        `${choice.scene.id}: ${choice.text}`
      ).toBe(true)
    }
  })

  it('executes meeting boasts through the progress branch and applies the matching consequence', () => {
    const state = createInitialState()
    state.stats.reputation = 10
    state.projects = [{
      projectId: 'proj_wash', stageIndex: 0, progress: 0, frozen: 0, authorRank: 1,
      reviewRound: 0, reviewStatus: 'not_submitted', currentJournal: 'C', done: false
    }]

    const meeting = data.scenes.meeting
    const choiceNode = meeting.nodes.find((node) => node.type === 'choice')
    expect(choiceNode?.type).toBe('choice')
    if (choiceNode?.type !== 'choice') return

    const picked = choose(meeting, state, choiceNode.choices[0])
    const branch = advance(data.scenes[picked.sceneId], state, 0)
    expect(branch.sceneId).toBe('meeting_bluff')
    advance(data.scenes[branch.sceneId], state, 1)
    expect(state.stats.reputation).toBe(8)
    expect(state.stats.network).toBe(9)

    state.projects[0].progress = 1
    const progressed = advance(data.scenes[picked.sceneId], state, 0)
    expect(progressed.sceneId).toBe('meeting_good')
    advance(data.scenes[progressed.sceneId], state, 1)
    expect(state.stats.research).toBe(11)
    expect(state.stats.network).toBe(10)
  })

  it('does not treat a completed old project as current meeting progress', () => {
    const state = createInitialState()
    state.projects = [
      {
        projectId: 'proj_wash', stageIndex: 4, progress: 100, frozen: 0, authorRank: 1,
        reviewRound: 0, reviewStatus: 'not_submitted', currentJournal: 'C', done: true
      },
      {
        projectId: 'proj_nano', stageIndex: 0, progress: 0, frozen: 0, authorRank: 1,
        reviewRound: 0, reviewStatus: 'not_submitted', currentJournal: 'C', done: false
      }
    ]

    expect(evalCondition('project:progress>=1', state)).toBe(false)
  })
})
