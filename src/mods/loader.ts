import type { GameData } from '../engine/types'

export interface ModManifest {
  id: string
  name: string
  version: string
  requires?: string
  /** 覆盖的内置数据范围,缺省表示全量 */
  replaces?: ('scenes' | 'projects' | 'events' | 'characters' | 'stages' | 'miniEndings' | 'endings')[]
}

export interface ModContent {
  manifest: ModManifest
  data: Partial<GameData>
}

/** 扫描 public/mods 下所有已注册的 mod(由 registry.json 描述,浏览器无法枚举目录) */
export async function loadMods(base: GameData): Promise<GameData> {
  const merged: GameData = structuredClone(base)

  let registry: string[] = []
  try {
    const res = await fetch('mods/registry.json', { cache: 'no-store' })
    if (res.ok) {
      const body = (await res.json()) as { mods?: string[] }
      registry = body.mods ?? []
    }
  } catch {
    // 无 mod 注册表,跳过
  }

  for (const dir of registry) {
    try {
      const mod = await fetchMod(`${dir}`)
      if (!mod) continue
      if (!mod.manifest.id) {
        console.warn(`[mods] ${dir} 缺少 manifest.id,已跳过`)
        continue
      }
      applyMod(merged, mod)
      console.info(`[mods] 已加载 ${mod.manifest.name} v${mod.manifest.version}`)
    } catch (e) {
      console.warn(`[mods] 加载 ${dir} 失败:`, e)
    }
  }

  return merged
}

async function fetchMod(dir: string): Promise<ModContent | null> {
  const manifestRes = await fetch(`mods/${dir}/manifest.json`, { cache: 'no-store' })
  if (!manifestRes.ok) return null
  const manifest = (await manifestRes.json()) as ModManifest

  const dataRes = await fetch(`mods/${dir}/content.json`, { cache: 'no-store' })
  if (!dataRes.ok) {
    console.warn(`[mods] ${dir} 缺少 content.json,已跳过`)
    return null
  }
  const data = (await dataRes.json()) as Partial<GameData>
  return { manifest, data }
}

/** 合并规则:同 id 覆盖内置内容,新 id 追加 */
function applyMod(target: GameData, mod: ModContent): void {
  const d = mod.data
  const sections = [
    'characters',
    'scenes',
    'projects',
    'events',
    'miniEndings',
    'endings'
  ] as const
  for (const section of sections) {
    if (d[section]) {
      Object.assign(target[section], d[section])
    }
  }
  if (d.stages) {
    Object.assign(target.stages, d.stages)
  }
}
