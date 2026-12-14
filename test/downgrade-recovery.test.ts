import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { boot, getDshRuntimeVersion, initProfile, readProfilePatches } from '@deepseek-ai/dsh-app-boot'
import { Context } from '@deepseek-ai/cordis'
import { apply as installRegistry } from '@deepseek-ai/dsh-typert-registry/client'
import { apply as installGateway } from '@deepseek-ai/dsh-api-gateway/client'
import pluginManagerRemote from '@deepseek-ai/dsh-plugin-manager/remote'
import { createPluginUpdater } from '../src/client/pluginUpdates.ts'
import { getPluginManager } from '../src/client/pluginManager.ts'
import PluginManager from '@deepseek-ai/dsh-plugin-manager'
import { createPluginDowngrader, type DowngradeHost } from '../src/client/pluginDowngrade.ts'
import { listRecentNpmVersionsOnHost } from '../src/npmVersions.ts'
import { compareSemverStrings } from '../src/compatibility.ts'

test('downgrade recovery reconciles lost replies with the running DSH manager and profile', async t => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-downgrade-')))
  const dir = join(home, 'profile')
  const pkg = join(home, 'package')
  const name = 'dsh-downgrade-fixture'
  const versions: Record<string, unknown> = {}
  const archives = new Map<string, Buffer>()
  const server = createServer((req, res) => {
    if (req.url === '/' + name) return res.end(JSON.stringify({ name, 'dist-tags': { latest: '2.0.0' }, versions }))
    const archive = archives.get(req.url ?? '')
    if (archive) return res.end(archive)
    res.writeHead(404).end()
  })
  t.after(async () => {
    server.close()
    await rm(home, { recursive: true, force: true })
  })
  await new Promise<void>((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const registry = `http://127.0.0.1:${address.port}`
  await mkdir(pkg)
  await writeFile(join(pkg, 'cordis.patch.yml'), '[]')
  for (const version of ['1.0.0', '1.1.0', '2.0.0']) {
    const meta = { name, version, dsh: { bundle: { patch: 'cordis.patch.yml' } } }
    // The broken release advertises a bundle but omits it from the actual tarball.
    await writeFile(join(pkg, 'package.json'), JSON.stringify(version === '1.1.0' ? { name, version } : meta))
    const archive = execFileSync('tar', ['-czf', '-', 'package'], { cwd: home })
    const path = `/${name}/-/${name}-${version}.tgz`
    archives.set(path, archive)
    versions[version] = { ...meta, dist: { tarball: registry + path, shasum: createHash('sha1').update(archive).digest('hex') } }
  }
  await writeFile(join(home, 'package.json'), '{"name":"fixture"}')
  initProfile(dir, [])
  const config = join(dir, 'cordis.yml')
  await writeFile(config, JSON.stringify([{ id: 'manager', name: 'cordis:manager', config: { registry, fallbackRegistries: [] } }]))
  const profile = {
    name: 'test', startedBundles: [], dir, patchPath: join(dir, 'cordis.patch.yml'),
    installAnchor: join(home, 'package.json'), cwd: home, home, overlays: [], overlayPaths: [],
  }
  const ctx = await boot('test', config, readProfilePatches('test', profile), ctx => {
    ctx.provide('profileContext', profile)
    ctx.loader.builtins.manager = PluginManager
  })
  try {
    await ctx.loader.await()
    const manager = ctx.get('pluginManager')
    const installed = await manager.installBundle(name + '@2.0.0', { enabled: false, registry, saveExact: true })
    assert.notEqual(installed.application, 'failed', installed.error?.diagnostic)
    const inventory = async () => (await manager.listBundles()).find(b => b.name === name && b.installed)
    const ok = <T>(value: T) => ({ ok: true as const, value })
    const client = new Context()
    t.after(() => client.fiber.dispose())
    installRegistry(client)
    client.provide('connection', {
      interactions: 'none',
      rpc: {
        async *open() { throw new Error('Unexpected stream') },
        async call(path: string, endpoint: string, { args }: { args: { options?: object } }) {
          assert.equal(path, '/api')
          assert.equal(endpoint, 'pluginManager/listBundles')
          return ok(await manager.listBundles(...Object.values(args)))
        },
      },
    })
    installGateway(client)
    await client.remote.$mount(pluginManagerRemote)
    const remote = getPluginManager(client)
    assert.ok(remote)
    const listed = await remote.listBundles()
    assert.ok(listed.ok, JSON.stringify(listed))
    assert.ok(listed.value.some(bundle => bundle.name === name && bundle.installed))

    const connection = new AbortController()
    connection.abort()
    let disconnected = true
    let disconnectOnRestore = true
    let loseCompletedReply = false
    const api: DowngradeHost = {
      listBundles: remote.listBundles,
      removeBundle: async target => ok(await manager.removeBundle(target)),
      waitForInstall: async id => {
        if (disconnected) connection.signal.throwIfAborted()
        return ok(await manager.waitForInstall(id))
      },
      installBundle: async (spec, options) => {
        if (disconnected) connection.signal.throwIfAborted()
        const operation = manager.installBundle(spec, options)
        if (disconnectOnRestore && spec === name + '@2.0.0') {
          disconnected = true
          disconnectOnRestore = false
        }
        if (loseCompletedReply) await operation
        return { ok: false, error: { message: 'Reply lost after delivery' } }
      },
    }
    const controller = createPluginDowngrader(() => api, async packageName =>
      ok(await listRecentNpmVersionsOnHost({ packageName, pluginManager: () => manager })))
    await controller.open(name)
    await controller.confirm()
    const pending = controller.getSnapshot().pending
    assert.equal(pending?.packageName, name)
    assert.equal(pending?.to, '1.1.0')
    assert.equal(await inventory(), undefined)
    controller.close()
    await controller.open('other-plugin')
    assert.equal(controller.getSnapshot().pending, pending)
    disconnected = false
    await controller.recover()
    const restoring = controller.getSnapshot().pending
    assert.equal(controller.getSnapshot().phase, 'unknown')
    assert.equal(restoring?.failedInstall?.application, 'failed')
    assert.ok(restoring?.requestId && restoring.requestId !== pending.requestId)
    controller.close()
    assert.equal(controller.getSnapshot().pending, restoring)
    disconnected = false
    await controller.recover()
    assert.equal(controller.getSnapshot().phase, 'done')
    assert.equal(controller.getSnapshot().result?.result.application, 'failed')
    assert.ok(controller.getSnapshot().result?.restore)
    assert.equal(controller.getSnapshot().pending, undefined)
    assert.equal((await inventory())?.version, '2.0.0')
    assert.equal((await inventory())?.enabled, false)

    await controller.open(name)
    await controller.confirm()
    const failed = controller.getSnapshot().result
    assert.equal(failed?.result.application, 'failed')
    assert.ok(failed?.restore)
    assert.equal((await inventory())?.version, '2.0.0')

    disconnected = true
    await controller.open(name)
    await controller.confirm()
    assert.ok(controller.getSnapshot().pending)
    controller.close({ discardPending: true })
    assert.equal(controller.getSnapshot().phase, 'idle')
    assert.equal(controller.getSnapshot().pending, undefined)
    await manager.installBundle(name + '@2.0.0', { enabled: false, registry, saveExact: true })

    const { waitForInstall, ...legacy } = api
    const oldClient = createPluginDowngrader(() => legacy, async packageName =>
      ok(await listRecentNpmVersionsOnHost({ packageName, pluginManager: () => manager })))
    await oldClient.open(name)
    await oldClient.confirm()
    assert.equal(oldClient.getSnapshot().phase, 'unknown')
    assert.equal(oldClient.getSnapshot().pending, undefined)
    assert.equal(oldClient.getSnapshot().installed, '')
    assert.ok(oldClient.getSnapshot().message)
    assert.equal(await inventory(), undefined)
    await manager.installBundle(name + '@2.0.0', { enabled: false, registry, saveExact: true })

    disconnected = false
    await controller.open(name)
    controller.select('1.0.0')
    await controller.confirm()
    const success = controller.getSnapshot().result
    assert.ok(success && ['applied', 'restart-required'].includes(success.result.application))
    assert.equal(success.restore, undefined)
    assert.equal((await inventory())?.version, '1.0.0')

    await manager.installBundle(name + '@2.0.0', { enabled: false, registry, saveExact: true })
    loseCompletedReply = true
    await controller.open(name)
    controller.select('1.0.0')
    await controller.confirm()
    const observed = controller.getSnapshot()
    assert.equal(observed.phase, 'unknown')
    assert.equal(observed.installed, '1.0.0')
    assert.equal(observed.pending, undefined)
    assert.equal(observed.message, '')
    assert.equal((await inventory())?.version, observed.installed)

    await manager.installBundle(name + '@2.0.0', { enabled: false, registry, saveExact: true })
    await oldClient.open(name)
    oldClient.select('1.0.0')
    await oldClient.confirm()
    assert.equal(oldClient.getSnapshot().phase, 'unknown')
    assert.equal(oldClient.getSnapshot().installed, '1.0.0')
    assert.equal(oldClient.getSnapshot().pending, undefined)
    assert.equal((await inventory())?.version, '1.0.0')

    if ((compareSemverStrings(getDshRuntimeVersion(), '0.3.0-rc.1') ?? -1) >= 0) {
      const version = '2.1.0'
      const meta = { name, version, scripts: { install: 'node build.cjs' }, dsh: { bundle: { patch: 'cordis.patch.yml' } } }
      await writeFile(join(pkg, 'build.cjs'), 'require("node:fs").writeFileSync("built.txt", "approved")')
      await writeFile(join(pkg, 'package.json'), JSON.stringify(meta))
      const archive = execFileSync('tar', ['-czf', '-', 'package'], { cwd: home })
      const path = `/${name}/-/${name}-${version}.tgz`
      archives.set(path, archive)
      versions[version] = { ...meta, dist: { tarball: registry + path, shasum: createHash('sha1').update(archive).digest('hex') } }
      const updater = createPluginUpdater(() => ({
        listBundles: remote.listBundles,
        listVersions: async (target, options) => ok(await manager.listVersions(target, options)),
        installBundle: async (spec, options) => ok(await manager.installBundle(spec, options)),
        updateBundle: async (target, next, options) => ok(await manager.updateBundle(target, next, options)),
      }), () => undefined, getDshRuntimeVersion)
      await updater.startBatch([{ packageName: name, installed: '1.0.0', version, kind: 'registry', source: { registry } }])
      const failed = updater.getSnapshot().batch.items[0]!
      assert.equal(failed.status, 'failed', JSON.stringify(failed))
      assert.ok(updater.pendingBuilds(failed.result).length, JSON.stringify(failed))
      assert.equal((await inventory())?.source, name + '@1.0.0')
      const built = join(dir, 'node_modules', name, 'built.txt')
      await assert.rejects(readFile(built), { code: 'ENOENT' })
      await updater.startBatch([], '', failed)
      assert.equal(updater.getSnapshot().batch.items[0]?.status, 'restart-required', JSON.stringify(updater.getSnapshot().batch.items))
      assert.equal((await inventory())?.enabled, false)
      assert.equal((await inventory())?.source, name + '@' + version)
      assert.equal((await inventory())?.version, version, JSON.stringify(updater.getSnapshot().batch.items))
      assert.equal(await readFile(built, 'utf8'), 'approved')
    }
  } finally {
    await ctx.fiber.dispose()
  }
})
