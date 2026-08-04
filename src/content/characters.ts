import type { Character } from '../engine/types'

export const characters: Record<string, Character> = {
  narrator: { id: 'narrator', name: '' },
  mentor: { id: 'mentor', name: '陈教授', role: '导师' },
  senior: { id: 'senior', name: '林师姐', role: '博士生' }
}
