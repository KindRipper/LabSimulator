import type { ConditionExpr, GameStateData, StatKey } from './types'
import { getStageMetrics } from './stageEngine'

const STAT_KEYS: ReadonlySet<StatKey> = new Set([
  'research',
  'network',
  'mental',
  'money',
  'reputation'
])

const CONDITION_ERROR = '无法识别的条件表达式'

/** 校验场景和事件使用的条件表达式语法。 */
export function validateCondition(expr: ConditionExpr): string[] {
  const condition = expr.trim()
  if (condition === '') return [CONDITION_ERROR]

  const errors: string[] = []
  for (const orGroup of condition.split('||')) {
    for (const andTerm of orGroup.split('&&')) {
      if (!isValidTerm(andTerm.trim())) errors.push(CONDITION_ERROR)
    }
  }
  return errors
}

/**
 * 条件表达式求值，支持数值 stat/flag 比较、字符串 flag 相等、!、&& 和 ||。
 * 未知标识符和不合法语法一律视为 false。
 */
export function evalCondition(expr: ConditionExpr, state: GameStateData): boolean {
  const condition = expr.trim()
  if (validateCondition(condition).length > 0) return false

  return condition.split('||').some((orGroup) =>
    orGroup.split('&&').every((andTerm) => evalTerm(andTerm.trim(), state))
  )
}

function isValidTerm(term: string): boolean {
  let body = term
  while (body.startsWith('!')) body = body.slice(1).trim()
  if (body === '') return false

  const statMatch = body.match(/^stat:([a-zA-Z]+)\s*(>=|<=|==|>|<)\s*(-?\d+)$/)
  if (statMatch) return STAT_KEYS.has(statMatch[1] as StatKey)

  if (/^stat:/.test(body)) return false
  if (/^stage:papers\s*(>=|<=|==|>|<)\s*-?\d+$/.test(body)) return true
  if (/^stage:bestJournal\s*==\s*(C|B|A|top)$/.test(body)) return true
  if (/^stage:/.test(body)) return false
  if (/^project:progress\s*(>=|<=|==|>|<)\s*-?\d+$/.test(body)) return true
  if (/^project:/.test(body)) return false
  if (/^flag:[\w.-]+\s*(>=|<=|==|>|<)\s*-?\d+$/.test(body)) return true
  if (/^flag:[\w.-]+(?:\s*==\s*.+)?$/.test(body)) return true

  return false
}

function evalTerm(term: string, state: GameStateData): boolean {
  let body = term
  let negated = false
  while (body.startsWith('!')) {
    negated = !negated
    body = body.slice(1).trim()
  }

  const result = evalAtomicCondition(body, state)
  return negated ? !result : result
}

function evalAtomicCondition(expr: string, state: GameStateData): boolean {
  const statMatch = expr.match(/^stat:([a-zA-Z]+)\s*(>=|<=|==|>|<)\s*(-?\d+)$/)
  if (statMatch) {
    return compare(state.stats[statMatch[1] as StatKey], statMatch[2], Number(statMatch[3]))
  }

  const stagePapersMatch = expr.match(/^stage:papers\s*(>=|<=|==|>|<)\s*(-?\d+)$/)
  if (stagePapersMatch) {
    return compare(getStageMetrics(state).papers, stagePapersMatch[1], Number(stagePapersMatch[2]))
  }

  const stageJournalMatch = expr.match(/^stage:bestJournal\s*==\s*(C|B|A|top)$/)
  if (stageJournalMatch) {
    return getStageMetrics(state).bestJournal === stageJournalMatch[1]
  }

  const flagNumMatch = expr.match(/^flag:([\w.-]+)\s*(>=|<=|==|>|<)\s*(-?\d+)$/)
  if (flagNumMatch) {
    return compare(Number(state.flags[flagNumMatch[1]] ?? 0), flagNumMatch[2], Number(flagNumMatch[3]))
  }

  const projectProgressMatch = expr.match(/^project:progress\s*(>=|<=|==|>|<)\s*(-?\d+)$/)
  if (projectProgressMatch) {
    const progress = state.projects.filter((project) => !project.done).reduce(
      (best, project) => Math.max(best, project.stageIndex * 100 + project.progress),
      0
    )
    return compare(progress, projectProgressMatch[1], Number(projectProgressMatch[2]))
  }

  const flagMatch = expr.match(/^flag:([\w.-]+)(?:\s*==\s*(.+))?$/)
  if (flagMatch) {
    if (flagMatch[2] === undefined) return Boolean(state.flags[flagMatch[1]])
    return String(state.flags[flagMatch[1]]) === flagMatch[2]
  }

  return false
}

function compare(current: number, op: string, value: number): boolean {
  switch (op) {
    case '>=': return current >= value
    case '<=': return current <= value
    case '==': return current === value
    case '>': return current > value
    case '<': return current < value
    default: return false
  }
}
