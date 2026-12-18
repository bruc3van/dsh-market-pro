# DSH Market Pro消费协议

## 默认 schema 4：market-catalog-v4.json（兼容 schema 3 `market-catalog.json`）

默认地址为 `https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@latest/data/market-catalog-v4.json`，失败或首包响应（TTFB）超过 1.5s 自动对冲回退至国内可达的 `https://registry.npmmirror.com/awesome-dsh-plugin-feed/latest`（流式按优先级提取 `market-catalog-v4.json`，支持 `*.npmmirror.com` 官方 tarball 节点）与 `https://unpkg.com/awesome-dsh-plugin-feed@latest/data/market-catalog-v4.json`（粘滞成功源；每个源收到响应头后各自放宽至 8s 下载宽限避免健康下载触发冗余拉取）。多源切换时若候选镜像的发布新鲜度（`published_at`，旧 feed 回退 `source_fetched_at`）落后本地缓存且在 7 天窗口内，会拒绝倒退并继续询问其他镜像；同源响应（含自定义单源 `catalogBase`）及超过 7 天的回退直接采纳，确保上游主动回滚或时钟修正不会锁死缓存。上游 `scripts/safe-market-catalog.mjs` 在 npm 打包时同时生成 schema 4 紧凑主源（约 11.6 MB，gzip 约 4.5 MB）与兼容旧版客户端的 schema 3 精简源（约 16.5 MB），不提交另一份全量生成文件。

- `schema_version: 4`（同时完整兼容 `schema_version: 3` 与 `schema_version: 2`）。
- schema 4 使用顶层 `category_table` 字典与紧凑字段键（`n/d/s/c/p/a/l/lic/b/is/pkg/tz/te/de/ar/di/dw/dm`），其中 `a`（`added_at`，`YYYY-MM-DD`）来自 `approved.json` 记录的目录收录日期；`dw` / `dm` 来自 `data/npm-downloads.json` 的近 7 天 `npm + npmmirror` 总下载量与 `npmmirror` 镜像下载量（均为正整数时写入，省略 0 值），覆盖全量目录 npm 插件；省略默认值（`install_status: none`、`default_branch: main`、空语言/许可证），且不在 `entries[]` 重复内联订阅插件的 base64 图标与关键词——客户端解析时按仓库 slug 从内嵌 `subscription` 自动补全（缺少 `dw` 的旧 feed 回退订阅 `npm_weekly_downloads`）。
- 客户端在插件市场「精选」之后提供「上月收录」页签，基于 `addedAt` 筛选上一个自然月收录的仓库，默认按活跃热门排序。旧快照只有更早月份的收录记录时，可以回退到快照之前的一个自然月，并在页签上显示实际月份。旧 feed 缺少 `addedAt` 时隐藏该页签。
- 从目录缓存格式 12～16 升级时，客户端可以继续浏览旧缓存。Host 重新下载并解析 feed 后，才会以格式 17 保存目录（含 `ecosystem` 块、生态条目可选 `icon` 与长 `engines.dsh` 范围）并恢复使用 ETag。
- `source_fetched_at` / `source_repo_count`：爬取快照时间和扫描仓库数。
- `feed_version` / `published_at`：本次 npm 发布的 calver 版本号与发布时间戳（2026-11-25 起随包注入，更早的 feed 没有）。`source_fetched_at` 只随爬取快照变化，同一快照重复发布时无法区分新旧，`published_at` 每次发布都递增，是跨镜像新鲜度比较的主键。
- `repository_count` / `entries[]`：与仓库完整目录使用同一个 `catalogRepositories` 审核、描述和排除规则（`excluded_repos`、`market_exclusions`、`leaderboard_exclusions` 与发布者自排除——榜单排除等于市场排除），不套用旧市场的 1000 条限制。保留归档、禁用状态。
- 仓库条目保留 `full_name`、描述、Star、语言、许可证、更新时间、默认分支和分类；可含 `packages` 安装映射、`install_status`（`command` / `manual` / `none`）、关联订阅插件的 `keywords`，以及该插件的 `title_zh` / `title_en` / `description_en`（有订阅插件的仓库用插件级文案替代仓库简介）。`install_status` 是发布方的显式信号：`command` 走官方插件管理器直接安装；`manual` / `none` 表示该仓库没有可直接执行的安装目标，客户端改为生成「AI 核对安装」提示词（填入会话草稿，不自动发送），由 AI 核实仓库、包归属或子目录后再安装——不隐藏条目，也不伪造安装目标。
- `subscription`：已发布的完整 format-1 `dsh-market-index.json`；插件身份、顺序、分类、关键词、Logo、版本与安装来源保持原样。
- `featured`：编辑精选块（`title_zh` / `title_en` / `updated_at` / `entries[{ full_name, description }]`），数据来自上游 `data/featured.json`；同一份数据同时决定官方 format-1 索引里的 `featured` 标签（「编辑推荐」）。该块存在时，「精选」与「订阅」是两个独立页签；不存在时（旧 feed）「精选」仍回退为整个订阅。
- `ecosystem`：DSH 生态非插件类独立项目推荐块（`title_zh` / `title_en` / `updated_at` / `categories[]` / `entries[]`），数据来自上游 `data/ecosystem.json`，并在构建时自动合入快照中的实时 Star、许可证、最近推送时间与官网链接；支持可选 `notice`（`warning` / `info`）提示条及可选自定义图标 `icon`（HTTPS URL）。客户端在「MCP」页签之后展示「生态」页签，缺失该块的旧 feed 回退内置基线快照。
- `subscription_sha256` / `subscription_updated_at`：原始订阅文件摘要和生成报告时间。打包前核对索引摘要、插件数量和 `fetchFailures: 0`，不打包与报告不一致的结果。

「精选」按 `featured.entries[]` 的顺序展示编辑精选：每个条目先按仓库匹配订阅插件（采用插件身份与安装目标），再回退到目录行，推荐语使用精选块里的 `description`；精选仓即使被榜单排除（如 `tw93/Mole`）也能出现，未通过来源核验（体积上限、private 包、同名重复等）的条目在官方索引里没有 `featured` 标签，但仍在市场「精选」页签中，没有一键目标时走 AI 核对安装。

「订阅」逐一适配 `subscription.plugins`，按插件包名区分身份；不使用其中 `featured` 标签缩小范围，也不再限制为 50 条。缺少仓库地址的 npm 插件保留，链接指向其 npm 页面。分类使用订阅的 `metadata.categories` 和插件自己的分类；关键词与标签中英文名称参与搜索。重复包名、无效安装来源或缺少订阅将使本次读取失败，保留上次有效缓存，不静默发布部分订阅。

订阅（以及精选里采用插件身份的卡片）安装目标取订阅首个版本：npm 使用 `name@version`，Git 使用 HTTPS 仓库、完整提交和可选的 `path:` 子目录。安装前仍由当前宿主执行 `inspect` 和 `installBundle`。宿主版本要求在详情中展示，过长的显示文本带省略号，安装目标不截断。

Logo 兼容订阅内联的 base64 图片（SVG、PNG、JPEG、WebP、GIF、AVIF、ICO）与 HTTPS 图片 URL（如 `https://cdn.jsdelivr.net/...`），以格式无关方式直接通过 `<img src>` 展示并懒加载；jsDelivr 图标加载失败时自动回退至官方备用边缘 `fastly.jsdelivr.net`（连续 2 次故障切换成功后在当前会话记忆可达边缘，避免单次抖动误切）；全部失败则依次回退至仓库作者头像与内置默认图标（名称首字母）。仓库卡片复用关联订阅插件已提供的图标。

「全部」按仓库计数，订阅按插件包计数，精选按推荐条目计数。schema 3 忽略旧 `marketSize` 截断，数量随发布变化；各列表先对完整数据筛选，再每页显示 50 条。**「全部」展示完整目录**（约 2.7 万条，不默认过滤），每张卡片都可点「安装」，由 `install_status` 决定走直接安装还是 AI 核对安装提示词。精选、订阅与全部使用各自的分类计数。包级已安装状态按精确包名匹配，避免同仓库其他插件被误标为已安装。

## 兼容 schema 2：market-v2.json

自定义 schema 2 URL 继续支持，`marketSize` 仅对它生效；上游自 2026-11-18 起不再发布 market-v2，内置旧地址仍自动迁移到 schema 3 目录。自定义 URL 仍原样请求，不自动补文件名。不支持 schema 1。

旧条目的可选 `packages` 包含 `mode`、`targets[]`、`tasks[]`、`requirements[]`、`note` 和 `manual_instructions`。只把校验过的 `install` 作为官方 Remote 的单个参数，命令与来源描述不作为可执行命令。手动安装条目不自动转换。

旧 `featured` / `featured_count` 按 `full_name` 匹配仓库，允许携带内联安装信息；保持旧的 50 条解析上限。该兼容逻辑不影响 schema 3 的订阅精选。

## 缓存与发布

解析格式已升级，旧缓存完整下载一次；后续保留 ETag、持久化缓存、手动刷新及默认 CDN 回退。npm 包的数据摘要包括新全量目录，订阅或全量目录单独变化也会产生新版本。npm 发布接在官方订阅成功发布之后，避免先打包旧订阅；工作流同时清理新文件的 CDN 别名缓存。
