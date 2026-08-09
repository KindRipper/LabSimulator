import { beforeAll, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import type { GameData, PipelineStageId, ProjectDef, StageId } from '../../src/engine/types'

const canonicalTitles: Record<StageId, string[]> = {
  undergrad: [
    '洗涤剂配方基础',
    '洗涤剂对比实验',
    '纳米材料合成与表征',
    '钙钛矿稳定性文献综述',
    '钙钛矿器件稳定性研究'
  ],
  graduate: ['钙钛矿样品制备与仪器优化'],
  master: ['锂离子电池负极材料改性', '光催化降解有机污染物'],
  phd: ['二维异质结光电输运', '钙钛矿界面机制'],
  postdoc: ['钙钛矿界面钝化策略', '量子点电致发光效率突破'],
  lecturer: ['柔性钙钛矿器件集成', '原位表征揭示器件衰减机制'],
  associate: ['异质结全解水', '单分子电子输运调控'],
  professor: ['钙钛矿光伏产业化中试', 'AI 辅助材料发现']
}

const fullPipeline: PipelineStageId[] = ['experiment', 'data', 'paper', 'submit', 'publish']

const originalProjectMechanics: Record<
  string,
  Pick<ProjectDef, 'difficulty' | 'targetJournal' | 'reputationReward' | 'stages'>
> = {
  proj_innov: { difficulty: 1, targetJournal: 'C', reputationReward: 8, stages: fullPipeline },
  proj_wash: { difficulty: 2, targetJournal: 'C', reputationReward: 10, stages: fullPipeline },
  proj_review: {
    difficulty: 3,
    targetJournal: 'B',
    reputationReward: 15,
    stages: ['data', 'paper', 'submit', 'publish']
  },
  proj_nano: { difficulty: 4, targetJournal: 'B', reputationReward: 18, stages: fullPipeline },
  proj_perovskite: {
    difficulty: 6,
    targetJournal: 'A',
    reputationReward: 26,
    stages: fullPipeline
  },
  proj_thesis: { difficulty: 2, targetJournal: 'C', reputationReward: 6, stages: fullPipeline },
  proj_master_battery: {
    difficulty: 3,
    targetJournal: 'B',
    reputationReward: 15,
    stages: fullPipeline
  },
  proj_master_photo: {
    difficulty: 4,
    targetJournal: 'B',
    reputationReward: 18,
    stages: fullPipeline
  },
  proj_phd_topo: { difficulty: 5, targetJournal: 'A', reputationReward: 24, stages: fullPipeline },
  proj_phd_2d: { difficulty: 6, targetJournal: 'A', reputationReward: 26, stages: fullPipeline },
  proj_postdoc_ind: {
    difficulty: 5,
    targetJournal: 'A',
    reputationReward: 24,
    stages: fullPipeline
  },
  proj_postdoc_top: {
    difficulty: 7,
    targetJournal: 'top',
    reputationReward: 30,
    stages: fullPipeline
  },
  proj_lecturer_pi: {
    difficulty: 5,
    targetJournal: 'A',
    reputationReward: 22,
    stages: fullPipeline
  },
  proj_lecturer_teach: {
    difficulty: 6,
    targetJournal: 'A',
    reputationReward: 26,
    stages: fullPipeline
  },
  proj_assoc_nsfc: {
    difficulty: 6,
    targetJournal: 'A',
    reputationReward: 26,
    stages: fullPipeline
  },
  proj_assoc_top: {
    difficulty: 7,
    targetJournal: 'top',
    reputationReward: 30,
    stages: fullPipeline
  },
  proj_prof_center: {
    difficulty: 7,
    targetJournal: 'A',
    reputationReward: 30,
    stages: fullPipeline
  },
  proj_prof_cross: {
    difficulty: 8,
    targetJournal: 'top',
    reputationReward: 34,
    stages: fullPipeline
  }
}

function sceneText(data: GameData, sceneId: string): string {
  return data.scenes[sceneId].nodes
    .filter((node) => node.type === 'line')
    .map((node) => node.line.text)
    .join('\n')
}

describe('canonical research identity', () => {
  let data: GameData

  beforeAll(async () => {
    data = await loadContent()
  })

  it('keeps the canonical energy-materials progression in stage order', () => {
    for (const stageId of Object.keys(canonicalTitles) as StageId[]) {
      const titles = Object.values(data.projects)
        .filter((project) => project.stage === stageId)
        .map((project) => project.title)

      expect(titles, stageId).toEqual(canonicalTitles[stageId])
    }
  })

  it('tags every stage and every top-journal project coherently', () => {
    for (const stageId of Object.keys(data.stages) as StageId[]) {
      const stageProjects = Object.values(data.projects).filter((project) => project.stage === stageId)
      expect(
        stageProjects.some((project) => project.tags?.includes('energy-materials')),
        `${stageId} energy-materials project`
      ).toBe(true)
    }

    for (const project of Object.values(data.projects)) {
      expect(project.tags?.some((tag) => tag !== 'breakthrough'), `${project.id} domain tag`).toBe(true)
      if (project.targetJournal === 'top') {
        expect(
          project.tags?.some((tag) => tag === 'breakthrough' || tag === 'device'),
          `${project.id} top-project tag`
        ).toBe(true)
      }
    }

    const breakthroughs = Object.values(data.projects)
      .filter((project) => project.tags?.includes('breakthrough'))
      .map((project) => project.id)
      .sort()

    expect(breakthroughs).toEqual(['proj_assoc_top', 'proj_postdoc_top', 'proj_prof_cross'])
  })

  it('does not treat teaching as a journal research pipeline', () => {
    const teachingProjects = Object.values(data.projects).filter((project) =>
      /教学|课堂|课程/.test(project.title)
    )

    expect(teachingProjects).toEqual([])
    expect(sceneText(data, 'lecturer_q_2')).toContain('教学评估')
  })

  it('preserves all project IDs and research mechanics', () => {
    expect(Object.keys(data.projects).sort()).toEqual(Object.keys(originalProjectMechanics).sort())

    for (const [projectId, mechanics] of Object.entries(originalProjectMechanics)) {
      expect(data.projects[projectId], projectId).toMatchObject(mechanics)
    }
  })

  it('keeps every project selected by a scene resolvable', () => {
    const referencedProjectIds = Object.values(data.scenes).flatMap((scene) =>
      scene.nodes.flatMap((node) => {
        if (node.type === 'choice') {
          return node.choices.flatMap((choice) => {
            const projectId = choice.effects?.flags?.projectId
            return typeof projectId === 'string' ? [projectId] : []
          })
        }
        if (node.type === 'effects') {
          const projectId = node.effects.flags?.projectId
          return typeof projectId === 'string' ? [projectId] : []
        }
        return []
      })
    )

    expect(referencedProjectIds.length).toBeGreaterThan(0)
    for (const projectId of referencedProjectIds) {
      expect(data.projects[projectId], `scene project ${projectId}`).toBeDefined()
    }
  })

  it('explains both cross-discipline transitions at their stage entrances', () => {
    const phdIntro = sceneText(data, 'phd_intro')
    expect(phdIntro).toMatch(/化学实验/)
    expect(phdIntro).toMatch(/凝聚态/)
    expect(phdIntro).toMatch(/器件表征/)

    const associateIntro = sceneText(data, 'associate_intro')
    expect(associateIntro).toMatch(/单分子输运/)
    expect(associateIntro).toMatch(/合作支线/)
  })
})
