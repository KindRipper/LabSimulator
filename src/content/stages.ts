import type { StageDef } from '../engine/types'

export const stages: Record<string, StageDef> = {
  undergrad: {
    id: 'undergrad',
    name: '本科新生',
    order: 1,
    introScene: 'title',
    settleScene: 'ch1_settle',
    minQuarters: 12,
    maxQuarters: 12,
    requirements: { projects: 1 }
  },
  graduate: {
    id: 'graduate',
    name: '本科毕业',
    order: 2,
    introScene: 'grad_intro',
    settleScene: 'grad_settle',
    minQuarters: 4,
    maxQuarters: 4,
    requirements: { projects: 1 }
  },
  master: {
    id: 'master',
    name: '硕士',
    order: 3,
    introScene: 'master_intro',
    settleScene: 'master_settle',
    minQuarters: 8,
    maxQuarters: 12,
    requirements: { projects: 1 }
  },
  phd: {
    id: 'phd',
    name: '博士',
    order: 4,
    introScene: 'phd_intro',
    settleScene: 'phd_settle',
    minQuarters: 20,
    maxQuarters: 28,
    requirements: { projects: 2 }
  },
  postdoc: {
    id: 'postdoc',
    name: '博士后',
    order: 5,
    introScene: 'postdoc_intro',
    settleScene: 'postdoc_settle',
    minQuarters: 4,
    maxQuarters: 8,
    requirements: { projects: 2 }
  },
  lecturer: {
    id: 'lecturer',
    name: '讲师',
    order: 6,
    introScene: 'lecturer_intro',
    settleScene: 'lecturer_settle',
    minQuarters: 8,
    maxQuarters: 12,
    requirements: { projects: 1 }
  },
  associate: {
    id: 'associate',
    name: '副教授',
    order: 7,
    introScene: 'associate_intro',
    settleScene: 'associate_settle',
    minQuarters: 12,
    maxQuarters: 20,
    requirements: { projects: 2 }
  },
  professor: {
    id: 'professor',
    name: '教授/实验室负责人',
    order: 8,
    introScene: 'professor_intro',
    settleScene: 'final_settle',
    minQuarters: 16,
    maxQuarters: 40,
    requirements: { projects: 1 }
  }
}
