import { loadContent } from './src/content/index.ts'

async function main() {
  const data = await loadContent()
  const errors = []
  const warn = []

  for (const [sid, stage] of Object.entries(data.stages)) {
    if (stage.introScene && !data.scenes[stage.introScene]) {
      errors.push(`阶段 ${sid} introScene 不存在:${stage.introScene}`)
    }
    if (stage.settleScene && !data.scenes[stage.settleScene]) {
      errors.push(`阶段 ${sid} settleScene 不存在:${stage.settleScene}`)
    }
    const pool = Object.values(data.projects).filter((p) => p.stage === sid)
    if (stage.requirements?.projects && pool.length === 0) {
      errors.push(`阶段 ${sid} 无课题池(需求 ${stage.requirements.projects} 篇)`)
    } else {
      warn.push(`阶段 ${sid}:课题 ${pool.length} 个`)
    }
  }

  for (const [mid, mini] of Object.entries(data.miniEndings)) {
    if (!data.stages[mini.stage]) errors.push(`小结局 ${mid} 阶段不存在:${mini.stage}`)
    if (mini.nextStage && !data.stages[mini.nextStage]) {
      errors.push(`小结局 ${mid} nextStage 不存在:${mini.nextStage}`)
    }
  }

  for (const [eid, ev] of Object.entries(data.events)) {
    if (ev.sceneId && !data.scenes[ev.sceneId]) errors.push(`事件 ${eid} 场景不存在:${ev.sceneId}`)
    if (ev.trigger.stage && !data.stages[ev.trigger.stage]) {
      errors.push(`事件 ${eid} 阶段不存在:${ev.trigger.stage}`)
    }
  }

  // 终局分支链可达性:final_settle 的所有分支目标存在
  for (const [scid, scene] of Object.entries(data.scenes)) {
    for (const node of scene.nodes) {
      if (node.type === 'branch') {
        for (const t of [node.then, node.otherwise]) {
          if (t !== 'end' && t !== 'title' && !data.scenes[t]) {
            errors.push(`场景 ${scid} 分支目标不存在:${t}`)
          }
        }
      }
      if (node.type === 'effects' && !data.scenes[node.next]) {
        errors.push(`场景 ${scid} next 不存在:${node.next}`)
      }
      if (node.type === 'choice') {
        for (const c of node.choices) {
          if (c.goto !== 'end' && c.goto !== 'title' && !data.scenes[c.goto]) {
            errors.push(`场景 ${scid} 选项目标不存在:${c.goto}`)
          }
        }
      }
      if (node.type === 'end' && node.ending) {
        if (!data.miniEndings[node.ending] && !data.endings[node.ending]) {
          errors.push(`场景 ${scid} ending 不存在:${node.ending}`)
        }
      }
    }
  }

  // 阶段链条:undergrad → … → professor
  const chain = []
  let cur = 'undergrad'
  for (let i = 0; i < 10; i++) {
    chain.push(cur)
    const stage = data.stages[cur]
    if (!stage) break
    const mini = Object.values(data.miniEndings).find((m) => m.stage === cur && m.nextStage)
    if (!mini) break
    cur = mini.nextStage
  }
  console.log('可达阶段链:', chain.join(' → '))

  console.log('\n=== 内容检查 ===')
  if (errors.length) {
    console.log('错误:')
    for (const e of errors) console.log('  ✗ ' + e)
    process.exit(1)
  }
  console.log('✓ 无结构错误')
  console.log('信息:')
  for (const w of warn) console.log('  · ' + w)
  console.log(`小结局 ${Object.keys(data.miniEndings).length} 个,大结局 ${Object.keys(data.endings).length} 个,课题 ${Object.keys(data.projects).length} 个,事件 ${Object.keys(data.events).length} 个,场景 ${Object.keys(data.scenes).length} 个`)
}

main().catch((e) => {
  console.error('CHECK FAILED:', e)
  process.exit(1)
})

