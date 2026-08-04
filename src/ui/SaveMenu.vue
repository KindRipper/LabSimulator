<script setup lang="ts">
import { ref } from 'vue'
import { useGameStore } from '../stores/game'
import { deleteSave, listSaves } from '../engine/saveSystem'
import type { SaveSlotInfo } from '../engine/saveSystem'
import { getContent } from '../content'

defineProps<{ mode: 'load' | 'save' }>()
const emit = defineEmits<{ close: [] }>()

const store = useGameStore()
const saves = ref<SaveSlotInfo[]>(listSaves())
const newSlotName = ref('')

const STAGE_NAMES: Record<string, string> = {
  undergrad: '本科新生',
  graduate: '本科毕业',
  master: '硕士',
  phd: '博士',
  postdoc: '博士后',
  lecturer: '讲师',
  associate: '副教授',
  professor: '教授'
}

function stageName(stageId: string): string {
  return getContent().stages[stageId]?.name ?? STAGE_NAMES[stageId] ?? stageId
}

function fmtTime(ts: number): string {
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function onLoad(slot: string) {
  if (store.loadFromSlot(slot)) emit('close')
}

function onSave(slot: string) {
  store.saveToSlot(slot)
  saves.value = listSaves()
  emit('close')
}

function onDelete(slot: string) {
  deleteSave(slot)
  saves.value = listSaves()
}

function onSaveNew() {
  const name = newSlotName.value.trim()
  if (!name) return
  onSave(name)
}
</script>

<template>
  <div class="save-menu-mask" @click.self="emit('close')">
    <div class="save-menu">
      <div class="sm-head">
        <span class="sm-title">{{ mode === 'load' ? '读取存档' : '保存进度' }}</span>
        <button class="sm-close" @click="emit('close')">✕</button>
      </div>

      <div v-if="mode === 'save'" class="sm-new">
        <input
          v-model="newSlotName"
          class="sm-input"
          placeholder="新存档名称"
          @keydown.enter="onSaveNew()"
        />
        <button class="sm-btn primary" :disabled="!newSlotName.trim()" @click="onSaveNew()">
          保存为新存档
        </button>
      </div>

      <div class="sm-list">
        <div v-if="saves.length === 0" class="sm-empty">
          {{ mode === 'load' ? '还没有任何存档' : '还没有手动存档,可保存为新存档' }}
        </div>
        <div v-for="s in saves" :key="s.slotName" class="sm-item">
          <div class="sm-info">
            <div class="sm-slot">{{ s.slotName }}</div>
            <div class="sm-meta">{{ stageName(s.stageName) }} · 第 {{ s.semester }} 学期 · {{ fmtTime(s.savedAt) }}</div>
          </div>
          <div class="sm-actions">
            <button class="sm-btn" @click="onLoad(s.slotName)">读取</button>
            <button v-if="mode === 'save'" class="sm-btn" @click="onSave(s.slotName)">覆盖</button>
            <button class="sm-btn danger" @click="onDelete(s.slotName)">删除</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.save-menu-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.65);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.save-menu {
  width: min(560px, 90vw);
  max-height: 70vh;
  background: rgba(12, 18, 30, 0.97);
  border: 1px solid rgba(180, 195, 220, 0.3);
  border-radius: 12px;
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow: hidden;
}

.sm-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sm-title { font-size: 18px; font-weight: bold; color: #ffd98a; letter-spacing: 0.2em; }

.sm-close {
  background: none;
  border: none;
  color: #8fa3bf;
  font-size: 16px;
  cursor: pointer;
}
.sm-close:hover { color: #e8e6e1; }

.sm-new { display: flex; gap: 10px; }

.sm-input {
  flex: 1;
  padding: 9px 12px;
  font-family: inherit;
  font-size: 14px;
  background: rgba(20, 30, 50, 0.8);
  border: 1px solid rgba(180, 195, 220, 0.3);
  border-radius: 6px;
  color: #e8e6e1;
}
.sm-input:focus { outline: none; border-color: #ffd98a; }

.sm-list { display: flex; flex-direction: column; gap: 8px; overflow-y: auto; }

.sm-empty { text-align: center; color: #8fa3bf; padding: 20px 0; font-size: 14px; }

.sm-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(180, 195, 220, 0.15);
  border-radius: 8px;
}

.sm-slot { font-size: 15px; color: #e8e6e1; }
.sm-meta { font-size: 12px; color: #8fa3bf; margin-top: 2px; }

.sm-actions { display: flex; gap: 6px; }

.sm-btn {
  padding: 6px 12px;
  font-family: inherit;
  font-size: 13px;
  color: #b8c4d8;
  background: rgba(120, 150, 190, 0.12);
  border: 1px solid rgba(180, 195, 220, 0.3);
  border-radius: 6px;
  cursor: pointer;
}
.sm-btn:hover:not(:disabled) { color: #e8e6e1; background: rgba(120, 150, 190, 0.25); }
.sm-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.sm-btn.primary { color: #0e1420; background: #ffd98a; border-color: #ffd98a; }
.sm-btn.primary:hover:not(:disabled) { background: #ffe4a3; }
.sm-btn.danger { color: #f07f7f; }
</style>
