/**
 * Client-side on-demand cache for curated MCP and Agent Skills catalogs.
 *
 * Keeps the 500-item MCP and 500-item Skills datasets (~905 KB minified) out
 * of the browser bundle; they are fetched once from the Host Remote on first
 * visit and cached in memory for the session.
 */
import { mcpIdentityKey, type FeaturedMcpServer } from '../mcpFeaturedLogic.ts'
import type { FeaturedSkill } from '../skillsFeaturedLogic.ts'

export interface FeaturedMcpStoreSnapshot {
  readonly status: 'idle' | 'loading' | 'ready' | 'error'
  readonly items: readonly FeaturedMcpServer[]
  readonly byId: ReadonlyMap<string, FeaturedMcpServer>
  readonly byIdentity: ReadonlyMap<string, FeaturedMcpServer>
  readonly idByIdentity: ReadonlyMap<string, string>
}

export interface FeaturedSkillsStoreSnapshot {
  readonly status: 'idle' | 'loading' | 'ready' | 'error'
  readonly items: readonly FeaturedSkill[]
  readonly ownerAvatarIds: Readonly<Record<string, string>>
  readonly byId: ReadonlyMap<string, FeaturedSkill>
}

const EMPTY_MCP_SNAPSHOT: FeaturedMcpStoreSnapshot = {
  status: 'idle',
  items: [],
  byId: new Map(),
  byIdentity: new Map(),
  idByIdentity: new Map(),
}

const EMPTY_SKILLS_SNAPSHOT: FeaturedSkillsStoreSnapshot = {
  status: 'idle',
  items: [],
  ownerAvatarIds: {},
  byId: new Map(),
}

let mcpSnapshot: FeaturedMcpStoreSnapshot = EMPTY_MCP_SNAPSHOT
let mcpLoader: (() => Promise<readonly FeaturedMcpServer[]>) | null = null
let mcpFlight: Promise<void> | null = null
let mcpGeneration = 0
const mcpListeners = new Set<() => void>()

let skillsSnapshot: FeaturedSkillsStoreSnapshot = EMPTY_SKILLS_SNAPSHOT
let skillsLoader: (() => Promise<{ readonly items: readonly FeaturedSkill[]; readonly ownerAvatarIds: Readonly<Record<string, string>> }>) | null = null
let skillsFlight: Promise<void> | null = null
let skillsGeneration = 0
const skillsListeners = new Set<() => void>()

function emit(listeners: ReadonlySet<() => void>): void {
  for (const listener of listeners) listener()
}

function buildMcpSnapshot(status: FeaturedMcpStoreSnapshot['status'], items: readonly FeaturedMcpServer[]): FeaturedMcpStoreSnapshot {
  const byId = new Map<string, FeaturedMcpServer>()
  const byIdentity = new Map<string, FeaturedMcpServer>()
  const idByIdentity = new Map<string, string>()
  for (const item of items) {
    byId.set(item.id.toLowerCase(), item)
    const key = mcpIdentityKey(item)
    if (key !== '') {
      if (!byIdentity.has(key)) byIdentity.set(key, item)
      if (!idByIdentity.has(key)) idByIdentity.set(key, item.id)
    }
  }
  return { status, items, byId, byIdentity, idByIdentity }
}

function buildSkillsSnapshot(
  status: FeaturedSkillsStoreSnapshot['status'],
  items: readonly FeaturedSkill[],
  ownerAvatarIds: Readonly<Record<string, string>>,
): FeaturedSkillsStoreSnapshot {
  const byId = new Map<string, FeaturedSkill>()
  for (const item of items) {
    byId.set(item.id.toLowerCase(), item)
  }
  return { status, items, ownerAvatarIds, byId }
}

export function setFeaturedMcpLoader(loader: (() => Promise<readonly FeaturedMcpServer[]>) | null): void {
  mcpLoader = loader
}

export function setFeaturedSkillsLoader(
  loader: (() => Promise<{ readonly items: readonly FeaturedSkill[]; readonly ownerAvatarIds: Readonly<Record<string, string>> }>) | null,
): void {
  skillsLoader = loader
}

export function seedFeaturedMcp(items: readonly FeaturedMcpServer[]): void {
  mcpGeneration += 1
  mcpFlight = null
  mcpSnapshot = buildMcpSnapshot('ready', items)
  emit(mcpListeners)
}

export function seedFeaturedSkills(
  items: readonly FeaturedSkill[],
  ownerAvatarIds: Readonly<Record<string, string>> = {},
): void {
  skillsGeneration += 1
  skillsFlight = null
  skillsSnapshot = buildSkillsSnapshot('ready', items, ownerAvatarIds)
  emit(skillsListeners)
}

export function getFeaturedMcpSnapshot(): FeaturedMcpStoreSnapshot {
  return mcpSnapshot
}

export function subscribeFeaturedMcp(listener: () => void): () => void {
  mcpListeners.add(listener)
  return () => { mcpListeners.delete(listener) }
}

export function ensureFeaturedMcpLoaded(): Promise<void> {
  if (mcpSnapshot.status === 'ready') return Promise.resolve()
  if (mcpFlight !== null) return mcpFlight
  if (mcpLoader === null) return Promise.resolve()
  const activeLoader = mcpLoader
  const gen = ++mcpGeneration
  mcpSnapshot = { ...mcpSnapshot, status: 'loading' }
  emit(mcpListeners)
  const pending = activeLoader().then(
    (items) => {
      if (gen !== mcpGeneration) return
      mcpSnapshot = buildMcpSnapshot('ready', items)
      emit(mcpListeners)
    },
    () => {
      if (gen !== mcpGeneration) return
      if (mcpSnapshot.status === 'loading') {
        mcpSnapshot = { ...mcpSnapshot, status: 'error' }
        emit(mcpListeners)
      }
    },
  ).finally(() => {
    if (mcpFlight === pending) mcpFlight = null
  })
  mcpFlight = pending
  return pending
}

export function getFeaturedSkillsSnapshot(): FeaturedSkillsStoreSnapshot {
  return skillsSnapshot
}

export function subscribeFeaturedSkills(listener: () => void): () => void {
  skillsListeners.add(listener)
  return () => { skillsListeners.delete(listener) }
}

export function ensureFeaturedSkillsLoaded(): Promise<void> {
  if (skillsSnapshot.status === 'ready') return Promise.resolve()
  if (skillsFlight !== null) return skillsFlight
  if (skillsLoader === null) return Promise.resolve()
  const activeLoader = skillsLoader
  const gen = ++skillsGeneration
  skillsSnapshot = { ...skillsSnapshot, status: 'loading' }
  emit(skillsListeners)
  const pending = activeLoader().then(
    ({ items, ownerAvatarIds }) => {
      if (gen !== skillsGeneration) return
      skillsSnapshot = buildSkillsSnapshot('ready', items, ownerAvatarIds)
      emit(skillsListeners)
    },
    () => {
      if (gen !== skillsGeneration) return
      if (skillsSnapshot.status === 'loading') {
        skillsSnapshot = { ...skillsSnapshot, status: 'error' }
        emit(skillsListeners)
      }
    },
  ).finally(() => {
    if (skillsFlight === pending) skillsFlight = null
  })
  skillsFlight = pending
  return pending
}

export function retryErroredFeaturedCatalogs(): void {
  if (mcpSnapshot.status === 'error') void ensureFeaturedMcpLoaded()
  if (skillsSnapshot.status === 'error') void ensureFeaturedSkillsLoaded()
}

export function restartPendingFeaturedCatalogs(): void {
  if (mcpSnapshot.status === 'loading' || mcpSnapshot.status === 'error') {
    mcpGeneration += 1
    mcpFlight = null
    void ensureFeaturedMcpLoaded()
  }
  if (skillsSnapshot.status === 'loading' || skillsSnapshot.status === 'error') {
    skillsGeneration += 1
    skillsFlight = null
    void ensureFeaturedSkillsLoaded()
  }
}
