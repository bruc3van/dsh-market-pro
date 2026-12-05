# DSH Market Pro

<img src="https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/logo.svg" alt="DSH Market Pro logo" width="96" height="96" />

[![Website](https://img.shields.io/badge/Website-dsh--market--pro.com-0f172a?style=flat-square)](https://dsh-market-pro.com/en/)
[![npm version](https://img.shields.io/npm/v/dsh-market-pro?style=flat-square)](https://www.npmjs.com/package/dsh-market-pro)
[![npm downloads](https://img.shields.io/npm/dw/dsh-market-pro?style=flat-square)](https://www.npmjs.com/package/dsh-market-pro)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](https://github.com/bruc3van/dsh-market-pro/blob/master/LICENSE)

**An agent-native DSH plugin market for DeepSeek Harness (DSH): 30,000+ verified plugins, 100 curated Agent Skills, 200 curated MCP servers, built-in `/market-pro` AI discovery, batch updates, and security review in one place.**

[中文](https://github.com/bruc3van/dsh-market-pro/blob/master/README.md) | English | [Web Directory](https://dsh-market-pro.com/en/) | [DSH Market Guide](https://dsh-market-pro.com/en/guide/dsh-plugin-market/) | [vs dsh-market](https://dsh-market-pro.com/en/compare/) | [GitHub](https://github.com/bruc3van/dsh-market-pro) | [npm](https://www.npmjs.com/package/dsh-market-pro)

An agent-native third-party DSH plugin market for DeepSeek Harness (DSH) (web directory: [dsh-market-pro.com](https://dsh-market-pro.com/en/)), powered by the daily-verified community catalog [awesome-dsh-plugin-pro](https://github.com/bruc3van/awesome-dsh-plugin-pro) (30,000+ plugins), 100 built-in curated Agent Skills, and 200 curated MCP servers. In addition to visual browsing, one-click installation, version updates, zero-CLI skill direct install & removal, curated MCP discovery, managed MCP configuration & connection-test diagnostics, and post-install AI security review, it equips your **DSH Agent to search catalogs, compare options, inspect installed capabilities, and safely install plugins, skills & MCP servers right inside chat** — no manual sifting required.

![Marketplace main view](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace.png)

## Key Features

- **Agent-Native AI Discovery, Install & Batch Updates (Unified `/market-pro` Skill + Plugins, Skills & MCP Tools)**:
  - Enabled by default as soon as `dsh-market-pro` is installed: automatically registers the unified bundled **`market-pro`** skill along with three underlying tools — **`dsh_market_pro`** (plugins, compatibility checks, `install_plugin`, & batch updates), **`dsh_skills_pro`** (100 curated Agent Skills & approval-gated direct install), and **`dsh_mcp_pro`** (curated & custom MCP setup) — and cleans them up automatically when disabled or uninstalled.
  - **Discover plugins, install packages, pick skills, configure MCPs, and batch-update in conversation**: describe what you need in natural language, invoke **`/market-pro`** directly (including cross-type plugin vs skill vs MCP recommendations), or click **Ask AI to pick plugins**, **Ask AI to pick skills**, or **Ask AI to pick MCP** in the toolbar.
  - **High-precision search, environment awareness & compatibility diagnostics**: supports CJK 2-gram fallback, bilingual multi-synonym queries, installed/configured filtering, and batch detail lookups across locally cached editor's picks, 30,000+ community repositories, 100 curated skills, and 200 built-in curated MCP servers — checking installed plugins, skills, and live MCP servers to avoid duplicates while surfacing bidirectional DSH version compatibility and compatible fallback releases.
  - **Defense-in-depth anti-injection, native approval & zero plaintext secrets**: discovery and update checks are strictly read-only, scrubbing invisible Unicode payloads, neutralizing angle brackets, and wrapping output inside `<untrusted_market_data>` / `<untrusted_mcp_data>` / `<untrusted_skill_data>` envelopes, while each tool's own next-step guidance is printed in a separate `<tool_guidance>` block outside the envelope that third-party text cannot forge. After you confirm, plugin installs run directly through `dsh_market_pro`'s **`install_plugin`** with DSH native approval (the prompt states whether the target is a curated/verified listing, a community listing, or not in the catalog, and says so when the catalog is unavailable) and explicit `pendingBuilds` script authorization (`approvedBuilds` accepts only package names the Host reported; working out of the box in Standard mode; falling back to `plugin_manager` only when unavailable or for local/non-GitHub/Gitee sources). Batch plugin updates (`update_plugins`) pin exact user-confirmed package/version pairs and fail closed through DSH's native approval prompt listing every item; curated skill direct installs (`install_featured`) and MCP mutations (`install_featured` / `install_custom` / `set_enabled`) likewise fail closed through native approval while rejecting plaintext secrets and auto-binding `${credential:REF}` templates; approval prompts for custom MCP servers additionally call out inline code or shell execution, the host a credential would be sent to, and unencrypted http endpoints.
  - **Instant toggle, zero-token friendly**: turn **AI Discovery Assistant (Plugins, Skills & MCP)** off anytime in **DSH Market Pro → Settings** to withdraw the bundled skill and all tools immediately with zero standing token overhead, toggle online catalog access per profile, manage telemetry privacy settings, or use the permanent GitHub Star link. Compact **Refresh** and **Repo** buttons sit in the top-right header alongside **Update all (N)** whenever any installed plugin has an update.
- **Curated, Official Experimental & Full Catalog**: Filters out unrelated projects and topic riders. Opens on editor's picks, includes an **Experimental** sub-tab synced live with the Host for official DSH experimental bundles (state filter, on-demand install & enable, updates, and uninstall feedback), and offers the full verified community catalog with category filters, keyword/package search, **Active & popular / Most stars / Recently updated** sorting in **All**, and guided cross-scope switching when a narrower view has no matches.
- **One-Click Install & Add Plugin Dialog**: Install and enable catalog plugins directly from their cards, or generate a prompt draft so your AI agent can verify and install unlisted repositories. Click **Add plugin** to manually install npm packages (`pkg@version`), GitHub/Git HTTPS URLs (`#branch` / `#path:subdir`), or local paths (`file:` / `link:`), complete with a collapsible install guide, registry selector (default / npm official / China mirror / custom registry), and checking/unknown-state recovery.
- **Bidirectional DSH Version Compatibility & Multi-Version Fallback**:
  - **Directional diagnosis**: distinguishes "plugin requires a newer DSH" (**DSH upgrade needed**) from "plugin only supports older DSH releases and was skipped by the runtime" (**Plugin outdated** / **Incompatible**), as well as partially compatible monorepos — presenting exact version constraints and remedies across catalog cards, install modals, Installed/Experimental cards, update selectors, and AI tool output while disabling invalid Enable buttons.
  - **Multi-version compatible fallback**: when the latest release in a subscription feed targets a newer DSH, automatically selects the newest compatible release for your running Host with an inline notice in the install dialog, and displays localized `incompatible-version` guidance (hiding invalid retry) if an install is blocked at runtime.
- **Manage, Filter & Batch-Update Installed Plugins**: Installed plugin cards share the same unified card geometry as Skills and MCP, reading local DSH `locale/*.json` metadata and local package icons without circular avatar cropping alongside catalog brand logos (all searchable). Filter by **All installed / Updates available**, toggle enable/disable states live without restarting, uninstall with elapsed-time & refresh status feedback during slow cleanups, pick from scrollable version lists per plugin (with directional compatibility reasons on blocked versions), or run **Update all** (confirm checklist → sequential updates with skip-on-failure & retry failed → summary, automatically ordering `dsh-market-pro` last) right from the **Update all (N)** header button whenever any plugin has an update.
- **Plugin Share Postcards (Paste into DSH to Replicate)**: Click **Share plugins** in the **Installed** toolbar to auto-select every catalog-installable third-party plugin, toggle items on/off, switch across **Postcard / DSH Light / Titanium** DeepSeek-native themes, add an optional handle and short note, preview the 2× Retina Canvas card live, and **Copy image**, **Download PNG**, or **Copy text prompt**. Exported PNGs embed `dsh-market-pro` attribution, `iTXt` JSON metadata, and a concise chat-ready install directive so anyone can paste the image into a DSH conversation to install `dsh-market-pro` and every listed plugin.
- **Post-Install AI Review**: Prepare a review draft in your conversation input box (sent only when you confirm) to have your AI agent inspect installed plugin files for network calls, credential access, scripts, and other potential risks.
- **Curated Skills Direct Install, Verified Provenance & Grouped Management**:
  - **100 curated Agent Skills (from skills.sh All Time)**: organized under the same 7 functional categories as Plugins (with category + source dropdown filters) and displaying real organization/author brand logos;
  - **Zero-CLI direct install with provenance verification**: download verified subpaths directly from GitHub inside the modal (automatically falling back to official jsDelivr mirrors when GitHub is unreachable) — no local `npx` CLI or interactive terminal confirmation needed; defaults to **DSH global `~/.dsh/skills`**, with options for **shared `~/.agents/skills`** or a **project-level `.dsh/skills`** chosen via the directory picker; enforces root `SKILL.md` and path-boundary verification plus script warnings; writes a `.dsh-market-pro.json` provenance marker on install (and honors `npx skills`'s `.skill-lock.json`) so custom local skills that happen to share a generic name are never misidentified as curated skills, while keeping **Verify with AI** and approval-gated `dsh_skills_pro` install;
  - **Grouped Installed View & Modal Delete Confirmation**: both **Skills → Installed** and the in-conversation **Skills** tab group skills by source (**User / Project / Bundled**) using unified cards; curated skills with verified provenance automatically show brand logos, repository slugs, and localized descriptions (all searchable), with accessible tooltips for paths and extra `SKILL.md` notes, **Open folder**, and safe removal of local user/project skills via a **confirmation modal** (Host-side verification of `.dsh/skills` / `.agents/skills` & `SKILL.md`, symlink-escape protection, and protection for bundled skills like `market-pro`).
- **Curated MCP Catalog, JSON Paste Import, Management & Probe Diagnostics**: Built on DSH's official MCP manager (DSH ≥ 0.2.2-rc.2) with **Featured** and **Configured** sub-tabs, plus **Open settings file**, **Ask AI to pick MCP**, and **Add MCP** aligned cleanly on the tab toolbar row:
  - **200 built-in curated MCP servers** organized under the same functional categories as Plugins (Developer Tools, Knowledge & Research, Web & Browser, Design & Visual, Integrations & Sharing, Utilities, Agents & Workflows — including Context7, DeepWiki, arXiv, Zotero, MinerU, Docling, ToolUniverse, AWS Docs, Playwright, Chrome DevTools, Firefox DevTools, Scrapling, Browser Use, GitHub, GitLab, Supabase, Neon, Postman, Svelte, Netdata, Stripe, Sentry, Azure, Firebase, CloudBase, DBHub, Serena, Codebase Memory, Kubernetes, MongoDB, ClickHouse, Neo4j, DuckDB, MotherDuck, Exa, AIHOT, Amap, Baidu/Google Maps, 12306, Home Assistant, AKTools, Feishu/Lark, DingTalk, Yuque, Notion, Obsidian, Kaneo, Excel, Airtable, AntV Chart, draw.io, GitDiagram, tldraw, MiniMax, ComfyUI, Figma, Qdrant, Basic Memory, Honcho, Opik, and more), with category + runtime/no-key dropdown filters, search, live connection status badges, direct key-page shortcut links, secret visibility toggles, command copy, and native `StateDot` / `TextShimmer` live startup tracking with one-click retry;
  - **JSON snippet import & local description notes**: in **Add MCP**, paste Claude Desktop / Cursor / DSH `mcpServers` JSON blocks (tolerating Markdown code fences, supporting multi-server selection, and surfacing plaintext secrets for one-click conversion into encrypted credentials); add optional **local-only descriptions** stored in browser storage and shown on configured cards (editing a description never rewrites Host Settings or restarts the server); newly added servers connect immediately on save with live startup progress;
  - **Unified cards, clickable Tools status pill & Test-Connection dialog**: filter configured servers by status and search across names, commands, tool names, local descriptions, and curated catalog metadata; matched curated servers display brand logos, publishers, and localized descriptions; click the **Connected · N tools** status pill directly to browse and search exposed tools in the **Tools dialog**, or click **Test connection** to open a dedicated diagnostic modal reporting handshake latency, server version, discovered tools, and errors;
  - **Full lifecycle & credential safety**: add, edit, enable/disable, and restart servers, including **auto-reconnect** and **close-timeout** settings; inspect credential sources (credential store / environment), move plaintext secrets to credentials, and update or **clear** stored values;
  - **Static MCP launch details & one-click adoption**: static `dsh-mcp-client` rows written straight into the profile expose launch details via a touch/keyboard-accessible **Launch details** badge tooltip alongside risk notices, toggle controls, and one-click **Manage** adoption (moving plaintext secrets to credentials on the Host and disabling the static row safely).

## How It Compares

Compared with other common discovery and management approaches, DSH Market Pro unifies a **verified catalog**, **curated MCP directory**, **all-in-one management UI**, and **toggleable agent-native discovery** in a single plugin:

| Dimension | DSH Market Pro (This Plugin) | Official DSH Discover (`dsh-plugin-market`) | Typical UI-Only / Broad Community Markets | Standalone Discovery Skill / MCP Server |
|---|---|---|---|---|
| **Catalog Quality & Curation** | **Verified real plugins + curated skills + curated MCPs**: daily checks filter out topic riders, empty repos, and non-plugins; combines **editor's picks + 30,000+ full catalog + 100 curated skills + 200 curated MCPs** with local cache & mirror failover (including jsDelivr fallback for skills) | Reads user-configured format-1 index URLs only; does not ship a built-in community directory | Many aggregate broadly by GitHub topic, often mixing non-plugins or uninstallable repos that require manual filtering | Relies on external registry APIs or CLIs with limited DSH manifest & install-target coverage |
| **In-Chat AI Discovery & Setup** | **Enabled by default in Standard & Creator modes**: unified bundled `/market-pro` skill and `dsh_market_pro` + `dsh_skills_pro` + `dsh_mcp_pro` tools for cross-type discovery, compatibility checks, native-approval `install_plugin` & batch plugin updates, and safe MCP install/toggle | Exposes `plugin_market` tool, but **enabled only in Creator preset by default** with no companion discovery skill or MCP installer | Mostly click-to-browse UIs without autonomous in-chat catalog search | Supports chat discovery, but usually requires an extra MCP subprocess or CLI and provides no management UI |
| **Environment Awareness** | Jointly inspects active profile **installed plugins + managed/static MCPs & live tool groups**, skips duplicates, and checks bidirectional DSH compatibility + fallback releases | Annotates listing install status without MCP/skills cross-checking | Typically limited to per-card installed badges rather than conversation-level planning | Generally lacks direct visibility into the active DSH profile's installed plugins and managed MCPs |
| **Management Scope** | **Plugins (Featured / Experimental / All / Add plugin) + Skills + Curated & Managed MCPs + Settings** in one place (live toggle, updates filter & header **Update all (N)**, curated MCP one-click add, adoption, credentials, tools dialog) | Focused on plugin discovery and installation; no Skills tab or MCP manager UI | Focused on browsing, ratings, or discussions; managing MCP/skills usually requires separate plugins | Single-purpose (skills-only or MCP-only), without host plugin lifecycle management |
| **Security & Anti-Injection** | **Defense-in-depth** (invisible Unicode scrubbing + angle-bracket neutralization + untrusted-data envelopes) + `install_plugin` / native approval (with `pendingBuilds` authorization) + **zero plaintext secrets** + **post-install AI review** | Notes untrusted text in tool description; installs via official `plugin_manager` approval | Varies by project; mostly UI notices or install-time checks | Primarily relies on prompt-level confirmation reminders, rarely enforcing protocol isolation or zero-plaintext-secret checks |
| **Token Overhead Control** | Compact single-language output & batch lookups; **one-click toggle in Settings** immediately withdraws all skills & tools for **zero standing token cost** | Schema cost applies in presets where the tool is enabled | Passive UI with zero standing conversation overhead | Separate MCP process continuously injects tool schemas into sessions |

> This comparison reflects public implementations and typical designs. Each approach has its own focus (for example, UI-focused markets work well if you prioritize community comments or screenshot galleries). DSH Market Pro is built for users who want a **verified plugin dataset, built-in curated MCP catalog, unified plugin/skill/MCP management**, and an **out-of-the-box yet instantly toggleable agent-native discovery loop**.

## Installation

### Option 1: For Agents (Install in Chat)

Paste the prompt below into any DSH conversation to let your agent install and enable `dsh-market-pro` directly (`/market-pro` activates immediately in the same chat; refresh DSH to show **DSH Market Pro** in the sidebar):

```text
Call `plugin_manager` with `action: "install_bundle"` and `target: "dsh-market-pro"` directly to install and enable this third-party npm plugin.
Do not load `dsh-doc`, fetch npm, run terminal commands, or read local config files. Once it returns `application: applied` and `enabled: true`, stop and report the result without checking files or opening a browser. If `plugin_manager` is unavailable in this session, tell me to open Plugins in the left sidebar and install `dsh-market-pro` there.
```

### Option 2: For Humans (Manual UI Install)

1. Open the **Plugins** page from the left navigation bar in DSH.
2. Enter **`dsh-market-pro`** in the official plugin installation interface to install and enable it.
3. Once installed, open **DSH Market Pro** anytime from the left navigation bar, the Plugins page tab, or the right sidebar inside a conversation — or simply ask DSH in chat / run **`/market-pro`** to let your agent pick plugins, skills, and MCP servers for you.

## Chat-Native AI Discovery & Setup Examples

The screenshots use a local demo model for the conversations. DSH runs the tools and generates the approval cards shown.

### 1. Discover Plugins & Cross-Type Setups (`/market-pro`)

With the AI assistant enabled by default, just ask in any DSH conversation:

```text
Check which plugins I already have installed, then recommend active DSH plugins for diagramming and Word/PDF document export.
```

Or invoke the unified bundled skill explicitly:

```text
/market-pro Recommend a practical plugin, skill, and MCP setup for frontend engineering and API debugging
```

Your agent uses `dsh_market_pro` to:

1. **Inspect your environment** (`environment`) to see installed plugins and MCP servers and avoid duplicates.
2. **Search curated & full catalogs** (`featured` / `search` / `detail`) to verify install targets, activity, prerequisites, and bidirectional DSH compatibility (automatically selecting the newest compatible fallback release when multi-version metadata is present).
3. **Compare and install safely** — presenting 2–4 tailored options and calling `dsh_market_pro`'s **`install_plugin`** directly after your confirmation to trigger DSH native approval (showing the target's catalog standing) and explicit `pendingBuilds` script authorization, limited to package names the Host reported, in Standard mode (falling back to `plugin_manager` for local paths or when unavailable), followed by an optional read-only security review.

![Chat-native AI plugin discovery](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-ai-chat.png)

### 2. Check & Batch-Update Installed Plugins (`/market-pro`)

Ask in any conversation:

```text
/market-pro Check my installed plugins for updates and batch-update them to the latest compatible versions after I confirm.
```

Your agent uses `dsh_market_pro` to run a safe end-to-end update loop:

1. **Read-only update check** (`check_updates`): checks both npm registries and configured Git subscription indexes, listing each updatable plugin's current and latest compatible stable versions.
2. **Pinned scope + native approval** (`update_plugins`): after you confirm, submits only the exact confirmed `{ packageName, version }` pairs through DSH's native approval prompt listing every plugin, orders `dsh-market-pro` last automatically, skips failures with rollback diagnostics, and reports applied, restart-required, and failed outcomes clearly.

### 3. Discover & Safely Install MCP Servers (`/market-pro`)

Run `/market-pro` in chat or click **Ask AI to pick MCP** in the MCP tab toolbar:

```text
/market-pro Inspect my currently configured MCP servers first, then recommend curated MCPs for up-to-date docs and diagramming, and install them safely after my confirmation.
```

Your agent uses `dsh_mcp_pro` to complete a safe end-to-end flow:

1. **Read-only audit & search** (`list_configured` / `search_featured` / `detail`): skips capabilities already covered by configured MCPs and compares transport (`HTTP` / `npx` / `uvx`) and credential prerequisites.
2. **Native approval-gated writes** (`install_featured` / `install_custom` / `set_enabled`): after you confirm in chat, every mutation triggers DSH's native approval prompt displaying the exact command/URL, working directory, env vars, and headers, plus risk notes for custom servers (local command running with your user permissions, inline code or shell execution, the host a credential would be sent to, unencrypted http endpoints) — failing closed if declined.
3. **Zero plaintext secrets**: servers requiring API keys automatically bind `${credential:REF}` templates without ever asking you to paste secrets into chat; after saving, your agent directs you to **DSH Market Pro → MCP → Configured** to click **Set** and store credentials securely.

![Chat-native AI MCP discovery and approval-gated installation](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-ai-mcp-chat.png)

### 4. Discover & Directly Install Agent Skills (`/market-pro`)

Run `/market-pro` in chat or click **Ask AI to pick skills** in the Skills tab toolbar:

```text
/market-pro Inspect my currently available skills first, then recommend curated skills for frontend UI design or code review, and install them to ~/.dsh/skills after my confirmation.
```

Your agent uses `dsh_skills_pro` to complete a safe end-to-end flow:

1. **Audit & search** (`list_installed` / `search_featured` / `detail`): skips skills you already have and reviews each curated skill's repository, verified subpath, and fit.
2. **Native approval-gated direct install** (`install_featured`): after you confirm, triggers DSH's native approval prompt and downloads the verified skill directly (with automatic jsDelivr mirror fallback) into `~/.dsh/skills`, `~/.agents/skills`, or `<project>/.dsh/skills` — without running interactive `npx skills` commands.

> To turn this capability off or back on anytime, open **DSH Market Pro → Settings** and toggle **AI Discovery Assistant (Plugins, Skills & MCP)**.

## Interface Preview

### Marketplace Settings (AI Assistant, Catalog & Support)

Toggle **AI Discovery Assistant (Plugins, Skills & MCP)**, **Community Plugin Catalog**, and **Anonymous Usage Telemetry** (with an inline privacy link) from the **Settings** tab with immediate effect and per-profile persistence, jump straight into chat to try AI discovery, or open the permanent GitHub Star link.

![Marketplace settings view](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-settings.png)

### Official Experimental Plugins

Switch to **Experimental** to manage official optional and experimental DSH bundles synced live with the Host — filter by enabled state, install and enable on demand, apply updates, monitor uninstall progress, and inspect directional compatibility guidance if a bundle is incompatible with your running DSH build.

![Official experimental plugins tab](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-official.png)

### Manual Plugin Install & Registry Selector

Click **Add plugin** in the toolbar to install directly from an npm package spec (with optional version), a GitHub/Git HTTPS URL (`#branch` / `#path:subdir`), or a local directory path — complete with collapsible examples, a registry selector (default / npm official / China mirror / custom registry), and inline compatibility checks.

![Manual plugin install dialog](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-manual-install.png)

### Full Catalog & Sorting

Switch to **All** to explore the full verified catalog with category filters and **Active & popular**, **Most stars**, or **Recently updated** sorting.

![Full catalog and sorting](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-all.png)

### Curated MCP Catalog, JSON Paste Import, Management & Probe Dialogs

Access **Open settings file**, **Ask AI to pick MCP**, and **Add MCP** directly from the **MCP** tab toolbar. Browse the 200 built-in curated MCP servers under **MCP → Featured** (aligned with Plugin functional categories, with category & runtime/no-key dropdown filters, search, live connection status badges, direct key-page shortcuts, and native `StateDot` / `TextShimmer` startup tracking), then switch to **Configured** to manage both managed and static MCP servers: cards automatically display curated logos, publishers, descriptions, or your own local notes, clicking the connected status pill opens the **Tools dialog** directly, **Test connection** opens a dedicated diagnostic modal, and **Add MCP** supports pasting Claude / Cursor `mcpServers` JSON snippets to auto-fill every field.

![Curated MCP catalog](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-mcp-featured.png)

![MCP configured servers management view](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-mcp.png)

![Add MCP modal with JSON paste import](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-mcp-add.png)

![MCP connection test diagnostic modal](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-mcp-probe.png)

![MCP tools dialog](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-mcp-tools.png)

### Right Sidebar Shortcut

In addition to the main navigation bar, you can open **DSH Market Pro** directly from the right sidebar inside any session.

![Right sidebar entry](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-sidebar.png)

### Installed Plugins, Filtering & Batch Updates

Manage your installed plugins under the **Installed** tab with local `locale/*.json` titles/descriptions and crisp local package icons: filter by **All installed / Updates available**, toggle enable/disable states live, uninstall with elapsed-time & refresh feedback for slow cleanups, pick from scrollable version lists per plugin (with directional compatibility reasons when a release requires a newer or older Host), or click **Update all (N)** in the top-right header whenever any plugin has an update to confirm and sequentially upgrade plugins (skipping failures with one-click retry).

![Installed panel](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-installed.png)

![Batch update confirmation](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-batch-update.png)

### Plugin Share Cards (Generate Postcards & One-Paste Replication)

Click **Share plugins** in the **Installed** toolbar to build a shareable card: all catalog-installable plugins are pre-selected by default (toggle any item off), choose among **Postcard**, **DSH Light**, or **Titanium** styles, add an optional handle and recommendation note, and **Copy image**, **Download PNG**, or **Copy text prompt** from the live 2× Canvas preview. Recipients simply paste the card into any DSH chat to guide their agent to install `dsh-market-pro` and every plugin shown.

![Plugin share card studio dialog](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-share-dialog.png)

![Generated plugin share postcard](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-share-card.png)

### Post-Install AI Review

Click **AI review** after installation or on any installed plugin card to prepare a read-only security review prompt in your conversation input box.

![AI review draft](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-sec-check.png)

### Skills Page, Direct Install & Grouped Management

Browse the 100 curated All Time skills from skills.sh under **Skills → Featured** (displaying real brand logos, category and source dropdown filters, verified repo subpaths, and zero-CLI one-click direct installation with automatic jsDelivr mirror fallback into **DSH global `~/.dsh/skills`**, **shared `~/.agents/skills`**, or a **project-level `.dsh/skills`** directory — plus Ask AI review with approval-gated chat install). Switch to **Installed** or open the **Skills** tab below the conversation title to view skills grouped by source (**User / Project / Bundled**), open folders, or safely delete local user/project skills via a confirmation modal.

![Global Skills Featured page](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-skills.png)

![Curated Skill direct install modal](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-skills-install.png)

![Installed Skills grouped management](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/marketplace-skills-installed.png)

![Conversation Skills tab](https://raw.githubusercontent.com/bruc3van/dsh-market-pro/master/assets/screenshots/conversation-skills.png)

## Usage Notes

- **Security reminder**: Catalog inclusion verifies that a project is a DSH plugin, not that it is safe. Always review a plugin's source and requested permissions before installing.
- **About AI review**: AI review is an optional post-install check on local plugin files to help you assess risk; it cannot prevent or undo code that has already executed during installation.
- **Anonymous telemetry**: Enabled by default, sending a daily heartbeat (local random install ID, plugin & DSH version, host type, OS, locale), official-catalog public plugin / built-in curated skill / built-in curated MCP install outcomes (mapping failures strictly to closed, privacy-safe error codes), and closed-enum share-card actions (open, copy image, download PNG, copy prompt, cancel, and card theme) to [dsh-market-pro.com](https://dsh-market-pro.com) to measure adoption and improve compatibility. It never collects chats, file paths, secrets, raw error stacks, private plugins, custom skills/MCPs, or your share signature, note, or plugin list (non-public targets are dropped without sending). Turn it off anytime under **Settings → Anonymous Usage Telemetry** (stops immediately and clears the local ID) or via `DO_NOT_TRACK=1` / `DSH_MARKET_TELEMETRY=0` / `DSH_TELEMETRY_DISABLED=1` / `CI=true`. See [PRIVACY.md](https://github.com/bruc3van/dsh-market-pro/blob/master/PRIVACY.md) for exact payload examples.

## Related Projects

- **[DSH Market Pro Web Directory](https://dsh-market-pro.com/en/)**: Browse all 30,000+ verified DSH plugins, 200 curated MCP servers, and the Discover subscription feed online.

- **[DSH Desktop Pro](https://github.com/bruc3van/dsh-desktop-pro)**: Standalone DeepSeek Harness desktop client.
- **[awesome-dsh-plugin-pro](https://github.com/bruc3van/awesome-dsh-plugin-pro)**: Verified DSH community plugin catalog and data source for this market.
- **[deepseek-harness](https://github.com/deepseek-ai/deepseek-harness)**: Official DeepSeek Harness repository.

## License

[MIT](https://github.com/bruc3van/dsh-market-pro/blob/master/LICENSE)
