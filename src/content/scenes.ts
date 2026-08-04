import type { Scene } from '../engine/types'

export const scenes: Record<string, Scene> = {
  title: {
    id: 'title',
    bg: 'campus_gate',
    nodes: [
      { type: 'line', line: { text: '九月的风带着桂花的香气,吹过校门口的横幅。' } },
      { type: 'line', line: { text: '你拖着行李箱,站在大学的门前。这是你作为本科生的第一个学期。' } },
      { type: 'line', line: { text: '前方是四年的未知——而你,还什么都不知道。' } },
      { type: 'line', line: { text: '「象牙塔:生存手记」' } },
      { type: 'effects', effects: {}, next: 'ch1_intro' }
    ]
  },

  ch1_intro: {
    id: 'ch1_intro',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '开学第二周。你刚下课,一个扎着马尾的女生拦住了你。' } },
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '你就是林教授新看中的那个新生?跟我来,导师想见你。'
        }
      },
      {
        type: 'choice',
        choices: [
          {
            text: '立刻跟上师姐',
            effects: { stats: { network: 2, research: 1 } },
            goto: 'ch1_greet'
          },
          {
            text: '先回宿舍放行李,晚点再去',
            effects: { stats: { network: -1 } },
            goto: 'ch1_greet_late'
          }
        ]
      }
    ]
  },

  ch1_greet: {
    id: 'ch1_greet',
    bg: 'lab_room',
    nodes: [
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '欢迎来到课题组。本科生先打杂——洗烧杯、配试剂、给师姐打下手。你有心理准备吗?'
        }
      },
      {
        type: 'choice',
        choices: [
          {
            text: '我想做出一番成就',
            effects: { stats: { research: 3, mental: 2 }, flags: { motivated: true } },
            goto: 'ch1_resolve'
          },
          {
            text: '先混着看看,再说',
            effects: { stats: { research: 1 } },
            goto: 'ch1_resolve'
          }
        ]
      }
    ]
  },

  ch1_greet_late: {
    id: 'ch1_greet_late',
    bg: 'lab_room',
    nodes: [
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '迟到了五分钟。记住,实验室不等人——第一次,我就不计较了。'
        }
      },
      { type: 'effects', effects: { stats: { research: 1 } }, next: 'ch1_resolve' }
    ]
  },

  ch1_resolve: {
    id: 'ch1_resolve',
    bg: 'lab_room',
    nodes: [
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '行啦,别紧张。明天早上八点来实验室,我教你洗烧杯的正确姿势。'
        }
      },
      { type: 'line', line: { text: '走出实验室时,天已经黑了。你回头看了一眼亮灯的窗口——那里,可能就是你的未来。' } },
      { type: 'branch', condition: 'stat:research>=15', then: 'end_promising', otherwise: 'end_ordinary' }
    ]
  },

  end_promising: {
    id: 'end_promising',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '这一学期,你泡在实验室的时间比宿舍还长。林师姐说你是个好苗子。' } },
      { type: 'line', line: { text: '期末,导师拍了拍你的肩膀:「本科阶段的小结局,还不错。」' } },
      { type: 'end', ending: 'mini_ug_promising' }
    ]
  },

  end_ordinary: {
    id: 'end_ordinary',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '学期结束,你的名字没有出现在任何人的谈话里。' } },
      { type: 'line', line: { text: '不算糟糕,但也不算出彩。你的象牙塔之旅,才刚刚开始。' } },
      { type: 'end', ending: 'mini_ug_ordinary' }
    ]
  }
}
