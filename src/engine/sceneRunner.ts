import type { Choice, EffectMap, GameStateData, Scene, SceneNode } from './types'
import { evalCondition } from './conditions'
import { applyEffects } from './state'

export interface AdvanceResult {
  /** 推进后需要用户交互的节点(choice/end),或 null 表示场景流程完结 */
  pending: SceneNode | null
  /** 本次推进产生的效果日志 */
  logs: string[]
  /** 跳转后的场景 id(未跳转则为原场景) */
  sceneId: string
  /** 指向 pending 节点的下标 */
  index: number
}

/**
 * 从 index 开始连续执行自动节点(effects/branch),
 * 直到遇到需要交互的节点(line/choice/end)。
 * line 节点本身算交互(需要玩家点击"继续"),因此停在 line 上。
 */
export function advance(
  scene: Scene,
  state: GameStateData,
  index: number
): AdvanceResult {
  let current = index
  const logs: string[] = []
  const nodes = scene.nodes

  while (current < nodes.length) {
    const node = nodes[current]

    if (node.type === 'effects') {
      logs.push(...applyEffects(state, node.effects))
      const target = resolveTarget(scene, node.next)
      if (target !== scene.id) {
        return { pending: null, logs, sceneId: target, index: 0 }
      }
      current += 1
      continue
    }

    if (node.type === 'branch') {
      const go = evalCondition(node.condition, state) ? node.then : node.otherwise
      const target = resolveTarget(scene, go)
      if (target !== scene.id) {
        return { pending: null, logs, sceneId: target, index: 0 }
      }
      current += 1
      continue
    }

    // line / choice / end 都是交互点,停下
    return { pending: node, logs, sceneId: scene.id, index: current }
  }

  return { pending: null, logs, sceneId: scene.id, index: current }
}

/** 选择选项:应用效果并跳转 */
export function choose(
  scene: Scene,
  state: GameStateData,
  choice: Choice
): AdvanceResult {
  const logs = choice.effects ? applyEffects(state, choice.effects) : []
  const target = resolveTarget(scene, choice.goto)
  return { pending: null, logs, sceneId: target, index: 0 }
}

/** 解析目标场景:形如 scene:xxx 或纯 id;场景内节点以 scene:id@index 形式(预留) */
function resolveTarget(scene: Scene, raw: string): string {
  const t = raw.replace(/^scene:/, '').trim()
  if (t === '' || t === '.') return scene.id
  if (t === 'end' || t === 'title') return t
  return t
}

export function makeEndingEffect(endingId: string): EffectMap {
  return { flags: { miniEnding: endingId } }
}
