import { loadContent } from './src/content/index.ts'
import { createInitialState } from './src/engine/state.ts'
import { addProject, getActiveProjectState } from './src/engine/researchEngine.ts'
import { checkStageComplete, nextSemester, useAction } from './src/engine/turnEngine.ts'

async function main() {
  const data = await loadContent()
  const state = createInitialState()

  // 模拟开局剧情选择课题
  state.flags['projectId'] = 'proj_wash'
  addProject(state, data.projects['proj_wash'])
  state.phase = 'turn'

  let experimentCount = 0
  let semester = 0
  let complete = false

  for (let turn = 0; turn < 40; turn++) {
    if (checkStageComplete(state, data)) {
      complete = true
      break
    }
    if (state.actionsLeft <= 0) {
      semester++
      nextSemester(state)
      console.log(`--- 学期结算 → 第${state.semester}学期,行动点恢复`)
      continue
    }
    const result = useAction(state, data, 'experiment')
    experimentCount++
    const ps = getActiveProjectState(state)
    if (result.logs.some((l) => l.includes('成果发表'))) {
      console.log(`发表!论文数=${state.papers.length},声望=${state.stats.reputation},事件场景=${result.eventSceneId ?? '无'}`)
    } else if (result.eventSceneId) {
      console.log(`事件触发:${result.eventSceneId}`)
    }
  }

  const ps = getActiveProjectState(state)
  console.log('=== 冒烟结果 ===')
  console.log('总回合数:', experimentCount)
  console.log('学期数:', semester + state.semester)
  console.log('课题状态:', ps ? `段${ps.stageIndex} 进度${Math.floor(ps.progress)} 冻结${ps.frozen} 署名${ps.authorRank}` : '无')
  console.log('论文数:', state.papers.length)
  console.log('声望:', state.stats.reputation)
  console.log('阶段达标:', complete || checkStageComplete(state, data))
  console.log('已触发事件:', state.eventHistory)

  // 事件动作确定性验证:冻结/回退/署名降级
  const { applyEventActions } = await import('./src/engine/turnEngine.ts')
  addProject(state, data.projects['proj_nano'])
  const ps0 = getActiveProjectState(state)
  console.log('=== 事件动作验证(课题:', ps0.projectId, '段', ps0.stageIndex, '进度', Math.floor(ps0.progress), ') ===')
  const freezeLogs = applyEventActions(state, data, [{ op: 'freezeProject', turns: 2 }])
  console.log('冻结:', freezeLogs.join(';'), '→ frozen =', getActiveProjectState(state)?.frozen)
  const regressLogs = applyEventActions(state, data, [{ op: 'regressProject', amount: 25 }])
  console.log('回退:', regressLogs.join(';'), '→ 进度 =', Math.floor(getActiveProjectState(state)?.progress ?? 0))
  const authorLogs = applyEventActions(state, data, [{ op: 'downgradeAuthor' }])
  console.log('降级:', authorLogs.join(';'), '→ 署名 =', getActiveProjectState(state)?.authorRank)
  const actionLogs = applyEventActions(state, data, [{ op: 'loseAction', amount: 2 }])
  console.log('扣行动:', actionLogs.join(';'), '→ actionsLeft =', state.actionsLeft)
}

main().catch((e) => {
  console.error('SMOKE FAILED:', e)
  process.exit(1)
})
