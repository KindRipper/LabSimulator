import type { ConditionExpr, EffectMap, GameStateData, StatKey, StatValue } from './types'

export const DEFAULT_STATS: StatValue = {
  research: 10,
  network: 10,
  mental: 50,
  money: 50,
  reputation: 0
}

export const STAT_LABELS: Record<StatKey, string> = {
  research: '科研力',
  network: '人脉',
  mental: '心态',
  money: '资金',
  reputation: '声望'
}

export function createInitialState(): GameStateData {
  return {
    stage: 'undergrad',
    sceneId: 'title',
    stats: { ...DEFAULT_STATS },
    flags: {},
    miniEndings: {}
  }
}

/** 应用效果映射到状态 */
export function applyEffects(state: GameStateData, effects: EffectMap): string[] {
  const logs: string[] = []
  if (effects.stats) {
    for (const [rawKey, delta] of Object.entries(effects.stats)) {
      const k = rawKey as StatKey
      state.stats[k] = Math.max(0, Math.min(100, state.stats[k] + (delta ?? 0)))
      logs.push(`${STAT_LABELS[k]} ${(delta ?? 0) >= 0 ? '+' : ''}${delta}`)
    }
  }
  if (effects.flags) {
    for (const [key, value] of Object.entries(effects.flags)) {
      state.flags[key] = value
    }
  }
  return logs
}

/**
 * 条件表达式求值,支持:
 * stat:research>=10   stat:money<30
 * flag:xxx   flag:xxx=true
 * 支持 && || ! 与括号
 */
export function evalCondition(expr: ConditionExpr, state: GameStateData): boolean {
  const s = expr.trim()
  if (s === '') return true

  if (s.includes('&&')) {
    return s.split('&&').every((part) => evalCondition(part, state))
  }
  if (s.includes('||')) {
    return s.split('||').some((part) => evalCondition(part, state))
  }
  if (s.startsWith('!')) {
    return !evalCondition(s.slice(1), state)
  }

  const statMatch = s.match(/^stat:([a-zA-Z]+)\s*(>=|<=|==|>|<)\s*(-?\d+)$/)
  if (statMatch) {
    const key = statMatch[1] as StatKey
    const op = statMatch[2]
    const value = Number(statMatch[3])
    const current = state.stats[key]
    switch (op) {
      case '>=': return current >= value
      case '<=': return current <= value
      case '==': return current === value
      case '>': return current > value
      case '<': return current < value
    }
  }

  const flagMatch = s.match(/^flag:([\w.-]+)(?:\s*==\s*(.+))?$/)
  if (flagMatch) {
    const key = flagMatch[1]
    if (flagMatch[2] === undefined) return Boolean(state.flags[key])
    return String(state.flags[key]) === flagMatch[2]
  }

  return false
}
