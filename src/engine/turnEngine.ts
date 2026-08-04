import type {
  ActionType,
  EventAction,
  GameData,
  GameStateData,
  RandomEventDef
} from './types'
import { STAT_LABELS } from './state'
import {
  advanceProject,
  downgradeAuthor,
  findActiveProject,
  freezeProject,
  regressProject
} from './researchEngine'

export interface TurnResult {
  logs: string[]
  /** 触发的事件场景 id(需要切入场景播放),无则继续回合 */
  eventSceneId?: string
  /** 学期结算事件(学期推进),由调用方处理存档与新状态 */
  semesterEnded: boolean
  /** 阶段完成(满足晋升条件),进入结算 */
  stageComplete: boolean
}

/** 单次行动结算,返回日志与可能的连锁状态变化 */
export function useAction(
  state: GameStateData,
  data: GameData,
  type: ActionType
): TurnResult {
  const logs: string[] = []
  const result: TurnResult = { logs, semesterEnded: false, stageComplete: false }

  if (state.actionsLeft <= 0) {
    logs.push('本学期的行动点已用完')
    return result
  }

  state.actionsLeft -= 1
  logs.push(`行动:${actionLabel(type)}`)

  switch (type) {
    case 'experiment': {
      const def = findActiveProject(state, data)
      if (!def) {
        logs.push('当前没有课题,先去接一个课题吧')
        state.stats.research += 1
      } else {
        const mentalFactor = state.stats.mental < 20 ? 0.5 : 1
        const moneyFactor = state.stats.money < 15 ? 0.5 : 1
        // 每行动推进量:难度越低推进越快,科研力/心态/资金修正
        const base = Math.max(15, 35 - def.difficulty * 3)
        const amount = Math.round(
          base * (1 + state.stats.research / 80) * mentalFactor * moneyFactor
        )
        // 实践出真知:做实验也小幅提升科研力
        state.stats.research = Math.min(100, state.stats.research + 1)
        const paper = advanceProject(state, def, amount)
        logs.push(`课题「${def.title}」推进`)
        if (paper) {
          logs.push(
            `成果发表!期刊[${paper.journal}] 声望 +${paper.reputation} (署名:${authorRankLabel(paper.authorRank)})`
          )
        }
      }
      break
    }
    case 'study':
      state.stats.research = Math.min(100, state.stats.research + 2)
      logs.push(`${STAT_LABELS.research} +2`)
      break
    case 'social':
      state.stats.network = Math.min(100, state.stats.network + 2)
      logs.push(`${STAT_LABELS.network} +2`)
      break
    case 'rest':
      state.stats.mental = Math.min(100, state.stats.mental + 8)
      logs.push(`${STAT_LABELS.mental} +8`)
      break
    case 'work':
      state.stats.money = Math.min(100, state.stats.money + 12)
      logs.push(`${STAT_LABELS.money} +12`)
      break
  }

  // 随机事件掷骰
  const ev = rollEvent(state, data)
  if (ev) {
    result.eventSceneId = ev.sceneId
    state.eventHistory.push(ev.id)
    if (!ev.sceneId) {
      logs.push(...applyEventActions(state, data, ev.actions))
    } else {
      // 动作在事件场景播放完成后由 store 应用
      pendingEventActions.value = { actions: ev.actions, data }
    }
  }

  // 学期结算
  if (state.actionsLeft <= 0) {
    result.semesterEnded = true
  }

  // 阶段完成检查
  if (!result.stageComplete && checkStageComplete(state, data)) {
    result.stageComplete = true
  }

  return result
}

/** 挂起的待执行事件动作(事件场景播放结束后应用) */
export const pendingEventActions: { value: { actions: EventAction[]; data: GameData } | null } = {
  value: null
}

/** 应用事件动作,返回效果日志 */
export function applyEventActions(
  state: GameStateData,
  data: GameData,
  actions: EventAction[]
): string[] {
  const logs: string[] = []
  const activeDef = findActiveProject(state, data)
  for (const act of actions) {
    switch (act.op) {
      case 'modifyStat':
        state.stats[act.stat] = Math.max(0, Math.min(100, state.stats[act.stat] + act.delta))
        logs.push(`${STAT_LABELS[act.stat]} ${act.delta >= 0 ? '+' : ''}${act.delta}`)
        break
      case 'setFlag':
        state.flags[act.flag] = act.value
        logs.push(`标记:${act.flag}`)
        break
      case 'loseAction':
        state.actionsLeft = Math.max(0, state.actionsLeft - act.amount)
        logs.push(`行动点 -${act.amount}`)
        break
      case 'freezeProject':
        if (activeDef) freezeProject(state, activeDef, act.turns)
        logs.push(`课题冻结 ${act.turns} 次行动`)
        break
      case 'regressProject':
        if (activeDef) regressProject(state, activeDef, act.amount)
        logs.push(`课题进度 -${act.amount}`)
        break
      case 'downgradeAuthor':
        if (activeDef) downgradeAuthor(state, activeDef)
        logs.push('你的署名被降级了!')
        break
      case 'grantReputation':
        state.stats.reputation = Math.min(100, state.stats.reputation + act.delta)
        logs.push(`声望 ${act.delta >= 0 ? '+' : ''}${act.delta}`)
        break
    }
  }
  return logs
}

/** 从事件池中掷骰出一个事件 */
function rollEvent(state: GameStateData, data: GameData): RandomEventDef | null {
  const candidates = Object.values(data.events).filter((ev) => {
    if (ev.trigger.stage && ev.trigger.stage !== state.stage) return false
    if (ev.once && state.eventHistory.includes(ev.id)) return false
    if (ev.trigger.chance !== undefined && Math.random() > ev.trigger.chance) return false
    if (ev.trigger.conditions) {
      for (const cond of ev.trigger.conditions) {
        // 简化条件:仅支持 flag 与 stat 前缀,复用场景条件表达式
        if (!evalSimpleCondition(cond, state)) return false
      }
    }
    return true
  })
  if (candidates.length === 0) return null
  const totalWeight = candidates.reduce((s, e) => s + (e.weight ?? 1), 0)
  let r = Math.random() * totalWeight
  for (const ev of candidates) {
    r -= ev.weight ?? 1
    if (r <= 0) return ev
  }
  return candidates[0]
}

function evalSimpleCondition(expr: string, state: GameStateData): boolean {
  const m = expr.match(/^stat:(\w+)\s*>\s*(\d+)$/)
  if (m) {
    const key = m[1] as keyof GameStateData['stats']
    return state.stats[key] > Number(m[2])
  }
  if (expr.startsWith('flag:')) {
    return Boolean(state.flags[expr.slice(5)])
  }
  return true
}

/** 阶段达标:本阶段新增论文数达到需求 */
export function checkStageComplete(state: GameStateData, data: GameData): boolean {
  const stage = data.stages[state.stage]
  const need = stage.requirements?.projects ?? 0
  const stagePapers = state.papers.filter((p) => p.stage === state.stage).length
  return stagePapers >= need
}

/** 学期结算:进入下一学期 */
export function nextSemester(state: GameStateData): void {
  state.semester += 1
  state.actionsLeft = state.actionPoints
}

function actionLabel(type: ActionType): string {
  const map: Record<ActionType, string> = {
    experiment: '做实验',
    study: '上课学习',
    social: '社交应酬',
    rest: '休息放松',
    work: '打工赚钱'
  }
  return map[type]
}

function authorRankLabel(rank: number): string {
  return rank === 1 ? '一作' : rank === 2 ? '共作' : '参与'
}
