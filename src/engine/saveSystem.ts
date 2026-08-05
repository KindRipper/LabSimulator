import type { GameStateData, SaveData } from './types'

import { getContent } from '../content'
import type { EventAction, GameData, StageId } from './types'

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
const REVIEW_STATUSES = new Set(['not_submitted', 'under_review', 'major_revision'])
const MAX_ACTION_POINTS = 100
const MAX_QUARTER = 1_000
const MAX_SCENE_INDEX = 100_000
const LEGACY_REVIEW_BOUNDARY_PROGRESS = 99
/** 已发布存档曾允许、但当前阶段表已缩短的历史季度上限。 */
const HISTORICAL_STAGE_MAX_QUARTERS: Partial<Record<StageId, number>> = {
  undergrad: 16
}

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
    return readStoredSave(raw, getContent())?.state ?? null
  } catch {
    return null
  }
}

/** 在结构迁移后结合当前内容校验所有可恢复引用 */
export function hydrateSave(input: unknown, data: GameData): SaveData | null {
  const migrated = migrateSave(input)
  if (!migrated || !normalizeHistoricalQuarter(migrated.state, data)) return null
  if (!hydrateProjectReviewState(migrated.state, data)) return null
  if (!isStateCompatibleWithContent(migrated.state, data)) return null
  return migrated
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
  if (STAT_KEYS.some((key) => !isNumberInRange(stats[key], 0, 100))) return null
  if (!isIntegerInRange(state.actionPoints, 1, MAX_ACTION_POINTS)) return null
  if (!isIntegerInRange(state.actionsLeft, 0, state.actionPoints)) return null

  const quarter = state.quarter ?? state.semester
  if (!isIntegerInRange(quarter, 1, MAX_QUARTER)) return null

  const sceneIndex = state.sceneIndex ?? 0
  if (!isIntegerInRange(sceneIndex, 0, MAX_SCENE_INDEX)) return null

  if (!defaultRecord(state, 'flags') || !defaultRecord(state, 'miniEndings')) return null
  if (!defaultArray(state, 'projects') || !defaultArray(state, 'papers')) return null
  if (!defaultArray(state, 'eventHistory')) return null
  if (!isFlagRecord(state.flags) || !isStringRecord(state.miniEndings)) return null
  if (!(state.projects as unknown[]).every(isProjectState)) return null
  if (!(state.papers as unknown[]).every(isPaperRecord)) return null
  if (!(state.eventHistory as unknown[]).every((item) => typeof item === 'string')) return null
  if (state.eventTriggeredQuarter === undefined) state.eventTriggeredQuarter = null
  if (state.eventTriggeredQuarter !== null
    && !isIntegerInRange(state.eventTriggeredQuarter, 1, MAX_QUARTER)) return null
  if (state.pendingEventActions === undefined) state.pendingEventActions = null
  if (state.pendingEventActions !== null) {
    if (!Array.isArray(state.pendingEventActions)) return null
    if (!state.pendingEventActions.every(isEventAction)) return null
  }
  if (state.pendingQuarterStory === undefined) state.pendingQuarterStory = null
  if (state.pendingQuarterStory !== null && typeof state.pendingQuarterStory !== 'string') return null
  if (state.finalEndingId !== undefined && typeof state.finalEndingId !== 'string') return null

  state.quarter = quarter
  state.sceneIndex = sceneIndex
  delete state.semester
  cloned.version = SAVE_VERSION
  return cloned as unknown as SaveData
}

export function listSaves(): SaveSlotInfo[] {
  const infos: SaveSlotInfo[] = []
  let data: GameData
  try {
    data = getContent()
  } catch {
    return infos
  }
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key || !key.startsWith(SAVE_PREFIX)) continue
    const raw = localStorage.getItem(key)
    if (!raw) continue
    const save = readStoredSave(raw, data)
    if (!save) continue
    infos.push({
      slotName: save.slotName,
      savedAt: save.savedAt,
      stageName: save.state.stage,
      quarter: save.state.quarter
    })
  }
  infos.sort((a, b) => b.savedAt - a.savedAt)
  return infos
}

export function deleteSave(slotName: string): void {
  localStorage.removeItem(slotKey(slotName))
}

export function hasAutosave(): boolean {
  const raw = localStorage.getItem(AUTOSAVE_KEY)
  if (!raw) return false
  try {
    return readStoredSave(raw, getContent()) !== null
  } catch {
    return false
  }
}

function slotKey(slotName: string): string {
  return `${SAVE_PREFIX}${slotName}`
}

function readStoredSave(raw: string, data: GameData): SaveData | null {
  try {
    return hydrateSave(JSON.parse(raw), data)
  } catch {
    return null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isNumberInRange(value: unknown, min: number, max: number): value is number {
  return isFiniteNumber(value) && value >= min && value <= max
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max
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
    && isIntegerInRange(value.stageIndex, 0, 100)
    && isNumberInRange(value.progress, 0, 100)
    && isIntegerInRange(value.frozen, 0, 1_000)
    && isIntegerInRange(value.authorRank, 1, 3)
    && (value.reviewRound === undefined || isIntegerInRange(value.reviewRound, 0, 1_000))
    && (value.reviewStatus === undefined
      || (typeof value.reviewStatus === 'string' && REVIEW_STATUSES.has(value.reviewStatus)))
    && (value.currentJournal === undefined
      || (typeof value.currentJournal === 'string' && JOURNAL_TIERS.has(value.currentJournal)))
    && typeof value.done === 'boolean'
}

function isPaperRecord(value: unknown): boolean {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.projectId === 'string'
    && typeof value.title === 'string'
    && typeof value.journal === 'string'
    && JOURNAL_TIERS.has(value.journal)
    && isIntegerInRange(value.authorRank, 1, 3)
    && isNumberInRange(value.reputation, 0, 100)
    && typeof value.stage === 'string'
    && STAGE_IDS.has(value.stage)
}

function isEventAction(value: unknown): value is EventAction {
  if (!isRecord(value) || typeof value.op !== 'string') return false
  switch (value.op) {
    case 'modifyStat':
      return typeof value.stat === 'string'
        && STAT_KEYS.includes(value.stat as (typeof STAT_KEYS)[number])
        && isNumberInRange(value.delta, -1_000, 1_000)
    case 'setFlag':
      return typeof value.flag === 'string'
        && (typeof value.value === 'boolean'
          || typeof value.value === 'string'
          || isFiniteNumber(value.value))
    case 'loseAction':
      return isIntegerInRange(value.amount, 0, MAX_ACTION_POINTS)
    case 'freezeProject':
      return isIntegerInRange(value.turns, 0, 1_000)
    case 'regressProject':
      return isNumberInRange(value.amount, 0, 1_000)
    case 'downgradeAuthor':
      return true
    case 'grantReputation':
      return isNumberInRange(value.delta, -1_000, 1_000)
    default:
      return false
  }
}

function normalizeHistoricalQuarter(state: GameStateData, data: GameData): boolean {
  const stage = data.stages[state.stage]
  if (!stage || state.quarter <= stage.maxQuarters) return Boolean(stage)

  const historicalMax = HISTORICAL_STAGE_MAX_QUARTERS[state.stage]
  if (historicalMax === undefined || state.quarter > historicalMax) return false

  state.quarter = stage.maxQuarters
  state.actionsLeft = 0
  return true
}

function hydrateProjectReviewState(state: GameStateData, data: GameData): boolean {
  for (const project of state.projects) {
    const definition = data.projects[project.projectId]
    if (!definition) return false
    const lacksReviewState = project.reviewRound === undefined
      && project.reviewStatus === undefined
      && project.currentJournal === undefined
    const publishStageIndex = definition.stages.indexOf('publish')
    if (!project.done && lacksReviewState && project.stageIndex === publishStageIndex) {
      const submitStageIndex = definition.stages.indexOf('submit')
      if (submitStageIndex < 0) return false
      project.stageIndex = submitStageIndex
      project.progress = LEGACY_REVIEW_BOUNDARY_PROGRESS
    }
    if (project.reviewRound === undefined) project.reviewRound = 0
    if (project.reviewStatus === undefined) project.reviewStatus = 'not_submitted'
    if (project.currentJournal === undefined) project.currentJournal = definition.targetJournal
  }
  return true
}

function isStateCompatibleWithContent(state: GameStateData, data: GameData): boolean {
  const stage = data.stages[state.stage]
  const scene = data.scenes[state.sceneId]
  if (!stage || !scene) return false

  const maxQuarter = stage.maxQuarters
  if (state.quarter > maxQuarter) return false

  const maxSceneIndex = state.phase === 'turn' ? scene.nodes.length : scene.nodes.length - 1
  if (state.sceneIndex > maxSceneIndex) return false

  if (state.pendingEventActions !== null && state.phase !== 'scene') return false
  if (state.pendingQuarterStory !== null) {
    if (state.phase !== 'scene' || !data.scenes[state.pendingQuarterStory]) return false
  }

  for (const project of state.projects) {
    const definition = data.projects[project.projectId]
    if (!definition || project.stageIndex >= definition.stages.length) return false
  }
  if (state.papers.some((paper) => !data.projects[paper.projectId])) return false
  if (state.finalEndingId !== undefined && !data.endings[state.finalEndingId]) return false

  return true
}
