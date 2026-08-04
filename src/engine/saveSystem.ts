import type { GameStateData, SaveData } from './types'

const SAVE_PREFIX = 'ivory_save_'
const AUTOSAVE_KEY = `${SAVE_PREFIX}auto`
export const SAVE_VERSION = 1

export interface SaveSlotInfo {
  slotName: string
  savedAt: number
  stageName: string
  semester: number
}

export function saveGame(slotName: string, state: GameStateData): void {
  const data: SaveData = {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    slotName,
    state
  }
  localStorage.setItem(slotKey(slotName), JSON.stringify(data))
}

export function loadGame(slotName: string): GameStateData | null {
  const raw = localStorage.getItem(slotKey(slotName))
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as SaveData
    if (data.version !== SAVE_VERSION) {
      console.warn(`[save] 存档版本不匹配:${data.version} vs ${SAVE_VERSION},尝试加载`)
    }
    return data.state
  } catch (e) {
    console.error('[save] 存档损坏', e)
    return null
  }
}

export function listSaves(): SaveSlotInfo[] {
  const infos: SaveSlotInfo[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key || !key.startsWith(SAVE_PREFIX)) continue
    const raw = localStorage.getItem(key)
    if (!raw) continue
    try {
      const data = JSON.parse(raw) as SaveData
      infos.push({
        slotName: data.slotName,
        savedAt: data.savedAt,
        stageName: data.state.stage,
        semester: data.state.semester
      })
    } catch {
      /* 跳过损坏存档 */
    }
  }
  infos.sort((a, b) => b.savedAt - a.savedAt)
  return infos
}

export function deleteSave(slotName: string): void {
  localStorage.removeItem(slotKey(slotName))
}

export function hasAutosave(): boolean {
  return localStorage.getItem(AUTOSAVE_KEY) !== null
}

function slotKey(slotName: string): string {
  return `${SAVE_PREFIX}${slotName}`
}
