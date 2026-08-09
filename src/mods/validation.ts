import type { GameData } from '../engine/types'
import { validateCondition } from '../engine/conditions'

/** 内容数据完整性校验:发现引用缺失时打印警告但不阻断游戏 */
export function validateContent(data: GameData): string[] {
  const warnings: string[] = []
  const writtenFlags = new Set<string>()
  const readFlags = new Set<string>()
  const referencedFinalEndings = new Set<string>()
  // These two flags have concrete non-condition consumers:
  // game.ts creates the selected project from projectId, and
  // researchEngine.ts consumes then clears insight on research actions.
  const runtimeFlags = new Set(['projectId', 'insight'])

  const collectReads = (condition: string) => {
    for (const match of condition.matchAll(/\bflag:([\w.-]+)/g)) {
      readFlags.add(match[1])
    }
  }

  const collectWrites = (flags?: Record<string, boolean | number | string>) => {
    for (const flag of Object.keys(flags ?? {})) writtenFlags.add(flag)
  }

  const validateEffects = (effects: unknown, context: string) => {
    if (!effects || typeof effects !== 'object') return
    const flagDeltas = (effects as { flagDeltas?: unknown }).flagDeltas
    if (flagDeltas === undefined) return
    if (!flagDeltas || typeof flagDeltas !== 'object' || Array.isArray(flagDeltas)) {
      warnings.push(`${context} flagDeltas must be a record`)
      return
    }
    for (const [flag, delta] of Object.entries(flagDeltas)) {
      writtenFlags.add(flag)
      if (typeof delta !== 'number' || !Number.isFinite(delta)) {
        warnings.push(`${context} flagDeltas.${flag} must be a finite number`)
      }
    }
  }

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
        node.choices.forEach((choice) => {
          walk(choice)
          collectWrites(choice.effects?.flags)
          validateEffects(choice.effects, `scene ${id} choice`)
        })
      } else if (node.type === 'effects') {
        walk(node)
        collectWrites(node.effects.flags)
        validateEffects(node.effects, `scene ${id} effects`)
      } else if (node.type === 'branch') {
        walk(node)
        collectReads(node.condition)
        for (const error of validateCondition(node.condition)) {
          warnings.push(`scene ${id} condition: ${error}`)
        }
      } else if (node.type === 'end' && node.ending) {
        if (!data.miniEndings[node.ending] && !data.endings[node.ending]) {
          warnings.push(`scene ${id} references missing ending ${node.ending}`)
        }
        if (data.endings[node.ending]) referencedFinalEndings.add(node.ending)
      }
    }
  }

  for (const endingId of Object.keys(data.endings)) {
    if (!referencedFinalEndings.has(endingId)) {
      warnings.push(`final ending ${endingId} is not referenced by an end node`)
    }
  }

  for (const [id, ev] of Object.entries(data.events)) {
    const trigger = ev.trigger as typeof ev.trigger & { stage?: unknown; stages?: unknown }
    if (trigger.stage !== undefined) {
      warnings.push(`event ${id} uses removed trigger.stage; use trigger.stages`)
    }
    if (trigger.stages !== undefined && !Array.isArray(trigger.stages)) {
      warnings.push(`event ${id} trigger.stages must be an array`)
    } else if (Array.isArray(trigger.stages)) {
      for (const stage of trigger.stages) {
        if (typeof stage !== 'string' || !data.stages[stage]) {
          warnings.push(`event ${id} has unknown stage ${String(stage)}`)
        }
      }
    }
    for (const condition of ev.trigger.conditions ?? []) {
      collectReads(condition)
      for (const error of validateCondition(condition)) {
        warnings.push(`event ${id} condition: ${error}`)
      }
    }
    if (ev.sceneId && !data.scenes[ev.sceneId]) {
      warnings.push(`事件 ${id} 引用了不存在的场景 ${ev.sceneId}`)
    }
    for (const action of ev.actions) {
      if (action.op === 'setFlag') writtenFlags.add(action.flag)
    }
  }

  for (const flag of [...writtenFlags].sort()) {
    if (!readFlags.has(flag) && !runtimeFlags.has(flag)) {
      warnings.push(`flag ${flag} is written but never read`)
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
