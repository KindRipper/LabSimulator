<script setup lang="ts">
import { useGameStore } from '../stores/game'
import DialogueBox from './DialogueBox.vue'
import ChoicePanel from './ChoicePanel.vue'
import StatsPanel from './StatsPanel.vue'

const store = useGameStore()

function bgClass(): string {
  const scene = store.currentSceneId
  const map: Record<string, string> = {
    title: 'bg-title',
    ch1_intro: 'bg-campus_path',
    ch1_greet: 'bg-lab_room',
    ch1_greet_late: 'bg-lab_room',
    ch1_resolve: 'bg-lab_room',
    end_promising: 'bg-night_campus',
    end_ordinary: 'bg-night_campus'
  }
  return map[scene] ?? 'bg-lab_room'
}
</script>

<template>
  <div class="game-stage">
    <div :class="['bg', bgClass()]"></div>
    <StatsPanel />
    <div class="stage-bottom">
      <DialogueBox v-if="store.currentLine" />
      <ChoicePanel v-if="store.currentChoices" />
    </div>
    <div v-if="store.lastLogs.length" class="log-banner">
      {{ store.lastLogs.join(' / ') }}
    </div>
  </div>
</template>

<style scoped>
.game-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.stage-bottom {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 0 5vw 4vh;
}

.log-banner {
  position: absolute;
  top: 8vh;
  left: 50%;
  transform: translateX(-50%);
  padding: 6px 18px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(180, 200, 230, 0.25);
  font-size: 14px;
  color: #ffd98a;
  animation: fadeInOut 2.4s ease forwards;
}

@keyframes fadeInOut {
  0% { opacity: 0; }
  12% { opacity: 1; }
  80% { opacity: 1; }
  100% { opacity: 0; }
}
</style>
