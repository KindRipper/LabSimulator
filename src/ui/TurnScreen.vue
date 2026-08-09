<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useGameStore } from '../stores/game'
import { ACTION_DEFS } from '../engine/state'
import { getContent } from '../content'
import {
  getActiveProjectState,
  isResearchAction,
  requiredAction,
  researchActionBlockReason
} from '../engine/researchEngine'
import ResearchPanel from './ResearchPanel.vue'
import StatsPanel from './StatsPanel.vue'
import SaveMenu from './SaveMenu.vue'
import type { ActionType } from '../engine/types'

const store = useGameStore()
const showSaveMenu = ref(false)

// 兜底:行动点耗尽且未触发结算时自动结算,防止游戏卡死
watch(
  () => [store.stateData.actionsLeft, store.stateData.phase],
  () => store.ensureSettlement(),
  { flush: 'post' }
)

const dots = computed(() => {
  const total = store.stateData.actionPoints
  const left = store.stateData.actionsLeft
  return Array.from({ length: total }, (_, i) => i < left)
})

const actionOptions = computed(() => {
  const state = store.stateData
  const data = getContent()
  const project = getActiveProjectState(state)
  const def = project ? data.projects[project.projectId] : undefined
  const nextAction = project && def ? requiredAction(def.stages[project.stageIndex]) : null

  return ACTION_DEFS.map((action) => {
    const reason = isResearchAction(action.type)
      ? researchActionBlockReason(state, data, action.type)
      : null
    return {
      ...action,
      reason,
      recommended: action.type === nextAction,
      disabled: state.actionsLeft <= 0 || reason !== null
    }
  })
})

function act(type: ActionType) {
  store.doAction(type)
}
</script>

<template>
  <div class="turn-screen">
    <div class="bg bg-lab_room"></div>

    <div class="turn-header">
      <span class="th-stage">{{ store.stageName }}</span>
      <span class="th-quarter">第 {{ store.stateData.quarter }} 季度</span>
      <span class="th-actions">
        行动点
        <span v-for="(on, i) in dots" :key="i" class="dot" :class="{ off: !on }"></span>
        <span class="th-count">{{ store.stateData.actionsLeft }}/{{ store.stateData.actionPoints }}</span>
      </span>
      <button class="th-save" @click="showSaveMenu = true">存档</button>
      <button class="th-save" @click="store.goTitle()">标题</button>
    </div>

    <div class="turn-main">
      <div class="turn-left">
        <ResearchPanel />
        <div class="action-panel">
          <button
            v-for="a in actionOptions"
            :key="a.type"
            class="action-btn"
            :class="{ recommended: a.recommended }"
            :disabled="a.disabled"
            @click="act(a.type)"
          >
            <span v-if="a.recommended" class="act-recommended">推荐</span>
            <span class="act-label">{{ a.label }}</span>
            <span class="act-desc">{{ a.desc }}</span>
            <span v-if="a.reason" class="act-reason">{{ a.reason }}</span>
          </button>
        </div>
      </div>
      <StatsPanel />
    </div>

    <div v-if="store.lastLogs.length" class="log-strip">
      <span v-for="(log, i) in store.lastLogs" :key="i" class="log-item">{{ log }}</span>
    </div>

    <div v-if="store.banner" class="banner">{{ store.banner }}</div>

    <SaveMenu v-if="showSaveMenu" mode="save" @close="showSaveMenu = false" />
  </div>
</template>

<style scoped>
.turn-screen {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.turn-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px 22px;
  background: rgba(8, 12, 20, 0.85);
  border-bottom: 1px solid rgba(180, 195, 220, 0.2);
  backdrop-filter: blur(6px);
  z-index: 5;
}

.th-stage { font-size: 17px; font-weight: bold; color: #ffd98a; letter-spacing: 0.15em; }
.th-quarter { font-size: 14px; color: #b8c4d8; }

.th-actions { display: flex; align-items: center; gap: 6px; margin-left: auto; font-size: 14px; color: #b8c4d8; }

.dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #7fb0f0;
  box-shadow: 0 0 6px rgba(127, 176, 240, 0.6);
}
.dot.off { background: rgba(255, 255, 255, 0.15); box-shadow: none; }

.th-count { margin-left: 8px; font-size: 13px; color: #8fa3bf; }

.th-save {
  padding: 6px 14px;
  font-family: inherit;
  font-size: 13px;
  color: #b8c4d8;
  background: rgba(120, 150, 190, 0.12);
  border: 1px solid rgba(180, 195, 220, 0.3);
  border-radius: 6px;
  cursor: pointer;
}
.th-save:hover { color: #e8e6e1; background: rgba(120, 150, 190, 0.25); }

.turn-main {
  position: absolute;
  inset: 64px 0 0 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 18px 22px 20px;
  display: flex;
  gap: 18px;
  align-items: flex-start;
}

.turn-left {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 860px;
}

.action-panel {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.action-btn {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 10px;
  font-family: inherit;
  background: rgba(14, 20, 32, 0.88);
  border: 1px solid rgba(180, 195, 220, 0.3);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.18s;
  text-align: center;
  position: relative;
}

.action-btn.recommended {
  border-color: #ffd98a;
  box-shadow: 0 0 0 1px rgba(255, 217, 138, 0.18);
}

.action-btn:hover:not(:disabled) {
  background: rgba(40, 58, 92, 0.9);
  border-color: #ffd98a;
  transform: translateY(-2px);
}

.action-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.act-recommended {
  position: absolute;
  top: 6px;
  right: 7px;
  padding: 1px 6px;
  border-radius: 999px;
  color: #16120a;
  background: #ffd98a;
  font-size: 10px;
  font-weight: bold;
}

.act-label { font-size: 16px; color: #ffd98a; letter-spacing: 0.1em; }
.act-desc { font-size: 12px; color: #8fa3bf; }
.act-reason { min-height: 2.4em; font-size: 11px; color: #f0a3a3; }

.log-strip {
  position: absolute;
  bottom: 14px;
  left: 22px;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.log-item {
  font-size: 13px;
  color: #d8d6d0;
  background: rgba(8, 12, 20, 0.7);
  border: 1px solid rgba(180, 195, 220, 0.2);
  border-radius: 999px;
  padding: 4px 12px;
}

.banner {
  position: absolute;
  top: 84px;
  left: 50%;
  transform: translateX(-50%);
  padding: 8px 22px;
  background: rgba(0, 0, 0, 0.7);
  border: 1px solid rgba(255, 217, 138, 0.5);
  border-radius: 999px;
  font-size: 15px;
  color: #ffd98a;
  z-index: 6;
}

@media (max-width: 900px) {
  .turn-main {
    display: block;
    padding: 172px 18px 96px;
  }

  .turn-main :deep(.stats-panel) {
    top: 12px;
    left: 18px;
    right: 18px;
    width: auto;
  }

  .action-panel { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 600px) {
  .turn-main {
    padding: 172px 12px 96px;
  }

  .turn-main :deep(.stats-panel) {
    top: 12px;
    left: 12px;
    right: 12px;
    width: auto;
  }

  .action-panel { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 380px) {
  .turn-header {
    flex-wrap: wrap;
    gap: 8px 10px;
    padding: 10px 12px;
  }

  .th-stage { flex: 1 1 auto; font-size: 15px; letter-spacing: 0.08em; }
  .th-quarter { font-size: 13px; white-space: nowrap; }

  .th-actions {
    order: 2;
    flex: 1 0 100%;
    justify-content: center;
    margin-left: 0;
  }

  .th-save { padding: 5px 9px; }
  .turn-main { inset: 104px 0 0 0; }
  .banner { top: 116px; }
  .action-panel { grid-template-columns: 1fr; }
}
</style>
