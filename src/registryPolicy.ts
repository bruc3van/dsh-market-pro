export const OFFICIAL_NPM_REGISTRY = 'https://registry.npmjs.org/'
export const NPMMIRROR_REGISTRY = 'https://registry.npmmirror.com/'

const MAX_REGISTRY_URL_LENGTH = 512

export interface RegistryPolicySnapshot {
  readonly registry: string | null
  readonly fallbackRegistries: readonly string[]
  readonly resolved: string | null
}

export function normalizePublicRegistryUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (trimmed === '') return null
  try {
    const parsed = new URL(trimmed)
    if (
      (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')
      || parsed.host === ''
      || parsed.username !== ''
      || parsed.password !== ''
    ) {
      return null
    }
    if (!parsed.pathname.endsWith('/')) parsed.pathname += '/'
    const normalized = parsed.href
    return normalized.length <= MAX_REGISTRY_URL_LENGTH ? normalized : null
  } catch {
    return null
  }
}

export function isPublicNpmRegistryUrl(url: string | null | undefined): boolean {
  const normalized = normalizePublicRegistryUrl(url)
  return normalized === OFFICIAL_NPM_REGISTRY || normalized === NPMMIRROR_REGISTRY
}

export function canUsePublicNpmmirrorFastPath(
  registries: RegistryPolicySnapshot | null | undefined,
): 'npmmirror' | 'race' | 'none' {
  if (!registries) return 'none'
  if (registries.registry !== null) return 'none'
  const resolved = normalizePublicRegistryUrl(registries.resolved)
  if (resolved !== OFFICIAL_NPM_REGISTRY && resolved !== NPMMIRROR_REGISTRY) {
    return 'none'
  }
  const fallbacks = registries.fallbackRegistries
    .map(normalizePublicRegistryUrl)
    .filter((entry): entry is string => entry !== null)
  if (!fallbacks.includes(NPMMIRROR_REGISTRY)) return 'none'
  if (resolved === NPMMIRROR_REGISTRY) return 'npmmirror'
  return 'race'
}

export function resolvePublicAlternateRegistry(options: {
  readonly hostRegistries: RegistryPolicySnapshot | null | undefined
  readonly hasHostRegistriesApi: boolean
  readonly usedRegistry: string | null | undefined
  readonly triedRegistries?: readonly (string | null)[]
}): string | null {
  let allowed: Set<string>
  let resolvedDefaultUrl: string | null
  if (options.hasHostRegistriesApi) {
    if (!options.hostRegistries) return null
    const primary = options.hostRegistries.registry !== null
      ? normalizePublicRegistryUrl(options.hostRegistries.registry)
      : normalizePublicRegistryUrl(options.hostRegistries.resolved)
    if (primary !== OFFICIAL_NPM_REGISTRY && primary !== NPMMIRROR_REGISTRY) {
      return null
    }
    allowed = new Set<string>([primary])
    for (const entry of options.hostRegistries.fallbackRegistries) {
      const normalized = normalizePublicRegistryUrl(entry)
      if (normalized === OFFICIAL_NPM_REGISTRY || normalized === NPMMIRROR_REGISTRY) {
        allowed.add(normalized)
      }
    }
    if (allowed.size < 2) return null
    resolvedDefaultUrl = normalizePublicRegistryUrl(options.hostRegistries.resolved) ?? primary
  } else {
    allowed = new Set<string>([OFFICIAL_NPM_REGISTRY, NPMMIRROR_REGISTRY])
    resolvedDefaultUrl = null
  }

  let usedUrl: string | null = null
  if (typeof options.usedRegistry === 'string' && options.usedRegistry.trim() !== '') {
    const normalized = normalizePublicRegistryUrl(options.usedRegistry)
    if (normalized === null || !allowed.has(normalized)) return null
    usedUrl = normalized
  } else {
    const triedStrings = (options.triedRegistries ?? [])
      .filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== '')
    const lastTried = triedStrings.at(-1)
    if (lastTried !== undefined) {
      const normalized = normalizePublicRegistryUrl(lastTried)
      if (normalized === null || !allowed.has(normalized)) return null
      usedUrl = normalized
    } else if (resolvedDefaultUrl !== null && allowed.has(resolvedDefaultUrl)) {
      usedUrl = resolvedDefaultUrl
    }
  }
  if (usedUrl === null || !allowed.has(usedUrl)) return null

  const alternate = usedUrl === NPMMIRROR_REGISTRY ? OFFICIAL_NPM_REGISTRY : NPMMIRROR_REGISTRY
  if (!allowed.has(alternate)) return null

  const triedSet = new Set<string>()
  for (const entry of [options.usedRegistry, ...(options.triedRegistries ?? [])]) {
    if (entry === null) {
      if (resolvedDefaultUrl !== null) triedSet.add(resolvedDefaultUrl)
      continue
    }
    if (typeof entry === 'string' && entry.trim() !== '') {
      const normalized = normalizePublicRegistryUrl(entry)
      if (normalized !== null) triedSet.add(normalized)
    }
  }
  if (triedSet.has(alternate)) return null
  return alternate
}
