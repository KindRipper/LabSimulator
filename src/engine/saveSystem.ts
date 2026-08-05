import type { GameStateData, SaveData } from './types'

const SAVE_PREFIX = 'ivory_save_'
const AUTOSAVE_KEY = `${SAVE_PREFIX}auto`
export const SAVE_VERSION = 2

const STAGE_IDS = new Set([
  'undergrad',
  'graduate',
  'master',
  'phd',
  'postdoc',
  'lecturer',
  'associate',
  'professor'
])

const STAT_KEYS = ['research', 'network', 'mental', 'money', 'reputation'] as const
const JOURNAL_TIERS = new Set(['C', 'B', 'A', 'top'])

export interface SaveSlotInfo {
  slotName: string
  savedAt: number
  stageName: string
  quarter: number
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
    return migrateSave(JSON.parse(raw))?.state ?? null
  } catch (e) {
    console.error('[save] 存档损坏', e)
    return null
  }
}

/** 校验并迁移旧存档,始终返回与输入不共享引用的 V2 数据 */
export function migrateSave(input: unknown): SaveData | null {
  if (!isRecord(input)) return null

  let cloned: Record<string, unknown>
  try {
    cloned = structuredClone(input)
  } catch {
    return null
  }

  if (cloned.version !== 1 && cloned.version !== SAVE_VERSION) return null
  if (!isFiniteNumber(cloned.savedAt) || typeof cloned.slotName !== 'string') return null
  if (!isRecord(cloned.state)) return null

  const state = cloned.state
  if (typeof state.stage !== 'string' || !STAGE_IDS.has(state.stage)) return null
  if (typeof state.sceneId !== 'string') return null
  if (state.phase !== 'scene' && state.phase !== 'turn') return null
  if (!isRecord(state.stats)) return null
  const stats = state.stats
  if (STAT_KEYS.some((key) => !isFiniteNumber(stats[key]))) return null
  if (!isFiniteNumber(state.actionsLeft) || !isFiniteNumber(state.actionPoints)) return null

  const quarter = state.quarter ?? state.semester
  if (!isFiniteNumber(quarter)) return null

  const sceneIndex = state.sceneIndex ?? 0
  if (!Number.isInteger(sceneIndex) || (sceneIndex as number) < 0) return null

  if (!defaultRecord(state, 'flags') || !defaultRecord(state, 'miniEndings')) return null
  if (!defaultArray(state, 'projects') || !defaultArray(state, 'papers')) return null
  if (!defaultArray(state, 'eventHistory')) return null
  if (!isFlagRecord(state.flags) || !isStringRecord(state.miniEndings)) return null
  if (!(state.projects as unknown[]).every(isProjectState)) return null
  if (!(state.papers as unknown[]).every(isPaperRecord)) return null
  if (!(state.eventHistory as unknown[]).every((item) => typeof item === 'string')) return null
  if (state.finalEndingId !== undefined && typeof state.finalEndingId !== 'string') return null

  state.quarter = quarter
  state.sceneIndex = sceneIndex
  delete state.semester
  cloned.version = SAVE_VERSION
  return cloned as unknown as SaveData
}

export function listSaves(): SaveSlotInfo[] {
  const infos: SaveSlotInfo[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key || !key.startsWith(SAVE_PREFIX)) continue
    const raw = localStorage.getItem(key)
    if (!raw) continue
    try {
      const data = migrateSave(JSON.parse(raw))
      if (!data) continue
      infos.push({
        slotName: data.slotName,
        savedAt: data.savedAt,
        stageName: data.state.stage,
        quarter: data.state.quarter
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function defaultRecord(target: Record<string, unknown>, key: string): boolean {
  if (target[key] === undefined) target[key] = {}
  return isRecord(target[key])
}

function defaultArray(target: Record<string, unknown>, key: string): boolean {
  if (target[key] === undefined) target[key] = []
  return Array.isArray(target[key])
}

function isFlagRecord(value: unknown): boolean {
  return isRecord(value) && Object.values(value).every((item) =>
    typeof item === 'boolean' || typeof item === 'string' || isFiniteNumber(item)
  )
}

function isStringRecord(value: unknown): boolean {
  return isRecord(value) && Object.values(value).every((item) => typeof item === 'string')
}

function isProjectState(value: unknown): boolean {
  return isRecord(value)
    && typeof value.projectId === 'string'
    && isFiniteNumber(value.stageIndex)
    && isFiniteNumber(value.progress)
    && isFiniteNumber(value.frozen)
    && isFiniteNumber(value.authorRank)
    && typeof value.done === 'boolean'
}

function isPaperRecord(value: unknown): boolean {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.projectId === 'string'
    && typeof value.title === 'string'
    && typeof value.journal === 'string'
    && JOURNAL_TIERS.has(value.journal)
    && isFiniteNumber(value.authorRank)
    && isFiniteNumber(value.reputation)
    && typeof value.stage === 'string'
    && STAGE_IDS.has(value.stage)
}
