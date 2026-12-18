import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { deriveMarket } from '../src/catalog.ts'
import { marketCatalogSchema, marketEcosystemSchema } from '../src/contract.ts'
import { ECOSYSTEM_FALLBACK } from '../src/ecosystemFallback.ts'
import { en, type SafeMarketLocaleKey } from '../src/client/locales.ts'
import { createTestRenderer, findAll, loadClientBundle, textOf } from './support/react-test-harness.ts'

test('ECOSYSTEM_FALLBACK satisfies wire schema and carries the 6 curated projects', () => {
  const parsed = marketEcosystemSchema.parse(ECOSYSTEM_FALLBACK)
  assert.equal(parsed.entries.length, 6)
  const bySlug = new Map(parsed.entries.map(entry => [entry.fullName, entry]))
  assert.equal(bySlug.get('ccch1mneyyy/dsh-Go')?.license, 'AGPL-3.0')
  const dsmatrix = bySlug.get('bruc3van/dsmatrix')
  assert.ok(dsmatrix)
  assert.equal(dsmatrix.license, 'Apache-2.0')
  assert.equal(dsmatrix.name, 'DSMatrix')
  assert.equal(dsmatrix.homepage, 'https://dsmatrix.app/')
  assert.equal(dsmatrix.icon, 'https://cdn.jsdelivr.net/gh/bruc3van/dsmatrix@v2.0.0/resources/icon-app.png')
  assert.equal(bySlug.get('anywhere-labs/dsh-desktop')?.license, 'MIT')
  assert.equal(bySlug.get('ccch1mneyyy/dsh-TUI')?.license, 'MIT')
  assert.equal(bySlug.get('skymecode/deepseek-harness-for-vscode')?.license, 'MIT')
  assert.equal(bySlug.get('Fei-Craft/DS-Bot')?.license, 'Apache-2.0')

  const roundTrip = deriveMarket({
    schema_version: 4,
    source_fetched_at: '2026-12-18T00:00:00Z',
    source_repo_count: 1,
    category_table: [['utilities', '实用工具', 'Utilities']],
    entries: [{ n: 'owner/sample-plugin', d: 'Sample plugin', s: 10, c: 0 }],
    subscription: {
      format: 1,
      metadata: { categories: {} },
      plugins: [{
        name: 'sample-plugin',
        repository: { url: 'https://github.com/owner/sample-plugin' },
        title: { zh: '示例插件', en: 'Sample Plugin' },
        description: { zh: '示例描述', en: 'Sample description' },
        versions: [{ version: '1.0.0', source: { type: 'npm', package: 'sample-plugin' } }],
      }],
    },
    ecosystem: {
      title_zh: ECOSYSTEM_FALLBACK.titleZh,
      title_en: ECOSYSTEM_FALLBACK.titleEn,
      updated_at: ECOSYSTEM_FALLBACK.updatedAt,
      categories: ECOSYSTEM_FALLBACK.categories,
      entries: ECOSYSTEM_FALLBACK.entries.map(entry => ({
        full_name: entry.fullName,
        name: entry.name,
        category: entry.category,
        role_zh: entry.roleZh,
        role_en: entry.roleEn,
        summary_zh: entry.summaryZh,
        summary_en: entry.summaryEn,
        stars: entry.stars,
        license: entry.license,
        language: entry.language,
        pushed_at: entry.pushedAt,
        homepage: entry.homepage,
        icon: entry.icon,
        platforms: entry.platforms,
        archived: entry.archived,
        notice: entry.notice,
      })),
    },
  }, 100)
  assert.ok(roundTrip.ecosystem)
  assert.equal(roundTrip.ecosystem.entries.length, ECOSYSTEM_FALLBACK.entries.length)
  for (const [index, expected] of ECOSYSTEM_FALLBACK.entries.entries()) {
    const actual = roundTrip.ecosystem.entries[index]
    assert.ok(actual)
    assert.equal(actual.summaryZh, expected.summaryZh, `${expected.fullName} summaryZh must fit deriveEcosystem limit`)
    assert.equal(actual.summaryEn, expected.summaryEn, `${expected.fullName} summaryEn must fit deriveEcosystem limit`)
    assert.equal(actual.icon, expected.icon)
    assert.equal(actual.homepage, expected.homepage ? new URL(expected.homepage).toString() : undefined)
    assert.deepEqual(actual.notice, expected.notice)
  }
})

test('deriveMarket parses ecosystem block, rebuilds GitHub URLs, and drops unsafe entries or homepages', () => {
  const raw = {
    schema_version: 4,
    source_fetched_at: '2026-12-09T00:00:00Z',
    source_repo_count: 1,
    category_table: [['utilities', '实用工具', 'Utilities']],
    entries: [{ n: 'owner/sample-plugin', d: 'Sample plugin', s: 10, c: 0 }],
    subscription: {
      format: 1,
      metadata: { categories: {} },
      plugins: [{
        name: 'sample-plugin',
        repository: { url: 'https://github.com/owner/sample-plugin' },
        title: { zh: '示例插件', en: 'Sample Plugin' },
        description: { zh: '示例描述', en: 'Sample description' },
        versions: [{ version: '1.0.0', source: { type: 'npm', package: 'sample-plugin' } }],
      }],
    },
    ecosystem: {
      title_zh: 'DSH 生态项目',
      title_en: 'DSH Ecosystem',
      updated_at: '2026-12-09',
      categories: [
        { id: 'mobile', zh: '移动端', en: 'Mobile' },
        { id: 'terminal', zh: '终端 / TUI', en: 'Terminal / TUI' },
      ],
      entries: [
        {
          full_name: 'ccch1mneyyy/dsh-Go',
          category: 'mobile',
          role_zh: '移动端',
          role_en: 'Mobile Client',
          summary_zh: 'DSH 移动端客户端',
          summary_en: 'Mobile client for DSH',
          stars: 41157,
          license: 'AGPL-3.0',
          homepage: 'javascript:alert(1)',
          icon: 'https://user@example.com/icon.png',
        },
        {
          full_name: 'ccch1mneyyy/dsh-TUI',
          category: 'terminal',
          role_zh: '终端',
          role_en: 'Terminal UI',
          summary_zh: 'DSH 终端界面',
          summary_en: 'Terminal UI for DSH',
          stars: 8845,
          license: 'MIT',
          homepage: 'https://dshtui.com/',
          icon: 'https://dshtui.com/icon.png',
          notice: {
            level: 'warning',
            zh: '注意：在 Windows 上默认授予满权限。',
            en: 'Warning: Full permissions by default on Windows.',
          },
        },
        {
          full_name: 'bad slug',
          category: 'mobile',
          role_zh: '非法',
          role_en: 'Invalid',
          summary_zh: '应被丢弃',
          summary_en: 'Should be dropped',
          stars: 1,
        },
      ],
    },
  }

  const catalog = deriveMarket(raw, 100)
  const validated = marketCatalogSchema.parse(catalog)
  assert.ok(validated.ecosystem)
  assert.equal(validated.ecosystem.entries.length, 2)
  assert.equal(validated.ecosystem.entries[0]?.url, 'https://github.com/ccch1mneyyy/dsh-Go')
  assert.equal(validated.ecosystem.entries[0]?.homepage, undefined)
  assert.equal(validated.ecosystem.entries[0]?.icon, undefined)
  assert.equal(validated.ecosystem.entries[1]?.homepage, 'https://dshtui.com/')
  assert.equal(validated.ecosystem.entries[1]?.icon, 'https://dshtui.com/icon.png')
  assert.equal(validated.ecosystem.entries[1]?.notice?.level, 'warning')
})

test('EcosystemView reports github and homepage link clicks through onEcosystemClick', async () => {
  const { EcosystemView } = await loadClientBundle(`
    export { EcosystemView } from './src/client/EcosystemView.tsx'
  `)
  const translate = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
    let text = en[key]
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, v)
    return text
  }
  const clicks: Array<{ target: string; linkKind: string }> = []
  const renderer = createTestRenderer()
  const tree = renderer.render(createElement(EcosystemView, {
    t: translate,
    english: true,
    catalogEnabled: false,
    loadCatalog: async () => ({ catalog: null, stale: false, error: '' }),
    onEcosystemClick: (event: { target: string; linkKind: string }) => { clicks.push(event) },
  }))

  assert.equal(findAll(tree, node => node.type === 'img' && node.props.src === 'https://cdn.jsdelivr.net/gh/bruc3van/dsmatrix@v2.0.0/resources/icon-app.png').length, 1)
  const dsmatrixEntry = ECOSYSTEM_FALLBACK.entries.find(entry => entry.fullName === 'bruc3van/dsmatrix')!
  const dsmatrixDesc = findAll(
    tree,
    node => node.type === 'p' && node.props.className === 'dsh_market_desc' && textOf(node) === dsmatrixEntry.summaryEn,
  )[0]
  assert.ok(dsmatrixDesc, 'expected full untruncated DSMatrix description paragraph')
  assert.equal(dsmatrixDesc.props['data-clipped'], undefined)
  const desktopHomepage = findAll(
    tree,
    node => node.type === 'a' && node.props.href === 'https://dsmatrix.app/',
  )[0]!
  const desktopGithub = findAll(
    tree,
    node => node.type === 'a' && node.props.href === 'https://github.com/bruc3van/dsmatrix',
  )[0]!

  desktopHomepage.props.onClick()
  desktopGithub.props.onClick()
  desktopGithub.props.onAuxClick({ button: 1 })
  desktopGithub.props.onAuxClick({ button: 0 })

  assert.deepEqual(clicks, [
    { target: 'bruc3van/dsmatrix', linkKind: 'homepage' },
    { target: 'bruc3van/dsmatrix', linkKind: 'github' },
    { target: 'bruc3van/dsmatrix', linkKind: 'github' },
  ])
})
