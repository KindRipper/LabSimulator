export type StatKey = 'research' | 'network' | 'mental' | 'money' | 'reputation'

export type StageId =
  | 'undergrad'
  | 'graduate'
  | 'master'
  | 'phd'
  | 'postdoc'
  | 'lecturer'
  | 'associate'
  | 'professor'

export type StatValue = {
  [key in StatKey]: number
}

/** 对话行 */
export interface DialogueLine {
  /** 说话人 id,省略为旁白 */
  speaker?: string
  /** 文本内容 */
  text: string
  /** 立绘表情 id */
  face?: string
  /** 背景图 id,可切换 */
  bg?: string
  /** 剧情 CG 图 id */
  cg?: string
}

/** 属性效果 */
export interface EffectMap {
  stats?: Partial<StatValue>
  flags?: Record<string, boolean | number | string>
}

/** 选项 */
export interface Choice {
  text: string
  /** 选择后立即生效的效果 */
  effects?: EffectMap
  /** 跳转目标场景 id */
  goto: string
}

export type ConditionExpr = string

/** 场景节点 */
export type SceneNode =
  | { type: 'line'; line: DialogueLine }
  | { type: 'choice'; choices: Choice[] }
  | { type: 'branch'; condition: ConditionExpr; then: string; otherwise: string }
  | { type: 'effects'; effects: EffectMap; next: string }
  | { type: 'end'; ending?: string }

export interface Scene {
  id: string
  /** 默认背景 */
  bg?: string
  nodes: SceneNode[]
}

/** 阶段定义 */
export interface StageDef {
  id: StageId
  name: string
  /** 阶段序数,用于排序 */
  order: number
  /** 阶段入口场景 */
  introScene: string
  /** 成果与数值门槛,后续 M1 使用 */
  requirements?: { stats?: Partial<StatValue>; projects?: number }
}

/** 小结局 */
export interface MiniEnding {
  id: string
  stage: StageId
  title: string
  description: string
  /** 小结局决定的后续入口(下一阶段 id 或 undefined=结束游戏) */
  nextStage?: StageId
}

/** 大结局 */
export interface Ending {
  id: string
  title: string
  description: string
  /** 触发条件,后续 M1 完善 */
  conditions?: ConditionExpr[]
}

/** 角色 */
export interface Character {
  id: string
  name: string
  /** 称号/身份描述 */
  role?: string
}

export interface GameData {
  characters: Record<string, Character>
  stages: Record<string, StageDef>
  scenes: Record<string, Scene>
  miniEndings: Record<string, MiniEnding>
  endings: Record<string, Ending>
}

/** 存档数据 */
export interface SaveData {
  version: number
  savedAt: number
  slotName: string
  state: GameStateData
}

export interface GameStateData {
  stage: StageId
  sceneId: string
  stats: StatValue
  flags: Record<string, boolean | number | string>
  /** 已触发的小结局,value 为下一阶段 */
  miniEndings: Record<string, string>
  finalEndingId?: string
}
