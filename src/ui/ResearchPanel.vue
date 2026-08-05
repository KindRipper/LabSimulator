<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../stores/game'
import { getContent } from '../content'
import {
  getActiveProjectState,
  JOURNAL_LABELS,
  PIPELINE_LABELS,
  requiredAction
} from '../engine/researchEngine'
import type { ProjectDef } from '../engine/types'

const store = useGameStore()

const activeProject = computed(() => {
  const ps = getActiveProjectState(store.stateData)
  if (!ps) return null
  const def = getContent().projects[ps.projectId]
  return { state: ps, def }
})

/** 当前阶段可选的课题池(排除已完成的课题) */
const projectPool = computed<ProjectDef[]>(() => {
  const doneIds = new Set(store.stateData.papers.map((p) => p.projectId))
  return Object.values(getContent().projects).filter(
    (p) => p.stage === store.stateData.stage && !doneIds.has(p.id)
  )
})

const authorRankName = computed(() => {
  const rank = activeProject.value?.state.authorRank ?? 1
  return rank === 1 ? '一作' : rank === 2 ? '共作' : '参与'
})

const reviewMessage = computed(() => {
  const project = activeProject.value?.state
  if (!project || project.reviewRound === 0) return null
  if (project.reviewStatus === 'major_revision') return '大修：请修改论文后重新投稿'
  if (project.reviewStatus === 'under_review') return '稿件正在审稿中'
  return project.currentJournal === activeProject.value?.def.targetJournal
    ? '稿件被拒：修改后可重新投稿'
    : '稿件被拒：修改后转投当前期刊'
})

const nextStep = computed(() => {
  const active = activeProject.value
  if (!active) return null
  const stage = active.def.stages[active.state.stageIndex]
  const action = requiredAction(stage)
  const labels = {
    experiment: '做实验',
    analyze: '整理数据',
    write: '写论文',
    submit: '投稿'
  }
  return action && action in labels ? labels[action as keyof typeof labels] : null
})
</script>

<template>
  <div class="research-panel">
    <div v-if="!activeProject" class="no-project">
      <p class="rp-title">选择一个新的课题</p>
      <p class="rp-hint">课题的难度、期刊档次与回报各不相同,选一个适合你当前实力的。</p>
      <div class="pool">
        <button
          v-for="p in projectPool"
          :key="p.id"
          class="pool-btn"
          @click="store.startProject(p.id)"
        >
          <span class="pool-title">{{ p.title }}</span>
          <span class="pool-meta">
            难度{{ '●'.repeat(Math.max(1, p.difficulty - 1)) }}
            目标:{{ JOURNAL_LABELS[p.targetJournal] }}
            声望 +{{ p.reputationReward }}
          </span>
        </button>
      </div>
    </div>

    <template v-else>
      <div class="rp-head">
        <span class="rp-title">{{ activeProject.def.title }}</span>
        <span class="rp-badge">当前期刊：{{ JOURNAL_LABELS[activeProject.state.currentJournal] }}</span>
        <span class="rp-badge">审稿轮次：{{ activeProject.state.reviewRound }}</span>
        <span class="rp-badge rank" :class="{ stolen: activeProject.state.authorRank > 1 }">
          署名:{{ authorRankName }}
        </span>
      </div>

      <div class="rp-pipeline">
        <div
          v-for="(seg, i) in activeProject.def.stages"
          :key="seg"
          class="pipeline-seg"
          :class="{
            done: i < activeProject.state.stageIndex,
            current: i === activeProject.state.stageIndex,
            todo: i > activeProject.state.stageIndex,
            frozen: i === activeProject.state.stageIndex && activeProject.state.frozen > 0
          }"
        >
          <div class="seg-name">{{ PIPELINE_LABELS[seg] }}</div>
          <div class="seg-bar">
            <div
              class="seg-fill"
              :style="{ width: `${i < activeProject.state.stageIndex ? 100 : i === activeProject.state.stageIndex ? activeProject.state.progress : 0}%` }"
            ></div>
          </div>
          <div class="seg-num">
            {{ i < activeProject.state.stageIndex ? '✓ 完成' : i > activeProject.state.stageIndex ? '待开始' : activeProject.state.frozen > 0 ? `冻结${activeProject.state.frozen}` : `${Math.floor(activeProject.state.progress)}%` }}
          </div>
        </div>
      </div>

      <div v-if="nextStep" class="next-step" :class="{ frozen: activeProject.state.frozen > 0 }">
        下一步：{{ nextStep }}
        <span v-if="activeProject.state.frozen > 0">（课题冻结中，剩余 {{ activeProject.state.frozen }} 次行动）</span>
      </div>
      <div v-if="reviewMessage" class="review-message" :class="activeProject.state.reviewStatus">
        {{ reviewMessage }}
      </div>
    </template>

    <div v-if="store.stateData.papers.length" class="papers">
      <div class="rp-title small">已发表成果</div>
      <div v-for="p in store.stateData.papers" :key="p.id" class="paper-item">
        <span class="paper-name">「{{ p.title }}」</span>
        <span class="paper-journal">[{{ JOURNAL_LABELS[p.journal] }}]</span>
        <span class="paper-rank">署名:{{ p.authorRank === 1 ? '一作' : p.authorRank === 2 ? '共作' : '参与' }}</span>
        <span class="paper-rep">声望 +{{ p.reputation }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.research-panel {
  background: rgba(8, 12, 20, 0.78);
  border: 1px solid rgba(180, 195, 220, 0.22);
  border-radius: 12px;
  padding: 18px 22px;
  backdrop-filter: blur(6px);
  min-height: 170px;
}

.no-project { padding: 6px 0; }

.rp-title { font-size: 17px; font-weight: bold; color: #ffd98a; letter-spacing: 0.08em; }
.rp-title.small { font-size: 14px; margin-bottom: 8px; }
.rp-hint { font-size: 13px; color: #8fa3bf; margin: 8px 0 14px; }

.pool { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; }

.pool-btn {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  font-family: inherit;
  text-align: left;
  background: rgba(14, 20, 32, 0.9);
  border: 1px solid rgba(180, 195, 220, 0.28);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.18s;
}

.pool-btn:hover {
  background: rgba(40, 58, 92, 0.9);
  border-color: #ffd98a;
  transform: translateY(-2px);
}

.pool-title { font-size: 14px; color: #e8e6e1; }
.pool-meta { font-size: 12px; color: #8fa3bf; }

.rp-head { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }

.rp-badge {
  font-size: 12px;
  color: #b8c4d8;
  background: rgba(120, 150, 190, 0.18);
  padding: 2px 10px;
  border-radius: 999px;
}
.rp-badge.rank { color: #7fb0f0; }
.rp-badge.rank.stolen { color: #f07f7f; }

.rp-pipeline { display: flex; gap: 10px; }

.pipeline-seg {
  flex: 1;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(180, 195, 220, 0.15);
  border-radius: 8px;
  padding: 10px;
  text-align: center;
}

.pipeline-seg.done { border-color: rgba(127, 176, 240, 0.4); }
.pipeline-seg.current { border-color: #ffd98a; }
.pipeline-seg.todo { opacity: 0.55; }
.pipeline-seg.frozen .seg-bar { background: rgba(240, 127, 127, 0.2); }

.seg-name { font-size: 12px; color: #8fa3bf; margin-bottom: 8px; }

.seg-bar {
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 999px;
  overflow: hidden;
}

.seg-fill {
  height: 100%;
  background: linear-gradient(90deg, #4a7fd0, #7fb0f0);
  border-radius: 999px;
  transition: width 0.4s ease;
}

.seg-num { font-size: 11px; color: #b8c4d8; margin-top: 6px; }

.next-step { margin-top: 10px; font-size: 13px; color: #ffd98a; }
.next-step.frozen { color: #f07f7f; }
.review-message {
  margin-top: 8px;
  padding: 8px 10px;
  border-left: 3px solid #f07f7f;
  background: rgba(240, 127, 127, 0.1);
  color: #f0b0a8;
  font-size: 13px;
}
.review-message.under_review { border-color: #7fb0f0; color: #a9c9f0; }

.papers { margin-top: 16px; border-top: 1px dashed rgba(180, 195, 220, 0.25); padding-top: 12px; }
.paper-item { font-size: 13px; color: #d8d6d0; margin: 4px 0; display: flex; gap: 10px; flex-wrap: wrap; }
.paper-journal { color: #ffd98a; }
.paper-rank { color: #8fa3bf; }
.paper-rep { color: #7fb0f0; }
</style>
