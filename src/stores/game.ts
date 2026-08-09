import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ActionType, Choice, DialogueLine, GameStateData, SceneNode } from '../engine/types'
import { createInitialState } from '../engine/state'
import { advance, choose } from '../engine/sceneRunner'
import { getContent } from '../content'
import { applyEventActions, nextQuarter, useAction } from '../engine/turnEngine'
import { getStageMetrics, getStageStatus } from '../engine/stageEngine'
import { systemRandom, type RandomSource } from '../engine/random'
import { addProject } from '../engine/researchEngine'
import { loadGame, saveGame } from '../engine/saveSystem'

export interface EndedInfo {
  endingId: string
  mini: boolean
}

export const useGameStore = defineStore('game', () => {
  const stateData = ref<GameStateData>(createInitialState())

  const currentSceneId = computed(() => stateData.value.sceneId)
  const pendingNode = ref<SceneNode | null>(null)
  const lastLogs = ref<string[]>([])
  const ended = ref<EndedInfo | null>(null)
  const showTitle = ref(true)
  /** 显示结算横幅(发表论文等提示) */
  const banner = ref('')
  /** 场景链结束、稳定回到回合界面后再显示的横幅 */
  const pendingTurnBanner = ref('')
  const currentLine = computed<DialogueLine | null>(() =>
    pendingNode.value?.type === 'line' ? pendingNode.value.line : null
  )

  const currentChoices = computed<Choice[] | null>(() =>
    pendingNode.value?.type === 'choice' ? pendingNode.value.choices : null
  )

  const stageName = computed(() => getContent().stages[stateData.value.stage]?.name ?? '')

  function enterSettleForStageStatus(includeFailure: boolean): boolean {
    const stage = getContent().stages[stateData.value.stage]
    if (!stage) return false
    const status = getStageStatus(stateData.value, stage)
    if (status === 'eligible') {
      enterSettle(false)
      return true
    }
    if (includeFailure && status === 'failed') {
      enterSettle(true)
      return true
    }
    return false
  }

  function enterScene(sceneId: string) {
    const state = stateData.value
    state.phase = 'scene'
    state.sceneId = sceneId
    state.sceneIndex = 0
    pendingNode.value = null
  }

  function startNewGame() {
    stateData.value = createInitialState()
    ended.value = null
    pendingNode.value = null
    lastLogs.value = []
    pendingTurnBanner.value = ''
    showTitle.value = false
    run()
  }

  function continueGame(): boolean {
    return loadFromSlot('auto')
  }

  /** 从指定存档槽恢复 */
  function loadFromSlot(slotName: string): boolean {
    const s = loadGame(slotName)
    if (!s) return false
    stateData.value = s
    ended.value = null
    pendingNode.value = null
    lastLogs.value = []
    pendingTurnBanner.value = ''
    showTitle.value = false
    if (s.phase === 'scene') {
      run()
    } else {
      ensureSettlement()
    }
    return true
  }

  /** 保存到指定槽位 */
  function saveToSlot(slotName: string) {
    saveGame(slotName, stateData.value)
    banner.value = '已存档'
    setTimeout(() => (banner.value = ''), 2000)
  }

  function goTitle() {
    showTitle.value = true
    ended.value = null
  }

  /** 场景推进到下一个交互点(自动跨场景跳转,直到停在 line/choice/end) */
  function run() {
    for (let guard = 0; guard < 100; guard++) {
      const scene = getContent().scenes[stateData.value.sceneId]
      if (!scene) return
      const result = advance(scene, stateData.value, stateData.value.sceneIndex)
      stateData.value.sceneId = result.sceneId
      stateData.value.sceneIndex = result.index
      pendingNode.value = result.pending
      if (result.logs.length) lastLogs.value = result.logs

      // effects/branch 跨场景跳转后仍需继续推进
      if (!pendingNode.value) continue

      if (pendingNode.value.type === 'end') {
        const endingId = pendingNode.value.ending
        if (endingId) {
          const data = getContent()
          const mini = Boolean(data.miniEndings[endingId])
          ended.value = { endingId, mini }
          stateData.value.flags['lastEnding'] = endingId
          // 记录小结局路线(供大结局结算参考)
          if (mini) {
            const miniEnd = data.miniEndings[endingId]
            stateData.value.miniEndings[endingId] = miniEnd.nextStage ?? ''
          }
        } else {
          // 场景自然结束 → 回到回合(并应用挂起的事件动作)
          backToTurn()
        }
      }
      return
    }
    console.warn('[run] 场景推进过深,疑似循环', stateData.value.sceneId)
  }

  /** 阶段衔接:结算小结局后进入下一阶段 */
  function advanceStage(nextStageId: string) {
    const def = getContent().stages[nextStageId]
    if (!def) return
    const s = stateData.value
    s.stage = def.id
    s.quarter = 1
    s.actionsLeft = s.actionPoints
    s.eventTriggeredQuarter = null
    // 跨阶段课题作废(毕业/晋升后不再继续旧课题),成果与数值保留
    s.projects = []
    s.pendingEventActions = null
    s.pendingQuarterStory = null
    pendingTurnBanner.value = ''
    ended.value = null
    enterScene(def.introScene)
    if (def.introScene && getContent().scenes[def.introScene]) {
      run()
    } else {
      // 无开场剧情,直接进入回合
      backToTurn()
    }
  }

  function backToTurn() {
    // 开局剧情选定课题 → 创建课题并进入回合
    const projectId = stateData.value.flags['projectId']
    if (typeof projectId === 'string' && stateData.value.projects.length === 0) {
      const def = getContent().projects[projectId]
      if (def?.stage === stateData.value.stage) addProject(stateData.value, def)
    }
    stateData.value.phase = 'turn'
    if (stateData.value.pendingEventActions) {
      const pending = stateData.value.pendingEventActions
      stateData.value.pendingEventActions = null
      lastLogs.value = applyEventActions(stateData.value, getContent(), pending)
    }
    // 组会/事件场景播放结束后:先按成果与任期判断阶段结算,再处理季度结算
    if (enterSettleForStageStatus(stateData.value.actionsLeft <= 0)) return
    if (stateData.value.actionsLeft <= 0) {
      settleQuarter()
      return
    }
    // 组会结束后播放本季度专属剧情
    if (stateData.value.pendingQuarterStory) {
      const sid = stateData.value.pendingQuarterStory
      stateData.value.pendingQuarterStory = null
      enterScene(sid)
      run()
      return
    }
    if (pendingTurnBanner.value) {
      banner.value = pendingTurnBanner.value
      pendingTurnBanner.value = ''
      setTimeout(() => (banner.value = ''), 3000)
    }
    saveGame('auto', stateData.value)
  }

  /** 对话继续 */
  function next() {
    if (pendingNode.value?.type !== 'line') return
    stateData.value.sceneIndex += 1
    run()
  }

  /** 做出选择 */
  function select(choice: Choice) {
    if (pendingNode.value?.type !== 'choice') return
    const scene = getContent().scenes[stateData.value.sceneId]
    if (!scene) return
    const result = choose(scene, stateData.value, choice)
    stateData.value.sceneId = result.sceneId
    stateData.value.sceneIndex = result.index
    pendingNode.value = null
    lastLogs.value = result.logs
    run()
  }

  /** 回合内执行一次行动 */
  function doAction(type: ActionType, rng: RandomSource = systemRandom) {
    const data = getContent()
    const result = useAction(stateData.value, data, type, rng)
    if (result.logs.length) lastLogs.value = result.logs

    if (result.eventSceneId) {
      // 切入事件场景(必须切换 phase,否则回合界面会覆盖场景显示)
      enterScene(result.eventSceneId)
      run()
      return
    }

    if (enterSettleForStageStatus(result.quarterEnded)) return

    if (result.quarterEnded) {
      settleQuarter()
    }
  }

  /** 季度结算:组会 → 季度推进 → 季度剧情 */
  function settleQuarter() {
    if (enterSettleForStageStatus(true)) return

    const stage = getContent().stages[stateData.value.stage]
    const metrics = getStageMetrics(stateData.value)
    const hasEarlyResults = stage
      ? metrics.papers >= (stage.requirements?.projects ?? 0)
        && stateData.value.quarter < stage.minQuarters
      : false
    if (hasEarlyResults) {
      pendingTurnBanner.value = '成果已达标，还需完成本阶段最低任期'
    }
    nextQuarter(stateData.value)
    const milestoneId = `${stateData.value.stage}_q_${stateData.value.quarter}`
    stateData.value.pendingQuarterStory = null
    // 里程碑直接播放；只有场景自己显式跳转到 meeting 时才会紧接组会。
    if (getContent().scenes[milestoneId]) {
      enterScene(milestoneId)
      run()
      return
    }
    // 无里程碑时用通用组会兜底；若已经连续出现两次，则本季度留白。
    const meeting = getContent().scenes['meeting']
    if (meeting && shouldPlayGenericMeeting(stateData.value.stage, stateData.value.quarter)) {
      enterScene('meeting')
      run()
      return
    }
    if (!hasEarlyResults) {
      banner.value = `第 ${stateData.value.quarter} 季度开始了`
      setTimeout(() => (banner.value = ''), 3000)
    }
    backToTurn()
  }

  function shouldPlayGenericMeeting(stageId: string, quarter: number): boolean {
    const allScenes = getContent().scenes
    let consecutiveGenericQuarters = 0
    for (let previous = quarter - 1; previous >= 2; previous -= 1) {
      if (allScenes[`${stageId}_q_${previous}`]) break
      consecutiveGenericQuarters += 1
      if (consecutiveGenericQuarters >= 2) return false
    }
    return true
  }

  /** 阶段结算 */
  function enterSettle(forced: boolean) {
    const data = getContent()
    stateData.value.flags['stageFailed'] = forced
    const settleScene = data.stages[stateData.value.stage]?.settleScene
    if (!settleScene) {
      // 无结算场景(内容未提供),直接结束
      ended.value = { endingId: 'END', mini: false }
      return
    }
    // 必须切换 phase,否则回合界面会覆盖结算场景
    enterScene(settleScene)
    run()
  }

  function manualSave() {
    saveGame('auto', stateData.value)
    banner.value = '已存档'
    setTimeout(() => (banner.value = ''), 2000)
  }

  /** 开始新课题 */
  function startProject(projectId: string) {
    const def = getContent().projects[projectId]
    if (!def || def.stage !== stateData.value.stage) return
    addProject(stateData.value, def)
    banner.value = `已接课题「${def.title}」`
    setTimeout(() => (banner.value = ''), 2500)
  }

  /** UI 兜底:回合界面下行动点耗尽时自动结算(防止任何遗漏路径卡死) */
  function ensureSettlement() {
    if (stateData.value.phase !== 'turn') return
    if (enterSettleForStageStatus(stateData.value.actionsLeft <= 0)) return
    if (stateData.value.actionsLeft <= 0) {
      settleQuarter()
    }
  }

  return {
    stateData,
    currentSceneId,
    pendingNode,
    lastLogs,
    ended,
    showTitle,
    banner,
    stageName,
    currentLine,
    currentChoices,
    startNewGame,
    continueGame,
    loadFromSlot,
    saveToSlot,
    goTitle,
    next,
    select,
    doAction,
    manualSave,
    startProject,
    advanceStage,
    ensureSettlement
  }
})
