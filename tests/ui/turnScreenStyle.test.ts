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

  it('wraps and compacts the turn header below 380px without hiding its controls', () => {
    const narrowRule = source.match(/@media \(max-width: 380px\)\s*\{([\s\S]*)\}\s*<\/style>/)?.[1]

    expect(narrowRule).toMatch(/\.turn-header\s*\{[^}]*flex-wrap:\s*wrap/)
    expect(narrowRule).toMatch(/\.turn-header\s*\{[^}]*padding:\s*10px 12px/)
    expect(narrowRule).toMatch(/\.th-actions\s*\{[^}]*margin-left:\s*0/)
    expect(narrowRule).toMatch(/\.turn-main\s*\{[^}]*inset:\s*104px 0 0 0/)
  })
})
