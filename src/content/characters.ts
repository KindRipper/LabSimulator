import type { Character } from '../engine/types'

export const characters: Record<string, Character> = {
  narrator: { id: 'narrator', name: '' },
  mentor: { id: 'mentor', name: '陈教授', role: '导师' },
  senior: { id: 'senior', name: '林师姐', role: '博士生' },
  dean: { id: 'dean', name: '王院长', role: '院长' },
  colleague: { id: 'colleague', name: '老赵', role: '同事' },
  student: { id: 'student', name: '小韩', role: '研究生' }
}
