import type { StageDef } from '../engine/types'

export const stages: Record<string, StageDef> = {
  undergrad: {
    id: 'undergrad',
    name: '本科新生',
    order: 1,
    introScene: 'title',
    settleScene: 'ch1_settle',
    requirements: { projects: 1 }
  },
  graduate: { id: 'graduate', name: '本科毕业', order: 2, introScene: '', settleScene: '' },
  master: { id: 'master', name: '硕士', order: 3, introScene: '', settleScene: '' },
  phd: { id: 'phd', name: '博士', order: 4, introScene: '', settleScene: '' },
  postdoc: { id: 'postdoc', name: '博士后', order: 5, introScene: '', settleScene: '' },
  lecturer: { id: 'lecturer', name: '讲师', order: 6, introScene: '', settleScene: '' },
  associate: { id: 'associate', name: '副教授', order: 7, introScene: '', settleScene: '' },
  professor: { id: 'professor', name: '教授/实验室负责人', order: 8, introScene: '', settleScene: '' }
}
