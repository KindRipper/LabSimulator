import type { MiniEnding, Ending } from '../engine/types'

export const miniEndings: Record<string, MiniEnding> = {
  mini_ug_promising: {
    id: 'mini_ug_promising',
    stage: 'undergrad',
    title: '「保研种子」',
    description: '一篇像样的论文,让导师记住了你。本科结束,你站在了保研直博的门口。'
  },
  mini_ug_ordinary: {
    id: 'mini_ug_ordinary',
    stage: 'undergrad',
    title: '「平平淡淡」',
    description: '你按部就班地结束了本科。谈不上出彩,但也攒下了继续前行的底气。'
  },
  mini_ug_fail: {
    id: 'mini_ug_fail',
    stage: 'undergrad',
    title: '「延毕警告」',
    description: '四年很快过去了,你的论文还没着落。导师看着你的表情,意味深长。'
  }
}

export const endings: Record<string, Ending> = {
  end_demo_good: {
    id: 'end_demo_good',
    title: 'demo:启程',
    description: '示例大结局:你的象牙塔之旅刚刚开始。'
  }
}
