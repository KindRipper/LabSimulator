<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useGameStore } from '../stores/game'
import { getContent } from '../content'
import { assetUrl } from '../utils/assetUrl'

const store = useGameStore()

const speaker = computed(() => {
  const line = store.currentLine
  if (!line?.speaker) return null
  const char = getContent().characters[line.speaker]
  if (!char || char.id === 'narrator') return null
  return char
})

const avatarHue = computed(() => {
  const id = store.currentLine?.speaker ?? ''
  let h = 0
  for (const ch of id) h = (h + ch.charCodeAt(0)) % 360
  return h
})

const avatarFailed = ref(false)
const avatarUrl = computed(() => {
  const id = store.currentLine?.speaker ?? ''
  return assetUrl(`assets/images/characters/${id}.png`)
})
watch(
  () => store.currentLine?.speaker,
  () => (avatarFailed.value = false)
)
</script>

<template>
  <div class="dialogue-box">
    <div v-if="speaker" class="speaker-row">
      <div class="avatar">
        <img
          v-if="!avatarFailed"
          :src="avatarUrl"
          class="avatar-img"
          alt=""
          @error="avatarFailed = true"
        />
        <span v-else class="avatar-fallback" :style="{ background: `hsl(${avatarHue} 45% 40%)` }">
          {{ speaker.name.slice(0, 1) }}
        </span>
      </div>
      <div class="speaker-name">{{ speaker.name }}</div>
      <div v-if="speaker.role" class="speaker-role">{{ speaker.role }}</div>
    </div>
    <div class="line-text" @click="store.next()">
      {{ store.currentLine?.text }}
      <span class="next-hint">▼</span>
    </div>
  </div>
</template>

<style scoped>
.dialogue-box {
  position: relative;
  background: rgba(8, 12, 20, 0.82);
  border: 1px solid rgba(180, 195, 220, 0.25);
  border-radius: 10px;
  padding: 18px 28px 22px;
  min-height: 170px;
  cursor: pointer;
  backdrop-filter: blur(6px);
  box-shadow: 0 6px 30px rgba(0, 0, 0, 0.5);
}

.speaker-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.avatar {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  border: 2px solid rgba(220, 230, 245, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: #fff;
  overflow: hidden;
  flex-shrink: 0;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.speaker-name {
  font-size: 20px;
  font-weight: bold;
  color: #ffd98a;
  letter-spacing: 0.1em;
}

.speaker-role {
  font-size: 13px;
  color: #8fa3bf;
  background: rgba(120, 150, 190, 0.18);
  padding: 2px 10px;
  border-radius: 999px;
}

.line-text {
  font-size: 19px;
  line-height: 1.85;
  min-height: 60px;
}

.next-hint {
  float: right;
  margin-top: 28px;
  color: #6f829f;
  font-size: 12px;
  animation: pulse 1.4s ease infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 0.25; transform: translateY(0); }
  50% { opacity: 1; transform: translateY(3px); }
}
</style>
