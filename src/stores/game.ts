import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ActionType, Choice, DialogueLine, GameStateData, SceneNode } from '../engine/types'
import { createInitialState } from '../engine/state'
import { advance, choose } from '../engine/sceneRunner'
import { getContent } from '../content'
import { applyEventActions, checkStageComplete, nextSemester, pendingEventActions, useAction } from '../engine/turnEngine'
import { addProject } from '../engine/researchEngine'
import { loadGame, saveGame } from '../engine/saveSystem'

export interface EndedInfo {
  endingId: string
  mini: boolean
}

/** 每个阶段允许的最大学期数 */
const MAX_SEMESTERS = 4

export const useGameStore = defineStore('game', () => {
  const stateData = ref<GameStateData>(createInitialState())
  const currentSceneId = ref('title')
  const nodeIndex = ref(0)
  const pendingNode = ref<SceneNode | null>(null)
  const lastLogs = ref<string[]>([])
  const ended = ref<EndedInfo | null>(null)
  const showTitle = ref(true)
  /** 显示结算横幅(发表论文等提示) */
  const banner = ref('')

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
    const s = loadGame('auto')
    if (!s) return false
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

  function goTitle() {
    showTitle.value = true
    ended.value = null
  }

  /** 场景推进到下一个交互点 */
  function run() {
    const scene = getContent().scenes[currentSceneId.value]
    if (!scene) return
    const result = advance(scene, stateData.value, nodeIndex.value)
    currentSceneId.value = result.sceneId
    nodeIndex.value = result.index
    pendingNode.value = result.pending
    if (result.logs.length) lastLogs.value = result.logs

    if (pendingNode.value?.type === 'end') {
      const endingId = pendingNode.value.ending
      if (endingId) {
        ended.value = { endingId, mini: true }
        stateData.value.flags['lastEnding'] = endingId
      } else {
        // 场景自然结束 → 回到回合(并应用挂起的事件动作)
        backToTurn()
      }
    }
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
      // 切入事件场景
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

    if (result.semesterEnded) {
      if (stateData.value.semester >= MAX_SEMESTERS) {
        enterSettle(true)
        return
      }
      nextSemester(stateData.value)
      banner.value = `第 ${stateData.value.semester} 学期开始了`
      setTimeout(() => (banner.value = ''), 3000)
      // 自动存档
      saveGame('auto', stateData.value)
    }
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
    goTitle,
    next,
    select,
    doAction,
    manualSave
  }
})
