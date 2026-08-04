import type { ProjectDef } from '../engine/types'

export const projects: Record<string, ProjectDef> = {
  proj_innov: {
    id: 'proj_innov',
    title: '大学生创新项目:清洗剂改良',
    stage: 'undergrad',
    difficulty: 1,
    targetJournal: 'C',
    reputationReward: 8,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },
  proj_wash: {
    id: 'proj_wash',
    title: '洗涤剂对比实验',
    stage: 'undergrad',
    difficulty: 2,
    targetJournal: 'C',
    reputationReward: 10,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },
  proj_review: {
    id: 'proj_review',
    title: '领域综述:钙钛矿电池十年',
    stage: 'undergrad',
    difficulty: 3,
    targetJournal: 'B',
    reputationReward: 15,
    stages: ['data', 'paper', 'submit', 'publish']
  },
  proj_nano: {
    id: 'proj_nano',
    title: '纳米材料合成与表征',
    stage: 'undergrad',
    difficulty: 4,
    targetJournal: 'B',
    reputationReward: 18,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },
  proj_perovskite: {
    id: 'proj_perovskite',
    title: '钙钛矿电池稳定性研究',
    stage: 'undergrad',
    difficulty: 6,
    targetJournal: 'A',
    reputationReward: 26,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  }
}
