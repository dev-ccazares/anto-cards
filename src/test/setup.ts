
/**
 * Minimal localStorage implementation for Node-based unit tests. The real app
 * always runs in a browser, so this only provides the small surface used by
 * the identity helpers.
 */
class MemoryStorage implements Storage {
  private readonly data = new Map<string, string>()

  get length(): number {
    return this.data.size
  }

  clear(): void {
    this.data.clear()
  }

  getItem(key: string): string | null {
    return this.data.get(key) ?? null
  }

  key(index: number): string | null {
    return Array.from(this.data.keys())[index] ?? null
  }

  removeItem(key: string): void {
    this.data.delete(key)
  }

  setItem(key: string, value: string): void {
    this.data.set(key, String(value))
  }
}

const storage = new MemoryStorage()

Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: {
    localStorage: storage,
    location: {
      href: 'https://antomarket.test/',
      search: '',
      pathname: '/',
      hash: '',
    },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  },
})

export { storage }
