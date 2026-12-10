/**
 * Root-owned featured skill installation controller.
 *
 * Keeps a curated skill download + extraction running across modal closes and
 * tab switches (instead of aborting on component unmount), only cancelling when
 * the user explicitly clicks Cancel.
 * @module dsh-market-pro/client/skillInstaller
 */
import type {
  FeaturedSkillInstallScope,
  InstallFeaturedSkillRequest,
  InstallFeaturedSkillResult,
} from '../contract.ts'
import type { FeaturedSkill } from '../skillsFeatured.ts'

export type SkillInstallPhase = 'idle' | 'installing' | 'done' | 'exists' | 'error'

export interface SkillInstallState {
  readonly phase: SkillInstallPhase
  readonly item: FeaturedSkill | null
  readonly scope: FeaturedSkillInstallScope
  readonly projectDir: string
  readonly result?: InstallFeaturedSkillResult
  readonly targetPath?: string
  readonly errorCode?: InstallFeaturedSkillResult['code']
  readonly message: string
  readonly cancelled: boolean
  readonly revision: number
}

export interface SkillInstallOutcome {
  readonly item: FeaturedSkill
  readonly status: 'done' | 'exists' | 'error' | 'cancelled'
  readonly result?: InstallFeaturedSkillResult
  readonly targetPath?: string
  readonly errorCode?: InstallFeaturedSkillResult['code']
  readonly message?: string
}

const IDLE_STATE: Omit<SkillInstallState, 'revision'> = {
  phase: 'idle',
  item: null,
  scope: 'user-dsh',
  projectDir: '',
  result: undefined,
  targetPath: undefined,
  errorCode: undefined,
  message: '',
  cancelled: false,
}

export interface SkillInstallerOptions {
  readonly onSettled?: (outcome: SkillInstallOutcome) => void
}

/** Shared featured-skill installer store surviving tab switches and backgrounding. */
export function createSkillInstaller(
  installFeaturedSkill: (request: InstallFeaturedSkillRequest, signal?: AbortSignal) => Promise<InstallFeaturedSkillResult>,
  options?: SkillInstallerOptions,
) {
  let state: SkillInstallState = { ...IDLE_STATE, revision: 0 }
  let activeAbort: AbortController | null = null
  const listeners = new Set<() => void>()

  const set = (patch: Partial<SkillInstallState>) => {
    state = { ...state, ...patch }
    for (const listener of [...listeners]) listener()
  }

  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    async start(
      item: FeaturedSkill,
      request: {
        readonly scope: FeaturedSkillInstallScope
        readonly projectDir?: string
        readonly overwrite?: boolean
      },
    ): Promise<void> {
      if (state.phase === 'installing' || activeAbort !== null) return
      const controller = new AbortController()
      activeAbort = controller
      const cleanProjectDir = request.scope === 'project-dsh' ? (request.projectDir?.trim() ?? '') : ''
      set({
        phase: 'installing',
        item,
        scope: request.scope,
        projectDir: cleanProjectDir,
        result: undefined,
        targetPath: undefined,
        errorCode: undefined,
        message: '',
        cancelled: false,
      })
      try {
        const result = await installFeaturedSkill({
          id: item.id,
          scope: request.scope,
          ...(request.scope === 'project-dsh' ? { projectDir: cleanProjectDir } : {}),
          ...(request.overwrite ? { overwrite: true } : {}),
        }, controller.signal)
        if (result.ok) {
          set({
            phase: 'done',
            result,
            targetPath: result.targetPath,
            errorCode: undefined,
            message: '',
            cancelled: false,
            revision: state.revision + 1,
          })
          options?.onSettled?.({ item, status: 'done', result, targetPath: result.targetPath })
        } else if (result.code === 'already-exists') {
          set({
            phase: 'exists',
            result,
            targetPath: result.targetPath,
            errorCode: result.code,
            message: '',
            cancelled: false,
          })
          options?.onSettled?.({ item, status: 'exists', result, targetPath: result.targetPath, errorCode: result.code })
        } else {
          const cancelled = controller.signal.aborted || result.code === 'cancelled'
          set({
            phase: 'error',
            result,
            errorCode: cancelled ? 'cancelled' : result.code,
            message: result.error,
            cancelled,
          })
          options?.onSettled?.({
            item,
            status: cancelled ? 'cancelled' : 'error',
            result,
            errorCode: cancelled ? 'cancelled' : result.code,
            message: result.error,
          })
        }
      } catch (error) {
        const cancelled = controller.signal.aborted
        const message = error instanceof Error ? error.message : String(error)
        set({
          phase: 'error',
          errorCode: cancelled ? 'cancelled' : 'write-failed',
          message,
          cancelled,
        })
        options?.onSettled?.({
          item,
          status: cancelled ? 'cancelled' : 'error',
          errorCode: cancelled ? 'cancelled' : 'write-failed',
          message,
        })
      } finally {
        if (activeAbort === controller) activeAbort = null
      }
    },
    cancel(): void {
      activeAbort?.abort()
    },
    reset(): void {
      if (state.phase === 'installing') return
      set({ ...IDLE_STATE })
    },
  }
}

export type SkillInstaller = ReturnType<typeof createSkillInstaller>
