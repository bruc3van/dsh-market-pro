import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import type {} from '@deepseek-ai/dsh-typert-registry/client'

export function getPluginManager(ctx: Context) {
  const manager = ctx.reflect.get('remote.pluginManager') as Context['remote']['pluginManager'] | undefined
  if (!manager?.listBundles) return undefined

  // The gateway enforces exact arity even for the optional filter added in DSH 0.3.
  const { listBundles } = manager
  const list: (options?: object) => ReturnType<typeof listBundles> = listBundles
  const acceptsOptions = ctx.typert.remotes.get('pluginManager/listBundles')?.parameters.length === 1
  return {
    filteredListing: acceptsOptions,
    listBundles: (names?: string[]) => acceptsOptions ? list(names ? { names } : {}) : list(),
    listVersions: manager.listVersions,
    updateBundle: manager.updateBundle,
    setBundleEnabled: manager.setBundleEnabled,
    removeBundle: manager.removeBundle,
    installBundle: manager.installBundle,
    waitForInstall: manager.waitForInstall,
  }
}
