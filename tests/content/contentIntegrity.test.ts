import { beforeAll, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import type { GameData } from '../../src/engine/types'
import { validateContent } from '../../src/mods/validation'

const terminalTargets = new Set(['end', 'title'])

describe('bundled content integrity', () => {
  let data: GameData

  beforeAll(async () => {
    data = await loadContent()
  })

  it('keeps every stage entry and settlement scene resolvable', () => {
    for (const [stageId, stage] of Object.entries(data.stages)) {
      expect(data.scenes[stage.introScene], `${stageId} intro ${stage.introScene}`).toBeDefined()
      expect(data.scenes[stage.settleScene], `${stageId} settle ${stage.settleScene}`).toBeDefined()
    }
  })

  it('keeps every scene transition and ending reference resolvable', () => {
    for (const [sceneId, scene] of Object.entries(data.scenes)) {
      for (const node of scene.nodes) {
        if (node.type === 'branch') {
          for (const target of [node.then, node.otherwise]) {
            if (!terminalTargets.has(target)) {
              expect(data.scenes[target], `${sceneId} branch target ${target}`).toBeDefined()
            }
          }
        }

        if (node.type === 'choice') {
          for (const choice of node.choices) {
            if (!terminalTargets.has(choice.goto)) {
              expect(data.scenes[choice.goto], `${sceneId} choice target ${choice.goto}`).toBeDefined()
            }
          }
        }

        if (node.type === 'effects' && !terminalTargets.has(node.next)) {
          expect(data.scenes[node.next], `${sceneId} effect target ${node.next}`).toBeDefined()
        }

        if (node.type === 'end' && node.ending) {
          expect(
            data.miniEndings[node.ending] ?? data.endings[node.ending],
            `${sceneId} ending ${node.ending}`
          ).toBeDefined()
        }
      }
    }
  })

  it('keeps mini-ending stage references resolvable', () => {
    for (const [endingId, ending] of Object.entries(data.miniEndings)) {
      expect(data.stages[ending.stage], `${endingId} stage ${ending.stage}`).toBeDefined()
      if (ending.nextStage) {
        expect(data.stages[ending.nextStage], `${endingId} next stage ${ending.nextStage}`).toBeDefined()
      }
    }
  })

  it('provides at least as many projects as each stage can require', () => {
    for (const [stageId, stage] of Object.entries(data.stages)) {
      const available = Object.values(data.projects).filter((project) => project.stage === stageId)
      expect(available.length, `${stageId} project pool`).toBeGreaterThanOrEqual(
        stage.requirements?.projects ?? 0
      )
    }
  })

  it('passes the canonical content validator without warnings', () => {
    expect(validateContent(data)).toEqual([])
  })

  it('reports content flags that are written but never read', () => {
    const fixture = structuredClone(data)
    fixture.scenes.flag_probe = {
      id: 'flag_probe',
      nodes: [
        {
          type: 'choice',
          choices: [
            {
              text: '留下一个没有后续的决定',
              effects: { flags: { orphaned_choice: true } },
              goto: 'end'
            }
          ]
        }
      ]
    }

    expect(validateContent(fixture)).toContain('flag orphaned_choice is written but never read')
  })

  it('uses the condition grammar when matching dotted flag reads', () => {
    const fixture = structuredClone(data)
    fixture.scenes.dotted_flag_writer = {
      id: 'dotted_flag_writer',
      nodes: [
        {
          type: 'effects',
          effects: { flags: { 'route.integrity': 1 } },
          next: 'end'
        }
      ]
    }
    fixture.scenes.dotted_flag_reader = {
      id: 'dotted_flag_reader',
      nodes: [
        {
          type: 'branch',
          condition: 'flag:route.integrity>=1',
          then: 'end',
          otherwise: 'end'
        }
      ]
    }

    expect(validateContent(fixture)).not.toContain('flag route.integrity is written but never read')
  })

  it('does not whitelist semantic flags that have no runtime consumer', () => {
    const fixture = structuredClone(data)
    fixture.scenes.unconsumed_semantic_flags = {
      id: 'unconsumed_semantic_flags',
      nodes: [
        {
          type: 'effects',
          effects: {
            flags: {
              lastEnding: 'end_probe',
              miniEnding: 'mini_probe',
              careerDropout: true,
              careerIndustry: true
            }
          },
          next: 'end'
        }
      ]
    }

    expect(validateContent(fixture)).toEqual(expect.arrayContaining([
      'flag lastEnding is written but never read',
      'flag miniEnding is written but never read',
      'flag careerDropout is written but never read',
      'flag careerIndustry is written but never read'
    ]))
  })

  it('exempts only flags with concrete non-condition runtime consumers', () => {
    const fixture = structuredClone(data)
    fixture.scenes.runtime_consumed_flags = {
      id: 'runtime_consumed_flags',
      nodes: [
        {
          type: 'effects',
          effects: { flags: { projectId: 'proj_wash', insight: true } },
          next: 'end'
        }
      ]
    }

    const warnings = validateContent(fixture)
    expect(warnings).not.toContain('flag projectId is written but never read')
    expect(warnings).not.toContain('flag insight is written but never read')
  })
})
