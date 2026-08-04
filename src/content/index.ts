import type { GameData } from '../engine/types'
import { loadMods } from '../mods/loader'
import { validateContent } from '../mods/validation'
import { characters } from './characters'
import { stages } from './stages'
import { scenes } from './scenes'
import { careerScenes } from './scenes_career'
import { careerScenes2 } from './scenes_career2'
import { miniEndings, endings } from './endings'
import { projects } from './projects'
import { events } from './events'

let loaded: GameData | null = null

function buildBaseContent(): GameData {
  return {
    characters,
    stages,
    scenes: { ...scenes, ...careerScenes, ...careerScenes2 },
    miniEndings,
    endings,
    projects,
    events
  }
}

/** 加载内置内容并合并 Mod(异步,应用启动时调用一次) */
export async function loadContent(): Promise<GameData> {
  const base = buildBaseContent()
  loaded = await loadMods(base)
  validateContent(loaded)
  return loaded
}

export function getContent(): GameData {
  if (!loaded) {
    throw new Error('[content] 内容尚未加载,请先调用 loadContent()')
  }
  return loaded
}
