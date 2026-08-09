import type { ProjectDef } from '../engine/types'

export const projects: Record<string, ProjectDef> = {
  proj_innov: {
    id: 'proj_innov',
    title: '洗涤剂配方基础',
    stage: 'undergrad',
    difficulty: 1,
    targetJournal: 'C',
    reputationReward: 8,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['industry']
  },
  proj_wash: {
    id: 'proj_wash',
    title: '洗涤剂对比实验',
    stage: 'undergrad',
    difficulty: 2,
    targetJournal: 'C',
    reputationReward: 10,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['industry']
  },
  proj_nano: {
    id: 'proj_nano',
    title: '纳米材料合成与表征',
    stage: 'undergrad',
    difficulty: 4,
    targetJournal: 'B',
    reputationReward: 18,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials']
  },
  proj_review: {
    id: 'proj_review',
    title: '钙钛矿稳定性文献综述',
    stage: 'undergrad',
    difficulty: 3,
    targetJournal: 'B',
    reputationReward: 15,
    stages: ['data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials', 'theory']
  },
  proj_perovskite: {
    id: 'proj_perovskite',
    title: '钙钛矿器件稳定性研究',
    stage: 'undergrad',
    difficulty: 6,
    targetJournal: 'A',
    reputationReward: 26,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials', 'device']
  },

  // ---------- 毕业过渡 ----------
  proj_thesis: {
    id: 'proj_thesis',
    title: '钙钛矿样品制备与仪器优化',
    stage: 'graduate',
    difficulty: 2,
    targetJournal: 'C',
    reputationReward: 6,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials', 'device']
  },

  // ---------- 硕士 ----------
  proj_master_battery: {
    id: 'proj_master_battery',
    title: '锂离子电池负极材料改性',
    stage: 'master',
    difficulty: 3,
    targetJournal: 'B',
    reputationReward: 15,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials']
  },
  proj_master_photo: {
    id: 'proj_master_photo',
    title: '光催化降解有机污染物',
    stage: 'master',
    difficulty: 4,
    targetJournal: 'B',
    reputationReward: 18,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials']
  },

  // ---------- 博士 ----------
  proj_phd_topo: {
    id: 'proj_phd_topo',
    title: '二维异质结光电输运',
    stage: 'phd',
    difficulty: 5,
    targetJournal: 'A',
    reputationReward: 24,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials', 'device', 'theory']
  },
  proj_phd_2d: {
    id: 'proj_phd_2d',
    title: '钙钛矿界面机制',
    stage: 'phd',
    difficulty: 6,
    targetJournal: 'A',
    reputationReward: 26,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials', 'device', 'theory']
  },

  // ---------- 博士后 ----------
  proj_postdoc_ind: {
    id: 'proj_postdoc_ind',
    title: '钙钛矿界面钝化策略',
    stage: 'postdoc',
    difficulty: 5,
    targetJournal: 'A',
    reputationReward: 24,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials', 'device']
  },
  proj_postdoc_top: {
    id: 'proj_postdoc_top',
    title: '量子点电致发光效率突破',
    stage: 'postdoc',
    difficulty: 7,
    targetJournal: 'top',
    reputationReward: 30,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials', 'device', 'breakthrough']
  },

  // ---------- 讲师 ----------
  proj_lecturer_pi: {
    id: 'proj_lecturer_pi',
    title: '柔性钙钛矿器件集成',
    stage: 'lecturer',
    difficulty: 5,
    targetJournal: 'A',
    reputationReward: 22,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials', 'device']
  },
  proj_lecturer_teach: {
    id: 'proj_lecturer_teach',
    title: '原位表征揭示器件衰减机制',
    stage: 'lecturer',
    difficulty: 6,
    targetJournal: 'A',
    reputationReward: 26,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials', 'device']
  },

  // ---------- 副教授 ----------
  proj_assoc_nsfc: {
    id: 'proj_assoc_nsfc',
    title: '异质结全解水',
    stage: 'associate',
    difficulty: 6,
    targetJournal: 'A',
    reputationReward: 26,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials']
  },
  proj_assoc_top: {
    id: 'proj_assoc_top',
    title: '单分子电子输运调控',
    stage: 'associate',
    difficulty: 7,
    targetJournal: 'top',
    reputationReward: 30,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['device', 'theory', 'breakthrough']
  },

  // ---------- 教授 ----------
  proj_prof_center: {
    id: 'proj_prof_center',
    title: '钙钛矿光伏产业化中试',
    stage: 'professor',
    difficulty: 7,
    targetJournal: 'A',
    reputationReward: 30,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials', 'device', 'industry']
  },
  proj_prof_cross: {
    id: 'proj_prof_cross',
    title: 'AI 辅助材料发现',
    stage: 'professor',
    difficulty: 8,
    targetJournal: 'top',
    reputationReward: 34,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish'],
    tags: ['energy-materials', 'theory', 'breakthrough']
  }
}
