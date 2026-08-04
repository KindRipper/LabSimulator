<script setup lang="ts">
import { useGameStore } from '../stores/game'
import { STAT_LABELS } from '../engine/state'
import type { StatKey } from '../engine/types'

const store = useGameStore()

const statEntries = Object.entries(STAT_LABELS) as [StatKey, string][]
</script>

<template>
  <div class="stats-panel">
    <div
      v-for="[key, label] in statEntries"
      :key="key"
      class="stat-row"
      :class="{ low: store.stateData.stats[key] < 20 }"
    >
      <span class="stat-label">{{ label }}</span>
      <div class="stat-bar">
        <div
          class="stat-fill"
          :style="{ width: `${store.stateData.stats[key]}%` }"
        ></div>
      </div>
      <span class="stat-num">{{ store.stateData.stats[key] }}</span>
    </div>
  </div>
</template>

<style scoped>
.stats-panel {
  position: absolute;
  top: 18px;
  right: 18px;
  width: 210px;
  background: rgba(8, 12, 20, 0.7);
  border: 1px solid rgba(180, 195, 220, 0.2);
  border-radius: 10px;
  padding: 14px 16px;
  backdrop-filter: blur(6px);
}

.stat-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 6px 0;
}

.stat-label {
  width: 44px;
  font-size: 13px;
  color: #b8c4d8;
}

.stat-bar {
  flex: 1;
  height: 8px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 999px;
  overflow: hidden;
}

.stat-fill {
  height: 100%;
  background: linear-gradient(90deg, #4a7fd0, #7fb0f0);
  border-radius: 999px;
  transition: width 0.5s ease;
}

.stat-row.low .stat-fill {
  background: linear-gradient(90deg, #d04a4a, #f07f7f);
}

.stat-num {
  width: 28px;
  text-align: right;
  font-size: 13px;
  color: #e8e6e1;
}
</style>
