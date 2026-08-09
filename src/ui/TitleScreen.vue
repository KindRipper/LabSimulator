<script setup lang="ts">
import { ref } from 'vue'
import { useGameStore } from '../stores/game'
import { GAME_META } from '../content/meta'
import { hasAutosave } from '../engine/saveSystem'
import SaveMenu from './SaveMenu.vue'
import { assetUrl } from '../utils/assetUrl'

const store = useGameStore()
const showLoadMenu = ref(false)
const hasSave = ref(hasAutosave())
const bgFailed = ref(false)

function onContinue() {
  if (!store.continueGame()) {
    hasSave.value = false
  }
}

function onLoadMenuClose() {
  showLoadMenu.value = false
  hasSave.value = hasAutosave()
}
</script>

<template>
  <div class="title-screen">
    <div class="bg bg-title">
      <img
        v-if="!bgFailed"
        :src="assetUrl('assets/images/backgrounds/title.png')"
        class="bg-img"
        alt=""
        @error="bgFailed = true"
      />
    </div>
    <div class="title-content">
      <h1 class="game-title">{{ GAME_META.title }}</h1>
      <p class="game-subtitle">{{ GAME_META.subtitle }}</p>
      <div class="title-menu">
        <button class="menu-btn" @click="store.startNewGame()">开始游戏</button>
        <button class="menu-btn" :disabled="!hasSave" @click="onContinue()">继续游戏</button>
        <button class="menu-btn" @click="showLoadMenu = true">读取存档</button>
      </div>
      <p class="version">v{{ GAME_META.version }} · 试玩版</p>
    </div>

    <SaveMenu v-if="showLoadMenu" mode="load" @close="onLoadMenuClose()" />
  </div>
</template>

<style scoped>
.title-screen {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.bg-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  position: absolute;
  inset: 0;
}

.title-content {
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.game-title {
  font-size: clamp(40px, 8vw, 72px);
  letter-spacing: 0.35em;
  margin: 0;
  color: #f2ede4;
  text-shadow: 0 2px 24px rgba(0, 0, 0, 0.8);
}

.game-subtitle {
  font-size: clamp(14px, 2vw, 18px);
  letter-spacing: 0.5em;
  margin: 0 0 40px;
  color: #b8c4d8;
}

.title-menu {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 240px;
}

.menu-btn {
  padding: 12px 0;
  font-family: inherit;
  font-size: 17px;
  letter-spacing: 0.3em;
  color: #e8e6e1;
  background: rgba(20, 30, 50, 0.65);
  border: 1px solid rgba(180, 195, 220, 0.35);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.menu-btn:hover:not(:disabled) {
  background: rgba(45, 65, 100, 0.8);
  border-color: #9fb4d8;
  transform: translateY(-1px);
}

.menu-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.version {
  position: absolute;
  bottom: 16px;
  right: 24px;
  font-size: 12px;
  color: rgba(232, 230, 225, 0.5);
}
</style>
