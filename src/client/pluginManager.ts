import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import type {} from '@deepseek-ai/dsh-typert-registry/client'

const LIST_BUNDLES_COALESCE_MS = 500

interface ListBundlesCache {
  inFlight?: Promise<unknown>
  value?: unknown
  expiresAt: number
}

const listBundlesByManager = new WeakMap<object, ListBundlesCache>()

// Cordis 4.3 (DSH 0.4) registers associated remotes as `remote:<ns>`; keep `.` fallback for 0.2/0.3 hosts.
export function reflectRemote<T = unknown>(ctx: Context, namespace: string): T | undefined {
  const reflect = ctx.reflect as unknown as { get(name: string): unknown }
  return (reflect.get(`remote:${namespace}`) ?? reflect.get(`remote.${namespace}`)) as T | undefined
}

export function invalidatePluginManagerCache(ctx: Context): void {
  const manager = reflectRemote<object>(ctx, 'pluginManager')
  if (manager !== undefined) listBundlesByManager.delete(manager)
}

function invalidateListBundlesCache(manager: object): void {
  listBundlesByManager.delete(manager)
}

function wrapMutator<F extends ((...args: never[]) => unknown) | undefined>(manager: object, fn: F): F {
  if (typeof fn !== 'function') return fn
  return ((...args: unknown[]) => {
    invalidateListBundlesCache(manager)
    return Promise.resolve((fn as (...a: unknown[]) => unknown).apply(manager, args)).finally(() => invalidateListBundlesCache(manager))
  }) as unknown as F
}

export function getPluginManager(ctx: Context) {
  const manager = reflectRemote<Context['remote']['pluginManager']>(ctx, 'pluginManager')
  if (!manager?.listBundles) return undefined

  // The gateway enforces exact arity even for the optional filter added in DSH 0.3.
  const { listBundles } = manager
  const list: (options?: object) => ReturnType<typeof listBundles> = listBundles
  const acceptsOptions = ctx.typert.remotes.get('pluginManager/listBundles')?.parameters.length === 1
  const readBundles = (names?: string[]) => {
    if (names !== undefined) {
      return acceptsOptions ? list({ names }) : list()
    }
    const now = Date.now()
    let entry = listBundlesByManager.get(manager)
    if (entry !== undefined) {
      if (entry.inFlight !== undefined) return entry.inFlight as ReturnType<typeof listBundles>
      if (entry.value !== undefined && entry.expiresAt > now) {
        return Promise.resolve(entry.value) as ReturnType<typeof listBundles>
      }
    } else {
      entry = { expiresAt: 0 }
      listBundlesByManager.set(manager, entry)
    }
    const pending = Promise.resolve(acceptsOptions ? list({}) : list()).then(
      (result) => {
        if (listBundlesByManager.get(manager) === entry) {
          entry.inFlight = undefined
          if ((result as { readonly ok?: boolean } | undefined)?.ok === true) {
            entry.value = result
            entry.expiresAt = Date.now() + LIST_BUNDLES_COALESCE_MS
          } else {
            entry.value = undefined
            entry.expiresAt = 0
          }
        }
        return result
      },
      (error) => {
        if (listBundlesByManager.get(manager) === entry) {
          entry.inFlight = undefined
          entry.value = undefined
          entry.expiresAt = 0
        }
        throw error
      },
    )
    entry.inFlight = pending
    return pending as ReturnType<typeof listBundles>
  }
  return {
    filteredListing: acceptsOptions,
    listBundles: readBundles,
    listVersions: manager.listVersions,
    updateBundle: wrapMutator(manager, manager.updateBundle),
    setBundleEnabled: wrapMutator(manager, manager.setBundleEnabled),
    removeBundle: wrapMutator(manager, manager.removeBundle),
    installBundle: wrapMutator(manager, manager.installBundle),
    waitForInstall: manager.waitForInstall,
  }
}
