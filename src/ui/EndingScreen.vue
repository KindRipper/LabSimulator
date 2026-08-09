<script setup lang="ts">
import { computed, ref } from 'vue'
import { useGameStore } from '../stores/game'
import { getContent } from '../content'
import { assetUrl } from '../utils/assetUrl'

const store = useGameStore()
const bgFailed = ref(false)

const info = computed(() => {
  if (!store.ended) return null
  const data = getContent()
  if (store.ended.mini) {
    return data.miniEndings[store.ended.endingId] ?? null
  }
  return data.endings[store.ended.endingId] ?? null
})

const nextStageName = computed(() => {
  if (!store.ended?.mini) return null
  const mini = info.value as { nextStage?: string } | null
  if (!mini?.nextStage) return null
  return getContent().stages[mini.nextStage]?.name ?? null
})

const isFinal = computed(() => {
  if (!store.ended) return false
  if (!store.ended.mini) return true
  return !nextStageName.value
})
</script>

<template>
  <div class="ending-screen">
    <div class="bg bg-night_campus">
      <img
        v-if="!bgFailed"
        :src="assetUrl('assets/images/backgrounds/night_campus.png')"
        class="bg-img"
        alt=""
        @error="bgFailed = true"
      />
    </div>
    <div class="ending-content">
      <p class="ending-badge">{{ isFinal ? '终局结局' : '阶段小结局' }}</p>
      <h1 class="ending-title">{{ info?.title ?? '——' }}</h1>
      <p class="ending-desc">{{ info?.description ?? '' }}</p>
      <div class="ending-actions">
        <button
          v-if="nextStageName"
          class="menu-btn primary"
          @click="store.advanceStage((info as { nextStage: string }).nextStage)"
        >
          进入下一阶段:{{ nextStageName }} →
        </button>
        <button v-else class="menu-btn" @click="store.startNewGame()">重新开始</button>
        <button class="menu-btn" @click="store.goTitle()">返回标题</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ending-screen {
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

.ending-content {
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  padding: 0 10vw;
  text-align: center;
}

.ending-badge {
  font-size: 14px;
  letter-spacing: 0.5em;
  color: #8fa3bf;
  margin: 0;
}

.ending-title {
  font-size: clamp(34px, 6vw, 56px);
  letter-spacing: 0.3em;
  margin: 0;
  color: #ffd98a;
  text-shadow: 0 2px 24px rgba(0, 0, 0, 0.8);
}

.ending-desc {
  font-size: 17px;
  line-height: 2;
  color: #d8d6d0;
  max-width: 560px;
}

.ending-actions {
  display: flex;
  gap: 18px;
  margin-top: 30px;
  flex-wrap: wrap;
  justify-content: center;
}

.menu-btn {
  padding: 11px 34px;
  font-family: inherit;
  font-size: 16px;
  letter-spacing: 0.25em;
  color: #e8e6e1;
  background: rgba(20, 30, 50, 0.65);
  border: 1px solid rgba(180, 195, 220, 0.35);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.menu-btn:hover {
  background: rgba(45, 65, 100, 0.8);
  border-color: #9fb4d8;
  transform: translateY(-1px);
}

.menu-btn.primary {
  background: rgba(255, 217, 138, 0.15);
  border-color: #ffd98a;
  color: #ffd98a;
}
.menu-btn.primary:hover { background: rgba(255, 217, 138, 0.3); }
</style>
