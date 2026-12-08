/** Shared update-candidate selection rules for client UI, background probes, and AI tools. */

/** Return true when a semver string carries a prerelease suffix (ignoring build metadata). */
export function isPrereleaseVersion(version: string): boolean {
  return version.trim().split('+')[0]!.includes('-')
}

export interface UpdateChoiceCandidate {
  readonly version: string
  readonly prerelease: boolean
  readonly deprecated?: string
  readonly blocked?: string
}

/** Pick the default recommended choice from UI update choices. */
export function pickDefaultUpdateChoice<T extends UpdateChoiceCandidate>(
  choices: readonly T[],
  includePrerelease = false,
): T | undefined {
  return choices.find(
    version => !version.blocked && version.deprecated === undefined && (includePrerelease || !version.prerelease),
  )
}

export interface RegistryVersionCandidate {
  readonly version: string
  readonly prerelease: boolean
  readonly deprecated?: string
  readonly bundle: boolean
  readonly incompatible?: unknown
}

/** Pick the newest compatible, non-deprecated bundle release from a registry version list. */
export function pickRegistryUpdateCandidate<T extends RegistryVersionCandidate>(
  versions: readonly T[],
  includePrerelease = false,
): T | undefined {
  return versions.find(
    version => version.bundle
      && version.incompatible === undefined
      && version.deprecated === undefined
      && (includePrerelease || !version.prerelease),
  )
}

export interface GitVersionCandidate {
  readonly version: string
  readonly update: boolean
  readonly compatibility: {
    readonly compatible: boolean
    readonly exempted?: boolean
  }
}

/** Return true when a Git index version is an eligible, compatible update target. */
export function isCompatibleGitUpdateVersion(version: GitVersionCandidate): boolean {
  return version.update && (version.compatibility.compatible || version.compatibility.exempted === true)
}

/** Pick the newest eligible, compatible release from a Git subscription version list. */
export function pickGitUpdateCandidate<T extends GitVersionCandidate>(
  versions: readonly T[],
  includePrerelease = false,
): T | undefined {
  return versions.find(
    version => isCompatibleGitUpdateVersion(version) && (includePrerelease || !isPrereleaseVersion(version.version)),
  )
}
