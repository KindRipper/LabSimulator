import { describe, expect, it } from 'vitest'
import { characters } from '../../src/content/characters'
import { endings, miniEndings } from '../../src/content/endings'
import { events } from '../../src/content/events'
import { projects } from '../../src/content/projects'
import { scenes } from '../../src/content/scenes'
import { careerScenes } from '../../src/content/scenes_career'
import { careerScenes2 } from '../../src/content/scenes_career2'
import { stages } from '../../src/content/stages'
import { evalCondition, validateCondition } from '../../src/engine/conditions'
import { createInitialState } from '../../src/engine/state'
import { isEventEligible } from '../../src/engine/turnEngine'
import type { GameData, GameStateData } from '../../src/engine/types'
import { validateContent } from '../../src/mods/validation'

function stateWith(stats: Partial<GameStateData['stats']> = {}): GameStateData {
  return { ...createInitialState(), stats: { ...createInitialState().stats, ...stats } }
}

function bundledContent(): GameData {
  return {
    characters,
    stages,
    scenes: { ...scenes, ...careerScenes, ...careerScenes2 },
    miniEndings,
    endings,
    projects,
    events
  }
}

describe('condition evaluation', () => {
  it('evaluates numeric stat comparisons at their boundary', () => {
    expect(evalCondition('stat:research>=25', stateWith({ research: 24 }))).toBe(false)
    expect(evalCondition('stat:research>=25', stateWith({ research: 25 }))).toBe(true)
  })

  it('evaluates numeric and string flags in OR expressions', () => {
    const state = stateWith()
    state.flags = { paperCount: 1, bestJournal: 'A' }

    expect(evalCondition('flag:paperCount>=2 || flag:bestJournal==A', state)).toBe(true)
  })

  it('evaluates concrete project progress for narrative branches', () => {
    const state = stateWith()
    state.projects = [{
      projectId: 'proj_wash', stageIndex: 1, progress: 0, frozen: 0, authorRank: 1,
      reviewRound: 0, reviewStatus: 'not_submitted', currentJournal: 'C', done: false
    }]

    expect(evalCondition('project:progress>=100', state)).toBe(true)
    expect(evalCondition('project:progress>100', state)).toBe(false)
  })

  it('applies AND precedence inside an OR expression', () => {
    const state = stateWith()
    state.flags = { approved: true, paperCount: 0, bestJournal: 'B' }

    expect(
      evalCondition('flag:approved || flag:paperCount>=2 && flag:bestJournal==A', state)
    ).toBe(true)
  })

  it('evaluates AND expressions', () => {
    expect(
      evalCondition('stat:network>=85 && stat:reputation<60', stateWith({ network: 84 }))
    ).toBe(false)
  })

  it('fails closed for malformed expressions', () => {
    const state = stateWith({ research: 100 })

    expect(evalCondition('stat:research=>25', state)).toBe(false)
    expect(validateCondition('stat:research=>25')).toContain('无法识别的条件表达式')
  })

  it('fails closed for unknown identifiers', () => {
    const state = stateWith()

    expect(evalCondition('stat:unknown>=1', state)).toBe(false)
    expect(evalCondition('!unknown', state)).toBe(false)
    expect(validateCondition('stat:unknown>=1')).toContain('无法识别的条件表达式')
  })

  it('keeps author theft ineligible below its research threshold', () => {
    expect(isEventEligible(stateWith({ research: 10 }), events.ev_author_stolen)).toBe(false)
  })

  it('finds no condition warnings in bundled content', () => {
    expect(validateContent(bundledContent())).toEqual([])
  })

  it('reports malformed scene branches and event triggers', () => {
    const data = bundledContent()
    data.scenes.invalid_condition = {
      id: 'invalid_condition',
      nodes: [
        {
          type: 'branch',
          condition: 'stat:research=>25',
          then: 'end',
          otherwise: 'end'
        }
      ]
    }
    data.events.invalid_condition = {
      id: 'invalid_condition',
      trigger: { conditions: ['stat:unknown>=1'] },
      actions: []
    }

    expect(validateContent(data)).toEqual(
      expect.arrayContaining([
        'scene invalid_condition condition: 无法识别的条件表达式',
        'event invalid_condition condition: 无法识别的条件表达式'
      ])
    )
  })
})
