import { beforeAll, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { endings } from '../../src/content/endings'
import { advance } from '../../src/engine/sceneRunner'
import { createInitialState } from '../../src/engine/state'
import { useAction } from '../../src/engine/turnEngine'
import type { GameData, GameStateData, ProjectDef } from '../../src/engine/types'
import { validateContent } from '../../src/mods/validation'

function finalResult(data: GameData, overrides: Partial<GameStateData['stats']>, flags: GameStateData['flags']): { ending: string; lines: string[] } {
  const state = createInitialState()
  state.stage = 'professor'
  state.stats = { ...state.stats, ...overrides }
  state.flags = flags

  let sceneId = 'final_settle'
  let index = 0
  const lines: string[] = []
  for (let steps = 0; steps < 40; steps += 1) {
    const result = advance(data.scenes[sceneId], state, index)
    if (result.pending?.type === 'end') return { ending: result.pending.ending ?? '', lines }
    if (result.pending?.type === 'line') {
      lines.push(result.pending.line?.text ?? '')
      sceneId = result.sceneId
      index = result.index + 1
      continue
    }
    if (result.pending) throw new Error(`unexpected ${result.pending.type} in ${sceneId}`)
    sceneId = result.sceneId
    index = result.index
  }
  throw new Error('final settlement did not terminate')
}

function finalEnding(data: GameData, overrides: Partial<GameStateData['stats']>, flags: GameStateData['flags']): string {
  return finalResult(data, overrides, flags).ending
}

describe('professor final-ending reachability', () => {
  let data: GameData

  beforeAll(async () => {
    data = await loadContent()
  })

  it.each([
    ['end_nobel', { reputation: 90 }, { breakthroughPaperCount: 2, route_integrity: 3 }],
    ['end_academician', { reputation: 85, network: 60 }, { route_mentorship: 2 }],
    ['end_broker', { reputation: 70, network: 85 }, { route_integrity: 0 }],
    ['end_layflat', { reputation: 84, mental: 70 }, { route_balance: 3, route_integrity: 1 }],
    ['end_tower', { reputation: 70, network: 40, mental: 50 }, { route_integrity: 1 }]
  ] as const)('routes a qualifying career through final_settle to %s', (expected, stats, flags) => {
    expect(finalEnding(data, stats, flags)).toBe(expected)
  })

  it('has one reachable fixture for every and only retained final definition', () => {
    expect(Object.keys(endings).sort()).toEqual([
      'end_academician',
      'end_broker',
      'end_layflat',
      'end_nobel',
      'end_tower'
    ])
  })

  it('keeps both collaboration routes in the tower ending while changing its epilogue', () => {
    const stats = { reputation: 70, network: 40, mental: 50 }
    const collaborative = finalResult(data, stats, { route_integrity: 1, route_collaboration: 3 })
    const independent = finalResult(data, stats, { route_integrity: 1, route_collaboration: 2 })

    expect(collaborative.ending).toBe('end_tower')
    expect(independent.ending).toBe('end_tower')
    expect(collaborative.lines).not.toEqual(independent.lines)
    expect(collaborative.lines.join('')).toContain('共同')
    expect(independent.lines.join('')).toContain('独自')
  })
})

describe('breakthrough publication counter', () => {
  function publishingFixture(
    tags: ProjectDef['tags'],
    initialCount?: boolean | number | string
  ) {
    const state = createInitialState()
    const project: ProjectDef = {
      id: 'publication-fixture',
      title: 'Publication fixture',
      stage: 'undergrad',
      difficulty: 1,
      targetJournal: 'C',
      reputationReward: 1,
      stages: ['paper', 'submit', 'publish'],
      tags
    }
    state.projects = [{
      projectId: project.id,
      stageIndex: 1,
      progress: 99,
      frozen: 0,
      authorRank: 1,
      reviewRound: 0,
      reviewStatus: 'not_submitted',
      currentJournal: 'C',
      done: false
    }]
    state.stats.research = 100
    state.stats.network = 100
    if (initialCount !== undefined) state.flags.breakthroughPaperCount = initialCount
    const data: GameData = {
      characters: {},
      stages: {
        undergrad: {
          id: 'undergrad', name: 'Undergraduate', order: 1,
          introScene: 'intro', settleScene: 'settle', minQuarters: 12, maxQuarters: 12,
          requirements: { projects: 99 }
        }
      },
      scenes: {}, miniEndings: {}, endings: {},
      projects: { [project.id]: project }, events: {}
    }
    return { state, data }
  }

  it('increments a missing legacy counter when a breakthrough project publishes', () => {
    const { state, data } = publishingFixture(['breakthrough'])
    useAction(state, data, 'submit', () => 0)
    expect(state.flags.breakthroughPaperCount).toBe(1)
  })

  it('increments an existing counter only once for a completed project', () => {
    const { state, data } = publishingFixture(['energy-materials', 'breakthrough'], 4)
    useAction(state, data, 'submit', () => 0)
    useAction(state, data, 'submit', () => 0)
    expect(state.flags.breakthroughPaperCount).toBe(5)
  })

  it.each([true, false, '4', 'invalid', Number.NaN, Number.POSITIVE_INFINITY])(
    'treats malformed saved counter %s as zero',
    (savedCount) => {
      const { state, data } = publishingFixture(['breakthrough'], savedCount)
      useAction(state, data, 'submit', () => 0)
      expect(state.flags.breakthroughPaperCount).toBe(1)
    }
  )

  it.each([
    ['major_revision', [0.95, 0]],
    ['not_submitted', [0.95, 0.99]]
  ] as const)('does not increment the counter after %s', (reviewStatus, rolls) => {
    const { state, data } = publishingFixture(['breakthrough'])
    state.stats.research = 0
    state.stats.network = 0
    let rollIndex = 0
    useAction(state, data, 'submit', () => rolls[rollIndex++] ?? 0.99)

    expect(state.projects[0].reviewStatus).toBe(reviewStatus)
    expect(state.flags.breakthroughPaperCount).toBeUndefined()
  })

  it('does not count publication from a project without the breakthrough tag', () => {
    const { state, data } = publishingFixture(['energy-materials'])
    useAction(state, data, 'submit', () => 0)
    expect(state.flags.breakthroughPaperCount).toBeUndefined()
  })
})

describe('final-ending content validation', () => {
  let data: GameData

  beforeAll(async () => {
    data = await loadContent()
  })

  it('reports an end node whose ending definition is missing', () => {
    const fixture = structuredClone(data)
    fixture.scenes.missing_ending_probe = {
      id: 'missing_ending_probe',
      nodes: [{ type: 'end', ending: 'end_missing_probe' }]
    }
    expect(validateContent(fixture)).toContain(
      'scene missing_ending_probe references missing ending end_missing_probe'
    )
  })

  it('reports a final-ending definition that no end node references', () => {
    const fixture = structuredClone(data)
    fixture.endings.end_unreachable_probe = {
      id: 'end_unreachable_probe',
      title: 'Unreachable',
      description: 'No terminal node points here.'
    }
    expect(validateContent(fixture)).toContain(
      'final ending end_unreachable_probe is not referenced by an end node'
    )
  })
})
