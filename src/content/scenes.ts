import type { Scene } from '../engine/types'

type MilestoneChoice = {
  text: string
  effects: NonNullable<import('../engine/types').Choice['effects']>
}

function milestone(
  id: string,
  bg: string,
  lines: import('../engine/types').DialogueLine[],
  choices: MilestoneChoice[]
): Scene {
  return {
    id,
    bg,
    nodes: [
      ...lines.map((line) => ({ type: 'line' as const, line })),
      {
        type: 'choice',
        choices: choices.map((choice) => ({ ...choice, goto: 'milestone_done' }))
      }
    ]
  }
}

export const scenes: Record<string, Scene> = {
  // ---------- 通用季度组会(无里程碑时播放) ----------

  meeting: {
    id: 'meeting',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '季度组会。会议室里,组员们围坐成一圈,投影仪亮着。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '这个季度的进展,一个一个来。从你开始。'
        }
      },
      {
        type: 'choice',
        choices: [
          {
            text: '自信地汇报你的数据,连没做完的都吹了一半',
            goto: 'meeting_boast_check'
          },
          {
            text: '中规中矩地把现状讲清楚',
            effects: { stats: { research: 1 } },
            goto: 'meeting_mid'
          },
          {
            text: '这个季度没怎么推进,支支吾吾糊弄过去',
            effects: { stats: { mental: -2, network: -1 } },
            goto: 'meeting_bad'
          }
        ]
      }
    ]
  },

  meeting_good: {
    id: 'meeting_good',
    bg: 'lab_room',
    nodes: [
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '不错,数据像样。下次组会,我要看到下一版。'
        }
      },
      { type: 'effects', effects: { stats: { research: 1, network: 1 } }, next: 'milestone_done' }
    ]
  },

  meeting_boast_check: {
    id: 'meeting_boast_check',
    bg: 'lab_room',
    nodes: [
      { type: 'branch', condition: 'project:progress>=1', then: 'meeting_good', otherwise: 'meeting_bluff' }
    ]
  },

  meeting_bluff: {
    id: 'meeting_bluff',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { speaker: 'mentor', text: '汇报可以有判断，不能拿尚不存在的数据撑场面。先把实验做出来。' } },
      { type: 'effects', effects: { stats: { reputation: -2, network: -1 } }, next: 'milestone_done' }
    ]
  },

  meeting_mid: {
    id: 'meeting_mid',
    bg: 'lab_room',
    nodes: [
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '嗯,中规中矩。记住,组会不是汇报会,是解决问题的地方。'
        }
      },
      { type: 'end' }
    ]
  },

  meeting_bad: {
    id: 'meeting_bad',
    bg: 'lab_room',
    nodes: [
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '……下个季度,我不想再听到「还在准备」这四个字。'
        }
      },
      { type: 'end' }
    ]
  },
  title: {
    id: 'title',
    bg: 'campus_gate',
    nodes: [
      { type: 'line', line: { text: '九月的风带着桂花的香气,吹过校门口的横幅。' } },
      { type: 'line', line: { text: '你拖着行李箱,站在大学的门前。这是你作为本科生的第一个季度。' } },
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
          text: '你就是陈教授新看中的那个新生?跟我来,导师想见你。'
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
            effects: { stats: { research: 3, mental: 2 } },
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
            text: '「洗涤剂对比实验」——从配方基础入门,熟悉化学实验',
            effects: { flags: { projectId: 'proj_wash' } },
            goto: 'ch1_turn_start'
          },
          {
            text: '「纳米材料合成与表征」——进阶材料制备,挑战更高',
            effects: { flags: { projectId: 'proj_nano' } },
            goto: 'ch1_turn_start'
          },
          {
            text: '「钙钛矿稳定性文献综述」——梳理器件失效问题,从阅读切入',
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
      { type: 'line', line: { text: '你的科研之路,从一个课题开始。接下来,规划好你的每一个季度吧。' } },
      { type: 'end' }
    ]
  },

  // ---------- 阶段结算 ----------

  ch1_settle: {
    id: 'ch1_settle',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '前三年的科研探索告一段落，毕业年即将开始。' } },
      { type: 'branch', condition: 'flag:stageFailed', then: 'settle_fail', otherwise: 'settle_check' }
    ]
  },

  settle_check: {
    id: 'settle_check',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '回顾前三年,你交出了一份科研答卷。' } },
      { type: 'branch', condition: 'stage:papers>=2 || stage:bestJournal==A', then: 'settle_good', otherwise: 'settle_check2' }
    ]
  },

  settle_check2: {
    id: 'settle_check2',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'stage:papers>=1', then: 'settle_mid', otherwise: 'settle_work' }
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
      { type: 'line', line: { text: '你勉强完成了前三年的科研训练,论文算不上惊艳,但也留下了名字。' } },
      { type: 'line', line: { text: '离理想还差一点,但路还长。考研的教室里,你的座位亮了很久。' } },
      { type: 'end', ending: 'mini_ug_ordinary' }
    ]
  },

  settle_work: {
    id: 'settle_work',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '三年过去,你的科研履历上没有论文,只有一摞社团和实习的经历。' } },
      { type: 'line', line: { text: '「科研不适合我。」你递出了简历,走向另一条路。' } },
      { type: 'end', ending: 'mini_ug_work' }
    ]
  },

  settle_fail: {
    id: 'settle_fail',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '论文的 deadline 一拖再拖,导师的电话一个比一个急。' } },
      { type: 'line', line: { text: '阶段结项时,别人交出了完整成果。你拿到的,是一张项目延期通知单。' } },
      { type: 'end', ending: 'mini_ug_fail' }
    ]
  },

  // ---------- 季度剧情 ----------

  undergrad_q_2: milestone(
    'undergrad_q_2',
    'lab_room',
    [
      { text: '林师姐把分光仪的校准片放到你手里。第一次独立上机,每个旋钮都像一道考题。' },
      { speaker: 'senior', text: '仪器会记住每一次马虎。你想先学哪一步?' }
    ],
    [
      { text: '逐项核对标准样,把误差来源记进实验本', effects: { stats: { research: 3 }, flagDeltas: { route_integrity: 1 } } },
      { text: '请师姐完整演示一遍,边看边追问操作理由', effects: { stats: { research: 2, network: 1 }, flagDeltas: { route_collaboration: 1 } } }
    ]
  ),

  sem2_done: {
    id: 'sem2_done',
    bg: 'lab_room',
    nodes: [
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '组会嘛,谁没被怼过几次。习惯就好。加油,这季度争取把实验做完。'
        }
      },
      { type: 'line', line: { text: '第 2 季度,开始了。' } },
      { type: 'end' }
    ]
  },

  undergraduate_grant_memory: {
    id: 'undergraduate_grant_memory',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '期中。学院下发「大学生创新项目」申报通知,导师转发了链接给你。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '申报成功的话,经费 5000 元,够你买试剂了。试试?'
        }
      },
      {
        type: 'choice',
        choices: [
          {
            text: '拼一把,通宵写申报书',
            effects: { stats: { mental: -4 } },
            goto: 'sem3_grant'
          },
          {
            text: '「我论文都忙不过来,算了」',
            effects: {},
            goto: 'sem3_no_grant'
          }
        ]
      }
    ]
  },

  sem3_grant: {
    id: 'sem3_grant',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '一个月后,立项名单公示——你的名字赫然在列。' } },
      { type: 'line', line: { text: '资金 +20!你的实验,终于不用再省着用了。' } },
      { type: 'effects', effects: { stats: { money: 20 } }, next: 'sem3_done' }
    ]
  },

  sem3_no_grant: {
    id: 'sem3_no_grant',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '你把申报的事搁在一边,继续埋头实验。' } },
      { type: 'end' }
    ]
  },

  sem3_done: {
    id: 'sem3_done',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '第 3 季度,开始了。' } },
      { type: 'end' }
    ]
  },

  undergraduate_first_year_memory: {
    id: 'undergraduate_first_year_memory',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '第一学年,快结束了。你终于不再是实验室里最嫩的新人。' } },
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '这季度表现不错,保持下去。等下季度,新来的师弟师妹就要靠你带了。'
        }
      },
      { type: 'line', line: { text: '第 4 季度,开始了。' } },
      { type: 'end' }
    ]
  },

  undergraduate_second_year_memory: {
    id: 'undergraduate_second_year_memory',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '第二年。身边的同学开始讨论考研、考公、找工作。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '别人选什么路,是他们的事。你把手上的数据做完,路自然就有了。'
        }
      },
      { type: 'line', line: { text: '第 5 季度,开始了。' } },
      { type: 'end' }
    ]
  },

  undergrad_q_6: milestone(
    'undergrad_q_6',
    'lab_room',
    [
      { text: '一批关键样品只剩最后两支,林师姐也在等这组数据。谁先用,谁就能赶上投稿窗口。' },
      { speaker: 'senior', text: '你来定吧。一起排计划,还是各抢各的时间?' }
    ],
    [
      { text: '共享排程和原始记录,把两人的实验合成一套', effects: { stats: { network: 3, research: 1 }, flagDeltas: { route_collaboration: 1 } } },
      { text: '承担夜间时段,用自己的结果证明独立能力', effects: { stats: { research: 3, reputation: 1 } } }
    ]
  ),

  undergraduate_third_year_memory: {
    id: 'undergraduate_third_year_memory',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '大三。保研、考研的话题开始在宿舍夜谈里变热。' } },
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '慌什么,你手里有数据,心里就不慌。按你自己的节奏来。'
        }
      },
      { type: 'line', line: { text: '第 7 季度,开始了。' } },
      { type: 'end' }
    ]
  },

  undergraduate_midyear_memory: {
    id: 'undergraduate_midyear_memory',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '大三,过半。实验室门口有人在拍毕业照——那是上一届的学长。' } },
      { type: 'line', line: { text: '你还有整整一年。说长不长,说短不短。' } },
      { type: 'line', line: { text: '第 8 季度,开始了。' } },
      { type: 'end' }
    ]
  },

  undergraduate_career_memory: {
    id: 'undergraduate_career_memory',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '大四了。秋招的宣讲会挤满了人,保研名单也在辅导员桌上躺着。' } },
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '你这几年的成果,够格了。剩下的,就看你自己怎么选。'
        }
      },
      { type: 'line', line: { text: '第 13 季度,开始了。' } },
      { type: 'end' }
    ]
  },

  undergraduate_graduation_memory: {
    id: 'undergraduate_graduation_memory',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '最后一个季度。宿舍楼下的毕业横幅,已经挂起来了。' } },
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '喂,毕业季了。你打算怎么办?读研,还是工作?——先别急着回答,把手头的课题收尾。'
        }
      },
      { type: 'line', line: { text: '最后的冲刺。第 16 季度,开始了。' } },
      { type: 'end' }
    ]
  },

  undergrad_q_10: milestone(
    'undergrad_q_10',
    'night_campus',
    [
      { text: '家里打来电话时,你正在重跑第三次失败的稳定性实验。母亲问你是不是又没好好吃饭。' },
      { speaker: 'mentor', text: '科研不是拿身体换数据。今晚这批样品,你准备怎么处理?' }
    ],
    [
      { text: '写清交接单请同组同学照看,回宿舍吃顿热饭', effects: { stats: { network: 2, research: 1, mental: 3 }, flagDeltas: { route_balance: 1, route_collaboration: 1 } } },
      { text: '完成最关键的对照后停机,给家里回一个长电话', effects: { stats: { research: 2, reputation: 1, mental: 2 }, flagDeltas: { route_balance: 1 } } }
    ]
  ),

  undergrad_q_12: milestone(
    'undergrad_q_12',
    'campus_path',
    [
      { text: '学院开放本科生创新答辩。三年前只会洗烧杯的你,如今要独自解释一整套稳定性方法。' },
      { speaker: 'mentor', text: '答辩不是背结果。让他们看见,这套方法为什么属于你。' }
    ],
    [
      { text: '公开失败记录和修正过程,用完整证据回答质疑', effects: { stats: { research: 3, reputation: 2 }, flagDeltas: { route_integrity: 1 } } },
      { text: '把团队协作讲清楚,主动标出师姐的关键贡献', effects: { stats: { network: 3, reputation: 1 }, flagDeltas: { route_collaboration: 1 } } }
    ]
  ),

  milestone_done: {
    id: 'milestone_done',
    nodes: [{ type: 'end' }]
  },

  // ---------- 随机事件 ----------

  ev_course_clash_scene: {
    id: 'ev_course_clash_scene',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '这季度的专业课恰好和实验室开放时间撞了个满怀。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '课程重要,实验也重要。你自己权衡——但要记住,缺勤超过三次,这门课就挂了。'
        }
      },
      { type: 'line', line: { text: '你不得不抽出时间补课,本季度的可用时间变少了。' } },
      { type: 'end' }
    ]
  },

  ev_device_grabbed_scene: {
    id: 'ev_device_grabbed_scene',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '你抱着样品走进仪器室,发现离心机已经被实验室同伴占了。' } },
      {
        type: 'line',
        line: {
          text: '「这组连续实验急用。你的样品先排队吧,大概三天后轮到你。」对方解释道。'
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
  },

  ev_funding_cut_scene: {
    id: 'ev_funding_cut_scene',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '学院通知:本年度实验经费统一缩减三分之一。' } },
      { type: 'line', line: { text: '从试剂采购到设备维护,你参与或负责的研究计划都必须重新排序。' } },
      { type: 'line', line: { text: '寒意落在实验室预算表上,而不是私人钱包里。' } },
      { type: 'end' }
    ]
  },

  ev_mate_leave_scene: {
    id: 'ev_mate_leave_scene',
    bg: 'lab_room',
    nodes: [
      {
        type: 'line',
        line: {
          text: '实验室同伴这周请假回家,临走前请你照看实验,并把仪器操作说明书留在第三个抽屉。'
        }
      },
      { type: 'line', line: { text: '搭档不在,实验室的重担压到了你身上。' } },
      {
        type: 'choice',
        choices: [
          {
            text: '熬夜钻研说明书,把仪器摸透',
            effects: { stats: { research: 3, mental: -2 }, flagDeltas: { route_integrity: 1 } },
            goto: 'ev_mate_leave_done'
          },
          {
            text: '联系搭档,请对方远程指导',
            effects: { stats: { network: 2 }, flagDeltas: { route_collaboration: 1 } },
            goto: 'ev_mate_leave_done'
          },
          {
            text: '反正没人管,摸鱼一天',
            effects: { stats: { mental: 2 }, flagDeltas: { route_balance: 1 } },
            goto: 'ev_mate_leave_done'
          }
        ]
      }
    ]
  },

  ev_mate_leave_done: {
    id: 'ev_mate_leave_done',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '一周后,搭档回来了,实验室一切照旧。你松了口气。' } },
      { type: 'end' }
    ]
  },

  ev_dinner_scene: {
    id: 'ev_dinner_scene',
    bg: 'campus_path',
    nodes: [
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '今晚课题组聚餐,导师请客!听说经费下来了一笔,不去白不去。'
        }
      },
      {
        type: 'choice',
        choices: [
          {
            text: '去!吃顿好的顺便拉近关系',
            effects: { stats: { network: 3, mental: 2, money: -5 }, flagDeltas: { route_collaboration: 1 } },
            goto: 'ev_dinner_done'
          },
          {
            text: '不去了,实验室还有一摊事',
            effects: { stats: { mental: -2 }, flagDeltas: { route_balance: 1 } },
            goto: 'ev_dinner_done'
          }
        ]
      }
    ]
  },

  ev_dinner_done: {
    id: 'ev_dinner_done',
    bg: 'campus_path',
    nodes: [
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '实验室的感情,都是饭桌上吃出来的。下次记得来啊。'
        }
      },
      { type: 'end' }
    ]
  }
}
