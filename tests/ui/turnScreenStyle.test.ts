import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = readFileSync(new URL('../../src/ui/TurnScreen.vue', import.meta.url), 'utf8')

describe('TurnScreen responsive action accessibility', () => {
  it('makes the main turn content vertically scrollable at every viewport width', () => {
    const baseTurnMainRule = source.match(/\.turn-main\s*\{([^}]*)\}/)?.[1]

    expect(baseTurnMainRule).toContain('overflow-y: auto')
  })

  it('keeps compact action grids usable at narrow breakpoints', () => {
    expect(source).toMatch(
      /@media \(max-width: 600px\)[\s\S]*?\.action-panel\s*\{\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/
    )
    expect(source).toMatch(
      /@media \(max-width: 380px\)[\s\S]*?\.action-panel\s*\{\s*grid-template-columns: 1fr/
    )
  })
})
