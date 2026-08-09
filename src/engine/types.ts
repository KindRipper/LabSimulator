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
  /** 累加型长期路线指标；缺省当前值按 0 处理。 */
  flagDeltas?: Record<string, number>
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
  /** 阶段结算场景(评估小结局) */
  settleScene: string
  /** 达标后最早可结算的季度 */
  minQuarters: number
  /** 未达标时强制结算的季度 */
  maxQuarters: number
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
  projects: Record<string, ProjectDef>
  events: Record<string, RandomEventDef>
}

/** 存档数据 */
export interface SaveData {
  version: number
  savedAt: number
  slotName: string
  state: GameStateData
}

/** 游戏模式:场景播放 / 回合行动 */
export type GamePhase = 'scene' | 'turn'

/** 行动类型 */
export type ActionType =
  | 'experiment'
  | 'analyze'
  | 'write'
  | 'submit'
  | 'study'
  | 'social'
  | 'rest'
  | 'work'

/** 期刊档次 */
export type JournalTier = 'C' | 'B' | 'A' | 'top'

/** 成果流水线段:实验 → 数据 → 论文 → 投稿 → 发表 */
export type PipelineStageId = 'experiment' | 'data' | 'paper' | 'submit' | 'publish'

/** 课题定义(静态数据) */
export interface ProjectDef {
  id: string
  title: string
  stage: StageId
  /** 难度 1-10,影响每行动推进量 */
  difficulty: number
  /** 目标期刊档次 */
  targetJournal: JournalTier
  /** 发表后获得的声望 */
  reputationReward: number
  /** 流水线段顺序 */
  stages: PipelineStageId[]
  /** 研究主题标签,用于校验职业主线与终局成果 */
  tags?: ('energy-materials' | 'device' | 'theory' | 'industry' | 'breakthrough')[]
}

/** 课题运行时状态 */
export interface ProjectState {
  projectId: string
  /** 当前所在流水线段下标 */
  stageIndex: number
  /** 当前段进度 0-100 */
  progress: number
  /** 剩余冻结行动数(禁入实验室等) */
  frozen: number
  /** 署名权重:1=一作 2=共作 3=参与 */
  authorRank: number
  /** 已完成的审稿轮次 */
  reviewRound: number
  /** 当前审稿状态 */
  reviewStatus: 'not_submitted' | 'under_review' | 'major_revision'
  /** 当前投稿期刊（拒稿转投后变化） */
  currentJournal: JournalTier
  /** 已完成 */
  done: boolean
}

/** 已发表成果 */
export interface PaperRecord {
  id: string
  projectId: string
  title: string
  journal: JournalTier
  authorRank: number
  reputation: number
  /** 发表时所在阶段 */
  stage: StageId
}

/** 随机事件触发条件 */
export interface EventTrigger {
  stages?: StageId[]
  conditions?: ConditionExpr[]
}

/** 事件动作:直接操作状态与成果流水线 */
export type EventAction =
  | { op: 'modifyStat'; stat: StatKey; delta: number }
  | { op: 'setFlag'; flag: string; value: boolean | number | string }
  | { op: 'loseAction'; amount: number }
  | { op: 'freezeProject'; turns: number }
  | { op: 'regressProject'; amount: number }
  | { op: 'downgradeAuthor' }
  | { op: 'grantReputation'; delta: number }

/** 随机事件定义 */
export interface RandomEventDef {
  id: string
  /** 通过全局事件概率后，在合格事件池中的选择权重 */
  weight?: number
  /** 仅触发一次 */
  once?: boolean
  trigger: EventTrigger
  actions: EventAction[]
  /** 事件剧情场景 id(可空=直接执行动作) */
  sceneId?: string
}

export interface GameStateData {
  stage: StageId
  sceneId: string
  /** 当前场景节点下标 */
  sceneIndex: number
  stats: StatValue
  flags: Record<string, boolean | number | string>
  /** 已触发的小结局,value 为下一阶段 */
  miniEndings: Record<string, string>
  finalEndingId?: string
  /** 当前模式 */
  phase: GamePhase
  /** 阶段内季度序号(从 1 起) */
  quarter: number
  /** 本季度剩余行动点 */
  actionsLeft: number
  /** 每季度行动点上限 */
  actionPoints: number
  /** 进行中的课题 */
  projects: ProjectState[]
  /** 已发表成果 */
  papers: PaperRecord[]
  /** 已触发过的 once 事件 */
  eventHistory: string[]
  /** 最近触发随机事件的阶段内季度 */
  eventTriggeredQuarter: number | null
  /** 事件场景结束后待应用的动作 */
  pendingEventActions: EventAction[] | null
  /** 组会结束后待播放的季度剧情 */
  pendingQuarterStory: string | null
}
