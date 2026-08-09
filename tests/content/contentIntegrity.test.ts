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
})
