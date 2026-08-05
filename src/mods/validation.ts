import type { GameData } from '../engine/types'
import { validateCondition } from '../engine/conditions'

/** 内容数据完整性校验:发现引用缺失时打印警告但不阻断游戏 */
export function validateContent(data: GameData): string[] {
  const warnings: string[] = []

  for (const [id, scene] of Object.entries(data.scenes)) {
    const walk = (node: { goto?: string; next?: string; then?: string; otherwise?: string }) => {
      const targets = [node.goto, node.next, node.then, node.otherwise].filter(
        (t): t is string => t !== undefined && t !== '' && t !== '.' && t !== 'end' && t !== 'title'
      )
      for (const t of targets) {
        if (!data.scenes[t]) {
          warnings.push(`场景 ${id} 引用了不存在的场景 ${t}`)
        }
      }
    }
    for (const node of scene.nodes) {
      if (node.type === 'choice') {
        node.choices.forEach(walk)
      } else if (node.type === 'effects') {
        walk(node)
      } else if (node.type === 'branch') {
        walk(node)
        for (const error of validateCondition(node.condition)) {
          warnings.push(`scene ${id} condition: ${error}`)
        }
      }
    }
  }

  for (const [id, ev] of Object.entries(data.events)) {
    for (const condition of ev.trigger.conditions ?? []) {
      for (const error of validateCondition(condition)) {
        warnings.push(`event ${id} condition: ${error}`)
      }
    }
    if (ev.sceneId && !data.scenes[ev.sceneId]) {
      warnings.push(`事件 ${id} 引用了不存在的场景 ${ev.sceneId}`)
    }
  }

  for (const [id, proj] of Object.entries(data.projects)) {
    if (!data.stages[proj.stage]) {
      warnings.push(`课题 ${id} 引用了不存在的阶段 ${proj.stage}`)
    }
    if (proj.stages.length < 2) {
      warnings.push(`课题 ${id} 流水线段不足 2 段`)
    }
  }

  for (const [id, mini] of Object.entries(data.miniEndings)) {
    if (mini.nextStage && !data.stages[mini.nextStage]) {
      warnings.push(`小结局 ${id} 引用了不存在的阶段 ${mini.nextStage}`)
    }
  }

  for (const w of warnings) {
    console.warn(`[content] ${w}`)
  }
  return warnings
}
