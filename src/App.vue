<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from './stores/game'
import TitleScreen from './ui/TitleScreen.vue'
import GameStage from './ui/GameStage.vue'
import EndingScreen from './ui/EndingScreen.vue'

const store = useGameStore()

const view = computed(() => {
  if (store.showTitle) return 'title'
  if (store.ended) return 'ending'
  return 'game'
})
</script>

<template>
  <TitleScreen v-if="view === 'title'" />
  <EndingScreen v-else-if="view === 'ending'" />
  <GameStage v-else />
</template>
