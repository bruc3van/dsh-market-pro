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
  listBundles(): Promise<Reply<readonly (Pick<BundleInfo, 'name' | 'version' | 'installed' | 'official' | 'availability' | 'source' | 'update' | 'readOnlyReason' | 'removable'> & Partial<Pick<BundleInfo, 'enabled'>> & { readonly updatable?: boolean })[]>>
  removeBundle(name: string): Promise<Reply<ChangeResult>>
  installBundle(spec: string, options?: {
    enabled?: boolean
    saveExact?: boolean
    requestId?: PluginInstallRequestId
    registry?: Registry
    expected?: { readonly name: string; readonly version: string }
  }): Promise<Reply<ChangeResult>>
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

export interface DowngradeState {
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
    const listed = await api.listBundles()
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

  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    async open(packageName: string, options?: { readonly self?: boolean }) {
      if (state.phase === 'downgrading') return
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
        const inventory = await api.listBundles()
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

        set({ step: 'removing' })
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
        const installReply = await api.installBundle(`${packageName}@${choice.version}`, {
          saveExact: true,
          enabled: wasEnabled,
          expected: { name: packageName, version: choice.version },
          ...(registry !== '' ? { registry } : {}),
          requestId,
        })
        if (!installReply.ok) {
          set({
            phase: 'unknown',
            step: undefined,
            message: installReply.error.message,
            revision: state.revision + 1,
          })
          return
        }

        const app = installReply.value.application
        if (app !== 'failed' && app !== 'cancelled') {
          set({
            phase: 'done',
            step: undefined,
            result: {
              from,
              to: choice.version,
              step: 'install',
              result: installReply.value,
            },
            revision: state.revision + 1,
          })
          return
        }

        if (removedFirst) {
          set({ step: 'restoring' })
          if (installReply.value.stage === 'enable') {
            await api.removeBundle(packageName).catch(() => undefined)
          }
          const restoreSpec = `${packageName}@${from}`
          let restore: ChangeResult
          try {
            const restoreReply = await api.installBundle(restoreSpec, {
              saveExact: true,
              enabled: wasEnabled,
              expected: { name: packageName, version: from },
              ...(registry !== '' ? { registry } : {}),
            })
            restore = restoreReply.ok
              ? restoreReply.value
              : {
                  changed: false,
                  application: 'failed',
                  stage: 'install',
                  target: restoreSpec,
                  error: { code: 'operation-error', diagnostic: restoreReply.error.message },
                }
          } catch (restoreError) {
            restore = {
              changed: false,
              application: 'failed',
              stage: 'install',
              target: restoreSpec,
              error: { code: 'operation-error', diagnostic: errorMessage(restoreError) },
            }
          }
          set({
            phase: 'done',
            step: undefined,
            result: {
              from,
              to: choice.version,
              step: 'install',
              result: installReply.value,
              restore,
            },
            revision: state.revision + 1,
          })
          return
        }

        set({
          phase: 'done',
          step: undefined,
          result: {
            from,
            to: choice.version,
            step: 'install',
            result: installReply.value,
          },
          revision: state.revision + 1,
        })
      } catch (error) {
        set({
          phase: 'unknown',
          step: undefined,
          message: errorMessage(error),
          revision: state.revision + 1,
        })
      }
    },
    close() {
      if (state.phase === 'downgrading') return
      activeLookup?.abort()
      activeLookup = undefined
      generation += 1
      set({ ...IDLE_DOWNGRADE_STATE, revision: state.revision })
    },
  }
}

export type PluginDowngrader = ReturnType<typeof createPluginDowngrader>
