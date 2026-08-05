import { createPinia, setActivePinia } from 'pinia'
import type { useGameStore } from '../../src/stores/game'

export function installLocalStorage(): Map<string, string> {
  const values = new Map<string, string>()
  const storage: Storage = {
    get length() {
      return values.size
    },
    clear() {
      values.clear()
    },
    getItem(key: string) {
      return values.get(key) ?? null
    },
    key(index: number) {
      return Array.from(values.keys())[index] ?? null
    },
    removeItem(key: string) {
      values.delete(key)
    },
    setItem(key: string, value: string) {
      values.set(key, String(value))
    }
  }

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: storage
  })
  setActivePinia(createPinia())
  return values
}

export function sequenceRng(values: number[], fallback = 0.99): () => number {
  let index = 0
  return () => values[index++] ?? fallback
}

export function playUntilStable(
  store: ReturnType<typeof useGameStore>,
  limit = 100
): 'turn' | 'ending' {
  for (let guard = 0; guard < limit; guard++) {
    if (store.ended) return 'ending'
    if (store.stateData.phase === 'turn') return 'turn'

    if (store.currentLine) {
      store.next()
      continue
    }

    const choice = store.currentChoices?.[0]
    if (choice) store.select(choice)
  }

  throw new Error(`game did not stabilize within ${limit} steps`)
}
