<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from './stores/game'
import TitleScreen from './ui/TitleScreen.vue'
import GameStage from './ui/GameStage.vue'
import TurnScreen from './ui/TurnScreen.vue'
import EndingScreen from './ui/EndingScreen.vue'

const store = useGameStore()

const view = computed(() => {
  if (store.showTitle) return 'title'
  if (store.ended) return 'ending'
  if (store.stateData.phase === 'turn') return 'turn'
  return 'game'
})
</script>

<template>
  <TitleScreen v-if="view === 'title'" />
  <EndingScreen v-else-if="view === 'ending'" />
  <TurnScreen v-else-if="view === 'turn'" />
  <GameStage v-else />
</template>
