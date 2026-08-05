import { describe, expect, it } from 'vitest'
import { characters } from '../../src/content/characters'
import { scenes } from '../../src/content/scenes'
import { careerScenes } from '../../src/content/scenes_career'
import { careerScenes2 } from '../../src/content/scenes_career2'
import { stages } from '../../src/content/stages'
import { createInitialState } from '../../src/engine/state'
import { getStageStatus } from '../../src/engine/stageEngine'
import type { GameStateData, PaperRecord, Scene } from '../../src/engine/types'

const allScenes: Record<string, Scene> = { ...scenes, ...careerScenes, ...careerScenes2 }

function dialogueText(sceneIds = Object.keys(allScenes)): string {
  return sceneIds
    .flatMap((sceneId) => allScenes[sceneId].nodes)
    .filter((node) => node.type === 'line')
    .map((node) => node.line.text)
    .join('\n')
}

function phdState(quarter: number, paperCount: number): GameStateData {
  const papers: PaperRecord[] = Array.from({ length: paperCount }, (_, index) => ({
    id: `phd-paper-${index}`,
    projectId: `phd-project-${index}`,
    title: `PhD paper ${index}`,
    journal: 'C',
    authorRank: 1,
    reputation: 10,
    stage: 'phd'
  }))

  return {
    ...createInitialState(),
    stage: 'phd',
    quarter,
    papers
  }
}

describe('canonical academic timeline', () => {
  it('keeps all eight stages in canonical order with their exact quarter boundaries', () => {
    expect(
      Object.values(stages)
        .sort((left, right) => left.order - right.order)
        .map((stage) => [stage.id, stage.minQuarters, stage.maxQuarters])
    ).toEqual([
      ['undergrad', 12, 12],
      ['graduate', 4, 4],
      ['master', 8, 12],
      ['phd', 20, 28],
      ['postdoc', 4, 8],
      ['lecturer', 8, 12],
      ['associate', 12, 20],
      ['professor', 16, 40]
    ])
  })

  it('reserves five-year PhD settlement for quarter 20 and forced seven-year settlement for quarter 28', () => {
    expect(getStageStatus(phdState(19, 2), stages.phd)).toBe('in_progress')
    expect(getStageStatus(phdState(20, 2), stages.phd)).toBe('eligible')
    expect(getStageStatus(phdState(27, 0), stages.phd)).toBe('in_progress')
    expect(getStageStatus(phdState(28, 0), stages.phd)).toBe('failed')
    const normalSettlement = dialogueText(['phd_settle', 'phd_settle_pass'])
    const forcedSettlement = dialogueText(['phd_settle_drop'])

    expect(normalSettlement).toContain('第二十季度')
    expect(normalSettlement).toContain('五年')
    expect(forcedSettlement).toContain('第二十八季度')
    expect(forcedSettlement).toContain('第七年')
  })
})

describe('canonical character bible', () => {
  it('keeps the fixed cast IDs and identities', () => {
    expect(
      Object.fromEntries(
        ['mentor', 'senior', 'dean', 'colleague', 'student'].map((id) => [id, characters[id]?.name])
      )
    ).toEqual({
      mentor: '陈教授',
      senior: '林师姐',
      dean: '王院长',
      colleague: '老赵',
      student: '小韩'
    })
  })

  it('keeps every dialogue speaker resolvable', () => {
    for (const [sceneId, scene] of Object.entries(allScenes)) {
      for (const node of scene.nodes) {
        if (node.type === 'line' && node.line.speaker) {
          expect(characters[node.line.speaker], `${sceneId} speaker ${node.line.speaker}`).toBeDefined()
        }
      }
    }
  })

  it('establishes the player surname through 老赵 addressing the player as 老周', () => {
    const colleagueLines = Object.values(allScenes)
      .flatMap((scene) => scene.nodes)
      .filter((node) => node.type === 'line' && node.line.speaker === 'colleague')
      .map((node) => node.line.text)

    expect(colleagueLines.some((text) => text.includes('老周'))).toBe(true)
  })
})

describe('copy consistency', () => {
  it('never refers to the mentor as 林教授', () => {
    expect(dialogueText()).not.toContain('林教授')
  })

  it('ends the first three undergraduate years before the graduate-year stage', () => {
    const undergradSettlementIds = [
      'ch1_settle',
      'settle_check',
      'settle_good',
      'settle_mid',
      'settle_work',
      'settle_fail'
    ]
    const undergradSettlement = dialogueText(undergradSettlementIds)
    const graduateSettlement = dialogueText([
      'grad_intro',
      'grad_settle',
      'grad_settle_honor',
      'grad_settle_pass'
    ])

    expect(allScenes.ch1_settle.nodes[0]).toEqual({
      type: 'line',
      line: { text: '前三年的科研探索告一段落，毕业年即将开始。' }
    })
    expect(undergradSettlement).not.toMatch(/本科阶段.*结束|回顾这四年|完成了毕业要求|四年过去|毕业典礼|学位证|延毕/)
    expect(graduateSettlement).toContain('本科最后一年')
    expect(graduateSettlement).toContain('毕业论文')
    expect(graduateSettlement).toContain('学士帽')
  })
})
