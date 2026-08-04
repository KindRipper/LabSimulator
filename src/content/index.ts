import type { GameData } from '../engine/types'
import { characters } from './characters'
import { stages } from './stages'
import { scenes } from './scenes'
import { miniEndings, endings } from './endings'

/**
 * 汇总全部内容。后续由 mod loader 负责合并
 * 内置内容之上的用户 Mod(同 id 覆盖、新 id 追加)。
 */
export function getContent(): GameData {
  return {
    characters,
    stages,
    scenes,
    miniEndings,
    endings
  }
}
