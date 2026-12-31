export const REGISTRY_MEMORY_KEY = 'dsh-market-pro:install-registry:v1'
export const NPMMIRROR_REGISTRY = 'https://registry.npmmirror.com/'
export const OFFICIAL_NPM_REGISTRY = 'https://registry.npmjs.org/'

export interface StoredRegistryChoice {
  readonly kind: 'offered' | 'custom'
  readonly registry: string | null
}

export function readStoredRegistry(): StoredRegistryChoice | null {
  try {
    const raw = window.localStorage.getItem(REGISTRY_MEMORY_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object') return null
    const kind = (parsed as { kind?: unknown }).kind
    const registry = (parsed as { registry?: unknown }).registry
    if (kind === 'custom' && typeof registry === 'string') {
      return { kind: 'custom', registry }
    }
    if (kind === 'offered' && (registry === null || typeof registry === 'string')) {
      return { kind: 'offered', registry }
    }
  } catch {
    /* ignore storage errors */
  }
  return null
}

export function writeStoredRegistry(choice: StoredRegistryChoice): void {
  try {
    window.localStorage.setItem(REGISTRY_MEMORY_KEY, JSON.stringify(choice))
  } catch {
    /* ignore storage errors */
  }
}

export function isNpmmirrorRegistryUrl(registry: string | null | undefined): boolean {
  if (typeof registry !== 'string' || registry.trim() === '') return false
  try {
    return new URL(registry).hostname.toLowerCase() === 'registry.npmmirror.com'
  } catch {
    return registry.toLowerCase().includes('registry.npmmirror.com')
  }
}

export function resolveStoredRegistryRunOptions(): {
  readonly registry?: string | null
  readonly autoFallbackRegistry: boolean
} {
  const remembered = readStoredRegistry()
  if (remembered === null) return { autoFallbackRegistry: true }
  if (remembered.kind === 'custom') {
    const trimmed = typeof remembered.registry === 'string' ? remembered.registry.trim() : ''
    return trimmed !== ''
      ? { registry: trimmed, autoFallbackRegistry: false }
      : { autoFallbackRegistry: true }
  }
  if (remembered.registry === null) return { autoFallbackRegistry: true }
  const trimmed = remembered.registry.trim()
  return trimmed !== ''
    ? { registry: trimmed, autoFallbackRegistry: true }
    : { autoFallbackRegistry: true }
}
