import type { StageDef } from '../engine/types'

export const stages: Record<string, StageDef> = {
  undergrad: { id: 'undergrad', name: '本科新生', order: 1, introScene: 'title' },
  graduate: { id: 'graduate', name: '本科毕业', order: 2, introScene: '' },
  master: { id: 'master', name: '硕士', order: 3, introScene: '' },
  phd: { id: 'phd', name: '博士', order: 4, introScene: '' },
  postdoc: { id: 'postdoc', name: '博士后', order: 5, introScene: '' },
  lecturer: { id: 'lecturer', name: '讲师', order: 6, introScene: '' },
  associate: { id: 'associate', name: '副教授', order: 7, introScene: '' },
  professor: { id: 'professor', name: '教授/实验室负责人', order: 8, introScene: '' }
}
