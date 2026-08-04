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
  },

  // ---------- 毕业过渡 ----------
  proj_thesis: {
    id: 'proj_thesis',
    title: '毕业设计:离心机维护与优化',
    stage: 'graduate',
    difficulty: 2,
    targetJournal: 'C',
    reputationReward: 6,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },

  // ---------- 硕士 ----------
  proj_master_battery: {
    id: 'proj_master_battery',
    title: '锂离子电池负极材料改性',
    stage: 'master',
    difficulty: 3,
    targetJournal: 'B',
    reputationReward: 15,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },
  proj_master_photo: {
    id: 'proj_master_photo',
    title: '光催化降解有机污染物',
    stage: 'master',
    difficulty: 4,
    targetJournal: 'B',
    reputationReward: 18,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },

  // ---------- 博士 ----------
  proj_phd_topo: {
    id: 'proj_phd_topo',
    title: '拓扑绝缘体输运性质研究',
    stage: 'phd',
    difficulty: 5,
    targetJournal: 'A',
    reputationReward: 24,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },
  proj_phd_2d: {
    id: 'proj_phd_2d',
    title: '二维材料异质结电子结构',
    stage: 'phd',
    difficulty: 6,
    targetJournal: 'A',
    reputationReward: 26,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },

  // ---------- 博士后 ----------
  proj_postdoc_ind: {
    id: 'proj_postdoc_ind',
    title: '独立课题:钙钛矿界面钝化策略',
    stage: 'postdoc',
    difficulty: 5,
    targetJournal: 'A',
    reputationReward: 24,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },
  proj_postdoc_top: {
    id: 'proj_postdoc_top',
    title: '高被引冲刺:量子点电致发光效率突破',
    stage: 'postdoc',
    difficulty: 7,
    targetJournal: 'top',
    reputationReward: 30,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },

  // ---------- 讲师 ----------
  proj_lecturer_pi: {
    id: 'proj_lecturer_pi',
    title: '独立 PI 筹备课题:柔性钙钛矿器件集成',
    stage: 'lecturer',
    difficulty: 5,
    targetJournal: 'A',
    reputationReward: 22,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },
  proj_lecturer_teach: {
    id: 'proj_lecturer_teach',
    title: '教学相长:翻转课堂实验教学改革',
    stage: 'lecturer',
    difficulty: 6,
    targetJournal: 'A',
    reputationReward: 26,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },

  // ---------- 副教授 ----------
  proj_assoc_nsfc: {
    id: 'proj_assoc_nsfc',
    title: '主持国家自然科学基金:异质结全解水',
    stage: 'associate',
    difficulty: 6,
    targetJournal: 'A',
    reputationReward: 26,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },
  proj_assoc_top: {
    id: 'proj_assoc_top',
    title: '冲击顶刊:单分子电子输运调控',
    stage: 'associate',
    difficulty: 7,
    targetJournal: 'top',
    reputationReward: 30,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },

  // ---------- 教授 ----------
  proj_prof_center: {
    id: 'proj_prof_center',
    title: '重点实验室课题:钙钛矿光伏产业化中试',
    stage: 'professor',
    difficulty: 7,
    targetJournal: 'A',
    reputationReward: 30,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  },
  proj_prof_cross: {
    id: 'proj_prof_cross',
    title: '交叉学科旗舰课题:AI 辅助材料基因组设计',
    stage: 'professor',
    difficulty: 8,
    targetJournal: 'top',
    reputationReward: 34,
    stages: ['experiment', 'data', 'paper', 'submit', 'publish']
  }
}
