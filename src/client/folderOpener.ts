import type { Context } from '@deepseek-ai/cordis'
import { reflectRemote } from './pluginManager.ts'

type RemoteReply<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error?: { readonly code?: string; readonly message?: string } }

interface DesktopFilesFace {
  canOpen?(): Promise<RemoteReply<boolean>>
  open?(request: { readonly path: string }): Promise<RemoteReply<{ readonly opened: true }>>
}

interface SessionPathFace {
  canOpenWorkspacePath?(): Promise<RemoteReply<boolean>>
  openWorkspacePath?(request: { readonly path: string }): Promise<RemoteReply<{ readonly opened: true }>>
}

// DSH 0.4 moved native desktop path opening from `session` to `desktopFiles`;
// omitting `action` preserves direct directory opening.
export function createHostFolderOpener(ctx: Context): {
  canOpenFolder(): Promise<boolean>
  openFolder(path: string): Promise<void>
} {
  const canOpenFolder = async (): Promise<boolean> => {
    const desktop = reflectRemote<DesktopFilesFace>(ctx, 'desktopFiles')
    if (typeof desktop?.canOpen === 'function') {
      const result = await desktop.canOpen()
      return result.ok && result.value
    }
    const session = reflectRemote<SessionPathFace>(ctx, 'session')
    if (typeof session?.canOpenWorkspacePath === 'function') {
      const result = await session.canOpenWorkspacePath()
      return result.ok && result.value
    }
    return false
  }

  const openFolder = async (path: string): Promise<void> => {
    const desktop = reflectRemote<DesktopFilesFace>(ctx, 'desktopFiles')
    if (typeof desktop?.open === 'function') {
      const result = await desktop.open({ path })
      if (!result.ok) throw new Error(result.error?.message || 'failed to open path')
      return
    }
    const session = reflectRemote<SessionPathFace>(ctx, 'session')
    if (typeof session?.openWorkspacePath === 'function') {
      const result = await session.openWorkspacePath({ path })
      if (!result.ok) throw new Error(result.error?.message || 'failed to open path')
      return
    }
    throw new Error('the desktopFiles or session Remote is not mounted')
  }

  return { canOpenFolder, openFolder }
}
