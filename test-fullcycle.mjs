import { createPinia, setActivePinia } from 'pinia'
import { loadContent } from './src/content/index.ts'
import { useGameStore } from './src/stores/game.ts'
import { getContent } from './src/content/index.ts'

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

function playSceneUntil(store, targetPhase) {
  let guard = 0
  while (store.stateData.phase !== targetPhase && guard++ < 300) {
    if (store.currentChoices) {
      store.select(store.currentChoices[0])
    } else if (store.currentLine) {
      store.next()
    } else if (store.ended) {
      return 'ended'
    } else {
      return `stuck(phase=${store.stateData.phase} scene=${store.currentSceneId} pending=${store.pendingNode?.type ?? 'null'})`
    }
  }
  if (store.stateData.phase !== targetPhase) return `not-reached(phase=${store.stateData.phase})`
  return 'ok'
}

async function main() {
  await loadContent()
  setActivePinia(createPinia())
  const store = useGameStore()
  store.startNewGame()

  // 过完开局剧情
  const r0 = playSceneUntil(store, 'turn')
  console.log('开局 →', r0)

  let stuck = false
  for (let loop = 0; loop < 40 && !stuck; loop++) {
    const st = store.stateData
    const stage = st.stage
    const quarter = st.quarter

    // 模拟玩家:无进行中课题就接一个(第二个课题的关键路径)
    if (!st.projects.some((p) => !p.done)) {
      const data = getContent()
      const doneIds = new Set(st.papers.map((p) => p.projectId))
      const pool = Object.values(data.projects).filter(
        (p) => p.stage === stage && !doneIds.has(p.id)
      )
      if (pool.length) {
        store.startProject(pool[0].id)
      } else {
        console.log(`第${quarter}季度: 无课题可接,已发表${st.papers.length}篇`)
      }
    }

    // 行动到行动点耗尽
    let acted = 0
    for (let i = 0; i < 4; i++) {
      if (store.stateData.actionsLeft <= 0) break
      store.doAction(store.stateData.stats.money < 15 ? 'work' : 'experiment')
      acted++
      if (store.stateData.phase !== 'turn') break
    }

    const s2 = store.stateData
    if (s2.phase === 'turn' && s2.actionsLeft <= 0) {
      console.log(`!!! 第${quarter}季度 卡死: phase=turn actionsLeft=0 scene=${store.currentSceneId} pending=${store.pendingNode?.type ?? 'null'}`)
      stuck = true
      break
    }

    // 场景(事件/组会/季度剧情/结算)播放完
    if (s2.phase !== 'turn') {
      const r = playSceneUntil(store, 'turn')
      if (r === 'ended') {
        const data = getContent()
        const endingId = store.ended?.endingId ?? ''
        const mini = data.miniEndings[endingId]
        console.log(`第${quarter}季度 → 小结局「${mini?.title ?? endingId}」`)
        if (!mini?.nextStage) {
          console.log('旅程终止(终局)')
          break
        }
        // 模拟玩家点击「进入下一阶段」
        store.advanceStage(mini.nextStage)
        const r2 = playSceneUntil(store, 'turn')
        if (r2 !== 'ok') {
          console.log(`进入 ${mini.nextStage} 阶段失败: ${r2}`)
          stuck = true
          break
        }
        console.log(`→ 进入 ${data.stages[mini.nextStage].name} 阶段`)
        continue
      }
      if (r !== 'ok') {
        console.log(`第${quarter}季度 场景推进失败: ${r}`)
        stuck = true
        break
      }
      console.log(`第${quarter}季度: 行动${acted}次 → 季度推进到 ${store.stateData.quarter} (${store.currentSceneId})`)
    } else {
      console.log(`第${quarter}季度: 行动${acted}次 → actionsLeft=${s2.actionsLeft}`)
    }
    if (store.stateData.quarter > quarter && store.stateData.quarter >= 9) {
      console.log('已推进到第 9 季度+,通过临界区')
    }
  }
  if (!stuck) console.log('=== 全周期无卡死 ===')
}

main().catch((e) => {
  console.error('TEST FAILED:', e)
  process.exit(1)
})
