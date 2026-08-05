import type { RandomEventDef } from '../engine/types'

export const events: Record<string, RandomEventDef> = {
  ev_course_clash: {
    id: 'ev_course_clash',
    weight: 2,
    once: false,
    trigger: {},
    sceneId: 'ev_course_clash_scene',
    actions: [{ op: 'loseAction', amount: 1 }]
  },
  ev_device_grabbed: {
    id: 'ev_device_grabbed',
    weight: 2,
    once: false,
    trigger: {},
    sceneId: 'ev_device_grabbed_scene',
    actions: [{ op: 'regressProject', amount: 18 }]
  },
  ev_data_scooped: {
    id: 'ev_data_scooped',
    weight: 1,
    once: true,
    trigger: { conditions: ['stat:research>=25'] },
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
    trigger: { conditions: ['stat:research>=20'] },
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
    trigger: {},
    sceneId: 'ev_mentor_guide_scene',
    actions: [
      { op: 'modifyStat', stat: 'research', delta: 3 },
      { op: 'modifyStat', stat: 'mental', delta: 3 }
    ]
  },
  ev_funding_cut: {
    id: 'ev_funding_cut',
    weight: 1,
    once: false,
    trigger: {},
    sceneId: 'ev_funding_cut_scene',
    actions: [{ op: 'modifyStat', stat: 'money', delta: -12 }]
  },
  ev_mate_leave: {
    id: 'ev_mate_leave',
    weight: 1,
    once: false,
    trigger: {},
    sceneId: 'ev_mate_leave_scene',
    actions: []
  },
  ev_dinner: {
    id: 'ev_dinner',
    weight: 1,
    once: false,
    trigger: {},
    sceneId: 'ev_dinner_scene',
    actions: []
  },
  ev_group_rivalry: {
    id: 'ev_group_rivalry',
    weight: 1,
    once: false,
    trigger: { stage: 'master' },
    sceneId: 'ev_group_rivalry_scene',
    actions: []
  },
  ev_group_rivalry_phd: {
    id: 'ev_group_rivalry_phd',
    weight: 1,
    once: false,
    trigger: { stage: 'phd' },
    sceneId: 'ev_group_rivalry_scene',
    actions: []
  },
  ev_group_rivalry_postdoc: {
    id: 'ev_group_rivalry_postdoc',
    weight: 1,
    once: false,
    trigger: { stage: 'postdoc' },
    sceneId: 'ev_group_rivalry_scene',
    actions: []
  },
  ev_conference: {
    id: 'ev_conference',
    weight: 1,
    once: false,
    trigger: { stage: 'master' },
    sceneId: 'ev_conference_scene',
    actions: []
  },
  ev_conference_phd: {
    id: 'ev_conference_phd',
    weight: 1,
    once: false,
    trigger: { stage: 'phd' },
    sceneId: 'ev_conference_scene',
    actions: []
  },
  ev_conference_postdoc: {
    id: 'ev_conference_postdoc',
    weight: 1,
    once: false,
    trigger: { stage: 'postdoc' },
    sceneId: 'ev_conference_scene',
    actions: []
  },

  // ---------- 教师阶段特有事件 ----------
  ev_postdoc_report: {
    id: 'ev_postdoc_report',
    weight: 1,
    once: false,
    trigger: { stage: 'postdoc' },
    sceneId: 'ev_postdoc_report_scene',
    actions: []
  },
  ev_lecturer_student: {
    id: 'ev_lecturer_student',
    weight: 1,
    once: false,
    trigger: { stage: 'lecturer' },
    sceneId: 'ev_lecturer_student_scene',
    actions: []
  },
  ev_assoc_fund: {
    id: 'ev_assoc_fund',
    weight: 1,
    once: false,
    trigger: { stage: 'associate' },
    sceneId: 'ev_assoc_fund_scene',
    actions: []
  },
  ev_prof_whistle: {
    id: 'ev_prof_whistle',
    weight: 1,
    once: false,
    trigger: { stage: 'professor' },
    sceneId: 'ev_prof_whistle_scene',
    actions: []
  }
}

