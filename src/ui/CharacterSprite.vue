<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { assetUrl } from '../utils/assetUrl'

const props = defineProps<{
  characterId: string
  face?: string
}>()

const failed = ref(false)

const url = computed(() =>
  props.face
    ? assetUrl(`assets/images/characters/${props.characterId}_${props.face}.png`)
    : assetUrl(`assets/images/characters/${props.characterId}.png`)
)

watch(
  () => [props.characterId, props.face],
  () => (failed.value = false)
)
</script>

<template>
  <img v-if="!failed" :src="url" class="sprite" alt="" @error="failed = true" />
</template>

<style scoped>
.sprite {
  height: 100%;
  max-height: 100%;
  object-fit: contain;
  user-select: none;
}
</style>
