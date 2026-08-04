import { createPinia, setActivePinia } from 'pinia'
import { loadContent } from './src/content/index.ts'
import { useGameStore } from './src/stores/game.ts'

// Node 环境 localStorage mock
const storage = new Map()
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
  key: (i) => [...storage.keys()][i] ?? null,
  get length() {
    return storage.size
  }
}

/** 自动播放剧情:推进对话/选第一项,直到进入回合 */
function playUntilTurn(store) {
  let guard = 0
  while (store.stateData.phase !== 'turn' && guard++ < 200) {
    if (store.currentChoices) {
      store.select(store.currentChoices[0])
    } else if (store.currentLine) {
      store.next()
    } else if (store.ended) {
      console.log('-> 结算:', store.ended.endingId)
      return 'ended'
    } else {
      console.log('!! 卡住:phase=', store.stateData.phase, 'scene=', store.currentSceneId, 'pending=', store.pendingNode?.type)
      return 'stuck'
    }
  }
  return store.stateData.phase
}

async function main() {
  await loadContent()
  setActivePinia(createPinia())
  const store = useGameStore()
  store.startNewGame()

  const r0 = playUntilTurn(store)
  console.log('开局 →', r0, '| 学期', store.stateData.semester, '| 行动点', store.stateData.actionsLeft)

  for (let round = 1; round <= 5; round++) {
    const startSem = store.stateData.semester
    const startAP = store.stateData.actionsLeft
    let acted = 0
    for (let i = 0; i < 20; i++) {
      if (store.stateData.actionsLeft <= 0) break
      store.doAction('experiment')
      acted++
      if (store.stateData.phase !== 'turn') break
    }
    const afterPhase = store.stateData.phase
    console.log(
      `第${startSem}学期: 行动${acted}次(从${startAP}点) → phase=${afterPhase} 学期=${store.stateData.semester} 行动点=${store.stateData.actionsLeft} scene=${store.currentSceneId}`
    )
    if (afterPhase === 'turn' && store.stateData.actionsLeft <= 0) {
      console.log('  !!! 卡死:回合模式且行动点 0')
      break
    }
    if (afterPhase !== 'turn') {
      const r = playUntilTurn(store)
      if (r === 'ended') {
        console.log('  -> 阶段结算,进入下一阶段测试...')
        break
      }
      if (r !== 'turn') {
        console.log('  !!! 推进失败:', r)
        break
      }
    }
  }
}

main().catch((e) => {
  console.error('TEST FAILED:', e)
  process.exit(1)
})
