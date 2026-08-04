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
      {
        type: 'line',
        line: { text: '走出实验室时,天已经黑了。你回头看了一眼亮灯的窗口——那里,可能就是你的未来。' }
      },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '既然来了,选一个方向吧。做科研,从选对题开始。'
        }
      },
      {
        type: 'choice',
        choices: [
          {
            text: '「洗涤剂对比实验」——入门简单,但能发普刊',
            effects: { flags: { projectId: 'proj_wash' } },
            goto: 'ch1_turn_start'
          },
          {
            text: '「纳米材料合成与表征」——有挑战,但回报更高',
            effects: { flags: { projectId: 'proj_nano' } },
            goto: 'ch1_turn_start'
          },
          {
            text: '「领域综述」——不碰仪器,靠阅读与写作',
            effects: { flags: { projectId: 'proj_review' } },
            goto: 'ch1_turn_start'
          }
        ]
      }
    ]
  },

  ch1_turn_start: {
    id: 'ch1_turn_start',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '你的科研之路,从一个课题开始。接下来,规划好你的每一个学期吧。' } },
      { type: 'end' }
    ]
  },

  // ---------- 阶段结算 ----------

  ch1_settle: {
    id: 'ch1_settle',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '时光飞逝。本科阶段,即将结束。' } },
      { type: 'branch', condition: 'flag:stageFailed', then: 'settle_fail', otherwise: 'settle_check' }
    ]
  },

  settle_check: {
    id: 'settle_check',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'stat:reputation>=15', then: 'settle_good', otherwise: 'settle_mid' }
    ]
  },

  settle_good: {
    id: 'settle_good',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '你交出了令人满意的答卷。论文白纸黑字印在期刊上,名字格外显眼。' } },
      { type: 'line', line: { text: '导师难得地笑了:「继续加油,我等你来读我的研究生。」' } },
      { type: 'end', ending: 'mini_ug_promising' }
    ]
  },

  settle_mid: {
    id: 'settle_mid',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '你勉强完成了毕业要求,论文算不上惊艳,但也留下了名字。' } },
      { type: 'line', line: { text: '离理想还差一点,但路还长。' } },
      { type: 'end', ending: 'mini_ug_ordinary' }
    ]
  },

  settle_fail: {
    id: 'settle_fail',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '论文的 deadline 一拖再拖,导师的电话一个比一个急。' } },
      { type: 'line', line: { text: '你毕业了,但没有论文。嗯,至少……毕业了?或者,并没有。' } },
      { type: 'end', ending: 'mini_ug_fail' }
    ]
  },

  // ---------- 随机事件 ----------

  ev_course_clash_scene: {
    id: 'ev_course_clash_scene',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '这学期的专业课恰好和实验室开放时间撞了个满怀。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '课程重要,实验也重要。你自己权衡——但要记住,缺勤超过三次,这门课就挂了。'
        }
      },
      { type: 'line', line: { text: '你不得不抽出时间补课,本学期的可用时间变少了。' } },
      { type: 'end' }
    ]
  },

  ev_lab_ban_scene: {
    id: 'ev_lab_ban_scene',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '「啪。」实验室的门在你面前关上,师姐叉着腰站在门口。' } },
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '昨天你忘了关通风橱,差点把整组试剂毁了。导师发话:禁入实验室两周,好好反省。'
        }
      },
      { type: 'line', line: { text: '你的课题进度,就此冻结。' } },
      { type: 'end' }
    ]
  },

  ev_device_grabbed_scene: {
    id: 'ev_device_grabbed_scene',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '你抱着样品走进仪器室,发现离心机已经被师兄占了。' } },
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '「师兄在做毕业设计,急用。你的样品?先排队吧,大概三天后轮到你。」'
        }
      },
      { type: 'line', line: { text: '三天后。你的样品,已经在室温下变质了。' } },
      { type: 'end' }
    ]
  },

  ev_data_scooped_scene: {
    id: 'ev_data_scooped_scene',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '这天你打开期刊目录,一篇论文刺痛了你的眼睛。' } },
      {
        type: 'line',
        line: {
          speaker: 'narrator',
          text: '你的实验数据,几乎一字不差地出现在一篇署名「林某某(师姐)」的论文里。'
        }
      },
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '「啊,那个数据啊。导师说你反正也用不上,就给我先用啦。你不会介意吧?」'
        }
      },
      { type: 'line', line: { text: '你介意。但你的实验,不得不从头再来。' } },
      { type: 'end' }
    ]
  },

  ev_author_stolen_scene: {
    id: 'ev_author_stolen_scene',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '论文的初稿终于完成,你激动地把它发给了导师。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '写得不错。我帮你改了几个地方,也顺手加了点「思路贡献」——你应该是第二作者,没问题吧?'
        }
      },
      { type: 'line', line: { text: '第一作者,变成了导师的名字。你的名字,被挤到了第二位。' } },
      { type: 'line', line: { text: '你盯着屏幕,一个字也说不出来。' } },
      { type: 'end' }
    ]
  },

  ev_mentor_guide_scene: {
    id: 'ev_mentor_guide_scene',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '傍晚,实验室只剩你一个人。导师端着茶壶路过,停下脚步。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '实验不顺利?很正常。我年轻时候,一个数据扫了整整三个月。做科研,急不得。'
        }
      },
      { type: 'line', line: { text: '几句闲聊,却让你心里踏实了不少。' } },
      { type: 'end' }
    ]
  }
}
