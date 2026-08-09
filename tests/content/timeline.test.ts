import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { characters } from '../../src/content/characters'
import { miniEndings } from '../../src/content/endings'
import { scenes } from '../../src/content/scenes'
import { careerScenes } from '../../src/content/scenes_career'
import { careerScenes2 } from '../../src/content/scenes_career2'
import { stages } from '../../src/content/stages'
import { advance } from '../../src/engine/sceneRunner'
import { createInitialState } from '../../src/engine/state'
import { getStageStatus } from '../../src/engine/stageEngine'
import type { GameStateData, PaperRecord, Scene } from '../../src/engine/types'

const allScenes: Record<string, Scene> = { ...scenes, ...careerScenes, ...careerScenes2 }
const milestoneIds = [
  'undergrad_q_2',
  'undergrad_q_6',
  'undergrad_q_10',
  'undergrad_q_12',
  'graduate_q_2',
  'graduate_q_4',
  'master_q_2',
  'master_q_6',
  'master_q_10',
  'phd_q_3',
  'phd_q_10',
  'phd_q_20',
  'phd_q_26',
  'postdoc_q_2',
  'postdoc_q_6',
  'lecturer_q_2',
  'lecturer_q_6',
  'lecturer_q_10',
  'associate_q_2',
  'associate_q_8',
  'associate_q_16',
  'professor_q_4',
  'professor_q_12',
  'professor_q_24',
  'professor_q_36'
] as const
const canonicalTimeline = readFileSync(
  new URL('../../docs/CONTENT_TIMELINE.md', import.meta.url),
  'utf8'
)

function dialogueText(sceneIds = Object.keys(allScenes)): string {
  return sceneIds
    .flatMap((sceneId) => allScenes[sceneId].nodes)
    .filter((node) => node.type === 'line')
    .map((node) => node.line.text)
    .join('\n')
}

function miniEndingText(endingIds = Object.keys(miniEndings)): string {
  return endingIds
    .map((endingId) => `${miniEndings[endingId].title}\n${miniEndings[endingId].description}`)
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

function playScenePath(entrySceneId: string, state: GameStateData): string {
  const lines: string[] = []
  let sceneId = entrySceneId
  let index = 0

  for (let step = 0; step < 100; step += 1) {
    const scene = allScenes[sceneId]
    if (!scene) throw new Error(`Missing scene on path: ${sceneId}`)

    const result = advance(scene, state, index)
    if (!result.pending) {
      if (result.sceneId === sceneId && result.index >= scene.nodes.length) return lines.join('\n')
      sceneId = result.sceneId
      index = result.index
      continue
    }

    if (result.pending.type === 'line') {
      lines.push(result.pending.line.text)
      index = result.index + 1
      continue
    }

    if (result.pending.type === 'end') return lines.join('\n')
    throw new Error(`Unexpected ${result.pending.type} on settlement path in ${sceneId}`)
  }

  throw new Error(`Settlement path did not terminate from ${entrySceneId}`)
}

describe('canonical academic timeline', () => {
  it('documents the exact canonical meaning, duration, and focus for all eight stages', () => {
    const canonicalRows = canonicalTimeline
      .split(/\r?\n/)
      .filter((line) => /^\| (undergrad|graduate|master|phd|postdoc|lecturer|associate|professor) \|/.test(line))

    expect(canonicalRows).toEqual([
      '| undergrad | 本科前三年 | 12 quarters | 入组、基础训练、方向选择 |',
      '| graduate | 本科第四年 | 4 quarters | 毕业设计、升学或退出 |',
      '| master | 硕士 | 8–12 quarters | 独立子课题、首次正式投稿 |',
      '| phd | 博士 | 20–28 quarters | 原创课题、合作竞争、毕业压力 |',
      '| postdoc | 博士后 | 4–8 quarters | 独立方向、基金和教职选择 |',
      '| lecturer | 讲师 | 8–12 quarters | 教学科研冲突、非升即走 |',
      '| associate | 副教授 | 12–20 quarters | 团队、基金、正高评审 |',
      '| professor | 教授/PI | 16–40 quarters | 学术传承、伦理、最终影响 |'
    ])
  })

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

  it('allows truthful normal PhD settlement throughout quarters 20–27 and forces settlement at quarter 28', () => {
    expect(getStageStatus(phdState(19, 2), stages.phd)).toBe('in_progress')

    for (let quarter = 20; quarter <= 27; quarter += 1) {
      const state = phdState(quarter, 2)
      expect(getStageStatus(state, stages.phd), `quarter ${quarter}`).toBe('eligible')

      const normalSettlement = playScenePath('phd_settle', state)
      expect(normalSettlement, `quarter ${quarter}`).toContain('最低五年期限已过')
      expect(normalSettlement, `quarter ${quarter}`).toContain('达到毕业条件的这个季度')
      expect(normalSettlement, `quarter ${quarter}`).toContain('这些年的青春')
      expect(normalSettlement, `quarter ${quarter}`).not.toMatch(/第二十八季度|第七年|退学/)
    }

    expect(getStageStatus(phdState(27, 0), stages.phd)).toBe('in_progress')
    const forcedState = phdState(28, 0)
    forcedState.flags.stageFailed = true
    expect(getStageStatus(forcedState, stages.phd)).toBe('failed')

    const forcedSettlement = playScenePath('phd_settle', forcedState)
    expect(forcedSettlement).not.toContain('达到毕业条件')
    expect(forcedSettlement).toContain('第二十八季度')
    expect(forcedSettlement).toContain('第七年')
    expect(forcedSettlement).toContain('退学申请')
    expect(miniEndings.mini_phd_drop.description).toContain('七年')
    expect(miniEndings.mini_phd_drop.description).not.toContain('五年')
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
    expect(`${dialogueText()}\n${miniEndingText()}`).not.toContain('林教授')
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
    const undergraduateEndingIds = [
      'mini_ug_promising',
      'mini_ug_ordinary',
      'mini_ug_work',
      'mini_ug_fail'
    ]
    const undergradSettlement = `${dialogueText(undergradSettlementIds)}\n${miniEndingText(undergraduateEndingIds)}`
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
    expect(undergradSettlement).not.toMatch(/本科结束|结束了本科|没有论文的四年/)
    expect(miniEndings.mini_ug_promising.description).toContain('进入了本科毕业年')
    expect(miniEndings.mini_ug_ordinary.description).toContain('进入了本科毕业年')
    expect(miniEndings.mini_ug_work.description).toMatch(/离开课题组|实习|就业/)
    expect(miniEndings.mini_ug_fail.description).toMatch(/离开课题组|重新规划/)
    expect(
      undergraduateEndingIds.map((endingId) => ({
        id: miniEndings[endingId].id,
        nextStage: miniEndings[endingId].nextStage
      }))
    ).toEqual([
      { id: 'mini_ug_promising', nextStage: 'graduate' },
      { id: 'mini_ug_ordinary', nextStage: 'graduate' },
      { id: 'mini_ug_work', nextStage: undefined },
      { id: 'mini_ug_fail', nextStage: undefined }
    ])
    expect(graduateSettlement).toContain('本科最后一年')
    expect(graduateSettlement).toContain('毕业论文')
    expect(graduateSettlement).toContain('学士帽')
  })
})

describe('career milestone stories', () => {
  it('provides exactly the planned milestone scene IDs and removes unreachable undergraduate year four IDs', () => {
    const actual = Object.keys(allScenes)
      .filter((id) => /^(undergrad|graduate|master|phd|postdoc|lecturer|associate|professor)_q_\d+$/.test(id))
      .sort()

    expect(actual).toEqual([...milestoneIds].sort())
    expect(allScenes.undergrad_q_13).toBeUndefined()
    expect(allScenes.undergrad_q_16).toBeUndefined()
  })

  it('makes every milestone a consequential decision instead of a quarter announcement', () => {
    const conditionText = Object.values(allScenes)
      .flatMap((scene) => scene.nodes)
      .filter((node) => node.type === 'branch')
      .map((node) => node.condition)
      .join('\n')

    for (const milestoneId of milestoneIds) {
      const scene = allScenes[milestoneId]
      expect(scene, milestoneId).toBeDefined()

      const choices = scene?.nodes
        .filter((node) => node.type === 'choice')
        .flatMap((node) => node.choices) ?? []
      expect(choices.length, `${milestoneId} choices`).toBeGreaterThan(0)
      expect(
        choices.some((choice) =>
          Object.keys(choice.effects?.stats ?? {}).some((stat) => conditionText.includes(`stat:${stat}`))
        ),
        `${milestoneId} later-consumed effect`
      ).toBe(true)

      expect(dialogueText([milestoneId]), milestoneId).not.toMatch(/第\s*\d+\s*季度[^。]*开始|新的季度开始/)
    }
  })

  it('moves the undergraduate year-four substance into the graduate milestones', () => {
    expect(dialogueText(['graduate_q_2'])).toMatch(/大四|秋招|保研/)
    expect(dialogueText(['graduate_q_4'])).toMatch(/毕业|读研|工作/)
  })
})
