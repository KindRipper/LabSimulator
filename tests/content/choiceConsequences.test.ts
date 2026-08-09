import { beforeAll, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { evalCondition } from '../../src/engine/conditions'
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

  it('offers at least three positive choices for every route and reads every route later', () => {
    const positiveCounts = Object.fromEntries(ROUTE_FLAGS.map((flag) => [flag, 0])) as Record<string, number>
    const branchReaders = new Set<string>()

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
        if (node.type === 'branch') {
          for (const flag of ROUTE_FLAGS) {
            if (node.condition.includes(`flag:${flag}`)) branchReaders.add(flag)
          }
        }
      }
    }

    for (const flag of ROUTE_FLAGS) {
      expect(positiveCounts[flag], flag).toBeGreaterThanOrEqual(3)
      expect(branchReaders.has(flag), `${flag} later branch`).toBe(true)
    }
    expect(validateContent(data)).toEqual([])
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

  it('rewards meeting boasts only after real project progress', () => {
    const state = createInitialState()
    state.projects = [{
      projectId: 'proj_wash', stageIndex: 0, progress: 0, frozen: 0, authorRank: 1,
      reviewRound: 0, reviewStatus: 'not_submitted', currentJournal: 'C', done: false
    }]

    expect(evalCondition('project:progress>=1', state)).toBe(false)
    state.projects[0].progress = 1
    expect(evalCondition('project:progress>=1', state)).toBe(true)

    const boast = data.scenes.meeting.nodes.find((node) => node.type === 'choice')
    expect(boast?.type).toBe('choice')
    if (boast?.type !== 'choice') return
    expect(boast.choices[0].goto).toBe('meeting_boast_check')
    expect(data.scenes.meeting_boast_check.nodes).toContainEqual({
      type: 'branch', condition: 'project:progress>=1', then: 'meeting_good', otherwise: 'meeting_bluff'
    })
  })
})
