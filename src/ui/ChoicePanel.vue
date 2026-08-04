<script setup lang="ts">
import { useGameStore } from '../stores/game'

const store = useGameStore()
</script>

<template>
  <div class="choice-panel">
    <p class="choice-title">— 你的选择 —</p>
    <button
      v-for="(c, i) in store.currentChoices"
      :key="i"
      class="choice-btn"
      @click="store.select(c)"
    >
      {{ c.text }}
    </button>
  </div>
</template>

<style scoped>
.choice-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: center;
}

.choice-title {
  font-size: 15px;
  letter-spacing: 0.4em;
  color: #8fa3bf;
  margin: 0 0 4px;
}

.choice-btn {
  width: min(620px, 90%);
  padding: 14px 24px;
  font-family: inherit;
  font-size: 17px;
  color: #e8e6e1;
  background: rgba(14, 20, 32, 0.88);
  border: 1px solid rgba(180, 195, 220, 0.35);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
}

.choice-btn:hover {
  background: rgba(40, 58, 92, 0.9);
  border-color: #ffd98a;
  transform: translateX(6px);
}
</style>
