import type { RandomEventDef } from '../engine/types'

export const events: Record<string, RandomEventDef> = {
  ev_course_clash: {
    id: 'ev_course_clash',
    weight: 2,
    once: false,
    trigger: { stage: 'undergrad', chance: 0.12 },
    sceneId: 'ev_course_clash_scene',
    actions: [{ op: 'loseAction', amount: 1 }]
  },
  ev_lab_ban: {
    id: 'ev_lab_ban',
    weight: 2,
    once: false,
    trigger: { stage: 'undergrad', chance: 0.08, conditions: ['stat:research>=15'] },
    sceneId: 'ev_lab_ban_scene',
    actions: [{ op: 'freezeProject', turns: 2 }]
  },
  ev_device_grabbed: {
    id: 'ev_device_grabbed',
    weight: 2,
    once: false,
    trigger: { stage: 'undergrad', chance: 0.08 },
    sceneId: 'ev_device_grabbed_scene',
    actions: [{ op: 'regressProject', amount: 18 }]
  },
  ev_data_scooped: {
    id: 'ev_data_scooped',
    weight: 1,
    once: true,
    trigger: { stage: 'undergrad', chance: 0.08, conditions: ['stat:research>=25'] },
    sceneId: 'ev_data_scooped_scene',
    actions: [
      { op: 'regressProject', amount: 30 },
      { op: 'modifyStat', stat: 'mental', delta: -8 }
    ]
  },
  ev_author_stolen: {
    id: 'ev_author_stolen',
    weight: 1,
    once: true,
    trigger: { stage: 'undergrad', chance: 0.08, conditions: ['stat:research>=20'] },
    sceneId: 'ev_author_stolen_scene',
    actions: [
      { op: 'downgradeAuthor' },
      { op: 'modifyStat', stat: 'mental', delta: -6 }
    ]
  },
  ev_mentor_guide: {
    id: 'ev_mentor_guide',
    weight: 2,
    once: false,
    trigger: { stage: 'undergrad', chance: 0.1 },
    sceneId: 'ev_mentor_guide_scene',
    actions: [
      { op: 'modifyStat', stat: 'research', delta: 3 },
      { op: 'modifyStat', stat: 'mental', delta: 3 }
    ]
  }
}
