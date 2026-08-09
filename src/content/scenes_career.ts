import type { Scene } from '../engine/types'

/**
 * 后续阶段内容(graduate → professor)+ 终局结算。
 * 阶段场景命名约定:
 *   {stage}_intro      阶段开场剧情
 *   {stage}_q_{n}    第 n 季度开场剧情(可选)
 *   {stage}_settle     阶段结算(分支:stageFailed / 高条件 / 普通)
 *   ev_*               随机事件场景
 *   结算小结局场景      settle_*
 */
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
      { type: 'choice', choices: choices.map((choice) => ({ ...choice, goto: 'milestone_done' })) }
    ]
  }
}

export const careerScenes: Record<string, Scene> = {
  // ================= 本科毕业过渡 =================

  grad_intro: {
    id: 'grad_intro',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '保研尘埃落定。你的本科最后一年,还有一件大事——毕业论文。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '毕业设计就接着钙钛矿方向做:把样品制备流程和仪器参数优化下来,别砸了我组的招牌。'
        }
      },
      { type: 'line', line: { text: '毕业年,开始了。' } },
      { type: 'end' }
    ]
  },

  graduate_q_2: milestone(
    'graduate_q_2',
    'campus_path',
    [
      { text: '大四了。秋招宣讲会挤满了人,保研名单也在辅导员桌上躺着;你的毕业设计刚完成第一批样品。' },
      { speaker: 'senior', text: '你这几年的成果够格了。剩下的,是决定把时间押在哪条路上。' }
    ],
    [
      { text: '把仪器参数彻底优化,用毕业设计争取研究生席位', effects: { stats: { research: 3, reputation: 1 } } },
      { text: '带着项目经历参加秋招,也保留继续研究的选择', effects: { stats: { network: 3, research: 1 } } }
    ]
  ),

  graduate_q_4: milestone(
    'graduate_q_4',
    'night_campus',
    [
      { text: '宿舍楼下挂起毕业横幅。最后一组数据、答辩稿和去向确认书同时摆在桌上。' },
      { speaker: 'senior', text: '毕业季了。读研还是工作都可以,先把你亲手做的课题收好尾。' }
    ],
    [
      { text: '补完对照实验,带着完整论文继续读研', effects: { stats: { research: 3, reputation: 2 }, flagDeltas: { route_integrity: 1 } } },
      { text: '整理可复现实验档案,把交接和求职都做扎实', effects: { stats: { network: 2, research: 2 }, flagDeltas: { route_collaboration: 1 } } }
    ]
  ),

  grad_settle: {
    id: 'grad_settle',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '六月,答辩季。你站在讲台上,面对评委席。' } },
      { type: 'branch', condition: 'flag:stageFailed', then: 'grad_settle_fail', otherwise: 'grad_settle_check' }
    ]
  },

  grad_settle_check: {
    id: 'grad_settle_check',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'stat:research>=55', then: 'grad_settle_honor', otherwise: 'grad_settle_pass' }
    ]
  },

  grad_settle_honor: {
    id: 'grad_settle_honor',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '答辩委员会一致通过,推荐你的毕业论文参评校级优秀。' } },
      { type: 'line', line: { text: '评委席上的导师,对你竖起了大拇指。' } },
      { type: 'end', ending: 'mini_grad_honor' }
    ]
  },

  grad_settle_pass: {
    id: 'grad_settle_pass',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '「通过。」主评委宣布结果时,你长舒了一口气。' } },
      { type: 'line', line: { text: '学士帽抛向天空。你的学术之路,还将继续。', cg: 'cg_graduation' } },
      { type: 'end', ending: 'mini_grad_pass' }
    ]
  },

  grad_settle_fail: {
    id: 'grad_settle_fail',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '论文在最后一周勉强赶完,字体大小混乱,图表全是截图。' } },
      { type: 'line', line: { text: '评委们交换了一个意味深长的眼神。答辩,惊险通过。' } },
      { type: 'effects', effects: {}, next: 'grad_settle_fail2' }
    ]
  },

  grad_settle_fail2: {
    id: 'grad_settle_fail2',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '「我发誓,再也不碰科研了。」你对自己说。' } },
      { type: 'end', ending: 'mini_grad_quit' }
    ]
  },

  // ================= 硕士 =================

  master_intro: {
    id: 'master_intro',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '研究生的生活,从第一间属于自己的实验室工位开始。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '硕士两年半,要求不高:一篇像样的论文,毕业。开始吧。'
        }
      },
      { type: 'line', line: { text: '你终于,不再只是「打杂」的了。' } },
      { type: 'end' }
    ]
  },

  master_q_2: milestone(
    'master_q_2',
    'lab_room',
    [
      { text: '开题答辩上,你第一次不再复述导师的问题,而是要为自己的子课题划出边界。' },
      { speaker: 'mentor', text: '锂电负极和光催化都能做。告诉评委,哪一个问题由你负责到底。' }
    ],
    [
      { text: '收窄变量,先建立一套可复现的材料制备方法', effects: { stats: { research: 3, reputation: 1 } } },
      { text: '联络测试平台,用跨组表征支撑更大胆的假设', effects: { stats: { network: 3, research: 1 }, flagDeltas: { route_collaboration: 1 } } }
    ]
  ),

  master_q_6: milestone(
    'master_q_6',
    'lab_room',
    [
      { text: '林师姐把设备预约账号交给你:从今天起,这套反应和表征流程由你维护。' },
      { speaker: 'senior', text: '会操作不算本事。别人做不出来时,你能找出原因才算拥有方法。' }
    ],
    [
      { text: '建立故障清单和标准样,让方法经得住复现', effects: { stats: { research: 4, reputation: 1 }, flagDeltas: { route_integrity: 1 } } },
      { text: '组织一次操作培训,边教新人边修订流程', effects: { stats: { network: 3, research: 2 }, flagDeltas: { route_mentorship: 1 } } }
    ]
  ),

  master_q_10: milestone(
    'master_q_10',
    'campus_path',
    [
      { text: '第一篇正式投稿只差署名确认。合作组希望把提供仪器的人列为共同一作。' },
      { speaker: 'mentor', text: '论文要发,关系也要走远。你来提出一份经得起追问的贡献说明。' }
    ],
    [
      { text: '逐项列出贡献,按实际工作协商署名', effects: { stats: { reputation: 3, network: 1 }, flagDeltas: { route_integrity: 1 } } },
      { text: '补做关键实验换取主导权,同时保留合作方应有位置', effects: { stats: { research: 3, network: 2 }, flagDeltas: { route_collaboration: 1 } } }
    ]
  ),

  master_settle: {
    id: 'master_settle',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '硕士生涯进入尾声。是时候,交出一份答卷了。' } },
      { type: 'branch', condition: 'flag:stageFailed', then: 'master_settle_fail', otherwise: 'master_integrity_reflection' }
    ]
  },

  master_integrity_reflection: {
    id: 'master_integrity_reflection',
    nodes: [{ type: 'branch', condition: 'flag:route_integrity>=2', then: 'master_integrity_high', otherwise: 'master_integrity_low' }]
  },
  master_integrity_high: {
    id: 'master_integrity_high',
    nodes: [
      { type: 'line', line: { text: '答辩委员特别肯定了你完整保留失败记录和复现实验的习惯。' } },
      { type: 'effects', effects: {}, next: 'master_settle_check' }
    ]
  },
  master_integrity_low: {
    id: 'master_integrity_low',
    nodes: [
      { type: 'line', line: { text: '整理答辩材料时，你第一次意识到，一份可信的失败记录也属于成果。' } },
      { type: 'effects', effects: {}, next: 'master_settle_check' }
    ]
  },

  master_settle_check: {
    id: 'master_settle_check',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'stat:research>=70', then: 'master_settle_honor', otherwise: 'master_settle_pass' }
    ]
  },

  master_settle_honor: {
    id: 'master_settle_honor',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '你的硕士论文被评为优秀,答辩现场甚至有外校老师来旁听。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '读博吧。你的天分,不该止步于此。'
        }
      },
      { type: 'end', ending: 'mini_master_honor' }
    ]
  },

  master_settle_pass: {
    id: 'master_settle_pass',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '顺利答辩,硕士学位到手。' } },
      { type: 'line', line: { text: '「要不要继续读博?」导师问。你沉默了一秒——然后点了点头。' } },
      { type: 'end', ending: 'mini_master_pass' }
    ]
  },

  master_settle_fail: {
    id: 'master_settle_fail',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '论文难产,导师的脸色越来越难看。' } },
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '隔壁大厂来校招,待遇相当可以……要不,你考虑一下?'
        }
      },
      { type: 'line', line: { text: '你盯着实验室的天花板,想了很久很久。' } },
      { type: 'effects', effects: {}, next: 'master_settle_fail2' }
    ]
  },

  master_settle_fail2: {
    id: 'master_settle_fail2',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '你收拾了工位。学术圈的水太深,你决定去外面的世界看看。' } },
      { type: 'end', ending: 'mini_master_industry' }
    ]
  },

  // ================= 博士 =================

  phd_intro: {
    id: 'phd_intro',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '博士第一年。你拥有了自己的小课题和一台专属仪器。' } },
      {
        type: 'line',
        line: {
          text: '从硕士阶段的化学实验出发,你开始补上凝聚态物理与器件表征训练,把样品制备延伸到光电输运和界面机制。'
        }
      },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '博士毕业要求:两篇核心期刊。顺利的话五年,不顺利……你懂的。'
        }
      },
      { type: 'line', line: { text: '你摸了摸自己茂密的头发。五年,应该扛得住吧。' } },
      { type: 'end' }
    ]
  },

  phd_q_3: milestone(
    'phd_q_3',
    'lab_room',
    [
      { text: '第一套光电输运数据与你熟悉的化学表征互相矛盾。你必须真正跨过学科边界。' },
      { speaker: 'mentor', text: '别急着挑顺眼的数据。是回炉补物理,还是请合作组共同拆问题?' }
    ],
    [
      { text: '系统补完能带与输运模型,亲自重算所有曲线', effects: { stats: { research: 4 } } },
      { text: '带着原始数据请教物理学院,建立固定讨论机制', effects: { stats: { network: 3, research: 2 }, flagDeltas: { route_collaboration: 1 } } }
    ]
  ),

  phd_q_10: milestone(
    'phd_q_10',
    'campus_path',
    [
      { text: '合作组抢先报告了与你相近的界面机制。林师姐提醒你,现在可以封锁数据,也可以把合作做深。' },
      { speaker: 'senior', text: '竞争会过去,共同留下的证据才算数。你准备怎么谈?' }
    ],
    [
      { text: '共享可验证的数据边界,换取联合实验和明确署名', effects: { stats: { network: 4, reputation: 1 }, flagDeltas: { route_collaboration: 1 } } },
      { text: '独立完成关键对照,再以完整证据正面竞争', effects: { stats: { research: 4, reputation: 2 } } }
    ]
  ),

  phd_q_20: milestone(
    'phd_q_20',
    'night_campus',
    [
      { text: '最低毕业年限到了。体检报告上的警告、家人的未接来电和审稿意见叠在同一张桌上。' },
      { speaker: 'mentor', text: '达到年限不等于必须透支。你要的是毕业,也要能走到毕业以后。' }
    ],
    [
      { text: '冻结非关键支线,把健康与毕业主线同时排进日程', effects: { stats: { research: 2, reputation: 1, mental: 5 }, flagDeltas: { route_balance: 1 } } },
      { text: '请团队分担重复实验,自己集中完成论文论证', effects: { stats: { network: 3, research: 3 }, flagDeltas: { route_collaboration: 1 } } }
    ]
  ),

  phd_q_26: milestone(
    'phd_q_26',
    'lab_room',
    [
      { text: '毕业窗口逼近,一组漂亮但无法复现的数据可能决定你能否及时送审。' },
      { speaker: 'mentor', text: '制度会催你,证据不会。最后这一步,你自己签字。' }
    ],
    [
      { text: '撤下可疑图,提交更克制但可复现的版本', effects: { stats: { reputation: 4, research: 1 }, flagDeltas: { route_integrity: 1 } } },
      { text: '申请延后送审,重做决定性实验', effects: { stats: { research: 4, reputation: 2 }, flagDeltas: { route_integrity: 1, route_balance: 1 } } }
    ]
  ),

  phd_settle: {
    id: 'phd_settle',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'flag:stageFailed', then: 'phd_settle_drop', otherwise: 'phd_collaboration_reflection' }
    ]
  },

  phd_collaboration_reflection: {
    id: 'phd_collaboration_reflection',
    nodes: [{ type: 'branch', condition: 'flag:route_collaboration>=3', then: 'phd_collaboration_high', otherwise: 'phd_collaboration_low' }]
  },
  phd_collaboration_high: {
    id: 'phd_collaboration_high',
    nodes: [
      { type: 'line', line: { text: '物理学院的合作者坐在答辩席后排；这篇论文已经不只是一个人的成果。' } },
      { type: 'effects', effects: {}, next: 'phd_settle_normal' }
    ]
  },
  phd_collaboration_low: {
    id: 'phd_collaboration_low',
    nodes: [
      { type: 'line', line: { text: '你独自核对最后一遍数据，也记住了未来需要主动建立的合作关系。' } },
      { type: 'effects', effects: {}, next: 'phd_settle_normal' }
    ]
  },

  phd_settle_normal: {
    id: 'phd_settle_normal',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '最低五年期限已过。达到毕业条件的这个季度,你的博士生涯迎来了终审。' } },
      { type: 'effects', effects: {}, next: 'phd_settle_check' }
    ]
  },

  phd_settle_check: {
    id: 'phd_settle_check',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'stat:research>=85 || stage:papers>=3', then: 'phd_settle_honor', otherwise: 'phd_settle_pass' }
    ]
  },

  phd_settle_honor: {
    id: 'phd_settle_honor',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '答辩结束,全场鼓掌。你的博士论文,被学院推荐参评优秀博士论文。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '来,做我的博后吧。实验室的摊子,早晚是你的。'
        }
      },
      { type: 'end', ending: 'mini_phd_honor' }
    ]
  },

  phd_settle_pass: {
    id: 'phd_settle_pass',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '「恭喜,Dr.。」导师握住你的手,你看见他眼角的皱纹。' } },
      { type: 'line', line: { text: '这些年的青春,换来一个响亮的称呼。值了。' } },
      { type: 'end', ending: 'mini_phd_pass' }
    ]
  },

  phd_settle_drop: {
    id: 'phd_settle_drop',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '第二十八季度,也是第七年。你的实验数据依旧稀碎,导师的耐心到了极限。' } },
      { type: 'line', line: { text: '「要不……你再想想别的出路?」导师说得委婉,你听得刺耳。' } },
      { type: 'effects', effects: {}, next: 'phd_settle_drop2' }
    ]
  },

  phd_settle_drop2: {
    id: 'phd_settle_drop2',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '你提交了退学申请。走出校门的那一刻,你反而觉得轻松了。' } },
      { type: 'end', ending: 'mini_phd_drop' }
    ]
  },

  // ================= 硕士/博士阶段特有事件 =================

  ev_group_rivalry_scene: {
    id: 'ev_group_rivalry_scene',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '项目讨论照例变成了比稿会。合作同事把你上周的实验数据,换了个说法拿去汇报。' } },
      {
        type: 'line',
        line: {
          text: '「我这边进展不错,顺便把 XXX 方向的对照组也跑了。」——那明明是你的工作。'
        }
      },
      {
        type: 'choice',
        choices: [
          {
            text: '当场指出归属问题,把原始数据摆出来',
            effects: { stats: { research: 2, network: -3 }, flagDeltas: { route_integrity: 1 } },
            goto: 'ev_group_rivalry_faceoff'
          },
          {
            text: '会后私下沟通,点到为止',
            effects: { stats: { network: 2 }, flagDeltas: { route_collaboration: 1 } },
            goto: 'ev_group_rivalry_private'
          },
          {
            text: '忍了。科研圈,活下来最重要',
            effects: { stats: { mental: -3 }, flagDeltas: { route_collaboration: -1 } },
            goto: 'ev_group_rivalry_ignore'
          }
        ]
      }
    ]
  },

  ev_group_rivalry_faceoff: {
    id: 'ev_group_rivalry_faceoff',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '导师看完两份材料,沉默了三秒。「数据撞车了,按时间先来后到。」' } },
      { type: 'line', line: { text: '你赢了面子,却结下了梁子。' } },
      { type: 'end' }
    ]
  },

  ev_group_rivalry_private: {
    id: 'ev_group_rivalry_private',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '「下次汇报,把你自己的部分说清楚,我那份别碰。」对方讪讪点头。' } },
      { type: 'line', line: { text: '没有撕破脸,但大家都心知肚明。' } },
      { type: 'end' }
    ]
  },

  ev_group_rivalry_ignore: {
    id: 'ev_group_rivalry_ignore',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '你什么都没说。深夜的实验室里,你盯着自己的数据,把它藏进了加密文件夹。' } },
      { type: 'end' }
    ]
  },

  ev_conference_scene: {
    id: 'ev_conference_scene',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '学术会议茶歇。你端着咖啡,迎面走来一位知名大牛。' } },
      {
        type: 'line',
        line: { text: '大牛:「你就是做 XX 的那个年轻人?你的工作,我拜读过。」' }
      },
      {
        type: 'choice',
        choices: [
          {
            text: '不卑不亢,和他聊了三十分钟科研',
            effects: { stats: { network: 4, research: 2 }, flagDeltas: { route_collaboration: 1 } },
            goto: 'ev_conference_good'
          },
          {
            text: '紧张得语无伦次,说了句「谢谢老师」就跑了',
            effects: { stats: { network: 1 }, flagDeltas: { route_collaboration: -1 } },
            goto: 'ev_conference_awkward'
          }
        ]
      }
    ]
  },

  ev_conference_good: {
    id: 'ev_conference_good',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '大牛掏出手机:「加个微信,回头有机会来我组里做报告。」' } },
      { type: 'line', line: { text: '你的通讯录里,多了一个闪闪发光的名字。' } },
      { type: 'end' }
    ]
  },

  ev_conference_awkward: {
    id: 'ev_conference_awkward',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '回到酒店,你恨不得抽自己一巴掌。那可是你导师都排不上队认识的人。' } },
      { type: 'end' }
    ]
  },

  // ================= 终局结算(教授阶段) =================

  final_settle: {
    id: 'final_settle',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '灯光亮起。你的实验室,今天迎来了二十年院庆。', cg: 'cg_final' } },
      { type: 'line', line: { text: '台下坐着你的学生、你的同行、还有年轻时的你自己。' } },
      { type: 'line', line: { text: '这一生,你终于走到了象牙塔的最高处。而你究竟成为了怎样的人——' } },
      { type: 'branch', condition: 'flag:breakthroughPaperCount>=2 && stat:reputation>=90 && flag:route_integrity>=3', then: 'final_nobel', otherwise: 'final_check2' }
    ]
  },

  final_check2: {
    id: 'final_check2',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'stat:reputation>=85 && stat:network>=60 && flag:route_mentorship>=2', then: 'final_academician', otherwise: 'final_check3' }
    ]
  },

  final_check3: {
    id: 'final_check3',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'stat:network>=85 && flag:route_integrity<=0', then: 'final_broker', otherwise: 'final_check4' }
    ]
  },

  final_check4: {
    id: 'final_check4',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'stat:mental>=70 && flag:route_balance>=3 && stat:reputation<85', then: 'final_layflat', otherwise: 'final_tower' }
    ]
  },

  final_nobel: {
    id: 'final_nobel',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '你的课题组,早已是世界级的研究中心。' } },
      { type: 'line', line: { text: '某天深夜,你办公室的电话响了。电话那头的声音,来自斯德哥尔摩。' } },
      { type: 'end', ending: 'end_nobel' }
    ]
  },

  final_academician: {
    id: 'final_academician',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '两院院士增选名单公示。你的名字,赫然在列。' } },
      { type: 'line', line: { text: '你想起几十年前那个在实验室刷烧杯的本科生,笑了。' } },
      { type: 'end', ending: 'end_academician' }
    ]
  },

  final_broker: {
    id: 'final_broker',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '你的论文不多,但你的通讯录,厚得像一本百科全书。' } },
      { type: 'line', line: { text: '项目、评审、人脉——你就是学术圈的那个「掮客」。' } },
      { type: 'end', ending: 'end_broker' }
    ]
  },

  final_tower: {
    id: 'final_tower',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'flag:route_collaboration>=3', then: 'final_tower_collaborative', otherwise: 'final_tower_independent' }
    ]
  },

  final_tower_collaborative: {
    id: 'final_tower_collaborative',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '你是一位受人尊敬的教授,课题经费稳定,学生与合作者遍布学界。' } },
      { type: 'line', line: { text: '象牙塔里,你们共同撑起了一方天地。这大概,就是大多数人的圆满。' } },
      { type: 'end', ending: 'end_tower' }
    ]
  },

  final_tower_independent: {
    id: 'final_tower_independent',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '你是一位受人尊敬的教授,课题经费稳定,独自守着清晰的研究方向。' } },
      { type: 'line', line: { text: '象牙塔里,有你的一方天地。这大概,就是大多数人的圆满。' } },
      { type: 'end', ending: 'end_tower' }
    ]
  },

  final_layflat: {
    id: 'final_layflat',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '你评上了教授,然后,开始认真地生活。' } },
      { type: 'line', line: { text: '上课、喝茶、偶尔发篇论文——你终于过上了想要的日子。' } },
      { type: 'end', ending: 'end_layflat' }
    ]
  }
}
