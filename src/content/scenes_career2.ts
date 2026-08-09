import type { Scene } from '../engine/types'

/**
 * 教师阶段内容(postdoc → professor)。
 * 阶段场景命名约定:
 *   {stage}_intro      阶段开场剧情
 *   {stage}_q_{n}    第 n 季度开场剧情(可选)
 *   {stage}_settle     阶段结算(分支:stageFailed / 高条件 / 普通)
 *   ev_*               随机事件场景
 */
export const careerScenes2: Record<string, Scene> = {
  // ================= 博士后 =================

  postdoc_intro: {
    id: 'postdoc_intro',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '博士毕业第三周,你拖着行李箱住进学校招待所。博士后,是学术生涯的第一份正式「工作」。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '博后两年,目标是出站时能独当一面。组里的摊子你熟,直接上手吧。'
        }
      },
      { type: 'line', line: { text: '工位上多了一台新电脑,门禁卡上印着「博士后」三个字。你看了一会儿,把它收进了钱包。' } },
      { type: 'end' }
    ]
  },

  postdoc_q_2: {
    id: 'postdoc_q_2',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '博后第二年,出站倒计时。学院里流传着今年讲师名额只有两个的小道消息。' } },
      {
        type: 'line',
        line: {
          speaker: 'senior',
          text: '听说你去面试了隔壁院的讲师岗?情况怎么样?'
        }
      },
      { type: 'line', line: { text: '「竞争激烈。」你说。夜色里,教学楼的灯还亮着好几层。' } },
      { type: 'end' }
    ]
  },

  postdoc_settle: {
    id: 'postdoc_settle',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '博后出站报告提交在即。你的学术履历,即将翻开新的一页。' } },
      { type: 'branch', condition: 'flag:stageFailed', then: 'postdoc_settle_fail', otherwise: 'postdoc_settle_check' }
    ]
  },

  postdoc_settle_check: {
    id: 'postdoc_settle_check',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'stat:research>=80', then: 'postdoc_settle_good', otherwise: 'postdoc_settle_mid' }
    ]
  },

  postdoc_settle_good: {
    id: 'postdoc_settle_good',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '出站报告,评审专家给了「优秀」评级。你的一作论文,被引次数已经破百。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '学院今年正好缺人。回来吧,从讲师做起,我保证你的学术前途错不了。'
        }
      },
      { type: 'line', line: { text: '你握住了那份留校合同。象牙塔的灯,为你亮起了一盏。' } },
      { type: 'end', ending: 'mini_postdoc_lecturer' }
    ]
  },

  postdoc_settle_mid: {
    id: 'postdoc_settle_mid',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '出站报告顺利通过。你的成果不算耀眼,但也稳稳当当。' } },
      { type: 'line', line: { text: '面试了五所高校,最终一所省属院校向你伸出了橄榄枝。讲师岗,先站稳脚跟再说。' } },
      { type: 'end', ending: 'mini_postdoc_pass' }
    ]
  },

  postdoc_settle_fail: {
    id: 'postdoc_settle_fail',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '出站前半年,你才勉强凑齐数据。报告写得仓促,评审专家们皱起了眉头。' } },
      { type: 'line', line: { text: '学院里流传着博后延期的新政策。而企业研究院的猎头,已经第三次给你发消息了。' } },
      { type: 'effects', effects: { flags: { careerIndustry: true } }, next: 'postdoc_settle_fail2' }
    ]
  },

  postdoc_settle_fail2: {
    id: 'postdoc_settle_fail2',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '三倍年薪,双休,不打卡。你盯着那份 offer 看了很久,最终点了「接受」。' } },
      { type: 'line', line: { text: '白大褂挂回衣架。象牙塔的故事,到此为止。' } },
      { type: 'end', ending: 'mini_postdoc_industry' }
    ]
  },

  // ---------- 博士后事件:学术报告被质疑 ----------

  ev_postdoc_report_scene: {
    id: 'ev_postdoc_report_scene',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '组会汇报,最后一页 PPT 刚放完,一位外聘的评审专家缓缓举起了手。' } },
      { type: 'line', line: { text: '「你这个结论,数据量是不是不够?该不会是选择性取了点吧?」' } },
      {
        type: 'choice',
        choices: [
          {
            text: '拿出补充实验数据,逐条正面回应',
            effects: { stats: { research: 3, reputation: 2 } },
            goto: 'ev_postdoc_report_steel'
          },
          {
            text: '承认局限,认真记下每一条意见',
            effects: { stats: { network: 3, mental: -1 } },
            goto: 'ev_postdoc_report_soft'
          },
          {
            text: '脸色发白,语无伦次,草草收场',
            effects: { stats: { mental: -4, reputation: -2 } },
            goto: 'ev_postdoc_report_hurt'
          }
        ]
      }
    ]
  },

  ev_postdoc_report_steel: {
    id: 'ev_postdoc_report_steel',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '你翻开笔记本,把上周补跑的对照实验一条条摊在桌上。会场安静了下来。' } },
      {
        type: 'line',
        line: {
          speaker: 'mentor',
          text: '好,这才是科研该有的样子。'
        }
      },
      { type: 'end' }
    ]
  },

  ev_postdoc_report_soft: {
    id: 'ev_postdoc_report_soft',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '「您说得对,这部分确实是我的短板。」你记下每一条意见,会后追着专家请教了半小时。' } },
      { type: 'line', line: { text: '离开时,专家拍了拍你的肩:「年轻人,肯学就好。」' } },
      { type: 'end' }
    ]
  },

  ev_postdoc_report_hurt: {
    id: 'ev_postdoc_report_hurt',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '你逃回了工位,复盘到凌晨,发现那个质疑其实并不成立。' } },
      { type: 'line', line: { text: '可惜,你已经失去了当场反驳的机会。有些回合,错过了就回不去了。' } },
      { type: 'end' }
    ]
  },

  // ================= 讲师 =================

  lecturer_intro: {
    id: 'lecturer_intro',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '拿到教职的第一天,你对着镜子整理了好几次衣领。从今天起,你是「周老师」了。' } },
      {
        type: 'line',
        line: {
          speaker: 'dean',
          text: '讲师岗聘期三年。考核指标:论文、项目、课时,一个都不能少。年轻人,加油。'
        }
      },
      { type: 'line', line: { text: '你走进 203 教室。台下坐着五十几个大一大二的学生,用好奇的眼神打量你。' } },
      { type: 'end' }
    ]
  },

  lecturer_q_2: {
    id: 'lecturer_q_2',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '教学评估结果出来了。你的《普通化学》评分 89.2,排在院系中游。' } },
      {
        type: 'line',
        line: {
          speaker: 'colleague',
          text: '老周,听说教务那边今年要末位淘汰 5%?你可悠着点。'
        }
      },
      { type: 'line', line: { text: '你笑了笑,把讲义从头改了一遍,改到凌晨两点。' } },
      { type: 'end' }
    ]
  },

  lecturer_settle: {
    id: 'lecturer_settle',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '三年聘期,转瞬即逝。非升即走的考核,终于走到了跟前。' } },
      { type: 'branch', condition: 'flag:stageFailed', then: 'lecturer_settle_fail', otherwise: 'lecturer_settle_check' }
    ]
  },

  lecturer_settle_check: {
    id: 'lecturer_settle_check',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'stat:research>=80 || stage:papers>=2', then: 'lecturer_settle_good', otherwise: 'lecturer_settle_mid' }
    ]
  },

  lecturer_settle_good: {
    id: 'lecturer_settle_good',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '聘期考核表上,你的论文、课题、课时,三栏全部「超额完成」。' } },
      {
        type: 'line',
        line: {
          speaker: 'dean',
          text: '学院党委会研究过了,破格报你评副教授。别让学院失望。'
        }
      },
      { type: 'line', line: { text: '你走出行政楼,阳光很好。这一步,你走得很稳。' } },
      { type: 'end', ending: 'mini_lecturer_promoted' }
    ]
  },

  lecturer_settle_mid: {
    id: 'lecturer_settle_mid',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '考核通过,但只是「合格」。学院给了你一份续聘合同,聘期两年。' } },
      { type: 'line', line: { text: '你签字的时候,笔尖停了一下。至少,还有两年。' } },
      { type: 'end', ending: 'mini_lecturer_stuck' }
    ]
  },

  lecturer_settle_fail: {
    id: 'lecturer_settle_fail',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '论文差一篇,项目差一项。评审委员会礼貌地告诉你:不再续聘。' } },
      { type: 'line', line: { text: '办公桌上那盆绿萝,是你入职时买的。你把它抱了起来,连同纸箱一起搬下楼。' } },
      { type: 'effects', effects: { flags: { careerIndustry: true } }, next: 'lecturer_settle_fail2' }
    ]
  },

  lecturer_settle_fail2: {
    id: 'lecturer_settle_fail2',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '一位校友内推你去了他的生物医药公司做研发主管。薪资,是讲师的三倍。' } },
      { type: 'line', line: { text: '辞职信交上去的那天,你突然觉得,解脱了。' } },
      { type: 'end', ending: 'mini_lecturer_quit' }
    ]
  },

  // ---------- 讲师事件:学生指导困境 ----------

  ev_lecturer_student_scene: {
    id: 'ev_lecturer_student_scene',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '深夜十一点,你的研究生小韩发来一篇「初稿」。你打开一看,第一段就和某篇综述高度重合。' } },
      { type: 'line', line: { text: '「老师,我实在写不出来了……这篇论文,你看能不能用?」聊天框里又弹出一句话。' } },
      {
        type: 'choice',
        choices: [
          {
            text: '严厉批评,责令重写,限期一周',
            effects: { stats: { research: 2, mental: -3 } },
            goto: 'ev_lecturer_student_harsh'
          },
          {
            text: '约 TA 到办公室,一句一句带着梳理',
            effects: { stats: { research: 3, network: 2, mental: -2 } },
            goto: 'ev_lecturer_student_guide'
          },
          {
            text: '叹口气,自己熬夜把实验部分重做出来',
            effects: { stats: { research: 2, mental: -4 } },
            goto: 'ev_lecturer_student_cover'
          }
        ]
      }
    ]
  },

  ev_lecturer_student_harsh: {
    id: 'ev_lecturer_student_harsh',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '「一周后交重写的稿子,否则按学术规范处理。」你的语气很少这么重。小韩红着眼眶走了。' } },
      { type: 'line', line: { text: '一周后稿子重写了,质量依旧勉强。你突然理解了自己的导师当年为什么总叹气。' } },
      { type: 'end' }
    ]
  },

  ev_lecturer_student_guide: {
    id: 'ev_lecturer_student_guide',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '你和小韩从晚上八点聊到十一点,把研究逻辑重新捋了一遍。TA 的眼睛渐渐亮了起来。' } },
      { type: 'line', line: { text: '「老师,这次我知道该怎么写了。」深夜的走廊里,你觉得这份工作其实也还不错。' } },
      { type: 'end' }
    ]
  },

  ev_lecturer_student_cover: {
    id: 'ev_lecturer_student_cover',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '你熬夜把实验部分重做了一遍,署名却还是学生的名字。论文见刊那天,小韩高兴地发了朋友圈。' } },
      { type: 'line', line: { text: '你盯着手机屏幕,笑了笑。当老师,大概就是这样吧。' } },
      { type: 'end' }
    ]
  },

  // ================= 副教授 =================

  associate_intro: {
    id: 'associate_intro',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '评上副教授的第二个月,你搬进了新的办公室,窗台上可以看见整个操场。' } },
      {
        type: 'line',
        line: {
          text: '你的主线仍是能源材料与器件;物理学院合作者带来的单分子输运,只作为验证界面机制的合作支线。'
        }
      },
      {
        type: 'line',
        line: {
          speaker: 'dean',
          text: '副教授只是个开始。要上正高,国家基金、顶刊、学生培养,缺一不可。'
        }
      },
      { type: 'line', line: { text: '你看了眼墙上挂着的「优秀青年教师」奖状,把「青年」两个字,看了很久。' } },
      { type: 'end' }
    ]
  },

  associate_q_2: {
    id: 'associate_q_2',
    bg: 'campus_gate',
    nodes: [
      { type: 'line', line: { text: '国家自然科学基金申报季。你把本子改了第八遍,参考文献核对到第 97 条。' } },
      {
        type: 'line',
        line: {
          speaker: 'colleague',
          text: '老周,评审人名单托人打听到了,要不要……安排一下?'
        }
      },
      { type: 'line', line: { text: '你沉默了三秒,摇了摇头:「先把本子写好。」' } },
      { type: 'end' }
    ]
  },

  associate_settle: {
    id: 'associate_settle',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '正高职称评审会,下周召开。这是你第三次申报了。' } },
      { type: 'branch', condition: 'flag:stageFailed', then: 'associate_settle_fail', otherwise: 'associate_settle_check' }
    ]
  },

  associate_settle_check: {
    id: 'associate_settle_check',
    bg: 'night_campus',
    nodes: [
      { type: 'branch', condition: 'stat:research>=85 || stage:bestJournal==top', then: 'associate_settle_good', otherwise: 'associate_settle_mid' }
    ]
  },

  associate_settle_mid: {
    id: 'associate_settle_mid',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '评审委员会讨论了很久。你的代表作够格,只是不够惊艳。' } },
      { type: 'line', line: { text: '「通过。」——这一次,你终于等到了这两个字。' } },
      { type: 'end', ending: 'mini_associate_pass' }
    ]
  },

  associate_settle_good: {
    id: 'associate_settle_good',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '评审委员会全票通过。正高级职称公示名单上,你的名字排在第三位。' } },
      { type: 'line', line: { text: '有人发来恭喜的消息,你没回。你只是站在窗边,看了一会儿操场上跑动的人影。' } },
      { type: 'end', ending: 'mini_associate_professor' }
    ]
  },

  associate_settle_fail: {
    id: 'associate_settle_fail',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '「论文代表作偏弱,建议下一年再报。」评审意见,和去年几乎一模一样。' } },
      { type: 'line', line: { text: '八年了。你坐在办公室里,把评审意见单折了又折。' } },
      { type: 'effects', effects: { flags: { careerIndustry: true } }, next: 'associate_settle_fail2' }
    ]
  },

  associate_settle_fail2: {
    id: 'associate_settle_fail2',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '南方一所高校给你发来院长聘书,附带的,还有整整一页的安家费数字。' } },
      { type: 'line', line: { text: '你签了字。带着遗憾,也带着解脱,离开了这座待了二十年的校园。' } },
      { type: 'end', ending: 'mini_associate_quit' }
    ]
  },

  // ---------- 副教授事件:基金评审被毙 ----------

  ev_assoc_fund_scene: {
    id: 'ev_assoc_fund_scene',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '国自然的评审结果出来了。你打磨了八个月的本子,拿到的是「不予资助」。' } },
      { type: 'line', line: { text: '评审意见只有一行:「创新性一般,建议夯实前期基础。」你盯着这行字,看了很久。' } },
      {
        type: 'choice',
        choices: [
          {
            text: '写申诉函,据理力争',
            effects: { stats: { research: 2, reputation: 2, mental: -2 } },
            goto: 'ev_assoc_fund_face'
          },
          {
            text: '托人打听消息,曲线救国',
            effects: { stats: { network: 3, money: -10 } },
            goto: 'ev_assoc_fund_relation'
          },
          {
            text: '认栽,调整方向重新写本子',
            effects: { stats: { research: 3, mental: -3 } },
            goto: 'ev_assoc_fund_moveon'
          }
        ]
      }
    ]
  },

  ev_assoc_fund_face: {
    id: 'ev_assoc_fund_face',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '申诉函你写了一夜,把被忽略的两篇顶刊数据重新梳理成表。' } },
      { type: 'line', line: { text: '一个月后,邮件回复:已受理,进入复议。就算没下文,你也觉得这口气,咽得值。' } },
      { type: 'end' }
    ]
  },

  ev_assoc_fund_relation: {
    id: 'ev_assoc_fund_relation',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '几顿饭下来,你终于弄清了被毙的深层原因:方向撞上了某位大牛的团队。' } },
      { type: 'line', line: { text: '你连夜调整了选题角度。科研圈的水,有时候比实验室的试剂深。' } },
      { type: 'end' }
    ]
  },

  ev_assoc_fund_moveon: {
    id: 'ev_assoc_fund_moveon',
    bg: 'lab_room',
    nodes: [
      { type: 'line', line: { text: '你撕了旧本子的封面,从头再来。这一次,你换了一个更冷门、更扎实的方向。' } },
      { type: 'line', line: { text: '深夜的实验室里,你对自己说:评审不认,但论文会认。' } },
      { type: 'end' }
    ]
  },

  // ================= 教授 =================

  professor_intro: {
    id: 'professor_intro',
    bg: 'campus_gate',
    nodes: [
      { type: 'line', line: { text: '教授聘任仪式上,院长把聘书递到你手里,闪光灯亮成一片。' } },
      {
        type: 'line',
        line: {
          speaker: 'dean',
          text: '恭喜!学院四十年,你是我见过升得最快的年轻人。'
        }
      },
      { type: 'line', line: { text: '回到办公室,你从抽屉最底层翻出那张博后时期的工牌。' } },
      { type: 'line', line: { text: '那时候的自己,和现在的你之间,隔着整整一座象牙塔。' } },
      { type: 'end' }
    ]
  },

  // ---------- 教授事件:学术不端指控 ----------

  ev_prof_whistle_scene: {
    id: 'ev_prof_whistle_scene',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '一封匿名举报信,出现在学院纪委信箱:你组里三年前的一篇论文,图像疑似拼接。' } },
      { type: 'line', line: { text: '「学院要成立调查组了,你最好有个心理准备。」老同事压低声音提醒你。' } },
      {
        type: 'choice',
        choices: [
          {
            text: '主动要求彻查,连自己早期的文章一起查',
            effects: { stats: { reputation: 3, mental: -4 } },
            goto: 'ev_prof_whistle_investigate'
          },
          {
            text: '先找当年的学生了解情况,私下安抚',
            effects: { stats: { network: 2, reputation: -3 } },
            goto: 'ev_prof_whistle_shield'
          },
          {
            text: '一口咬定是同行构陷,拒绝配合',
            effects: { stats: { mental: -3, reputation: -3 } },
            goto: 'ev_prof_whistle_deny'
          }
        ]
      }
    ]
  },

  ev_prof_whistle_investigate: {
    id: 'ev_prof_whistle_investigate',
    bg: 'campus_gate',
    nodes: [
      { type: 'line', line: { text: '你在全组大会上公开表态,欢迎调查,并主动提交了全部原始数据。' } },
      { type: 'line', line: { text: '三个月后,调查结论公布:举报不成立。你的名字,反而更响了。' } },
      { type: 'end' }
    ]
  },

  ev_prof_whistle_shield: {
    id: 'ev_prof_whistle_shield',
    bg: 'campus_path',
    nodes: [
      { type: 'line', line: { text: '当年那个学生已经毕业两年,你们在电话里聊了很久。是图片处理时导错了原图——虚惊一场。' } },
      { type: 'line', line: { text: '但舆论已经开始发酵。你花了很多顿饭,才把这场风波慢慢平息。' } },
      { type: 'line', line: { text: '名誉这种东西,失去容易,修补难。' } },
      { type: 'end' }
    ]
  },

  ev_prof_whistle_deny: {
    id: 'ev_prof_whistle_deny',
    bg: 'night_campus',
    nodes: [
      { type: 'line', line: { text: '你拒绝了一切配合调查的提议。传言越来越离谱,从「论文拼接」传成了「数据造假十几篇」。' } },
      { type: 'line', line: { text: '学院会议上,你坐在最角落里。曾经主动打招呼的同事,现在都绕着你走。' } },
      { type: 'end' }
    ]
  }
}
