import { loadContent } from './src/content/index.ts'
import { createInitialState } from './src/engine/state.ts'
import { addProject } from './src/engine/researchEngine.ts'
import { checkStageComplete, nextQuarter, useAction } from './src/engine/turnEngine.ts'
import { advance, choose } from './src/engine/sceneRunner.ts'

/** 场景自动播放:自动点击对话、选第一个选项,直到 end 节点 */
function playScene(state, sceneId) {
  let sid = sceneId
  let idx = 0
  for (let guard = 0; guard < 200; guard++) {
    const scene = data.scenes[sid]
    if (!scene) throw new Error(`场景不存在: ${sid}`)
    const r = advance(scene, state, idx)
    if (r.sceneId !== sid) { sid = r.sceneId; idx = r.index; continue }
    const pending = r.pending
    if (!pending) throw new Error(`场景 ${sid} 意外终止`)
    if (pending.type === 'line') { idx += 1; continue }
    if (pending.type === 'choice') {
      const cr = choose(scene, state, pending.choices[0])
      sid = cr.sceneId; idx = cr.index; continue
    }
    if (pending.type === 'end') return { endingId: pending.ending ?? null }
    throw new Error(`场景 ${sid} 意外节点:${pending.type}`)
  }
  throw new Error(`场景 ${sid} 循环过深`)
}

async function main() {
  globalThis.data = await loadContent()
  const state = createInitialState()

  // 开局:跳过 title 场景直接选课题(等价于选第一项)
  state.flags['projectId'] = 'proj_nano'
  addProject(state, data.projects['proj_nano'])

  let currentStage = 'undergrad'
  const journey = []

  for (let stageGuard = 0; stageGuard < 20; stageGuard++) {
    const stage = data.stages[currentStage]
    if (!stage) break

    // 阶段回合:做实验直到达标或季度耗尽
    const pool = Object.values(data.projects).filter((p) => p.stage === currentStage)
    let quarters = 0
    while (!checkStageComplete(state, data)) {
      // 无进行中课题时,接一个未发表过的课题(真实流程由玩家选择)
      if (!state.projects.some((p) => !p.done)) {
        const doneIds = new Set(state.papers.map((p) => p.projectId))
        const next = pool.find((p) => !doneIds.has(p.id))
        if (!next) break
        addProject(state, next)
      }
      if (state.actionsLeft <= 0) {
        quarters++
        if (quarters >= (stage.quarters ?? 8)) break
        nextQuarter(state)
        continue
      }
      const r = useAction(state, data, state.stats.money < 20 ? 'work' : 'experiment')
      if (r.eventSceneId) {
        playScene(state, r.eventSceneId)
      }
    }

    const done = checkStageComplete(state, data)
    console.log(`阶段 ${currentStage}: 论文 ${state.papers.length} 需求 ${stage.requirements?.projects ?? 0} 达标=${done} (${quarters} 季度)`)
    state.flags['stageFailed'] = !done
    const settleId = stage.settleScene
    if (!settleId) { console.log('无结算场景,阶段', currentStage); break }
    const { endingId } = playScene(state, settleId)
    if (!endingId) { console.log('结算无结局,阶段', currentStage); break }

    const mini = data.miniEndings[endingId]
    if (mini) {
      journey.push(`${currentStage} → ${mini.title}`)
      if (!mini.nextStage) {
        console.log('=== 旅程终止(终局小结局) ===')
        break
      }
      // 模拟 advanceStage:重置课题与季度
      state.projects = []
      state.quarter = 1
      state.actionsLeft = state.actionPoints
      currentStage = mini.nextStage
      state.stage = currentStage
      const intro = data.stages[currentStage]?.introScene
      if (intro && data.scenes[intro]) {
        playScene(state, intro)
      }
    } else {
      const end = data.endings[endingId]
      console.log('=== 大结局:', end?.title, '===')
      journey.push(`professor → ${end?.title}`)
      break
    }
  }

  console.log('旅程:', journey.join(' ｜ '))
  console.log('最终数值: 科研', state.stats.research, '人脉', state.stats.network, '心态', state.stats.mental, '资金', state.stats.money, '声望', state.stats.reputation)
  console.log('论文数:', state.papers.length, '| 最高刊:', state.flags['bestJournal'] ?? '无')
}

main().catch((e) => {
  console.error('FULL RUN FAILED:', e)
  process.exit(1)
})
