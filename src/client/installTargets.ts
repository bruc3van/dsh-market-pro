import { packageNameFromInstallSpec, type InstallInfo } from '../installInfo.ts'

/** Source profiles do not change the destination: installation uses the current host. */
export function installChoices(targets: InstallInfo['targets']): InstallInfo['targets'] {
  const deduped = targets.filter((entry, i) => targets.findIndex(other => other.install === entry.install) === i)
  const npmTargets: InstallInfo['targets'] = []
  const otherTargets: InstallInfo['targets'] = []
  for (const entry of deduped) {
    if (packageNameFromInstallSpec(entry.install) !== '') npmTargets.push(entry)
    else otherTargets.push(entry)
  }
  return [...npmTargets, ...otherTargets]
}

/** Keep subpackage paths visible without making the full repository URL a control label. */
export function installLabel(spec: string): string {
  try {
    const url = new URL(spec.replace(/^git\+/, ''))
    const path = url.hash.match(/(?:#|&)path:\/?(.+)$/)?.[1]
    if (path) return path
    return url.pathname.replace(/^\//, '').replace(/\.git$/, '') + url.hash
  } catch { return spec }
}
