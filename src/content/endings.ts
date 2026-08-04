import type { MiniEnding, Ending } from '../engine/types'

export const miniEndings: Record<string, MiniEnding> = {
  mini_ug_promising: {
    id: 'mini_ug_promising',
    stage: 'undergrad',
    title: '「保研种子」',
    description: '像样的论文与亮眼的成果,让导师记住了你。本科结束,你拿到了保研直博的入场券。'
  },
  mini_ug_ordinary: {
    id: 'mini_ug_ordinary',
    stage: 'undergrad',
    title: '「考研路上」',
    description: '你按部就班地结束了本科。不算出彩,但考研教室的灯光,会记得你的努力。'
  },
  mini_ug_work: {
    id: 'mini_ug_work',
    stage: 'undergrad',
    title: '「转身离场」',
    description: '没有论文的四年,你收拾行囊,走向了实验室之外的世界。象牙塔的灯,对你熄灭了。'
  },
  mini_ug_fail: {
    id: 'mini_ug_fail',
    stage: 'undergrad',
    title: '「延毕警告」',
    description: '毕业典礼上,别人拿到了学位证。你拿到的,是一张延毕通知单。'
  }
}

export const endings: Record<string, Ending> = {
  end_demo_good: {
    id: 'end_demo_good',
    title: 'demo:启程',
    description: '示例大结局:你的象牙塔之旅刚刚开始。'
  }
}
