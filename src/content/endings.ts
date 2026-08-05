import type { MiniEnding, Ending } from '../engine/types'

export const miniEndings: Record<string, MiniEnding> = {
  // ---------- 本科 ----------
  mini_ug_promising: {
    id: 'mini_ug_promising',
    stage: 'undergrad',
    title: '「保研种子」',
    description: '像样的论文与亮眼的成果,让导师记住了你。带着保研的入场券,你进入了本科毕业年。',
    nextStage: 'graduate'
  },
  mini_ug_ordinary: {
    id: 'mini_ug_ordinary',
    stage: 'undergrad',
    title: '「考研路上」',
    description: '前三年的科研训练按部就班。不算出彩,但你带着积累进入了本科毕业年。',
    nextStage: 'graduate'
  },
  mini_ug_work: {
    id: 'mini_ug_work',
    stage: 'undergrad',
    title: '「转身离场」',
    description: '前三年没有留下论文,你离开课题组,把时间转向实习与就业准备。科研路线在这里结束。'
  },
  mini_ug_fail: {
    id: 'mini_ug_fail',
    stage: 'undergrad',
    title: '「重新规划」',
    description: '前三年的课题没能按期结项。你离开课题组,重新规划毕业年与之后的方向。'
  },

  // ---------- 本科毕业过渡 ----------
  mini_grad_honor: {
    id: 'mini_grad_honor',
    stage: 'graduate',
    title: '「优秀毕业设计」',
    description: '毕业论文获评优秀,你的名字被印在了学院的展板上。',
    nextStage: 'master'
  },
  mini_grad_pass: {
    id: 'mini_grad_pass',
    stage: 'graduate',
    title: '「顺利毕业」',
    description: '答辩通过,学士帽抛向天空。学术之路,你选择继续走下去。',
    nextStage: 'master'
  },
  mini_grad_quit: {
    id: 'mini_grad_quit',
    stage: 'graduate',
    title: '「毕设惊魂」',
    description: '论文在最后一周勉强赶完,你发誓再也不碰科研。'
  },

  // ---------- 硕士 ----------
  mini_master_honor: {
    id: 'mini_master_honor',
    stage: 'master',
    title: '「优秀硕士生」',
    description: '硕士期间成果丰硕,导师力荐你攻读博士。',
    nextStage: 'phd'
  },
  mini_master_pass: {
    id: 'mini_master_pass',
    stage: 'master',
    title: '「硕士毕业」',
    description: '你顺利拿到硕士学位,决定继续读博,把科研这条路走到底。',
    nextStage: 'phd'
  },
  mini_master_industry: {
    id: 'mini_master_industry',
    stage: 'master',
    title: '「奔赴企业」',
    description: '学历到手,你去往了大厂。实验室的故事,到此为止。'
  },

  // ---------- 博士 ----------
  mini_phd_honor: {
    id: 'mini_phd_honor',
    stage: 'phd',
    title: '「博士之光」',
    description: '毕业答辩全场掌声。你的博士论文,被学院推荐参评优秀。',
    nextStage: 'postdoc'
  },
  mini_phd_pass: {
    id: 'mini_phd_pass',
    stage: 'phd',
    title: '「博士毕业」',
    description: '「恭喜,Dr.。」——你终于可以这么称呼自己了。',
    nextStage: 'postdoc'
  },
  mini_phd_drop: {
    id: 'mini_phd_drop',
    stage: 'phd',
    title: '「退学」',
    description: '七年的头发,换不来一篇论文。你提交了退学申请,走出了校门。'
  },

  // ---------- 博士后 ----------
  mini_postdoc_lecturer: {
    id: 'mini_postdoc_lecturer',
    stage: 'postdoc',
    title: '「留校任教」',
    description: '博后出站,母校向你伸出了橄榄枝——讲师岗位,从此站上讲台。',
    nextStage: 'lecturer'
  },
  mini_postdoc_pass: {
    id: 'mini_postdoc_pass',
    stage: 'postdoc',
    title: '「出站」',
    description: '博后出站,你凭借扎实的成果,拿到了另一所高校的教职。',
    nextStage: 'lecturer'
  },
  mini_postdoc_industry: {
    id: 'mini_postdoc_industry',
    stage: 'postdoc',
    title: '「转身向海」',
    description: '企业研究院给出了三倍年薪。你收起了白大褂,离开了象牙塔。'
  },

  // ---------- 讲师 ----------
  mini_lecturer_promoted: {
    id: 'mini_lecturer_promoted',
    stage: 'lecturer',
    title: '「破格晋升」',
    description: '课时、项目、论文,你一样没落下。职称评审会上,你全票通过。',
    nextStage: 'associate'
  },
  mini_lecturer_stuck: {
    id: 'mini_lecturer_stuck',
    stage: 'lecturer',
    title: '「高教社生存战」',
    description: '非升即走,你艰难地熬过了第一个聘期,拿到了续聘合同。',
    nextStage: 'associate'
  },
  mini_lecturer_quit: {
    id: 'mini_lecturer_quit',
    stage: 'lecturer',
    title: '「逃离象牙塔」',
    description: '你递交了辞职信。高校的围墙,终究留不住你。'
  },

  // ---------- 副教授 ----------
  mini_associate_professor: {
    id: 'mini_associate_professor',
    stage: 'associate',
    title: '「破格晋升」',
    description: '十年磨一剑。正高级职称公示名单上,出现了你的名字。',
    nextStage: 'professor'
  },
  mini_associate_pass: {
    id: 'mini_associate_pass',
    stage: 'associate',
    title: '「熬成正教授」',
    description: '评审排了几年队,终于轮到你。接过聘书时,你看见了自己最早带的学生。',
    nextStage: 'professor'
  },
  mini_associate_quit: {
    id: 'mini_associate_quit',
    stage: 'associate',
    title: '「副高出走」',
    description: '评了八年没评上正高,你带着遗憾和积累,转身离开了学术圈。'
  }
}

export const endings: Record<string, Ending> = {
  end_nobel: {
    id: 'end_nobel',
    title: '「学术巅峰」',
    description: '你的课题组成为了世界级的研究中心。数年之后,斯德哥尔摩的电话铃声响起——这一次,接电话的是你。'
  },
  end_academician: {
    id: 'end_academician',
    title: '「院士之路」',
    description: '你当选两院院士,站在了国内学术金字塔的顶端。无数年轻学子,以你的课题组为志愿。'
  },
  end_tower: {
    id: 'end_tower',
    title: '「学界中坚」',
    description: '你是一位受人尊敬的教授,课题经费稳定,学生遍布学界。象牙塔里,有你的一方天地。'
  },
  end_layflat: {
    id: 'end_layflat',
    title: '「躺平教授」',
    description: '你评上了教授,然后,开始认真地生活。上课、喝茶、偶尔发篇论文——你终于过上了想要的日子。'
  },
  end_broker: {
    id: 'end_broker',
    title: '「学术掮客」',
    description: '你的论文不算多,但你认识的人很多。项目、评审、人情——象牙塔的社会学,你玩得转。'
  },
  end_industry: {
    id: 'end_industry',
    title: '「转身向海」',
    description: '你离开了象牙塔,在企业研究院做到了总监。实验室的灯,换成了写字楼的灯。人生何处不是实验。'
  },
  end_work: {
    id: 'end_work',
    title: '「平凡之路」',
    description: '没有惊心动魄的学术生涯,你过着普通上班族的生活。偶尔想起大学实验室的日子,你会笑一笑。'
  },
  end_dropout: {
    id: 'end_dropout',
    title: '「折戟象牙塔」',
    description: '象牙塔的楼梯,有些人的名字,永远停在了半途。但你试过了——这本身,就已经比很多人勇敢。'
  }
}
