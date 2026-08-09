import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const imageComponents = [
  'src/ui/CharacterSprite.vue',
  'src/ui/DialogueBox.vue',
  'src/ui/EndingScreen.vue',
  'src/ui/GameStage.vue',
  'src/ui/TitleScreen.vue',
]

describe('image asset paths', () => {
  it('resolves public images through the configured Vite base path', () => {
    for (const componentPath of imageComponents) {
      const source = readFileSync(resolve(componentPath), 'utf8')
      expect(source, componentPath).not.toMatch(/['"`]\/assets\/images\//)
      expect(source, componentPath).toContain('assetUrl')
    }
  })
})
