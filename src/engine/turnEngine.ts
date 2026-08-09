import type {
  ActionType,
  EventAction,
  GameData,
  GameStateData,
  RandomEventDef
} from './types'
import { evalCondition } from './conditions'
import { getStageMetrics } from './stageEngine'
import { STAT_LABELS } from './state'
import { systemRandom, type RandomSource } from './random'
import {
  EVENT_CHANCE_PER_ACTION,
  REST_RECOVERY,
  SOCIAL_NETWORK_GAIN,
  STUDY_RESEARCH_GAIN,
  WORK_INCOME,
  WORK_MENTAL_COST
} from './balance'
import {
  downgradeAuthor,
  findActiveProject,
  freezeProject,
  performResearchAction,
  regressProject
} from './researchEngine'

export interface TurnResult {
  logs: string[]
  /** 触发的事件场景 id(需要切入场景播放),无则继续回合 */
  eventSceneId?: string
  /** 学期结算事件(学期推进),由调用方处理存档与新状态 */
  quarterEnded: boolean
  /** 阶段完成(满足晋升条件),进入结算 */
  stageComplete: boolean
}

/** 单次行动结算,返回日志与可能的连锁状态变化 */
export function useAction(
  state: GameStateData,
  data: GameData,
  type: ActionType,
  rng: RandomSource = systemRandom
): TurnResult {
  const logs: string[] = []
  const result: TurnResult = { logs, quarterEnded: false, stageComplete: false }

  if (state.actionsLeft <= 0) {
    logs.push('本学期的行动点已用完')
    return result
  }

  switch (type) {
    case 'experiment':
    case 'analyze':
    case 'write':
    case 'submit': {
      const researchResult = performResearchAction(state, data, type, rng)
      if (!researchResult.performed) {
        if (researchResult.reason) logs.push(researchResult.reason)
        return result
      }
      state.actionsLeft -= 1
      logs.push(`行动:${actionLabel(type)}`, ...researchResult.logs)
      if (researchResult.paper) {
        logs.push(
          `成果发表!期刊[${researchResult.paper.journal}] 声望 +${researchResult.paper.reputation} (署名:${authorRankLabel(researchResult.paper.authorRank)})`
        )
      }
      break
    }
    case 'study':
      state.actionsLeft -= 1
      logs.push(`行动:${actionLabel(type)}`)
      state.stats.research = Math.min(100, state.stats.research + STUDY_RESEARCH_GAIN)
      state.flags.insight = true
      logs.push(`${STAT_LABELS.research} +${STUDY_RESEARCH_GAIN}`)
      break
    case 'social':
      state.actionsLeft -= 1
      logs.push(`行动:${actionLabel(type)}`)
      state.stats.network = Math.min(100, state.stats.network + SOCIAL_NETWORK_GAIN)
      logs.push(`${STAT_LABELS.network} +${SOCIAL_NETWORK_GAIN}`)
      break
    case 'rest':
      state.actionsLeft -= 1
      logs.push(`行动:${actionLabel(type)}`)
      state.stats.mental = Math.min(100, state.stats.mental + REST_RECOVERY)
      logs.push(`${STAT_LABELS.mental} +${REST_RECOVERY}`)
      break
    case 'work':
      state.actionsLeft -= 1
      logs.push(`行动:${actionLabel(type)}`)
      state.stats.money = Math.min(100, state.stats.money + WORK_INCOME)
      state.stats.mental = Math.max(0, state.stats.mental - WORK_MENTAL_COST)
      logs.push(`${STAT_LABELS.money} +${WORK_INCOME}`)
      logs.push(`${STAT_LABELS.mental} -${WORK_MENTAL_COST}`)
      break
  }

  // 随机事件掷骰
  const ev = scheduleEvent(state, data, rng)
  if (ev) {
    result.eventSceneId = ev.sceneId
    state.eventHistory.push(ev.id)
    if (!ev.sceneId) {
      logs.push(...applyEventActions(state, data, ev.actions))
    } else {
      // 动作在事件场景播放完成后由 store 应用
      state.pendingEventActions = structuredClone(ev.actions)
    }
  }

  // 学期结算
  if (state.actionsLeft <= 0) {
    result.quarterEnded = true
  }

  // 阶段完成检查
  if (!result.stageComplete && checkStageComplete(state, data)) {
    result.stageComplete = true
  }

  return result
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

/** 以一次全局概率掷骰，从合格事件池中按权重选出本季度唯一事件。 */
export function scheduleEvent(
  state: GameStateData,
  data: GameData,
  rng: RandomSource
): RandomEventDef | null {
  const candidates = Object.values(data.events).filter((event) => isEventEligible(state, event))
  if (candidates.length === 0 || state.eventTriggeredQuarter === state.quarter) return null
  if (rng() >= EVENT_CHANCE_PER_ACTION) return null

  const totalWeight = candidates.reduce((s, e) => s + (e.weight ?? 1), 0)
  let r = rng() * totalWeight
  let selected = candidates[0]
  for (const ev of candidates) {
    r -= ev.weight ?? 1
    if (r <= 0) {
      selected = ev
      break
    }
  }
  state.eventTriggeredQuarter = state.quarter
  return selected
}

/** 不含随机概率的事件先决条件，便于内容校验和确定性测试。 */
export function isEventEligible(state: GameStateData, event: RandomEventDef): boolean {
  const eventStages = event.trigger.stages
  if (eventStages !== undefined) {
    if (!Array.isArray(eventStages) || !eventStages.includes(state.stage)) return false
  }
  if (event.once && state.eventHistory.includes(event.id)) return false
  return event.trigger.conditions?.every((condition) => evalCondition(condition, state)) ?? true
}

/** @deprecated 仅表示成果达标；阶段结算应使用 getStageStatus。 */
export function checkStageComplete(state: GameStateData, data: GameData): boolean {
  const stage = data.stages[state.stage]
  const need = stage.requirements?.projects ?? 0
  return getStageMetrics(state).papers >= need
}

/** 学期结算:进入下一学期 */
export function nextQuarter(state: GameStateData): void {
  state.quarter += 1
  state.actionsLeft = state.actionPoints
}

function actionLabel(type: ActionType): string {
  const map: Record<ActionType, string> = {
    experiment: '做实验',
    analyze: '整理数据',
    write: '写论文',
    submit: '投稿',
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
