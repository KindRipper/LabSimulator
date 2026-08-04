import type { MiniEnding, Ending } from '../engine/types'

export const miniEndings: Record<string, MiniEnding> = {
  mini_ug_promising: {
    id: 'mini_ug_promising',
    stage: 'undergrad',
    title: '「保研种子」',
    description: '你的认真让导师记住了你。一个学期结束,你成为了组里最受瞩目的本科生。'
  },
  mini_ug_ordinary: {
    id: 'mini_ug_ordinary',
    stage: 'undergrad',
    title: '「平平淡淡」',
    description: '没有惊喜,也没有意外。你按部就班地度过了第一个学期,一切还来得及。'
  }
}

export const endings: Record<string, Ending> = {
  end_demo_good: {
    id: 'end_demo_good',
    title: 'demo:启程',
    description: '示例大结局:你的象牙塔之旅刚刚开始。'
  }
}
