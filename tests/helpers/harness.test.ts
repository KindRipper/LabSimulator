import { describe, expect, it } from 'vitest'
import { installLocalStorage, sequenceRng } from './gameTestContext'

describe('game test context', () => {
  it('provides deterministic storage and random values', () => {
    const storage = installLocalStorage()
    localStorage.setItem('x', '1')
    expect(storage.get('x')).toBe('1')
    expect(sequenceRng([0.1, 0.9])()).toBe(0.1)
  })
})
