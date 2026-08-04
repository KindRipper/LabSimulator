import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ActionType, Choice, DialogueLine, GameStateData, SceneNode } from '../engine/types'
import { createInitialState, DEFAULT_ACTION_POINTS } from '../engine/state'
import { advance, choose } from '../engine/sceneRunner'
import { getContent } from '../content'
import { applyEventActions, checkStageComplete, nextQuarter, pendingEventActions, useAction } from '../engine/turnEngine'
import { addProject } from '../engine/researchEngine'
import { loadGame, saveGame } from '../engine/saveSystem'

export interface EndedInfo {
  endingId: string
  mini: boolean
}

export const useGameStore = defineStore('game', () => {
  const stateData = ref<GameStateData>(createInitialState())

  /** 季度数上限从阶段配置读取,默认 8 */
  function stageMaxQuarters(): number {
    return getContent().stages[stateData.value.stage]?.quarters ?? 8
  }
  const currentSceneId = ref('title')
  const nodeIndex = ref(0)
  const pendingNode = ref<SceneNode | null>(null)
  const lastLogs = ref<string[]>([])
  const ended = ref<EndedInfo | null>(null)
  const showTitle = ref(true)
  /** 显示结算横幅(发表论文等提示) */
  const banner = ref('')
  /** 组会结束后待播放的本季度剧情场景 */
  const pendingQuarterStory = ref<string | null>(null)

  const currentLine = computed<DialogueLine | null>(() =>
    pendingNode.value?.type === 'line' ? pendingNode.value.line : null
  )

  const currentChoices = computed<Choice[] | null>(() =>
    pendingNode.value?.type === 'choice' ? pendingNode.value.choices : null
  )

  const stageName = computed(() => getContent().stages[stateData.value.stage]?.name ?? '')

  function startNewGame() {
    stateData.value = createInitialState()
    currentSceneId.value = 'title'
    nodeIndex.value = 0
    ended.value = null
    pendingNode.value = null
    lastLogs.value = []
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
    // 旧版存档迁移(季度制前为 semester 字段)
    const raw = s as GameStateData & { semester?: number }
    if (raw.quarter === undefined) {
      raw.quarter = raw.semester ?? 1
      raw.actionsLeft = raw.actionPoints ?? DEFAULT_ACTION_POINTS
    }
    stateData.value = s
    currentSceneId.value = s.sceneId
    nodeIndex.value = 0
    ended.value = null
    pendingNode.value = null
    lastLogs.value = []
    showTitle.value = false
    if (s.phase === 'scene') {
      run()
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
      const scene = getContent().scenes[currentSceneId.value]
      if (!scene) return
      const result = advance(scene, stateData.value, nodeIndex.value)
      currentSceneId.value = result.sceneId
      nodeIndex.value = result.index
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
    console.warn('[run] 场景推进过深,疑似循环', currentSceneId.value)
  }

  /** 阶段衔接:结算小结局后进入下一阶段 */
  function advanceStage(nextStageId: string) {
    const def = getContent().stages[nextStageId]
    if (!def) return
    const s = stateData.value
    s.stage = def.id
    s.quarter = 1
    s.actionsLeft = s.actionPoints
    // 跨阶段课题作废(毕业/晋升后不再继续旧课题),成果与数值保留
    s.projects = []
    s.phase = 'scene'
    ended.value = null
    currentSceneId.value = def.introScene
    nodeIndex.value = 0
    pendingNode.value = null
    if (def.introScene && getContent().scenes[def.introScene]) {
      run()
    } else {
      // 无开场剧情,直接进入回合
      s.phase = 'turn'
    }
    saveGame('auto', s)
  }

  function backToTurn() {
    // 开局剧情选定课题 → 创建课题并进入回合
    const projectId = stateData.value.flags['projectId']
    if (typeof projectId === 'string' && stateData.value.projects.length === 0) {
      const def = getContent().projects[projectId]
      if (def) addProject(stateData.value, def)
    }
    stateData.value.phase = 'turn'
    if (pendingEventActions.value) {
      const pending = pendingEventActions.value
      pendingEventActions.value = null
      lastLogs.value = applyEventActions(stateData.value, pending.data, pending.actions)
    }
    // 组会/事件场景播放结束后:若阶段已达标 → 阶段结算;否则若行动点耗尽 → 季度结算
    if (checkStageComplete(stateData.value, getContent())) {
      enterSettle(false)
      return
    }
    if (stateData.value.actionsLeft <= 0) {
      settleQuarter()
      return
    }
    // 组会结束后播放本季度专属剧情
    if (pendingQuarterStory.value) {
      const sid = pendingQuarterStory.value
      pendingQuarterStory.value = null
      stateData.value.phase = 'scene'
      currentSceneId.value = sid
      nodeIndex.value = 0
      pendingNode.value = null
      run()
    }
  }

  /** 对话继续 */
  function next() {
    if (pendingNode.value?.type !== 'line') return
    nodeIndex.value += 1
    run()
  }

  /** 做出选择 */
  function select(choice: Choice) {
    if (pendingNode.value?.type !== 'choice') return
    const scene = getContent().scenes[currentSceneId.value]
    if (!scene) return
    const result = choose(scene, stateData.value, choice)
    currentSceneId.value = result.sceneId
    nodeIndex.value = result.index
    pendingNode.value = null
    lastLogs.value = result.logs
    run()
  }

  /** 回合内执行一次行动 */
  function doAction(type: ActionType) {
    const data = getContent()
    const result = useAction(stateData.value, data, type)
    if (result.logs.length) lastLogs.value = result.logs

    if (result.eventSceneId) {
      // 切入事件场景(必须切换 phase,否则回合界面会覆盖场景显示)
      stateData.value.phase = 'scene'
      currentSceneId.value = result.eventSceneId
      nodeIndex.value = 0
      pendingNode.value = null
      run()
      return
    }

    if (result.stageComplete) {
      enterSettle(false)
      return
    }

    if (result.quarterEnded) {
      settleQuarter()
    }
  }

  /** 季度结算:组会 → 季度推进 → 季度剧情 */
  function settleQuarter() {
    if (stateData.value.quarter >= stageMaxQuarters()) {
      enterSettle(true)
      return
    }
    nextQuarter(stateData.value)
    // 自动存档
    saveGame('auto', stateData.value)
    // 季度专属剧情(约定场景 id:{stage}_q_{quarter}),在组会之后播放
    const introScene = `${stateData.value.stage}_q_${stateData.value.quarter}`
    pendingQuarterStory.value = getContent().scenes[introScene] ? introScene : null
    // 每季度一次组会(必播)
    const meeting = getContent().scenes['meeting']
    if (meeting) {
      stateData.value.phase = 'scene'
      currentSceneId.value = 'meeting'
      nodeIndex.value = 0
      pendingNode.value = null
      run()
      return
    }
    banner.value = `第 ${stateData.value.quarter} 季度开始了`
    setTimeout(() => (banner.value = ''), 3000)
  }

  /** 阶段结算 */
  function enterSettle(forced: boolean) {
    const data = getContent()
    const complete = checkStageComplete(stateData.value, data)
    stateData.value.flags['stageFailed'] = forced || !complete
    const settleScene = data.stages[stateData.value.stage]?.settleScene
    if (!settleScene) {
      // 无结算场景(内容未提供),直接结束
      ended.value = { endingId: 'END', mini: false }
      return
    }
    // 必须切换 phase,否则回合界面会覆盖结算场景
    stateData.value.phase = 'scene'
    currentSceneId.value = settleScene
    nodeIndex.value = 0
    pendingNode.value = null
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
    if (checkStageComplete(stateData.value, getContent())) {
      enterSettle(false)
      return
    }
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
