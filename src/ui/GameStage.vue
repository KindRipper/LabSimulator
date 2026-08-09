<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useGameStore } from '../stores/game'
import { getContent } from '../content'
import DialogueBox from './DialogueBox.vue'
import ChoicePanel from './ChoicePanel.vue'
import StatsPanel from './StatsPanel.vue'
import CharacterSprite from './CharacterSprite.vue'
import { assetUrl } from '../utils/assetUrl'

const store = useGameStore()

const sceneBg = computed(() => getContent().scenes[store.currentSceneId]?.bg ?? 'lab_room')
const bgFailed = ref(false)
const bgUrl = computed(() => assetUrl(`assets/images/backgrounds/${sceneBg.value}.png`))
watch(sceneBg, () => (bgFailed.value = false))

/** 当前说话人(用于显示立绘) */
const currentSpeaker = computed(() => {
  const line = store.currentLine
  if (!line?.speaker) return null
  const char = getContent().characters[line.speaker]
  if (!char || char.id === 'narrator') return null
  return { id: char.id, face: line.face }
})

/** 当前剧情 CG */
const currentCg = computed(() => store.currentLine?.cg)
const cgFailed = ref(false)
watch(currentCg, () => (cgFailed.value = false))
</script>

<template>
  <div class="game-stage">
    <div class="bg" :class="`bg-${sceneBg}`">
      <img v-if="!bgFailed" :src="bgUrl" class="bg-img" alt="" @error="bgFailed = true" />
    </div>

    <div v-if="currentCg && !cgFailed" class="cg-overlay">
      <img :src="assetUrl(`assets/images/cg/${currentCg}.png`)" class="cg-img" alt="" @error="cgFailed = true" />
    </div>

    <CharacterSprite
      v-if="currentSpeaker && !currentCg"
      :character-id="currentSpeaker.id"
      :face="currentSpeaker.face"
      class="sprite-right"
    />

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

.bg-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  position: absolute;
  inset: 0;
}

.cg-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3;
  animation: cgFade 0.8s ease;
}

.cg-img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  box-shadow: 0 20px 80px rgba(0, 0, 0, 0.6);
}

@keyframes cgFade {
  from { opacity: 0; transform: scale(1.04); }
  to { opacity: 1; transform: scale(1); }
}

.sprite-right {
  position: absolute;
  right: 6%;
  bottom: 30%;
  height: 68vh;
  z-index: 2;
  filter: drop-shadow(0 8px 30px rgba(0, 0, 0, 0.45));
  animation: spriteIn 0.5s ease;
}

@keyframes spriteIn {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}

.stage-bottom {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 0 5vw 4vh;
  z-index: 4;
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
  z-index: 5;
}

@keyframes fadeInOut {
  0% { opacity: 0; }
  12% { opacity: 1; }
  80% { opacity: 1; }
  100% { opacity: 0; }
}
</style>
