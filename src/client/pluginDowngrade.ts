/** Client-side npm plugin version-history & downgrade controller via official Host pluginManager. */
import type {
  BundleInfo,
  ChangeResult,
  PluginInstallRequestId,
  PluginUpdateResult,
  Registry,
} from '@deepseek-ai/dsh-api-remotes/client'
import {
  compareSemverStrings,
  formatRequirementsText,
  isValidSemver,
  type CompatibilityDirection,
} from '../compatibility.ts'
import type { RecentNpmVersion, RecentNpmVersionsResult } from '../contract.ts'
import { selectionWasRestored } from '../pluginUpdateRecovery.ts'
import { pickDefaultUpdateChoice } from '../updateCandidate.ts'
import { createInstallRequestId } from './installRequestId.ts'
import type { SelectionRestore } from '../pluginUpdateRecovery.ts'

type Reply<T> = { ok: true; value: T } | { ok: false; error: { message: string } }

export interface DowngradeHost {
  listBundles(names?: string[]): Promise<Reply<readonly (Pick<BundleInfo, 'name' | 'version' | 'installed' | 'official' | 'availability' | 'source' | 'update' | 'readOnlyReason' | 'removable'> & Partial<Pick<BundleInfo, 'enabled'>> & { readonly updatable?: boolean })[]>>
  removeBundle(name: string): Promise<Reply<ChangeResult>>
  installBundle(spec: string, options?: {
    enabled?: boolean
    saveExact?: boolean
    requestId?: PluginInstallRequestId
    registry?: Registry
    expected?: { readonly name: string; readonly version: string }
  }): Promise<Reply<ChangeResult>>
  waitForInstall?(requestId: PluginInstallRequestId): Promise<Reply<ChangeResult | null>>
  setBundleEnabled?(name: string, enabled: boolean): Promise<Reply<{ readonly application: string }>>
}

export interface DowngradeChoice {
  readonly version: string
  readonly publishedAt?: string
  readonly tags: readonly string[]
  readonly prerelease: boolean
  readonly deprecated?: string
  readonly bundle: boolean
  readonly relation: RecentNpmVersion['relation']
  readonly blocked?: string
  readonly blockedKind?: CompatibilityDirection
  readonly selectable: boolean
}

interface PendingInstall {
  readonly packageName: string
  readonly to: string
  readonly requestId: PluginInstallRequestId
  readonly from: string
  readonly wasEnabled: boolean
  readonly removedFirst: boolean
  readonly failedInstall?: ChangeResult
}

export interface DowngradeState {
  readonly pending?: PendingInstall
  readonly phase: 'idle' | 'loading' | 'ready' | 'downgrading' | 'done' | 'error' | 'unknown'
  readonly packageName: string
  readonly installed: string
  readonly registry: string
  readonly isSelf: boolean
  readonly choices: readonly DowngradeChoice[]
  readonly selected: string
  readonly totalVersions: number
  readonly problem?: 'not-downgradable' | 'not-npm' | 'not-found' | 'network' | 'unknown'
  readonly message: string
  readonly step?: 'checking' | 'removing' | 'installing' | 'restoring'
  readonly result?: PluginUpdateResult
  readonly selectionRestore?: SelectionRestore
  readonly revision: number
}

const IDLE_DOWNGRADE_STATE: Omit<DowngradeState, 'revision'> = {
  phase: 'idle',
  pending: undefined,
  packageName: '',
  installed: '',
  registry: '',
  isSelf: false,
  choices: [],
  selected: '',
  totalVersions: 0,
  problem: undefined,
  message: '',
  step: undefined,
  result: undefined,
  selectionRestore: undefined,
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function toDowngradeChoices(versions: readonly RecentNpmVersion[], isSelf: boolean): DowngradeChoice[] {
  return versions.map((item) => {
    let blocked: string | undefined
    let blockedKind: CompatibilityDirection | undefined
    if (item.incompatible !== undefined) {
      blocked = formatRequirementsText(item.incompatible.requirements) || 'Incompatible with this DSH host.'
      blockedKind = item.incompatible.direction
    } else if (!item.bundle) {
      blocked = 'This version does not declare dsh.bundle.'
    }
    const selectable = !isSelf && item.relation === 'older' && item.bundle && blocked === undefined
    return {
      version: item.version,
      ...(item.publishedAt !== undefined ? { publishedAt: item.publishedAt } : {}),
      tags: item.tags,
      prerelease: item.prerelease,
      ...(item.deprecated !== undefined ? { deprecated: item.deprecated } : {}),
      bundle: item.bundle,
      relation: item.relation,
      ...(blocked !== undefined ? { blocked } : {}),
      ...(blockedKind !== undefined ? { blockedKind } : {}),
      selectable,
    }
  })
}

async function restoreSelectionIfDropped(
  api: DowngradeHost,
  packageName: string,
  wasEnabled: boolean,
): Promise<SelectionRestore | undefined> {
  if (!wasEnabled || typeof api.setBundleEnabled !== 'function') return undefined
  try {
    const listed = await api.listBundles([packageName])
    const current = listed.ok ? listed.value.find(item => item.name === packageName && item.installed) : undefined
    if (current?.enabled !== false) return undefined
    const restored = await api.setBundleEnabled(packageName, true)
    return restored.ok && selectionWasRestored(restored.value.application) ? 'restored' : 'failed'
  } catch {
    return 'failed'
  }
}

export function createPluginDowngrader(
  host: () => DowngradeHost | undefined,
  listRecentNpmVersions: (packageName: string, signal?: AbortSignal) => Promise<Reply<RecentNpmVersionsResult>>,
  getIncludePrerelease?: () => boolean,
) {
  let state: DowngradeState = { ...IDLE_DOWNGRADE_STATE, revision: 0 }
  let generation = 0
  let activeLookup: AbortController | undefined
  const listeners = new Set<() => void>()

  const set = (patch: Partial<DowngradeState>) => {
    state = { ...state, ...patch }
    for (const listener of listeners) listener()
  }

  const finishInstall = async (api: DowngradeHost, pending: PendingInstall, outcome: ChangeResult): Promise<void> => {
    const { packageName, from, to, wasEnabled, removedFirst, failedInstall } = pending
    const result = failedInstall ?? outcome
    let restore = failedInstall ? outcome : undefined
    if (!failedInstall && removedFirst && (result.application === 'failed' || result.application === 'cancelled')) {
      const requestId = createInstallRequestId() as PluginInstallRequestId
      const restoring = { ...pending, requestId, failedInstall: result }
      set({ step: 'restoring', pending: restoring })
      if (result.stage === 'enable') await api.removeBundle(packageName).catch(() => undefined)
      try {
        const reply = await api.installBundle(`${packageName}@${from}`, {
          requestId,
          saveExact: true,
          enabled: wasEnabled,
          expected: { name: packageName, version: from },
        })
        if (!reply.ok) throw new Error(reply.error.message)
        restore = reply.value
      } catch (error) {
        set({ message: errorMessage(error) })
        return recoverInstall(restoring)
      }
    }
    set({
      phase: 'done',
      step: undefined,
      pending: undefined,
      message: '',
      result: { from, to, step: 'install', result, ...(restore ? { restore } : {}) },
      revision: state.revision + 1,
    })
  }

  const recoverInstall = async (pending: PendingInstall) => {
    set({ phase: 'downgrading', step: 'checking', pending })
    try {
      const api = host()
      if (!api) throw new Error('The official plugin manager is unavailable.')
      const reply = await api.waitForInstall?.(pending.requestId)
      if (reply && !reply.ok) throw new Error(reply.error.message)
      if (reply?.value) return await finishInstall(api, pending, reply.value)

      // Only an explicit null rules out a running request. A missing API permits inspection only.
      const listed = await api.listBundles([pending.packageName])
      if (!listed.ok) throw new Error(listed.error.message)
      const current = listed.value.find(item => item.name === pending.packageName && item.installed)
      if (reply?.value !== null || !pending.removedFirst || current) {
        set({
          phase: 'unknown', step: undefined, pending: undefined,
          installed: current?.version ?? '', message: current ? '' : state.message, revision: state.revision + 1,
        })
        return
      }
      await finishInstall(api, pending, {
        changed: false,
        application: 'failed',
        stage: 'install',
        target: `${pending.packageName}@${pending.failedInstall ? pending.from : pending.to}`,
        error: { code: 'operation-error', diagnostic: state.message },
      })
    } catch (error) {
      set({ phase: 'unknown', step: undefined, message: errorMessage(error), revision: state.revision + 1 })
    }
  }

  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    async open(packageName: string, options?: { readonly self?: boolean }) {
      if (state.phase === 'downgrading' || state.pending) return
      activeLookup?.abort()
      const controller = typeof AbortController === 'function' ? new AbortController() : undefined
      activeLookup = controller
      const current = ++generation
      const isSelf = options?.self === true
      set({
        ...IDLE_DOWNGRADE_STATE,
        revision: state.revision,
        phase: 'loading',
        packageName,
        isSelf,
      })
      try {
        const reply = await listRecentNpmVersions(packageName, controller?.signal)
        if (current !== generation) return
        if (!reply.ok) {
          set({ phase: 'error', message: reply.error.message })
          return
        }
        const value = reply.value
        if (value.status === 'refused') {
          set({ phase: 'error', problem: value.problem, message: value.reason })
          return
        }
        const choices = toDowngradeChoices(value.versions, isSelf)
        const allowPrerelease = getIncludePrerelease?.() === true
        const selected = isSelf
          ? ''
          : (pickDefaultUpdateChoice(choices.filter(choice => choice.selectable), allowPrerelease)?.version ?? '')
        set({
          phase: 'ready',
          installed: value.installed,
          registry: value.registry,
          choices,
          selected,
          totalVersions: value.totalVersions,
        })
      } catch (error) {
        if (current === generation) {
          set({ phase: 'error', message: errorMessage(error) })
        }
      } finally {
        if (activeLookup === controller) activeLookup = undefined
      }
    },
    select(version: string) {
      if (state.phase === 'ready' && state.choices.some(choice => choice.version === version && choice.selectable)) {
        set({ selected: version })
      }
    },
    async confirm() {
      if (state.phase !== 'ready' || state.isSelf) return
      const choice = state.choices.find(item => item.version === state.selected && item.selectable)
      if (!choice) return
      const packageName = state.packageName
      const registry = state.registry
      set({ phase: 'downgrading', step: 'checking', message: '', result: undefined, selectionRestore: undefined })
      try {
        const api = host()
        if (!api?.listBundles || !api.removeBundle || !api.installBundle) {
          throw new Error('The official plugin manager is unavailable.')
        }
        const inventory = await api.listBundles([packageName])
        if (!inventory.ok) throw new Error(inventory.error.message)
        const bundle = inventory.value.find(item => item.name === packageName && item.installed)
        if (
          !bundle
          || bundle.availability !== 'profile'
          || bundle.official
          || bundle.removable === false
          || bundle.readOnlyReason !== undefined
          || (bundle.update !== 'registry' && bundle.updatable !== true)
        ) {
          throw new Error(`${packageName} cannot be downgraded by the official plugin manager.`)
        }
        const from = bundle.version ?? state.installed
        const cmp = isValidSemver(from) ? compareSemverStrings(choice.version, from) : null
        if (cmp === null || cmp >= 0) {
          throw new Error(`${choice.version} is not older than the installed ${from || 'version'}.`)
        }
        const wasEnabled = bundle.enabled !== false

        set({ step: 'removing', installed: '' })
        const removeReply = await api.removeBundle(packageName)
        if (!removeReply.ok) {
          const selectionRestore = await restoreSelectionIfDropped(api, packageName, wasEnabled)
          set({
            phase: 'unknown',
            step: undefined,
            message: removeReply.error.message,
            selectionRestore,
            revision: state.revision + 1,
          })
          return
        }

        let removedFirst = true
        if (removeReply.value.application === 'failed' || removeReply.value.application === 'cancelled') {
          if (removeReply.value.application === 'failed' && removeReply.value.error?.code === 'stop-profile') {
            removedFirst = false
          } else {
            const selectionRestore = await restoreSelectionIfDropped(api, packageName, wasEnabled)
            set({
              phase: 'done',
              step: undefined,
              result: {
                from,
                to: choice.version,
                step: 'remove',
                result: removeReply.value,
              },
              selectionRestore,
              revision: state.revision + 1,
            })
            return
          }
        }

        set({ step: 'installing' })
        const requestId = createInstallRequestId() as PluginInstallRequestId
        const pending: PendingInstall = {
          requestId,
          packageName,
          from,
          to: choice.version,
          wasEnabled,
          removedFirst,
        }
        let result: ChangeResult
        try {
          const reply = await api.installBundle(`${packageName}@${choice.version}`, {
            saveExact: true,
            enabled: wasEnabled,
            expected: { name: packageName, version: choice.version },
            ...(registry !== '' ? { registry } : {}),
            requestId,
          })
          if (!reply.ok) throw new Error(reply.error.message)
          result = reply.value
        } catch (error) {
          set({ message: errorMessage(error) })
          return await recoverInstall(pending)
        }
        await finishInstall(api, pending, result)
      } catch (error) {
        set({
          phase: 'unknown',
          step: undefined,
          message: errorMessage(error),
          revision: state.revision + 1,
        })
      }
    },
    async recover() {
      if (state.phase === 'unknown' && state.pending) await recoverInstall(state.pending)
    },
    close(options?: { readonly discardPending: true }) {
      if (state.phase === 'downgrading' || (state.pending && !options?.discardPending)) return
      activeLookup?.abort()
      activeLookup = undefined
      generation += 1
      set({ ...IDLE_DOWNGRADE_STATE, revision: state.revision })
    },
    dispose() {
      activeLookup?.abort()
      activeLookup = undefined
      generation += 1
      listeners.clear()
    },
  }
}

export type PluginDowngrader = ReturnType<typeof createPluginDowngrader>
