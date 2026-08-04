import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Choice, DialogueLine, GameStateData, Scene, SceneNode } from '../engine/types'
import { createInitialState } from '../engine/state'
import { advance, choose } from '../engine/sceneRunner'
import { getContent } from '../content'

export interface EndedInfo {
  endingId: string
  mini: boolean
}

export const useGameStore = defineStore('game', () => {
  const stateData = ref<GameStateData>(createInitialState())
  const currentSceneId = ref('title')
  const nodeIndex = ref(0)
  /** 当前停留的交互节点 */
  const pendingNode = ref<SceneNode | null>(null)
  /** 最近一次效果日志 */
  const lastLogs = ref<string[]>([])
  const ended = ref<EndedInfo | null>(null)
  const showTitle = ref(true)

  const content = computed<Scene | undefined>(() => getContent().scenes[currentSceneId.value])

  /** 当前对话行(line 节点时有效) */
  const currentLine = computed<DialogueLine | null>(() =>
    pendingNode.value?.type === 'line' ? pendingNode.value.line : null
  )

  /** 当前选项(choice 节点时有效) */
  const currentChoices = computed<Choice[] | null>(() =>
    pendingNode.value?.type === 'choice' ? pendingNode.value.choices : null
  )

  function startNewGame() {
    stateData.value = createInitialState()
    currentSceneId.value = 'title'
    nodeIndex.value = 0
    ended.value = null
    showTitle.value = false
    run()
  }

  function goTitle() {
    showTitle.value = true
    ended.value = null
  }

  /** 从当前节点推进到下一个交互点 */
  function run() {
    const scene = content.value
    if (!scene) return
    const result = advance(scene, stateData.value, nodeIndex.value)
    currentSceneId.value = result.sceneId
    nodeIndex.value = result.index
    pendingNode.value = result.pending
    lastLogs.value = result.logs

    if (pendingNode.value?.type === 'end') {
      const endingId = pendingNode.value.ending
      if (endingId) {
        ended.value = { endingId, mini: Boolean(pendingNode.value.ending === undefined || pendingNode.value.ending) }
        stateData.value.flags['lastEnding'] = endingId
      } else {
        ended.value = { endingId: 'END', mini: false }
      }
    }
  }

  /** 对话行点击"继续" */
  function next() {
    if (pendingNode.value?.type !== 'line') return
    nodeIndex.value += 1
    run()
  }

  /** 玩家做出选择 */
  function select(choice: Choice) {
    if (pendingNode.value?.type !== 'choice') return
    const scene = content.value
    if (!scene) return
    const result = choose(scene, stateData.value, choice)
    currentSceneId.value = result.sceneId
    nodeIndex.value = result.index
    pendingNode.value = null
    lastLogs.value = result.logs
    run()
  }

  return {
    stateData,
    currentSceneId,
    pendingNode,
    lastLogs,
    ended,
    showTitle,
    currentLine,
    currentChoices,
    startNewGame,
    goTitle,
    next,
    select
  }
})
