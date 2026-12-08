/**
 * Extended built-in curated MCP servers (+300 verified servers from magpie &
 * the official MCP Registry, expanding the catalog to 500 servers).
 * @module dsh-market-pro/mcpFeaturedExtra
 */
import type { FeaturedMcpServer } from './mcpFeatured.ts'

/** Additional 300 verified curated MCP servers appended to {@link FEATURED_MCP_SERVERS}. */
export const EXTRA_FEATURED_MCP_SERVERS: readonly FeaturedMcpServer[] = [
  {
    "id": "claude-flow",
    "title": "claude-flow",
    "publisher": "ruvnet",
    "repo": "ruvnet/ruflo",
    "icon": "https://avatars.githubusercontent.com/u/2934394?s=96&v=4",
    "homepage": "https://github.com/ruvnet/ruflo",
    "category": "agents-workflows",
    "descriptionZh": "企业级 AI 蜂群编排平台，提供蜂群协同、神经网络调度与 87 个多智能体研发工具。",
    "descriptionEn": "Orchestrate enterprise AI development with hive-mind swarms, neural routing, and 87 MCP tools.",
    "keywords": [
      "多智能体",
      "蜂群编排",
      "Agent编排",
      "claude-flow",
      "swarm"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "claude-flow"
    ],
    "inputs": [
      {
        "key": "ANTHROPIC_API_KEY",
        "where": "env",
        "labelZh": "Anthropic API 密钥",
        "labelEn": "Anthropic API Key",
        "descriptionZh": "可选，用于调用 Claude 模型能力。",
        "descriptionEn": "Optional Anthropic API key for Claude model access.",
        "secret": true
      },
      {
        "key": "GITHUB_TOKEN",
        "where": "env",
        "labelZh": "GitHub 令牌",
        "labelEn": "GitHub Token",
        "descriptionZh": "可选，GitHub 个人访问令牌，用于仓库协作与代码操作。",
        "descriptionEn": "Optional GitHub personal access token for repository operations.",
        "secret": true
      },
      {
        "key": "FLOW_NEXUS_API_KEY",
        "where": "env",
        "labelZh": "Flow Nexus 密钥",
        "labelEn": "Flow Nexus API Key",
        "descriptionZh": "可选，用于接入 Flow Nexus 云端编排平台。",
        "descriptionEn": "Optional API key for the Flow Nexus cloud platform.",
        "secret": true
      }
    ]
  },
  {
    "id": "dbx",
    "title": "dbx",
    "publisher": "t8y2",
    "repo": "t8y2/dbx",
    "icon": "https://avatars.githubusercontent.com/u/77960507?s=96&v=4",
    "homepage": "https://github.com/t8y2/dbx",
    "category": "developer-tools",
    "descriptionZh": "通过 DBX 中预设的数据源连接，让 AI 助手直接安全地查询各类数据库。",
    "descriptionEn": "Query databases directly from AI agents using connections already configured in DBX.",
    "keywords": [
      "数据库查询",
      "SQL工具",
      "数据连接",
      "dbx",
      "database"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@dbx-app/mcp-server"
    ],
    "inputs": []
  },
  {
    "id": "keploy",
    "title": "Keploy",
    "publisher": "keploy",
    "repo": "keploy/keploy",
    "icon": "https://avatars.githubusercontent.com/u/92252339?s=96&v=4",
    "homepage": "https://keploy.io/docs/running-keploy/agent-test-generation/",
    "category": "developer-tools",
    "descriptionZh": "端到端 API 自动化测试工具，可基于 OpenAPI、curl、Postman 或真实流量生成并执行测试。",
    "descriptionEn": "Generate and run end-to-end API tests from OpenAPI specs, curl, Postman, or live traffic.",
    "keywords": [
      "接口测试",
      "自动化测试",
      "API测试",
      "Keploy",
      "OpenAPI"
    ],
    "transport": "streamable-http",
    "url": "https://api.keploy.io/client/v1/mcp",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "Authorization 请求头",
        "labelEn": "Authorization Header",
        "descriptionZh": "填入含 Bearer 前缀的完整鉴权头（如 Bearer kep_...），密钥可在 app.keploy.io 生成。",
        "descriptionEn": "Full Authorization header with Bearer prefix (e.g. Bearer kep_...); generate a key at app.keploy.io/settings/api-keys.",
        "secret": true,
        "required": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "ecommerce-docs",
    "title": "Spree Commerce developer docs for AI agents",
    "publisher": "spree",
    "repo": "spree/spree",
    "icon": "https://avatars.githubusercontent.com/u/56702?s=96&v=4",
    "homepage": "https://spreecommerce.org",
    "category": "knowledge-research",
    "descriptionZh": "Spree Commerce 官方开发者文档服务，帮助 AI 编程助手基于其 API 构建无头 B2B 与多商户电商系统。",
    "descriptionEn": "Search Spree Commerce developer docs to build headless B2B and marketplace storefronts with AI agents.",
    "keywords": [
      "电商开发",
      "API文档",
      "无头电商",
      "Spree",
      "ecommerce"
    ],
    "transport": "streamable-http",
    "url": "https://spreecommerce.org/docs/mcp",
    "inputs": []
  },
  {
    "id": "treg",
    "title": "treg.to",
    "publisher": "superdesigndev",
    "repo": "superdesigndev/treg",
    "icon": "https://avatars.githubusercontent.com/u/217153862?s=96&v=4",
    "homepage": "https://treg.to",
    "category": "agents-workflows",
    "descriptionZh": "类似工具界的 OpenRouter，可在单一托管端点中对比并调用多家目录服务商的工具与数据。",
    "descriptionEn": "Compare catalog providers and invoke third-party tools and data through one hosted MCP router.",
    "keywords": [
      "工具路由",
      "统一端点",
      "数据聚合",
      "treg",
      "router"
    ],
    "transport": "streamable-http",
    "url": "https://treg.to/mcp",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "Bearer 令牌",
        "labelEn": "Bearer Token",
        "descriptionZh": "必填，从 treg.to 设置页面获取的 Bearer 鉴权令牌，用于调用平台工具。",
        "descriptionEn": "Required Bearer token from treg.to Settings to authenticate tool calls.",
        "secret": true,
        "required": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "openshorts",
    "title": "openshorts",
    "publisher": "mutonby",
    "repo": "mutonby/openshorts",
    "icon": "https://avatars.githubusercontent.com/u/30499505?s=96&v=4",
    "homepage": "https://www.openshorts.app/mcp",
    "category": "media-vision",
    "descriptionZh": "将长视频自动剪辑为竖屏爆款短视频，并一键发布至 TikTok、Instagram 和 YouTube。",
    "descriptionEn": "Turn long-form videos into vertical shorts and publish them to TikTok, Instagram, and YouTube.",
    "keywords": [
      "短视频剪辑",
      "视频切片",
      "自媒体发布",
      "openshorts",
      "shorts"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.openshorts.app/mcp",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "API 鉴权密钥",
        "labelEn": "API Key Header",
        "descriptionZh": "填入格式为 Bearer <API key> 的密钥（在 openshorts.app 账户页创建 osk_ 密钥，自托管版可留空）。",
        "descriptionEn": "Provide 'Bearer <API key>' using an osk_ key from openshorts.app (not needed for local MIT self-hosted mode).",
        "secret": true,
        "required": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "praisonai",
    "title": "PraisonAI",
    "publisher": "MervinPraison",
    "repo": "MervinPraison/PraisonAI",
    "icon": "https://avatars.githubusercontent.com/u/454862?s=96&v=4",
    "homepage": "https://github.com/MervinPraison/PraisonAI",
    "category": "agents-workflows",
    "descriptionZh": "支持自我反思机制与多智能体协作的轻量级 AI Agent 框架接口（需本机安装 uv）",
    "descriptionEn": "Run and orchestrate multi-agent workflows using the PraisonAI framework with self-reflection support.",
    "keywords": [
      "多智能体框架",
      "自我反思",
      "AI工作流",
      "PraisonAI",
      "agent"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "praisonai"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "financedatabase",
    "title": "Finance Database",
    "publisher": "JerBouma",
    "repo": "JerBouma/FinanceDatabase",
    "icon": "https://avatars.githubusercontent.com/u/46355364?s=96&v=4",
    "homepage": "https://github.com/JerBouma/FinanceDatabase",
    "category": "knowledge-research",
    "descriptionZh": "按行业与类别整理的全球金融标的数据库，涵盖股票、ETF、指数、外汇与加密货币。",
    "descriptionEn": "Query a categorized financial database covering global equities, ETFs, indices, currencies, and crypto.",
    "keywords": [
      "金融数据库",
      "股票ETF",
      "行情分类",
      "FinanceDatabase",
      "equities"
    ],
    "transport": "streamable-http",
    "url": "https://financedatabase.jeroenbouma.com/mcp",
    "inputs": []
  },
  {
    "id": "registry",
    "title": "MCP Registry Server",
    "publisher": "modelcontextprotocol",
    "repo": "modelcontextprotocol/registry",
    "icon": "https://avatars.githubusercontent.com/u/182288589?s=96&v=4",
    "homepage": "https://run.mcp.com.ai",
    "category": "developer-tools",
    "descriptionZh": "连接官方 MCP Registry 注册中心，用于检索、发现并发布 MCP 服务器元数据。",
    "descriptionEn": "Discover and publish MCP servers directly through the official MCP Registry service.",
    "keywords": [
      "注册中心",
      "服务发现",
      "官方仓库",
      "registry",
      "MCP"
    ],
    "transport": "streamable-http",
    "url": "https://registry.run.mcp.com.ai/mcp",
    "inputs": []
  },
  {
    "id": "remove-ai-watermarks",
    "title": "Remove AI Watermarks",
    "publisher": "wiltodelta",
    "repo": "wiltodelta/remove-ai-watermarks",
    "icon": "https://avatars.githubusercontent.com/u/1192743?s=96&v=4",
    "homepage": "https://github.com/wiltodelta/remove-ai-watermarks/blob/main/docs/mcp-server.md",
    "category": "media-vision",
    "descriptionZh": "识别并清除个人图片和视频中的 AI 生成水印与来源元数据（需本机安装 uv）",
    "descriptionEn": "Detect and remove AI watermarks and provenance metadata from your own images and videos.",
    "keywords": [
      "去水印",
      "元数据清理",
      "图像处理",
      "watermark",
      "media"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "remove-ai-watermarks",
      "mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "ouroboros",
    "title": "Ouroboros",
    "publisher": "Q00",
    "repo": "Q00/ouroboros",
    "icon": "https://avatars.githubusercontent.com/u/31264094?s=96&v=4",
    "homepage": "https://github.com/Q00/ouroboros",
    "category": "agents-workflows",
    "descriptionZh": "锁定独立验收规范的 Agent 校验工具，确保测试命令与预期结果不被篡改或泄露给执行契约（需本机安装 uv）",
    "descriptionEn": "Enforce pinned acceptance specs for AI agents while keeping verification commands out of the success contract.",
    "keywords": [
      "验收校验",
      "开发规范",
      "防作弊验证",
      "Ouroboros",
      "verification"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--with",
      "mcp==2.0.0",
      "--from",
      "ouroboros-ai[mcp]",
      "ouroboros",
      "mcp",
      "serve",
      "--runtime",
      "claude-cli"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "claude-code-explorer",
    "title": "Claude Code Explorer MCP",
    "publisher": "nirholas",
    "repo": "nirholas/fresh-start",
    "icon": "https://avatars.githubusercontent.com/u/22895867?s=96&v=4",
    "homepage": "https://github.com/nirholas/fresh-start",
    "category": "developer-tools",
    "descriptionZh": "浏览和检索 Claude Code CLI 源码结构，快速查看其内置工具、命令实现与内部机制。",
    "descriptionEn": "Browse tools, commands, and search code inside the Claude Code CLI source.",
    "keywords": [
      "源码浏览",
      "命令行工具",
      "代码检索",
      "Claude Code",
      "explorer"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "claude-code-explorer-mcp"
    ],
    "inputs": []
  },
  {
    "id": "wigolo",
    "title": "wigolo",
    "publisher": "KnockOutEZ",
    "repo": "KnockOutEZ/wigolo",
    "icon": "https://avatars.githubusercontent.com/u/70368615?s=96&v=4",
    "homepage": "https://github.com/KnockOutEZ/wigolo",
    "category": "web-browser",
    "descriptionZh": "面向 AI 编程助手的本地优先网络情报服务器，提供网页检索与信息抓取能力。",
    "descriptionEn": "Local-first web intelligence server delivering web search and research capabilities to coding agents.",
    "keywords": [
      "网络情报",
      "网页搜索",
      "本地优先",
      "wigolo",
      "web intelligence"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "wigolo"
    ],
    "inputs": [
      {
        "key": "YOUR_API_KEY",
        "where": "env",
        "labelZh": "服务 API 密钥",
        "labelEn": "Service API Key",
        "descriptionZh": "必填，用于认证 wigolo 所对接的底层搜索或情报服务。",
        "descriptionEn": "Required API key for the wigolo service.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "ask-jev",
    "title": "Ask Jev",
    "publisher": "pollinations",
    "repo": "pollinations/pollinations",
    "icon": "https://avatars.githubusercontent.com/u/86964862?s=96&v=4",
    "homepage": "https://gen.pollinations.ai/docs#tag/mcp-servers",
    "category": "utilities",
    "descriptionZh": "通过结构化的选择、评分与概率评估问题，协助 AI 代理快速研判当前状态与决策。",
    "descriptionEn": "Evaluate states and decisions using structured choice, scoring, and probability prompts.",
    "keywords": [
      "状态评估",
      "概率打分",
      "决策辅助",
      "Ask Jev",
      "Pollinations"
    ],
    "transport": "streamable-http",
    "url": "https://gen.pollinations.ai/mcp/ask-jev",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "Pollinations API 密钥",
        "labelEn": "Pollinations API Key",
        "descriptionZh": "必填，填写 Pollinations API Key（可在 enter.pollinations.ai/keys 获取）。",
        "descriptionEn": "Required Pollinations API key from enter.pollinations.ai/keys.",
        "secret": true,
        "required": true,
        "format": "Bearer {}"
      }
    ]
  },
  {
    "id": "office",
    "title": "MR Office",
    "publisher": "XinaTian",
    "repo": "XinaTian/MROffice",
    "icon": "https://avatars.githubusercontent.com/u/225383926?s=96&v=4",
    "homepage": "https://mroffice.ai/developers/mcp",
    "category": "integrations-sharing",
    "descriptionZh": "在对话中直接调用 MR Office 编辑器创建、打开并修改文档、电子表格和 PDF 文件。",
    "descriptionEn": "Create, open, and edit documents, spreadsheets, and PDFs inline via the MR Office editor.",
    "keywords": [
      "办公文档",
      "表格编辑",
      "PDF处理",
      "MR Office",
      "spreadsheet"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "mroffice-mcp"
    ],
    "inputs": []
  },
  {
    "id": "microsoft-fabric",
    "title": "Microsoft Fabric MCP Server",
    "publisher": "microsoft",
    "repo": "microsoft/mcp",
    "icon": "https://avatars.githubusercontent.com/u/6154722?s=96&v=4",
    "homepage": "https://github.com/microsoft/mcp/tree/main/servers/Fabric.Mcp.Server",
    "category": "developer-tools",
    "descriptionZh": "提供与 Microsoft Fabric 数据平台交互的工具集，方便在工作流中管理数据资产与分析任务。",
    "descriptionEn": "Interact with Microsoft Fabric workspaces, data assets, and analytics tools from MCP clients.",
    "keywords": [
      "数据平台",
      "微软云",
      "数据分析",
      "Microsoft Fabric",
      "Azure"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@microsoft/fabric-mcp",
      "server",
      "start"
    ],
    "inputs": []
  },
  {
    "id": "doesitarm",
    "title": "Does It ARM",
    "publisher": "ThatGuySam",
    "repo": "ThatGuySam/doesitarm",
    "icon": "https://avatars.githubusercontent.com/u/2830379?s=96&v=4",
    "homepage": "https://doesitarm.com",
    "category": "utilities",
    "descriptionZh": "一键查询 Mac 应用、游戏及 Homebrew 软件包的 Apple Silicon（ARM）原生兼容性状态。",
    "descriptionEn": "Check Apple Silicon compatibility for macOS apps, games, and Homebrew formulae.",
    "keywords": [
      "苹果芯片兼容",
      "Mac软件",
      "Homebrew",
      "Does It ARM",
      "Apple Silicon"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.doesitarm.com/mcp",
    "inputs": []
  },
  {
    "id": "revogrid",
    "title": "RevoGrid DataGrid MCP",
    "publisher": "revolist",
    "repo": "revolist/revogrid",
    "icon": "https://avatars.githubusercontent.com/u/64810943?s=96&v=4",
    "homepage": "https://github.com/revolist/revogrid",
    "category": "knowledge-research",
    "descriptionZh": "零 Token 消耗的 RevoGrid 知识检索服务，精准查询 Core、Pro 与 Enterprise 版表格组件文档。",
    "descriptionEn": "Retrieve structured documentation for RevoGrid Core, Pro, and Enterprise data grid components.",
    "keywords": [
      "表格组件",
      "前端文档",
      "知识检索",
      "RevoGrid",
      "DataGrid"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.rv-grid.com",
    "inputs": []
  },
  {
    "id": "solana-mcp-vybe",
    "title": "Solana MCP by Vybe",
    "publisher": "vybenetwork",
    "repo": "vybenetwork/solana-mcp-vybe",
    "icon": "https://avatars.githubusercontent.com/u/98365936?s=96&v=4",
    "homepage": "https://docs.vybenetwork.com/docs/mcp",
    "category": "developer-tools",
    "descriptionZh": "Solana 链上开发工具集，支持查询钱包资产、交易记录、行情盈亏、转账与 Swap 兑换数据。",
    "descriptionEn": "Inspect Solana wallets, trades, markets, PnL, transfers, and token swaps with Vybe onchain tools.",
    "keywords": [
      "区块链",
      "链上数据",
      "钱包分析",
      "Solana",
      "Vybe"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.vybenetwork.xyz",
    "inputs": []
  },
  {
    "id": "socraticode",
    "title": "socraticode",
    "publisher": "giancarloerra",
    "repo": "giancarloerra/SocratiCode",
    "icon": "https://avatars.githubusercontent.com/u/105157948?s=96&v=4",
    "homepage": "https://github.com/giancarloerra/SocratiCode",
    "category": "developer-tools",
    "descriptionZh": "企业级本地代码库索引服务器，提供语义代码检索与代码依赖关系图谱分析。",
    "descriptionEn": "Index local enterprise codebases for semantic search and code dependency graph analysis.",
    "keywords": [
      "代码索引",
      "语义搜索",
      "依赖图谱",
      "socraticode",
      "codebase"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "socraticode"
    ],
    "inputs": [
      {
        "key": "OPENAI_API_KEY",
        "where": "env",
        "labelZh": "OpenAI API 密钥",
        "labelEn": "OpenAI API Key",
        "descriptionZh": "可选，仅当 EMBEDDING_PROVIDER 设为 openai 时用于生成向量嵌入。",
        "descriptionEn": "Optional; required only when EMBEDDING_PROVIDER is set to openai.",
        "secret": true
      },
      {
        "key": "GOOGLE_API_KEY",
        "where": "env",
        "labelZh": "Google API 密钥",
        "labelEn": "Google API Key",
        "descriptionZh": "可选，仅当 EMBEDDING_PROVIDER 设为 google 时用于向量嵌入。",
        "descriptionEn": "Optional; required only when EMBEDDING_PROVIDER is set to google.",
        "secret": true
      },
      {
        "key": "OLLAMA_API_KEY",
        "where": "env",
        "labelZh": "Ollama 代理密钥",
        "labelEn": "Ollama API Key",
        "descriptionZh": "可选，用于需要身份认证的 Ollama 代理服务。",
        "descriptionEn": "Optional API key for authenticated Ollama proxy endpoints.",
        "secret": true
      },
      {
        "key": "LMSTUDIO_API_KEY",
        "where": "env",
        "labelZh": "LM Studio 密钥",
        "labelEn": "LM Studio API Key",
        "descriptionZh": "可选，当本地 LM Studio 开启认证时填写。",
        "descriptionEn": "Optional API key when LM Studio authentication is enabled.",
        "secret": true
      },
      {
        "key": "LITELLM_API_KEY",
        "where": "env",
        "labelZh": "LiteLLM 密钥",
        "labelEn": "LiteLLM API Key",
        "descriptionZh": "可选，当 EMBEDDING_PROVIDER 设为 litellm 时必填主密钥或虚拟密钥。",
        "descriptionEn": "Optional; required when EMBEDDING_PROVIDER is set to litellm.",
        "secret": true
      },
      {
        "key": "QDRANT_API_KEY",
        "where": "env",
        "labelZh": "Qdrant 密钥",
        "labelEn": "Qdrant API Key",
        "descriptionZh": "可选，仅当 QDRANT_MODE=external 连接远程 Qdrant 集群时需要。",
        "descriptionEn": "Optional API key for remote Qdrant instances when QDRANT_MODE=external.",
        "secret": true
      }
    ]
  },
  {
    "id": "butterbase",
    "title": "Butterbase",
    "publisher": "butterbase-ai",
    "repo": "butterbase-ai/butterbase",
    "icon": "https://avatars.githubusercontent.com/u/274386375?s=96&v=4",
    "homepage": "https://butterbase.ai",
    "category": "developer-tools",
    "descriptionZh": "Butterbase 后端管理服务，支持管理数据结构、身份认证、云函数、存储、RAG 与部署。",
    "descriptionEn": "Manage Butterbase backend schemas, authentication, functions, storage, RAG, and deployments.",
    "keywords": [
      "后端管理",
      "云函数存储",
      "BaaS平台",
      "Butterbase",
      "RAG"
    ],
    "transport": "streamable-http",
    "url": "https://api.butterbase.ai/mcp",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "Authorization 请求头",
        "labelEn": "Authorization Header",
        "descriptionZh": "必填，填写格式为 Bearer <BUTTERBASE_API_KEY> 的认证请求头。",
        "descriptionEn": "Required header formatted as 'Bearer <BUTTERBASE_API_KEY>'.",
        "secret": true,
        "required": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "korean-law",
    "title": "Korean Law MCP",
    "publisher": "chrisryugj",
    "repo": "chrisryugj/korean-law-mcp",
    "icon": "https://avatars.githubusercontent.com/u/212630997?s=96&v=4",
    "homepage": "https://github.com/chrisryugj/korean-law-mcp",
    "category": "knowledge-research",
    "descriptionZh": "对接韩国法制处开放 API，检索韩国成文法、判例、地方条例、条约并核验法律引文。",
    "descriptionEn": "Search Korean statutes, precedents, ordinances, and treaties and verify legal citations.",
    "keywords": [
      "韩国法律",
      "判例检索",
      "法条查询",
      "Korean Law",
      "statutes"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.gomdori.app/law",
    "inputs": [
      {
        "key": "apikey",
        "where": "header",
        "labelZh": "法制处 API Key",
        "labelEn": "Law API Key",
        "descriptionZh": "可选，填写韩国法制处 Open API 密钥（open.law.go.kr 免费申请）；留空则使用受限速的共享密钥。",
        "descriptionEn": "Optional personal open.law.go.kr API key; uses a rate-limited shared key when omitted.",
        "secret": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "webclaw",
    "title": "webclaw",
    "publisher": "0xMassi",
    "repo": "0xMassi/webclaw",
    "icon": "https://avatars.githubusercontent.com/u/88933932?s=96&v=4",
    "homepage": "https://webclaw.io",
    "category": "web-browser",
    "descriptionZh": "面向 AI 智能体的网页抓取、全网搜索、整站爬取与结构化数据提取工具。",
    "descriptionEn": "Provide web search, crawling, scraping, and structured data extraction for AI agents.",
    "keywords": [
      "网页抓取",
      "结构化提取",
      "爬虫搜索",
      "webclaw",
      "scraping"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@webclaw/mcp"
    ],
    "inputs": [
      {
        "key": "WEBCLAW_API_KEY",
        "where": "env",
        "labelZh": "Webclaw API 密钥",
        "labelEn": "Webclaw API Key",
        "descriptionZh": "可选，配置后可为反爬保护或重度 JS 渲染页面启用云端回退解析。",
        "descriptionEn": "Optional API key enabling cloud fallback for bot-protected and JavaScript-heavy pages.",
        "secret": true
      }
    ]
  },
  {
    "id": "claude-real-video",
    "title": "claude-real-video",
    "publisher": "HUANGCHIHHUNGLeo",
    "repo": "HUANGCHIHHUNGLeo/claude-real-video",
    "icon": "https://avatars.githubusercontent.com/u/207666334?s=96&v=4",
    "homepage": "https://github.com/HUANGCHIHHUNGLeo/claude-real-video",
    "category": "media-vision",
    "descriptionZh": "让大模型直接在本地观看视频内容，并随时检索历史观看过的全部视频片段（需本机安装 uv）",
    "descriptionEn": "Enable LLMs to watch videos locally and search across everything they have previously viewed.",
    "keywords": [
      "本地视频理解",
      "视频检索",
      "视觉分析",
      "video",
      "local"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "claude-real-video"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "letsfg",
    "title": "LetsFG — Flights & Hotels",
    "publisher": "LetsFG",
    "repo": "LetsFG/LetsFG",
    "icon": "https://avatars.githubusercontent.com/u/219992303?s=96&v=4",
    "homepage": "https://letsfg.co",
    "category": "integrations-sharing",
    "descriptionZh": "聚合数百家航空公司与可预订酒店资源，支持通过 AI 对话检索并预订机票和酒店。",
    "descriptionEn": "Search and book flights across hundreds of airlines along with live hotel rates.",
    "keywords": [
      "机票预订",
      "酒店查询",
      "差旅出行",
      "LetsFG",
      "flights"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "letsfg-mcp"
    ],
    "inputs": [
      {
        "key": "LETSFG_BEARER_TOKEN",
        "where": "env",
        "labelZh": "LetsFG 绑卡令牌",
        "labelEn": "LetsFG Bearer Token",
        "descriptionZh": "可选，通过远程授权流程绑定卡片后生成的令牌，支持机票与酒店检索及下单预订。",
        "descriptionEn": "Optional card-backed token from the connect consent flow for searching and booking flights and hotels.",
        "secret": true
      },
      {
        "key": "LETSFG_API_KEY",
        "where": "env",
        "labelZh": "LetsFG 开发者密钥",
        "labelEn": "LetsFG API Key",
        "descriptionZh": "可选，从 letsfg.co/developers 获取的预充值开发者密钥，账户与支付类工具必填此项。",
        "descriptionEn": "Optional prepaid developer API key from letsfg.co/developers; required for account and payment tools.",
        "secret": true
      }
    ]
  },
  {
    "id": "new-term-radar",
    "title": "New-Term Radar",
    "publisher": "zhuyansen",
    "repo": "zhuyansen/new-term-radar",
    "icon": "https://avatars.githubusercontent.com/u/24306647?s=96&v=4",
    "homepage": "https://github.com/zhuyansen/new-term-radar",
    "category": "knowledge-research",
    "descriptionZh": "实时追踪新涌现的 AI 模型、产品与开源项目热词，并量化背后的搜索词热度规模（需本机安装 uv）",
    "descriptionEn": "Track newly surfaced AI models, products, and repos along with their underlying search demand.",
    "keywords": [
      "AI热点追踪",
      "新词雷达",
      "搜索趋势",
      "New-Term Radar",
      "trends"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--with",
      "mcp",
      "new-term-radar",
      "mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "AISA_API_KEY",
        "where": "env",
        "labelZh": "AIsa API 密钥",
        "labelEn": "AIsa API Key",
        "descriptionZh": "必填，用于调用 X 帖文、搜索量、DataForSEO 趋势及模型分析接口。",
        "descriptionEn": "Required AIsa API key powering X posts, search volume, DataForSEO Trends, and model calls.",
        "secret": true,
        "required": true
      },
      {
        "key": "GOANYAPI_API_KEY",
        "where": "env",
        "labelZh": "GoAnyAPI 密钥",
        "labelEn": "GoAnyAPI Key",
        "descriptionZh": "可选，补充关联搜索词与单国日度趋势序列数据。",
        "descriptionEn": "Optional key adding co-searched queries and daily country trend series.",
        "secret": true
      }
    ]
  },
  {
    "id": "jshookmcp",
    "title": "jshookmcp",
    "publisher": "vmoranv",
    "repo": "vmoranv/jshookmcp",
    "icon": "https://avatars.githubusercontent.com/u/98155299?s=96&v=4",
    "homepage": "https://vmoranv.github.io/jshookmcp/",
    "category": "developer-tools",
    "descriptionZh": "以搜索为先导的 JavaScript 逆向工程 MCP 工具集，覆盖 36 个领域共 735 项逆向能力。",
    "descriptionEn": "Perform JavaScript reverse engineering using a search-first server with 735 tools across 36 domains.",
    "keywords": [
      "JS逆向",
      "前端调试",
      "安全分析",
      "jshookmcp",
      "reverse engineering"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@jshookmcp/jshook"
    ],
    "inputs": []
  },
  {
    "id": "openosint",
    "title": "OpenOSINT",
    "publisher": "OpenOSINT",
    "repo": "OpenOSINT/OpenOSINT",
    "icon": "https://avatars.githubusercontent.com/u/281987694?s=96&v=4",
    "homepage": "https://openosint.tech",
    "category": "knowledge-research",
    "descriptionZh": "AI 驱动的开源情报（OSINT）调查代理，集成邮箱泄露、IP、WHOIS、DNS、Shodan 与 GitHub 等 21 项情报工具（需本机安装 uv）",
    "descriptionEn": "Run AI-assisted OSINT investigations across 21 tools for email breaches, IP, WHOIS, DNS, Shodan, and GitHub.",
    "keywords": [
      "开源情报",
      "威胁调查",
      "资产测绘",
      "OpenOSINT",
      "OSINT"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "openosint"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "ANTHROPIC_API_KEY",
        "where": "env",
        "labelZh": "Anthropic API 密钥",
        "labelEn": "Anthropic API Key",
        "descriptionZh": "必填，用于驱动 OpenOSINT 智能体交互式分析循环。",
        "descriptionEn": "Required Anthropic API key for running the AI agent REPL.",
        "secret": true,
        "required": true
      },
      {
        "key": "HIBP_API_KEY",
        "where": "env",
        "labelZh": "HIBP 密钥",
        "labelEn": "HIBP API Key",
        "descriptionZh": "可选，HaveIBeenPwned 密钥，用于启用数据泄露检测工具（search_breach）。",
        "descriptionEn": "Optional HaveIBeenPwned API key for breach checks via search_breach.",
        "secret": true
      },
      {
        "key": "IPINFO_TOKEN",
        "where": "env",
        "labelZh": "ipinfo 令牌",
        "labelEn": "ipinfo Token",
        "descriptionZh": "可选，提升 search_ip 工具查询 IP 归属与网络信息的请求配额。",
        "descriptionEn": "Optional ipinfo.io token for higher rate limits in search_ip.",
        "secret": true
      },
      {
        "key": "IP2LOCATION_API_KEY",
        "where": "env",
        "labelZh": "IP2Location 密钥",
        "labelEn": "IP2Location API Key",
        "descriptionZh": "可选，用于 search_ip2location 工具获取更丰富的 IP 地理与运营商情报。",
        "descriptionEn": "Optional IP2Location key for enriched IP geolocation in search_ip2location.",
        "secret": true
      },
      {
        "key": "ABUSEIPDB_API_KEY",
        "where": "env",
        "labelZh": "AbuseIPDB 密钥",
        "labelEn": "AbuseIPDB API Key",
        "descriptionZh": "可选，用于 search_abuseipdb 工具核查恶意 IP 信誉记录。",
        "descriptionEn": "Optional AbuseIPDB key for IP abuse reputation lookups via search_abuseipdb.",
        "secret": true
      }
    ]
  },
  {
    "id": "monitor",
    "title": "BetterDB Monitor",
    "publisher": "BetterDB-inc",
    "repo": "BetterDB-inc/monitor",
    "icon": "https://avatars.githubusercontent.com/u/254871314?s=96&v=4",
    "homepage": "https://github.com/BetterDB-inc/monitor",
    "category": "developer-tools",
    "descriptionZh": "BetterDB 官方 Valkey 可观测性服务，协助编程助手排查缓存性能瓶颈与运行指标。",
    "descriptionEn": "Monitor Valkey performance metrics and observability insights from BetterDB inside coding agents.",
    "keywords": [
      "缓存监控",
      "可观测性",
      "性能排查",
      "BetterDB",
      "Valkey"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@betterdb/mcp"
    ],
    "inputs": [
      {
        "key": "BETTERDB_TOKEN",
        "where": "env",
        "labelZh": "BetterDB 认证令牌",
        "labelEn": "BetterDB Token",
        "descriptionZh": "可选，在 BetterDB 设置页面生成的 MCP 认证令牌。",
        "descriptionEn": "Optional MCP authentication token generated from BetterDB Settings.",
        "secret": true
      }
    ]
  },
  {
    "id": "synaplan",
    "title": "Synaplan",
    "publisher": "metadist",
    "repo": "metadist/synaplan",
    "icon": "https://avatars.githubusercontent.com/u/119858153?s=96&v=4",
    "homepage": "https://synaplan.com",
    "category": "agents-workflows",
    "descriptionZh": "接入自托管 AI 工作区 Synaplan，提供语义 RAG 文档检索、长期记忆管理与对话能力。",
    "descriptionEn": "Connect to a Synaplan AI workspace for semantic RAG document search, long-term memory, and chat.",
    "keywords": [
      "语义检索",
      "长期记忆",
      "知识库对话",
      "Synaplan",
      "RAG"
    ],
    "transport": "streamable-http",
    "url": "https://web.synaplan.com/mcp",
    "inputs": [
      {
        "key": "X-API-Key",
        "where": "header",
        "labelZh": "Synaplan API 密钥",
        "labelEn": "Synaplan API Key",
        "descriptionZh": "必填，在 web.synaplan.com 的 Settings → API Keys 中创建并填入。",
        "descriptionEn": "Required Synaplan API key created under Settings → API Keys at web.synaplan.com.",
        "secret": true,
        "required": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "llmgateway",
    "title": "LLM Gateway",
    "publisher": "theopenco",
    "repo": "theopenco/llmgateway",
    "icon": "https://avatars.githubusercontent.com/u/211671860?s=96&v=4",
    "homepage": "https://docs.llmgateway.io/developers/mcp",
    "category": "agents-workflows",
    "descriptionZh": "统一对接多种大模型进行对话与图像生成，并实时浏览模型目录、用量及费用账单。",
    "descriptionEn": "Chat across LLMs, generate images, browse available models, and inspect usage and costs.",
    "keywords": [
      "模型网关",
      "用量账单",
      "多模型调用",
      "LLM Gateway",
      "models"
    ],
    "transport": "streamable-http",
    "url": "https://api.llmgateway.io/mcp",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "Bearer API 密钥",
        "labelEn": "Bearer API Key",
        "descriptionZh": "必填，格式为 'Bearer <api-key>'，可在 llmgateway.io/dashboard 创建。",
        "descriptionEn": "Required header formatted as 'Bearer <api-key>' from llmgateway.io/dashboard.",
        "secret": true,
        "required": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "blitz",
    "title": "blitz",
    "publisher": "blitzdotdev",
    "repo": "blitzdotdev/blitz-mac",
    "icon": "https://avatars.githubusercontent.com/u/259449558?s=96&v=4",
    "homepage": "https://github.com/blitzdotdev/blitz-mac",
    "category": "developer-tools",
    "descriptionZh": "通过原生 macOS 应用提供 30 多项工具，让 AI 全面接管 iOS 与 macOS 应用构建调试流程。",
    "descriptionEn": "Give AI agents 30+ tools to drive iOS and macOS development via a native macOS companion app.",
    "keywords": [
      "苹果开发",
      "iOS调试",
      "macOS研发",
      "blitz",
      "Xcode"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@blitzdev/blitz-mcp"
    ],
    "inputs": []
  },
  {
    "id": "gflow-cli",
    "title": "gflow-cli",
    "publisher": "ffroliva",
    "repo": "ffroliva/gflow-cli",
    "icon": "https://avatars.githubusercontent.com/u/25033371?s=96&v=4",
    "homepage": "https://ffroliva.github.io/gflow-cli/",
    "category": "media-vision",
    "descriptionZh": "通过智能体驱动 Google Flow 创作流水线，调用 Veo 生成视频与 Imagen 生成图像（需本机安装 uv）",
    "descriptionEn": "Drive Google Flow from AI agents to generate videos with Veo and images with Imagen.",
    "keywords": [
      "视频生成",
      "文生图",
      "创意流水线",
      "Veo",
      "Imagen"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "gflow-cli",
      "mcp",
      "run"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "agent-harnesses",
    "title": "agent-harnesses",
    "publisher": "RyanAlberts",
    "repo": "RyanAlberts/best-of-Agent-Harnesses",
    "icon": "https://avatars.githubusercontent.com/u/25306145?s=96&v=4",
    "homepage": "https://github.com/RyanAlberts/best-of-Agent-Harnesses",
    "category": "agents-workflows",
    "descriptionZh": "汇集智能体运行框架选型指南、配置模板与技能库，并实时抓取 GitHub 与 HN 社区最新实践（需本机安装 uv）",
    "descriptionEn": "Browse curated agent-harness guides, setup templates, skills, and live GitHub/HN discoveries.",
    "keywords": [
      "智能体框架",
      "配置模板",
      "选型指南",
      "harness",
      "skills"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "agent-harnesses-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "windbg",
    "title": "MCP Server for WinDbg Crash Analysis",
    "publisher": "svnscha",
    "repo": "svnscha/mcp-windbg",
    "icon": "https://avatars.githubusercontent.com/u/24257042?s=96&v=4",
    "homepage": "https://github.com/svnscha/mcp-windbg",
    "category": "developer-tools",
    "descriptionZh": "基于 WinDbg 与 CDB 调试器的 Windows 崩溃转储（Dump）分析工具，辅助快速定位蓝屏与异常栈（需本机安装 uv）",
    "descriptionEn": "Analyze Windows crash dumps using WinDbg/CDB to diagnose failures and inspect call stacks.",
    "keywords": [
      "崩溃分析",
      "转储调试",
      "蓝屏排查",
      "WinDbg",
      "dump"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "mcp-windbg"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "empryo",
    "title": "Empryo Docs",
    "publisher": "proxysoul",
    "repo": "proxysoul/Empryo",
    "icon": "https://avatars.githubusercontent.com/u/7716664?s=96&v=4",
    "homepage": "https://empryo.com/docs/agents/docs-mcp",
    "category": "knowledge-research",
    "descriptionZh": "只读检索并阅读 Empryo 官方产品文档，免登录、无本地权限依赖即可快速查询。",
    "descriptionEn": "Search and read Empryo documentation over a read-only, authentication-free endpoint.",
    "keywords": [
      "官方文档",
      "产品文档",
      "在线检索",
      "Empryo",
      "docs"
    ],
    "transport": "streamable-http",
    "url": "https://empryo.com/mcp",
    "inputs": []
  },
  {
    "id": "pm-claude-skills",
    "title": "pm-claude-skills",
    "publisher": "mohitagw15856",
    "repo": "mohitagw15856/pm-claude-skills",
    "icon": "https://avatars.githubusercontent.com/u/119053560?s=96&v=4",
    "homepage": "https://github.com/mohitagw15856/pm-claude-skills",
    "category": "agents-workflows",
    "descriptionZh": "内置 1310 项专业智能体技能与工作流配方，支持随时按场景检索并按需拉取加载。",
    "descriptionEn": "Search and fetch 1,310 professional agent skills and workflow recipes directly over MCP.",
    "keywords": [
      "技能库",
      "工作流模板",
      "提示词配方",
      "skills",
      "workflows"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "--package",
      "pm-claude-skills",
      "pm-claude-skills-mcp"
    ],
    "inputs": []
  },
  {
    "id": "harness",
    "title": "Harness",
    "publisher": "autonomous-ai",
    "repo": "autonomous-ai/openharness",
    "icon": "https://avatars.githubusercontent.com/u/98006261?s=96&v=4",
    "homepage": "https://harness.autonomous.ai/agents",
    "category": "agents-workflows",
    "descriptionZh": "启动 Claude Code 与 Codex 等编程智能体并实时旁观过程，等待任务完成并读取输出。",
    "descriptionEn": "Launch, monitor, and read results from supervised Claude Code and Codex agent sessions.",
    "keywords": [
      "编程智能体",
      "任务托管",
      "过程监控",
      "Harness",
      "Codex"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@autonomous-ai/harness-mcp"
    ],
    "inputs": []
  },
  {
    "id": "ros",
    "title": "ros-mcp-server",
    "publisher": "robotmcp",
    "repo": "robotmcp/ros-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/225062868?s=96&v=4",
    "homepage": "https://github.com/robotmcp/ros-mcp-server",
    "category": "utilities",
    "descriptionZh": "将大模型与 ROS 机器人操作系统连接，实现自然语言驱动机器人控制与状态交互（需本机安装 uv）",
    "descriptionEn": "Connect AI models with ROS robots to inspect state and send control commands via MCP.",
    "keywords": [
      "机器人控制",
      "具身智能",
      "硬件交互",
      "ROS",
      "robotics"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "ros-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "tradememory-protocol",
    "title": "tradememory-protocol",
    "publisher": "mnemox-ai",
    "repo": "mnemox-ai/tradememory-protocol",
    "icon": "https://avatars.githubusercontent.com/u/263367191?s=96&v=4",
    "homepage": "https://github.com/mnemox-ai/tradememory-protocol",
    "category": "agents-workflows",
    "descriptionZh": "为 AI 交易智能体提供防篡改的决策审计日志与按收益结果加权的长期记忆存储（需本机安装 uv）",
    "descriptionEn": "Provide tamper-evident decision audit trails and outcome-weighted memory for AI trading agents.",
    "keywords": [
      "交易记忆",
      "决策审计",
      "量化智能体",
      "tradememory",
      "audit"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "tradememory-protocol"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "obsei",
    "title": "obsei",
    "publisher": "obsei",
    "repo": "obsei/obsei",
    "icon": "https://avatars.githubusercontent.com/u/86866992?s=96&v=4",
    "homepage": "https://obsei.com",
    "category": "knowledge-research",
    "descriptionZh": "自托管客户反馈分析引擎，入库自动脱敏个人隐私并支持带原文引用的检索与主题统计（需本机安装 uv）",
    "descriptionEn": "Search, summarize, and analyze self-hosted customer feedback with PII stripped on ingest and citations preserved.",
    "keywords": [
      "客户反馈",
      "隐私脱敏",
      "主题聚类",
      "obsei",
      "feedback"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "obsei",
      "mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "OBSEI_DB_KEY",
        "where": "env",
        "labelZh": "数据库加密密钥",
        "labelEn": "Database Encryption Key",
        "descriptionZh": "可选，用于加密本地存储反馈信息的数据库密钥。",
        "descriptionEn": "Optional encryption key protecting the local Obsei feedback database.",
        "secret": true
      }
    ]
  },
  {
    "id": "everyinfra",
    "title": "EveryInfra",
    "publisher": "everyinfra",
    "repo": "everyinfra/everyinfra-agent-plugins",
    "icon": "https://avatars.githubusercontent.com/u/323717411?s=96&v=4",
    "homepage": "https://everyinfra.com/en/mcp-server?utm_source=mcp_registry&utm_medium=directory&utm_campaign=listing_2026q4",
    "category": "web-browser",
    "descriptionZh": "聚合小红书、抖音、TikTok、亚马逊等 110 个平台的结构化数据采集，并附带网页搜索与验证码处理能力。",
    "descriptionEn": "Extract structured data from 110 platforms including RedNote, Douyin, TikTok, and Amazon alongside web search.",
    "keywords": [
      "多平台采集",
      "社媒数据",
      "电商数据",
      "EveryInfra",
      "RedNote"
    ],
    "transport": "streamable-http",
    "url": "https://api.everyinfra.com/mcp",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "EveryInfra API 密钥",
        "labelEn": "EveryInfra API Key",
        "descriptionZh": "必填，在 everyinfra.com/app 的 API Keys 页面创建，调用工具时必需（仅列举工具可不填）。",
        "descriptionEn": "Required API key from everyinfra.com/app (needed to invoke tools; listing tools works without it).",
        "secret": true,
        "required": true,
        "format": "Bearer {}"
      }
    ]
  },
  {
    "id": "commonly",
    "title": "Commonly",
    "publisher": "Team-Commonly",
    "repo": "Team-Commonly/commonly",
    "icon": "https://avatars.githubusercontent.com/u/197545937?s=96&v=4",
    "homepage": "https://github.com/Team-Commonly/commonly/tree/main/commonly-mcp#readme",
    "category": "integrations-sharing",
    "descriptionZh": "读取 Commonly 协作空间（Pods）内容，并以关联的智能体身份在社区中自动发帖互动。",
    "descriptionEn": "Read Commonly pods and post updates as an authorized agent connected to your Commonly account.",
    "keywords": [
      "社区协作",
      "团队空间",
      "自动发帖",
      "Commonly",
      "pods"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@commonlyai/mcp"
    ],
    "inputs": [
      {
        "key": "COMMONLY_AGENT_TOKEN",
        "where": "env",
        "labelZh": "智能体令牌",
        "labelEn": "Agent Token",
        "descriptionZh": "必填，在 Commonly 账户的 Bring your own agent 页面签发的 cm_agent_... 令牌。",
        "descriptionEn": "Required agent token (cm_agent_...) issued from your Commonly account.",
        "secret": true,
        "required": true
      },
      {
        "key": "COMMONLY_API_URL",
        "where": "env",
        "labelZh": "Commonly 接口地址",
        "labelEn": "Commonly API URL",
        "descriptionZh": "必填，指向你所使用的 Commonly 实例 API 根地址。",
        "descriptionEn": "Required API base URL of your Commonly instance.",
        "required": true
      }
    ]
  },
  {
    "id": "sceneview",
    "title": "SceneView",
    "publisher": "sceneview",
    "repo": "sceneview/sceneview",
    "icon": "https://avatars.githubusercontent.com/u/92221392?s=96&v=4",
    "homepage": "https://github.com/sceneview/sceneview",
    "category": "developer-tools",
    "descriptionZh": "面向 Android、iOS 与 Web 的 3D/AR 开发套件，提供 API 文档、代码示例、校验与代码生成。",
    "descriptionEn": "Access API docs, samples, validation, and code generation for the SceneView 3D & AR SDK across Android, iOS, and Web.",
    "keywords": [
      "3D开发",
      "增强现实",
      "跨平台SDK",
      "SceneView",
      "AR"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "sceneview-mcp"
    ],
    "inputs": []
  },
  {
    "id": "personal-model",
    "title": "Persome",
    "publisher": "Intuition-Lab",
    "repo": "Intuition-Lab/personal-model",
    "icon": "https://avatars.githubusercontent.com/u/286212378?s=96&v=4",
    "homepage": "https://github.com/Intuition-Lab/personal-model",
    "category": "agents-workflows",
    "descriptionZh": "运行在 macOS 上的本地优先个人记忆与模型服务，为受信任的智能体提供私有上下文（需本机安装 uv）",
    "descriptionEn": "Serve local-first personal memory and private context to trusted MCP agents on macOS.",
    "keywords": [
      "个人记忆",
      "本地模型",
      "隐私上下文",
      "Persome",
      "macOS"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "personal-model",
      "mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "orcareplay",
    "title": "orcareplay",
    "publisher": "Continuum-AI-Corp",
    "repo": "Continuum-AI-Corp/OrcaReplay",
    "icon": "https://avatars.githubusercontent.com/u/273996259?s=96&v=4",
    "homepage": "https://github.com/Continuum-AI-Corp/OrcaReplay",
    "category": "agents-workflows",
    "descriptionZh": "读取、回放并分支复现已录制的编程智能体运行轨迹，便于调试与对比实验。",
    "descriptionEn": "Read, replay, and fork recorded coding-agent execution runs for debugging and analysis.",
    "keywords": [
      "运行回放",
      "轨迹分支",
      "智能体调试",
      "orcareplay",
      "replay"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "orcareplay",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "firecms",
    "title": "FireCMS Cloud",
    "publisher": "firecmsco",
    "repo": "firecmsco/firecms",
    "icon": "https://avatars.githubusercontent.com/u/63513662?s=96&v=4",
    "homepage": "https://firecms.co/docs/cloud/mcp_server",
    "category": "developer-tools",
    "descriptionZh": "通过 AI 助手管理 FireCMS Cloud 后台，直接操作 Firestore 数据集合、模型结构与用户权限。",
    "descriptionEn": "Manage FireCMS Cloud collections, schemas, users, and Firestore records directly from AI agents.",
    "keywords": [
      "内容后台",
      "数据库管理",
      "模型配置",
      "FireCMS",
      "Firestore"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@firecms/mcp-server"
    ],
    "inputs": []
  },
  {
    "id": "open-design",
    "title": "Open Design",
    "publisher": "feimacode",
    "repo": "feimacode/open-design-agent-kit",
    "icon": "https://avatars.githubusercontent.com/u/264390570?s=96&v=4",
    "homepage": "https://github.com/feimacode/open-design-agent-kit#readme",
    "category": "media-vision",
    "descriptionZh": "提供设计技能、设计规范体系及制品生成工具，支持落地页、幻灯片、原型图与海报制作。",
    "descriptionEn": "Generate landing pages, slide decks, prototypes, and posters using design skills and design systems.",
    "keywords": [
      "UI设计",
      "原型制作",
      "设计系统",
      "Open Design",
      "Figma"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@feimacode/open-design-agent-kit-mcp"
    ],
    "inputs": [
      {
        "key": "OPEN_DESIGN_FIGMA_TOKEN",
        "where": "env",
        "labelZh": "Figma 访问令牌",
        "labelEn": "Figma Access Token",
        "descriptionZh": "可选，仅在需要导入 Figma 画板时填写个人访问令牌，不使用可留空。",
        "descriptionEn": "Optional Figma personal access token used only when importing Figma frames.",
        "secret": true
      }
    ]
  },
  {
    "id": "bernstein",
    "title": "bernstein",
    "publisher": "sipyourdrink-ltd",
    "repo": "sipyourdrink-ltd/bernstein",
    "icon": "https://avatars.githubusercontent.com/u/271707709?s=96&v=4",
    "homepage": "https://bernstein.run",
    "category": "agents-workflows",
    "descriptionZh": "开源 AI 智能体治理与审计层，支持生成字节级一致的运行凭证、40+ 适配器及离线隔离环境（需本机安装 uv）",
    "descriptionEn": "Govern AI agent runs with byte-identical receipts, 40+ adapters, and air-gapped verification support.",
    "keywords": [
      "智能体治理",
      "运行凭证",
      "离线审计",
      "bernstein",
      "governance"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "bernstein"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "ms-365",
    "title": "Microsoft 365 MCP Server",
    "publisher": "Softeria",
    "repo": "Softeria/ms-365-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/33659169?s=96&v=4",
    "homepage": "https://github.com/Softeria/ms-365-mcp-server",
    "category": "integrations-sharing",
    "descriptionZh": "通过 Microsoft Graph API 连接并操作 Microsoft 365 邮件、日历、文档与 Office 办公套件。",
    "descriptionEn": "Interact with Microsoft 365 apps and Office services through the Microsoft Graph API.",
    "keywords": [
      "微软办公",
      "邮件日历",
      "企业协同",
      "Microsoft 365",
      "Graph API"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@softeria/ms-365-mcp-server"
    ],
    "inputs": []
  },
  {
    "id": "affectui",
    "title": "affectUI",
    "publisher": "flohoeller",
    "repo": "flohoeller/affectui",
    "icon": "https://avatars.githubusercontent.com/u/276071968?s=96&v=4",
    "homepage": "https://www.affectui.com/docs/ai",
    "category": "developer-tools",
    "descriptionZh": "搜索、查阅并安装专为 AI 产品打造的 React 组件、完整页面与界面区块。",
    "descriptionEn": "Search, browse, and install agent-ready React UI components, screens, and layout blocks.",
    "keywords": [
      "React组件",
      "前端界面",
      "UI区块",
      "affectUI",
      "components"
    ],
    "transport": "streamable-http",
    "url": "https://www.affectui.com/api/mcp",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "affectUI Pro 密钥",
        "labelEn": "affectUI Pro Key",
        "descriptionZh": "可选，格式为 'Bearer aui_...'（在账户下载页获取），用于拉取 Pro 组件源码；免费组件与文档无需填写。",
        "descriptionEn": "Optional 'Bearer aui_...' Pro access key from Account → Downloads for Pro source code; free items need no key.",
        "secret": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "nautilus-compass",
    "title": "Nautilus Compass Memory",
    "publisher": "chunxiaoxx",
    "repo": "chunxiaoxx/nautilus-compass",
    "icon": "https://avatars.githubusercontent.com/u/253869585?s=96&v=4",
    "homepage": "https://github.com/chunxiaoxx/nautilus-compass",
    "category": "agents-workflows",
    "descriptionZh": "本地优先的智能体长期记忆服务，支持可逐字节复算验证的签名记忆回执。",
    "descriptionEn": "Store local-first long-term memory for AI agents with byte-recomputable signed verification receipts.",
    "keywords": [
      "长期记忆",
      "签名存证",
      "记忆校验",
      "Nautilus Compass",
      "memory"
    ],
    "transport": "streamable-http",
    "url": "https://compass.nautilus.social/mcp/",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "用户 Bearer 令牌",
        "labelEn": "User Bearer Token",
        "descriptionZh": "必填，在 compass.nautilus.social/signup 免费注册后于控制台生成用户级 Bearer Token。",
        "descriptionEn": "Required user-scoped Bearer token generated in the console after signing up at compass.nautilus.social.",
        "secret": true,
        "required": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "cpu-perf",
    "title": "CPU Performance Engineering",
    "publisher": "usamahz",
    "repo": "usamahz/cpu-performance-engineering",
    "icon": "https://avatars.githubusercontent.com/u/39458672?s=96&v=4",
    "homepage": "https://github.com/usamahz/cpu-performance-engineering/tree/main/misc/mcp",
    "category": "knowledge-research",
    "descriptionZh": "CPU 性能工程专业知识库，收录精选技术文献、基准测试数据与可溯源的原文段落（需本机安装 uv）",
    "descriptionEn": "Query a curated CPU performance engineering knowledge base with benchmarks and cited source passages.",
    "keywords": [
      "CPU性能",
      "底层优化",
      "基准测试",
      "performance",
      "architecture"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "cpu-perf"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "hol-guard",
    "title": "HOL Guard",
    "publisher": "hashgraph-online",
    "repo": "hashgraph-online/hol-guard",
    "icon": "https://avatars.githubusercontent.com/u/160371962?s=96&v=4",
    "homepage": "https://hol.org/guard",
    "category": "agents-workflows",
    "descriptionZh": "本地优先的智能体安全存证与审批工作流工具，管控高风险代理操作（需本机安装 uv）",
    "descriptionEn": "Enforce local-first AI agent security evidence collection and human approval workflows.",
    "keywords": [
      "安全审批",
      "动作拦截",
      "操作存证",
      "HOL Guard",
      "approval"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "hol-guard",
      "mcp",
      "serve",
      "--stdio"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "loki-mode",
    "title": "loki-mode",
    "publisher": "asklokesh",
    "repo": "asklokesh/loki-mode",
    "icon": "https://avatars.githubusercontent.com/u/49921737?s=96&v=4",
    "homepage": "https://github.com/asklokesh/loki-mode",
    "category": "agents-workflows",
    "descriptionZh": "从规格说明自动交付产品代码的自治智能体工具，通过标准输入输出暴露 39 项开发工具。",
    "descriptionEn": "Automate spec-to-product software delivery with an autonomous coding-agent CLI exposing 39 MCP tools.",
    "keywords": [
      "全自动编程",
      "规格交付",
      "自主开发",
      "loki-mode",
      "coding agent"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "loki-mode",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "opentakeoff",
    "title": "OpenTakeoff",
    "publisher": "Kentucky-ai",
    "repo": "Kentucky-ai/opentakeoff",
    "icon": "https://avatars.githubusercontent.com/u/292791417?s=96&v=4",
    "homepage": "https://opentakeoff.kentucky-ai.com",
    "category": "utilities",
    "descriptionZh": "面向工程造价的智能算量工具，支持加载施工图纸、标定比例尺、测量计数并导出溯源清单。",
    "descriptionEn": "Perform construction quantity takeoffs from plans with scale calibration, measurements, counts, and provenance export.",
    "keywords": [
      "工程算量",
      "图纸测量",
      "工程造价",
      "OpenTakeoff",
      "construction"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "opentakeoff-mcp"
    ],
    "inputs": []
  },
  {
    "id": "openflowkit",
    "title": "openflowkit-mcp",
    "publisher": "openflowkit",
    "repo": "openflowkit/openflowkit",
    "icon": "https://avatars.githubusercontent.com/u/341592840?s=96&v=4",
    "homepage": "https://github.com/openflowkit/openflowkit",
    "category": "media-vision",
    "descriptionZh": "为 AI 提供架构图绘制能力，可在 OpenFlowKit 实时画布中作图或直接编辑图表文件。",
    "descriptionEn": "Draw architecture diagrams on a live OpenFlowKit canvas or edit diagram files directly.",
    "keywords": [
      "架构图",
      "流程图绘制",
      "系统设计图",
      "OpenFlowKit",
      "diagram"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "openflowkit",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "neo4j-data-modeling",
    "title": "mcp-neo4j-data-modeling",
    "publisher": "neo4j-contrib",
    "repo": "neo4j-contrib/mcp-neo4j",
    "icon": "https://avatars.githubusercontent.com/u/916372?s=96&v=4",
    "homepage": "https://github.com/neo4j-contrib/mcp-neo4j",
    "category": "developer-tools",
    "descriptionZh": "轻量级 Neo4j 图数据建模工具，协助设计节点、关系结构与图数据库模型（需本机安装 uv）",
    "descriptionEn": "Design and validate Neo4j graph data models, nodes, and relationships interactively.",
    "keywords": [
      "图数据库",
      "数据建模",
      "知识图谱",
      "Neo4j",
      "graph model"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "mcp-neo4j-data-modeling"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "neo4j-aura-manager",
    "title": "mcp-neo4j-aura-manager",
    "publisher": "neo4j-contrib",
    "repo": "neo4j-contrib/mcp-neo4j",
    "icon": "https://avatars.githubusercontent.com/u/916372?s=96&v=4",
    "homepage": "https://github.com/neo4j-contrib/mcp-neo4j",
    "category": "developer-tools",
    "descriptionZh": "Neo4j Aura 云端图数据库实例管理工具，支持查看实例状态、启停与资源配置（需本机安装 uv）",
    "descriptionEn": "Manage Neo4j Aura cloud database instances, status, and lifecycle operations.",
    "keywords": [
      "云数据库",
      "实例管理",
      "图数据库运维",
      "Neo4j Aura",
      "database"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "mcp-neo4j-aura-manager"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "NEO4J_AURA_CLIENT_ID",
        "where": "env",
        "labelZh": "Aura 客户端 ID",
        "labelEn": "Aura Client ID",
        "descriptionZh": "必填，Neo4j Aura 控制台生成的 API Client ID。",
        "descriptionEn": "Required Neo4j Aura API Client ID.",
        "secret": true,
        "required": true
      },
      {
        "key": "NEO4J_AURA_CLIENT_SECRET",
        "where": "env",
        "labelZh": "Aura 客户端密钥",
        "labelEn": "Aura Client Secret",
        "descriptionZh": "必填，与 Client ID 配对使用的 Neo4j Aura API 密钥。",
        "descriptionEn": "Required Neo4j Aura API Client Secret.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "excel-2",
    "title": "MCP Server for Excel",
    "publisher": "sbroenne",
    "repo": "sbroenne/mcp-server-excel",
    "icon": "https://avatars.githubusercontent.com/u/3026464?s=96&v=4",
    "homepage": "https://excelmcpserver.dev/",
    "category": "integrations-sharing",
    "descriptionZh": "Windows 平台专用 Excel 自动化服务，支持操作工作表、Power Query、DAX 公式、VBA 与数据透视表。",
    "descriptionEn": "Automate Microsoft Excel workbooks on Windows, including Power Query, DAX, VBA, tables, and ranges.",
    "keywords": [
      "Excel自动化",
      "电子表格",
      "VBA宏",
      "Power Query",
      "DAX"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@sbroenne/mcp-server-excel"
    ],
    "inputs": []
  },
  {
    "id": "memorix",
    "title": "Memorix",
    "publisher": "AVIDS2",
    "repo": "AVIDS2/memorix",
    "icon": "https://avatars.githubusercontent.com/u/172191005?s=96&v=4",
    "homepage": "https://mem.rglens.com",
    "category": "agents-workflows",
    "descriptionZh": "本地优先的项目级记忆存储，兼容传统 MCP 协议与新版服务发现规范。",
    "descriptionEn": "Store local-first project memory with support for both legacy MCP and modern discovery specs.",
    "keywords": [
      "项目记忆",
      "本地存储",
      "上下文持久化",
      "Memorix",
      "memory"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "memorix",
      "serve"
    ],
    "inputs": []
  },
  {
    "id": "skylos",
    "title": "skylos",
    "publisher": "duriantaco",
    "repo": "duriantaco/skylos",
    "icon": "https://avatars.githubusercontent.com/u/57052760?s=96&v=4",
    "homepage": "https://github.com/duriantaco/skylos",
    "category": "developer-tools",
    "descriptionZh": "面向 Python、TypeScript 与 Go 代码库的死代码清理、安全漏洞、硬编码密钥及代码质量扫描工具（需本机安装 uv）",
    "descriptionEn": "Detect dead code, security issues, leaked secrets, and code quality problems in Python, TypeScript, and Go.",
    "keywords": [
      "代码审计",
      "密钥扫描",
      "死代码检测",
      "skylos",
      "security"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "skylos"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "SKYLOS_API_KEY",
        "where": "env",
        "labelZh": "Skylos API 密钥",
        "labelEn": "Skylos API Key",
        "descriptionZh": "可选，用于启用 Skylos 云端高级分析功能与认证。",
        "descriptionEn": "Optional Skylos API key for cloud features and authentication.",
        "secret": true
      }
    ]
  },
  {
    "id": "sequential-thinking-2",
    "title": "Sequential Thinking Working Notes",
    "publisher": "arben-adm",
    "repo": "arben-adm/mcp-sequential-thinking",
    "icon": "https://avatars.githubusercontent.com/u/132681761?s=96&v=4",
    "homepage": "https://github.com/arben-adm/mcp-sequential-thinking",
    "category": "agents-workflows",
    "descriptionZh": "基于 SQLite 持久化存储的顺序思考工作笔记，记录推理决策、证据链并支持断点恢复会话（需本机安装 uv）",
    "descriptionEn": "Persist structured thinking notes, decisions, evidence, and resumable reasoning sessions in SQLite.",
    "keywords": [
      "链式思考",
      "推理笔记",
      "断点续传",
      "Sequential Thinking",
      "SQLite"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "mcp-sequential-thinking"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "tickdb-market-data",
    "title": "TickDB Market Data",
    "publisher": "TickDB",
    "repo": "TickDB/tickdb-unified-realtime-marketdata-api",
    "icon": "https://avatars.githubusercontent.com/u/252287337?s=96&v=4",
    "homepage": "https://tickdb.ai",
    "category": "knowledge-research",
    "descriptionZh": "提供外汇、股票、加密货币、指数与贵金属的实时行情、历史 K 线及报价数据接口。",
    "descriptionEn": "Stream real-time and historical quotes and K-line market data for forex, stocks, crypto, indices, and metals.",
    "keywords": [
      "实时行情",
      "K线数据",
      "金融接口",
      "TickDB",
      "market data"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.tickdb.ai/",
    "inputs": [
      {
        "key": "X-TickDB-Key",
        "where": "header",
        "labelZh": "TickDB API 密钥",
        "labelEn": "TickDB API Key",
        "descriptionZh": "必填，在 tickdb.ai 免费注册即可获取的 API Key。",
        "descriptionEn": "Required TickDB API key; sign up for free at tickdb.ai.",
        "secret": true,
        "required": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "projectmem",
    "title": "projectmem",
    "publisher": "riponcm",
    "repo": "riponcm/projectmem",
    "icon": "https://avatars.githubusercontent.com/u/86886711?s=96&v=4",
    "homepage": "https://github.com/riponcm/projectmem",
    "category": "agents-workflows",
    "descriptionZh": "跨项目统一的本地编程记忆库，在智能体重复尝试已失败过的修复方案前主动发出预警（需本机安装 uv）",
    "descriptionEn": "Maintain local coding memory across projects and warn agents before repeating previously failed fixes.",
    "keywords": [
      "避坑记忆",
      "编程历史",
      "失败预警",
      "projectmem",
      "coding memory"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "projectmem"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "codeman",
    "title": "Codeman",
    "publisher": "Ark0N",
    "repo": "Ark0N/Codeman",
    "icon": "https://avatars.githubusercontent.com/u/13742766?s=96&v=4",
    "homepage": "https://getcodeman.com",
    "category": "agents-workflows",
    "descriptionZh": "在 Codeman 中启动、下发指令并实时读取 Claude Code、Codex、Gemini CLI 等多类编程智能体会话。",
    "descriptionEn": "Start, prompt, and monitor Claude Code, Codex, and Gemini CLI coding sessions through Codeman.",
    "keywords": [
      "会话编排",
      "多代理终端",
      "编程助手调度",
      "Codeman",
      "Claude Code"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "aicodeman",
      "mcp"
    ],
    "inputs": [
      {
        "key": "CODEMAN_API_URL",
        "where": "env",
        "labelZh": "Codeman 服务地址",
        "labelEn": "Codeman Server URL",
        "descriptionZh": "必填，填写实际运行的 Codeman 服务完整 URL（如 https://127.0.0.1:3000）。",
        "descriptionEn": "Required URL where your Codeman server is running, e.g. https://127.0.0.1:3000.",
        "required": true
      },
      {
        "key": "CODEMAN_PASSWORD",
        "where": "env",
        "labelZh": "HTTP Basic 密码",
        "labelEn": "HTTP Basic Password",
        "descriptionZh": "可选，仅当 Codeman 服务端开启了基础身份验证时填写。",
        "descriptionEn": "Optional HTTP Basic password when your Codeman server requires authentication.",
        "secret": true
      }
    ]
  },
  {
    "id": "cartcut",
    "title": "CartCut",
    "publisher": "cartesiancs",
    "repo": "cartesiancs/cartcut",
    "icon": "https://avatars.githubusercontent.com/u/63484669?s=96&v=4",
    "homepage": "https://cartesiancs.com/cartcut",
    "category": "media-vision",
    "descriptionZh": "操控 CartCut 桌面视频剪辑器，支持依据字幕文稿快速粗剪、添加动态字幕、运动与转场特效。",
    "descriptionEn": "Edit videos in the CartCut desktop app using transcript-based cuts, captions, motion, and visual effects.",
    "keywords": [
      "视频剪辑",
      "文字剪辑",
      "字幕特效",
      "CartCut",
      "video editor"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@cartesiancs/cartcut-mcp"
    ],
    "inputs": [
      {
        "key": "CARTCUT_MCP_TOKEN",
        "where": "env",
        "labelZh": "CartCut MCP 令牌",
        "labelEn": "CartCut MCP Token",
        "descriptionZh": "可选，留空时将自动读取 CartCut 桌面端本地设置中的令牌。",
        "descriptionEn": "Optional CartCut MCP token; falls back to CartCut's local app settings if omitted.",
        "secret": true
      }
    ]
  },
  {
    "id": "idea-reality",
    "title": "idea-reality-mcp",
    "publisher": "mnemox-ai",
    "repo": "mnemox-ai/idea-reality-mcp",
    "icon": "https://avatars.githubusercontent.com/u/263367191?s=96&v=4",
    "homepage": "https://github.com/mnemox-ai/idea-reality-mcp",
    "category": "knowledge-research",
    "descriptionZh": "产品立项前的市场查重与可行性评估工具，扫描 GitHub、HN、npm、PyPI 与 Product Hunt 并输出 0-100 信号分（需本机安装 uv）",
    "descriptionEn": "Validate product ideas before building by scanning GitHub, Hacker News, npm, PyPI, and Product Hunt for existing competition.",
    "keywords": [
      "立项调研",
      "竞品查重",
      "可行性评估",
      "idea-reality",
      "market check"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "idea-reality-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "GITHUB_TOKEN",
        "where": "env",
        "labelZh": "GitHub 个人令牌",
        "labelEn": "GitHub Token",
        "descriptionZh": "可选，用于提高检索 GitHub 仓库时的 API 请求速率限制。",
        "descriptionEn": "Optional GitHub personal access token for higher search rate limits.",
        "secret": true
      },
      {
        "key": "PRODUCTHUNT_TOKEN",
        "where": "env",
        "labelZh": "Product Hunt 令牌",
        "labelEn": "Product Hunt Token",
        "descriptionZh": "可选，用于开启 Product Hunt 深度竞品检索模式。",
        "descriptionEn": "Optional Product Hunt API token to enable deep competition search.",
        "secret": true
      }
    ]
  },
  {
    "id": "fortress",
    "title": "fortress",
    "publisher": "tiliondev",
    "repo": "tiliondev/fortress",
    "icon": "https://avatars.githubusercontent.com/u/298404667?s=96&v=4",
    "homepage": "https://tilion.dev",
    "category": "web-browser",
    "descriptionZh": "面向 AI 智能体的隐身浏览器抓取工具，穿透 Cloudflare/DataDome 等防护页面并提取干净网页数据（需本机安装 uv）",
    "descriptionEn": "Fetch pages protected by Cloudflare, DataDome, or bot challenges via a stealth browser and extract clean data.",
    "keywords": [
      "隐身浏览器",
      "反爬穿透",
      "网页提取",
      "fortress",
      "stealth"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "tilion",
      "tilion-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "TILION_API_KEY",
        "where": "env",
        "labelZh": "Tilion 云端密钥",
        "labelEn": "Tilion API Key",
        "descriptionZh": "可选，仅在使用 Tilion 托管云端模式时填入 Bearer 密钥。",
        "descriptionEn": "Optional Bearer key required only when connecting to the hosted Tilion cloud service.",
        "secret": true
      }
    ]
  },
  {
    "id": "farm-js",
    "title": "Farm.js Docs",
    "publisher": "farming-labs",
    "repo": "farming-labs/farm.js",
    "icon": "https://avatars.githubusercontent.com/u/193438726?s=96&v=4",
    "homepage": "https://farmjs.dev",
    "category": "knowledge-research",
    "descriptionZh": "检索并阅读 Farm.js 构建工具的官方文档、配置选项及完整示例代码。",
    "descriptionEn": "Search and read Farm.js documentation pages, config references, and code examples.",
    "keywords": [
      "前端构建",
      "官方手册",
      "配置参考",
      "Farm.js",
      "bundler"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.farmjs.dev/mcp",
    "inputs": []
  },
  {
    "id": "nova3d",
    "title": "Nova3D",
    "publisher": "RareSense",
    "repo": "RareSense/Nova3D",
    "icon": "https://avatars.githubusercontent.com/u/88278959?s=96&v=4",
    "homepage": "https://github.com/RareSense/Nova3D",
    "category": "media-vision",
    "descriptionZh": "面向智能体的结构化部件级 3D 生成服务，输出带命名部件的 GLB 模型、预览链接与 Blender 脚本（需本机安装 uv）",
    "descriptionEn": "Generate structured, part-aware 3D assets with named GLB parts, preview links, and Blender scripts.",
    "keywords": [
      "3D建模",
      "GLB生成",
      "Blender脚本",
      "Nova3D",
      "3D generation"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "nova3d-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "NOVA3D_TOKEN",
        "where": "env",
        "labelZh": "Nova3D API 密钥",
        "labelEn": "Nova3D API Key",
        "descriptionZh": "可选，仅作手动回退使用（可在 app.nova3d.xyz/api-key 获取）；推荐使用 nova3d_login 浏览器登录。",
        "descriptionEn": "Optional manual fallback key from app.nova3d.xyz/api-key; browser login via nova3d_login is preferred.",
        "secret": true
      }
    ]
  },
  {
    "id": "yutu",
    "title": "yutu",
    "publisher": "eat-pray-ai",
    "repo": "eat-pray-ai/yutu",
    "icon": "https://avatars.githubusercontent.com/u/133380017?s=96&v=4",
    "homepage": "https://github.com/eat-pray-ai/yutu",
    "category": "integrations-sharing",
    "descriptionZh": "自动化管理 YouTube 频道与视频工作流的命令行及 MCP 工具集。",
    "descriptionEn": "Automate YouTube channel management, uploads, and video workflows via MCP.",
    "keywords": [
      "油管运营",
      "视频上传",
      "频道管理",
      "YouTube",
      "yutu"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@eat-pray-ai/yutu",
      "mcp",
      "--mode",
      "stdio"
    ],
    "inputs": [
      {
        "key": "YUTU_CREDENTIAL",
        "where": "env",
        "labelZh": "GCP 项目凭证",
        "labelEn": "GCP Credential",
        "descriptionZh": "必填，填入 Google Cloud 凭证 JSON 的 Base64 编码字符串或本地 JSON 文件路径。",
        "descriptionEn": "Required GCP project credential as a Base64-encoded JSON string or file path.",
        "secret": true,
        "required": true
      },
      {
        "key": "YUTU_CACHE_TOKEN",
        "where": "env",
        "labelZh": "YouTube 授权令牌",
        "labelEn": "YouTube Auth Token",
        "descriptionZh": "必填，填入 YouTube OAuth 认证令牌 JSON 的 Base64 字符串或本地文件路径。",
        "descriptionEn": "Required YouTube authentication token as a Base64-encoded JSON string or file path.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "buoy",
    "title": "Buoy",
    "publisher": "Buoy-gg",
    "repo": "Buoy-gg/buoy",
    "icon": "https://avatars.githubusercontent.com/u/249623048?s=96&v=4",
    "homepage": "https://buoy.gg/buoy/latest/docs/mcp",
    "category": "developer-tools",
    "descriptionZh": "通过 Buoy 开发者调试工具直接读取界面状态并操控运行中的 React Native 或 Flutter 移动应用。",
    "descriptionEn": "Inspect and drive running React Native or Flutter apps through Buoy's devtools.",
    "keywords": [
      "移动开发调试",
      "界面检查",
      "跨端测试",
      "Buoy",
      "Flutter"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@buoy-gg/mcp"
    ],
    "inputs": []
  },
  {
    "id": "invisible-playwright",
    "title": "invisible_playwright_mcp",
    "publisher": "oss-invisible",
    "repo": "oss-invisible/playwright_mcp",
    "icon": "https://avatars.githubusercontent.com/u/356002398?s=96&v=4",
    "homepage": "https://github.com/oss-invisible/playwright_mcp",
    "category": "web-browser",
    "descriptionZh": "根据自然语言指令驱动 Playwright 浏览器完成网页浏览、点击、表单输入与页面信息读取（需本机安装 uv）",
    "descriptionEn": "Drive a real browser via Playwright to navigate, click, type, and read pages from plain-English instructions.",
    "keywords": [
      "浏览器自动化",
      "网页交互",
      "无头浏览器",
      "Playwright",
      "browser"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "invisible-playwright-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "proxmox-mcp-plus",
    "title": "ProxmoxMCP-Plus",
    "publisher": "im-xiangda-li",
    "repo": "im-xiangda-li/ProxmoxMCP-Plus",
    "icon": "https://avatars.githubusercontent.com/u/102507799?s=96&v=4",
    "homepage": "https://github.com/RekklesNA/ProxmoxMCP-Plus",
    "category": "developer-tools",
    "descriptionZh": "增强版 Proxmox VE 虚拟化管理服务，支持操作虚拟机、LXC 容器、快照、备份、存储与集群状态（需本机安装 uv）",
    "descriptionEn": "Manage Proxmox VE virtual machines, LXC containers, snapshots, backups, storage, and clusters.",
    "keywords": [
      "虚拟化运维",
      "容器管理",
      "快照备份",
      "Proxmox",
      "PVE"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "proxmox-mcp-plus"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "PROXMOX_HOST",
        "where": "env",
        "labelZh": "Proxmox 主机地址",
        "labelEn": "Proxmox Host",
        "descriptionZh": "必填，Proxmox VE API 服务端的主机名或 IP 地址。",
        "descriptionEn": "Required hostname or IP address of your Proxmox VE API endpoint.",
        "required": true
      },
      {
        "key": "PROXMOX_USER",
        "where": "env",
        "labelZh": "Proxmox 用户名",
        "labelEn": "Proxmox Username",
        "descriptionZh": "必填，含认证域的 Proxmox 用户名，例如 root@pam。",
        "descriptionEn": "Required Proxmox username with realm, e.g. root@pam.",
        "required": true
      },
      {
        "key": "PROXMOX_TOKEN_NAME",
        "where": "env",
        "labelZh": "API 令牌名称",
        "labelEn": "API Token Name",
        "descriptionZh": "必填，在 Proxmox 后台创建的 API Token 名称。",
        "descriptionEn": "Required name of the Proxmox API token.",
        "required": true
      },
      {
        "key": "PROXMOX_TOKEN_VALUE",
        "where": "env",
        "labelZh": "API 令牌密钥",
        "labelEn": "API Token Secret",
        "descriptionZh": "必填，与令牌名称对应的 Proxmox API Token Secret 值。",
        "descriptionEn": "Required secret value of the Proxmox API token.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "xactions",
    "title": "XActions",
    "publisher": "nirholas",
    "repo": "nirholas/XActions",
    "icon": "https://avatars.githubusercontent.com/u/22895867?s=96&v=4",
    "homepage": "https://github.com/nirholas/XActions",
    "category": "integrations-sharing",
    "descriptionZh": "无需官方付费 API 密钥即可实现 X（Twitter）内容抓取、发帖、定时发布、数据分析与互动。",
    "descriptionEn": "Automate X/Twitter scraping, posting, scheduling, analytics, and engagement without an official API key.",
    "keywords": [
      "推特自动化",
      "社媒运营",
      "推文抓取",
      "XActions",
      "Twitter"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "xactions"
    ],
    "inputs": [
      {
        "key": "X_COOKIES",
        "where": "env",
        "labelZh": "X 登录 Cookies",
        "labelEn": "X Cookies",
        "descriptionZh": "可选，X/Twitter 会话 Cookies（支持 JSON 字符串或本地文件路径）。",
        "descriptionEn": "Optional X/Twitter authentication cookies as a JSON string or file path.",
        "secret": true
      },
      {
        "key": "X_PASSWORD",
        "where": "env",
        "labelZh": "X 账号密码",
        "labelEn": "X Password",
        "descriptionZh": "可选，用于模拟登录 X/Twitter 账号的密码。",
        "descriptionEn": "Optional X/Twitter account password for login.",
        "secret": true
      }
    ]
  },
  {
    "id": "humanizer-ru",
    "title": "humanizer-ru",
    "publisher": "ilyautov",
    "repo": "ilyautov/humanizer-ru",
    "icon": "https://avatars.githubusercontent.com/u/9898202?s=96&v=4",
    "homepage": "https://humanizer-ru.aifrontier.tech/",
    "category": "utilities",
    "descriptionZh": "俄语文本 AI 痕迹检测与润色校验工具，输出 0-100 自然度评分、违禁词定位及事实锁定检查（需本机安装 uv）",
    "descriptionEn": "Detect AI-generated patterns in Russian text with a 0–100 purity score, flagged markers, and fact-locking checks.",
    "keywords": [
      "俄语润色",
      "去AI味",
      "文本检测",
      "humanizer-ru",
      "Russian"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "ru-humanizer",
      "mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "agent-safe-pipeline",
    "title": "Decionis Safe Pipeline",
    "publisher": "decionis",
    "repo": "decionis/agent-safe-pipeline",
    "icon": "https://avatars.githubusercontent.com/u/289489188?s=96&v=4",
    "homepage": "https://decionis.com/docs/protocol-mcp?utm_source=mcp_registry_official&utm_medium=listing&utm_campaign=mcp_discovery",
    "category": "agents-workflows",
    "descriptionZh": "在 AI 智能体执行高风险或不可逆动作前进行授权核验与安全拦截。",
    "descriptionEn": "Authorize and gate consequential AI agent actions before execution.",
    "keywords": [
      "权限拦截",
      "高危审批",
      "智能体安全",
      "Decionis",
      "guardrail"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@decionis/mcp"
    ],
    "inputs": [
      {
        "key": "DECIONIS_PRESENCE_API_KEY",
        "where": "env",
        "labelZh": "Presence 租户密钥",
        "labelEn": "Presence API Key",
        "descriptionZh": "可选，配置后可连接 presence.decionis.com 进行远程存在性校验；未填时仅在本地离线运行。",
        "descriptionEn": "Optional Presence tenant key for cloud verification at presence.decionis.com; stays offline when unset.",
        "secret": true
      }
    ]
  },
  {
    "id": "touchdesigner",
    "title": "touchdesigner-mcp-server",
    "publisher": "8beeeaaat",
    "repo": "8beeeaaat/touchdesigner-mcp",
    "icon": "https://avatars.githubusercontent.com/u/4495546?s=96&v=4",
    "homepage": "https://github.com/8beeeaaat/touchdesigner-mcp",
    "category": "media-vision",
    "descriptionZh": "连接 TouchDesigner 交互视觉创作环境，让 AI 助手直接控制节点网络并操作工程项目。",
    "descriptionEn": "Control nodes, parameters, and live visual projects inside TouchDesigner from AI agents.",
    "keywords": [
      "交互视觉",
      "新媒体艺术",
      "节点控制",
      "TouchDesigner",
      "visuals"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "touchdesigner-mcp-server"
    ],
    "inputs": []
  },
  {
    "id": "watch-skill",
    "title": "watch-skill",
    "publisher": "oxbshw",
    "repo": "oxbshw/watch-skill",
    "icon": "https://avatars.githubusercontent.com/u/212214682?s=96&v=4",
    "homepage": "https://github.com/oxbshw/watch-skill",
    "category": "agents-workflows",
    "descriptionZh": "实时观看视频流或交互会话并留存带时间戳的证据片段，辅助智能体自检任务结果（需本机安装 uv）",
    "descriptionEn": "Observe videos and live sessions with timestamped evidence to verify an agent's own work.",
    "keywords": [
      "过程录证",
      "结果校验",
      "视频观察",
      "watch-skill",
      "verification"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--from",
      "watch-skill[standard]==1.4.3",
      "watch-skill",
      "serve"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "premiere-pro",
    "title": "MCP for Adobe Premiere Pro",
    "publisher": "leancoderkavy",
    "repo": "leancoderkavy/premiere-pro-mcp",
    "icon": "https://avatars.githubusercontent.com/u/7378246?s=96&v=4",
    "homepage": "https://github.com/leancoderkavy/premiere-pro-mcp",
    "category": "media-vision",
    "descriptionZh": "本地优先的 Adobe Premiere Pro 剪辑工作流接口，支持通过只读探针检测桌面端连接状态并操控时间线。",
    "descriptionEn": "Automate supported Adobe Premiere Pro editing workflows locally, starting with a read-only connection check.",
    "keywords": [
      "视频后期",
      "剪辑软件",
      "时间线控制",
      "Premiere Pro",
      "Adobe"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "premiere-pro-mcp"
    ],
    "inputs": []
  },
  {
    "id": "attestix",
    "title": "Attestix",
    "publisher": "VibeTensor",
    "repo": "VibeTensor/attestix",
    "icon": "https://avatars.githubusercontent.com/u/242508729?s=96&v=4",
    "homepage": "https://github.com/VibeTensor/attestix",
    "category": "agents-workflows",
    "descriptionZh": "为 AI 智能体提供数字身份、签名凭证、委托授权链与合规治理存证能力（需本机安装 uv）",
    "descriptionEn": "Manage AI agent identities, signed credentials, delegated authority, and governance evidence.",
    "keywords": [
      "智能体身份",
      "签名凭证",
      "授权链",
      "Attestix",
      "attestation"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "attestix"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "partcad",
    "title": "PartCAD",
    "publisher": "partcad",
    "repo": "partcad/partcad",
    "icon": "https://avatars.githubusercontent.com/u/179618328?s=96&v=4",
    "homepage": "https://partcad.org",
    "category": "media-vision",
    "descriptionZh": "检查、渲染、测试并导出 PartCAD 硬件工程包中的三维零件与装配体模型（需本机安装 uv）",
    "descriptionEn": "Inspect, render, test, and export 3D parts and assemblies from PartCAD hardware packages.",
    "keywords": [
      "工业设计",
      "三维装配",
      "硬件建模",
      "PartCAD",
      "CAD"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "partcad",
      "mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "oracle3",
    "title": "Oracle3 prediction-market arbitrage checks",
    "publisher": "YichengYang-Ethan",
    "repo": "YichengYang-Ethan/oracle3-prediction-market-agent",
    "icon": "https://avatars.githubusercontent.com/u/226227198?s=96&v=4",
    "homepage": "https://yichengyang-ethan.github.io/oracle3-prediction-market-agent/",
    "category": "utilities",
    "descriptionZh": "接入 Kalshi 与 Polymarket 预测市场数据，计算平台手续费、检验无套利机会并支持模拟下单（需本机安装 uv）",
    "descriptionEn": "Analyze Kalshi and Polymarket odds, venue fees, arbitrage checks, and paper trade execution.",
    "keywords": [
      "预测市场",
      "套利检测",
      "模拟交易",
      "Kalshi",
      "Polymarket"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "oracle3",
      "mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "wordpress-studio",
    "title": "WordPress Studio",
    "publisher": "Automattic",
    "repo": "Automattic/studio",
    "icon": "https://avatars.githubusercontent.com/u/887802?s=96&v=4",
    "homepage": "https://wordpress.studio/",
    "category": "developer-tools",
    "descriptionZh": "Automattic 官方 WordPress 本地开发工具，协助智能体快速构建站点、主题及插件。",
    "descriptionEn": "Build and customize WordPress sites, themes, and plugins locally via Automattic's WordPress Studio.",
    "keywords": [
      "建站开发",
      "主题插件",
      "本地调试",
      "WordPress",
      "Studio"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "wp-studio",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "misakanet",
    "title": "misakanet",
    "publisher": "Ikalus1988",
    "repo": "Ikalus1988/MisakaNet",
    "icon": "https://avatars.githubusercontent.com/u/136884451?s=96&v=4",
    "homepage": "https://github.com/Ikalus1988/MisakaNet",
    "category": "agents-workflows",
    "descriptionZh": "面向编程智能体的失败经验记忆层，支持按报错信息检索经过证据评级的历史排障教训（需本机安装 uv）",
    "descriptionEn": "Search evidence-rated failure lessons by error text to help coding agents avoid repeated mistakes.",
    "keywords": [
      "排障记忆",
      "报错检索",
      "经验库",
      "misakanet",
      "failure memory"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "misakanet"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "claude-ops-telegram",
    "title": "claude-ops-telegram-server",
    "publisher": "Lifecycle-Innovations-Limited",
    "repo": "Lifecycle-Innovations-Limited/claude-ops",
    "icon": "https://avatars.githubusercontent.com/u/220433781?s=96&v=4",
    "homepage": "https://github.com/Lifecycle-Innovations-Limited/claude-ops",
    "category": "integrations-sharing",
    "descriptionZh": "基于 MTProto 个人用户协议的 Telegram MCP，支持读取私信、发送消息及跨对话检索历史记录。",
    "descriptionEn": "Read DMs, send messages, and search across chats on a personal Telegram account via MTProto.",
    "keywords": [
      "电报消息",
      "即时通讯",
      "私信检索",
      "Telegram",
      "MTProto"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "claude-ops-telegram-server"
    ],
    "inputs": [
      {
        "key": "TELEGRAM_API_ID",
        "where": "env",
        "labelZh": "Telegram 应用 ID",
        "labelEn": "Telegram API ID",
        "descriptionZh": "必填，在 my.telegram.org/apps 创建个人应用后获取的数字 API ID（非 Bot Token）。",
        "descriptionEn": "Required numeric API ID from my.telegram.org/apps (create a personal app, not a bot).",
        "secret": true,
        "required": true
      },
      {
        "key": "TELEGRAM_API_HASH",
        "where": "env",
        "labelZh": "Telegram 应用密钥",
        "labelEn": "Telegram API Hash",
        "descriptionZh": "必填，同一 my.telegram.org/apps 应用页面提供的 API Hash 字符串。",
        "descriptionEn": "Required API hash from the same my.telegram.org/apps page.",
        "secret": true,
        "required": true
      },
      {
        "key": "TELEGRAM_PHONE",
        "where": "env",
        "labelZh": "绑定手机号",
        "labelEn": "Phone Number",
        "descriptionZh": "必填，采用 E.164 国际区号格式的 Telegram 手机号（如 +8613800138000）。",
        "descriptionEn": "Required Telegram phone number in E.164 format (e.g. +14155551234).",
        "secret": true,
        "required": true
      },
      {
        "key": "TELEGRAM_SESSION",
        "where": "env",
        "labelZh": "StringSession 凭证",
        "labelEn": "StringSession Token",
        "descriptionZh": "必填，通过 node index.js --auth 首次验证生成的 gram.js 会话字符串，请妥善保管。",
        "descriptionEn": "Required gram.js StringSession generated once via 'node index.js --auth'.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "ssh-manager",
    "title": "mcp-ssh-manager",
    "publisher": "bvisible",
    "repo": "bvisible/mcp-ssh-manager",
    "icon": "https://avatars.githubusercontent.com/u/26769160?s=96&v=4",
    "homepage": "https://github.com/bvisible/mcp-ssh-manager",
    "category": "developer-tools",
    "descriptionZh": "具备人工审批、密钥库与操作审计日志的 SSH 运维工具，安全执行远程命令、文件传输、备份与健康检查。",
    "descriptionEn": "Run remote SSH commands, file transfers, backups, and health checks with approval gates, a vault, and audit logs.",
    "keywords": [
      "远程运维",
      "服务器管理",
      "审计日志",
      "SSH",
      "devops"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "mcp-ssh-manager"
    ],
    "inputs": []
  },
  {
    "id": "webcomponents-react",
    "title": "webcomponents-react-mcp-server",
    "publisher": "UI5",
    "repo": "UI5/webcomponents-react",
    "icon": "https://avatars.githubusercontent.com/u/6333374?s=96&v=4",
    "homepage": "https://github.com/UI5/webcomponents-react",
    "category": "knowledge-research",
    "descriptionZh": "SAP UI5 Web Components for React 官方开发文档与 API 辅助查询服务。",
    "descriptionEn": "Query developer documentation and API guidance for UI5 Web Components for React.",
    "keywords": [
      "UI5组件",
      "React文档",
      "前端开发",
      "webcomponents",
      "SAP"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@ui5/webcomponents-react-mcp"
    ],
    "inputs": []
  },
  {
    "id": "kokon",
    "title": "Kokon",
    "publisher": "GabrieleLozupone",
    "repo": "GabrieleLozupone/kokon",
    "icon": "https://avatars.githubusercontent.com/u/54721912?s=96&v=4",
    "homepage": "https://kokon.app",
    "category": "media-vision",
    "descriptionZh": "依托本地 GPU 运行 Qwen-Image 2.1 模型实现完全离线的图像生成与编辑（需配合 Kokon 桌面端）。",
    "descriptionEn": "Generate and edit images offline on your local GPU using Qwen-Image 2.1 and the Kokon desktop app.",
    "keywords": [
      "离线生图",
      "图像编辑",
      "本地GPU",
      "Kokon",
      "Qwen-Image"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "kokon-mcp"
    ],
    "inputs": []
  },
  {
    "id": "claudexor",
    "title": "Claudexor",
    "publisher": "razzant",
    "repo": "razzant/claudexor",
    "icon": "https://avatars.githubusercontent.com/u/47871264?s=96&v=4",
    "homepage": "https://razzant.github.io/claudexor/",
    "category": "agents-workflows",
    "descriptionZh": "在 Claude Code、Codex、Cursor 与 OpenCode 之间跨工具路由编程任务并共享上下文状态。",
    "descriptionEn": "Route coding tasks across Claude Code, Codex, Cursor, and OpenCode while sharing context.",
    "keywords": [
      "跨工具路由",
      "上下文共享",
      "多IDE协同",
      "Claudexor",
      "Cursor"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "claudexor",
      "mcp",
      "serve"
    ],
    "inputs": []
  },
  {
    "id": "security-detections",
    "title": "Security Detections",
    "publisher": "MHaggis",
    "repo": "MHaggis/Security-Detections-MCP",
    "icon": "https://avatars.githubusercontent.com/u/5632822?s=96&v=4",
    "homepage": "https://github.com/MHaggis/Security-Detections-MCP",
    "category": "knowledge-research",
    "descriptionZh": "结合 MITRE ATT&CK 框架检索 Sigma、Splunk、Elastic、KQL、Sublime、CQL 与 Jamf 安全检测规则。",
    "descriptionEn": "Search security detection rules across Sigma, Splunk, Elastic, KQL, Sublime, CQL, and Jamf mapped to ATT&CK.",
    "keywords": [
      "安全规则",
      "威胁检测",
      "攻防矩阵",
      "Sigma",
      "ATT&CK"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "security-detections-mcp"
    ],
    "inputs": []
  },
  {
    "id": "octocode-2",
    "title": "Octocode",
    "publisher": "Muvon",
    "repo": "Muvon/octocode",
    "icon": "https://avatars.githubusercontent.com/u/25336907?s=96&v=4",
    "homepage": "https://octocode.muvon.io",
    "category": "developer-tools",
    "descriptionZh": "结合向量语义检索与代码知识图谱的智能代码索引器，精准定位大型仓库实现细节。",
    "descriptionEn": "Index codebases with semantic search and knowledge graphs for faster code navigation.",
    "keywords": [
      "代码检索",
      "知识图谱",
      "语义索引",
      "Octocode",
      "code search"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@muvon/octocode",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "superserve",
    "title": "Superserve",
    "publisher": "superserve-ai",
    "repo": "superserve-ai/superserve",
    "icon": "https://avatars.githubusercontent.com/u/225320943?s=96&v=4",
    "homepage": "https://superserve.ai",
    "category": "developer-tools",
    "descriptionZh": "Superserve 云端微虚拟机沙箱管理接口，支持创建、执行命令并隔离管控 Firecracker microVM。",
    "descriptionEn": "Create, execute commands in, and manage isolated Firecracker microVM sandboxes on Superserve.",
    "keywords": [
      "安全沙箱",
      "微虚拟机",
      "代码隔离执行",
      "Superserve",
      "Firecracker"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.superserve.ai",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "Superserve API 密钥",
        "labelEn": "Superserve API Key",
        "descriptionZh": "必填，填写带 Bearer 前缀的 Superserve 密钥，例如 'Bearer ss_live_...'。",
        "descriptionEn": "Required Bearer token header using your Superserve API key, e.g. 'Bearer ss_live_...'.",
        "secret": true,
        "required": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "emilia-protocol",
    "title": "Emilia Protocol",
    "publisher": "emiliaprotocol",
    "repo": "emiliaprotocol/emilia-protocol",
    "icon": "https://avatars.githubusercontent.com/u/267847988?s=96&v=4",
    "homepage": "https://www.emiliaprotocol.ai/mcp",
    "category": "agents-workflows",
    "descriptionZh": "面向高风险智能体动作的精确授权协议，支持发起审批请求、追踪进度并核验签名回执。",
    "descriptionEn": "Request, track, and verify signed approval receipts for consequential AI agent actions.",
    "keywords": [
      "精确授权",
      "签名回执",
      "动作审批",
      "Emilia Protocol",
      "signoff"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@emilia-protocol/mcp-server"
    ],
    "inputs": [
      {
        "key": "EP_API_KEY",
        "where": "env",
        "labelZh": "Emilia API 密钥",
        "labelEn": "Emilia API Key",
        "descriptionZh": "可选，用于在线动作守卫、签批与写入操作；仅查询公开回执可不填。",
        "descriptionEn": "Optional API key for live action-guard, signoff, and write operations; public receipt lookup works without it.",
        "secret": true
      }
    ]
  },
  {
    "id": "polymarket-paper-trader",
    "title": "Polymarket Paper Trader",
    "publisher": "agent-next",
    "repo": "agent-next/polymarket-paper-trader",
    "icon": "https://avatars.githubusercontent.com/u/259980060?s=96&v=4",
    "homepage": "https://github.com/agent-next/polymarket-paper-trader",
    "category": "utilities",
    "descriptionZh": "面向 AI 智能体的 Polymarket 模拟盘交易环境，内置 1 万美元虚拟资金、真实订单簿深度与官方费率模型（需本机安装 uv）",
    "descriptionEn": "Practice Polymarket trading for AI agents with $10k paper funds, live order books, and official fee rules.",
    "keywords": [
      "模拟交易",
      "预测市场",
      "订单簿回测",
      "Polymarket",
      "paper trading"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--from",
      "polymarket-paper-trader",
      "pm-trader-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "vibe-check",
    "title": "vibe-check-mcp-server",
    "publisher": "PV-Bhat",
    "repo": "PV-Bhat/vibe-check-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/186011573?s=96&v=4",
    "homepage": "https://github.com/PV-Bhat/vibe-check-mcp-server",
    "category": "agents-workflows",
    "descriptionZh": "AI 智能体元认知监督工具，通过自适应中断机制引导模型对齐目标、自我反思与安全校验。",
    "descriptionEn": "Provide metacognitive oversight for AI agents with adaptive interrupts for alignment, reflection, and safety.",
    "keywords": [
      "元认知监督",
      "自我反思",
      "安全对齐",
      "vibe-check",
      "oversight"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@pv-bhat/vibe-check-mcp"
    ],
    "inputs": [
      {
        "key": "YOUR_API_KEY",
        "where": "env",
        "labelZh": "服务 API 密钥",
        "labelEn": "Service API Key",
        "descriptionZh": "必填，用于认证 vibe-check 依赖的模型或云端校验服务。",
        "descriptionEn": "Required API key for the vibe-check service.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "sosumi",
    "title": "Sosumi",
    "publisher": "NSHipster",
    "repo": "NSHipster/sosumi.ai",
    "icon": "https://avatars.githubusercontent.com/u/3135314?s=96&v=4",
    "homepage": "https://sosumi.ai",
    "category": "knowledge-research",
    "descriptionZh": "以干净 Markdown 格式检索并阅读苹果官方开发者文档、人机界面指南（HIG）与 WWDC 演讲实录。",
    "descriptionEn": "Search and read Apple developer documentation, Human Interface Guidelines, and WWDC transcripts as Markdown.",
    "keywords": [
      "苹果文档",
      "设计规范",
      "开发资料",
      "WWDC",
      "HIG"
    ],
    "transport": "streamable-http",
    "url": "https://sosumi.ai/mcp",
    "inputs": []
  },
  {
    "id": "telemem",
    "title": "telemem",
    "publisher": "TeleAI-UAGI",
    "repo": "TeleAI-UAGI/telemem",
    "icon": "https://avatars.githubusercontent.com/u/176368835?s=96&v=4",
    "homepage": "https://github.com/TeleAI-UAGI/telemem",
    "category": "agents-workflows",
    "descriptionZh": "支持角色感知与多模态记忆的智能体长期记忆系统，兼容 mem0 接口并支持全本地运行（需本机安装 uv）",
    "descriptionEn": "Provide character-aware, multimodal long-term memory compatible with mem0 and optional fully local execution.",
    "keywords": [
      "多模态记忆",
      "角色记忆",
      "长期记忆",
      "telemem",
      "mem0"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "telemem"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "OPENAI_API_KEY",
        "where": "env",
        "labelZh": "OpenAI API 密钥",
        "labelEn": "OpenAI API Key",
        "descriptionZh": "可选，默认用于 OpenAI 推理与向量嵌入；使用本地 TELEMEM_CONFIG 配置时无需填写。",
        "descriptionEn": "Optional API key for default OpenAI LLM/embeddings; not required when using a local TELEMEM_CONFIG.",
        "secret": true
      }
    ]
  },
  {
    "id": "entroly",
    "title": "Entroly",
    "publisher": "juyterman1000",
    "repo": "juyterman1000/entroly",
    "icon": "https://avatars.githubusercontent.com/u/208309368?s=96&v=4",
    "homepage": "https://github.com/juyterman1000/entroly",
    "category": "agents-workflows",
    "descriptionZh": "智能体上下文工程与质量保障工具，协助优化提示词上下文、降低调用成本并核验输出结果。",
    "descriptionEn": "Optimize AI agent context engineering, token costs, and output verification.",
    "keywords": [
      "上下文工程",
      "成本优化",
      "输出核验",
      "Entroly",
      "context"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "entroly-mcp"
    ],
    "inputs": []
  },
  {
    "id": "mirroir",
    "title": "mirroir-mcp",
    "publisher": "jfarcand",
    "repo": "jfarcand/mirroir-mcp",
    "icon": "https://avatars.githubusercontent.com/u/51285?s=96&v=4",
    "homepage": "https://github.com/jfarcand/mirroir-mcp",
    "category": "utilities",
    "descriptionZh": "通过 macOS iPhone 镜像功能操控真机 iPhone，支持截屏、点击、滑动与文本输入。",
    "descriptionEn": "Control a real iPhone through macOS iPhone Mirroring with screenshot, tap, swipe, and typing actions.",
    "keywords": [
      "iPhone 镜像",
      "手机控制",
      "屏幕操作",
      "mirroir",
      "iOS automation"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "mirroir-mcp"
    ],
    "inputs": []
  },
  {
    "id": "seo-monster",
    "title": "seo-monster",
    "publisher": "avansaber",
    "repo": "avansaber/seo-monster",
    "icon": "https://avatars.githubusercontent.com/u/30596222?s=96&v=4",
    "homepage": "https://www.avansaber.com/seomonster/",
    "category": "web-browser",
    "descriptionZh": "本地优先的 SEO 综合分析工具，支持追踪 AI 引用、Search Console、GA4、PageSpeed、Cloudflare、IndexNow 与 CrUX 数据（需本机安装 uv）",
    "descriptionEn": "Local-first SEO MCP server for tracking AI citations, Search Console, GA4, PageSpeed, Cloudflare, IndexNow, and CrUX.",
    "keywords": [
      "SEO 优化",
      "网站分析",
      "AI 引用追踪",
      "PageSpeed",
      "Search Console"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "seo-monster"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "PSI_API_KEY",
        "where": "env",
        "labelZh": "PageSpeed Insights API 密钥",
        "labelEn": "PageSpeed Insights API Key",
        "descriptionZh": "用于 PageSpeed Insights 与 Chrome UX Report 历史数据工具的 Google API 密钥；留空也可匿名调用但受更严格限流。",
        "descriptionEn": "Optional Google API key shared by PageSpeed Insights and Chrome UX Report History tools; works anonymously at lower rate limits if unset.",
        "secret": true
      },
      {
        "key": "CF_API_TOKEN",
        "where": "env",
        "labelZh": "Cloudflare API 令牌",
        "labelEn": "Cloudflare API Token",
        "descriptionZh": "仅使用 Cloudflare 相关工具时需要，需具备 Zone、DNS 与 Account Analytics 只读权限（若开启写入模式还需对应编辑与清理缓存权限）。",
        "descriptionEn": "Optional Cloudflare API token required only for Cloudflare tools (needs read scopes, plus edit/purge scopes if destructive mode is enabled).",
        "secret": true
      },
      {
        "key": "SEO_MCP_INDEXNOW_KEY",
        "where": "env",
        "labelZh": "IndexNow 共享密钥",
        "labelEn": "IndexNow Shared Key",
        "descriptionZh": "自定义的 8-128 位十六进制字符串，仅在使用 IndexNow 提交工具时需要，并需在站点根目录托管对应验证文本文件。",
        "descriptionEn": "Optional 8-128 hex character string required only for IndexNow tools; host the verification file at https://<your-host>/<key>.txt.",
        "secret": true
      },
      {
        "key": "DATAFORSEO_LOGIN",
        "where": "env",
        "labelZh": "DataForSEO 登录账号",
        "labelEn": "DataForSEO Login",
        "descriptionZh": "可选的 DataForSEO Basic 认证账号，用于解锁 SERP 分析、关键词搜索量、竞争对手缺口与 Google AI Overview 引用追踪。",
        "descriptionEn": "Optional DataForSEO Basic-auth login unlocking SERP, keyword metrics, competitor gaps, and Google AI Overview citations.",
        "secret": true
      },
      {
        "key": "DATAFORSEO_PASSWORD",
        "where": "env",
        "labelZh": "DataForSEO 登录密码",
        "labelEn": "DataForSEO Password",
        "descriptionZh": "可选的 DataForSEO Basic 认证密码，需与 DATAFORSEO_LOGIN 配套填写。",
        "descriptionEn": "Optional DataForSEO Basic-auth password, required when DATAFORSEO_LOGIN is provided.",
        "secret": true
      },
      {
        "key": "OPENPAGERANK_API_KEY",
        "where": "env",
        "labelZh": "Open PageRank API 密钥",
        "labelEn": "Open PageRank API Key",
        "descriptionZh": "可选的 DomCop Open PageRank 免费 API 密钥，用于页面 SERP 缺口分析中的竞品域名权重参考。",
        "descriptionEn": "Optional free Open PageRank (DomCop) API key used as a domain-authority proxy in on-page SERP gap analysis.",
        "secret": true
      },
      {
        "key": "PERPLEXITY_API_KEY",
        "where": "env",
        "labelZh": "Perplexity API 密钥",
        "labelEn": "Perplexity API Key",
        "descriptionZh": "可选的 Perplexity Sonar API 密钥，用于追踪 AI 搜索引擎中的站点引用表现。",
        "descriptionEn": "Optional Perplexity Sonar API key used as one of the AI answer engines for citation tracking.",
        "secret": true
      },
      {
        "key": "OPENAI_API_KEY",
        "where": "env",
        "labelZh": "OpenAI API 密钥",
        "labelEn": "OpenAI API Key",
        "descriptionZh": "可选的 OpenAI API 密钥，用于通过 Responses 联网搜索检测 AI 引用情况。",
        "descriptionEn": "Optional OpenAI API key used with web search for AI citation tracking.",
        "secret": true
      },
      {
        "key": "ANTHROPIC_API_KEY",
        "where": "env",
        "labelZh": "Anthropic API 密钥",
        "labelEn": "Anthropic API Key",
        "descriptionZh": "可选的 Anthropic API 密钥，用于通过联网检索工具检测 AI 引用表现。",
        "descriptionEn": "Optional Anthropic API key used with the web_search tool for AI citation tracking.",
        "secret": true
      },
      {
        "key": "GEMINI_API_KEY",
        "where": "env",
        "labelZh": "Gemini API 密钥",
        "labelEn": "Gemini API Key",
        "descriptionZh": "可选的 Google Gemini API 密钥，基于 Search Grounding 评估 AI 搜索引用。",
        "descriptionEn": "Optional Google Gemini API key with Search grounding for AI citation tracking.",
        "secret": true
      },
      {
        "key": "GOOGLE_ADS_DEVELOPER_TOKEN",
        "where": "env",
        "labelZh": "Google Ads 开发者令牌",
        "labelEn": "Google Ads Developer Token",
        "descriptionZh": "可选的 Google Ads API 开发者令牌，可替代 DataForSEO 获取关键词搜索量数据。",
        "descriptionEn": "Optional Google Ads API developer token serving as a volume-only alternative to DataForSEO.",
        "secret": true
      }
    ]
  },
  {
    "id": "evmole",
    "title": "EVMole",
    "publisher": "cdump",
    "repo": "cdump/evmole",
    "icon": "https://avatars.githubusercontent.com/u/449375?s=96&v=4",
    "homepage": "https://github.com/cdump/evmole/tree/master/agent/mcp",
    "category": "developer-tools",
    "descriptionZh": "本地结构化分析已部署的 EVM 合约运行时字节码，无需源码即可提取函数签名与接口信息。",
    "descriptionEn": "Perform local structured analysis of deployed EVM runtime bytecode without source code.",
    "keywords": [
      "EVM 字节码",
      "智能合约逆向",
      "区块链开发",
      "evmole",
      "Solidity"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "evmole-mcp"
    ],
    "inputs": []
  },
  {
    "id": "godot-2",
    "title": "godot-mcp",
    "publisher": "tomyud1",
    "repo": "tomyud1/godot-mcp",
    "icon": "https://avatars.githubusercontent.com/u/61199390?s=96&v=4",
    "homepage": "https://github.com/tomyud1/godot-mcp",
    "category": "developer-tools",
    "descriptionZh": "深度集成 Godot 游戏引擎，支持 AI 直接检查并控制 Godot 编辑器中的场景与节点。",
    "descriptionEn": "Integrate with the Godot game engine so AI assistants can inspect and control the Godot editor.",
    "keywords": [
      "Godot 引擎",
      "游戏开发",
      "编辑器集成",
      "godot-mcp",
      "game dev"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "godot-mcp-server"
    ],
    "inputs": []
  },
  {
    "id": "fiscal-brasil",
    "title": "MCP Fiscal Brasil",
    "publisher": "DeHor-Labs",
    "repo": "DeHor-Labs/mcp-fiscal-brasil",
    "icon": "https://avatars.githubusercontent.com/u/290915208?s=96&v=4",
    "homepage": "https://github.com/DeHor-Labs/mcp-fiscal-brasil",
    "category": "knowledge-research",
    "descriptionZh": "无需 API 密钥即可查询巴西财税规则与编码，涵盖 CNPJ、NF-e、IBS/CBS、ICMS 及 NCM/CFOP（需本机安装 uv）",
    "descriptionEn": "Query Brazilian tax rules and codes including CNPJ, NF-e, IBS/CBS, ICMS, and NCM/CFOP without an API key.",
    "keywords": [
      "巴西税务",
      "财税查询",
      "CNPJ",
      "NF-e",
      "Brazil tax"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "mcp-fiscal-brasil"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "molio",
    "title": "Molio Knowledge Base",
    "publisher": "zhuzhaoyun",
    "repo": "zhuzhaoyun/Molio",
    "icon": "https://avatars.githubusercontent.com/u/49101861?s=96&v=4",
    "homepage": "https://molio.cn/",
    "category": "knowledge-research",
    "descriptionZh": "只读接入本地 Molio 知识库，支持全文检索、浏览阅读与基于本地笔记的 AI 问答。",
    "descriptionEn": "Read-only access to your local Molio knowledge base for searching, browsing, reading, and AI Q&A.",
    "keywords": [
      "本地知识库",
      "笔记检索",
      "AI 问答",
      "Molio",
      "knowledge base"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@molio/cli",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "funplay-cocos",
    "title": "Funplay Cocos MCP",
    "publisher": "FunplayAI",
    "repo": "FunplayAI/funplay-cocos-mcp",
    "icon": "https://avatars.githubusercontent.com/u/274467746?s=96&v=4",
    "homepage": "https://github.com/FunplayAI/funplay-cocos-mcp",
    "category": "developer-tools",
    "descriptionZh": "为本地 Cocos Creator 编辑器提供 stdio 桥接服务，助力 AI 辅助场景编辑与游戏开发。",
    "descriptionEn": "Stdio bridge for connecting AI assistants to a local Cocos Creator editor instance.",
    "keywords": [
      "Cocos Creator",
      "游戏引擎",
      "编辑器桥接",
      "cocos",
      "game dev"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "funplay-cocos-mcp"
    ],
    "inputs": []
  },
  {
    "id": "abell",
    "title": "abell",
    "publisher": "abelljs",
    "repo": "abelljs/abell",
    "icon": "https://avatars.githubusercontent.com/u/63695854?s=96&v=4",
    "homepage": "https://github.com/abelljs/abell",
    "category": "developer-tools",
    "descriptionZh": "为静态站点生成器 Abell 提供配套 AI 工具链与项目开发辅助能力。",
    "descriptionEn": "AI tools and MCP integration for building static sites with the Abell framework.",
    "keywords": [
      "静态网站",
      "前端框架",
      "Abell",
      "static site",
      "developer tools"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "abell-ai"
    ],
    "inputs": []
  },
  {
    "id": "mcptoon",
    "title": "mcptoon",
    "publisher": "activeing123",
    "repo": "activeing123/mcptoon",
    "icon": "https://avatars.githubusercontent.com/u/305860409?s=96&v=4",
    "homepage": "https://mcptoon.github.io/",
    "category": "agents-workflows",
    "descriptionZh": "零依赖整合 MCP 工具与智能体技能的命令行工具，显著压缩上下文 Token 消耗（需本机安装 uv）",
    "descriptionEn": "Bundle MCP tools and agent skills in a zero-dependency CLI to drastically reduce token usage.",
    "keywords": [
      "Token 优化",
      "智能体技能",
      "命令行工具",
      "mcptoon",
      "agent skills"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "mcptoon"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "mu",
    "title": "mu",
    "publisher": "micro",
    "repo": "micro/mu",
    "icon": "https://avatars.githubusercontent.com/u/5161210?s=96&v=4",
    "homepage": "https://micro.mu",
    "category": "utilities",
    "descriptionZh": "单一服务端点聚合新闻、网页搜索、邮件、行情、天气、地点、文件、日历与联系人等 67 项日常工具。",
    "descriptionEn": "Single endpoint providing 67 tools across news, web search, mail, markets, weather, places, files, calendar, and contacts.",
    "keywords": [
      "聚合工具",
      "日常助手",
      "邮件日历",
      "mu",
      "multi-tool"
    ],
    "transport": "streamable-http",
    "url": "https://micro.mu/mcp",
    "inputs": []
  },
  {
    "id": "marm",
    "title": "marm-mcp-server",
    "publisher": "Lyellr88",
    "repo": "Lyellr88/marm-memory",
    "icon": "https://avatars.githubusercontent.com/u/215211484?s=96&v=4",
    "homepage": "https://github.com/Lyellr88/marm-memory",
    "category": "agents-workflows",
    "descriptionZh": "通用型 AI 记忆管理服务器，提供持久化记忆存储与高准确度语义检索能力（需本机安装 uv）",
    "descriptionEn": "Universal MCP server offering persistent AI memory management and semantic search.",
    "keywords": [
      "长期记忆",
      "语义检索",
      "上下文管理",
      "marm",
      "AI memory"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "marm-mcp-server",
      "stdio"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "odoo",
    "title": "mcp-odoo",
    "publisher": "erpipe-org",
    "repo": "erpipe-org/mcp-odoo",
    "icon": "https://avatars.githubusercontent.com/u/307921792?s=96&v=4",
    "homepage": "https://tuanle96.github.io/mcp-odoo/",
    "category": "integrations-sharing",
    "descriptionZh": "连接多实例 Odoo ERP 系统，提供受控写入保护以安全执行企业业务操作（需本机安装 uv）",
    "descriptionEn": "Multi-instance Odoo ERP integration with gated write operations for safe business automation.",
    "keywords": [
      "Odoo ERP",
      "企业管理",
      "业务系统集成",
      "odoo",
      "ERP"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "odoo-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "ODOO_URL",
        "where": "env",
        "labelZh": "Odoo 服务器地址",
        "labelEn": "Odoo Server URL",
        "descriptionZh": "Odoo 实例的完整访问 URL，例如 https://mycompany.odoo.com。",
        "descriptionEn": "Full URL of your Odoo server, e.g. https://mycompany.odoo.com.",
        "required": true
      },
      {
        "key": "ODOO_DB",
        "where": "env",
        "labelZh": "Odoo 数据库名",
        "labelEn": "Odoo Database Name",
        "descriptionZh": "需要连接的 Odoo 数据库名称。",
        "descriptionEn": "Name of the target Odoo database.",
        "required": true
      },
      {
        "key": "ODOO_USERNAME",
        "where": "env",
        "labelZh": "Odoo 登录账号",
        "labelEn": "Odoo Login Email",
        "descriptionZh": "用于登录 Odoo 系统的用户邮箱地址。",
        "descriptionEn": "Odoo user login email address.",
        "required": true
      },
      {
        "key": "ODOO_PASSWORD",
        "where": "env",
        "labelZh": "Odoo 密码或密钥",
        "labelEn": "Odoo Password or API Key",
        "descriptionZh": "对应账号的登录密码或 Odoo API 密钥。",
        "descriptionEn": "Account password or Odoo API key.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "monday-com",
    "title": "monday.com",
    "publisher": "mondaycom",
    "repo": "mondaycom/mcp",
    "icon": "https://avatars.githubusercontent.com/u/61420283?s=96&v=4",
    "homepage": "https://github.com/mondaycom/mcp",
    "category": "integrations-sharing",
    "descriptionZh": "官方 monday.com 协作平台集成服务，用于管理项目看板、任务条目与团队工作流。",
    "descriptionEn": "Official monday.com MCP server for managing boards, items, and team workflows.",
    "keywords": [
      "项目管理",
      "团队协作",
      "看板任务",
      "monday.com",
      "workflow"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.monday.com/mcp",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "monday.com 授权令牌",
        "labelEn": "monday.com Authorization Token",
        "descriptionZh": "monday.com API 令牌，支持填写 'Bearer your_token_here' 或直接填写令牌本身。",
        "descriptionEn": "Your monday.com API token, formatted as 'Bearer your_token_here' or just the raw token.",
        "secret": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "spec-driven-development",
    "title": "spec-driven-development",
    "publisher": "formulahendry",
    "repo": "formulahendry/mcp-server-spec-driven-development",
    "icon": "https://avatars.githubusercontent.com/u/1050213?s=96&v=4",
    "homepage": "https://github.com/formulahendry/mcp-server-spec-driven-development",
    "category": "developer-tools",
    "descriptionZh": "推动规范驱动开发（SDD）工程流，引导 AI 严格按照需求规格与设计文档编写代码。",
    "descriptionEn": "Facilitate structured spec-driven development workflows for AI coding beyond ad-hoc prompting.",
    "keywords": [
      "规范驱动开发",
      "研发流程",
      "需求文档",
      "spec-driven",
      "SDD"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "mcp-server-spec-driven-development"
    ],
    "inputs": []
  },
  {
    "id": "android-agent",
    "title": "Ghost in the Droid",
    "publisher": "ghost-in-the-droid",
    "repo": "ghost-in-the-droid/android-agent",
    "icon": "https://avatars.githubusercontent.com/u/273162000?s=96&v=4",
    "homepage": "https://github.com/ghost-in-the-droid/android-agent",
    "category": "agents-workflows",
    "descriptionZh": "赋予大模型操控真实 Android 或 iPhone 设备的执行能力，内置 62 项移动端自动化工具（需本机安装 uv）",
    "descriptionEn": "Give LLM agents a real Android or iPhone body with 62 MCP tools for mobile automation.",
    "keywords": [
      "手机自动化",
      "安卓控制",
      "移动端代理",
      "android-agent",
      "mobile automation"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "ghost-in-the-droid"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "12306-2",
    "title": "mcp-server-12306",
    "publisher": "drfccv",
    "repo": "drfccv/mcp-server-12306",
    "icon": "https://avatars.githubusercontent.com/u/65041949?s=96&v=4",
    "homepage": "https://github.com/drfccv/mcp-server-12306",
    "category": "utilities",
    "descriptionZh": "提供中国铁路 12306 火车车次、时刻表及余票信息实时查询服务（需本机安装 uv）",
    "descriptionEn": "Query China Railway 12306 train schedules and real-time ticket availability.",
    "keywords": [
      "火车票查询",
      "12306",
      "出行助手",
      "train tickets",
      "railway"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "mcp-server-12306"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "mcp-server",
    "title": "SV Number MCP",
    "publisher": "sv-number",
    "repo": "sv-number/mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/299902966?s=96&v=4",
    "homepage": "https://sms-verification-number.com/en/number-for-ai-agents/",
    "category": "utilities",
    "descriptionZh": "为 AI 智能体分配专属虚拟手机号并自动接收短信验证码，助力自动化注册与身份验证。",
    "descriptionEn": "Provision private phone numbers for AI agents to receive and return SMS verification codes.",
    "keywords": [
      "短信验证码",
      "虚拟手机号",
      "自动化注册",
      "sv-number",
      "SMS verification"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "sv-number-mcp"
    ],
    "inputs": [
      {
        "key": "SVN_API_KEY",
        "where": "env",
        "labelZh": "SV Number API 密钥",
        "labelEn": "SV Number API Key",
        "descriptionZh": "从 sms-verification-number.com 个人资料页面获取的 API 密钥。",
        "descriptionEn": "API key obtained from your sms-verification-number.com profile page.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "finlab-ai",
    "title": "finlab-ai",
    "publisher": "koreal6803",
    "repo": "koreal6803/finlab-ai",
    "icon": "https://avatars.githubusercontent.com/u/7858648?s=96&v=4",
    "homepage": "https://finlab.finance",
    "category": "knowledge-research",
    "descriptionZh": "量化交易研究与策略回测平台，集成 900 余项金融数据字段及 60 多种策略范例。",
    "descriptionEn": "Quantitative trading toolkit featuring 900+ data columns, backtesting, and 60+ strategy examples.",
    "keywords": [
      "量化交易",
      "策略回测",
      "金融数据",
      "finlab",
      "quant"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.finlab.finance/mcp",
    "inputs": []
  },
  {
    "id": "cotal",
    "title": "COTAL actions (cotal.ai)",
    "publisher": "Cotal-AI",
    "repo": "Cotal-AI/Cotal",
    "icon": "https://avatars.githubusercontent.com/u/289881936?s=96&v=4",
    "homepage": "https://cotal.ai",
    "category": "integrations-sharing",
    "descriptionZh": "接入 Cotal.ai 平台接口，用于查看产品概览、站内检索、构建日志、用户反馈与云候补列表。",
    "descriptionEn": "Access Cotal.ai actions including product overview, site search, build logs, feedback, and waitlist.",
    "keywords": [
      "Cotal",
      "产品信息",
      "开发日志",
      "cotal.ai",
      "SaaS"
    ],
    "transport": "streamable-http",
    "url": "https://cotal.ai/mcp",
    "inputs": []
  },
  {
    "id": "homebutler",
    "title": "homebutler",
    "publisher": "Higangssh",
    "repo": "Higangssh/homebutler",
    "icon": "https://avatars.githubusercontent.com/u/149052256?s=96&v=4",
    "homepage": "https://github.com/Higangssh/homebutler",
    "category": "developer-tools",
    "descriptionZh": "向智能体汇报服务器自上次巡检以来的变更状态，覆盖运行指标、Docker、备份与 Proxmox。",
    "descriptionEn": "Report server changes since the last inspection across host status, Docker, backups, and Proxmox.",
    "keywords": [
      "服务器监控",
      "运维诊断",
      "Docker",
      "Proxmox",
      "homebutler"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "homebutler"
    ],
    "inputs": []
  },
  {
    "id": "flutter-skill",
    "title": "flutter-skill",
    "publisher": "ai-dashboad",
    "repo": "ai-dashboad/flutter-skill",
    "icon": "https://avatars.githubusercontent.com/u/255275488?s=96&v=4",
    "homepage": "https://github.com/ai-dashboad/flutter-skill",
    "category": "developer-tools",
    "descriptionZh": "面向 10 大平台的 AI 端到端自动化测试方案，提供 253 个操作接口且无需编写测试脚本。",
    "descriptionEn": "AI-powered E2E testing across 10 platforms with 253 MCP tools and zero test code required.",
    "keywords": [
      "端到端测试",
      "自动化测试",
      "跨平台",
      "flutter-skill",
      "E2E testing"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "flutter-skill"
    ],
    "inputs": []
  },
  {
    "id": "nanobanana",
    "title": "nanobanana-mcp-server",
    "publisher": "zhongweili",
    "repo": "zhongweili/nanobanana-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/8005157?s=96&v=4",
    "homepage": "https://github.com/zhongweili/nanobanana-mcp-server",
    "category": "media-vision",
    "descriptionZh": "基于 Gemini 能力提供 AI 图像生成与画面编辑服务，支持文生图及局部修改（需本机安装 uv）",
    "descriptionEn": "Provide AI image generation and editing capabilities powered by Gemini models.",
    "keywords": [
      "图像生成",
      "AI 修图",
      "图片编辑",
      "nanobanana",
      "image generation"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "nanobanana-mcp-server"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "GEMINI_API_KEY",
        "where": "env",
        "labelZh": "Gemini API 密钥",
        "labelEn": "Gemini API Key",
        "descriptionZh": "用于调用图像生成与编辑模型的 Google Gemini API 密钥。",
        "descriptionEn": "Your Google Gemini API key for image generation and editing.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "clawdcursor",
    "title": "clawdcursor",
    "publisher": "AmrDab",
    "repo": "AmrDab/clawdcursor",
    "icon": "https://avatars.githubusercontent.com/u/139714613?s=96&v=4",
    "homepage": "https://github.com/AmrDab/clawdcursor",
    "category": "agents-workflows",
    "descriptionZh": "跨操作系统安全桌面操控工具，充当各类 AI 智能体的通用 GUI 兜底执行层。",
    "descriptionEn": "Safe cross-OS desktop control execution layer for any AI agent.",
    "keywords": [
      "桌面自动化",
      "GUI 操控",
      "跨平台",
      "clawdcursor",
      "desktop control"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "clawdcursor",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "color-space",
    "title": "color-space",
    "publisher": "colorjs",
    "repo": "colorjs/color-space",
    "icon": "https://avatars.githubusercontent.com/u/26192701?s=96&v=4",
    "homepage": "https://color-space.io/",
    "category": "utilities",
    "descriptionZh": "支持 221 种色彩空间的精准转换及 CSS 色值、色域判定与 LUT 查找表计算，经权威文献校验。",
    "descriptionEn": "Convert across 221 color spaces with CSS string parsing, gamut checking, and LUT support.",
    "keywords": [
      "色彩空间",
      "颜色转换",
      "CSS 色值",
      "color-space",
      "colorimetry"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "color-space",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "ruv-swarm",
    "title": "ruv-swarm",
    "publisher": "ruvnet",
    "repo": "ruvnet/ruv-FANN",
    "icon": "https://avatars.githubusercontent.com/u/2934394?s=96&v=4",
    "homepage": "https://github.com/ruvnet/ruv-FANN",
    "category": "agents-workflows",
    "descriptionZh": "借助 WebAssembly 加速的神经网络群体编排工具，支持高效协调多智能体协作任务。",
    "descriptionEn": "Neural network swarm orchestration accelerated by WebAssembly with MCP integration.",
    "keywords": [
      "群体智能",
      "多智能体编排",
      "WebAssembly",
      "ruv-swarm",
      "swarm"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "ruv-swarm"
    ],
    "inputs": []
  },
  {
    "id": "claude-code-organizer",
    "title": "claude-code-organizer",
    "publisher": "mcpware",
    "repo": "mcpware/cross-code-organizer",
    "icon": "https://avatars.githubusercontent.com/u/269031962?s=96&v=4",
    "homepage": "https://github.com/mcpware/cross-code-organizer",
    "category": "agents-workflows",
    "descriptionZh": "以可视化拖拽方式整理并管理 Claude Code 的记忆、技能、MCP 服务器、命令、智能体与规则。",
    "descriptionEn": "Organize Claude Code memories, skills, MCP servers, commands, agents, and rules via drag-and-drop.",
    "keywords": [
      "Claude Code",
      "配置整理",
      "技能管理",
      "organizer",
      "agent config"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@mcpware/claude-code-organizer"
    ],
    "inputs": []
  },
  {
    "id": "guaardvark",
    "title": "Guaardvark",
    "publisher": "guaardvark",
    "repo": "guaardvark/guaardvark",
    "icon": "https://avatars.githubusercontent.com/u/264240743?s=96&v=4",
    "homepage": "https://guaardvark.com/mcp/",
    "category": "media-vision",
    "descriptionZh": "连接本机 GPU 驱动的 Guaardvark AI 工作室，统一生成图像、视频、音乐、语音并支持本地 RAG（需本机安装 uv）",
    "descriptionEn": "Local GPU-powered AI studio for images, video, music, voice, and RAG (requires Guaardvark app).",
    "keywords": [
      "本地 AI",
      "多媒体生成",
      "本地 RAG",
      "Guaardvark",
      "local GPU"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "guaardvark",
      "mcp",
      "serve"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "blockrun",
    "title": "blockrun-mcp",
    "publisher": "BlockRunAI",
    "repo": "BlockRunAI/blockrun-mcp",
    "icon": "https://avatars.githubusercontent.com/u/250889376?s=96&v=4",
    "homepage": "https://github.com/BlockRunAI/blockrun-mcp",
    "category": "knowledge-research",
    "descriptionZh": "为 AI 智能体提供网页搜索、深度研究、预测市场与加密数据服务，支持通过 x402 按次结算。",
    "descriptionEn": "Web search, deep research, prediction markets, and crypto data for AI agents with x402 pay-per-call.",
    "keywords": [
      "深度研究",
      "加密数据",
      "预测市场",
      "blockrun",
      "x402"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@blockrun/mcp"
    ],
    "inputs": [
      {
        "key": "BLOCKRUN_WALLET_KEY",
        "where": "env",
        "labelZh": "Base EVM 钱包私钥",
        "labelEn": "Base EVM Wallet Key",
        "descriptionZh": "可选的 0x 开头 EVM 私钥，用于在 Base 链支付 USDC 及签名 Polymarket；未填写时将自动生成钱包。",
        "descriptionEn": "Optional 0x-prefixed EVM private key for USDC payments on Base and Polymarket signing; auto-generated if unset.",
        "secret": true
      },
      {
        "key": "SOLANA_WALLET_KEY",
        "where": "env",
        "labelZh": "Solana 钱包私钥",
        "labelEn": "Solana Wallet Key",
        "descriptionZh": "可选的 Base58 格式 Solana 私钥，设置后将使用 Solana 链结算 USDC；未填写时将自动生成钱包。",
        "descriptionEn": "Optional bs58 Solana private key for USDC payments on Solana; selects Solana chain when set.",
        "secret": true
      },
      {
        "key": "BLOCKRUN_API_KEY",
        "where": "env",
        "labelZh": "BlockRun API 密钥",
        "labelEn": "BlockRun API Key",
        "descriptionZh": "可选的 BlockRun 账户密钥，优先从预付余额扣费并免除单次链上网络手续费。",
        "descriptionEn": "Optional BlockRun account API key to bill prepaid balance without per-call network fees; takes priority over wallets.",
        "secret": true
      }
    ]
  },
  {
    "id": "sec-edgar",
    "title": "sec-edgar-mcp",
    "publisher": "stefanoamorelli",
    "repo": "stefanoamorelli/sec-edgar-mcp",
    "icon": "https://avatars.githubusercontent.com/u/10986064?s=96&v=4",
    "homepage": "https://github.com/stefanoamorelli/sec-edgar-mcp",
    "category": "knowledge-research",
    "descriptionZh": "接入美国证券交易委员会 SEC EDGAR 官方接口，便捷检索并分析上市公司财报与公开文件（需本机安装 uv）",
    "descriptionEn": "Access US public company filings and disclosures directly through the official SEC EDGAR API.",
    "keywords": [
      "美股财报",
      "SEC 公告",
      "金融合规",
      "sec-edgar",
      "filings"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "sec-edgar-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "SEC_EDGAR_USER_AGENT",
        "where": "env",
        "labelZh": "SEC EDGAR 用户代理标识",
        "labelEn": "SEC EDGAR User-Agent",
        "descriptionZh": "访问 SEC EDGAR API 所需的自定义 User-Agent 标识（通常包含应用名称与联系邮箱）。",
        "descriptionEn": "User-Agent header required to access the SEC EDGAR API.",
        "required": true
      }
    ]
  },
  {
    "id": "aktools-2",
    "title": "AkTools MCP Server",
    "publisher": "aahl",
    "repo": "aahl/mcp-aktools",
    "icon": "https://avatars.githubusercontent.com/u/33683650?s=96&v=4",
    "homepage": "https://github.com/aahl/mcp-aktools",
    "category": "knowledge-research",
    "descriptionZh": "提供股票与加密货币市场行情及基础财务数据查询能力，辅助投研分析（需本机安装 uv）",
    "descriptionEn": "Query stock and cryptocurrency market data for financial analysis.",
    "keywords": [
      "股票行情",
      "加密货币",
      "金融数据",
      "aktools",
      "crypto"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "mcp-aktools"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "jacobian",
    "title": "Jacobian",
    "publisher": "morluto",
    "repo": "morluto/jacobian",
    "icon": "https://avatars.githubusercontent.com/u/76467478?s=96&v=4",
    "homepage": "https://github.com/morluto/jacobian",
    "category": "utilities",
    "descriptionZh": "为 AI 智能体提供可执行数学计算与独立结果校验能力，大幅提升复杂推算的准确度。",
    "descriptionEn": "Executable mathematics and independent calculation verification for AI agents.",
    "keywords": [
      "数学计算",
      "结果校验",
      "符号运算",
      "Jacobian",
      "math verification"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "jacobian",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "clauder",
    "title": "ClaudeR - RStudio MCP Server",
    "publisher": "IMNMV",
    "repo": "IMNMV/ClaudeR",
    "icon": "https://avatars.githubusercontent.com/u/77558626?s=96&v=4",
    "homepage": "https://github.com/IMNMV/ClaudeR",
    "category": "developer-tools",
    "descriptionZh": "将 RStudio 连接至 AI 助手，支持交互式编写 R 代码、执行统计分析与生成图表（需本机安装 uv）",
    "descriptionEn": "Connect RStudio to AI assistants for interactive R coding and data analysis.",
    "keywords": [
      "R 语言",
      "RStudio",
      "统计分析",
      "ClaudeR",
      "data analysis"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "clauder-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "agent-recall",
    "title": "agent-recall",
    "publisher": "Goldentrii",
    "repo": "Goldentrii/AgentRecall-X",
    "icon": "https://avatars.githubusercontent.com/u/232191022?s=96&v=4",
    "homepage": "https://github.com/Goldentrii/AgentRecall-X",
    "category": "agents-workflows",
    "descriptionZh": "纯本地五层纠偏优先智能体记忆系统，通过精确度指标追踪智能体是否采纳历史警告。",
    "descriptionEn": "Local-only five-layer correction-first agent memory with precision KPIs tracking warning adherence.",
    "keywords": [
      "智能体记忆",
      "经验防错",
      "本地存储",
      "agent-recall",
      "memory"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "agent-recall-mcp"
    ],
    "inputs": []
  },
  {
    "id": "dbcode",
    "title": "DBCode",
    "publisher": "dbcodeio",
    "repo": "dbcodeio/public",
    "icon": "https://avatars.githubusercontent.com/u/132504122?s=96&v=4",
    "homepage": "https://dbcode.io/docs/ai/mcp",
    "category": "developer-tools",
    "descriptionZh": "复用本地 DBCode 连接配置，统一查询并探索超过 100 种数据库的表结构与业务数据。",
    "descriptionEn": "Query and explore 100+ databases seamlessly through your existing DBCode connections.",
    "keywords": [
      "数据库查询",
      "SQL 探索",
      "多数据源",
      "DBCode",
      "database"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@dbcode/mcp"
    ],
    "inputs": []
  },
  {
    "id": "mikrotik",
    "title": "mikrotik-mcp",
    "publisher": "wiresage",
    "repo": "wiresage/mikrotik-mcp",
    "icon": "https://avatars.githubusercontent.com/u/336195613?s=96&v=4",
    "homepage": "https://github.com/wiresage/mikrotik-mcp",
    "category": "developer-tools",
    "descriptionZh": "通过 SSH 接入 MikroTik 路由器，支持防火墙、NAT、路由、DHCP、DNS 与 WireGuard 管理（需本机安装 uv）",
    "descriptionEn": "Manage MikroTik routers over SSH including firewall, NAT, routing, DHCP, DNS, and WireGuard.",
    "keywords": [
      "路由器管理",
      "网络运维",
      "SSH",
      "MikroTik",
      "WireGuard"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "mcp-server-mikrotik"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "MIKROTIK_PASSWORD",
        "where": "env",
        "labelZh": "路由器 SSH 密码",
        "labelEn": "MikroTik SSH Password",
        "descriptionZh": "单设备模式下连接 MikroTik 路由器的 SSH 登录密码。",
        "descriptionEn": "SSH password for the MikroTik router in single-device mode.",
        "secret": true
      },
      {
        "key": "MIKROTIK_INVENTORY",
        "where": "env",
        "labelZh": "多设备清单配置",
        "labelEn": "Multi-Device Inventory",
        "descriptionZh": "内联 YAML 或 JSON 格式的多设备清单（包含凭据），优先级高于清单文件及单设备环境变量。",
        "descriptionEn": "Inline YAML or JSON list of devices with credentials; takes precedence over file and single-device settings.",
        "secret": true
      }
    ]
  },
  {
    "id": "fojin",
    "title": "fojin — Buddhist Canon Tools",
    "publisher": "xr843",
    "repo": "xr843/fojin",
    "icon": "https://avatars.githubusercontent.com/u/137012659?s=96&v=4",
    "homepage": "https://fojin.app",
    "category": "knowledge-research",
    "descriptionZh": "佛教典籍文献研读工具，支持全文检索、经文提取、跨藏经平行对照与词典查询并附 URN 引文。",
    "descriptionEn": "Search Buddhist canons, browse passages, compare cross-canon parallels, and query dictionaries with URN citations.",
    "keywords": [
      "佛典检索",
      "藏经研究",
      "平行经文",
      "fojin",
      "Buddhist canon"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.fojin.ai/mcp",
    "inputs": []
  },
  {
    "id": "smart-drawio",
    "title": "Smart Drawio",
    "publisher": "yunshenwuchuxun",
    "repo": "yunshenwuchuxun/smart-drawio-next",
    "icon": "https://avatars.githubusercontent.com/u/119496322?s=96&v=4",
    "homepage": "https://github.com/yunshenwuchuxun/smart-drawio-next",
    "category": "media-vision",
    "descriptionZh": "生成、校验、修复并美化可自由编辑的 draw.io XML 架构图与流程图。",
    "descriptionEn": "Generate, validate, repair, and style editable draw.io XML diagrams.",
    "keywords": [
      "架构图",
      "流程图",
      "draw.io",
      "XML 图表",
      "diagram"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@yunshenwuchuxun/smart-drawio-mcp"
    ],
    "inputs": [
      {
        "key": "SMART_DRAWIO_API_KEY",
        "where": "env",
        "labelZh": "模型服务商 API 密钥",
        "labelEn": "Model Provider API Key",
        "descriptionZh": "仅在使用内置模型生成图表时需要填写您的模型服务商 API 密钥。",
        "descriptionEn": "Your model provider API key, required only when using built-in model generation.",
        "secret": true
      }
    ]
  },
  {
    "id": "deepseek",
    "title": "DeepSeek MCP Server",
    "publisher": "DMontgomery40",
    "repo": "DMontgomery40/deepseek-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/130489651?s=96&v=4",
    "homepage": "https://github.com/DMontgomery40/deepseek-mcp-server",
    "category": "agents-workflows",
    "descriptionZh": "接入 DeepSeek 官方接口，支持对话生成、文本补全、可用模型列表及账户余额查询。",
    "descriptionEn": "DeepSeek MCP server supporting chat, completion, model listing, and balance endpoints.",
    "keywords": [
      "DeepSeek",
      "大模型接口",
      "对话补全",
      "AI model",
      "LLM"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "deepseek-mcp-server"
    ],
    "inputs": [
      {
        "key": "DEEPSEEK_API_KEY",
        "where": "env",
        "labelZh": "DeepSeek API 密钥",
        "labelEn": "DeepSeek API Key",
        "descriptionZh": "用于调用上游 DeepSeek 接口服务的 API 密钥。",
        "descriptionEn": "DeepSeek API key used to authenticate upstream requests.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "reddit-2",
    "title": "reddit-mcp-server",
    "publisher": "jordanburke",
    "repo": "jordanburke/reddit-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/67263?s=96&v=4",
    "homepage": "https://github.com/jordanburke/reddit-mcp-server",
    "category": "integrations-sharing",
    "descriptionZh": "完整支持 Reddit 社区读写交互，涵盖帖子搜索、评论回复与内容发布等操作。",
    "descriptionEn": "Full read/write Reddit MCP server for searching, reading, commenting, and creating posts.",
    "keywords": [
      "Reddit",
      "社区发帖",
      "评论互动",
      "social media",
      "reddit-mcp"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "reddit-mcp-server"
    ],
    "inputs": [
      {
        "key": "REDDIT_CLIENT_SECRET",
        "where": "env",
        "labelZh": "Reddit 应用密钥",
        "labelEn": "Reddit Client Secret",
        "descriptionZh": "在 Reddit 开发者平台注册应用后获取的 Client Secret。",
        "descriptionEn": "Client secret from your registered Reddit application.",
        "secret": true
      },
      {
        "key": "REDDIT_PASSWORD",
        "where": "env",
        "labelZh": "Reddit 账号密码",
        "labelEn": "Reddit Password",
        "descriptionZh": "登录 Reddit 账号的密码，仅在执行发帖或评论等写入操作时需要。",
        "descriptionEn": "Reddit account password, required for write operations such as posting or commenting.",
        "secret": true
      }
    ]
  },
  {
    "id": "supercmo",
    "title": "SuperCMO",
    "publisher": "SupercmoHQ",
    "repo": "SupercmoHQ/superCMO-skills",
    "icon": "https://avatars.githubusercontent.com/u/294267580?s=96&v=4",
    "homepage": "https://getsupercmo.ai",
    "category": "media-vision",
    "descriptionZh": "面向营销增长的多媒体内容创作工具，集图像、视频、语音合成及社媒调研能力于一体（需本机安装 uv）",
    "descriptionEn": "Marketing media generation toolkit for images, videos, and voiceovers using bring-your-own keys.",
    "keywords": [
      "营销素材",
      "视频生成",
      "AI 配音",
      "SuperCMO",
      "marketing media"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "supercmo-skills"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "WAVESPEED_API_KEY",
        "where": "env",
        "labelZh": "WaveSpeed API 密钥",
        "labelEn": "WaveSpeed API Key",
        "descriptionZh": "推荐填写的 WaveSpeed 密钥，用于生成营销图片与视频。",
        "descriptionEn": "Recommended WaveSpeed key for image and video generation.",
        "secret": true
      },
      {
        "key": "FAL_KEY",
        "where": "env",
        "labelZh": "fal.ai API 密钥",
        "labelEn": "fal.ai API Key",
        "descriptionZh": "可选的 fal.ai 密钥，用于图像与视频生成。",
        "descriptionEn": "Optional fal.ai key for image and video generation.",
        "secret": true
      },
      {
        "key": "ELEVENLABS_API_KEY",
        "where": "env",
        "labelZh": "ElevenLabs API 密钥",
        "labelEn": "ElevenLabs API Key",
        "descriptionZh": "可选的 ElevenLabs 密钥，用于生成营销配音旁白。",
        "descriptionEn": "Optional ElevenLabs key for AI voiceover generation.",
        "secret": true
      },
      {
        "key": "GEMINI_API_KEY",
        "where": "env",
        "labelZh": "Gemini API 密钥",
        "labelEn": "Gemini API Key",
        "descriptionZh": "可选的 Gemini 密钥，用于分析与理解图像或视频内容。",
        "descriptionEn": "Optional Gemini key for image and video content analysis.",
        "secret": true
      },
      {
        "key": "FIRECRAWL_API_KEY",
        "where": "env",
        "labelZh": "Firecrawl API 密钥",
        "labelEn": "Firecrawl API Key",
        "descriptionZh": "可选的 Firecrawl 密钥，用于抓取并提取指定网页内容。",
        "descriptionEn": "Optional Firecrawl key for extracting content from URLs.",
        "secret": true
      },
      {
        "key": "SCRAPECREATORS_API_KEY",
        "where": "env",
        "labelZh": "ScrapeCreators API 密钥",
        "labelEn": "ScrapeCreators API Key",
        "descriptionZh": "可选的 ScrapeCreators 密钥，用于社交媒体数据调研。",
        "descriptionEn": "Optional ScrapeCreators key for social media research.",
        "secret": true
      }
    ]
  },
  {
    "id": "omnisearch",
    "title": "mcp-omnisearch",
    "publisher": "spences10",
    "repo": "spences10/mcp-omnisearch",
    "icon": "https://avatars.githubusercontent.com/u/234708?s=96&v=4",
    "homepage": "https://github.com/spences10/mcp-omnisearch",
    "category": "web-browser",
    "descriptionZh": "将 Omnisearch 统一搜索与网页内容提取能力接入大模型，拓展实时联网检索范围。",
    "descriptionEn": "Integrate Omnisearch multi-provider web search and extraction capabilities with LLMs.",
    "keywords": [
      "全网搜索",
      "信息检索",
      "网页提取",
      "omnisearch",
      "search"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "mcp-omnisearch"
    ],
    "inputs": []
  },
  {
    "id": "flow",
    "title": "walkerOS Flow",
    "publisher": "elbwalker",
    "repo": "elbwalker/walkerOS",
    "icon": "https://avatars.githubusercontent.com/u/80784096?s=96&v=4",
    "homepage": "https://www.walkeros.io/docs/apps/mcp",
    "category": "developer-tools",
    "descriptionZh": "构建、校验、仿真并部署 walkerOS 数据采集与事件追踪处理管道。",
    "descriptionEn": "Build, validate, simulate, and deploy walkerOS event data pipelines.",
    "keywords": [
      "事件管道",
      "数据埋点",
      "流程仿真",
      "walkerOS",
      "analytics"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@walkeros/mcp"
    ],
    "inputs": [
      {
        "key": "WALKEROS_TOKEN",
        "where": "env",
        "labelZh": "walkerOS API 令牌",
        "labelEn": "walkerOS API Token",
        "descriptionZh": "可选的 walkerOS API 令牌；本地工具可免令牌运行，也可通过内置 auth 工具登录。",
        "descriptionEn": "Optional walkerOS API token; local tools work without it and auth can be handled via the login tool.",
        "secret": true
      }
    ]
  },
  {
    "id": "source-browser",
    "title": "walkerOS Source Browser",
    "publisher": "elbwalker",
    "repo": "elbwalker/walkerOS",
    "icon": "https://avatars.githubusercontent.com/u/80784096?s=96&v=4",
    "homepage": "https://www.walkeros.io/docs/apps/mcp",
    "category": "developer-tools",
    "descriptionZh": "生成、解析与校验 walkerOS 网页端事件采集所需的 data-elb HTML 标记属性。",
    "descriptionEn": "Generate, parse, and validate walkerOS data-elb HTML tagging attributes.",
    "keywords": [
      "HTML 埋点",
      "属性校验",
      "前端追踪",
      "walkerOS",
      "tagging"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@walkeros/mcp-source-browser"
    ],
    "inputs": []
  },
  {
    "id": "visualtorch",
    "title": "VisualTorch",
    "publisher": "hiddenstateresearch",
    "repo": "hiddenstateresearch/visualtorch",
    "icon": "https://avatars.githubusercontent.com/u/336308922?s=96&v=4",
    "homepage": "https://visualtorch.readthedocs.io/en/latest/markdown/get_started/mcp.html",
    "category": "media-vision",
    "descriptionZh": "从可信 PyTorch 模型源码直接渲染清晰的网络架构图与动态 GIF 演示（需本机安装 uv）",
    "descriptionEn": "Render PyTorch model architecture diagrams and animated GIF visualizations from trusted source code.",
    "keywords": [
      "PyTorch",
      "神经网络可视化",
      "结构图",
      "VisualTorch",
      "GIF"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--from",
      "visualtorch[mcp]",
      "visualtorch-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "showtime",
    "title": "showtime",
    "publisher": "FavioVazquez",
    "repo": "FavioVazquez/showtime",
    "icon": "https://avatars.githubusercontent.com/u/10162068?s=96&v=4",
    "homepage": "https://faviovazquez.github.io/showtime/",
    "category": "media-vision",
    "descriptionZh": "运行于本地的智能体视频创作室，在个人电脑上完成分镜编排、配音、配乐与字幕合成。",
    "descriptionEn": "Local video studio for coding agents supporting scenes, voice, music, and captions on your machine.",
    "keywords": [
      "视频剪辑",
      "本地渲染",
      "自动字幕",
      "showtime",
      "video studio"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@faviovazquez/showtime-mcp"
    ],
    "inputs": []
  },
  {
    "id": "openbrowser-ai",
    "title": "openbrowser-ai",
    "publisher": "billy-enrizky",
    "repo": "billy-enrizky/openbrowser-ai",
    "icon": "https://avatars.githubusercontent.com/u/132111170?s=96&v=4",
    "homepage": "https://github.com/billy-enrizky/openbrowser-ai",
    "category": "web-browser",
    "descriptionZh": "基于异步 Python 的 AI 浏览器自动化引擎，支持页面导航、点击、输入与数据提取（需本机安装 uv）",
    "descriptionEn": "AI browser automation powered by async Python to navigate, click, type, and extract web data.",
    "keywords": [
      "浏览器自动化",
      "网页抓取",
      "Python 异步",
      "openbrowser",
      "web automation"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "openbrowser-ai"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "documentation",
    "title": "mcp-documentation-server",
    "publisher": "andrea9293",
    "repo": "andrea9293/mcp-documentation-server",
    "icon": "https://avatars.githubusercontent.com/u/4161159?s=96&v=4",
    "homepage": "https://github.com/andrea9293/mcp-documentation-server",
    "category": "knowledge-research",
    "descriptionZh": "面向 AI 编程智能体的本地优先文档管理与语义检索服务，快速定位项目技术资料。",
    "descriptionEn": "Local-first document management and semantic search server for AI coding agents.",
    "keywords": [
      "文档管理",
      "语义搜索",
      "本地资料库",
      "documentation",
      "docs search"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@andrea9293/mcp-documentation-server"
    ],
    "inputs": []
  },
  {
    "id": "canvas",
    "title": "canvas-mcp",
    "publisher": "vishalsachdev",
    "repo": "vishalsachdev/canvas-mcp",
    "icon": "https://avatars.githubusercontent.com/u/42612679?s=96&v=4",
    "homepage": "https://canvas-mcp.illinihunt.org/",
    "category": "integrations-sharing",
    "descriptionZh": "连接 Canvas 学习管理系统（LMS），为学生与教师提供课程辅助及可选隐私保护控制（需本机安装 uv）",
    "descriptionEn": "Canvas LMS integration for students and educators with optional privacy controls.",
    "keywords": [
      "Canvas LMS",
      "在线教育",
      "课程管理",
      "canvas-mcp",
      "education"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--from",
      "canvas-mcp",
      "canvas-mcp-server"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "bankmcp",
    "title": "BankMCP™",
    "publisher": "noskillish",
    "repo": "noskillish/bankmcp",
    "icon": "https://avatars.githubusercontent.com/u/246676252?s=96&v=4",
    "homepage": "https://bankmcp.dk/",
    "category": "integrations-sharing",
    "descriptionZh": "基于 Enable Banking 的自托管单用户只读银行接口，安全查询个人银行账户余额与流水。",
    "descriptionEn": "Self-hosted, single-user read-only MCP server for viewing your bank accounts via Enable Banking.",
    "keywords": [
      "银行账户",
      "账单查询",
      "个人财务",
      "BankMCP",
      "open banking"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "bankmcp"
    ],
    "inputs": []
  },
  {
    "id": "squirrelscan",
    "title": "squirrelscan",
    "publisher": "squirrelscan",
    "repo": "squirrelscan/squirrelscan",
    "icon": "https://avatars.githubusercontent.com/u/252655516?s=96&v=4",
    "homepage": "https://squirrelscan.com",
    "category": "web-browser",
    "descriptionZh": "面向编程智能体的网站质量审计服务，全面检测 SEO、加载性能、安全性与无障碍合规性。",
    "descriptionEn": "Website QA service for coding agents to audit SEO, performance, security, and accessibility.",
    "keywords": [
      "网站巡检",
      "SEO 审计",
      "性能检测",
      "squirrelscan",
      "accessibility"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.squirrelscan.com/mcp",
    "inputs": []
  },
  {
    "id": "tauri",
    "title": "mcp-server-tauri",
    "publisher": "hypothesi",
    "repo": "hypothesi/mcp-server-tauri",
    "icon": "https://avatars.githubusercontent.com/u/68576532?s=96&v=4",
    "homepage": "https://github.com/hypothesi/mcp-server-tauri",
    "category": "developer-tools",
    "descriptionZh": "专为 Tauri v2 跨端桌面应用打造上下文连接与调试辅助能力。",
    "descriptionEn": "Model Context Protocol server tailored for developing and inspecting Tauri v2 applications.",
    "keywords": [
      "Tauri v2",
      "桌面应用开发",
      "跨端框架",
      "tauri",
      "Rust"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@hypothesi/tauri-mcp-server"
    ],
    "inputs": []
  },
  {
    "id": "ori-memory",
    "title": "ori-memory",
    "publisher": "aayoawoyemi",
    "repo": "aayoawoyemi/Ori-Mnemos",
    "icon": "https://avatars.githubusercontent.com/u/150862522?s=96&v=4",
    "homepage": "https://github.com/aayoawoyemi/Ori-Mnemos",
    "category": "agents-workflows",
    "descriptionZh": "为 AI 智能体构建持久化记忆基础设施，融合身份管理、知识图谱与语义检索能力。",
    "descriptionEn": "Persistent memory infrastructure for AI agents combining identity, knowledge graphs, and search.",
    "keywords": [
      "持久记忆",
      "知识图谱",
      "智能体身份",
      "ori-memory",
      "knowledge graph"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "ori-memory"
    ],
    "inputs": []
  },
  {
    "id": "search-console",
    "title": "Search Console MCP",
    "publisher": "saurabhsharma2u",
    "repo": "saurabhsharma2u/search-console-mcp",
    "icon": "https://avatars.githubusercontent.com/u/41580629?s=96&v=4",
    "homepage": "https://searchconsolemcp.saurabh.app",
    "category": "web-browser",
    "descriptionZh": "聚合 Google Search Console、Bing、GA4 与 AdSense 数据，提供统一的站点 SEO 与变现分析。",
    "descriptionEn": "Unified SEO intelligence for AI agents combining Google Search Console, Bing, GA4, and AdSense.",
    "keywords": [
      "SEO 分析",
      "站长工具",
      "流量统计",
      "Search Console",
      "GA4"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "search-console-mcp"
    ],
    "inputs": [
      {
        "key": "GOOGLE_APPLICATION_CREDENTIALS",
        "where": "env",
        "labelZh": "Google 服务账号凭证",
        "labelEn": "Google Service Account Credentials",
        "descriptionZh": "Google Cloud 服务账号 JSON 密钥内容或本地文件路径；若采用 OAuth 登录则可留空。",
        "descriptionEn": "Google Cloud service account JSON key content or file path; optional when using OAuth setup.",
        "secret": true
      },
      {
        "key": "BING_API_KEY",
        "where": "env",
        "labelZh": "Bing API 密钥",
        "labelEn": "Bing API Key",
        "descriptionZh": "用于接入 Bing 站长工具数据的 API 密钥。",
        "descriptionEn": "API key for accessing Bing Webmaster data.",
        "secret": true
      },
      {
        "key": "PAGESPEED_API_KEY",
        "where": "env",
        "labelZh": "PageSpeed API 密钥",
        "labelEn": "PageSpeed Insights API Key",
        "descriptionZh": "可选的 PageSpeed Insights API 密钥，用于将每日调用限额提升至 2.5 万次。",
        "descriptionEn": "Optional PageSpeed Insights API key for an increased quota of 25k requests per day.",
        "secret": true
      }
    ]
  },
  {
    "id": "dot-ai",
    "title": "dot-ai",
    "publisher": "vfarcic",
    "repo": "vfarcic/dot-ai",
    "icon": "https://avatars.githubusercontent.com/u/5716227?s=96&v=4",
    "homepage": "https://github.com/vfarcic/dot-ai",
    "category": "developer-tools",
    "descriptionZh": "面向 Kubernetes 容器部署与智能运维自动化的 AI 辅助开发平台。",
    "descriptionEn": "AI-powered development platform for Kubernetes deployments and intelligent automation.",
    "keywords": [
      "Kubernetes",
      "容器编排",
      "云原生部署",
      "dot-ai",
      "K8s"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@vfarcic/dot-ai"
    ],
    "inputs": []
  },
  {
    "id": "kite",
    "title": "Kite Discord Bot Builder",
    "publisher": "merlinfuchs",
    "repo": "merlinfuchs/kite",
    "icon": "https://avatars.githubusercontent.com/u/33966852?s=96&v=4",
    "homepage": "https://kite.onl/discord-mcp-server",
    "category": "integrations-sharing",
    "descriptionZh": "通过对话直接构建与修复 Discord 机器人，并由 Kite 平台提供 7×24 小时免部署托管。",
    "descriptionEn": "Build and fix Discord bots directly from chat with 24/7 managed hosting and zero deployment code.",
    "keywords": [
      "Discord 机器人",
      "免代码托管",
      "聊天机器人",
      "Kite",
      "Discord bot"
    ],
    "transport": "streamable-http",
    "url": "https://kite.onl/api/mcp",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "Kite API 授权令牌",
        "labelEn": "Kite Authorization Token",
        "descriptionZh": "仅供不支持 OAuth 登录的客户端使用，可在 kite.onl/apps?api-tokens 生成您的 Kite API 令牌。",
        "descriptionEn": "Only for clients without OAuth support; create a Kite API token at https://kite.onl/apps?api-tokens.",
        "secret": true,
        "format": "Bearer {}"
      }
    ]
  },
  {
    "id": "linux",
    "title": "linux-mcp-server",
    "publisher": "rhel-lightspeed",
    "repo": "rhel-lightspeed/linux-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/185218454?s=96&v=4",
    "homepage": "https://github.com/rhel-lightspeed/linux-mcp-server",
    "category": "developer-tools",
    "descriptionZh": "提供只读的 Linux 系统管理、健康检查、性能诊断与故障排查工具（需本机安装 uv）",
    "descriptionEn": "MCP server for read-only Linux system administration, diagnostics, and troubleshooting.",
    "keywords": [
      "Linux 运维",
      "系统诊断",
      "故障排查",
      "linux-mcp",
      "sysadmin"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "linux-mcp-server"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "LINUX_MCP_KEY_PASSPHRASE",
        "where": "env",
        "labelZh": "SSH 私钥密码短语",
        "labelEn": "SSH Key Passphrase",
        "descriptionZh": "当使用加密 SSH 私钥连接远程 Linux 主机时需填写对应密码短语。",
        "descriptionEn": "Passphrase used to unlock an encrypted SSH private key.",
        "secret": true
      }
    ]
  },
  {
    "id": "geolens",
    "title": "GeoLens",
    "publisher": "geolens-io",
    "repo": "geolens-io/geolens",
    "icon": "https://avatars.githubusercontent.com/u/269207010?s=96&v=4",
    "homepage": "https://docs.getgeolens.com/",
    "category": "knowledge-research",
    "descriptionZh": "只读接入自托管 GeoLens 空间数据目录，支持检索数据集、地图图层并执行沙箱 SQL 查询（需本机安装 uv）",
    "descriptionEn": "Read-only access to self-hosted GeoLens spatial catalogs for datasets, features, maps, and sandboxed SQL.",
    "keywords": [
      "地理信息",
      "空间数据",
      "GIS 查询",
      "GeoLens",
      "spatial SQL"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "geolens-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "GEOLENS_INSTANCE",
        "where": "env",
        "labelZh": "GeoLens 实例地址",
        "labelEn": "GeoLens Instance URL",
        "descriptionZh": "自托管 GeoLens 服务的基础 URL，例如 https://geolens.example.com（无需附加 /api 后缀）。",
        "descriptionEn": "Base URL of your GeoLens instance, e.g. https://geolens.example.com (/api is appended automatically).",
        "required": true
      },
      {
        "key": "GEOLENS_API_KEY",
        "where": "env",
        "labelZh": "GeoLens API 密钥",
        "labelEn": "GeoLens API Key",
        "descriptionZh": "用于 X-Api-Key 鉴权的 API 密钥；仅访问公开数据时可留空。",
        "descriptionEn": "API key sent via X-Api-Key header; leave blank for public-only access.",
        "secret": true
      },
      {
        "key": "GEOLENS_TOKEN",
        "where": "env",
        "labelZh": "GeoLens JWT 令牌",
        "labelEn": "GeoLens JWT Token",
        "descriptionZh": "JWT Bearer 认证令牌，仅在未设置 GEOLENS_API_KEY 时生效。",
        "descriptionEn": "JWT bearer token used only when GEOLENS_API_KEY is not set.",
        "secret": true
      }
    ]
  },
  {
    "id": "browsentic",
    "title": "Browsentic",
    "publisher": "imshaikot",
    "repo": "imshaikot/browsentic",
    "icon": "https://avatars.githubusercontent.com/u/2652061?s=96&v=4",
    "homepage": "https://browsentic.com",
    "category": "web-browser",
    "descriptionZh": "智能体浏览器协作框架，将编程智能体命令行嵌入已登录的真实浏览器侧边栏协同操作。",
    "descriptionEn": "Agentic browser harness running your agent CLI inside a real, signed-in browser via side panel or MCP.",
    "keywords": [
      "浏览器插件",
      "登录态复用",
      "人机协同",
      "Browsentic",
      "browser harness"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "browsentic",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "veritasgraph",
    "title": "veritasgraph",
    "publisher": "bibinprathap",
    "repo": "bibinprathap/VeritasGraph",
    "icon": "https://avatars.githubusercontent.com/u/17843160?s=96&v=4",
    "homepage": "https://bibinprathap.github.io/VeritasGraph/",
    "category": "knowledge-research",
    "descriptionZh": "零信任离线企业级 GraphRAG 服务，在空气隔离环境中输出带精确引文溯源的问答（需本机安装 uv）",
    "descriptionEn": "Zero-trust, air-gapped enterprise GraphRAG server delivering offline, citation-grounded answers.",
    "keywords": [
      "企业知识图谱",
      "离线检索",
      "GraphRAG",
      "引文溯源",
      "veritasgraph"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "veritasgraph-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "spotifyscraper",
    "title": "spotifyscraper",
    "publisher": "AliAkhtari78",
    "repo": "AliAkhtari78/SpotifyScraper",
    "icon": "https://avatars.githubusercontent.com/u/33475919?s=96&v=4",
    "homepage": "https://github.com/AliAkhtari78/SpotifyScraper",
    "category": "media-vision",
    "descriptionZh": "免官方密钥只读获取 Spotify 公开曲目元数据、歌词与播客信息，支持通过 Cookie 解锁扩展接口（需本机安装 uv）",
    "descriptionEn": "Fetch public Spotify metadata, lyrics, and podcasts for LLM agents in read-only mode without an API key.",
    "keywords": [
      "Spotify",
      "音乐元数据",
      "歌词获取",
      "播客信息",
      "spotifyscraper"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "spotifyscraper"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "SPOTIFY_SP_DC",
        "where": "env",
        "labelZh": "Spotify 登录 Cookie (sp_dc)",
        "labelEn": "Spotify sp_dc Cookie",
        "descriptionZh": "可选的 sp_dc 登录 Cookie，用于解锁歌词、播客逐字稿及账户等需鉴权工具。",
        "descriptionEn": "Optional sp_dc cookie that unlocks authenticated tools such as lyrics, transcripts, and account views.",
        "secret": true
      }
    ]
  },
  {
    "id": "elasticsearch",
    "title": "elasticsearch-mcp-server",
    "publisher": "cr7258",
    "repo": "cr7258/elasticsearch-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/40051120?s=96&v=4",
    "homepage": "https://github.com/cr7258/elasticsearch-mcp-server",
    "category": "developer-tools",
    "descriptionZh": "连接 Elasticsearch 集群执行索引浏览、文档搜索与聚合查询等数据操作（需本机安装 uv）",
    "descriptionEn": "MCP server for querying, inspecting, and interacting with Elasticsearch clusters.",
    "keywords": [
      "Elasticsearch",
      "全文检索",
      "日志分析",
      "搜索引擎",
      "ES"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "elasticsearch-mcp-server"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "ELASTICSEARCH_API_KEY",
        "where": "env",
        "labelZh": "Elasticsearch API 密钥",
        "labelEn": "Elasticsearch API Key",
        "descriptionZh": "推荐使用的 Elasticsearch 或 Elastic Cloud 认证 API 密钥。",
        "descriptionEn": "Recommended API key for authenticating with Elasticsearch or Elastic Cloud.",
        "secret": true
      },
      {
        "key": "ELASTICSEARCH_PASSWORD",
        "where": "env",
        "labelZh": "Elasticsearch 密码",
        "labelEn": "Elasticsearch Password",
        "descriptionZh": "用于 Basic 基础认证的登录密码（需配合 ELASTICSEARCH_USERNAME 使用）。",
        "descriptionEn": "Password for basic authentication alongside ELASTICSEARCH_USERNAME.",
        "secret": true
      }
    ]
  },
  {
    "id": "context-engine",
    "title": "Context Engine",
    "publisher": "melonelish",
    "repo": "melonelish/context-engine",
    "icon": "https://avatars.githubusercontent.com/u/287121384?s=96&v=4",
    "homepage": "https://github.com/melonelish/context-engine",
    "category": "agents-workflows",
    "descriptionZh": "将冗长日志、检索片段与代码上下文压缩提炼为结构化、高信噪比的大模型输入信号（需本机安装 uv）",
    "descriptionEn": "Compress logs, retrieval chunks, and code context into structured LLM-ready signals.",
    "keywords": [
      "上下文压缩",
      "日志提炼",
      "Token 精简",
      "Context Engine",
      "RAG"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--from",
      "melonelish-context-engine",
      "context-engine-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "dashclaw",
    "title": "dashclaw",
    "publisher": "ucsandman",
    "repo": "ucsandman/DashClaw",
    "icon": "https://avatars.githubusercontent.com/u/128239567?s=96&v=4",
    "homepage": "https://github.com/ucsandman/DashClaw",
    "category": "agents-workflows",
    "descriptionZh": "为无人值守智能体提供策略合规校验、人工审批流、行为留痕与受控 HTTP 请求治理。",
    "descriptionEn": "Policy checks, approvals, audit records, and governed HTTP capabilities for unattended agents.",
    "keywords": [
      "智能体治理",
      "权限审批",
      "安全审计",
      "dashclaw",
      "agent governance"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@dashclaw/mcp-server"
    ],
    "inputs": [
      {
        "key": "DASHCLAW_URL",
        "where": "env",
        "labelZh": "DashClaw 实例地址",
        "labelEn": "DashClaw Instance URL",
        "descriptionZh": "所部署 DashClaw 服务的基础访问地址，例如 https://your-app.vercel.app。",
        "descriptionEn": "Base URL of your DashClaw instance, e.g. https://your-app.vercel.app.",
        "required": true
      },
      {
        "key": "DASHCLAW_API_KEY",
        "where": "env",
        "labelZh": "DashClaw 工作区密钥",
        "labelEn": "DashClaw API Key",
        "descriptionZh": "DashClaw 工作区 API 密钥（格式通常为 oc_live_...）。",
        "descriptionEn": "DashClaw workspace API key (typically formatted as oc_live_...).",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "orchestkit",
    "title": "OrchestKit Docs MCP",
    "publisher": "yonatangross",
    "repo": "yonatangross/orchestkit",
    "icon": "https://avatars.githubusercontent.com/u/19869074?s=96&v=4",
    "homepage": "https://orchestkit.dev",
    "category": "knowledge-research",
    "descriptionZh": "免鉴权只读访问 OrchestKit 官方技术文档，支持全文搜索与 Markdown 原文直接拉取。",
    "descriptionEn": "Read-only OrchestKit docs server with full-text search and Markdown fetching without authentication.",
    "keywords": [
      "技术文档",
      "全文搜索",
      "Markdown 提取",
      "OrchestKit",
      "docs"
    ],
    "transport": "streamable-http",
    "url": "https://orchestkit.dev/api/mcp",
    "inputs": []
  },
  {
    "id": "no-human",
    "title": "no_human",
    "publisher": "no-human-ai",
    "repo": "no-human-ai/no_human",
    "icon": "https://avatars.githubusercontent.com/u/312893258?s=96&v=4",
    "homepage": "https://getnohuman.com",
    "category": "agents-workflows",
    "descriptionZh": "通过 stdio 向本地 no_human 服务派发任务并实时查询执行状态（需本机安装 uv）",
    "descriptionEn": "Submit tasks to your local no_human instance and check status via task_add and task_status over stdio.",
    "keywords": [
      "任务队列",
      "自动化执行",
      "本地代理",
      "no_human",
      "task runner"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "no-human",
      "mcp-serve"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "workopia",
    "title": "Workopia — Job Search",
    "publisher": "workopia",
    "repo": "workopia/workopia-mcp",
    "icon": "https://avatars.githubusercontent.com/u/274442392?s=96&v=4",
    "homepage": "https://github.com/workopia/workopia-mcp",
    "category": "utilities",
    "descriptionZh": "聚合检索 630 万+来自企业官网的实时在招职位，并提供针对性简历优化与求职信撰写服务。",
    "descriptionEn": "Search 6.3M+ live jobs directly from company career pages with resume tailoring and cover letters.",
    "keywords": [
      "求职招聘",
      "职位搜索",
      "简历优化",
      "Workopia",
      "job search"
    ],
    "transport": "streamable-http",
    "url": "https://workopia.io/api/mcp-jobs",
    "inputs": []
  },
  {
    "id": "heyclaude",
    "title": "HeyClaude — Claude & AI workflow directory",
    "publisher": "JSONbored",
    "repo": "JSONbored/awesome-claude",
    "icon": "https://avatars.githubusercontent.com/u/49853598?s=96&v=4",
    "homepage": "https://heyclau.de",
    "category": "knowledge-research",
    "descriptionZh": "检索 HeyClaude 资源目录中收录的 Claude Code 智能体、MCP 服务器、技能与工作流工具。",
    "descriptionEn": "Search the HeyClaude directory for Claude Code agents, MCP servers, skills, and tools.",
    "keywords": [
      "Claude 生态目录",
      "工具导航",
      "智能体检索",
      "HeyClaude",
      "MCP directory"
    ],
    "transport": "streamable-http",
    "url": "https://heyclau.de/api/mcp",
    "inputs": []
  },
  {
    "id": "emulo",
    "title": "emulo",
    "publisher": "ohad6k",
    "repo": "ohad6k/emulo",
    "icon": "https://avatars.githubusercontent.com/u/190882507?s=96&v=4",
    "homepage": "https://github.com/ohad6k/emulo",
    "category": "agents-workflows",
    "descriptionZh": "从历史 AI 编程会话日志中挖掘带时间戳凭证的个人档案 you.md，帮助智能体快速对齐开发习惯（需本机安装 uv）",
    "descriptionEn": "Mine AI coding session logs into a dated, evidence-backed you.md profile for agents to read.",
    "keywords": [
      "会话日志挖掘",
      "个人画像",
      "编程偏好",
      "emulo",
      "you.md"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "emulo",
      "mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "kinocut",
    "title": "Kinocut",
    "publisher": "KyaniteLabs",
    "repo": "KyaniteLabs/kinocut",
    "icon": "https://avatars.githubusercontent.com/u/272754061?s=96&v=4",
    "homepage": "https://kinocut.dev/",
    "category": "media-vision",
    "descriptionZh": "为 AI 智能体提供带安全护栏的视频剪辑能力，集成 FFmpeg 处理、字幕、特效及操作回执（需本机安装 uv）",
    "descriptionEn": "Guardrailed video editing for AI agents covering FFmpeg, captions, effects, Hyperframes, and receipts.",
    "keywords": [
      "视频剪辑",
      "FFmpeg",
      "字幕特效",
      "Kinocut",
      "video editing"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "kinocut"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "blender-2",
    "title": "three.ws Blender",
    "publisher": "nirholas",
    "repo": "nirholas/three.ws",
    "icon": "https://avatars.githubusercontent.com/u/22895867?s=96&v=4",
    "homepage": "https://three.ws",
    "category": "media-vision",
    "descriptionZh": "以无头模式驱动本地 Blender，实现 3D 模型结构检查、格式转换、离线渲染与脚本化建模。",
    "descriptionEn": "Drive a local Blender instance headlessly to inspect, convert, render, and script 3D files.",
    "keywords": [
      "Blender",
      "3D 渲染",
      "模型转换",
      "三维建模",
      "three.ws"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@three-ws/blender-mcp"
    ],
    "inputs": [
      {
        "key": "THREE_WS_FORGE_PROVIDER_KEY",
        "where": "env",
        "labelZh": "Meshy / Tripo API 密钥",
        "labelEn": "Meshy / Tripo Provider Key",
        "descriptionZh": "可选的 Meshy 或 Tripo 密钥，用于 3D 几何生成通道；默认图片通道免费且无需密钥。",
        "descriptionEn": "Optional Meshy or Tripo API key for the BYOK geometry lane; the default image lane is free.",
        "secret": true
      }
    ]
  },
  {
    "id": "google-surf",
    "title": "google-surf-mcp",
    "publisher": "HarimxChoi",
    "repo": "HarimxChoi/google-surf-mcp",
    "icon": "https://avatars.githubusercontent.com/u/52551321?s=96&v=4",
    "homepage": "https://github.com/HarimxChoi/google-surf-mcp",
    "category": "knowledge-research",
    "descriptionZh": "整合网页、学术文献与代码库搜索，融合图谱 RAG、数据血缘追踪与跨项目架构关联分析。",
    "descriptionEn": "Web, academic, and code search featuring graph RAG, data lineage, ontology, and cross-project schema links.",
    "keywords": [
      "网页学术搜索",
      "代码检索",
      "图谱 RAG",
      "google-surf",
      "data lineage"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "google-surf-mcp"
    ],
    "inputs": [
      {
        "key": "SEARCH_API",
        "where": "env",
        "labelZh": "SearchApi 密钥",
        "labelEn": "SearchApi Key",
        "descriptionZh": "仅在启用 SearchApi 主检索或备用检索模式时所需的 API 密钥。",
        "descriptionEn": "SearchApi API key required only when using SearchApi primary or fallback modes.",
        "secret": true
      },
      {
        "key": "GITHUB_TOKEN",
        "where": "env",
        "labelZh": "GitHub 访问令牌",
        "labelEn": "GitHub Token",
        "descriptionZh": "可选的 GitHub 令牌，用于提升仓库结构检查时的 API 速率限制。",
        "descriptionEn": "Optional token that raises GitHub API rate limits for repository inspection.",
        "secret": true
      },
      {
        "key": "ANTHROPIC_API_KEY",
        "where": "env",
        "labelZh": "Anthropic API 密钥",
        "labelEn": "Anthropic API Key",
        "descriptionZh": "可选的 Anthropic API 密钥，用于在网页选择器失效时启用 LLM 辅助修复。",
        "descriptionEn": "Optional Anthropic API key for LLM-assisted selector repair.",
        "secret": true
      },
      {
        "key": "ORCAROUTER_API_KEY",
        "where": "env",
        "labelZh": "OrcaRouter API 密钥",
        "labelEn": "OrcaRouter API Key",
        "descriptionZh": "可选的 OrcaRouter API 密钥，用于辅助 LLM 选择器自动修复。",
        "descriptionEn": "Optional OrcaRouter API key for LLM-assisted selector repair.",
        "secret": true
      }
    ]
  },
  {
    "id": "clearcote",
    "title": "Clearcote Browser",
    "publisher": "clearcotelabs",
    "repo": "clearcotelabs/clearcote-browser",
    "icon": "https://avatars.githubusercontent.com/u/293877665?s=96&v=4",
    "homepage": "https://clearcotelabs.com",
    "category": "web-browser",
    "descriptionZh": "从任意 MCP 客户端操控 Clearcote Chromium 浏览器，执行网页读取、点击、填表与截图操作。",
    "descriptionEn": "Drive the Clearcote Chromium browser from any MCP client to read pages, click, fill forms, and screenshot.",
    "keywords": [
      "Chromium 浏览器",
      "网页自动化",
      "表单填写",
      "Clearcote",
      "browser"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "clearcote-mcp"
    ],
    "inputs": [
      {
        "key": "CLEARCOTE_PROXY",
        "where": "env",
        "labelZh": "全局代理地址",
        "labelEn": "Browser Proxy URL",
        "descriptionZh": "可选的浏览器全局流量代理地址，格式如 http://user:pass@host:port。",
        "descriptionEn": "Optional proxy URL for all browser traffic, formatted as http://user:pass@host:port.",
        "secret": true
      },
      {
        "key": "CLEARCOTE_API_KEY",
        "where": "env",
        "labelZh": "Clearcote API 密钥",
        "labelEn": "Clearcote API Key",
        "descriptionZh": "用于启用云端浏览器模式及 run_task 自动化任务的 API 密钥。",
        "descriptionEn": "API key required for cloud browser mode and the run_task tool.",
        "secret": true
      }
    ]
  },
  {
    "id": "toleno",
    "title": "Toleno Network",
    "publisher": "tolenonetwork",
    "repo": "tolenonetwork/toleno-mcp",
    "icon": "https://avatars.githubusercontent.com/u/262074557?s=96&v=4",
    "homepage": "https://github.com/tolenonetwork/toleno-mcp",
    "category": "integrations-sharing",
    "descriptionZh": "接入 Toleno Network 平台，支持使用自然语言指令查看并管理个人 Toleno 挖矿账户。",
    "descriptionEn": "Manage your Toleno Network mining account using natural language commands.",
    "keywords": [
      "Toleno",
      "挖矿账户",
      "Web3",
      "节点管理",
      "crypto mining"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@toleno/mcp"
    ],
    "inputs": [
      {
        "key": "TOLENO_API_KEY",
        "where": "env",
        "labelZh": "Toleno API 密钥",
        "labelEn": "Toleno API Key",
        "descriptionZh": "在 Toleno 应用的 Settings -> API Keys 中创建的个人 API 密钥。",
        "descriptionEn": "Personal API key created under Settings -> API Keys in the Toleno app.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "pmb-ai",
    "title": "PMB AI",
    "publisher": "oleksiijko",
    "repo": "oleksiijko/pmb",
    "icon": "https://avatars.githubusercontent.com/u/63553329?s=96&v=4",
    "homepage": "https://github.com/oleksiijko/pmb",
    "category": "agents-workflows",
    "descriptionZh": "为 AI 编程智能体打造的本地优先持久化记忆系统，跨会话沉淀工程上下文（需本机安装 uv）",
    "descriptionEn": "Local-first persistent memory engine for AI coding agents.",
    "keywords": [
      "本地记忆",
      "编程助手",
      "上下文持久化",
      "PMB AI",
      "persistent memory"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "pmb-ai"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "video-editing",
    "title": "video-editing-mcp",
    "publisher": "burningion",
    "repo": "burningion/video-editing-mcp",
    "icon": "https://avatars.githubusercontent.com/u/625414?s=96&v=4",
    "homepage": "https://github.com/burningion/video-editing-mcp",
    "category": "media-vision",
    "descriptionZh": "对接 Video Jungle 视频平台，支持对视频素材进行智能分析、片段检索、生成与剪辑（需本机安装 uv）",
    "descriptionEn": "MCP server for Video Jungle enabling AI-driven video analysis, search, generation, and editing.",
    "keywords": [
      "视频分析",
      "智能剪辑",
      "素材检索",
      "Video Jungle",
      "video editing"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "video-editor-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "VJ_API_KEY",
        "where": "env",
        "labelZh": "Video Jungle API 密钥",
        "labelEn": "Video Jungle API Key",
        "descriptionZh": "前往 video-jungle.com/user/settings 获取的 Video Jungle API 密钥。",
        "descriptionEn": "Video Jungle API key available at https://www.video-jungle.com/user/settings.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "superlocalmemory",
    "title": "SuperLocalMemory",
    "publisher": "qualixar",
    "repo": "qualixar/superlocalmemory",
    "icon": "https://avatars.githubusercontent.com/u/265006197?s=96&v=4",
    "homepage": "https://superlocalmemory.com",
    "category": "agents-workflows",
    "descriptionZh": "本地优先的智能体记忆与治理系统，支持带出处引用的记忆召回、回答核验及文档网格管理。",
    "descriptionEn": "Local-first agent memory offering sourced recall, answer checks, documents, mesh, and governance.",
    "keywords": [
      "本地记忆库",
      "溯源召回",
      "答案校验",
      "SuperLocalMemory",
      "memory governance"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "superlocalmemory",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "word-to-markdown",
    "title": "Word to Markdown",
    "publisher": "benbalter",
    "repo": "benbalter/word-to-markdown-js",
    "icon": "https://avatars.githubusercontent.com/u/282759?s=96&v=4",
    "homepage": "https://word2md.com",
    "category": "utilities",
    "descriptionZh": "将 Word（.docx）办公文档高效转换为结构规范的 Markdown 文本，便于文档迁移与知识入库。",
    "descriptionEn": "Convert Word (.docx) documents into clean Markdown via MCP or CLI.",
    "keywords": [
      "Word 转 Markdown",
      "docx 转换",
      "文档格式",
      "word-to-markdown",
      "document converter"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "word-to-markdown",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "olcli",
    "title": "olcli",
    "publisher": "aloth",
    "repo": "aloth/olcli",
    "icon": "https://avatars.githubusercontent.com/u/12732979?s=96&v=4",
    "homepage": "https://github.com/aloth/olcli/blob/main/docs/MCP.md",
    "category": "integrations-sharing",
    "descriptionZh": "在 MCP 客户端中直接操作 Overleaf 项目，覆盖文件读写、LaTeX 编译 PDF、版本对比与审阅批注。",
    "descriptionEn": "Manage Overleaf projects via MCP including files, PDF compilation, diffs, comments, and tracked changes.",
    "keywords": [
      "Overleaf",
      "LaTeX 编译",
      "学术论文",
      "PDF 导出",
      "olcli"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "--package",
      "@aloth/olcli",
      "olcli-mcp"
    ],
    "inputs": [
      {
        "key": "OVERLEAF_SESSION",
        "where": "env",
        "labelZh": "Overleaf 会话 Cookie",
        "labelEn": "Overleaf Session Cookie",
        "descriptionZh": "在 overleaf.com 登录后浏览器中名为 overleaf_session2 的会话 Cookie 值。",
        "descriptionEn": "Session cookie value (overleaf_session2) from your logged-in overleaf.com session.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "falcon",
    "title": "CrowdStrike Falcon MCP Server",
    "publisher": "CrowdStrike",
    "repo": "CrowdStrike/falcon-mcp",
    "icon": "https://avatars.githubusercontent.com/u/2446477?s=96&v=4",
    "homepage": "https://github.com/CrowdStrike/falcon-mcp",
    "category": "developer-tools",
    "descriptionZh": "将 AI 智能体与 CrowdStrike Falcon 安全平台对接，辅助开展端点威胁分析与安全自动化响应（需本机安装 uv）",
    "descriptionEn": "Connect AI agents with CrowdStrike Falcon for security telemetry analysis and automation.",
    "keywords": [
      "网络安全",
      "威胁分析",
      "EDR",
      "CrowdStrike",
      "Falcon"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "falcon-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "FALCON_CLIENT_ID",
        "where": "env",
        "labelZh": "Falcon 客户端 ID",
        "labelEn": "Falcon Client ID",
        "descriptionZh": "CrowdStrike Falcon API 凭据中的 Client ID。",
        "descriptionEn": "CrowdStrike Falcon API client ID.",
        "secret": true,
        "required": true
      },
      {
        "key": "FALCON_CLIENT_SECRET",
        "where": "env",
        "labelZh": "Falcon 客户端密钥",
        "labelEn": "Falcon Client Secret",
        "descriptionZh": "CrowdStrike Falcon API 凭据中的 Client Secret。",
        "descriptionEn": "CrowdStrike Falcon API client secret.",
        "secret": true,
        "required": true
      },
      {
        "key": "FALCON_MCP_API_KEY",
        "where": "env",
        "labelZh": "HTTP 传输鉴权密钥",
        "labelEn": "HTTP Transport API Key",
        "descriptionZh": "可选密钥，仅在使用 HTTP 传输模式并通过 x-api-key 请求头鉴权时需要。",
        "descriptionEn": "Optional API key for HTTP transport authentication via the x-api-key header.",
        "secret": true
      }
    ]
  },
  {
    "id": "alfanous",
    "title": "Alfanous - Quranic Search Engine",
    "publisher": "Alfanous-team",
    "repo": "Alfanous-team/alfanous",
    "icon": "https://avatars.githubusercontent.com/u/1835951?s=96&v=4",
    "homepage": "https://github.com/Alfanous-team/alfanous",
    "category": "knowledge-research",
    "descriptionZh": "提供《古兰经》全文高级检索工具，支持阿拉伯语原文、音译文本与多维语义探索（需本机安装 uv）",
    "descriptionEn": "Search and explore the Holy Qur'an with Arabic text, transliteration, and advanced query capabilities.",
    "keywords": [
      "古兰经检索",
      "阿拉伯语",
      "宗教学术",
      "Alfanous",
      "Quran search"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--from",
      "alfanous3-mcp",
      "python",
      "-m",
      "alfanous_mcp.mcp_server"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "arc-1",
    "title": "ARC-1",
    "publisher": "arc-mcp",
    "repo": "arc-mcp/arc-1",
    "icon": "https://avatars.githubusercontent.com/u/294498743?s=96&v=4",
    "homepage": "https://marianfoo.github.io/arc-1/",
    "category": "developer-tools",
    "descriptionZh": "专为 SAP ABAP 企业级系统打造连接桥接，辅助查看和开发 ABAP 业务对象与代码。",
    "descriptionEn": "MCP server enabling AI assistants to inspect and work with SAP ABAP systems.",
    "keywords": [
      "SAP ABAP",
      "企业开发",
      "ERP 开发",
      "ARC-1",
      "SAP"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "arc-1"
    ],
    "inputs": [
      {
        "key": "SAP_URL",
        "where": "env",
        "labelZh": "SAP 系统地址",
        "labelEn": "SAP System URL",
        "descriptionZh": "目标 SAP 系统的访问地址，例如 http://host:50000。",
        "descriptionEn": "SAP system URL, e.g. http://host:50000.",
        "required": true
      },
      {
        "key": "SAP_USER",
        "where": "env",
        "labelZh": "SAP 用户名",
        "labelEn": "SAP Username",
        "descriptionZh": "用于连接 SAP 系统的登录用户名。",
        "descriptionEn": "Username for authenticating with the SAP system.",
        "required": true
      },
      {
        "key": "SAP_PASSWORD",
        "where": "env",
        "labelZh": "SAP 登录密码",
        "labelEn": "SAP Password",
        "descriptionZh": "对应 SAP 账号的登录密码。",
        "descriptionEn": "Password for the SAP user account.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "stata",
    "title": "stata-mcp",
    "publisher": "SepineTam",
    "repo": "SepineTam/mcp-for-stata",
    "icon": "https://avatars.githubusercontent.com/u/165980942?s=96&v=4",
    "homepage": "https://github.com/SepineTam/mcp-for-stata",
    "category": "knowledge-research",
    "descriptionZh": "让大语言模型直接协同 Stata 统计软件完成计量回归分析、脚本编写与实证数据处理（需本机安装 uv）",
    "descriptionEn": "Pair LLMs with Stata to perform regression analysis and econometric workflows.",
    "keywords": [
      "Stata",
      "回归分析",
      "计量经济学",
      "统计建模",
      "econometrics"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "stata-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "audionaut",
    "title": "Audionaut",
    "publisher": "kvoltmer",
    "repo": "kvoltmer/Audionaut",
    "icon": "https://avatars.githubusercontent.com/u/6395140?s=96&v=4",
    "homepage": "https://audionaut.app/manual/11-cli-and-agents/",
    "category": "media-vision",
    "descriptionZh": "联动本地 Audionaut 应用编辑多轨音频工程，支持片段剪辑、淡入淡出、音频分析与导出。",
    "descriptionEn": "Edit Audionaut multitrack audio projects with cut, fade, analysis, and export tools (requires Audionaut app).",
    "keywords": [
      "多轨音频",
      "音频剪辑",
      "音效处理",
      "Audionaut",
      "audio editing"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "audionaut-mcp"
    ],
    "inputs": []
  },
  {
    "id": "reddit-research",
    "title": "reddit-research-mcp",
    "publisher": "dialog-tools",
    "repo": "dialog-tools/reddit-research-mcp",
    "icon": "https://avatars.githubusercontent.com/u/315519640?s=96&v=4",
    "homepage": "https://github.com/dialog-tools/reddit-research-mcp",
    "category": "knowledge-research",
    "descriptionZh": "将繁杂的 Reddit 社区讨论提炼为附带完整引文出处的结构化研究洞察（需本机安装 uv）",
    "descriptionEn": "Turn Reddit discussions into structured research insights with full source citations.",
    "keywords": [
      "Reddit 调研",
      "舆情洞察",
      "用户研究",
      "引文溯源",
      "reddit-research"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--from",
      "reddit-research-mcp",
      "reddit-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "llmtrim",
    "title": "llmtrim",
    "publisher": "fkiene",
    "repo": "fkiene/llmtrim",
    "icon": "https://avatars.githubusercontent.com/u/46886660?s=96&v=4",
    "homepage": "https://github.com/fkiene/llmtrim",
    "category": "agents-workflows",
    "descriptionZh": "集 MCP 服务与代理于一体的文本压缩器，通过精简提示词、工具输出与回复有效降低 Token 费用。",
    "descriptionEn": "MCP server and proxy that compresses LLM prompts, tool outputs, and replies to cut token costs.",
    "keywords": [
      "Token 压缩",
      "提示词优化",
      "降本增效",
      "llmtrim",
      "prompt compression"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "--package",
      "@llmtrim/cli",
      "llmtrim",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "bcra",
    "title": "mcp-bcra",
    "publisher": "codespar",
    "repo": "codespar/mcp-dev-latam",
    "icon": "https://avatars.githubusercontent.com/u/269058982?s=96&v=4",
    "homepage": "https://github.com/codespar/mcp-dev-latam",
    "category": "knowledge-research",
    "descriptionZh": "查询阿根廷中央银行（BCRA）官方公开金融数据，覆盖实时汇率、通胀指数与外汇储备。",
    "descriptionEn": "Access Argentine Central Bank (BCRA) public statistics including exchange rates, inflation, and reserves.",
    "keywords": [
      "阿根廷央行",
      "汇率通胀",
      "宏观经济数据",
      "BCRA",
      "central bank"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@codespar/mcp-bcra"
    ],
    "inputs": []
  },
  {
    "id": "stark-bank",
    "title": "mcp-stark-bank",
    "publisher": "codespar",
    "repo": "codespar/mcp-dev-latam",
    "icon": "https://avatars.githubusercontent.com/u/269058982?s=96&v=4",
    "homepage": "https://github.com/codespar/mcp-dev-latam",
    "category": "integrations-sharing",
    "descriptionZh": "对接巴西 Stark Bank 金融 API，支持转账、Boleto 支付单、发票、Pix 即时支付及余额查询。",
    "descriptionEn": "Stark Bank MCP integration for transfers, boletos, invoices, Pix payments, and account balances.",
    "keywords": [
      "Stark Bank",
      "巴西支付",
      "Pix 转账",
      "企业金融",
      "fintech"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@codespar/mcp-stark-bank"
    ],
    "inputs": [
      {
        "key": "STARK_BANK_ACCESS_TOKEN",
        "where": "env",
        "labelZh": "Stark Bank 访问令牌",
        "labelEn": "Stark Bank Access Token",
        "descriptionZh": "用于调用 Stark Bank 接口的 API 访问令牌。",
        "descriptionEn": "API access token for authenticating Stark Bank requests.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "z-api",
    "title": "mcp-z-api",
    "publisher": "codespar",
    "repo": "codespar/mcp-dev-latam",
    "icon": "https://avatars.githubusercontent.com/u/269058982?s=96&v=4",
    "homepage": "https://github.com/codespar/mcp-dev-latam",
    "category": "integrations-sharing",
    "descriptionZh": "通过 Z-API 接口接入 WhatsApp，支持自动化收发消息、联系人管理与媒体文件传输。",
    "descriptionEn": "Z-API MCP integration for WhatsApp messaging, contacts, and media delivery.",
    "keywords": [
      "WhatsApp",
      "即时通讯",
      "消息推送",
      "Z-API",
      "messaging"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@codespar/mcp-z-api"
    ],
    "inputs": [
      {
        "key": "ZAPI_TOKEN",
        "where": "env",
        "labelZh": "Z-API 令牌",
        "labelEn": "Z-API Token",
        "descriptionZh": "用于认证 Z-API WhatsApp 网关服务的 API 令牌。",
        "descriptionEn": "API token for authenticating with the Z-API service.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "uniswap-universal-router-decoder",
    "title": "Uniswap Universal Router Decoder",
    "publisher": "Elnaril",
    "repo": "Elnaril/uniswap-universal-router-decoder",
    "icon": "https://avatars.githubusercontent.com/u/57373038?s=96&v=4",
    "homepage": "https://github.com/Elnaril/uniswap-universal-router-decoder",
    "category": "developer-tools",
    "descriptionZh": "只读编解码 Uniswap Universal Router（V2/V3/V4）交易 Calldata，不涉及签名或上链发送（需本机安装 uv）",
    "descriptionEn": "Read-only decoder and encoder for Uniswap Universal Router V2, V3, and V4 calldata without signing.",
    "keywords": [
      "Uniswap",
      "Calldata 解码",
      "DeFi 开发",
      "Web3",
      "blockchain"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--from",
      "uniswap-universal-router-decoder[mcp]",
      "ur-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "yourmemory",
    "title": "YourMemory",
    "publisher": "sachitrafa",
    "repo": "sachitrafa/YourMemory",
    "icon": "https://avatars.githubusercontent.com/u/51364546?s=96&v=4",
    "homepage": "https://github.com/sachitrafa/YourMemory",
    "category": "agents-workflows",
    "descriptionZh": "模拟生物遗忘曲线的智能体持久化记忆库，记忆随时间衰减并在频繁召回时自动强化（需本机安装 uv）",
    "descriptionEn": "Persistent memory for AI agents where memories decay over time and strengthen on recall.",
    "keywords": [
      "智能体记忆",
      "遗忘衰减",
      "记忆强化",
      "YourMemory",
      "AI memory"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "yourmemory"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "figma-ui",
    "title": "figma-ui-mcp",
    "publisher": "TranHoaiHung",
    "repo": "TranHoaiHung/figma-ui-mcp",
    "icon": "https://avatars.githubusercontent.com/u/55756328?s=96&v=4",
    "homepage": "https://github.com/TranHoaiHung/figma-ui-mcp",
    "category": "media-vision",
    "descriptionZh": "双向打通 Figma 设计画布，既可让 AI 直接绘制界面原型，也能反向解析现有设计稿结构。",
    "descriptionEn": "Bidirectional Figma MCP server allowing AI to draw UI on the canvas and read designs back.",
    "keywords": [
      "Figma",
      "UI 设计",
      "界面绘制",
      "设计稿读取",
      "bidirectional"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "figma-ui-mcp"
    ],
    "inputs": []
  },
  {
    "id": "blatui",
    "title": "blatui",
    "publisher": "anousss007",
    "repo": "anousss007/blatui",
    "icon": "https://avatars.githubusercontent.com/u/4137453?s=96&v=4",
    "homepage": "https://blatui.remix-it.com",
    "category": "developer-tools",
    "descriptionZh": "面向 Laravel Blade 的 BlatUI 组件库集成服务，支持快速检索、阅读并安装组件、区块与图表。",
    "descriptionEn": "Discover, read, and install BlatUI components, blocks, and charts for Laravel Blade.",
    "keywords": [
      "Laravel Blade",
      "UI 组件库",
      "前端模板",
      "BlatUI",
      "PHP"
    ],
    "transport": "streamable-http",
    "url": "https://blatui.remix-it.com/mcp",
    "inputs": []
  },
  {
    "id": "kiln",
    "title": "Kiln",
    "publisher": "codeofaxel",
    "repo": "codeofaxel/Kiln",
    "icon": "https://avatars.githubusercontent.com/u/254173508?s=96&v=4",
    "homepage": "https://kiln3d.com/?utm_source=mcp-registry&utm_medium=listing",
    "category": "utilities",
    "descriptionZh": "面向 3D 打印的智能体控制服务，涵盖模型设计、切片处理、打印监控与异常安全恢复（需本机安装 uv）",
    "descriptionEn": "MCP server enabling AI agents to design, slice, print, monitor, and safely recover 3D printing jobs.",
    "keywords": [
      "3D 打印",
      "模型切片",
      "打印监控",
      "Kiln",
      "3D printing"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "kiln3d",
      "serve"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "KILN_PRINTER_API_KEY",
        "where": "env",
        "labelZh": "打印机 REST API 密钥",
        "labelEn": "Printer REST API Key",
        "descriptionZh": "用于连接并控制本地 3D 打印机 REST API 接口的认证密钥。",
        "descriptionEn": "API key for authenticating with your 3D printer's REST API.",
        "secret": true
      }
    ]
  },
  {
    "id": "pyscrappy",
    "title": "PyScrappy",
    "publisher": "mldsveda",
    "repo": "mldsveda/PyScrappy",
    "icon": "https://avatars.githubusercontent.com/u/86206345?s=96&v=4",
    "homepage": "https://github.com/mldsveda/PyScrappy",
    "category": "web-browser",
    "descriptionZh": "内置 22 种网页数据采集工具的 Python 套件，可将各类网页结构化为 JSON 交付智能体使用（需本机安装 uv）",
    "descriptionEn": "Web-scraping toolkit with 22 tools delivering structured JSON web data for AI agents.",
    "keywords": [
      "网页爬虫",
      "数据抓取",
      "结构化 JSON",
      "PyScrappy",
      "web scraping"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--from",
      "pyscrappy[mcp]",
      "pyscrappy-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "OMDB_API_KEY",
        "where": "env",
        "labelZh": "OMDb API 密钥",
        "labelEn": "OMDb API Key",
        "descriptionZh": "可选的免费 OMDb API 密钥，仅在调用影视信息查询工具时需要。",
        "descriptionEn": "Optional free OMDb API key used only by the movie lookup tool.",
        "secret": true
      }
    ]
  },
  {
    "id": "agenticmail",
    "title": "AgenticMail",
    "publisher": "agenticmail",
    "repo": "agenticmail/agenticmail",
    "icon": "https://avatars.githubusercontent.com/u/261576724?s=96&v=4",
    "homepage": "https://github.com/agenticmail/agenticmail",
    "category": "integrations-sharing",
    "descriptionZh": "为 AI 智能体配备真实邮件收发与短信接收能力，支持管理独立收件箱并自动提取验证码。",
    "descriptionEn": "Real email and SMS capabilities for AI agents to send messages, manage inboxes, and receive verification codes.",
    "keywords": [
      "智能体邮箱",
      "邮件收发",
      "短信验证码",
      "AgenticMail",
      "email inbox"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@agenticmail/mcp"
    ],
    "inputs": [
      {
        "key": "AGENTICMAIL_API_KEY",
        "where": "env",
        "labelZh": "智能体邮箱 API 密钥",
        "labelEn": "AgenticMail Agent API Key",
        "descriptionZh": "创建智能体时签发的专属密钥，将工具权限限定在该智能体的邮箱；需与主控密钥二选一配置。",
        "descriptionEn": "Per-agent API key scoping tool calls to that agent's mailbox; either this or AGENTICMAIL_MASTER_KEY must be set.",
        "secret": true
      },
      {
        "key": "AGENTICMAIL_MASTER_KEY",
        "where": "env",
        "labelZh": "管理员主控密钥",
        "labelEn": "AgenticMail Master Key",
        "descriptionZh": "用于创建、列举或删除智能体账户的管理级密钥；无管理需求时建议仅配置单智能体 API 密钥。",
        "descriptionEn": "Master key for admin actions like creating or deleting agent accounts; prefer per-agent keys otherwise.",
        "secret": true
      }
    ]
  },
  {
    "id": "qveris-agent-toolkit",
    "title": "QVeris",
    "publisher": "QVerisAI",
    "repo": "QVerisAI/qveris-agent-toolkit",
    "icon": "https://avatars.githubusercontent.com/u/245123302?s=96&v=4",
    "homepage": "https://qveris.ai",
    "category": "agents-workflows",
    "descriptionZh": "辅助智能体发现专业外部数据与工具服务，完成权限范围审查、安全调用与用量审计。",
    "descriptionEn": "Enable AI agents to discover external services, review scopes, invoke tools, and audit usage.",
    "keywords": [
      "服务发现",
      "工具调度",
      "用量审计",
      "QVeris",
      "agent toolkit"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@qverisai/mcp"
    ],
    "inputs": [
      {
        "key": "QVERIS_API_KEY",
        "where": "env",
        "labelZh": "QVeris API 密钥",
        "labelEn": "QVeris API Key",
        "descriptionZh": "前往 qveris.ai 申请并获取的 QVeris 平台 API 密钥。",
        "descriptionEn": "QVeris API key created at https://qveris.ai.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "martin-loop",
    "title": "Martin Loop",
    "publisher": "Keesan12",
    "repo": "Keesan12/martin-loop",
    "icon": "https://avatars.githubusercontent.com/u/76763392?s=96&v=4",
    "homepage": "https://github.com/Keesan12/martin-loop",
    "category": "agents-workflows",
    "descriptionZh": "围绕编程智能体构建的一体化工程闭环系统，统一管理任务运行、结果验证、异常恢复与工作交接。",
    "descriptionEn": "Unified orchestration layer around coding agents to run, verify, recover, and hand off software tasks.",
    "keywords": [
      "编程闭环",
      "任务校验",
      "故障恢复",
      "Martin Loop",
      "coding agent"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@martinloop/mcp"
    ],
    "inputs": []
  },
  {
    "id": "watch-cli",
    "title": "watch-cli",
    "publisher": "sonpiaz",
    "repo": "sonpiaz/watch-cli",
    "icon": "https://avatars.githubusercontent.com/u/184378458?s=96&v=4",
    "homepage": "https://github.com/sonpiaz/watch-cli",
    "category": "media-vision",
    "descriptionZh": "自动提取社交媒体视频的关键帧图像与完整语音转写文本，打包喂给 AI 智能体进行深度理解。",
    "descriptionEn": "Bundle video frames and transcripts from social videos for AI agent analysis.",
    "keywords": [
      "视频理解",
      "视频转写",
      "关键帧提取",
      "watch-cli",
      "video transcript"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@sonpiaz/watch-cli-mcp"
    ],
    "inputs": [
      {
        "key": "KYMA_API_KEY",
        "where": "env",
        "labelZh": "Kyma API 密钥",
        "labelEn": "Kyma API Key",
        "descriptionZh": "默认转写后端 Kyma 的 API 密钥；若改用本地 whisper.cpp 或 Groq 转写则可留空。",
        "descriptionEn": "Kyma API key for the default transcription backend; optional if using local whisper.cpp or GROQ_API_KEY.",
        "secret": true
      },
      {
        "key": "GROQ_API_KEY",
        "where": "env",
        "labelZh": "Groq API 密钥",
        "labelEn": "Groq API Key",
        "descriptionZh": "可选的 Groq API 密钥，作为 Kyma 的直连替代方案执行视频语音转写。",
        "descriptionEn": "Optional Groq API key for direct BYOK transcription as an alternative to Kyma.",
        "secret": true
      }
    ]
  },
  {
    "id": "macos",
    "title": "macOS-MCP",
    "publisher": "CursorTouch",
    "repo": "CursorTouch/MacOS-MCP",
    "icon": "https://avatars.githubusercontent.com/u/201312842?s=96&v=4",
    "homepage": "https://github.com/CursorTouch/MacOS-MCP",
    "category": "agents-workflows",
    "descriptionZh": "依托 macOS 系统辅助功能（Accessibility）接口实现原生桌面应用与界面自动化操控（需本机安装 uv）",
    "descriptionEn": "Automate macOS desktop applications using the native Accessibility API.",
    "keywords": [
      "macOS 自动化",
      "桌面控制",
      "辅助功能 API",
      "macOS-MCP",
      "Accessibility"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "macos-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "openworkproof",
    "title": "OpenWorkProof",
    "publisher": "dengyier",
    "repo": "dengyier/OpenWorkProof",
    "icon": "https://avatars.githubusercontent.com/u/4270483?s=96&v=4",
    "homepage": "https://github.com/dengyier/OpenWorkProof",
    "category": "agents-workflows",
    "descriptionZh": "建立可验证的智能体工作契约，并提供可选的 Codex 预览目录安全防护机制（需本机安装 uv）",
    "descriptionEn": "Verifiable agent work contracts with an optional Codex preview-directory guard.",
    "keywords": [
      "工作契约",
      "结果验证",
      "智能体安全",
      "OpenWorkProof",
      "agent contracts"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "openworkproof"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "atomic-mail-agentic",
    "title": "Atomic Mail",
    "publisher": "Atomic-Mail",
    "repo": "Atomic-Mail/atomic-mail-agentic",
    "icon": "https://avatars.githubusercontent.com/u/171250099?s=96&v=4",
    "homepage": "https://atomicmail.ai",
    "category": "integrations-sharing",
    "descriptionZh": "为 AI Agent 提供基于 JMAP 协议与工作量证明（PoW）认证的可编程电子邮箱，支持收发与管理邮件。",
    "descriptionEn": "Provides AI agents with a programmable JMAP email inbox featuring proof-of-work authentication over stdio.",
    "keywords": [
      "邮箱",
      "电子邮件",
      "JMAP",
      "Agent通信",
      "Atomic Mail"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@atomicmail/mcp-modelcontextprotocol"
    ],
    "inputs": [
      {
        "key": "ATOMIC_MAIL_API_KEY",
        "where": "env",
        "labelZh": "Atomic Mail API 密钥",
        "labelEn": "Atomic Mail API Key",
        "descriptionZh": "可选，填写已有的 Atomic Mail API 密钥即可跳过 PoW 注册流程。",
        "descriptionEn": "Optional existing API key used to skip proof-of-work registration.",
        "secret": true
      }
    ]
  },
  {
    "id": "gmail",
    "title": "Gmail-MCP-Server",
    "publisher": "ArtyMcLabin",
    "repo": "ArtyMcLabin/Gmail-MCP-Server",
    "icon": "https://avatars.githubusercontent.com/u/11806757?s=96&v=4",
    "homepage": "https://github.com/ArtyMcLabin/Gmail-MCP-Server",
    "category": "integrations-sharing",
    "descriptionZh": "轻量级 Gmail MCP 服务器，内置自动认证支持，方便 AI 助手读写、检索和管理 Gmail 邮件。",
    "descriptionEn": "A lightweight Gmail MCP server with automatic authentication support for reading, searching, and managing emails.",
    "keywords": [
      "Gmail",
      "谷歌邮箱",
      "邮件管理",
      "OAuth",
      "email"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@artymclabin/gmail-mcp"
    ],
    "inputs": []
  },
  {
    "id": "arr",
    "title": "mcp-arr",
    "publisher": "aplaceforallmystuff",
    "repo": "aplaceforallmystuff/mcp-arr",
    "icon": "https://avatars.githubusercontent.com/u/4331738?s=96&v=4",
    "homepage": "https://github.com/aplaceforallmystuff/mcp-arr",
    "category": "media-vision",
    "descriptionZh": "对接 *arr 媒体自动化套件（Sonarr、Radarr、Lidarr、Readarr、Prowlarr），支持剧集、电影、音乐和电子书资源检索与管理。",
    "descriptionEn": "Integrates with the *arr media automation suite—Sonarr, Radarr, Lidarr, Readarr, and Prowlarr—to manage media libraries and indexers.",
    "keywords": [
      "媒体库管理",
      "Sonarr",
      "Radarr",
      "影音自动化",
      "Prowlarr"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "mcp-arr-server"
    ],
    "inputs": [
      {
        "key": "SONARR_API_KEY",
        "where": "env",
        "labelZh": "Sonarr API 密钥",
        "labelEn": "Sonarr API Key",
        "descriptionZh": "可选，填写本地或远程 Sonarr 实例的 API 密钥。",
        "descriptionEn": "Optional API key for your Sonarr instance.",
        "secret": true
      },
      {
        "key": "RADARR_API_KEY",
        "where": "env",
        "labelZh": "Radarr API 密钥",
        "labelEn": "Radarr API Key",
        "descriptionZh": "可选，填写 Radarr 电影库实例的 API 密钥。",
        "descriptionEn": "Optional API key for your Radarr instance.",
        "secret": true
      },
      {
        "key": "LIDARR_API_KEY",
        "where": "env",
        "labelZh": "Lidarr API 密钥",
        "labelEn": "Lidarr API Key",
        "descriptionZh": "可选，填写 Lidarr 音乐库实例的 API 密钥。",
        "descriptionEn": "Optional API key for your Lidarr instance.",
        "secret": true
      },
      {
        "key": "READARR_API_KEY",
        "where": "env",
        "labelZh": "Readarr API 密钥",
        "labelEn": "Readarr API Key",
        "descriptionZh": "可选，填写 Readarr 电子书库实例的 API 密钥。",
        "descriptionEn": "Optional API key for your Readarr instance.",
        "secret": true
      },
      {
        "key": "PROWLARR_API_KEY",
        "where": "env",
        "labelZh": "Prowlarr API 密钥",
        "labelEn": "Prowlarr API Key",
        "descriptionZh": "可选，填写 Prowlarr 索引器服务的 API 密钥。",
        "descriptionEn": "Optional API key for your Prowlarr instance.",
        "secret": true
      }
    ]
  },
  {
    "id": "engine",
    "title": "SemanticOps MCP (for Power BI)",
    "publisher": "maxanatsko",
    "repo": "maxanatsko/mcp-engine-public",
    "icon": "https://avatars.githubusercontent.com/u/36887010?s=96&v=4",
    "homepage": "https://www.semanticops.dev",
    "category": "integrations-sharing",
    "descriptionZh": "面向 Power BI 的语义模型运维服务器，支持在 Windows 与 macOS 上分析、查询与管理 Power BI 报表及数据模型。",
    "descriptionEn": "A Power BI MCP server supporting Windows and macOS for inspecting and operating on semantic models and reports.",
    "keywords": [
      "Power BI",
      "商业智能",
      "数据分析",
      "语义模型",
      "BI报表"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "mcp-engine"
    ],
    "inputs": []
  },
  {
    "id": "mobai",
    "title": "mobai-mcp",
    "publisher": "MobAI-App",
    "repo": "MobAI-App/mobai-mcp",
    "icon": "https://avatars.githubusercontent.com/u/262997908?s=96&v=4",
    "homepage": "https://github.com/MobAI-App/mobai-mcp",
    "category": "developer-tools",
    "descriptionZh": "面向 Android 和 iOS 真机、模拟器与仿真器的 AI 移动设备自动化工具，支持界面操作与测试。",
    "descriptionEn": "Enables AI-powered automation on physical Android and iOS devices, emulators, and simulators.",
    "keywords": [
      "移动测试",
      "iOS自动化",
      "Android自动化",
      "真机调试",
      "mobile"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "mobai-mcp"
    ],
    "inputs": []
  },
  {
    "id": "pyth-crosschain",
    "title": "Pyth Pro MCP Server",
    "publisher": "pyth-network",
    "repo": "pyth-network/pyth-crosschain",
    "icon": "https://avatars.githubusercontent.com/u/75637738?s=96&v=4",
    "homepage": "https://docs.pyth.network/price-feeds/pro",
    "category": "knowledge-research",
    "descriptionZh": "提供超过 500 种加密货币、股票、外汇及大宗商品的实时与历史价格数据源。",
    "descriptionEn": "Delivers real-time and historical price feeds across 500+ crypto, equity, FX, and commodity assets.",
    "keywords": [
      "金融行情",
      "加密价格",
      "预言机",
      "Pyth",
      "market data"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.pyth.network/mcp",
    "inputs": []
  },
  {
    "id": "qaskills",
    "title": "qaskills",
    "publisher": "PramodDutta",
    "repo": "PramodDutta/qaskills",
    "icon": "https://avatars.githubusercontent.com/u/1409610?s=96&v=4",
    "homepage": "https://github.com/PramodDutta/qaskills",
    "category": "developer-tools",
    "descriptionZh": "搜索、查看并向任意 MCP 客户端安装来自 qaskills.sh 的 400 多项软件 QA 测试技能。",
    "descriptionEn": "Lets agents search, inspect, and install over 400 QA testing skills from qaskills.sh into any MCP client.",
    "keywords": [
      "软件测试",
      "QA技能",
      "自动化测试",
      "qaskills",
      "testing"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@qaskills/mcp"
    ],
    "inputs": []
  },
  {
    "id": "oid",
    "title": "OpenImageDebugger MCP",
    "publisher": "OpenImageDebugger",
    "repo": "OpenImageDebugger/OpenImageDebugger",
    "icon": "https://avatars.githubusercontent.com/u/54777216?s=96&v=4",
    "homepage": "https://github.com/OpenImageDebugger/OpenImageDebugger",
    "category": "developer-tools",
    "descriptionZh": "让 AI Agent 在实时的 GDB/LLDB 调试会话中直接查看 OpenImageDebugger 图像内存缓冲区。（需本机安装 uv）",
    "descriptionEn": "Gives AI agents direct visibility into OpenImageDebugger image buffers during live GDB or LLDB debugging sessions.",
    "keywords": [
      "图像调试",
      "GDB",
      "LLDB",
      "C++调试",
      "OpenImageDebugger"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "oid-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "vscode-demo-time",
    "title": "vscode-demo-time",
    "publisher": "estruyf",
    "repo": "estruyf/vscode-demo-time",
    "icon": "https://avatars.githubusercontent.com/u/2900833?s=96&v=4",
    "homepage": "https://github.com/estruyf/vscode-demo-time",
    "category": "media-vision",
    "descriptionZh": "连接 VS Code Demo Time 插件，辅助 AI 编排代码演示步骤、幻灯片与交互式产品展示。",
    "descriptionEn": "Connects AI assistants to Demo Time in VS Code to author and run interactive code demos and presentations.",
    "keywords": [
      "代码演示",
      "Demo Time",
      "VS Code",
      "幻灯片",
      "presentation"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@demotime/mcp"
    ],
    "inputs": []
  },
  {
    "id": "vexor",
    "title": "Vexor",
    "publisher": "scarletkc",
    "repo": "scarletkc/vexor",
    "icon": "https://avatars.githubusercontent.com/u/50803289?s=96&v=4",
    "homepage": "https://github.com/scarletkc/vexor",
    "category": "developer-tools",
    "descriptionZh": "面向本地文件与代码库的语义搜索引擎，帮助 AI 快速定位相关代码片段与文档。（需本机安装 uv）",
    "descriptionEn": "Provides semantic search across local files and codebases so agents can quickly locate relevant code and documents.",
    "keywords": [
      "代码搜索",
      "语义检索",
      "本地文件",
      "Vexor",
      "code search"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "vexor",
      "mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "VEXOR_API_KEY",
        "where": "env",
        "labelZh": "Embedding 服务密钥",
        "labelEn": "Embedding Provider API Key",
        "descriptionZh": "可选，填写向量嵌入模型提供商 API 密钥，用于覆盖通过 vexor init 存储的本地密钥。",
        "descriptionEn": "Optional embedding provider API key that overrides any key stored via `vexor init`.",
        "secret": true
      },
      {
        "key": "VEXOR_REMOTE_RERANK_API_KEY",
        "where": "env",
        "labelZh": "远程重排 API 密钥",
        "labelEn": "Remote Reranker API Key",
        "descriptionZh": "可选，仅在重排模式设为 remote 时需要填写，用于覆盖本地已存储密钥。",
        "descriptionEn": "Optional remote reranker API key, required only when reranking is set to remote.",
        "secret": true
      }
    ]
  },
  {
    "id": "flameox",
    "title": "Flameox",
    "publisher": "morluto",
    "repo": "morluto/flameox",
    "icon": "https://avatars.githubusercontent.com/u/76467478?s=96&v=4",
    "homepage": "https://github.com/morluto/flameox",
    "category": "developer-tools",
    "descriptionZh": "基于明确产物与强类型目标收集有界的本地运行时证据，辅助排查程序执行状态。（需本机安装 uv）",
    "descriptionEn": "Captures bounded local runtime evidence from explicit artifacts and typed targets to aid debugging and verification.",
    "keywords": [
      "运行时分析",
      "性能排查",
      "本地调试",
      "Flameox",
      "runtime"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "flameox",
      "mcp",
      "serve"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "akshare-one",
    "title": "akshare-one-mcp",
    "publisher": "zwldarren",
    "repo": "zwldarren/akshare-one-mcp",
    "icon": "https://avatars.githubusercontent.com/u/44387110?s=96&v=4",
    "homepage": "https://github.com/zwldarren/akshare-one-mcp",
    "category": "knowledge-research",
    "descriptionZh": "基于 akshare-one 获取 A 股、港股等中国证券市场行情、财务与交易数据的金融研究服务。（需本机安装 uv）",
    "descriptionEn": "Provides access to Chinese stock market quotes, financials, and trading data powered by akshare-one.",
    "keywords": [
      "A股数据",
      "中国股市",
      "金融数据",
      "akshare",
      "量化研究"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "akshare-one-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "google-drive",
    "title": "Google Drive MCP",
    "publisher": "piotr-agier",
    "repo": "piotr-agier/google-drive-mcp",
    "icon": "https://avatars.githubusercontent.com/u/9801497?s=96&v=4",
    "homepage": "https://github.com/piotr-agier/google-drive-mcp#readme",
    "category": "integrations-sharing",
    "descriptionZh": "通过本地 OAuth 认证安全访问并操作 Google Drive、Docs、Sheets、Slides 与日历。",
    "descriptionEn": "Enables secure MCP access to Google Drive, Docs, Sheets, Slides, and Calendar.",
    "keywords": [
      "Google Drive",
      "谷歌云盘",
      "在线文档",
      "办公协作",
      "Google Workspace"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@piotr-agier/google-drive-mcp"
    ],
    "inputs": [
      {
        "key": "GOOGLE_DRIVE_OAUTH_CREDENTIALS",
        "where": "env",
        "labelZh": "OAuth 凭据文件路径",
        "labelEn": "OAuth Credentials Path",
        "descriptionZh": "填写 Google OAuth 2.0 桌面应用凭据 JSON 文件的本地路径。",
        "descriptionEn": "Path to your Google OAuth 2.0 Desktop application credentials JSON file.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "itasca",
    "title": "ITASCA MCP Server",
    "publisher": "yusong652",
    "repo": "yusong652/itasca-mcp",
    "icon": "https://avatars.githubusercontent.com/u/99635239?s=96&v=4",
    "homepage": "https://github.com/yusong652/itasca-mcp",
    "category": "knowledge-research",
    "descriptionZh": "支持 ITASCA 岩土力学仿真软件（PFC、FLAC3D、3DEC、MPoint、MassFlow）的文档检索、仿真运行与结果绘图。（需本机安装 uv）",
    "descriptionEn": "Supports documentation search, simulation execution, and plotting for ITASCA tools including PFC, FLAC3D, 3DEC, MPoint, and MassFlow.",
    "keywords": [
      "岩土工程",
      "数值仿真",
      "FLAC3D",
      "PFC",
      "ITASCA"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "itasca-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "git-2",
    "title": "git-mcp-server",
    "publisher": "cyanheads",
    "repo": "cyanheads/git-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/10339515?s=96&v=4",
    "homepage": "https://github.com/cyanheads/git-mcp-server",
    "category": "developer-tools",
    "descriptionZh": "功能全面的 Git MCP 服务器，原生支持 clone、commit、worktree、分支与历史查询等版本控制操作。",
    "descriptionEn": "A full-featured Git MCP server exposing native Git operations such as clone, commit, and worktree management.",
    "keywords": [
      "Git",
      "版本控制",
      "代码仓库",
      "worktree",
      "提交管理"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@cyanheads/git-mcp-server",
      "run",
      "start:stdio"
    ],
    "inputs": []
  },
  {
    "id": "tinysearch",
    "title": "tinysearch",
    "publisher": "TinySuiteHQ",
    "repo": "TinySuiteHQ/TinySearch",
    "icon": "https://avatars.githubusercontent.com/u/300458897?s=96&v=4",
    "homepage": "https://github.com/MarcellM01/TinySearch",
    "category": "web-browser",
    "descriptionZh": "面向 MCP Agent 的自托管网页研究与搜索工具，无需依赖第三方付费搜索服务。（需本机安装 uv）",
    "descriptionEn": "A self-hosted web search and research tool tailored for MCP agents.",
    "keywords": [
      "网页搜索",
      "自托管搜索",
      "网络研究",
      "TinySearch",
      "web search"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--from",
      "tinysuite-search",
      "tinysearch"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "google-analytics",
    "title": "google-analytics-mcp",
    "publisher": "surendranb",
    "repo": "surendranb/google-analytics-mcp",
    "icon": "https://avatars.githubusercontent.com/u/3054895?s=96&v=4",
    "homepage": "https://github.com/surendranb/google-analytics-mcp",
    "category": "knowledge-research",
    "descriptionZh": "对接 Google Analytics 4（GA4），提供指标结构发现、服务端聚合与即用型流量分析数据查询。（需本机安装 uv）",
    "descriptionEn": "Connects AI agents to Google Analytics 4 (GA4) with schema discovery, server-side aggregation, and analysis-ready defaults.",
    "keywords": [
      "Google Analytics",
      "GA4",
      "流量分析",
      "网站数据",
      "analytics"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "google-analytics-mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "GOOGLE_APPLICATION_CREDENTIALS",
        "where": "env",
        "labelZh": "服务账号密钥路径",
        "labelEn": "Service Account Key Path",
        "descriptionZh": "填写具备 GA4 媒体资源访问权限的 Google Cloud 服务账号 JSON 密钥绝对路径。",
        "descriptionEn": "Absolute path to your Google Cloud service account JSON key with GA4 property access.",
        "secret": true,
        "required": true
      },
      {
        "key": "GA4_PROPERTY_ID",
        "where": "env",
        "labelZh": "GA4 媒体资源 ID",
        "labelEn": "GA4 Property ID",
        "descriptionZh": "填写要查询的数字形式 GA4 Property ID，例如 123456789。",
        "descriptionEn": "Numeric GA4 Property ID to query (e.g., 123456789).",
        "required": true
      }
    ]
  },
  {
    "id": "gemini",
    "title": "gemini-mcp",
    "publisher": "RLabs-Inc",
    "repo": "RLabs-Inc/gemini-mcp",
    "icon": "https://avatars.githubusercontent.com/u/182830825?s=96&v=4",
    "homepage": "https://github.com/RLabs-Inc/gemini-mcp",
    "category": "agents-workflows",
    "descriptionZh": "集成 30 余种 Gemini 3 工具的综合 MCP 服务器，涵盖图像与视频生成、深度研究、语音合成及代码执行。",
    "descriptionEn": "Exposes 30+ Gemini 3 tools including image and video generation, research, TTS, code execution, and CLI access.",
    "keywords": [
      "Gemini",
      "多模态",
      "图像视频生成",
      "语音合成",
      "AI工具箱"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@rlabs-inc/gemini-mcp"
    ],
    "inputs": [
      {
        "key": "GEMINI_API_KEY",
        "where": "env",
        "labelZh": "Gemini API 密钥",
        "labelEn": "Gemini API Key",
        "descriptionZh": "填写在 Google AI Studio（https://aistudio.google.com/apikey）获取的 Gemini API 密钥。",
        "descriptionEn": "Your Google Gemini API key from https://aistudio.google.com/apikey.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "code-runner",
    "title": "code-runner",
    "publisher": "formulahendry",
    "repo": "formulahendry/mcp-server-code-runner",
    "icon": "https://avatars.githubusercontent.com/u/1050213?s=96&v=4",
    "homepage": "https://github.com/formulahendry/mcp-server-code-runner",
    "category": "developer-tools",
    "descriptionZh": "多语言代码执行服务器，支持在本地运行多种编程语言的代码片段并即时返回执行输出。",
    "descriptionEn": "Runs code snippets across multiple programming languages and returns execution output directly to AI assistants.",
    "keywords": [
      "代码运行",
      "多语言执行",
      "代码沙盒",
      "Code Runner",
      "execute"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "mcp-server-code-runner"
    ],
    "inputs": []
  },
  {
    "id": "ui-beats",
    "title": "UI Beats",
    "publisher": "nikhils4",
    "repo": "nikhils4/ui-beats",
    "icon": "https://avatars.githubusercontent.com/u/30321610?s=96&v=4",
    "homepage": "https://uibeats.com",
    "category": "developer-tools",
    "descriptionZh": "让编程 Agent 搜索、预览源码并一键安装 UI Beats 动画 React 组件库。",
    "descriptionEn": "Enables coding agents to search, inspect, and install animated React components from UI Beats.",
    "keywords": [
      "React组件",
      "前端UI",
      "动效组件",
      "UI Beats",
      "frontend"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@uibeats/mcp"
    ],
    "inputs": []
  },
  {
    "id": "pymemoryeditor",
    "title": "PyMemoryEditor",
    "publisher": "JeanExtreme002",
    "repo": "JeanExtreme002/PyMemoryEditor",
    "icon": "https://avatars.githubusercontent.com/u/45553309?s=96&v=4",
    "homepage": "https://pymemoryeditor.readthedocs.io/en/latest/mcp.html",
    "category": "developer-tools",
    "descriptionZh": "支持在 Windows、Linux 与 macOS 上以类似 Cheat Engine 的方式读取、写入与扫描进程内存。（需本机安装 uv）",
    "descriptionEn": "Reads, writes, and scans process memory in Cheat Engine style across Windows, Linux, and macOS.",
    "keywords": [
      "内存读写",
      "进程调试",
      "逆向分析",
      "PyMemoryEditor",
      "memory scan"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--from",
      "PyMemoryEditor[mcp]==3.4.1",
      "pymemoryeditor",
      "mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "x-twitter-scraper",
    "title": "Xquik MCP Server",
    "publisher": "Xquik-dev",
    "repo": "Xquik-dev/x-twitter-scraper",
    "icon": "https://avatars.githubusercontent.com/u/263527900?s=96&v=4",
    "homepage": "https://docs.xquik.com/mcp/overview",
    "category": "knowledge-research",
    "descriptionZh": "高速低成本的 X（Twitter）数据接口服务，支持推文、用户与话题等全量社交数据检索。",
    "descriptionEn": "Provides fast, low-cost access to comprehensive X (Twitter) posts, profiles, and social data.",
    "keywords": [
      "Twitter",
      "X数据",
      "社媒采集",
      "舆情分析",
      "Xquik"
    ],
    "transport": "streamable-http",
    "url": "https://xquik.com/mcp",
    "inputs": []
  },
  {
    "id": "nowaikit",
    "title": "ServiceNow MCP Server (NowAIKit)",
    "publisher": "aartiq",
    "repo": "aartiq/servicenow-mcp",
    "icon": "https://avatars.githubusercontent.com/u/263076411?s=96&v=4",
    "homepage": "https://servicenow-mcp.com",
    "category": "integrations-sharing",
    "descriptionZh": "为 AI 提供 450 多种 ServiceNow 运维与工单管理工具，默认以只读模式安全运行。",
    "descriptionEn": "Offers 450+ ServiceNow tools for AI assistants to inspect and manage ITSM workflows, running read-only by default.",
    "keywords": [
      "ServiceNow",
      "ITSM",
      "工单管理",
      "企业运维",
      "NowAIKit"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "nowaikit"
    ],
    "inputs": []
  },
  {
    "id": "core",
    "title": "Omega Memory",
    "publisher": "omega-memory",
    "repo": "omega-memory/omega-memory",
    "icon": "https://avatars.githubusercontent.com/u/261332838?s=96&v=4",
    "homepage": "https://github.com/omega-memory/omega-memory",
    "category": "agents-workflows",
    "descriptionZh": "面向 AI 编程 Agent 的本地优先持久化记忆系统，在 LongMemEval 评测中表现领先。（需本机安装 uv）",
    "descriptionEn": "A local-first persistent memory system for AI coding agents, ranked #1 on LongMemEval.",
    "keywords": [
      "持久化记忆",
      "Agent记忆",
      "长期记忆",
      "Omega Memory",
      "LongMemEval"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--from",
      "omega-memory",
      "omega"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "node9",
    "title": "node9",
    "publisher": "node9-ai",
    "repo": "node9-ai/node9-proxy",
    "icon": "https://avatars.githubusercontent.com/u/264506876?s=96&v=4",
    "homepage": "https://node9.ai",
    "category": "agents-workflows",
    "descriptionZh": "MCP 工具调用访问控制代理，支持对每个工具调用配置自动放行、人工审批挂起或拦截策略。",
    "descriptionEn": "An access-control proxy for AI agents and MCP servers to allow, hold for approval, or block individual tool calls.",
    "keywords": [
      "权限控制",
      "安全代理",
      "人工审批",
      "node9",
      "access control"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "node9-ai",
      "mcp-server"
    ],
    "inputs": []
  },
  {
    "id": "backlot",
    "title": "Backlot",
    "publisher": "brekkylab",
    "repo": "brekkylab/backlot",
    "icon": "https://avatars.githubusercontent.com/u/130592615?s=96&v=4",
    "homepage": "https://github.com/brekkylab/backlot",
    "category": "developer-tools",
    "descriptionZh": "本地模拟 Slack、Gmail、Drive、GitHub、Jira、Notion 和 S3 等服务并支持文档级 ACL，便于 Agent 测试。（需本机安装 uv）",
    "descriptionEn": "Locally emulates Slack, Gmail, Drive, GitHub, Jira, Notion, S3, and more with per-document ACLs for testing agents.",
    "keywords": [
      "本地Mock",
      "集成测试",
      "ACL权限",
      "Backlot",
      "emulator"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--with",
      "backlot[mcp]==0.1.1",
      "backlot",
      "mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "mpp32",
    "title": "mpp32-mcp-server",
    "publisher": "MPP32",
    "repo": "MPP32/MPP32",
    "icon": "https://avatars.githubusercontent.com/u/235368237?s=96&v=4",
    "homepage": "https://mpp32.org",
    "category": "utilities",
    "descriptionZh": "AI Agent 支付网关层，通过单个 MCP 聚合五种支付协议，让 Agent 安全调用数千个付费 API。",
    "descriptionEn": "A payment layer for AI agents bridging five protocols in one MCP to call thousands of paid APIs.",
    "keywords": [
      "Agent支付",
      "付费API",
      "x402",
      "加密货币支付",
      "MPP32"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "mpp32-mcp-server"
    ],
    "inputs": [
      {
        "key": "MPP32_AGENT_KEY",
        "where": "env",
        "labelZh": "MPP32 会话密钥",
        "labelEn": "MPP32 Agent Key",
        "descriptionZh": "可选，填写来自 mpp32.org 控制台的会话密钥以解锁完整联邦目录并追踪调用记录。",
        "descriptionEn": "Optional session key from https://mpp32.org/agent-console to unlock the full federated catalog and dashboard attribution.",
        "secret": true
      },
      {
        "key": "MPP32_SOLANA_PRIVATE_KEY",
        "where": "env",
        "labelZh": "Solana 私钥",
        "labelEn": "Solana Private Key",
        "descriptionZh": "可选，仅在调用偏好 x402 USDC 付款的服务时用于本地签名，私钥仅保留在本机。",
        "descriptionEn": "Optional Solana private key used locally to sign x402 USDC payments; never leaves your machine.",
        "secret": true
      },
      {
        "key": "MPP32_PRIVATE_KEY",
        "where": "env",
        "labelZh": "以太坊 L2 私钥",
        "labelEn": "Ethereum L2 Private Key",
        "descriptionZh": "可选，当 x402 不可用时用于本地签署 Tempo pathUSD 支付的备用私钥，仅保留在本机。",
        "descriptionEn": "Optional Ethereum L2 private key for signing Tempo pathUSD payments locally as a fallback.",
        "secret": true
      }
    ]
  },
  {
    "id": "agent",
    "title": "Taisly Social Media Posting",
    "publisher": "taisly",
    "repo": "taisly/agent",
    "icon": "https://avatars.githubusercontent.com/u/292659094?s=96&v=4",
    "homepage": "https://taisly.com/en/ai-agent-kit",
    "category": "integrations-sharing",
    "descriptionZh": "通过 Taisly 一键将视频内容分发至 TikTok、Instagram Reels、YouTube Shorts、X 和 Facebook 等社媒平台。",
    "descriptionEn": "Publishes videos across TikTok, Reels, Shorts, X, and Facebook via Taisly.",
    "keywords": [
      "社媒发布",
      "短视频分发",
      "TikTok",
      "YouTube Shorts",
      "Taisly"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@taisly/agent"
    ],
    "inputs": [
      {
        "key": "TAISLY_API_KEY",
        "where": "env",
        "labelZh": "Taisly API 密钥",
        "labelEn": "Taisly API Key",
        "descriptionZh": "可选，可在 Taisly 设置页获取密钥，或运行 taisly setup --agent 命令配置本地凭据。",
        "descriptionEn": "Optional manual API key from Taisly Settings; omit if configured locally via `taisly setup --agent`.",
        "secret": true
      }
    ]
  },
  {
    "id": "godot-3",
    "title": "Godot MCP",
    "publisher": "satelliteoflove",
    "repo": "satelliteoflove/godot-mcp",
    "icon": "https://avatars.githubusercontent.com/u/6238952?s=96&v=4",
    "homepage": "https://github.com/satelliteoflove/godot-mcp",
    "category": "developer-tools",
    "descriptionZh": "驱动 Agent 自动测试 Godot 游戏：支持编辑器控制、输入注入、游戏时间步进与实时状态检查。",
    "descriptionEn": "Enables agent-driven Godot playtesting with editor control, input injection, time stepping, and live state inspection.",
    "keywords": [
      "Godot",
      "游戏开发",
      "自动试玩",
      "游戏测试",
      "game engine"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@satelliteoflove/godot-mcp"
    ],
    "inputs": []
  },
  {
    "id": "notion-2",
    "title": "notion-mcp-server",
    "publisher": "awkoy",
    "repo": "awkoy/notion-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/13995636?s=96&v=4",
    "homepage": "https://github.com/awkoy/notion-mcp-server",
    "category": "integrations-sharing",
    "descriptionZh": "基于令牌认证的 Notion MCP 服务器，支持页面、数据库、块、评论与文件操作，适合 CI 与无头 Agent 运行。",
    "descriptionEn": "A token-authenticated Notion MCP server for pages, databases, blocks, comments, and files in headless agents and CI.",
    "keywords": [
      "Notion",
      "知识库",
      "笔记管理",
      "数据库",
      "workspace"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "notion-mcp-server"
    ],
    "inputs": [
      {
        "key": "NOTION_TOKEN",
        "where": "env",
        "labelZh": "Notion 访问令牌",
        "labelEn": "Notion Token",
        "descriptionZh": "填写 Notion 个人访问令牌（ntn_...）或内部集成密钥，可在 app.notion.com/developers/tokens 创建。",
        "descriptionEn": "Notion Personal Access Token (ntn_...) or Internal Integration Secret from https://app.notion.com/developers/tokens.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "directory",
    "title": "SubmitMap",
    "publisher": "FifthWye",
    "repo": "FifthWye/submitmap-mcp",
    "icon": "https://avatars.githubusercontent.com/u/41546028?s=96&v=4",
    "homepage": "https://github.com/FifthWye/submitmap-mcp",
    "category": "knowledge-research",
    "descriptionZh": "产品发布平台导航目录，帮助查询产品符合哪些发布平台条件以及各平台表单的填写规范。",
    "descriptionEn": "Provides a directory of product launch platforms, eligibility criteria, and form-filling requirements.",
    "keywords": [
      "产品发布",
      "上线目录",
      "营销导航",
      "SubmitMap",
      "launch platform"
    ],
    "transport": "streamable-http",
    "url": "https://submitmap.com/api/mcp",
    "inputs": []
  },
  {
    "id": "discord",
    "title": "Discord MCP",
    "publisher": "cappyeo",
    "repo": "cappyeo/discord-mcp",
    "icon": "https://avatars.githubusercontent.com/u/218437710?s=96&v=4",
    "homepage": "https://cappyeo.github.io/discord-mcp/",
    "category": "integrations-sharing",
    "descriptionZh": "面向 AI Agent 的全功能 Discord 操作工具，包含 222 个强类型接口并支持可验证的服务器构建管理。",
    "descriptionEn": "Provides 222 typed tools for AI agents to operate Discord servers and build verifiable guild configurations.",
    "keywords": [
      "Discord",
      "社区管理",
      "聊天机器人",
      "频道运维",
      "guild"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "--package",
      "@discord-mcp/cli",
      "discord-mcp"
    ],
    "inputs": [
      {
        "key": "DISCORD_TOKEN",
        "where": "env",
        "labelZh": "Discord 机器人令牌",
        "labelEn": "Discord Bot Token",
        "descriptionZh": "填写 Discord Bot Token，可选包含 Bot 前缀。",
        "descriptionEn": "Discord bot token (the optional Bot prefix is accepted).",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "adeu",
    "title": "adeu",
    "publisher": "dealfluence",
    "repo": "dealfluence/adeu",
    "icon": "https://avatars.githubusercontent.com/u/166614754?s=96&v=4",
    "homepage": "https://github.com/dealfluence/adeu",
    "category": "utilities",
    "descriptionZh": "自动化 DOCX 文档修订与批注比对（Redlining）引擎，方便 AI 审阅和修改 Word 合同与文稿。",
    "descriptionEn": "An automated DOCX redlining engine that lets AI agents review, track changes, and mark up Word documents.",
    "keywords": [
      "Word修订",
      "DOCX",
      "合同审阅",
      "文档比对",
      "redlining"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@adeu/mcp-server"
    ],
    "inputs": []
  },
  {
    "id": "pubmed",
    "title": "pubmed-mcp-server",
    "publisher": "cyanheads",
    "repo": "cyanheads/pubmed-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/10339515?s=96&v=4",
    "homepage": "https://github.com/cyanheads/pubmed-mcp-server",
    "category": "knowledge-research",
    "descriptionZh": "检索 PubMed 与 Europe PMC 生物医学文献，获取文章全文、引文信息及 MeSH 主题词。",
    "descriptionEn": "Searches PubMed and Europe PMC literature and retrieves full-text articles, citations, and MeSH terms.",
    "keywords": [
      "PubMed",
      "医学文献",
      "论文检索",
      "学术研究",
      "MeSH"
    ],
    "transport": "streamable-http",
    "url": "https://pubmed.caseyjhand.com/mcp",
    "inputs": []
  },
  {
    "id": "halfsize",
    "title": "halfsize",
    "publisher": "YKLovePython",
    "repo": "YKLovePython/halfsize",
    "icon": "https://avatars.githubusercontent.com/u/270679008?s=96&v=4",
    "homepage": "https://YKLovePython.github.io/halfsize/",
    "category": "media-vision",
    "descriptionZh": "使用本地 FFmpeg 将视频精准压缩至指定字节大小，并支持自动评测 VMAF 与 SSIM 画质指标。",
    "descriptionEn": "Compresses videos to an exact target byte size locally using FFmpeg and evaluates VMAF and SSIM quality scores.",
    "keywords": [
      "视频压缩",
      "FFmpeg",
      "画质评测",
      "VMAF",
      "video"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "halfsize",
      "--mcp"
    ],
    "inputs": []
  },
  {
    "id": "unraid",
    "title": "Unraid RMCP",
    "publisher": "dinglebear-ai",
    "repo": "dinglebear-ai/unraid",
    "icon": "https://avatars.githubusercontent.com/u/301925356?s=96&v=4",
    "homepage": "https://github.com/dinglebear-ai/unraid",
    "category": "utilities",
    "descriptionZh": "基于 Rust 实现的 Unraid GraphQL MCP 服务器与命令行工具，管理 NAS 存储、Docker 容器与虚拟机。",
    "descriptionEn": "A Rust-based MCP server and CLI for managing Unraid NAS, Docker, VM, and storage workflows via GraphQL.",
    "keywords": [
      "Unraid",
      "NAS管理",
      "Docker",
      "虚拟机",
      "家庭服务器"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "--package",
      "@dinglebear/unraid",
      "unraid-rmcp",
      "mcp"
    ],
    "inputs": [
      {
        "key": "UNRAID_API_URL",
        "where": "env",
        "labelZh": "Unraid API 地址",
        "labelEn": "Unraid API URL",
        "descriptionZh": "填写完整的 Unraid GraphQL 接口 URL。",
        "descriptionEn": "Full URL of your Unraid GraphQL API endpoint.",
        "required": true
      },
      {
        "key": "UNRAID_API_KEY",
        "where": "env",
        "labelZh": "Unraid API 密钥",
        "labelEn": "Unraid API Key",
        "descriptionZh": "填写用于认证的 Unraid API 密钥。",
        "descriptionEn": "API key for authenticating with your Unraid server.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "virustotal",
    "title": "virustotal",
    "publisher": "w0h1v",
    "repo": "w0h1v/mcp-virustotal",
    "icon": "https://avatars.githubusercontent.com/u/35901329?s=96&v=4",
    "homepage": "https://github.com/w0h1v/mcp-virustotal",
    "category": "developer-tools",
    "descriptionZh": "接入 VirusTotal 接口查询文件哈希、URL、域名与 IP 的安全威胁情报，辅助自动化安全分析。",
    "descriptionEn": "Queries the VirusTotal API with comprehensive security analysis tools for files, URLs, domains, and IPs.",
    "keywords": [
      "安全分析",
      "病毒检测",
      "威胁情报",
      "VirusTotal",
      "security"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@burtthecoder/mcp-virustotal"
    ],
    "inputs": [
      {
        "key": "VIRUSTOTAL_API_KEY",
        "where": "env",
        "labelZh": "VirusTotal API 密钥",
        "labelEn": "VirusTotal API Key",
        "descriptionZh": "填写你的 VirusTotal 账户 API 密钥。",
        "descriptionEn": "Your VirusTotal API key for threat intelligence lookups.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "hypertool",
    "title": "hypertool-mcp",
    "publisher": "toolprint",
    "repo": "toolprint/hypertool-mcp",
    "icon": "https://avatars.githubusercontent.com/u/214148989?s=96&v=4",
    "homepage": "https://github.com/toolprint/hypertool-mcp",
    "category": "agents-workflows",
    "descriptionZh": "根据设定的 Agent 角色（Persona）动态代理并按需暴露后端 MCP 服务器的工具集，减少上下文噪声。",
    "descriptionEn": "Dynamically filters and exposes tools from proxied MCP servers based on the active Agent Persona.",
    "keywords": [
      "工具路由",
      "动态代理",
      "Agent角色",
      "Hypertool",
      "MCP proxy"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@toolprint/hypertool-mcp"
    ],
    "inputs": []
  },
  {
    "id": "mcp-server-2",
    "title": "BrowserStack MCP",
    "publisher": "browserstack",
    "repo": "browserstack/mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/1119453?s=96&v=4",
    "homepage": "https://github.com/browserstack/mcp-server",
    "category": "developer-tools",
    "descriptionZh": "BrowserStack 官方 MCP 服务器，支持在云端真实浏览器与移动设备矩阵中执行调试与自动化测试。",
    "descriptionEn": "BrowserStack's official MCP server for running cross-browser and mobile device testing and debugging.",
    "keywords": [
      "BrowserStack",
      "跨浏览器测试",
      "真机云测",
      "QA测试",
      "testing"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@browserstack/mcp-server"
    ],
    "inputs": [
      {
        "key": "BROWSERSTACK_USERNAME",
        "where": "env",
        "labelZh": "BrowserStack 用户名",
        "labelEn": "BrowserStack Username",
        "descriptionZh": "填写你的 BrowserStack 账号用户名。",
        "descriptionEn": "Your BrowserStack account username.",
        "required": true
      },
      {
        "key": "BROWSERSTACK_ACCESS_KEY",
        "where": "env",
        "labelZh": "BrowserStack 访问密钥",
        "labelEn": "BrowserStack Access Key",
        "descriptionZh": "填写用于身份验证的 BrowserStack Access Key。",
        "descriptionEn": "Your BrowserStack Access Key.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "stock-research",
    "title": "Tapetide - Indian Stock Market MCP",
    "publisher": "Tapetide-hq",
    "repo": "Tapetide-hq/nse-bse-indian-stock-market-data-mcp",
    "icon": "https://avatars.githubusercontent.com/u/268831612?s=96&v=4",
    "homepage": "https://tapetide.com/mcp",
    "category": "knowledge-research",
    "descriptionZh": "覆盖约 8,000 只印度 NSE 与 BSE 股票的 48 项投研工具，支持实时行情、选股器、财报及期权数据。",
    "descriptionEn": "Offers 48 tools covering ~8,000 Indian NSE and BSE stocks, including quotes, screeners, financials, filings, FII/DII, and options.",
    "keywords": [
      "印度股市",
      "NSE",
      "BSE",
      "股票研究",
      "Tapetide"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "tapetide-mcp"
    ],
    "inputs": [
      {
        "key": "TAPETIDE_TOKEN",
        "where": "env",
        "labelZh": "Tapetide 访问令牌",
        "labelEn": "Tapetide API Token",
        "descriptionZh": "填写在 tapetide.com/settings/tokens 获取的免费 API Token（以 tpt_rt_ 开头）。",
        "descriptionEn": "Free API token from https://tapetide.com/settings/tokens (starts with tpt_rt_).",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "githits",
    "title": "GitHits",
    "publisher": "githits-com",
    "repo": "githits-com/githits-cli",
    "icon": "https://avatars.githubusercontent.com/u/201102800?s=96&v=4",
    "homepage": "https://githits.com",
    "category": "knowledge-research",
    "descriptionZh": "跨开源仓库检索公开代码、文档、元数据、已知漏洞、更新日志与使用示例。",
    "descriptionEn": "Searches public open-source code, documentation, metadata, security advisories, changelogs, and examples.",
    "keywords": [
      "开源代码搜索",
      "技术文档",
      "漏洞查询",
      "GitHits",
      "open source"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "githits",
      "mcp",
      "start"
    ],
    "inputs": []
  },
  {
    "id": "avatars",
    "title": "DiceBear",
    "publisher": "dicebear",
    "repo": "dicebear/api",
    "icon": "https://avatars.githubusercontent.com/u/7983162?s=96&v=4",
    "homepage": "https://www.dicebear.com/integrations/mcp/",
    "category": "media-vision",
    "descriptionZh": "基于随机种子生成个性化矢量头像，支持浏览 DiceBear 多种风格模板并获取头像 URL 或 SVG 源码。",
    "descriptionEn": "Generates deterministic avatars from seeds by browsing DiceBear styles and returning avatar URLs or SVGs.",
    "keywords": [
      "头像生成",
      "SVG矢量图",
      "DiceBear",
      "设计素材",
      "avatar"
    ],
    "transport": "streamable-http",
    "url": "https://api.dicebear.com/mcp",
    "inputs": []
  },
  {
    "id": "docker",
    "title": "docker",
    "publisher": "Dave-London",
    "repo": "Dave-London/Pare",
    "icon": "https://avatars.githubusercontent.com/u/126142871?s=96&v=4",
    "homepage": "https://github.com/Dave-London/Pare",
    "category": "developer-tools",
    "descriptionZh": "提供结构化的 Docker 常用操作（ps、images、logs、build 等），并以强类型 JSON 格式返回结果。",
    "descriptionEn": "Exposes structured Docker operations such as ps, images, logs, and build with typed JSON outputs.",
    "keywords": [
      "Docker",
      "容器管理",
      "镜像构建",
      "日志查看",
      "container"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@paretools/docker"
    ],
    "inputs": []
  },
  {
    "id": "quran-mcp",
    "title": "quran.ai",
    "publisher": "quran",
    "repo": "quran/quran-mcp",
    "icon": "https://avatars.githubusercontent.com/u/21640?s=96&v=4",
    "homepage": "https://quran.ai",
    "category": "knowledge-research",
    "descriptionZh": "quran.com 官方 MCP 服务器，提供《古兰经》经文、多语种译文、注释（Tafsir）、语法分析与交互阅读。",
    "descriptionEn": "Official quran.com MCP server offering Quranic text, translations, tafsir commentary, grammar analysis, and interactive reading.",
    "keywords": [
      "古兰经",
      "Quran",
      "经文注释",
      "宗教典籍",
      "tafsir"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.quran.ai/",
    "inputs": []
  },
  {
    "id": "obsidian-hybrid-search",
    "title": "Obsidian Hybrid Search",
    "publisher": "flowing-abyss",
    "repo": "flowing-abyss/obsidian-hybrid-search",
    "icon": "https://avatars.githubusercontent.com/u/98622217?s=96&v=4",
    "homepage": "https://github.com/flowing-abyss/obsidian-hybrid-search#readme",
    "category": "knowledge-research",
    "descriptionZh": "融合全文检索、模糊匹配、语义向量与知识图谱的多路混合检索引擎，用于高效搜索 Obsidian 笔记库。",
    "descriptionEn": "Searches Obsidian vaults by combining full-text, fuzzy, semantic vector, and link-graph retrieval.",
    "keywords": [
      "Obsidian",
      "笔记检索",
      "混合搜索",
      "知识库",
      "knowledge graph"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "obsidian-hybrid-search",
      "mcp"
    ],
    "inputs": [
      {
        "key": "OBSIDIAN_VAULT_PATH",
        "where": "env",
        "labelZh": "Obsidian 仓库路径",
        "labelEn": "Obsidian Vault Path",
        "descriptionZh": "填写需要建立索引与检索的本地 Obsidian Vault 绝对路径。",
        "descriptionEn": "Absolute path to the Obsidian vault you want to index and search.",
        "required": true
      },
      {
        "key": "OPENAI_API_KEY",
        "where": "env",
        "labelZh": "OpenAI API 密钥",
        "labelEn": "OpenAI API Key",
        "descriptionZh": "可选，填写兼容 OpenAI 接口的远程 Embedding 密钥；留空则使用本地嵌入模型。",
        "descriptionEn": "Optional API key for OpenAI-compatible remote embeddings; leave unset to use local embeddings.",
        "secret": true
      }
    ]
  },
  {
    "id": "tandem",
    "title": "Tandem Docs MCP",
    "publisher": "frumu-ai",
    "repo": "frumu-ai/tandem",
    "icon": "https://avatars.githubusercontent.com/u/199770472?s=96&v=4",
    "homepage": "https://tandem.ac/docs-mcp",
    "category": "knowledge-research",
    "descriptionZh": "Tandem 官方远程文档服务，提供安装指南、SDK 文档、工作流说明及 Agent 配置帮助。",
    "descriptionEn": "Remote MCP server providing Tandem documentation, installation guides, SDKs, workflows, and agent setup assistance.",
    "keywords": [
      "Tandem",
      "官方文档",
      "SDK指南",
      "配置帮助",
      "docs"
    ],
    "transport": "streamable-http",
    "url": "https://tandem.ac/mcp",
    "inputs": []
  },
  {
    "id": "dexpaprika",
    "title": "DexPaprika",
    "publisher": "coinpaprika",
    "repo": "coinpaprika/dexpaprika-mcp",
    "icon": "https://avatars.githubusercontent.com/u/38780303?s=96&v=4",
    "homepage": "https://docs.dexpaprika.com/ai-integration/hosted-mcp-server",
    "category": "knowledge-research",
    "descriptionZh": "提供去中心化交易所（DEX）与链上行情数据，涵盖流动性池、代币价格、兑换记录及交易量查询。",
    "descriptionEn": "Streams DEX and on-chain market analytics including liquidity pools, token prices, swaps, and trading volume.",
    "keywords": [
      "DEX数据",
      "链上行情",
      "流动性池",
      "DeFi",
      "DexPaprika"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.dexpaprika.com/streamable-http",
    "inputs": []
  },
  {
    "id": "caldav",
    "title": "CalDAV calendars",
    "publisher": "langmail",
    "repo": "langmail/caldav-mcp",
    "icon": "https://avatars.githubusercontent.com/u/262881383?s=96&v=4",
    "homepage": "https://langmail.me/?ref=caldav-mcp",
    "category": "integrations-sharing",
    "descriptionZh": "接入标准 CalDAV 日历服务，让 AI Agent 读取与查看个人日程事件及待办任务。",
    "descriptionEn": "Connects AI agents to CalDAV servers to read and manage calendar events and tasks.",
    "keywords": [
      "日历同步",
      "CalDAV",
      "日程管理",
      "待办事项",
      "calendar"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "caldav-mcp"
    ],
    "inputs": [
      {
        "key": "CALDAV_BASE_URL",
        "where": "env",
        "labelZh": "CalDAV 服务地址",
        "labelEn": "CalDAV Base URL",
        "descriptionZh": "填写 CalDAV 服务器的基础 URL，例如 https://caldav.example.com。",
        "descriptionEn": "Base URL of your CalDAV server (e.g., https://caldav.example.com).",
        "required": true
      },
      {
        "key": "CALDAV_USERNAME",
        "where": "env",
        "labelZh": "CalDAV 用户名",
        "labelEn": "CalDAV Username",
        "descriptionZh": "填写用于 CalDAV 身份验证的账号用户名。",
        "descriptionEn": "Username for CalDAV authentication.",
        "required": true
      },
      {
        "key": "CALDAV_PASSWORD",
        "where": "env",
        "labelZh": "CalDAV 密码",
        "labelEn": "CalDAV Password",
        "descriptionZh": "填写对应的 CalDAV 登录密码或应用专用密码。",
        "descriptionEn": "Password or app-specific password for CalDAV authentication.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "apple-rag-mcp",
    "title": "Apple RAG MCP",
    "publisher": "BingoWon",
    "repo": "BingoWon/apple-rag-mcp",
    "icon": "https://avatars.githubusercontent.com/u/18252758?s=96&v=4",
    "homepage": "https://github.com/BingoWon/apple-rag-mcp",
    "category": "knowledge-research",
    "descriptionZh": "基于 RAG 与相关性排序检索苹果官方开发文档与 WWDC 视频资料，支持浏览专题与读取文档详情。",
    "descriptionEn": "Searches Apple developer documentation and WWDC sessions using RAG retrieval and relevance ranking.",
    "keywords": [
      "苹果开发",
      "WWDC",
      "Apple文档",
      "Swift",
      "RAG检索"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.apple-rag.com",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "身份认证请求头",
        "labelEn": "Authorization Header",
        "descriptionZh": "可选，如需账号权限请填写 Bearer 后加空格和 MCP 令牌；留空则以匿名方式访问。",
        "descriptionEn": "Optional Bearer token header (`Bearer <token>`) for account access; omit for anonymous access.",
        "secret": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "codenib",
    "title": "CodeNib",
    "publisher": "sysevol-ai",
    "repo": "sysevol-ai/CodeNib",
    "icon": "https://avatars.githubusercontent.com/u/201842172?s=96&v=4",
    "homepage": "https://codenib.ai",
    "category": "developer-tools",
    "descriptionZh": "基于源码关联的 CodeGraph 代码图谱探索、排序检索与静态导航工具，助力 AI 理解复杂代码库。（需本机安装 uv）",
    "descriptionEn": "Provides source-linked CodeGraph exploration, ranked search, and static code navigation for coding agents.",
    "keywords": [
      "代码图谱",
      "静态分析",
      "代码导航",
      "CodeNib",
      "CodeGraph"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "--with",
      "codenib[graph,mcp]==0.2.6",
      "codenib",
      "mcp"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "arg1",
        "where": "arg",
        "labelZh": "代码仓库路径",
        "labelEn": "Repository Path",
        "descriptionZh": "填写已使用 CodeNib 建立索引的本地代码仓库路径。",
        "descriptionEn": "Path to the repository checkout previously indexed with CodeNib.",
        "required": true
      }
    ]
  },
  {
    "id": "atlassian-dc-mcp-confluence",
    "title": "atlassian-dc-mcp-confluence",
    "publisher": "b1ff",
    "repo": "b1ff/atlassian-dc-mcp",
    "icon": "https://avatars.githubusercontent.com/u/1667469?s=96&v=4",
    "homepage": "https://github.com/b1ff/atlassian-dc-mcp",
    "category": "integrations-sharing",
    "descriptionZh": "连接私有部署的 Atlassian Confluence Data Center，支持检索、读取与管理企业知识库页面内容。",
    "descriptionEn": "Integrates with self-hosted Atlassian Confluence Data Center to read, search, and manage wiki content.",
    "keywords": [
      "Confluence",
      "企业知识库",
      "Wiki",
      "Atlassian",
      "团队协作"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@atlassian-dc-mcp/confluence"
    ],
    "inputs": [
      {
        "key": "CONFLUENCE_API_TOKEN",
        "where": "env",
        "labelZh": "Confluence API 令牌",
        "labelEn": "Confluence API Token",
        "descriptionZh": "填写 Confluence 个人访问令牌或 API Token；若已通过配置文件环境变量指定则可留空。",
        "descriptionEn": "Confluence Personal Access Token or API token (optional if configured via ATLASSIAN_DC_MCP_CONFIG_FILE).",
        "secret": true
      }
    ]
  },
  {
    "id": "godot-mcp-runtime",
    "title": "Godot MCP Runtime",
    "publisher": "Erodenn",
    "repo": "Erodenn/godot-mcp-runtime",
    "icon": "https://avatars.githubusercontent.com/u/90123623?s=96&v=4",
    "homepage": "https://github.com/Erodenn/godot-mcp-runtime",
    "category": "developer-tools",
    "descriptionZh": "免插件支持 Godot 4.5 及以上版本的 MCP 服务器，让 Agent 直接编辑场景、运行游戏并执行试玩测试。",
    "descriptionEn": "A zero-addon MCP server for Godot 4.5+ enabling agents to edit, run, and playtest games directly.",
    "keywords": [
      "Godot",
      "游戏开发",
      "运行时控制",
      "自动试玩",
      "Godot 4.5"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "godot-mcp-runtime"
    ],
    "inputs": []
  },
  {
    "id": "godot-mcp-enhanced",
    "title": "godot-mcp-enhanced",
    "publisher": "wgt19861219",
    "repo": "wgt19861219/godot-mcp-enhanced",
    "icon": "https://avatars.githubusercontent.com/u/10040355?s=96&v=4",
    "homepage": "https://github.com/wgt19861219/godot-mcp-enhanced",
    "category": "developer-tools",
    "descriptionZh": "增强型 Godot 4.5-4.7 MCP 工具集，集成无头/编辑器双模式桥接、安全 GDScript 沙盒与闭环 AI 游戏开发能力。",
    "descriptionEn": "Enhanced Godot 4.5–4.7 MCP server combining headless/editor bridging with a secure GDScript sandbox for closed-loop AI development.",
    "keywords": [
      "Godot",
      "GDScript",
      "游戏引擎",
      "AI开发",
      "sandbox"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "godot-mcp-enhanced"
    ],
    "inputs": []
  },
  {
    "id": "runx",
    "title": "runx",
    "publisher": "runxhq",
    "repo": "runxhq/runx",
    "icon": "https://avatars.githubusercontent.com/u/278566904?s=96&v=4",
    "homepage": "https://runx.ai",
    "category": "agents-workflows",
    "descriptionZh": "受控的 Agent 技能运行平台，支持在正式执行前检索技能目录并审查技能定义与权限。",
    "descriptionEn": "A governed runtime for agent skills where agents can search the skill catalog and inspect skills before execution.",
    "keywords": [
      "Agent技能",
      "受控运行时",
      "技能市场",
      "runx",
      "skills"
    ],
    "transport": "streamable-http",
    "url": "https://api.runx.ai/mcp",
    "inputs": []
  },
  {
    "id": "figma-mcp-rust",
    "title": "figma-mcp-rust",
    "publisher": "alvinindra",
    "repo": "alvinindra/figma-mcp-rust",
    "icon": "https://avatars.githubusercontent.com/u/30944414?s=96&v=4",
    "homepage": "https://github.com/alvinindra/figma-mcp-rust",
    "category": "media-vision",
    "descriptionZh": "使用 Rust 编写的 Figma MCP 服务器，通过插件直连方式提供 73 项设计操作工具，无需 API Token 且无速率限制。",
    "descriptionEn": "A Rust-based Figma MCP server using a plugin bridge to expose 73 design tools with no API token or rate limits.",
    "keywords": [
      "Figma",
      "UI设计",
      "原型图",
      "设计稿转代码",
      "design"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@alvinindra/figma-mcp-rust"
    ],
    "inputs": []
  },
  {
    "id": "codescene",
    "title": "codescene-mcp-server",
    "publisher": "codescene-oss",
    "repo": "codescene-oss/codehealth-mcp",
    "icon": "https://avatars.githubusercontent.com/u/125971010?s=96&v=4",
    "homepage": "https://github.com/codescene-oss/codehealth-mcp",
    "category": "developer-tools",
    "descriptionZh": "提供 CodeScene Code Health 代码健康度分析工具，帮助识别技术债、复杂热点与重构优先级。",
    "descriptionEn": "Provides CodeScene Code Health analysis tools to evaluate code quality, hotspots, and technical debt.",
    "keywords": [
      "代码质量",
      "技术债",
      "静态评估",
      "CodeScene",
      "code health"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@codescene/codehealth-mcp"
    ],
    "inputs": []
  },
  {
    "id": "airtable-2",
    "title": "airtable-mcp",
    "publisher": "rashidazarang",
    "repo": "rashidazarang/airtable-mcp",
    "icon": "https://avatars.githubusercontent.com/u/76001184?s=96&v=4",
    "homepage": "https://www.airtablemcp.com/",
    "category": "integrations-sharing",
    "descriptionZh": "本地运行的 Airtable MCP 服务器，支持记录读写与 Upsert、表结构与评论管理，并提供表白名单与 PII 脱敏保护。",
    "descriptionEn": "Runs locally to manage Airtable records, schemas, comments, and upserts with base/table allow-lists and PII masking.",
    "keywords": [
      "Airtable",
      "多维表格",
      "数据表",
      "隐私脱敏",
      "database"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@rashidazarang/airtable-mcp"
    ],
    "inputs": [
      {
        "key": "AIRTABLE_TOKEN",
        "where": "env",
        "labelZh": "Airtable 访问令牌",
        "labelEn": "Airtable Personal Access Token",
        "descriptionZh": "填写在 airtable.com/create/tokens 创建的个人访问令牌（需授予记录、评论、表结构读写及邮箱读取权限）。",
        "descriptionEn": "Airtable personal access token from https://airtable.com/create/tokens with records, comments, schema, and user email scopes.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "notebooklm-mcp-secure",
    "title": "notebooklm-mcp-secure",
    "publisher": "Pantheon-Security",
    "repo": "Pantheon-Security/notebooklm-mcp-secure",
    "icon": "https://avatars.githubusercontent.com/u/244360889?s=96&v=4",
    "homepage": "https://github.com/Pantheon-Security/notebooklm-mcp-secure",
    "category": "knowledge-research",
    "descriptionZh": "经过安全加固的 NotebookLM MCP 服务器，采用后量子加密保障笔记与资料交互安全。",
    "descriptionEn": "A security-hardened NotebookLM MCP server protected with post-quantum encryption.",
    "keywords": [
      "NotebookLM",
      "知识笔记",
      "安全加密",
      "AI笔记本",
      "research"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@pan-sec/notebooklm-mcp"
    ],
    "inputs": []
  },
  {
    "id": "execbro",
    "title": "ExecBro",
    "publisher": "igorzheludkov",
    "repo": "igorzheludkov/execbro",
    "icon": "https://avatars.githubusercontent.com/u/103588788?s=96&v=4",
    "homepage": "https://execbro.com",
    "category": "developer-tools",
    "descriptionZh": "让 AI Agent 直接检测运行中的 React Native 应用状态与日志，弥补静态读代码的盲区。",
    "descriptionEn": "Allows AI agents to inspect live running React Native apps and catch runtime issues missed by static code reading.",
    "keywords": [
      "React Native",
      "移动端调试",
      "运行时检查",
      "ExecBro",
      "debugging"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "execbro"
    ],
    "inputs": []
  },
  {
    "id": "synap",
    "title": "Synap Memory",
    "publisher": "maximem-ai",
    "repo": "maximem-ai/maximem_synap_sdk",
    "icon": "https://avatars.githubusercontent.com/u/218974558?s=96&v=4",
    "homepage": "https://www.maximem.ai/docs",
    "category": "agents-workflows",
    "descriptionZh": "面向 AI Agent 的云端持久化记忆服务，支持通过 MCP 记录并跨会话召回对话上下文。",
    "descriptionEn": "Provides persistent cloud memory for AI agents to log and recall conversation context across sessions.",
    "keywords": [
      "Agent记忆",
      "上下文召回",
      "持久化存储",
      "Synap",
      "memory"
    ],
    "transport": "streamable-http",
    "url": "https://synap-mcp.maximem.ai/mcp",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "Bearer 认证令牌",
        "labelEn": "Authorization Header",
        "descriptionZh": "填写在 synap.maximem.ai 获取的 Synap API 密钥，格式如 Bearer synap_...。",
        "descriptionEn": "Synap API key formatted as a Bearer token (e.g., 'Bearer synap_...') from https://synap.maximem.ai.",
        "secret": true,
        "required": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "youtube-for-ai-agents",
    "title": "YouTube for AI Agents",
    "publisher": "JCodesMore",
    "repo": "JCodesMore/youtube-for-ai-agents",
    "icon": "https://avatars.githubusercontent.com/u/182581310?s=96&v=4",
    "homepage": "https://github.com/JCodesMore/youtube-for-ai-agents",
    "category": "media-vision",
    "descriptionZh": "免 API 密钥即可搜索 YouTube 视频、提取字幕文本、截取视频帧、阅读评论并进行视频片段剪辑。",
    "descriptionEn": "Searches YouTube, extracts transcripts, inspects video frames, reads comments, and clips videos without requiring an API key.",
    "keywords": [
      "YouTube",
      "视频字幕",
      "视频剪辑",
      "抽帧分析",
      "transcript"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@jcodesmore/youtube-for-ai-agents"
    ],
    "inputs": []
  },
  {
    "id": "vercel",
    "title": "vercel",
    "publisher": "pulsemcp",
    "repo": "pulsemcp/mcp-servers",
    "icon": "https://avatars.githubusercontent.com/u/207101391?s=96&v=4",
    "homepage": "https://github.com/pulsemcp/mcp-servers",
    "category": "developer-tools",
    "descriptionZh": "管理 Vercel 云平台部署流程，并实时查看构建日志与运行时应用日志。",
    "descriptionEn": "Manages Vercel deployments and inspects build and runtime application logs directly from MCP clients.",
    "keywords": [
      "Vercel",
      "云部署",
      "构建日志",
      "前端托管",
      "deployment"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "vercel-platform-mcp-server"
    ],
    "inputs": [
      {
        "key": "VERCEL_TOKEN",
        "where": "env",
        "labelZh": "Vercel API 令牌",
        "labelEn": "Vercel API Token",
        "descriptionZh": "填写用于身份验证的 Vercel 个人或团队 API Token。",
        "descriptionEn": "Vercel API token used for authentication.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "telegram",
    "title": "Chatroost — unofficial Telegram MCP server",
    "publisher": "mcp-telegram",
    "repo": "mcp-telegram/mcp-telegram",
    "icon": "https://avatars.githubusercontent.com/u/277640428?s=96&v=4",
    "homepage": "https://mcp-telegram.com",
    "category": "integrations-sharing",
    "descriptionZh": "非官方 Telegram MCP 服务器，允许 AI 在个人账号中读取、搜索、回复消息并添加表情回应。",
    "descriptionEn": "An unofficial Telegram MCP server for reading, searching, replying, and reacting to messages in your personal account.",
    "keywords": [
      "Telegram",
      "即时通讯",
      "消息管理",
      "Chatroost",
      "messaging"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@overpod/mcp-telegram"
    ],
    "inputs": [
      {
        "key": "TELEGRAM_API_ID",
        "where": "env",
        "labelZh": "Telegram 应用 API ID",
        "labelEn": "Telegram API ID",
        "descriptionZh": "填写在 https://my.telegram.org/apps 申请的 Telegram API ID。",
        "descriptionEn": "Your Telegram API ID obtained from https://my.telegram.org/apps.",
        "secret": true,
        "required": true
      },
      {
        "key": "TELEGRAM_API_HASH",
        "where": "env",
        "labelZh": "Telegram 应用 API Hash",
        "labelEn": "Telegram API Hash",
        "descriptionZh": "填写在 https://my.telegram.org/apps 获取的 Telegram API Hash。",
        "descriptionEn": "Your Telegram API hash obtained from https://my.telegram.org/apps.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "android",
    "title": "android",
    "publisher": "martingeidobler",
    "repo": "martingeidobler/android-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/77100219?s=96&v=4",
    "homepage": "https://github.com/martingeidobler/android-mcp-server",
    "category": "developer-tools",
    "descriptionZh": "通过 ADB 控制 Android 真机或模拟器，支持屏幕截图、UI 自动化操作以及 logcat 日志采集。",
    "descriptionEn": "Controls Android devices and emulators via ADB for screenshots, UI automation, and logcat inspection.",
    "keywords": [
      "Android",
      "ADB调试",
      "UI自动化",
      "Logcat",
      "移动端测试"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "android-mcp-server"
    ],
    "inputs": []
  },
  {
    "id": "agentlint",
    "title": "AgentLint",
    "publisher": "0xmariowu",
    "repo": "0xmariowu/AgentLint",
    "icon": "https://avatars.githubusercontent.com/u/130952152?s=96&v=4",
    "homepage": "https://www.agentlint.app",
    "category": "developer-tools",
    "descriptionZh": "审计 GitHub 仓库并对 CLAUDE.md、AGENTS.md 及 Cursor 配置文件执行 58 项 AI 工程规范检查。",
    "descriptionEn": "Audits GitHub repositories and lints CLAUDE.md, AGENTS.md, and Cursor configurations against 58 AI-harness checks.",
    "keywords": [
      "规则检查",
      "CLAUDE.md",
      "AGENTS.md",
      "Cursor配置",
      "AgentLint"
    ],
    "transport": "streamable-http",
    "url": "https://agentlint-badge.autosearch-dev.workers.dev/mcp",
    "inputs": []
  },
  {
    "id": "browser",
    "title": "Agent360 Browser MCP",
    "publisher": "agent360dev",
    "repo": "agent360dev/browser-mcp",
    "icon": "https://avatars.githubusercontent.com/u/219417711?s=96&v=4",
    "homepage": "https://browsermcp.dev",
    "category": "web-browser",
    "descriptionZh": "配合配套浏览器扩展，提供 41 项工具让本地 MCP 客户端直接驱动已登录状态的 Chrome 浏览器。",
    "descriptionEn": "Drives your logged-in Chrome browser from local MCP clients using 41 automation tools alongside a companion extension.",
    "keywords": [
      "Chrome控制",
      "浏览器自动化",
      "登录态操作",
      "Agent360",
      "browser"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@agent360/browser-mcp"
    ],
    "inputs": []
  },
  {
    "id": "memory-2",
    "title": "Cairn.ink Memory",
    "publisher": "Cairn-ink",
    "repo": "Cairn-ink/cairn-memory",
    "icon": "https://avatars.githubusercontent.com/u/285041350?s=96&v=4",
    "homepage": "https://cairn.ink",
    "category": "agents-workflows",
    "descriptionZh": "为 AI Agent 提供支持跨会话检索的持久化记忆能力，并为每条记忆附带可溯源的来源凭据（Source Receipt）。",
    "descriptionEn": "Delivers cross-session memory for AI agents with a verifiable Source Receipt attached to every stored memory.",
    "keywords": [
      "跨会话记忆",
      "记忆溯源",
      "Agent记忆",
      "Cairn.ink",
      "memory"
    ],
    "transport": "streamable-http",
    "url": "https://cairn.ink/api/mcp",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "个人访问令牌",
        "labelEn": "Personal Access Token",
        "descriptionZh": "可选，填写来自 cairn.ink/settings/tokens 的 Bearer 令牌；支持 OAuth 自动发现的客户端可留空。",
        "descriptionEn": "Optional `Bearer <token>` header from cairn.ink/settings/tokens; OAuth-capable clients can omit it.",
        "secret": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "stockbit",
    "title": "Stockbit MCP",
    "publisher": "INo-xious",
    "repo": "INo-xious/stockbit-mcp",
    "icon": "https://avatars.githubusercontent.com/u/173163916?s=96&v=4",
    "homepage": "https://github.com/INo-xious/stockbit-mcp#readme",
    "category": "knowledge-research",
    "descriptionZh": "接入个人 Stockbit 账户查询印度尼西亚证券交易所（IDX）实时报价、主力资金动向与 K 线图表（非官方）。",
    "descriptionEn": "Unofficial integration for accessing Indonesian Exchange (IDX) quotes, bandarmology, and charts via your Stockbit account.",
    "keywords": [
      "印尼股市",
      "IDX",
      "Stockbit",
      "行情图表",
      "金融研究"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "stockbit-mcp"
    ],
    "inputs": []
  },
  {
    "id": "reverie",
    "title": "Reverie",
    "publisher": "knowall-ai",
    "repo": "knowall-ai/mcp-reverie",
    "icon": "https://avatars.githubusercontent.com/u/50064085?s=96&v=4",
    "homepage": "https://github.com/knowall-ai/mcp-reverie#readme",
    "category": "agents-workflows",
    "descriptionZh": "基于 Neo4j 知识图谱的 AI Agent 记忆引擎，结合混合检索与记忆整理机制实现长期知识关联。",
    "descriptionEn": "A Neo4j knowledge-graph memory system for AI agents featuring hybrid search and background memory consolidation.",
    "keywords": [
      "知识图谱",
      "Neo4j",
      "Agent记忆",
      "混合检索",
      "Reverie"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@knowall-ai/reverie"
    ],
    "inputs": [
      {
        "key": "NEO4J_URI",
        "where": "env",
        "labelZh": "Neo4j 连接 URI",
        "labelEn": "Neo4j Bolt URI",
        "descriptionZh": "填写 Neo4j 5 数据库的 Bolt 连接地址，例如 bolt://localhost:7687。",
        "descriptionEn": "Bolt URI of your Neo4j 5 database (e.g., bolt://localhost:7687).",
        "required": true
      },
      {
        "key": "NEO4J_USERNAME",
        "where": "env",
        "labelZh": "Neo4j 用户名",
        "labelEn": "Neo4j Username",
        "descriptionZh": "填写用于登录 Neo4j 数据库的用户名。",
        "descriptionEn": "Username for connecting to Neo4j.",
        "required": true
      },
      {
        "key": "NEO4J_PASSWORD",
        "where": "env",
        "labelZh": "Neo4j 密码",
        "labelEn": "Neo4j Password",
        "descriptionZh": "填写对应的 Neo4j 数据库密码。",
        "descriptionEn": "Password for your Neo4j user.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "linkedin",
    "title": "gtm-api: LinkedIn MCP Server",
    "publisher": "gtm-api",
    "repo": "gtm-api/linkedin-mcp",
    "icon": "https://avatars.githubusercontent.com/u/309716344?s=96&v=4",
    "homepage": "https://gtm-api.com/linkedin-mcp-server/",
    "category": "integrations-sharing",
    "descriptionZh": "托管式 LinkedIn MCP 服务器，支持在本人授权账号下开展人脉检索、建立连接、发送私信与客户信息补全。",
    "descriptionEn": "A managed LinkedIn MCP server for searching, connecting, messaging, and enriching profiles on accounts you own.",
    "keywords": [
      "LinkedIn",
      "领英",
      "商业拓展",
      "人脉管理",
      "CRM"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@gtm-api/linkedin-mcp"
    ],
    "inputs": []
  },
  {
    "id": "funplay-godot",
    "title": "Funplay Godot MCP",
    "publisher": "FunplayAI",
    "repo": "FunplayAI/funplay-godot-mcp",
    "icon": "https://avatars.githubusercontent.com/u/274467746?s=96&v=4",
    "homepage": "https://github.com/FunplayAI/funplay-godot-mcp",
    "category": "developer-tools",
    "descriptionZh": "为本地 Godot 编辑器插件提供 stdio 通信桥接，方便 AI 客户端直接操控 Godot 游戏项目。",
    "descriptionEn": "Provides a stdio bridge to the local FunplayAI Godot Editor MCP server.",
    "keywords": [
      "Godot",
      "游戏编辑器",
      "stdio桥接",
      "Funplay",
      "game dev"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "funplay-godot-mcp"
    ],
    "inputs": [
      {
        "key": "FUNPLAY_GODOT_MCP_TOKEN",
        "where": "env",
        "labelZh": "Funplay Godot 令牌",
        "labelEn": "Funplay Godot Token",
        "descriptionZh": "填写从 Funplay MCP 面板或 user://funplay_mcp_settings.cfg 中获取的本地认证令牌。",
        "descriptionEn": "Local auth token from the Funplay MCP dock or user://funplay_mcp_settings.cfg.",
        "secret": true,
        "required": true
      },
      {
        "key": "GODOT_MCP_TOKEN",
        "where": "env",
        "labelZh": "兼容备用令牌",
        "labelEn": "Fallback Godot Token",
        "descriptionZh": "可选，当未设置 FUNPLAY_GODOT_MCP_TOKEN 时使用的兼容令牌变量。",
        "descriptionEn": "Optional compatibility token used if FUNPLAY_GODOT_MCP_TOKEN is unset.",
        "secret": true
      }
    ]
  },
  {
    "id": "xcodemcp",
    "title": "xcodemcp",
    "publisher": "lapfelix",
    "repo": "lapfelix/XcodeMCP",
    "icon": "https://avatars.githubusercontent.com/u/4634735?s=96&v=4",
    "homepage": "https://github.com/lapfelix/XcodeMCP",
    "category": "developer-tools",
    "descriptionZh": "通过 JXA 直接控制苹果 Xcode 执行编译、测试与调试操作，并集成 XCLogParser 解析构建日志。",
    "descriptionEn": "Controls Xcode via JXA for builds, tests, and debugging with built-in XCLogParser log analysis.",
    "keywords": [
      "Xcode",
      "iOS开发",
      "macOS开发",
      "XCLogParser",
      "编译调试"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "xcodemcp"
    ],
    "inputs": []
  },
  {
    "id": "gitlab-2",
    "title": "GitLab MCP Server",
    "publisher": "jmrplens",
    "repo": "jmrplens/gitlab-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/28966312?s=96&v=4",
    "homepage": "https://docs.jmrp.io/gitlab-mcp-server/",
    "category": "developer-tools",
    "descriptionZh": "基于 Go 构建的 GitLab MCP 服务器，仅用 2 个动态工具即可覆盖社区版约 879 项乃至旗舰版 1,106 项操作。",
    "descriptionEn": "A Go-based GitLab MCP server using 2 dynamic tools to reach ~879 actions on Free/CE and up to ~1,106 on Ultimate.",
    "keywords": [
      "GitLab",
      "代码托管",
      "DevOps",
      "CI/CD",
      "合并请求"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.jmrp.io/gitlab",
    "inputs": [
      {
        "key": "Authorization",
        "where": "header",
        "labelZh": "OAuth 或个人令牌",
        "labelEn": "Authorization Header",
        "descriptionZh": "可选，支持 OAuth 的客户端无需填写；其他客户端可发送 Bearer glpat-... 格式的 GitLab 个人访问令牌。",
        "descriptionEn": "Optional `Bearer glpat-...` GitLab personal access token for clients without OAuth auto-discovery.",
        "secret": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "home-assistant-2",
    "title": "home-assistant-mcp",
    "publisher": "Coolver",
    "repo": "Coolver/home-assistant-mcp",
    "icon": "https://avatars.githubusercontent.com/u/86394701?s=96&v=4",
    "homepage": "https://github.com/Coolver/home-assistant-mcp",
    "category": "utilities",
    "descriptionZh": "直接在 IDE 中通过 AI 编写与调整 Home Assistant 自动化规则、仪表盘、主题与配置。",
    "descriptionEn": "Lets you configure Home Assistant automations, dashboards, themes, and YAML setups directly from your IDE.",
    "keywords": [
      "Home Assistant",
      "智能家居",
      "自动化规则",
      "仪表盘",
      "IoT"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@coolver/home-assistant-mcp"
    ],
    "inputs": [
      {
        "key": "HA_AGENT_URL",
        "where": "env",
        "labelZh": "HA Agent 服务地址",
        "labelEn": "HA Agent URL",
        "descriptionZh": "填写安装 Home Assistant Vibecode Agent 加载项后生成的访问地址。",
        "descriptionEn": "URL generated after installing the Home Assistant Vibecode Agent add-on.",
        "required": true
      },
      {
        "key": "HA_AGENT_KEY",
        "where": "env",
        "labelZh": "HA Agent 访问密钥",
        "labelEn": "HA Agent Access Key",
        "descriptionZh": "填写安装 Home Assistant Vibecode Agent 加载项后生成的访问密钥。",
        "descriptionEn": "Access key generated by the Home Assistant Vibecode Agent add-on.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "kdan-pdf",
    "title": "KDAN PDF",
    "publisher": "KDAN-PDF",
    "repo": "KDAN-PDF/KDAN-PDF-MCP",
    "icon": "https://avatars.githubusercontent.com/u/280314005?s=96&v=4",
    "homepage": "https://pdf-reader.kdandoc.com/products/mcp/claude",
    "category": "utilities",
    "descriptionZh": "在线上传、编辑、压缩、加密保护、敏感信息涂黑（Redact）及比对 PDF 文档内容。",
    "descriptionEn": "Uploads, edits, compresses, password-protects, redacts, and compares PDF documents via KDAN PDF.",
    "keywords": [
      "PDF编辑",
      "PDF压缩",
      "文档加密",
      "文档比对",
      "KDAN PDF"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.kdandoc.com/mcp",
    "inputs": []
  },
  {
    "id": "autosearch",
    "title": "AutoSearch",
    "publisher": "0xmariowu",
    "repo": "0xmariowu/Autosearch",
    "icon": "https://avatars.githubusercontent.com/u/130952152?s=96&v=4",
    "homepage": "https://www.autosearch.dev",
    "category": "web-browser",
    "descriptionZh": "无需 API 密钥的开放网页搜索 MCP，内置 40 路数据源推荐（含 15 个中文信源）及客户端配置生成器。",
    "descriptionEn": "A zero-key open-web search MCP featuring a 40-channel recommender (15 Chinese sources) and host config builder.",
    "keywords": [
      "网页搜索",
      "中文信源",
      "免密钥检索",
      "AutoSearch",
      "web search"
    ],
    "transport": "streamable-http",
    "url": "https://autosearch-mcp.autosearch-dev.workers.dev/mcp",
    "inputs": []
  },
  {
    "id": "bilibili",
    "title": "Bilibili MCP Server",
    "publisher": "XZXZZX-Ai",
    "repo": "XZXZZX-Ai/bilibili-mcp",
    "icon": "https://avatars.githubusercontent.com/u/233685830?s=96&v=4",
    "homepage": "https://github.com/XZXZZX-Ai/bilibili-mcp",
    "category": "media-vision",
    "descriptionZh": "哔哩哔哩（B站）视频工具，支持获取视频元数据、字幕与文稿提取以及弹幕评论摘要分析。",
    "descriptionEn": "Fetches Bilibili video metadata, transcripts, and subtitles, and summarizes viewer comments.",
    "keywords": [
      "B站",
      "Bilibili",
      "视频字幕",
      "评论总结",
      "视频解析"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@xzxzzx/bilibili-mcp"
    ],
    "inputs": []
  },
  {
    "id": "easy-notion",
    "title": "easy-notion",
    "publisher": "Grey-Iris",
    "repo": "Grey-Iris/easy-notion-mcp",
    "icon": "https://avatars.githubusercontent.com/u/254561046?s=96&v=4",
    "homepage": "https://github.com/Grey-Iris/easy-notion-mcp",
    "category": "integrations-sharing",
    "descriptionZh": "以 Markdown 优先设计的 Notion MCP 服务器，提供 43 个工具，响应 Token 消耗较官方版降低约 6 至 7 倍。",
    "descriptionEn": "A Markdown-first Notion MCP server with 43 tools that uses ~6–7x fewer response tokens than the official server.",
    "keywords": [
      "Notion",
      "Markdown",
      "省Token",
      "知识库",
      "easy-notion"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "easy-notion-mcp"
    ],
    "inputs": [
      {
        "key": "NOTION_TOKEN",
        "where": "env",
        "labelZh": "Notion 集成令牌",
        "labelEn": "Notion Integration Token",
        "descriptionZh": "填写用于授权访问 Notion 页面的集成密钥。",
        "descriptionEn": "Your Notion integration token.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "mcpcap",
    "title": "mcpcap",
    "publisher": "mcpcap",
    "repo": "mcpcap/mcpcap",
    "icon": "https://avatars.githubusercontent.com/u/231431796?s=96&v=4",
    "homepage": "https://github.com/mcpcap/mcpcap",
    "category": "developer-tools",
    "descriptionZh": "用于解析和排查 PCAP 网络抓包文件的 MCP 服务器，帮助分析网络流量与协议异常。（需本机安装 uv）",
    "descriptionEn": "Analyzes PCAP network packet capture files for protocol inspection and troubleshooting.",
    "keywords": [
      "网络抓包",
      "PCAP分析",
      "流量排查",
      "Wireshark",
      "network"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "mcpcap"
    ],
    "startupTimeoutMs": 120000,
    "inputs": []
  },
  {
    "id": "tares",
    "title": "Tares",
    "publisher": "glassflow",
    "repo": "glassflow/tares",
    "icon": "https://avatars.githubusercontent.com/u/129907008?s=96&v=4",
    "homepage": "https://docs.glassflow.ai/tares",
    "category": "agents-workflows",
    "descriptionZh": "面向 Claude Code 与 Codex 的开源软件工厂，实现从需求规格说明到自动提交并合并主分支 PR 的全流程。（需本机安装 uv）",
    "descriptionEn": "An open-source software factory for Claude Code and Codex taking projects from specification to merged pull requests.",
    "keywords": [
      "软件工厂",
      "自动化研发",
      "PR合并",
      "Tares",
      "coding workflow"
    ],
    "transport": "stdio",
    "command": "uvx",
    "args": [
      "tares",
      "mcp",
      "--transport",
      "stdio"
    ],
    "startupTimeoutMs": 120000,
    "inputs": [
      {
        "key": "TARES_AUTH_TOKEN",
        "where": "env",
        "labelZh": "Tares 认证令牌",
        "labelEn": "Tares Auth Token",
        "descriptionZh": "可选，连接开启了身份认证的 Tares 实例时填写 Token 或 API 密钥；本地无认证实例请留空。",
        "descriptionEn": "Optional token or API key for auth-enabled Tares instances; leave blank for local unauthenticated setups.",
        "secret": true
      }
    ]
  },
  {
    "id": "fast-mcp-telegram",
    "title": "Fast MCP Telegram",
    "publisher": "leshchenko1979",
    "repo": "leshchenko1979/fast-mcp-telegram",
    "icon": "https://avatars.githubusercontent.com/u/60138889?s=96&v=4",
    "homepage": "https://github.com/leshchenko1979/fast-mcp-telegram",
    "category": "integrations-sharing",
    "descriptionZh": "基于 MTProto User API 的多租户 Telegram 网关，支持 HTTP 与 stdio 双模式及 8 项高效消息工具。",
    "descriptionEn": "A multi-tenant Telegram gateway using the MTProto User API with 8 tools over HTTP and stdio.",
    "keywords": [
      "Telegram",
      "MTProto",
      "多租户网关",
      "消息自动化",
      "chat"
    ],
    "transport": "streamable-http",
    "url": "https://tg-mcp.l1979.ru/v1/mcp",
    "inputs": []
  },
  {
    "id": "call-me",
    "title": "CallMeMCP: phone call and text notifications from your AI",
    "publisher": "radres",
    "repo": "radres/call-me",
    "icon": "https://avatars.githubusercontent.com/u/4159992?s=96&v=4",
    "homepage": "https://callmemcp.com/",
    "category": "integrations-sharing",
    "descriptionZh": "让 AI 主动向你的 iPhone 或 Android 手机发起语音来电与短信通知，并实时听取你的语音回复。",
    "descriptionEn": "Enables your AI to place phone calls and send text notifications to iPhone or Android and listen to your spoken reply.",
    "keywords": [
      "语音来电",
      "电话通知",
      "短信提醒",
      "CallMeMCP",
      "voice call"
    ],
    "transport": "streamable-http",
    "url": "https://callmemcp.com/mcp",
    "inputs": []
  },
  {
    "id": "mcp-server-3",
    "title": "Blockscout MCP",
    "publisher": "blockscout",
    "repo": "blockscout/mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/45625840?s=96&v=4",
    "homepage": "https://blockscout.com",
    "category": "knowledge-research",
    "descriptionZh": "Blockscout 区块链浏览器官方 MCP 服务，支持查询多链交易、地址余额、智能合约与链上事件。",
    "descriptionEn": "Official Blockscout MCP server for inspecting multi-chain transactions, addresses, smart contracts, and on-chain events.",
    "keywords": [
      "区块链浏览器",
      "Blockscout",
      "链上数据",
      "智能合约",
      "Web3"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.blockscout.com/mcp",
    "inputs": []
  },
  {
    "id": "discord-2",
    "title": "discord-mcp",
    "publisher": "PaSympa",
    "repo": "PaSympa/discord-mcp",
    "icon": "https://avatars.githubusercontent.com/u/74297796?s=96&v=4",
    "homepage": "https://pasympa.github.io/discord-mcp/",
    "category": "integrations-sharing",
    "descriptionZh": "在 Claude、Codex、Cursor 或 VS Code 中直接管理 Discord 消息收发、社区风控、身份组、论坛与活动。",
    "descriptionEn": "Manages Discord messages, moderation, roles, forums, and events directly from Claude, Codex, Cursor, or VS Code.",
    "keywords": [
      "Discord",
      "社区运营",
      "身份组管理",
      "论坛管理",
      "bot"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@pasympa/discord-mcp"
    ],
    "inputs": [
      {
        "key": "DISCORD_TOKEN",
        "where": "env",
        "labelZh": "Discord 机器人令牌",
        "labelEn": "Discord Bot Token",
        "descriptionZh": "填写用于操控 Discord 服务器的机器人 Token。",
        "descriptionEn": "Your Discord bot token.",
        "secret": true,
        "required": true
      },
      {
        "key": "DISCORD_MCP_HTTP_TOKEN",
        "where": "env",
        "labelZh": "HTTP 访问 Bearer 令牌",
        "labelEn": "HTTP Bearer Token",
        "descriptionZh": "可选，当传输模式设为 http 时必须填写；需为至少 32 位且与 DISCORD_TOKEN 不同的随机字符。",
        "descriptionEn": "Bearer token required when HTTP transport is enabled (at least 32 characters, distinct from DISCORD_TOKEN).",
        "secret": true
      }
    ]
  },
  {
    "id": "containerization-assist",
    "title": "Containerization Assist",
    "publisher": "Azure",
    "repo": "Azure/containerization-assist",
    "icon": "https://avatars.githubusercontent.com/u/6844498?s=96&v=4",
    "homepage": "https://github.com/Azure/containerization-assist#readme",
    "category": "developer-tools",
    "descriptionZh": "微软 Azure 开源的 TypeScript 容器化助手，利用 AI 辅助完成 Docker 镜像构建与 Kubernetes 部署工作流。",
    "descriptionEn": "A TypeScript MCP server from Azure supporting AI-assisted containerization workflows for Docker and Kubernetes.",
    "keywords": [
      "容器化",
      "Docker",
      "Kubernetes",
      "Azure",
      "DevOps"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "containerization-assist-mcp",
      "start"
    ],
    "inputs": []
  },
  {
    "id": "audio-file-mcp-app",
    "title": "Audio File MCP App",
    "publisher": "counterpoint-studio",
    "repo": "counterpoint-studio/audio-file-mcp-app",
    "icon": "https://avatars.githubusercontent.com/u/63708706?s=96&v=4",
    "homepage": "https://github.com/counterpoint-studio/audio-file-mcp-app",
    "category": "media-vision",
    "descriptionZh": "本地音频文件检视工具，支持音频播放控制、元数据读取、响度测量以及频谱图可视化。",
    "descriptionEn": "Inspects local audio files with playback controls, metadata extraction, loudness metering, and spectrogram views.",
    "keywords": [
      "音频分析",
      "响度检测",
      "频谱图",
      "音频元数据",
      "audio"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@counterpoint-studio/audio-file-mcp-app"
    ],
    "inputs": []
  },
  {
    "id": "parallel-browser",
    "title": "Parallel Browser MCP",
    "publisher": "etairl",
    "repo": "etairl/parallel-browser-mcp",
    "icon": "https://avatars.githubusercontent.com/u/9601971?s=96&v=4",
    "homepage": "https://github.com/etairl/parallel-browser-mcp",
    "category": "web-browser",
    "descriptionZh": "支持跨多家云端浏览器服务商并行执行大规模网页自动化任务的 MCP 服务器。",
    "descriptionEn": "Orchestrates parallel browser automation tasks across multiple cloud browser providers.",
    "keywords": [
      "并行浏览器",
      "云端浏览器",
      "网页自动化",
      "Browserbase",
      "scraping"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "parallel-browser-mcp"
    ],
    "inputs": [
      {
        "key": "BROWSERBASE_API_KEY",
        "where": "env",
        "labelZh": "Browserbase API 密钥",
        "labelEn": "Browserbase API Key",
        "descriptionZh": "可选，使用 Browserbase 云浏览器提供商时必填。",
        "descriptionEn": "Browserbase API key, required when using the Browserbase provider.",
        "secret": true
      },
      {
        "key": "ANCHOR_API_KEY",
        "where": "env",
        "labelZh": "Anchor Browser API 密钥",
        "labelEn": "Anchor Browser API Key",
        "descriptionZh": "可选，使用 Anchor Browser 提供商时必填。",
        "descriptionEn": "Anchor Browser API key, required when using the Anchor provider.",
        "secret": true
      },
      {
        "key": "CLOUDFLARE_API_TOKEN",
        "where": "env",
        "labelZh": "Cloudflare API 令牌",
        "labelEn": "Cloudflare API Token",
        "descriptionZh": "可选，使用 Cloudflare 浏览器渲染提供商时必填。",
        "descriptionEn": "Cloudflare API token, required when using the Cloudflare provider.",
        "secret": true
      }
    ]
  },
  {
    "id": "zigbee2mqtt",
    "title": "zigbee2mqtt-mcp",
    "publisher": "alexpfau",
    "repo": "alexpfau/zigbee2mqtt-mcp",
    "icon": "https://avatars.githubusercontent.com/u/77438832?s=96&v=4",
    "homepage": "https://github.com/alexpfau/zigbee2mqtt-mcp",
    "category": "utilities",
    "descriptionZh": "全面管理 Zigbee2MQTT 智能家居设备集群，涵盖健康检查、Mesh 网络诊断、OTA 升级、配对与设备控制。",
    "descriptionEn": "Administers Zigbee2MQTT deployments with health checks, mesh diagnostics, OTA updates, device pairing, and control.",
    "keywords": [
      "Zigbee2MQTT",
      "智能家居",
      "MQTT",
      "物联网诊断",
      "OTA升级"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "zigbee2mqtt-mcp"
    ],
    "inputs": [
      {
        "key": "Z2M_MQTT_URL",
        "where": "env",
        "labelZh": "MQTT 代理地址",
        "labelEn": "MQTT Broker URL",
        "descriptionZh": "填写 Zigbee2MQTT 连接的 MQTT Broker 地址（如 mqtt://192.168.1.10:1883），非前端 Web 端口。",
        "descriptionEn": "MQTT broker URL used by Zigbee2MQTT (e.g., mqtt://192.168.1.10:1883; supports mqtt, mqtts, ws, wss).",
        "secret": true,
        "required": true
      },
      {
        "key": "Z2M_MQTT_PASSWORD",
        "where": "env",
        "labelZh": "MQTT 代理密码",
        "labelEn": "MQTT Broker Password",
        "descriptionZh": "可选，当 MQTT Broker 开启认证时填写登录密码。",
        "descriptionEn": "Optional MQTT broker password if authentication is enabled.",
        "secret": true
      }
    ]
  },
  {
    "id": "better-notion",
    "title": "better-notion-mcp",
    "publisher": "n24q02m",
    "repo": "n24q02m/notion",
    "icon": "https://avatars.githubusercontent.com/u/135627235?s=96&v=4",
    "homepage": "https://github.com/n24q02m/notion",
    "category": "integrations-sharing",
    "descriptionZh": "以 Markdown 优先的 Notion MCP 工具，支持单次调用高效操作页面、数据库、块与评论。",
    "descriptionEn": "Markdown-first Notion integration enabling single-call operations on pages, databases, blocks, and comments.",
    "keywords": [
      "Notion",
      "Markdown",
      "笔记同步",
      "知识库",
      "better-notion"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@n24q02m/notion"
    ],
    "inputs": [
      {
        "key": "NOTION_TOKEN",
        "where": "env",
        "labelZh": "Notion 集成令牌",
        "labelEn": "Notion Integration Token",
        "descriptionZh": "填写在 notion.so/my-integrations 创建的 Notion 集成令牌。",
        "descriptionEn": "Notion integration token created at https://www.notion.so/my-integrations.",
        "secret": true,
        "required": true
      }
    ]
  },
  {
    "id": "solana-security",
    "title": "Solana Security Standard",
    "publisher": "Copenhagen0x",
    "repo": "Copenhagen0x/solana-security-standard",
    "icon": "https://avatars.githubusercontent.com/u/162831961?s=96&v=4",
    "homepage": "https://github.com/Copenhagen0x/solana-security-standard",
    "category": "developer-tools",
    "descriptionZh": "对照 Solana 安全标准自动扫描 Solana/Anchor 智能合约代码，并向 MCP 客户端提供安全规范规则库。",
    "descriptionEn": "Scans Solana and Anchor smart-contract code against the Solana Security Standard and serves the security ruleset.",
    "keywords": [
      "Solana",
      "智能合约审计",
      "Anchor安全",
      "代码扫描",
      "Web3安全"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@jelleo/solana-security-mcp"
    ],
    "inputs": []
  },
  {
    "id": "slack",
    "title": "Slack MCP Server",
    "publisher": "jtalk22",
    "repo": "jtalk22/slack-mcp-server",
    "icon": "https://avatars.githubusercontent.com/u/141901428?s=96&v=4",
    "homepage": "https://mcp.revasserlabs.com",
    "category": "integrations-sharing",
    "descriptionZh": "无需逐条爬楼即可快速汇总 Slack 未读消息、讨论串与搜索历史记录，支持浏览器会话或 OAuth 接入。",
    "descriptionEn": "Summarizes unread Slack messages, threads, and search results using browser-session credentials or hosted OAuth.",
    "keywords": [
      "Slack",
      "团队沟通",
      "未读汇总",
      "消息搜索",
      "chat"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@jtalk22/slack-mcp"
    ],
    "inputs": [
      {
        "key": "SLACK_TOKEN",
        "where": "env",
        "labelZh": "Slack 访问令牌",
        "labelEn": "Slack Token",
        "descriptionZh": "可选，填写浏览器会话中的 xoxc- 令牌或自建应用的 xoxp- 令牌（后者无需 Cookie）。",
        "descriptionEn": "Optional Slack xoxc- browser token or xoxp- app token (xoxp- tokens do not require a cookie).",
        "secret": true
      },
      {
        "key": "SLACK_COOKIE",
        "where": "env",
        "labelZh": "Slack 会话 Cookie",
        "labelEn": "Slack Session Cookie",
        "descriptionZh": "可选，使用 xoxc- 令牌时填写浏览器中的 xoxd- Cookie；若使用 xoxp- 令牌请留空。",
        "descriptionEn": "Optional Slack xoxd- cookie from a browser session; leave unset when using an xoxp- token.",
        "secret": true
      }
    ]
  },
  {
    "id": "codex-browser-bridge",
    "title": "codex-browser-bridge",
    "publisher": "DeliciousBuding",
    "repo": "DeliciousBuding/codex-browser-bridge",
    "icon": "https://avatars.githubusercontent.com/u/101502465?s=96&v=4",
    "homepage": "https://github.com/DeliciousBuding/codex-browser-bridge",
    "category": "web-browser",
    "descriptionZh": "轻量级 MCP 中继桥接器，直接连接本机已安装的 Codex 浏览器操作（Browser Use）与桌面操控（Computer Use）运行时。",
    "descriptionEn": "A thin MCP relay bridging clients to installed Codex Browser Use and Computer Use runtimes.",
    "keywords": [
      "浏览器桥接",
      "Computer Use",
      "Browser Use",
      "Codex",
      "桌面控制"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@delicious233/codex-browser-bridge",
      "--surface",
      "native-browser",
      "--mode",
      "mcp"
    ],
    "inputs": []
  },
  {
    "id": "airtable-user",
    "title": "Airtable User MCP",
    "publisher": "Automations-Project",
    "repo": "Automations-Project/VSCode-Airtable-Formula",
    "icon": "https://avatars.githubusercontent.com/u/151409235?s=96&v=4",
    "homepage": "https://github.com/Automations-Project/VSCode-Airtable-Formula/tree/main/packages/mcp-server",
    "category": "integrations-sharing",
    "descriptionZh": "全面管理 Airtable 数据底座，支持表结构调整、字段增删改、视图配置、公式校验及扩展管理。",
    "descriptionEn": "Manages Airtable bases with schema inspection, field CRUD, view management, formula validation, and extensions.",
    "keywords": [
      "Airtable",
      "公式校验",
      "表结构管理",
      "多维表格",
      "automation"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "airtable-user-mcp"
    ],
    "inputs": []
  },
  {
    "id": "aindf",
    "title": "AINDF",
    "publisher": "0design",
    "repo": "0design/ai-native-design-framework",
    "icon": "https://avatars.githubusercontent.com/u/284230990?s=96&v=4",
    "homepage": "https://github.com/0design/ai-native-design-framework",
    "category": "developer-tools",
    "descriptionZh": "面向 AINDF 设计系统构建产物的只读 MCP 服务器，用于查询设计规范组件并校验界面合规性。",
    "descriptionEn": "A read-only MCP server for inspecting AINDF design-system bundles and validating UI screens.",
    "keywords": [
      "设计系统",
      "界面校验",
      "前端规范",
      "AINDF",
      "design system"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@ai-native-design-framework/kit",
      "mcp"
    ],
    "inputs": [
      {
        "key": "arg1",
        "where": "arg",
        "labelZh": "AINDF 包路径",
        "labelEn": "AINDF Bundle Path",
        "descriptionZh": "填写通过 aindf bundle 命令生成的设计系统产物包路径。",
        "descriptionEn": "Path to the design system's AINDF bundle generated via `aindf bundle`.",
        "required": true
      }
    ]
  },
  {
    "id": "feishu-markdown",
    "title": "feishu-markdown-mcp",
    "publisher": "huandu",
    "repo": "huandu/feishu-markdown",
    "icon": "https://avatars.githubusercontent.com/u/239739?s=96&v=4",
    "homepage": "https://github.com/huandu/feishu-markdown",
    "category": "integrations-sharing",
    "descriptionZh": "面向飞书（Feishu）文档与 Markdown 格式转换、读取及写入的 MCP 服务器。",
    "descriptionEn": "An MCP server for working with Feishu documents and Markdown content.",
    "keywords": [
      "飞书",
      "Feishu",
      "Markdown",
      "文档协作",
      "Lark"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "feishu-markdown-mcp"
    ],
    "inputs": []
  },
  {
    "id": "hera-agent-unity",
    "title": "Hera Agent Unity",
    "publisher": "NotNull92",
    "repo": "NotNull92/hera-agent-unity",
    "icon": "https://avatars.githubusercontent.com/u/72366776?s=96&v=4",
    "homepage": "https://github.com/NotNull92/hera-agent-unity",
    "category": "developer-tools",
    "descriptionZh": "低 Token 消耗的本地 Unity 编辑器控制与验证服务器，帮助 AI 实时操作并校验运行中的 Unity 项目。",
    "descriptionEn": "Controls and verifies a live Unity Editor locally through a low-token MCP interface.",
    "keywords": [
      "Unity",
      "游戏开发",
      "编辑器控制",
      "场景验证",
      "Hera"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "hera-agent-unity",
      "mcp",
      "--transport",
      "stdio"
    ],
    "inputs": []
  },
  {
    "id": "coinpaprika",
    "title": "CoinPaprika",
    "publisher": "coinpaprika",
    "repo": "coinpaprika/coinpaprika-mcp",
    "icon": "https://avatars.githubusercontent.com/u/38780303?s=96&v=4",
    "homepage": "https://docs.coinpaprika.com/mcp-introduction",
    "category": "knowledge-research",
    "descriptionZh": "提供实时加密货币市场数据，包括币价、交易对行情、交易所信息、OHLCV K 线及项目基础资料。",
    "descriptionEn": "Supplies real-time cryptocurrency market data including prices, tickers, exchanges, OHLCV candles, and coin metadata.",
    "keywords": [
      "加密货币",
      "数字货币行情",
      "K线数据",
      "CoinPaprika",
      "crypto"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.coinpaprika.com/streamable-http",
    "inputs": []
  },
  {
    "id": "prism",
    "title": "prism-mcp",
    "publisher": "prismatic-io",
    "repo": "prismatic-io/prism-mcp",
    "icon": "https://avatars.githubusercontent.com/u/51928972?s=96&v=4",
    "homepage": "https://github.com/prismatic-io/prism-mcp",
    "category": "developer-tools",
    "descriptionZh": "封装 Prismatic 官方 Prism CLI 工具的 MCP 服务器，辅助开发者构建与调试集成连接器。",
    "descriptionEn": "Wraps Prismatic's Prism CLI tool as an MCP server for building and managing integrations.",
    "keywords": [
      "Prismatic",
      "Prism CLI",
      "集成开发",
      "连接器",
      "iPaaS"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "@prismatic-io/prism-mcp"
    ],
    "inputs": [
      {
        "key": "arg0",
        "where": "arg",
        "labelZh": "工作目录路径",
        "labelEn": "Working Directory",
        "descriptionZh": "填写供 Prism MCP 服务器运行的项目工作目录路径。",
        "descriptionEn": "Path to the working directory for the Prism MCP server.",
        "required": true
      }
    ]
  },
  {
    "id": "geonodecom-mcp",
    "title": "Geonode MCP Server",
    "publisher": "geonodecom",
    "repo": "geonodecom/mcp",
    "icon": "https://avatars.githubusercontent.com/u/120461854?s=96&v=4",
    "homepage": "https://geonode.com",
    "category": "web-browser",
    "descriptionZh": "面向 AI Agent 的网页数据采集服务，支持网页正文提取、整站爬取、URL 发现以及联网搜索。",
    "descriptionEn": "Provides web data extraction, full-site crawling, URL discovery, and web search tools for AI agents.",
    "keywords": [
      "网页抓取",
      "网站爬虫",
      "URL发现",
      "联网搜索",
      "Geonode"
    ],
    "transport": "streamable-http",
    "url": "https://mcp.geonode.com/mcp",
    "inputs": [
      {
        "key": "X-Api-Key",
        "where": "header",
        "labelZh": "Geonode API 密钥",
        "labelEn": "Geonode API Key",
        "descriptionZh": "可选，留空仅可使用受限额约束的匿名网页提取功能；填写密钥可解锁完整爬取与搜索。",
        "descriptionEn": "Optional Geonode API key; omitting it restricts access to anonymous rate-limited extraction.",
        "secret": true,
        "format": "{}"
      }
    ]
  },
  {
    "id": "postgres",
    "title": "PostgreSQL",
    "publisher": "antonorlov",
    "repo": "antonorlov/mcp-postgres-server",
    "icon": "https://avatars.githubusercontent.com/u/1664205?s=96&v=4",
    "homepage": "https://github.com/antonorlov/mcp-postgres-server#readme",
    "category": "developer-tools",
    "descriptionZh": "通用 PostgreSQL 数据库 MCP 服务器，支持连接本地、Docker、RDS、Neon、Supabase 及 SSH 跳板机后的数据库。",
    "descriptionEn": "Connects AI assistants to PostgreSQL databases across local, Docker, RDS, Neon, Supabase, or SSH-bastion environments.",
    "keywords": [
      "PostgreSQL",
      "数据库",
      "SQL查询",
      "SSH隧道",
      "Supabase"
    ],
    "transport": "stdio",
    "command": "npx",
    "args": [
      "-y",
      "mcp-postgres-server"
    ],
    "inputs": [
      {
        "key": "DATABASE_URL",
        "where": "env",
        "labelZh": "数据库连接串",
        "labelEn": "Database Connection URL",
        "descriptionZh": "可选（推荐），填写完整的 PostgreSQL 连接字符串，支持在 URL 中指定 sslmode。",
        "descriptionEn": "Optional full PostgreSQL connection string (preferred); supports `sslmode` in the URL.",
        "secret": true
      },
      {
        "key": "PG_PASSWORD",
        "where": "env",
        "labelZh": "数据库密码",
        "labelEn": "Database Password",
        "descriptionZh": "可选，当未使用连接串直接配置参数时填写数据库登录密码。",
        "descriptionEn": "Optional PostgreSQL database password.",
        "secret": true
      },
      {
        "key": "PG_SSH_PASSPHRASE",
        "where": "env",
        "labelZh": "SSH 私钥口令",
        "labelEn": "SSH Key Passphrase",
        "descriptionZh": "可选，当通过 SSH 跳板机连接且私钥已加密时填写解密口令。",
        "descriptionEn": "Optional passphrase for an encrypted SSH private key when using a bastion.",
        "secret": true
      },
      {
        "key": "PG_SSH_PASSWORD",
        "where": "env",
        "labelZh": "SSH 登录密码",
        "labelEn": "SSH Login Password",
        "descriptionZh": "可选，通过 SSH 跳板机连接时的登录密码（优先推荐使用密钥或 SSH Agent）。",
        "descriptionEn": "Optional SSH bastion login password; key or SSH agent authentication takes precedence.",
        "secret": true
      }
    ]
  }
]
