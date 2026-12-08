/**
 * Curated 500 high-quality Agent Skills from skills.sh All Time (cleaned of
 * spam clones and capped per repository to preserve breadth) along with
 * verified numeric GitHub owner avatar IDs.
 * @module dsh-market-pro/skillsFeaturedData
 */
import type { FeaturedSkill } from './skillsFeatured.ts'

/** Curated 500 high-quality Agent Skills from skills.sh All Time. */
export const FEATURED_SKILLS_DATA: readonly FeaturedSkill[] = [
  {
    "id": "vercel-labs/skills/find-skills",
    "skillId": "find-skills",
    "name": "find-skills",
    "source": "vercel-labs/skills",
    "commit": "57217cf86ba38148a57af9e90d14a4c049558330",
    "path": "skills/find-skills",
    "official": true,
    "category": "agents-workflows",
    "installs": 4728748,
    "descriptionZh": "帮助 Agent 在用户需要特定能力时从 skills.sh 生态检索、发现并引导安装合适的技能。",
    "descriptionEn": "Helps agents discover and install matching skills from the skills.sh ecosystem when users ask for new capabilities.",
    "keywords": [
      "skills.sh",
      "技能发现",
      "搜索技能",
      "discover"
    ]
  },
  {
    "id": "vercel-labs/agent-browser/agent-browser",
    "skillId": "agent-browser",
    "name": "agent-browser",
    "source": "vercel-labs/agent-browser",
    "commit": "0a923358ea989d7602f0d06507ad3447c62ffe9b",
    "path": "skills/agent-browser",
    "official": true,
    "category": "web-browser",
    "installs": 1924528,
    "descriptionZh": "Vercel 官方 Agent 浏览器自动化 CLI：导航网页、填表、点击、截图与提取页面信息。",
    "descriptionEn": "Official Vercel browser automation CLI for AI agents: navigate pages, fill forms, click elements, and capture data.",
    "keywords": [
      "浏览器自动化",
      "vercel",
      "爬虫",
      "automation"
    ]
  },
  {
    "id": "designed-by-ai/skills/design-mobile-apps",
    "skillId": "design-mobile-apps",
    "name": "design-mobile-apps",
    "source": "designed-by-ai/skills",
    "commit": "f47b51b1bccec1eb6394709edd0230db0c32863f",
    "path": "skills/design-mobile-apps",
    "official": false,
    "category": "ui-experience",
    "installs": 1888367,
    "descriptionZh": "通过 Sleek REST API 基于需求简报生成并编辑移动端应用界面，并将设计稿落地为 React Native 或 HTML 代码。",
    "descriptionEn": "Designs mobile app screens from briefs via the Sleek API, edits Sleek projects, and implements them in React Native or HTML.",
    "keywords": [
      "移动端设计",
      "Sleek",
      "React Native",
      "mobile UI"
    ]
  },
  {
    "id": "heygen-com/hyperframes/hyperframes-cli",
    "skillId": "hyperframes-cli",
    "name": "hyperframes-cli",
    "source": "heygen-com/hyperframes",
    "commit": "e8ac313ed017a4195828c4e5758b5a0f77df677b",
    "path": "skills/hyperframes-cli",
    "official": false,
    "category": "media-vision",
    "installs": 1868714,
    "descriptionZh": "HyperFrames CLI 工作流技能：脚手架初始化、时间轴编辑、帧检查、预览渲染与故障恢复。",
    "descriptionEn": "HyperFrames CLI workflow for scaffolding, inspecting frames, editing timelines, previewing, and rendering.",
    "keywords": [
      "hyperframes",
      "视频渲染",
      "timeline",
      "cli"
    ]
  },
  {
    "id": "heygen-com/hyperframes/hyperframes",
    "skillId": "hyperframes",
    "name": "hyperframes",
    "source": "heygen-com/hyperframes",
    "commit": "e8ac313ed017a4195828c4e5758b5a0f77df677b",
    "path": "skills/hyperframes",
    "official": false,
    "category": "media-vision",
    "installs": 1839905,
    "descriptionZh": "使用 HyperFrames 将 HTML/CSS 动画渲染为高质量视频：发布片、产品演示与解说视频。",
    "descriptionEn": "Create, animate, and render videos from HTML/CSS with HyperFrames for launch films, explainers, and demos.",
    "keywords": [
      "hyperframes",
      "heygen",
      "html转视频",
      "产品演示视频"
    ]
  },
  {
    "id": "heygen-com/hyperframes/media-use",
    "skillId": "media-use",
    "name": "media-use",
    "source": "heygen-com/hyperframes",
    "commit": "ca7744fd14c3d2ac246f9ddfa6e3e2c6af0df9ef",
    "path": "skills/media-use",
    "official": false,
    "category": "media-vision",
    "installs": 1743401,
    "descriptionZh": "为 HyperFrames 视频获取或生成音乐、音效、图像、配音、数字人视频与抠像素材，并结合 HeyGen 或本地工具完成混音和调色。",
    "descriptionEn": "Sources or creates music, SFX, images, voiceovers, avatars, cutouts, color grades, and audio mixes for HyperFrames videos using HeyGen or local tools.",
    "keywords": [
      "HyperFrames",
      "视频素材",
      "混音调色",
      "media generation"
    ]
  },
  {
    "id": "flowkit-labs/skills/reddit-automation",
    "skillId": "reddit-automation",
    "name": "reddit-automation",
    "source": "flowkit-labs/skills",
    "commit": "90c852bee7aaf90a914b0ac066264a12690ed8ac",
    "path": "reddit-automation",
    "official": false,
    "category": "integrations-sharing",
    "installs": 1729914,
    "descriptionZh": "自动扫描目标 Subreddit 发掘高意向求助或竞品讨论帖，并生成坦诚披露身份、切中痛点的实用回复草稿。",
    "descriptionEn": "Scans targeted subreddits for high-intent discussions and drafts helpful, transparent replies tailored to users' real questions.",
    "keywords": [
      "Reddit运营",
      "社区获客",
      "自动回复",
      "subreddit discovery"
    ]
  },
  {
    "id": "mattpocock/skills/grill-me",
    "skillId": "grill-me",
    "name": "grill-me",
    "source": "mattpocock/skills",
    "commit": "abeeaf95660ba9e8b7c753eb38f441ca707a8823",
    "path": "skills/productivity/grill-me",
    "official": false,
    "category": "agents-workflows",
    "installs": 1683001,
    "descriptionZh": "通过连续追问深度拷打产品方案或技术设计，把隐含假设、边界条件和取舍提前暴露清楚。",
    "descriptionEn": "Runs a focused interactive interview to stress-test plans and architecture designs before implementation.",
    "keywords": [
      "方案评审",
      "需求澄清",
      "interview",
      "design"
    ]
  },
  {
    "id": "heygen-com/hyperframes/hyperframes-registry",
    "skillId": "hyperframes-registry",
    "name": "hyperframes-registry",
    "source": "heygen-com/hyperframes",
    "commit": "ca7744fd14c3d2ac246f9ddfa6e3e2c6af0df9ef",
    "path": "skills/hyperframes-registry",
    "official": false,
    "category": "media-vision",
    "installs": 1609596,
    "descriptionZh": "检索并安装约 450 个可编辑源码的 HyperFrames 转场、叠加特效、动态文字、字幕、图表与 3D 运镜组件。",
    "descriptionEn": "Installs and browses ~450 editable HyperFrames video blocks and visual effects including transitions, kinetic type, captions, charts, and 3D camera moves.",
    "keywords": [
      "HyperFrames组件",
      "视频特效",
      "转场字幕",
      "visual blocks"
    ]
  },
  {
    "id": "mattpocock/skills/grill-with-docs",
    "skillId": "grill-with-docs",
    "name": "grill-with-docs",
    "source": "mattpocock/skills",
    "commit": "9169c92c5e536f285f006f878095963b4afc675e",
    "path": "skills/engineering/grill-with-docs",
    "official": false,
    "category": "agents-workflows",
    "installs": 1430440,
    "descriptionZh": "通过多轮深度追问打磨技术方案或架构设计，并在对话过程中同步沉淀架构决策记录（ADR）与术语表。",
    "descriptionEn": "Conducts a relentless design interview to sharpen plans while generating Architecture Decision Records (ADRs) and a domain glossary.",
    "keywords": [
      "方案评审",
      "架构决策",
      "ADR文档",
      "design interview"
    ]
  },
  {
    "id": "mattpocock/skills/improve-codebase-architecture",
    "skillId": "improve-codebase-architecture",
    "name": "improve-codebase-architecture",
    "source": "mattpocock/skills",
    "commit": "abeeaf95660ba9e8b7c753eb38f441ca707a8823",
    "path": "skills/engineering/improve-codebase-architecture",
    "official": false,
    "category": "developer-tools",
    "installs": 1359536,
    "descriptionZh": "扫描代码库识别架构深化与模块化机会，生成可视化报告并逐步敲定重构方案。",
    "descriptionEn": "Scans a codebase for architectural deepening opportunities, generates a visual report, and guides refactoring decisions.",
    "keywords": [
      "架构重构",
      "模块化",
      "architecture",
      "refactor"
    ]
  },
  {
    "id": "mattpocock/skills/tdd",
    "skillId": "tdd",
    "name": "tdd",
    "source": "mattpocock/skills",
    "commit": "abeeaf95660ba9e8b7c753eb38f441ca707a8823",
    "path": "skills/engineering/tdd",
    "official": false,
    "category": "agents-workflows",
    "installs": 1334876,
    "descriptionZh": "测试驱动开发（Red-Green-Refactor）实践指南，先写失败测试再实现功能或修复缺陷。",
    "descriptionEn": "Test-driven development workflow following red-green-refactor for building features and fixing bugs test-first.",
    "keywords": [
      "测试驱动",
      "单元测试",
      "testing",
      "red-green-refactor"
    ]
  },
  {
    "id": "mattpocock/skills/grilling",
    "skillId": "grilling",
    "name": "grilling",
    "source": "mattpocock/skills",
    "commit": "9169c92c5e536f285f006f878095963b4afc675e",
    "path": "skills/productivity/grilling",
    "official": false,
    "category": "agents-workflows",
    "installs": 1244837,
    "descriptionZh": "沿着决策树逐轮追问并压力测试用户的方案、想法或技术决策，直到双方消除歧义并达成清晰共识。",
    "descriptionEn": "Stress-tests a plan, decision, or idea through iterative decision-tree questioning until every prerequisite and branch is clarified.",
    "keywords": [
      "需求追问",
      "决策树",
      "方案推敲",
      "stress-test plan"
    ]
  },
  {
    "id": "mattpocock/skills/setup-matt-pocock-skills",
    "skillId": "setup-matt-pocock-skills",
    "name": "setup-matt-pocock-skills",
    "source": "mattpocock/skills",
    "commit": "9169c92c5e536f285f006f878095963b4afc675e",
    "path": "skills/engineering/setup-matt-pocock-skills",
    "official": false,
    "category": "developer-tools",
    "installs": 1235711,
    "descriptionZh": "为代码仓库初始化工程化 Skill 所需的基础配置，包括 Issue 追踪方式、分类标签体系与领域文档目录结构。",
    "descriptionEn": "Scaffolds per-repo configuration for engineering skills, setting up issue trackers, triage label vocabularies, and domain documentation layouts.",
    "keywords": [
      "仓库初始化",
      "工程规范",
      "Issue标签",
      "repo setup"
    ]
  },
  {
    "id": "mattpocock/skills/handoff",
    "skillId": "handoff",
    "name": "handoff",
    "source": "mattpocock/skills",
    "commit": "abeeaf95660ba9e8b7c753eb38f441ca707a8823",
    "path": "skills/productivity/handoff",
    "official": false,
    "category": "agents-workflows",
    "installs": 1227802,
    "descriptionZh": "将当前会话的上下文、决策与未完成事项浓缩为交接文档，方便新会话或另一位 Agent 无缝接手。",
    "descriptionEn": "Compacts the current conversation context, decisions, and next steps into a clean handoff document for another session or agent.",
    "keywords": [
      "会话交接",
      "上下文总结",
      "context",
      "summary"
    ]
  },
  {
    "id": "anthropics/skills/frontend-design",
    "skillId": "frontend-design",
    "name": "frontend-design",
    "source": "anthropics/skills",
    "commit": "e4bb5d960d87126ff3b3a8af1a104b7db67560ba",
    "path": "skills/frontend-design",
    "official": true,
    "category": "ui-experience",
    "installs": 1225432,
    "descriptionZh": "Anthropic 官方前端设计指南：打造有辨识度的视觉风格、排版层级与高完成度界面，告别千篇一律模板感。",
    "descriptionEn": "Official Anthropic frontend design skill for distinctive aesthetics, strong typography, and intentional UI craft.",
    "keywords": [
      "前端设计",
      "ui设计",
      "anthropic",
      "aesthetics"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-best-practices",
    "skillId": "remotion-best-practices",
    "name": "remotion-best-practices",
    "source": "remotion-dev/skills",
    "commit": "89c8afa3eee9cdd83838ac31979c2ba1384615aa",
    "path": "skills/remotion-best-practices",
    "official": true,
    "category": "media-vision",
    "installs": 1033126,
    "descriptionZh": "Remotion 官方编程视频开发总控技能：使用 React 代码化生成、动画编排与渲染专业视频。",
    "descriptionEn": "Official Remotion best-practices hub for programmatic video creation, animation, and rendering in React.",
    "keywords": [
      "remotion",
      "视频生成",
      "编程视频",
      "react"
    ]
  },
  {
    "id": "mattpocock/skills/diagnosing-bugs",
    "skillId": "diagnosing-bugs",
    "name": "diagnosing-bugs",
    "source": "mattpocock/skills",
    "commit": "abeeaf95660ba9e8b7c753eb38f441ca707a8823",
    "path": "skills/engineering/diagnosing-bugs",
    "official": false,
    "category": "agents-workflows",
    "installs": 1022571,
    "descriptionZh": "针对疑难 Bug 与性能回退的结构化诊断闭环：复现、假设、定位根因与验证。",
    "descriptionEn": "Structured diagnosis loop for hard bugs and performance regressions: reproduce, hypothesize, isolate, and verify.",
    "keywords": [
      "排查bug",
      "性能回退",
      "debug",
      "diagnostics"
    ]
  },
  {
    "id": "mattpocock/skills/code-review",
    "skillId": "code-review",
    "name": "code-review",
    "source": "mattpocock/skills",
    "commit": "abeeaf95660ba9e8b7c753eb38f441ca707a8823",
    "path": "skills/engineering/code-review",
    "official": false,
    "category": "agents-workflows",
    "installs": 987895,
    "descriptionZh": "对照提交基线与仓库规范从代码标准与实现质量双维度系统审查变更。",
    "descriptionEn": "Reviews git changes since a baseline commit or branch across repository standards and engineering quality.",
    "keywords": [
      "代码审查",
      "pr review",
      "git diff"
    ]
  },
  {
    "id": "vercel-labs/agent-skills/vercel-react-best-practices",
    "skillId": "vercel-react-best-practices",
    "name": "vercel-react-best-practices",
    "source": "vercel-labs/agent-skills",
    "commit": "5a37a6329fbad3666c3207392a6a7c0110e92efb",
    "path": "skills/react-best-practices",
    "official": true,
    "category": "ui-experience",
    "installs": 971407,
    "descriptionZh": "Vercel 工程团队官方 React / Next.js 性能与架构最佳实践，覆盖水合、缓存、数据流与渲染优化。",
    "descriptionEn": "Official Vercel Engineering best practices for React and Next.js performance, rendering, caching, and refactoring.",
    "keywords": [
      "react",
      "nextjs",
      "vercel",
      "前端性能"
    ]
  },
  {
    "id": "vercel-labs/agent-skills/web-design-guidelines",
    "skillId": "web-design-guidelines",
    "name": "web-design-guidelines",
    "source": "vercel-labs/agent-skills",
    "commit": "5a37a6329fbad3666c3207392a6a7c0110e92efb",
    "path": "skills/web-design-guidelines",
    "official": true,
    "category": "ui-experience",
    "installs": 957858,
    "descriptionZh": "Vercel 官方 Web 界面规范审查技能：系统检查可访问性（a11y）、交互细节与 UX 合规性。",
    "descriptionEn": "Official Vercel UI audit skill checking accessibility, interaction polish, and Web Interface Guidelines compliance.",
    "keywords": [
      "无障碍",
      "a11y",
      "ux审查",
      "vercel",
      "界面规范"
    ]
  },
  {
    "id": "gencraft-labs/skills/ai-music",
    "skillId": "ai-music",
    "name": "ai-music",
    "source": "gencraft-labs/skills",
    "commit": "5d625f59c710d7a33316b50b302b7158cdee5971",
    "path": "ai-music",
    "official": false,
    "category": "media-vision",
    "installs": 908676,
    "descriptionZh": "通过 runcomfy CLI 智能路由调用 ElevenLabs AI Music 或 ACE Step 模型生成立体声人声歌曲与多语种配乐，并支持音频局部重绘。",
    "descriptionEn": "Routes AI music generation and audio inpainting via the runcomfy CLI across ElevenLabs AI Music and ACE Step models.",
    "keywords": [
      "AI音乐",
      "RunComfy",
      "音频重绘",
      "music generation"
    ]
  },
  {
    "id": "gencraft-labs/skills/video-edit",
    "skillId": "video-edit",
    "name": "video-edit",
    "source": "gencraft-labs/skills",
    "commit": "5d625f59c710d7a33316b50b302b7158cdee5971",
    "path": "video-edit",
    "official": false,
    "category": "media-vision",
    "installs": 907660,
    "descriptionZh": "在 RunComfy 平台上根据编辑意图自动路由至 Wan 2.7 Edit、Kling 2.6 动作控制或 Lucy Edit，完成视频风格重绘与背景替换。",
    "descriptionEn": "Smartly routes video editing requests on RunComfy to Wan 2.7 Edit, Kling 2.6 Motion Control, or Lucy Edit Restyle for restyling and motion transfer.",
    "keywords": [
      "AI视频编辑",
      "风格迁移",
      "动作控制",
      "video editing"
    ]
  },
  {
    "id": "gencraft-labs/skills/ai-image-generation",
    "skillId": "ai-image-generation",
    "name": "ai-image-generation",
    "source": "gencraft-labs/skills",
    "commit": "5d625f59c710d7a33316b50b302b7158cdee5971",
    "path": "ai-image-generation",
    "official": false,
    "category": "media-vision",
    "installs": 907432,
    "descriptionZh": "通过 runcomfy CLI 智能调度 FLUX 2、Nano Banana 2、GPT Image 2、Seedream 与 Qwen Image 等模型，覆盖文生图与图像编辑。",
    "descriptionEn": "Routes text-to-image and image-editing tasks via runcomfy CLI across FLUX 2, Nano Banana 2, GPT Image 2, Seedream, and Qwen Image.",
    "keywords": [
      "AI生图",
      "文生图",
      "RunComfy",
      "image generation"
    ]
  },
  {
    "id": "gencraft-labs/skills/ai-video-generation",
    "skillId": "ai-video-generation",
    "name": "ai-video-generation",
    "source": "gencraft-labs/skills",
    "commit": "5d625f59c710d7a33316b50b302b7158cdee5971",
    "path": "ai-video-generation",
    "official": false,
    "category": "media-vision",
    "installs": 906211,
    "descriptionZh": "通过 runcomfy CLI 统一路由调用 HappyHorse 1.0、Wan 2.7、Seedance、Kling 3.0、Veo 3.1 与 Hailuo 等主流视频生成模型。",
    "descriptionEn": "Generates AI videos via runcomfy CLI by routing to HappyHorse 1.0, Wan 2.7, Seedance, Kling 3.0, Veo 3.1, and Hailuo models.",
    "keywords": [
      "AI视频生成",
      "文生视频",
      "RunComfy",
      "video generation"
    ]
  },
  {
    "id": "gencraft-labs/skills/image-to-video",
    "skillId": "image-to-video",
    "name": "image-to-video",
    "source": "gencraft-labs/skills",
    "commit": "5d625f59c710d7a33316b50b302b7158cdee5971",
    "path": "image-to-video",
    "official": false,
    "category": "media-vision",
    "installs": 905881,
    "descriptionZh": "在 RunComfy 上根据动画需求将静态图片转化为动态视频，智能匹配 HappyHorse 1.0、Wan 2.7 口型同步或 Seedance 2.0 多模态模型。",
    "descriptionEn": "Animates still images into video on RunComfy by routing to HappyHorse 1.0 I2V, Wan 2.7 lip-sync, or Seedance 2.0 Pro.",
    "keywords": [
      "图生视频",
      "口型同步",
      "RunComfy",
      "image to video"
    ]
  },
  {
    "id": "mattpocock/skills/to-spec",
    "skillId": "to-spec",
    "name": "to-spec",
    "source": "mattpocock/skills",
    "commit": "abeeaf95660ba9e8b7c753eb38f441ca707a8823",
    "path": "skills/engineering/to-spec",
    "official": false,
    "category": "agents-workflows",
    "installs": 899382,
    "descriptionZh": "把当前对话中已达成的共识直接整理为结构化技术规格文档，无需重复访谈。",
    "descriptionEn": "Synthesizes an existing conversation directly into a structured engineering specification ready for issue trackers.",
    "keywords": [
      "规格文档",
      "spec",
      "prd",
      "文档整理"
    ]
  },
  {
    "id": "leonxlnx/taste-skill/design-taste-frontend",
    "skillId": "design-taste-frontend",
    "name": "design-taste-frontend",
    "source": "leonxlnx/taste-skill",
    "commit": "6c0b5c78f5d31776e2210305abaa210cdc0030bf",
    "path": "skills/taste-skill",
    "official": false,
    "category": "ui-experience",
    "installs": 879056,
    "descriptionZh": "反「AI 味」前端品味技能：提升排版、留白、文案克制感与视觉质感，打造专业产品官网与界面。",
    "descriptionEn": "Anti-slop frontend taste skill focused on crisp typography, restraint, and studio-grade product websites.",
    "keywords": [
      "审美",
      "反ai味",
      "landing page",
      "官网设计"
    ]
  },
  {
    "id": "microsoft/azure-skills/microsoft-foundry",
    "skillId": "microsoft-foundry",
    "name": "microsoft-foundry",
    "source": "microsoft/azure-skills",
    "commit": "7847020998043c6231929b364c35393b7cdab270",
    "path": "skills/microsoft-foundry",
    "official": true,
    "category": "developer-tools",
    "installs": 837212,
    "descriptionZh": "微软官方 Microsoft Foundry 技能：端到端构建、部署、评测与微调 Foundry AI Agent 和模型资源。",
    "descriptionEn": "Official Microsoft Foundry skill for building, deploying, evaluating, and managing Foundry agents and models.",
    "keywords": [
      "azure",
      "microsoft",
      "foundry",
      "微软云"
    ]
  },
  {
    "id": "microsoft/azure-skills/azure-diagnostics",
    "skillId": "azure-diagnostics",
    "name": "azure-diagnostics",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/azure-diagnostics",
    "official": true,
    "category": "developer-tools",
    "installs": 827781,
    "descriptionZh": "利用 AppLens、Azure Monitor 与资源健康状态排查 App Service、容器应用、Functions、AKS 及虚拟机的生产故障，支持无实时权限的证据诊断。",
    "descriptionEn": "Troubleshoots Azure production issues across App Service, Container Apps, Functions, AKS, and VMs using AppLens, Azure Monitor, and resource health.",
    "keywords": [
      "Azure诊断",
      "生产排障",
      "Azure Monitor",
      "AppLens"
    ]
  },
  {
    "id": "microsoft/azure-skills/azure-prepare",
    "skillId": "azure-prepare",
    "name": "azure-prepare",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/azure-prepare",
    "official": true,
    "category": "developer-tools",
    "installs": 826848,
    "descriptionZh": "为采用 Azure Developer CLI（azd）的项目生成 azure.yaml、Bicep/Terraform 基础设施模板与 Dockerfile，完成上云前工程准备。",
    "descriptionEn": "Prepares Azure projects for azd deployment by generating azure.yaml, Bicep or Terraform infrastructure, and Dockerfiles.",
    "keywords": [
      "Azure部署准备",
      "azd",
      "Bicep",
      "Terraform"
    ]
  },
  {
    "id": "microsoft/azure-skills/azure-ai",
    "skillId": "azure-ai",
    "name": "azure-ai",
    "source": "microsoft/azure-skills",
    "commit": "7847020998043c6231929b364c35393b7cdab270",
    "path": "skills/azure-ai",
    "official": true,
    "category": "developer-tools",
    "installs": 826236,
    "descriptionZh": "微软官方 Azure AI 开发技能：集成与排查 Azure OpenAI、AI Search、语音与文档智能服务。",
    "descriptionEn": "Official Azure AI skill for building and troubleshooting Azure OpenAI, AI Search, Speech, and Document Intelligence.",
    "keywords": [
      "azure",
      "openai",
      "微软云",
      "ai服务"
    ]
  },
  {
    "id": "microsoft/azure-skills/azure-deploy",
    "skillId": "azure-deploy",
    "name": "azure-deploy",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/azure-deploy",
    "official": true,
    "category": "developer-tools",
    "installs": 825801,
    "descriptionZh": "针对已完成准备和校验的 Azure 项目执行 azd up、azd deploy 或 Terraform 应用部署，并提供内置的错误恢复机制。",
    "descriptionEn": "Executes Azure deployments for prepared and validated applications via azd up, azd deploy, terraform apply, and az commands with error recovery.",
    "keywords": [
      "Azure部署",
      "azd deploy",
      "云端发布",
      "deployment"
    ]
  },
  {
    "id": "microsoft/azure-skills/azure-validate",
    "skillId": "azure-validate",
    "name": "azure-validate",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/azure-validate",
    "official": true,
    "category": "developer-tools",
    "installs": 825502,
    "descriptionZh": "在部署到 Azure 前对 azure.yaml、Bicep/Terraform、RBAC 角色分配、托管标识权限及无服务器配置进行深度预检验证。",
    "descriptionEn": "Runs pre-deployment validation on Azure configurations, Bicep/Terraform templates, RBAC roles, and managed identity permissions.",
    "keywords": [
      "Azure预检",
      "RBAC校验",
      "部署验证",
      "preflight check"
    ]
  },
  {
    "id": "microsoft/azure-skills/azure-storage",
    "skillId": "azure-storage",
    "name": "azure-storage",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/azure-storage",
    "official": true,
    "category": "developer-tools",
    "installs": 824628,
    "descriptionZh": "指导使用 Azure Blob、文件共享、队列、表存储与 Data Lake 服务，涵盖存储访问层对比、文件上传下载与生命周期管理。",
    "descriptionEn": "Guides usage of Azure Blob, File Shares, Queue, Table Storage, and Data Lake, including access tier comparisons and lifecycle management.",
    "keywords": [
      "Azure存储",
      "Blob Storage",
      "访问层",
      "lifecycle management"
    ]
  },
  {
    "id": "microsoft/azure-skills/azure-compliance",
    "skillId": "azure-compliance",
    "name": "azure-compliance",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/azure-compliance",
    "official": true,
    "category": "developer-tools",
    "installs": 824236,
    "descriptionZh": "结合 azqr 与 Key Vault 过期检查执行 Azure 合规性扫描与安全审计，排查过期证书、密钥及孤立资源风险。",
    "descriptionEn": "Runs Azure compliance and security audits with azqr and Key Vault expiration checks to detect expiring secrets, certs, and orphaned resources.",
    "keywords": [
      "Azure合规",
      "安全审计",
      "azqr",
      "Key Vault"
    ]
  },
  {
    "id": "microsoft/azure-skills/appinsights-instrumentation",
    "skillId": "appinsights-instrumentation",
    "name": "appinsights-instrumentation",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/appinsights-instrumentation",
    "official": true,
    "category": "developer-tools",
    "installs": 823984,
    "descriptionZh": "提供将 Web 应用接入 Azure Application Insights 的遥测模式、SDK 安装与 APM 可观测性配置指南。",
    "descriptionEn": "Provides telemetry patterns, SDK setup, and APM configuration guidance for instrumenting web apps with Azure Application Insights.",
    "keywords": [
      "Application Insights",
      "APM监控",
      "遥测埋点",
      "SDK接入"
    ]
  },
  {
    "id": "microsoft/azure-skills/azure-resource-lookup",
    "skillId": "azure-resource-lookup",
    "name": "azure-resource-lookup",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/azure-resource-lookup",
    "official": true,
    "category": "developer-tools",
    "installs": 823953,
    "descriptionZh": "按订阅、资源组或标签快速检索并列出 Azure 中的 Web 应用、虚拟机、存储账户与容器应用等云资源清单。",
    "descriptionEn": "Lists, searches, and inspects Azure resources such as Web Apps, VMs, Storage Accounts, and Container Apps across subscriptions or resource groups.",
    "keywords": [
      "Azure资源查询",
      "资源清单",
      "标签检索",
      "resource inventory"
    ]
  },
  {
    "id": "microsoft/azure-skills/entra-app-registration",
    "skillId": "entra-app-registration",
    "name": "entra-app-registration",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/entra-app-registration",
    "official": true,
    "category": "developer-tools",
    "installs": 823911,
    "descriptionZh": "指导完成 Microsoft Entra ID 应用注册、OAuth 2.0 授权配置、API 权限添加、服务主体创建及 MSAL 认证代码集成。",
    "descriptionEn": "Guides Microsoft Entra ID app registration, OAuth 2.0 setup, API permissions, service principals, and MSAL authentication integration.",
    "keywords": [
      "Entra ID",
      "OAuth 2.0",
      "MSAL认证",
      "Azure AD"
    ]
  },
  {
    "id": "microsoft/azure-skills/azure-resource-visualizer",
    "skillId": "azure-resource-visualizer",
    "name": "azure-resource-visualizer",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/azure-resource-visualizer",
    "official": true,
    "category": "developer-tools",
    "installs": 823895,
    "descriptionZh": "分析指定 Azure 资源组并自动生成展示各资源依赖与拓扑关系的 Mermaid 架构图。",
    "descriptionEn": "Analyzes Azure resource groups and generates detailed Mermaid architecture diagrams depicting resource relationships and topology.",
    "keywords": [
      "Azure架构图",
      "Mermaid",
      "资源拓扑",
      "architecture diagram"
    ]
  },
  {
    "id": "microsoft/azure-skills/azure-kusto",
    "skillId": "azure-kusto",
    "name": "azure-kusto",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/azure-kusto",
    "official": true,
    "category": "developer-tools",
    "installs": 823589,
    "descriptionZh": "使用 KQL 在 Azure Data Explorer（Kusto/ADX）中编写与执行查询，支持日志分析、时序数据处理与异常检测。",
    "descriptionEn": "Executes KQL queries and analytics in Azure Data Explorer (Kusto/ADX) for log analytics, telemetry, time series, and anomaly detection.",
    "keywords": [
      "Azure Kusto",
      "KQL查询",
      "日志分析",
      "Data Explorer"
    ]
  },
  {
    "id": "microsoft/azure-skills/azure-aigateway",
    "skillId": "azure-aigateway",
    "name": "azure-aigateway",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/azure-aigateway",
    "official": true,
    "category": "developer-tools",
    "installs": 823185,
    "descriptionZh": "将 Azure API Management 配置为大模型、MCP 工具与智能体的 AI 网关，支持语义缓存、Token 限流、内容安全及 OpenAPI 转 MCP。",
    "descriptionEn": "Configures Azure API Management as an AI Gateway for LLMs, MCP tools, and agents with semantic caching, token limits, and content safety.",
    "keywords": [
      "AI网关",
      "Azure APIM",
      "Token限流",
      "MCP gateway"
    ]
  },
  {
    "id": "microsoft/azure-skills/azure-messaging",
    "skillId": "azure-messaging",
    "name": "azure-messaging",
    "source": "microsoft/azure-skills",
    "commit": "2863dac2d3dfe067dfa7cee58fc202dc2044fe16",
    "path": ".github/plugins/azure-skills/skills/azure-messaging",
    "official": true,
    "category": "developer-tools",
    "installs": 814847,
    "descriptionZh": "排查并解决 Azure Event Hubs 与 Service Bus SDK 的连接失败、认证报错、AMQP 断连、消息锁过期及死信队列问题。",
    "descriptionEn": "Troubleshoots Azure Event Hubs and Service Bus SDK issues including connection failures, AMQP errors, lock expiration, and dead-letter queues.",
    "keywords": [
      "Azure消息队列",
      "Event Hubs",
      "Service Bus",
      "SDK排障"
    ]
  },
  {
    "id": "heygen-com/hyperframes/remotion-to-hyperframes",
    "skillId": "remotion-to-hyperframes",
    "name": "remotion-to-hyperframes",
    "source": "heygen-com/hyperframes",
    "commit": "ca7744fd14c3d2ac246f9ddfa6e3e2c6af0df9ef",
    "path": "skills/remotion-to-hyperframes",
    "official": false,
    "category": "media-vision",
    "installs": 735315,
    "descriptionZh": "将 Remotion、Motion Canvas、Lottie、Three.js、Manim 或 After Effects 等既有视频工程或渲染素材迁移至 HyperFrames 并逐帧校验。",
    "descriptionEn": "Ports existing video code or renders from Remotion, Motion Canvas, Lottie, Three.js, Manim, or After Effects into HyperFrames with frame-by-frame verification.",
    "keywords": [
      "视频迁移",
      "Remotion转HyperFrames",
      "逐帧校验",
      "video porting"
    ]
  },
  {
    "id": "juliusbrussee/caveman/caveman",
    "skillId": "caveman",
    "name": "caveman",
    "source": "juliusbrussee/caveman",
    "commit": "47c61be2d10a354f0c5cbe2b90959d24c06b16c6",
    "path": "plugins/caveman/skills/caveman",
    "official": false,
    "category": "agents-workflows",
    "installs": 670825,
    "descriptionZh": "极简「穴居人」回复模式：去除寒暄与冗余措辞，保留全部技术事实以大幅节省输出 Token。",
    "descriptionEn": "Ultra-concise caveman response style that strips filler while preserving every technical fact to cut output tokens.",
    "keywords": [
      "省token",
      "精简输出",
      "concise",
      "token"
    ]
  },
  {
    "id": "google/agents-cli/google-agents-cli-adk-code",
    "skillId": "google-agents-cli-adk-code",
    "name": "google-agents-cli-adk-code",
    "source": "google/agents-cli",
    "commit": "2fa159a803aceec3b4df808901e53a08a6f1fb2a",
    "path": "skills/google-agents-cli-adk-code",
    "official": false,
    "category": "agents-workflows",
    "installs": 623437,
    "descriptionZh": "使用 Google ADK 编写智能体代码、定义工具与回调，并组织多 Agent 编排逻辑。",
    "descriptionEn": "Build agent code with Google ADK, including tools, callbacks, and multi-agent definitions.",
    "keywords": [
      "google",
      "adk",
      "智能体开发",
      "agent"
    ]
  },
  {
    "id": "google/agents-cli/google-agents-cli-deploy",
    "skillId": "google-agents-cli-deploy",
    "name": "google-agents-cli-deploy",
    "source": "google/agents-cli",
    "commit": "75e3caa3ef729da3bcde6bf3cb8f572f2bd47f4d",
    "path": "skills/google-agents-cli-deploy",
    "official": false,
    "category": "agents-workflows",
    "installs": 622460,
    "descriptionZh": "使用 agents-cli 将智能体部署至 Agent Runtime、Cloud Run 或 GKE，并配置 Terraform、IAM、密钥、CMEK 及 BigQuery 批量推理。",
    "descriptionEn": "Deploys agents with agents-cli to Agent Runtime, Cloud Run, or GKE, covering CI/CD, Terraform, IAM, gateways, CMEK, and BigQuery batch inference.",
    "keywords": [
      "agents-cli",
      "智能体部署",
      "Cloud Run",
      "agent deployment"
    ]
  },
  {
    "id": "google/agents-cli/google-agents-cli-publish",
    "skillId": "google-agents-cli-publish",
    "name": "google-agents-cli-publish",
    "source": "google/agents-cli",
    "commit": "75e3caa3ef729da3bcde6bf3cb8f572f2bd47f4d",
    "path": "skills/google-agents-cli-publish",
    "official": false,
    "category": "agents-workflows",
    "installs": 622266,
    "descriptionZh": "将已部署的智能体发布至 Gemini Enterprise，或通过 A2A 协议与 Agent Card 在 Agent Registry 中注册和管理智能体与 MCP 服务。",
    "descriptionEn": "Publishes deployed agents to Gemini Enterprise and registers or manages agents and MCP servers in Agent Registry over A2A.",
    "keywords": [
      "Gemini Enterprise",
      "Agent Registry",
      "A2A协议",
      "agent publishing"
    ]
  },
  {
    "id": "google/agents-cli/google-agents-cli-workflow",
    "skillId": "google-agents-cli-workflow",
    "name": "google-agents-cli-workflow",
    "source": "google/agents-cli",
    "commit": "75e3caa3ef729da3bcde6bf3cb8f572f2bd47f4d",
    "path": "skills/google-agents-cli-workflow",
    "official": false,
    "category": "agents-workflows",
    "installs": 620647,
    "descriptionZh": "基于 ADK 及兼容扩展使用 agents-cli 规划并构建新智能体，按需集成记忆、文档检索、OAuth、人工审批、内容审核与定时任务。",
    "descriptionEn": "Plans and builds new ADK or extension-based agents with agents-cli, adding memory, document search, OAuth, human approval, moderation, and schedules.",
    "keywords": [
      "agents-cli",
      "ADK",
      "智能体开发",
      "agent workflow"
    ]
  },
  {
    "id": "google/agents-cli/google-agents-cli-eval",
    "skillId": "google-agents-cli-eval",
    "name": "google-agents-cli-eval",
    "source": "google/agents-cli",
    "commit": "75e3caa3ef729da3bcde6bf3cb8f572f2bd47f4d",
    "path": "skills/google-agents-cli-eval",
    "official": false,
    "category": "agents-workflows",
    "installs": 620631,
    "descriptionZh": "使用 agents-cli 编写评测用例并配置 LLM-Judge 指标，评估智能体幻觉率与工具调用质量，定位失败聚类并自动优化指令。",
    "descriptionEn": "Evaluates agents with agents-cli using eval cases and LLM-judge metrics to measure accuracy, group failures, compare runs, and tune instructions.",
    "keywords": [
      "智能体评测",
      "LLM Judge",
      "指令调优",
      "agent evaluation"
    ]
  },
  {
    "id": "google/agents-cli/google-agents-cli-scaffold",
    "skillId": "google-agents-cli-scaffold",
    "name": "google-agents-cli-scaffold",
    "source": "google/agents-cli",
    "commit": "75e3caa3ef729da3bcde6bf3cb8f572f2bd47f4d",
    "path": "skills/google-agents-cli-scaffold",
    "official": false,
    "category": "agents-workflows",
    "installs": 620484,
    "descriptionZh": "基于框架模板创建、增强或升级 agents-cli 智能体项目脚手架，或将已有智能体工程纳入 agents-cli 管理。",
    "descriptionEn": "Creates, enhances, and upgrades agents-cli project scaffolds from framework templates or adopts existing agents under agents-cli.",
    "keywords": [
      "智能体脚手架",
      "项目模板",
      "agents-cli",
      "agent scaffold"
    ]
  },
  {
    "id": "google/agents-cli/google-agents-cli-observability",
    "skillId": "google-agents-cli-observability",
    "name": "google-agents-cli-observability",
    "source": "google/agents-cli",
    "commit": "75e3caa3ef729da3bcde6bf3cb8f572f2bd47f4d",
    "path": "skills/google-agents-cli-observability",
    "official": false,
    "category": "agents-workflows",
    "installs": 620447,
    "descriptionZh": "在本地或 Google Cloud 上对智能体及 OpenTelemetry 应用进行链路追踪、Token 成本监控、会话排查，并将线上失败转化为评测用例。",
    "descriptionEn": "Traces and monitors agents or OpenTelemetry apps locally and on Google Cloud, tracking token costs, debugging transcripts, and exporting traces.",
    "keywords": [
      "智能体可观测性",
      "OpenTelemetry",
      "链路追踪",
      "token tracking"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-render",
    "skillId": "remotion-render",
    "name": "remotion-render",
    "source": "remotion-dev/skills",
    "commit": "95b307d6c8b2de01548b5c8f8a1e396c18c83bbd",
    "path": "skills/remotion-render",
    "official": true,
    "category": "media-vision",
    "installs": 539901,
    "descriptionZh": "指导使用 Remotion 内置浏览器将合成工程导出为视频、静帧图片或可编辑的 OpenTimelineIO 时间线文件。",
    "descriptionEn": "Guides exporting Remotion compositions to video, still images, or editable OpenTimelineIO timelines using Remotion's bundled browser.",
    "keywords": [
      "Remotion导出",
      "视频渲染",
      "OpenTimelineIO",
      "video render"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-create",
    "skillId": "remotion-create",
    "name": "remotion-create",
    "source": "remotion-dev/skills",
    "commit": "89c8afa3eee9cdd83838ac31979c2ba1384615aa",
    "path": "skills/remotion-create",
    "official": true,
    "category": "media-vision",
    "installs": 536614,
    "descriptionZh": "Remotion 官方视频项目脚手架技能：快速初始化新视频工程、组合分镜与预览渲染。",
    "descriptionEn": "Official Remotion skill for scaffolding and creating new programmatic video projects.",
    "keywords": [
      "remotion",
      "新建视频",
      "video",
      "脚手架"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-captions",
    "skillId": "remotion-captions",
    "name": "remotion-captions",
    "source": "remotion-dev/skills",
    "commit": "95b307d6c8b2de01548b5c8f8a1e396c18c83bbd",
    "path": "skills/remotion-captions",
    "official": true,
    "category": "media-vision",
    "installs": 536040,
    "descriptionZh": "基于 Remotion 的 JSON Caption 数据结构实现音频字幕转录、时间轴对齐、分屏展示与动态字幕特效。",
    "descriptionEn": "Handles transcribing, structuring, displaying, and animating JSON-based captions in Remotion video compositions.",
    "keywords": [
      "Remotion字幕",
      "视频字幕",
      "动态字幕",
      "captions"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-markup",
    "skillId": "remotion-markup",
    "name": "remotion-markup",
    "source": "remotion-dev/skills",
    "commit": "95b307d6c8b2de01548b5c8f8a1e396c18c83bbd",
    "path": "skills/remotion-markup",
    "official": true,
    "category": "media-vision",
    "installs": 527695,
    "descriptionZh": "提供编写 Remotion React 视图标记、动画编排与视觉效果的最佳实践规范，并避免覆盖用户的本地代码改动。",
    "descriptionEn": "Provides best practices for authoring Remotion React markup, animations, and visual effects while preserving existing user edits.",
    "keywords": [
      "Remotion开发",
      "React视频",
      "动画规范",
      "Remotion markup"
    ]
  },
  {
    "id": "emilkowalski/skills/emil-design-eng",
    "skillId": "emil-design-eng",
    "name": "emil-design-eng",
    "source": "emilkowalski/skills",
    "commit": "64eb3deb9a5fbfa041faf783e0bc3fd635872e9c",
    "path": "skills/emil-design-eng",
    "official": false,
    "category": "ui-experience",
    "installs": 519602,
    "descriptionZh": "Emil Kowalski 的设计工程心法：打磨组件微交互、动效决策与提升软件质感的隐形细节。",
    "descriptionEn": "Emil Kowalski design-engineering principles for UI polish, micro-interactions, and thoughtful motion decisions.",
    "keywords": [
      "设计工程",
      "微交互",
      "动效",
      "ui polish"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-interactivity",
    "skillId": "remotion-interactivity",
    "name": "remotion-interactivity",
    "source": "remotion-dev/skills",
    "commit": "95b307d6c8b2de01548b5c8f8a1e396c18c83bbd",
    "path": "skills/remotion-interactivity",
    "official": true,
    "category": "media-vision",
    "installs": 518923,
    "descriptionZh": "规范 Remotion JSX 图层、时间轴与样式的组织方式，确保合成元素可在 Remotion Studio 可视化编辑器中直接交互修改。",
    "descriptionEn": "Structures Remotion JSX markup so layers, timing, and styles remain directly editable inside Remotion Studio.",
    "keywords": [
      "Remotion Studio",
      "可编辑图层",
      "时间轴交互",
      "editable markup"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-docs",
    "skillId": "remotion-docs",
    "name": "remotion-docs",
    "source": "remotion-dev/skills",
    "commit": "95b307d6c8b2de01548b5c8f8a1e396c18c83bbd",
    "path": "skills/remotion-docs",
    "official": true,
    "category": "developer-tools",
    "installs": 517701,
    "descriptionZh": "通过 Algolia 搜索接口检索并读取最新版 Remotion 官方文档与 API 参考说明。",
    "descriptionEn": "Searches and retrieves up-to-date Remotion documentation and API references via Algolia.",
    "keywords": [
      "Remotion文档",
      "API检索",
      "Algolia",
      "documentation"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-saas",
    "skillId": "remotion-saas",
    "name": "remotion-saas",
    "source": "remotion-dev/skills",
    "commit": "95b307d6c8b2de01548b5c8f8a1e396c18c83bbd",
    "path": "skills/remotion-saas",
    "official": true,
    "category": "developer-tools",
    "installs": 515733,
    "descriptionZh": "指导基于 Remotion `<Player>` 与云端渲染流水线构建交互式视频预览表单或全功能 SaaS 视频编辑器应用。",
    "descriptionEn": "Guides building SaaS web apps with Remotion, from embedding the `<Player>` preview component to connecting automated video rendering.",
    "keywords": [
      "Remotion SaaS",
      "视频编辑器",
      "Remotion Player",
      "web video app"
    ]
  },
  {
    "id": "lllllllama/rigorpilot-skills/paper-context-resolver",
    "skillId": "paper-context-resolver",
    "name": "paper-context-resolver",
    "source": "lllllllama/rigorpilot-skills",
    "commit": "47036640f38e06095a97fa35ffefb699df76288b",
    "path": "skills/paper-context-resolver",
    "official": false,
    "category": "knowledge-research",
    "installs": 514641,
    "descriptionZh": "在深度学习代码复现遇到 README 缺失的关键细节时，从原始论文核查数据集划分、预处理、评测协议与权重映射并记录冲突。",
    "descriptionEn": "Resolves narrow reproduction-critical gaps from primary papers—such as dataset splits, preprocessing, or eval protocols—while recording conflicts.",
    "keywords": [
      "论文复现",
      "细节核查",
      "评测协议",
      "paper resolution"
    ]
  },
  {
    "id": "larksuite/cli/lark-doc",
    "skillId": "lark-doc",
    "name": "lark-doc",
    "source": "larksuite/cli",
    "commit": "c5fbf1a52df77d5cb9cac2b1501770b2fb9af7d2",
    "path": "skills/lark-doc",
    "official": false,
    "category": "integrations-sharing",
    "installs": 514073,
    "descriptionZh": "飞书云文档（Docx / Wiki）技能：读取、创建与编辑云文档、处理图片附件与思维笔记。",
    "descriptionEn": "Lark/Feishu cloud docs skill for reading, creating, and editing Docx/Wiki pages and image attachments.",
    "keywords": [
      "飞书",
      "feishu",
      "lark",
      "云文档",
      "docx"
    ]
  },
  {
    "id": "lllllllama/rigorpilot-skills/repo-intake-and-plan",
    "skillId": "repo-intake-and-plan",
    "name": "repo-intake-and-plan",
    "source": "lllllllama/rigorpilot-skills",
    "commit": "47036640f38e06095a97fa35ffefb699df76288b",
    "path": "skills/repo-intake-and-plan",
    "official": false,
    "category": "knowledge-research",
    "installs": 513784,
    "descriptionZh": "扫描深度学习研究仓库并读取 README 与配置文件，梳理推理、评测和训练入口命令，输出最小可信复现计划。",
    "descriptionEn": "Scans deep learning repositories, extracts documented commands, classifies inference/eval/training targets, and drafts a minimal reproduction plan.",
    "keywords": [
      "仓库梳理",
      "复现计划",
      "深度学习",
      "repo intake"
    ]
  },
  {
    "id": "lllllllama/rigorpilot-skills/minimal-run-and-audit",
    "skillId": "minimal-run-and-audit",
    "name": "minimal-run-and-audit",
    "source": "lllllllama/rigorpilot-skills",
    "commit": "47036640f38e06095a97fa35ffefb699df76288b",
    "path": "skills/minimal-run-and-audit",
    "official": false,
    "category": "knowledge-research",
    "installs": 513719,
    "descriptionZh": "执行选定的最小冒烟测试、推理或评测命令，并将运行证据、指标与代码改动说明标准化记录至 `repro_outputs/`。",
    "descriptionEn": "Captures and audits evidence from selected smoke tests or documented inference/eval runs, writing standardized outputs to `repro_outputs/`.",
    "keywords": [
      "复现审计",
      "冒烟测试",
      "实验证据",
      "reproduction audit"
    ]
  },
  {
    "id": "lllllllama/rigorpilot-skills/env-and-assets-bootstrap",
    "skillId": "env-and-assets-bootstrap",
    "name": "env-and-assets-bootstrap",
    "source": "lllllllama/rigorpilot-skills",
    "commit": "47036640f38e06095a97fa35ffefb699df76288b",
    "path": "skills/env-and-assets-bootstrap",
    "official": false,
    "category": "knowledge-research",
    "installs": 513579,
    "descriptionZh": "为遵循 README 的深度学习复现任务保守准备 Conda 依赖环境、权重与数据集路径映射及缓存配置。",
    "descriptionEn": "Bootstraps conservative conda environments, checkpoint/dataset path assumptions, and cache hints for README-first deep learning reproduction.",
    "keywords": [
      "复现环境",
      "Conda配置",
      "权重数据集",
      "environment bootstrap"
    ]
  },
  {
    "id": "supabase/agent-skills/supabase-postgres-best-practices",
    "skillId": "supabase-postgres-best-practices",
    "name": "supabase-postgres-best-practices",
    "source": "supabase/agent-skills",
    "commit": "c9be0e931b7930f7d02126d04774d904c381e7d7",
    "path": "skills/supabase-postgres-best-practices",
    "official": true,
    "category": "developer-tools",
    "installs": 513247,
    "descriptionZh": "Supabase 官方 Postgres 最佳实践：表结构设计、索引优化、RLS 权限策略与查询调优（适用于所有 Postgres）。",
    "descriptionEn": "Official Supabase PostgreSQL best practices for schema design, indexing, RLS security, and query tuning.",
    "keywords": [
      "postgres",
      "postgresql",
      "supabase",
      "sql",
      "数据库"
    ]
  },
  {
    "id": "larksuite/cli/lark-base",
    "skillId": "lark-base",
    "name": "lark-base",
    "source": "larksuite/cli",
    "commit": "c5fbf1a52df77d5cb9cac2b1501770b2fb9af7d2",
    "path": "skills/lark-base",
    "official": false,
    "category": "integrations-sharing",
    "installs": 510910,
    "descriptionZh": "飞书多维表格（Base）技能：建表、字段、记录、视图、公式、仪表盘与自动化流程管理。",
    "descriptionEn": "Lark/Feishu Base skill for tables, fields, records, views, formulas, dashboards, and workflows.",
    "keywords": [
      "飞书",
      "feishu",
      "多维表格",
      "bitable",
      "lark"
    ]
  },
  {
    "id": "larksuite/cli/lark-shared",
    "skillId": "lark-shared",
    "name": "lark-shared",
    "source": "larksuite/cli",
    "commit": "71f8b946f483575999994023b31453eddf8110e8",
    "path": "skills/lark-shared",
    "official": false,
    "category": "integrations-sharing",
    "installs": 510463,
    "descriptionZh": "处理 `lark-cli` 跨模块通用的身份认证（用户或机器人）、登录注销、业务域权限申请及高风险操作确认规范。",
    "descriptionEn": "Handles shared `lark-cli` authentication, user vs. bot identity switching, domain scope authorization, and safety conventions.",
    "keywords": [
      "飞书CLI",
      "lark-cli",
      "身份认证",
      "权限配置"
    ]
  },
  {
    "id": "larksuite/cli/lark-drive",
    "skillId": "lark-drive",
    "name": "lark-drive",
    "source": "larksuite/cli",
    "commit": "c5fbf1a52df77d5cb9cac2b1501770b2fb9af7d2",
    "path": "skills/lark-drive",
    "official": false,
    "category": "integrations-sharing",
    "installs": 507848,
    "descriptionZh": "飞书云空间技能：上传下载文件、整理目录、管理权限、版本与导入本地文档。",
    "descriptionEn": "Lark/Feishu Drive skill for uploading/downloading files, managing folders, permissions, versions, and imports.",
    "keywords": [
      "飞书",
      "feishu",
      "云盘",
      "drive",
      "网盘"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-upgrade",
    "skillId": "remotion-upgrade",
    "name": "remotion-upgrade",
    "source": "remotion-dev/skills",
    "commit": "95b307d6c8b2de01548b5c8f8a1e396c18c83bbd",
    "path": "skills/remotion-upgrade",
    "official": true,
    "category": "developer-tools",
    "installs": 507740,
    "descriptionZh": "检查项目包管理器与 Lockfile，并通过 `npx remotion upgrade` 或手动升级 Remotion 及相关生态依赖版本。",
    "descriptionEn": "Upgrades Remotion and related packages cleanly after inspecting project manifests and lockfiles across package managers.",
    "keywords": [
      "Remotion升级",
      "依赖更新",
      "版本迁移",
      "package upgrade"
    ]
  },
  {
    "id": "larksuite/cli/lark-im",
    "skillId": "lark-im",
    "name": "lark-im",
    "source": "larksuite/cli",
    "commit": "c5fbf1a52df77d5cb9cac2b1501770b2fb9af7d2",
    "path": "skills/lark-im",
    "official": false,
    "category": "integrations-sharing",
    "installs": 507685,
    "descriptionZh": "飞书即时通讯技能：收发消息、搜索聊天记录、管理群聊成员、收发文件与交互卡片。",
    "descriptionEn": "Lark/Feishu messaging skill for sending messages, searching chats, managing groups, and interactive cards.",
    "keywords": [
      "飞书",
      "feishu",
      "群聊",
      "消息",
      "im"
    ]
  },
  {
    "id": "larksuite/cli/lark-sheets",
    "skillId": "lark-sheets",
    "name": "lark-sheets",
    "source": "larksuite/cli",
    "commit": "c5fbf1a52df77d5cb9cac2b1501770b2fb9af7d2",
    "path": "skills/lark-sheets",
    "official": false,
    "category": "integrations-sharing",
    "installs": 506956,
    "descriptionZh": "飞书电子表格技能：操作工作表、读写公式与样式、透视表、条件格式与批量更新。",
    "descriptionEn": "Lark/Feishu Sheets skill for spreadsheets, formulas, cell formatting, pivot tables, filters, and batch updates.",
    "keywords": [
      "飞书",
      "feishu",
      "表格",
      "sheets"
    ]
  },
  {
    "id": "larksuite/cli/lark-wiki",
    "skillId": "lark-wiki",
    "name": "lark-wiki",
    "source": "larksuite/cli",
    "commit": "c5fbf1a52df77d5cb9cac2b1501770b2fb9af7d2",
    "path": "skills/lark-wiki",
    "official": false,
    "category": "integrations-sharing",
    "installs": 506578,
    "descriptionZh": "飞书知识库技能：查询与创建知识空间、管理空间成员与组织多层文档节点结构。",
    "descriptionEn": "Lark/Feishu Wiki skill for managing knowledge spaces, members, and hierarchical document nodes.",
    "keywords": [
      "飞书",
      "feishu",
      "知识库",
      "wiki"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-multimedia",
    "skillId": "remotion-multimedia",
    "name": "remotion-multimedia",
    "source": "remotion-dev/skills",
    "commit": "95b307d6c8b2de01548b5c8f8a1e396c18c83bbd",
    "path": "skills/remotion-multimedia",
    "official": true,
    "category": "media-vision",
    "installs": 505221,
    "descriptionZh": "指导在 Remotion 中结合 Mediabunny 多媒体库在浏览器端获取音视频时长、分辨率及处理音视频元数据。",
    "descriptionEn": "Demonstrates using the Mediabunny library in Remotion to inspect audio durations, video dimensions, and browser-side multimedia.",
    "keywords": [
      "Mediabunny",
      "音视频解析",
      "Remotion多媒体",
      "media metadata"
    ]
  },
  {
    "id": "larksuite/cli/lark-whiteboard",
    "skillId": "lark-whiteboard",
    "name": "lark-whiteboard",
    "source": "larksuite/cli",
    "commit": "71f8b946f483575999994023b31453eddf8110e8",
    "path": "skills/lark-whiteboard",
    "official": false,
    "category": "integrations-sharing",
    "installs": 504632,
    "descriptionZh": "通过飞书 CLI 查询和编辑云文档中的飞书画板，支持导出画板预览图、读取原始节点结构及多种格式更新画板。",
    "descriptionEn": "Queries, exports, and updates Lark cloud document whiteboards via `lark-cli`, supporting preview images and raw node structures.",
    "keywords": [
      "飞书画板",
      "lark-cli",
      "画板导出",
      "Lark whiteboard"
    ]
  },
  {
    "id": "larksuite/cli/lark-task",
    "skillId": "lark-task",
    "name": "lark-task",
    "source": "larksuite/cli",
    "commit": "71f8b946f483575999994023b31453eddf8110e8",
    "path": "skills/lark-task",
    "official": false,
    "category": "integrations-sharing",
    "installs": 504504,
    "descriptionZh": "通过飞书 CLI 管理待办任务、子任务、项目清单、协作成员与附件，并支持注册和更新任务智能体记录。",
    "descriptionEn": "Manages Lark tasks, subtasks, task lists, collaborators, attachments, and task agents via `lark-cli`.",
    "keywords": [
      "飞书任务",
      "待办管理",
      "lark-cli",
      "Lark task"
    ]
  },
  {
    "id": "larksuite/cli/lark-calendar",
    "skillId": "lark-calendar",
    "name": "lark-calendar",
    "source": "larksuite/cli",
    "commit": "71f8b946f483575999994023b31453eddf8110e8",
    "path": "skills/lark-calendar",
    "official": false,
    "category": "integrations-sharing",
    "installs": 503461,
    "descriptionZh": "通过飞书 CLI 查看与创建日历日程、管理参会人、查询忙闲时段并预定公司会议室。",
    "descriptionEn": "Searches, creates, and updates Lark calendar events, checks free/busy slots, manages attendees, and books meeting rooms via `lark-cli`.",
    "keywords": [
      "飞书日历",
      "会议室预定",
      "日程管理",
      "Lark calendar"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-maps",
    "skillId": "remotion-maps",
    "name": "remotion-maps",
    "source": "remotion-dev/skills",
    "commit": "95b307d6c8b2de01548b5c8f8a1e396c18c83bbd",
    "path": "skills/remotion-maps",
    "official": true,
    "category": "media-vision",
    "installs": 501000,
    "descriptionZh": "提供在 Remotion 视频中制作静态卫星地图动画与 Mapbox 交互式地图镜头运镜的技术方案参考。",
    "descriptionEn": "Provides self-contained techniques for creating animated static satellite maps and Mapbox camera shots in Remotion.",
    "keywords": [
      "Remotion地图",
      "Mapbox动画",
      "地图运镜",
      "map animation"
    ]
  },
  {
    "id": "nextlevelbuilder/ui-ux-pro-max-skill/ui-ux-pro-max",
    "skillId": "ui-ux-pro-max",
    "name": "ui-ux-pro-max",
    "source": "nextlevelbuilder/ui-ux-pro-max-skill",
    "commit": "f2f7266b07805025421611656045e9b44b41e2eb",
    "path": ".claude/skills/ui-ux-pro-max",
    "official": false,
    "category": "ui-experience",
    "installs": 498585,
    "descriptionZh": "覆盖 Web、移动端与桌面端的全链路 UI/UX 设计与交互优化指南。",
    "descriptionEn": "Comprehensive UI/UX design intelligence for designing, building, and refining web, mobile, and desktop interfaces.",
    "keywords": [
      "ui/ux",
      "界面优化",
      "交互设计",
      "design system"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-studio",
    "skillId": "remotion-studio",
    "name": "remotion-studio",
    "source": "remotion-dev/skills",
    "commit": "95b307d6c8b2de01548b5c8f8a1e396c18c83bbd",
    "path": "skills/remotion-studio",
    "official": true,
    "category": "media-vision",
    "installs": 496885,
    "descriptionZh": "在创建或修改 Remotion 视频后启动 `npx remotion studio`，方便用户在浏览器或内置预览窗中实时审片与调整。",
    "descriptionEn": "Launches Remotion Studio (`npx remotion studio`) so users can preview video compositions and steer edits live.",
    "keywords": [
      "Remotion Studio",
      "视频预览",
      "实时调试",
      "video preview"
    ]
  },
  {
    "id": "vercel-labs/agent-skills/vercel-composition-patterns",
    "skillId": "vercel-composition-patterns",
    "name": "vercel-composition-patterns",
    "source": "vercel-labs/agent-skills",
    "commit": "5a37a6329fbad3666c3207392a6a7c0110e92efb",
    "path": "skills/composition-patterns",
    "official": true,
    "category": "ui-experience",
    "installs": 496731,
    "descriptionZh": "可扩展的 React 组件组合模式：重构泛滥的布尔 Props，设计清晰灵活的组件库 API。",
    "descriptionEn": "Scalable React composition patterns for refactoring boolean-prop sprawl and designing flexible component APIs.",
    "keywords": [
      "组件设计",
      "react组合",
      "component library",
      "vercel"
    ]
  },
  {
    "id": "prisma/skills/prisma-client-api",
    "skillId": "prisma-client-api",
    "name": "prisma-client-api",
    "source": "prisma/skills",
    "commit": "a6f192959cf43b08aa330fe1ffca090267215812",
    "path": "prisma-client-api",
    "official": true,
    "category": "developer-tools",
    "installs": 472035,
    "descriptionZh": "Prisma 官方 Client API 参考：模型查询、复杂过滤、关联操作、事务与类型安全客户端方法。",
    "descriptionEn": "Official Prisma Client API reference for model queries, filters, relations, transactions, and CRUD operations.",
    "keywords": [
      "prisma",
      "orm",
      "数据库查询",
      "typescript"
    ]
  },
  {
    "id": "pbakaus/impeccable/impeccable",
    "skillId": "impeccable",
    "name": "impeccable",
    "source": "pbakaus/impeccable",
    "commit": "b49177d32788f2dc585c42831d845dacf1ebed2c",
    "path": ".agent/skills/impeccable",
    "official": false,
    "category": "ui-experience",
    "installs": 470193,
    "descriptionZh": "前端界面精修技能：从设计构思、批评审计、简化结构到细节打磨与动效增强一站式提升。",
    "descriptionEn": "End-to-end frontend craft skill for designing, critiquing, auditing, simplifying, and polishing interfaces.",
    "keywords": [
      "界面精修",
      "设计审计",
      "frontend polish"
    ]
  },
  {
    "id": "prisma/skills/prisma-database-setup",
    "skillId": "prisma-database-setup",
    "name": "prisma-database-setup",
    "source": "prisma/skills",
    "commit": "8bc720f16102b3acce16e789c027f19b26492e87",
    "path": "prisma-database-setup",
    "official": true,
    "category": "developer-tools",
    "installs": 469425,
    "descriptionZh": "作为 `prisma-orm-setup` 的旧版兼容别名，仅在用户或旧集成显式点名时用于引导 Prisma ORM 数据库初始化。",
    "descriptionEn": "Deprecated compatibility alias for `prisma-orm-setup`, used only when explicitly invoked to initialize Prisma ORM with a database.",
    "keywords": [
      "Prisma",
      "数据库初始化",
      "兼容别名",
      "ORM setup"
    ]
  },
  {
    "id": "prisma/skills/prisma-cli",
    "skillId": "prisma-cli",
    "name": "prisma-cli",
    "source": "prisma/skills",
    "commit": "a6f192959cf43b08aa330fe1ffca090267215812",
    "path": "prisma-cli",
    "official": true,
    "category": "developer-tools",
    "installs": 468630,
    "descriptionZh": "Prisma 7 官方 CLI 技能：初始化、Schema 迁移、Client 生成与数据库同步工作流。",
    "descriptionEn": "Official Prisma 7 CLI skill covering `prisma init`, `generate`, `migrate`, and schema workflows.",
    "keywords": [
      "prisma",
      "迁移",
      "migrate",
      "cli"
    ]
  },
  {
    "id": "juliusbrussee/caveman/caveman-compress",
    "skillId": "caveman-compress",
    "name": "caveman-compress",
    "source": "juliusbrussee/caveman",
    "commit": "47c61be2d10a354f0c5cbe2b90959d24c06b16c6",
    "path": "plugins/caveman/skills/caveman-compress",
    "official": false,
    "category": "agents-workflows",
    "installs": 464512,
    "descriptionZh": "将 CLAUDE.md、记忆文档或待办列表无损压缩为高密度格式以减少输入 Token，并保留可读备份。",
    "descriptionEn": "Compresses memory files like CLAUDE.md or task lists into a compact format to save input tokens while keeping a readable backup.",
    "keywords": [
      "压缩记忆",
      "省token",
      "CLAUDE.md",
      "memory"
    ]
  },
  {
    "id": "juliusbrussee/caveman/caveman-commit",
    "skillId": "caveman-commit",
    "name": "caveman-commit",
    "source": "juliusbrussee/caveman",
    "commit": "47c61be2d10a354f0c5cbe2b90959d24c06b16c6",
    "path": "skills/caveman-commit",
    "official": false,
    "category": "agents-workflows",
    "installs": 461045,
    "descriptionZh": "按 Conventional Commits 规范生成直奔意图的极简 Git 提交说明。",
    "descriptionEn": "Generates ultra-concise Conventional Commits messages focused purely on change intent.",
    "keywords": [
      "git",
      "commit",
      "提交信息",
      "conventional commits"
    ]
  },
  {
    "id": "prisma/skills/prisma-postgres",
    "skillId": "prisma-postgres",
    "name": "prisma-postgres",
    "source": "prisma/skills",
    "commit": "8bc720f16102b3acce16e789c027f19b26492e87",
    "path": "prisma-postgres",
    "official": true,
    "category": "developer-tools",
    "installs": 460939,
    "descriptionZh": "作为 `prisma-postgres-setup` 的旧版兼容别名，仅在显式调用时引导创建并连接 Prisma Postgres 数据库。",
    "descriptionEn": "Deprecated compatibility alias for `prisma-postgres-setup`, retained for backward compatibility when explicitly invoked.",
    "keywords": [
      "Prisma Postgres",
      "数据库配置",
      "兼容别名",
      "PostgreSQL"
    ]
  },
  {
    "id": "obra/superpowers/brainstorming",
    "skillId": "brainstorming",
    "name": "brainstorming",
    "source": "obra/superpowers",
    "commit": "22f0b463e7a5e579904dd6211a520321035526f7",
    "path": "skills/brainstorming",
    "official": false,
    "category": "agents-workflows",
    "installs": 459472,
    "descriptionZh": "编码前必经的头脑风暴与方案探索流程：明确目标、对比方案并锁定设计再动手写代码。",
    "descriptionEn": "Structured pre-coding brainstorming workflow to clarify intent, explore alternatives, and lock down design before coding.",
    "keywords": [
      "头脑风暴",
      "方案设计",
      "superpowers",
      "ideation"
    ]
  },
  {
    "id": "juliusbrussee/caveman/caveman-review",
    "skillId": "caveman-review",
    "name": "caveman-review",
    "source": "juliusbrussee/caveman",
    "commit": "47c61be2d10a354f0c5cbe2b90959d24c06b16c6",
    "path": "skills/caveman-review",
    "official": false,
    "category": "agents-workflows",
    "installs": 457054,
    "descriptionZh": "高密度代码审查模式：每条问题单行呈现定位、根因与修复建议，快速审阅 PR 与 diff。",
    "descriptionEn": "Compressed PR and diff code review: one line per finding with exact location, issue, and fix.",
    "keywords": [
      "code review",
      "代码审查",
      "pr",
      "diff"
    ]
  },
  {
    "id": "prime-skills/runcomfy-agent-skills/nano-banana-2",
    "skillId": "nano-banana-2",
    "name": "nano-banana-2",
    "source": "prime-skills/runcomfy-agent-skills",
    "commit": "fca19ae084c2ae4667f5c8affbb99da5103d5832",
    "path": "nano-banana-2",
    "official": false,
    "category": "media-vision",
    "installs": 455683,
    "descriptionZh": "在 RunComfy 上调用 Google Nano Banana 2 模型进行快速图像生成，内置图内文字排版与构图提示词最佳实践。",
    "descriptionEn": "Generates images with Google Nano Banana 2 on RunComfy using documented prompting patterns for rapid iteration and in-image typography.",
    "keywords": [
      "Nano Banana 2",
      "RunComfy",
      "AI生图",
      "in-image typography"
    ]
  },
  {
    "id": "prisma/skills/prisma-postgres-setup",
    "skillId": "prisma-postgres-setup",
    "name": "prisma-postgres-setup",
    "source": "prisma/skills",
    "commit": "8bc720f16102b3acce16e789c027f19b26492e87",
    "path": "prisma-postgres-setup",
    "official": true,
    "category": "developer-tools",
    "installs": 455616,
    "descriptionZh": "为尚无数据库的应用通过 `create-db` 快速创建或复用托管 Prisma Postgres 实例，并完成连接配置以支持上线部署。",
    "descriptionEn": "Provisions or reuses a hosted Prisma Postgres database via `create-db` and connects it to an application ready for deployment.",
    "keywords": [
      "Prisma Postgres",
      "create-db",
      "托管数据库",
      "database setup"
    ]
  },
  {
    "id": "prisma/skills/prisma-driver-adapter-implementation",
    "skillId": "prisma-driver-adapter-implementation",
    "name": "prisma-driver-adapter-implementation",
    "source": "prisma/skills",
    "commit": "8bc720f16102b3acce16e789c027f19b26492e87",
    "path": "prisma-driver-adapter-implementation",
    "official": true,
    "category": "developer-tools",
    "installs": 455456,
    "descriptionZh": "为 Prisma ORM 7 SQL 驱动适配器开发与修改提供权威参考，涵盖事务生命周期、保存点钩子、结果映射及原始数据库错误透传。",
    "descriptionEn": "Reference for implementing and modifying Prisma ORM 7 SQL driver adapters, covering transactions, savepoints, result mapping, and error preservation.",
    "keywords": [
      "Prisma ORM 7",
      "Driver Adapter",
      "SQL适配器",
      "database driver"
    ]
  },
  {
    "id": "prisma/skills/prisma-upgrade-v7",
    "skillId": "prisma-upgrade-v7",
    "name": "prisma-upgrade-v7",
    "source": "prisma/skills",
    "commit": "8bc720f16102b3acce16e789c027f19b26492e87",
    "path": "prisma-upgrade-v7",
    "official": true,
    "category": "developer-tools",
    "installs": 455253,
    "descriptionZh": "提供从 Prisma ORM v6 迁移至 v7 的完整升级指南，解决破坏性变更、新客户端生成器及驱动适配器必选配置报错。",
    "descriptionEn": "Complete migration guide from Prisma ORM v6 to v7, resolving breaking changes, generator updates, and required driver adapter errors.",
    "keywords": [
      "Prisma升级",
      "Prisma v7",
      "版本迁移",
      "breaking changes"
    ]
  },
  {
    "id": "anthropics/skills/skill-creator",
    "skillId": "skill-creator",
    "name": "skill-creator",
    "source": "anthropics/skills",
    "commit": "e4bb5d960d87126ff3b3a8af1a104b7db67560ba",
    "path": "skills/skill-creator",
    "official": true,
    "category": "agents-workflows",
    "installs": 455191,
    "descriptionZh": "Anthropic 官方技能编写指南：从零创建、迭代优化与评测 Agent Skill 的结构与触发效果。",
    "descriptionEn": "Official Anthropic guide for creating, refining, and evaluating Agent Skills and their trigger accuracy.",
    "keywords": [
      "创建技能",
      "SKILL.md",
      "anthropic",
      "authoring"
    ]
  },
  {
    "id": "prime-skills/runcomfy-agent-skills/image-edit",
    "skillId": "image-edit",
    "name": "image-edit",
    "source": "prime-skills/runcomfy-agent-skills",
    "commit": "fca19ae084c2ae4667f5c8affbb99da5103d5832",
    "path": "image-edit",
    "official": false,
    "category": "media-vision",
    "installs": 455173,
    "descriptionZh": "在 RunComfy 上按图像编辑意图智能路由至 Nano Banana Edit、GPT Image 2 Edit、Flux Kontext Pro 或 Z-Image Turbo 局部重绘。",
    "descriptionEn": "Smartly routes image editing tasks on RunComfy to Nano Banana Edit, GPT Image 2 Edit, Flux Kontext Pro, or Z-Image Turbo Inpaint.",
    "keywords": [
      "AI修图",
      "图像编辑",
      "局部重绘",
      "RunComfy"
    ]
  },
  {
    "id": "prime-skills/runcomfy-agent-skills/nano-banana-edit",
    "skillId": "nano-banana-edit",
    "name": "nano-banana-edit",
    "source": "prime-skills/runcomfy-agent-skills",
    "commit": "fca19ae084c2ae4667f5c8affbb99da5103d5832",
    "path": "nano-banana-edit",
    "official": false,
    "category": "media-vision",
    "installs": 454926,
    "descriptionZh": "调用 RunComfy 上的 Google Nano Banana 2 编辑接口，实现主体身份保留、背景替换、空间语义局部改图与多达 20 张批量编辑。",
    "descriptionEn": "Edits images with Google Nano Banana 2 on RunComfy for identity preservation, background swaps, localized edits, and batch processing up to 20 images.",
    "keywords": [
      "Nano Banana Edit",
      "批量修图",
      "主体一致性",
      "image editing"
    ]
  },
  {
    "id": "prime-skills/runcomfy-agent-skills/flux-kontext",
    "skillId": "flux-kontext",
    "name": "flux-kontext",
    "source": "prime-skills/runcomfy-agent-skills",
    "commit": "fca19ae084c2ae4667f5c8affbb99da5103d5832",
    "path": "flux-kontext",
    "official": false,
    "category": "media-vision",
    "installs": 454716,
    "descriptionZh": "使用 RunComfy 上的 Flux 1 Kontext Pro 进行高保真单图局部精准编辑，并附带经过验证的提示词写法与参数规范。",
    "descriptionEn": "Performs precise, high-fidelity single-reference local image edits with Flux 1 Kontext Pro on RunComfy using proven prompting patterns.",
    "keywords": [
      "Flux Kontext",
      "局部精修",
      "RunComfy",
      "local image edit"
    ]
  },
  {
    "id": "prime-skills/runcomfy-agent-skills/wan-2-7",
    "skillId": "wan-2-7",
    "name": "wan-2-7",
    "source": "prime-skills/runcomfy-agent-skills",
    "commit": "fca19ae084c2ae4667f5c8affbb99da5103d5832",
    "path": "wan-2-7",
    "official": false,
    "category": "media-vision",
    "installs": 454145,
    "descriptionZh": "通过 RunComfy 调用 Wan 2.7 生成文生视频，支持多参考图条件控制、基于 `audio_url` 的口型同步与时长画幅参数配置。",
    "descriptionEn": "Generates text-to-video with Wan 2.7 on RunComfy, supporting multi-reference conditioning, audio-driven lip-sync, and prompt expansion.",
    "keywords": [
      "Wan 2.7",
      "文生视频",
      "口型同步",
      "RunComfy"
    ]
  },
  {
    "id": "prime-skills/runcomfy-agent-skills/gpt-image-edit",
    "skillId": "gpt-image-edit",
    "name": "gpt-image-edit",
    "source": "prime-skills/runcomfy-agent-skills",
    "commit": "fca19ae084c2ae4667f5c8affbb99da5103d5832",
    "path": "gpt-image-edit",
    "official": false,
    "category": "media-vision",
    "installs": 454028,
    "descriptionZh": "调用 RunComfy 上的 OpenAI GPT Image 2 编辑接口，擅长多语种图内文字改写、多达 10 张参考图合成与精准版式控制。",
    "descriptionEn": "Edits images using OpenAI GPT Image 2 on RunComfy, excelling at multilingual in-image text rewriting, layout precision, and multi-reference composition.",
    "keywords": [
      "GPT Image 2",
      "图内文字修改",
      "多图合成",
      "RunComfy"
    ]
  },
  {
    "id": "prime-skills/runcomfy-agent-skills/seedance-v2",
    "skillId": "seedance-v2",
    "name": "seedance-v2",
    "source": "prime-skills/runcomfy-agent-skills",
    "commit": "fca19ae084c2ae4667f5c8affbb99da5103d5832",
    "path": "seedance-v2",
    "official": false,
    "category": "media-vision",
    "installs": 453994,
    "descriptionZh": "在 RunComfy 上调用字节跳动 Seedance 2.0 Pro 生成电影感短视频，支持多图/视频/音频混合参考与音画同步口型生成。",
    "descriptionEn": "Generates cinematic short-form videos with ByteDance Seedance 2.0 Pro on RunComfy using multi-modal references and synchronized native audio.",
    "keywords": [
      "Seedance 2.0",
      "多模态视频",
      "音画同步",
      "RunComfy"
    ]
  },
  {
    "id": "prime-skills/runcomfy-agent-skills/happyhorse-1-0",
    "skillId": "happyhorse-1-0",
    "name": "happyhorse-1-0",
    "source": "prime-skills/runcomfy-agent-skills",
    "commit": "fca19ae084c2ae4667f5c8affbb99da5103d5832",
    "path": "happyhorse-1-0",
    "official": false,
    "category": "media-vision",
    "installs": 453894,
    "descriptionZh": "通过 RunComfy 调用 HappyHorse 1.0 生成原生 1080p 同步有声视频，支持多镜头角色一致性与 6 种语言提示词。",
    "descriptionEn": "Generates native 1080p videos with synchronized audio and multi-shot character consistency via HappyHorse 1.0 on RunComfy.",
    "keywords": [
      "HappyHorse 1.0",
      "有声视频",
      "多镜头一致",
      "RunComfy"
    ]
  },
  {
    "id": "prime-skills/runcomfy-agent-skills/flux-2-klein",
    "skillId": "flux-2-klein",
    "name": "flux-2-klein",
    "source": "prime-skills/runcomfy-agent-skills",
    "commit": "fca19ae084c2ae4667f5c8affbb99da5103d5832",
    "path": "flux-2-klein",
    "official": false,
    "category": "media-vision",
    "installs": 453733,
    "descriptionZh": "调用 RunComfy 上的蒸馏加速模型 Flux 2 Klein 实现亚秒级出图与多参考品牌风格化生成，内置步数调优策略。",
    "descriptionEn": "Generates sub-second images and multi-reference brand visuals with Flux 2 Klein on RunComfy using subject-first prompting and step-count tuning.",
    "keywords": [
      "Flux 2 Klein",
      "极速生图",
      "品牌视觉",
      "RunComfy"
    ]
  },
  {
    "id": "prisma/skills/prisma-compute",
    "skillId": "prisma-compute",
    "name": "prisma-compute",
    "source": "prisma/skills",
    "commit": "8bc720f16102b3acce16e789c027f19b26492e87",
    "path": "prisma-compute",
    "official": true,
    "category": "developer-tools",
    "installs": 450320,
    "descriptionZh": "使用 Prisma 8 CLI 在 Prisma Compute 上部署和运维应用，涵盖 `prisma deploy`、Composer 配置、Git 推送部署、日志查看、回滚与环境变量管理。",
    "descriptionEn": "Deploys and operates applications on Prisma Compute via the Prisma 8 CLI, managing preview stages, logs, rollbacks, domains, and env vars.",
    "keywords": [
      "Prisma Compute",
      "Prisma 8",
      "应用部署",
      "云托管"
    ]
  },
  {
    "id": "prisma/skills/prisma-mongodb-upgrade",
    "skillId": "prisma-mongodb-upgrade",
    "name": "prisma-mongodb-upgrade",
    "source": "prisma/skills",
    "commit": "8bc720f16102b3acce16e789c027f19b26492e87",
    "path": "prisma-mongodb-upgrade",
    "official": true,
    "category": "developer-tools",
    "installs": 448695,
    "descriptionZh": "为停留在 Prisma ORM v6 的 MongoDB 项目提供决策与迁移指南，说明无 v7 升级路径的限制及向 Prisma 8 演进的方案。",
    "descriptionEn": "Provides upgrade decision and migration guidance for Prisma ORM v6 MongoDB projects, addressing the lack of v7 support and moves to Prisma 8.",
    "keywords": [
      "Prisma MongoDB",
      "版本迁移",
      "Prisma 8",
      "upgrade guide"
    ]
  },
  {
    "id": "juliusbrussee/caveman/caveman-help",
    "skillId": "caveman-help",
    "name": "caveman-help",
    "source": "juliusbrussee/caveman",
    "commit": "c5fea1e0b4f1a619f1c92f0ca5faa78d746bff97",
    "path": "skills/caveman-help",
    "official": false,
    "category": "agents-workflows",
    "installs": 446650,
    "descriptionZh": "响应 `/caveman-help` 指令，以极简风格输出三大 Caveman 精简表达模式及其触发命令的速查卡。",
    "descriptionEn": "Displays a one-shot quick-reference card summarizing the three caveman response compression modes and their slash commands.",
    "keywords": [
      "Caveman模式",
      "提示词精简",
      "速查卡",
      "token saving"
    ]
  },
  {
    "id": "prime-skills/runcomfy-agent-skills/kling-3-0",
    "skillId": "kling-3-0",
    "name": "kling-3-0",
    "source": "prime-skills/runcomfy-agent-skills",
    "commit": "fca19ae084c2ae4667f5c8affbb99da5103d5832",
    "path": "kling-3-0",
    "official": false,
    "category": "media-vision",
    "installs": 431017,
    "descriptionZh": "在 RunComfy 上调用快手可灵 Kling 3.0 全部六个文生视频与图生视频接口，覆盖标准、专业与 4K 档位及多镜头原生有声生成。",
    "descriptionEn": "Runs Kuaishou Kling 3.0 video generation on RunComfy across Standard, Pro, and 4K tiers for multi-shot text-to-video and image-to-video.",
    "keywords": [
      "Kling 3.0",
      "可灵视频",
      "4K视频生成",
      "RunComfy"
    ]
  },
  {
    "id": "uizze/uizze/uizze-ui",
    "skillId": "uizze-ui",
    "name": "uizze-ui",
    "source": "uizze/uizze",
    "commit": "63e3b0903250dcbefbd13dbcd212afadafc52850",
    "path": "skills/uizze-ui",
    "official": false,
    "category": "ui-experience",
    "installs": 408616,
    "descriptionZh": "结合本地项目代码与 uizze.com 提供的真实应用案例、设计系统、授权字体、图标与交互资源打造高质感 UI/UX 界面。",
    "descriptionEn": "Builds and refines UI/UX using project code alongside real app examples, design systems, licensed fonts, icons, and interaction patterns from uizze.com.",
    "keywords": [
      "UI设计",
      "设计系统",
      "前端质感",
      "UIZZE"
    ]
  },
  {
    "id": "juliusbrussee/caveman/caveman-stats",
    "skillId": "caveman-stats",
    "name": "caveman-stats",
    "source": "juliusbrussee/caveman",
    "commit": "c5fea1e0b4f1a619f1c92f0ca5faa78d746bff97",
    "path": "plugins/caveman/skills/caveman-stats",
    "official": false,
    "category": "agents-workflows",
    "installs": 408113,
    "descriptionZh": "响应 `/caveman-stats` 指令展示当前 Claude Code 会话记录的输出与缓存读取 Token 消耗及模式归因报告。",
    "descriptionEn": "Reports recorded output and cache-read token usage and mode attribution for the current Claude Code session via `/caveman-stats`.",
    "keywords": [
      "Token统计",
      "Caveman统计",
      "会话用量",
      "usage stats"
    ]
  },
  {
    "id": "flowkit-labs/skills/website-builder",
    "skillId": "website-builder",
    "name": "website-builder",
    "source": "flowkit-labs/skills",
    "commit": "90c852bee7aaf90a914b0ac066264a12690ed8ac",
    "path": "website-builder",
    "official": false,
    "category": "ui-experience",
    "installs": 404070,
    "descriptionZh": "根据自然语言描述快速构建并预览托管式企业官网、落地页、电商商城或客户门户，支持预约、结账、会员系统及上线后自动化流程。",
    "descriptionEn": "Builds and previews hosted business websites, landing pages, stores, or customer portals from plain-language briefs with bookings, checkout, and automations.",
    "keywords": [
      "网站生成",
      "落地页",
      "在线商城",
      "website builder"
    ]
  },
  {
    "id": "juliusbrussee/caveman/cavecrew",
    "skillId": "cavecrew",
    "name": "cavecrew",
    "source": "juliusbrussee/caveman",
    "commit": "c5fea1e0b4f1a619f1c92f0ca5faa78d746bff97",
    "path": "plugins/caveman/skills/cavecrew",
    "official": false,
    "category": "agents-workflows",
    "installs": 402148,
    "descriptionZh": "指导何时将代码定位、小范围修改与差异审查任务委派给极简输出的子智能体 `cavecrew-investigator/builder/reviewer` 以节省主上下文。",
    "descriptionEn": "Guides delegating code search, small edits, and diff reviews to token-compressed `cavecrew` subagent presets to preserve main context.",
    "keywords": [
      "子智能体委派",
      "上下文压缩",
      "Cavecrew",
      "subagent presets"
    ]
  },
  {
    "id": "supabase/agent-skills/supabase",
    "skillId": "supabase",
    "name": "supabase",
    "source": "supabase/agent-skills",
    "commit": "c9be0e931b7930f7d02126d04774d904c381e7d7",
    "path": "skills/supabase",
    "official": true,
    "category": "developer-tools",
    "installs": 385854,
    "descriptionZh": "Supabase 全家桶官方技能：涵盖数据库、Auth 鉴权、Edge Functions、Realtime、Storage 与向量检索。",
    "descriptionEn": "Official Supabase all-in-one skill covering Database, Auth, Edge Functions, Realtime, Storage, and Vectors.",
    "keywords": [
      "supabase",
      "baas",
      "auth",
      "全栈"
    ]
  },
  {
    "id": "lllllllama/rigorpilot-skills/ai-research-explore",
    "skillId": "ai-research-explore",
    "name": "ai-research-explore",
    "source": "lllllllama/rigorpilot-skills",
    "commit": "47036640f38e06095a97fa35ffefb699df76288b",
    "path": "skills/ai-research-explore",
    "official": false,
    "category": "knowledge-research",
    "installs": 375063,
    "descriptionZh": "针对已确定任务、数据集与基线的深度学习研究课题，开展可审计的候选创新探索、思路筛选、公平对比与受控实验记录。",
    "descriptionEn": "Guides auditable candidate exploration on top of an existing baseline in deep learning research with idea gating, fair comparisons, and `explore_outputs/` logs.",
    "keywords": [
      "深度学习探索",
      "科研实验",
      "消融对比",
      "AI research"
    ]
  },
  {
    "id": "lllllllama/rigorpilot-skills/analyze-project",
    "skillId": "analyze-project",
    "name": "analyze-project",
    "source": "lllllllama/rigorpilot-skills",
    "commit": "47036640f38e06095a97fa35ffefb699df76288b",
    "path": "skills/analyze-project",
    "official": false,
    "category": "knowledge-research",
    "installs": 374929,
    "descriptionZh": "以只读方式深入剖析深度学习研究仓库，梳理模型结构、训练推理入口、配置项与潜在实现隐患，不修改代码也不运行重任务。",
    "descriptionEn": "Performs read-only analysis of deep learning research repos, inspecting model architectures, entrypoints, configs, and suspicious patterns without modifying code.",
    "keywords": [
      "科研代码分析",
      "模型结构",
      "只读审计",
      "repo analysis"
    ]
  },
  {
    "id": "lllllllama/rigorpilot-skills/ai-research-reproduction",
    "skillId": "ai-research-reproduction",
    "name": "ai-research-reproduction",
    "source": "lllllllama/rigorpilot-skills",
    "commit": "47036640f38e06095a97fa35ffefb699df76288b",
    "path": "skills/ai-research-reproduction",
    "official": false,
    "category": "knowledge-research",
    "installs": 374670,
    "descriptionZh": "协调推进 README 优先的深度学习论文仓库端到端复现流程，涵盖仓库接管、环境配置、最小可信运行、证据留痕与标准化归档。",
    "descriptionEn": "Orchestrates end-to-end, README-first deep learning repo reproduction from intake and setup to trusted execution, conservative patching, and `repro_outputs/` reporting.",
    "keywords": [
      "论文代码复现",
      "端到端复现",
      "实验归档",
      "DL reproduction"
    ]
  },
  {
    "id": "lllllllama/rigorpilot-skills/safe-debug",
    "skillId": "safe-debug",
    "name": "safe-debug",
    "source": "lllllllama/rigorpilot-skills",
    "commit": "47036640f38e06095a97fa35ffefb699df76288b",
    "path": "skills/safe-debug",
    "official": false,
    "category": "knowledge-research",
    "installs": 374315,
    "descriptionZh": "针对深度学习训练或推理中的 CUDA OOM、权重加载失败、张量维度不匹配与 NaN Loss 等报错提供保守诊断，避免破坏实验基线。",
    "descriptionEn": "Conservatively diagnoses deep learning failures like CUDA OOM, checkpoint errors, shape mismatches, and NaN losses before applying isolated debug fixes.",
    "keywords": [
      "训练排障",
      "CUDA OOM",
      "NaN排查",
      "deep learning debug"
    ]
  },
  {
    "id": "lllllllama/rigorpilot-skills/explore-code",
    "skillId": "explore-code",
    "name": "explore-code",
    "source": "lllllllama/rigorpilot-skills",
    "commit": "47036640f38e06095a97fa35ffefb699df76288b",
    "path": "skills/explore-code",
    "official": false,
    "category": "knowledge-research",
    "installs": 374271,
    "descriptionZh": "在独立分支或工作树上实施经授权的深度学习模型改进实验，如模块移植、主干网络适配、LoRA 接入与可回滚记录。",
    "descriptionEn": "Implements authorized, rollback-aware candidate changes on isolated branches—such as module transplants, backbone adaptation, or LoRA additions—logged to `explore_outputs/`.",
    "keywords": [
      "模型改进",
      "LoRA适配",
      "模块移植",
      "isolated experiment"
    ]
  },
  {
    "id": "lllllllama/rigorpilot-skills/run-train",
    "skillId": "run-train",
    "name": "run-train",
    "source": "lllllllama/rigorpilot-skills",
    "commit": "47036640f38e06095a97fa35ffefb699df76288b",
    "path": "skills/run-train",
    "official": false,
    "category": "knowledge-research",
    "installs": 374007,
    "descriptionZh": "保守执行深度学习仓库的启动校验、短程试训、正式训练或断点续训命令，并将命令、随机种子、日志、权重与指标写入 `train_outputs/`。",
    "descriptionEn": "Conservatively runs documented training commands for startup checks, short runs, full kickoffs, or resumes while logging checkpoints and metrics to `train_outputs/`.",
    "keywords": [
      "模型训练",
      "断点续训",
      "实验记录",
      "training runner"
    ]
  },
  {
    "id": "stablyai/orca/orca-cli",
    "skillId": "orca-cli",
    "name": "orca-cli",
    "source": "stablyai/orca",
    "commit": "f225e887ba7da6d6eddcc43dc0e3964b6d540cc6",
    "path": "skills/orca-cli",
    "official": false,
    "category": "agents-workflows",
    "installs": 369597,
    "descriptionZh": "通过 `orca` CLI 管理 Orca 工作树、目录上下文、终端、自动化任务及内嵌浏览器，支持跨智能体交接与远端消息通信。",
    "descriptionEn": "Operates Orca worktrees, terminals, automations, comments, and embedded browsers via `orca` CLI, enabling agent handoffs and messaging.",
    "keywords": [
      "Orca CLI",
      "工作树管理",
      "多智能体协作",
      "worktree terminal"
    ]
  },
  {
    "id": "emilkowalski/skills/review-animations",
    "skillId": "review-animations",
    "name": "review-animations",
    "source": "emilkowalski/skills",
    "commit": "64eb3deb9a5fbfa041faf783e0bc3fd635872e9c",
    "path": "skills/review-animations",
    "official": false,
    "category": "ui-experience",
    "installs": 369041,
    "descriptionZh": "高标准动效代码审查：识别多余动画、生硬缓动曲线与交互卡顿并给出精细调整建议。",
    "descriptionEn": "Reviews UI animation and motion code against high design-engineering craft standards.",
    "keywords": [
      "动画审查",
      "缓动曲线",
      "motion",
      "animation"
    ]
  },
  {
    "id": "obra/superpowers/systematic-debugging",
    "skillId": "systematic-debugging",
    "name": "systematic-debugging",
    "source": "obra/superpowers",
    "commit": "22f0b463e7a5e579904dd6211a520321035526f7",
    "path": "skills/systematic-debugging",
    "official": false,
    "category": "agents-workflows",
    "installs": 367215,
    "descriptionZh": "系统化调试方法论：在提出任何修复前先收集证据、复现问题并逐层定位根本原因。",
    "descriptionEn": "Systematic debugging discipline: gather evidence, reproduce reliably, and pinpoint root cause before proposing fixes.",
    "keywords": [
      "系统调试",
      "根因分析",
      "superpowers",
      "debugging"
    ]
  },
  {
    "id": "emilkowalski/skills/apple-design",
    "skillId": "apple-design",
    "name": "apple-design",
    "source": "emilkowalski/skills",
    "commit": "f2a50de0df80919bea4a498af1c7d2b38bce5ebf",
    "path": "skills/apple-design",
    "official": false,
    "category": "ui-experience",
    "installs": 364502,
    "descriptionZh": "将 Apple 的界面设计与物理动效哲学引入 Web 开发，指导手势交互、弹簧动画、半透明材质层次、排版光学字号及减弱动态效果适配。",
    "descriptionEn": "Applies Apple's interface design and fluid physical motion principles to the web, covering gestures, springs, depth, typography, and reduced-motion.",
    "keywords": [
      "Apple设计规范",
      "弹簧动画",
      "手势交互",
      "Web UI"
    ]
  },
  {
    "id": "stablyai/orca/orchestration",
    "skillId": "orchestration",
    "name": "orchestration",
    "source": "stablyai/orca",
    "commit": "f225e887ba7da6d6eddcc43dc0e3964b6d540cc6",
    "path": "skills/orchestration",
    "official": false,
    "category": "agents-workflows",
    "installs": 363006,
    "descriptionZh": "将代码修改或跨模型协同任务拆分并发派给多个 Orca 工作智能体，通过任务 DAG、决策门控与独立工作树并行执行并回收结果。",
    "descriptionEn": "Parallelizes and supervises work across separate Orca worker agents and worktrees using task DAGs, decision gates, and cross-agent delegation.",
    "keywords": [
      "Orca编排",
      "多智能体并行",
      "任务DAG",
      "agent orchestration"
    ]
  },
  {
    "id": "emilkowalski/skills/animation-vocabulary",
    "skillId": "animation-vocabulary",
    "name": "animation-vocabulary",
    "source": "emilkowalski/skills",
    "commit": "f2a50de0df80919bea4a498af1c7d2b38bce5ebf",
    "path": "skills/animation-vocabulary",
    "official": false,
    "category": "ui-experience",
    "installs": 341144,
    "descriptionZh": "Web 动效术语反向词典：根据用户对页面动态效果的口语化描述，精准反查并给出如 Pop in、Rubber-banding 等专业动效名称。",
    "descriptionEn": "Reverse-lookup glossary that translates vague descriptions of web motion effects into exact animation terminology for prompting or design specs.",
    "keywords": [
      "动效术语",
      "动画词典",
      "交互词汇",
      "animation glossary"
    ]
  },
  {
    "id": "emilkowalski/skills/improve-animations",
    "skillId": "improve-animations",
    "name": "improve-animations",
    "source": "emilkowalski/skills",
    "commit": "f2a50de0df80919bea4a498af1c7d2b38bce5ebf",
    "path": "skills/improve-animations",
    "official": false,
    "category": "ui-experience",
    "installs": 331456,
    "descriptionZh": "以资深动效顾问视角只读巡检项目代码库中的动画实现，输出按优先级排序的动效审计报告与可直接交付执行的改造方案。",
    "descriptionEn": "Audits a codebase's existing animations in read-only mode and produces prioritized, self-contained motion improvement plans for implementation.",
    "keywords": [
      "动效审计",
      "动画优化",
      "交互体验",
      "motion audit"
    ]
  },
  {
    "id": "obra/superpowers/writing-plans",
    "skillId": "writing-plans",
    "name": "writing-plans",
    "source": "obra/superpowers",
    "commit": "22f0b463e7a5e579904dd6211a520321035526f7",
    "path": "skills/writing-plans",
    "official": false,
    "category": "agents-workflows",
    "installs": 331115,
    "descriptionZh": "将需求或规格拆解为步骤清晰、可验证、可执行的多阶段工程实施计划。",
    "descriptionEn": "Breaks down requirements or specs into concrete, verifiable, multi-step implementation plans before touching code.",
    "keywords": [
      "实施计划",
      "任务拆解",
      "superpowers",
      "planning"
    ]
  },
  {
    "id": "neondatabase/agent-skills/neon-postgres",
    "skillId": "neon-postgres",
    "name": "neon-postgres",
    "source": "neondatabase/agent-skills",
    "commit": "d3601d9e1f9398b96a1ee25047bafba5f04199eb",
    "path": "plugins/neon-postgres/skills/neon-postgres",
    "official": true,
    "category": "developer-tools",
    "installs": 331026,
    "descriptionZh": "Neon Serverless Postgres 官方指南：连接池配置、Schema 迁移与数据库分支（Branching）实践。",
    "descriptionEn": "Official Neon Postgres guide covering pooled vs direct connections, schema migrations, and database branching.",
    "keywords": [
      "neon",
      "postgres",
      "serverless",
      "数据库分支"
    ]
  },
  {
    "id": "emilkowalski/skills/find-animation-opportunities",
    "skillId": "find-animation-opportunities",
    "name": "find-animation-opportunities",
    "source": "emilkowalski/skills",
    "commit": "f2a50de0df80919bea4a498af1c7d2b38bce5ebf",
    "path": "skills/find-animation-opportunities",
    "official": false,
    "category": "ui-experience",
    "installs": 311818,
    "descriptionZh": "只读扫描代码库或界面以发掘适合增强反馈的动效切入点并剔除多余动画，给出精确的动效参数建议而不直接改动源码。",
    "descriptionEn": "Scans a codebase or UI in read-only mode to propose high-value animation opportunities with exact motion values while rejecting unnecessary motion.",
    "keywords": [
      "动效发掘",
      "微交互",
      "界面活力",
      "motion opportunities"
    ]
  },
  {
    "id": "obra/superpowers/using-superpowers",
    "skillId": "using-superpowers",
    "name": "using-superpowers",
    "source": "obra/superpowers",
    "commit": "22f0b463e7a5e579904dd6211a520321035526f7",
    "path": "skills/using-superpowers",
    "official": false,
    "category": "agents-workflows",
    "installs": 311417,
    "descriptionZh": "在每次对话开始时建立 Skill 检索与强制调用机制，确保在回复或追问之前先激活匹配的任务工作流。",
    "descriptionEn": "Establishes conversation-start skill discovery and mandatory invocation rules before issuing any response or clarifying question.",
    "keywords": [
      "Superpowers",
      "Skill调度",
      "对话规则",
      "workflow discipline"
    ]
  },
  {
    "id": "obra/superpowers/verification-before-completion",
    "skillId": "verification-before-completion",
    "name": "verification-before-completion",
    "source": "obra/superpowers",
    "commit": "22f0b463e7a5e579904dd6211a520321035526f7",
    "path": "skills/verification-before-completion",
    "official": false,
    "category": "agents-workflows",
    "installs": 307803,
    "descriptionZh": "交付前强制验证清单：宣称完成、修复或通过前必须实际执行构建与测试命令并用结果佐证。",
    "descriptionEn": "Pre-completion verification gate requiring real command execution and evidence before claiming work is fixed or passing.",
    "keywords": [
      "交付验证",
      "验收检查",
      "superpowers",
      "verification"
    ]
  },
  {
    "id": "obra/superpowers/test-driven-development",
    "skillId": "test-driven-development",
    "name": "test-driven-development",
    "source": "obra/superpowers",
    "commit": "22f0b463e7a5e579904dd6211a520321035526f7",
    "path": "skills/test-driven-development",
    "official": false,
    "category": "agents-workflows",
    "installs": 307372,
    "descriptionZh": "Superpowers 体系下的严格 TDD 纪律，确保每个新功能与缺陷修复都有自动化测试兜底。",
    "descriptionEn": "Strict test-driven development discipline from Superpowers ensuring automated test coverage before implementation code.",
    "keywords": [
      "测试驱动",
      "tdd",
      "superpowers",
      "testing"
    ]
  },
  {
    "id": "obra/superpowers/requesting-code-review",
    "skillId": "requesting-code-review",
    "name": "requesting-code-review",
    "source": "obra/superpowers",
    "commit": "22f0b463e7a5e579904dd6211a520321035526f7",
    "path": "skills/requesting-code-review",
    "official": false,
    "category": "agents-workflows",
    "installs": 306798,
    "descriptionZh": "在完成功能或合并 PR 前发起结构化代码自检与评审，核对改动是否满足全部验收要求。",
    "descriptionEn": "Structured pre-merge code review workflow to verify completed tasks and major features meet all requirements.",
    "keywords": [
      "代码评审",
      "合并前检查",
      "superpowers",
      "review"
    ]
  },
  {
    "id": "vercel-labs/agent-skills/vercel-react-native-skills",
    "skillId": "vercel-react-native-skills",
    "name": "vercel-react-native-skills",
    "source": "vercel-labs/agent-skills",
    "commit": "5a37a6329fbad3666c3207392a6a7c0110e92efb",
    "path": "skills/react-native-skills",
    "official": true,
    "category": "ui-experience",
    "installs": 304525,
    "descriptionZh": "React Native 与 Expo 移动应用最佳实践，涵盖列表性能、导航、原生模块与跨端适配。",
    "descriptionEn": "Official React Native and Expo best practices for building smooth, performant mobile applications.",
    "keywords": [
      "react native",
      "expo",
      "移动端",
      "mobile"
    ]
  },
  {
    "id": "higgsfield-ai/skills/higgsfield-generate",
    "skillId": "higgsfield-generate",
    "name": "higgsfield-generate",
    "source": "higgsfield-ai/skills",
    "commit": "27000402070db19d958789d05b3b52b6f4718d7c",
    "path": "higgsfield-generate",
    "official": false,
    "category": "media-vision",
    "installs": 288186,
    "descriptionZh": "通过 Higgsfield AI 一站式生成图像、GIF/SVG、视频、3D 模型与音频，默认集成 GPT Image 2.6、Seedance 2.5 与 Nano Banana 2 等模型。",
    "descriptionEn": "Generates images, animated GIFs, SVGs, videos, 3D assets, and audio via Higgsfield AI using GPT Image 2.6, Seedance 2.5, and Seed Audio.",
    "keywords": [
      "Higgsfield",
      "多模态生成",
      "视频与3D",
      "media generation"
    ]
  },
  {
    "id": "obra/superpowers/executing-plans",
    "skillId": "executing-plans",
    "name": "executing-plans",
    "source": "obra/superpowers",
    "commit": "22f0b463e7a5e579904dd6211a520321035526f7",
    "path": "skills/executing-plans",
    "official": false,
    "category": "agents-workflows",
    "installs": 286908,
    "descriptionZh": "在用户选择当前会话直接执行或无子智能体可用时，指导主智能体逐项按计划内联完成实现，并在分支收尾时统一审查。",
    "descriptionEn": "Guides inline, task-by-task execution of an implementation plan within the current session followed by a whole-branch review.",
    "keywords": [
      "计划执行",
      "内联开发",
      "Superpowers",
      "plan execution"
    ]
  },
  {
    "id": "emilkowalski/skills/animate",
    "skillId": "animate",
    "name": "animate",
    "source": "emilkowalski/skills",
    "commit": "f2a50de0df80919bea4a498af1c7d2b38bce5ebf",
    "path": "skills/animate",
    "official": false,
    "category": "ui-experience",
    "installs": 284181,
    "descriptionZh": "从零决策并编码实现界面动效，按顺序确定是否需要动画、技术选型、驱动属性、缓动曲线与中断退出行为。",
    "descriptionEn": "Designs and implements UI animations from scratch, deciding necessity, tooling, properties, easing curves, interruption, and exit behavior.",
    "keywords": [
      "动画实现",
      "缓动曲线",
      "交互动效",
      "UI animation"
    ]
  },
  {
    "id": "emilkowalski/skills/pick-ui-library",
    "skillId": "pick-ui-library",
    "name": "pick-ui-library",
    "source": "emilkowalski/skills",
    "commit": "f2a50de0df80919bea4a498af1c7d2b38bce5ebf",
    "path": "skills/pick-ui-library",
    "official": false,
    "category": "ui-experience",
    "installs": 284072,
    "descriptionZh": "依据 Emil Kowalski 精选前端生态清单，为弹窗、提示框、抽屉、命令面板、图表、虚拟列表、拖拽与状态管理匹配最佳开源库。",
    "descriptionEn": "Recommends frontend libraries from Emil Kowalski's curated list for primitives, toasts, drawers, command menus, charts, virtualization, and state.",
    "keywords": [
      "UI组件库选型",
      "前端生态",
      "React库",
      "UI library"
    ]
  },
  {
    "id": "neondatabase/agent-skills/neon",
    "skillId": "neon",
    "name": "neon",
    "source": "neondatabase/agent-skills",
    "commit": "13b4b84e425757c261eff578f414f3479c8505df",
    "path": "plugins/antigravity/skills/neon",
    "official": true,
    "category": "developer-tools",
    "installs": 283825,
    "descriptionZh": "全面概览基于 Lakebase Postgres 的 Neon 云后端原语（认证、对象存储、函数、AI 网关与实时通信），并指导 CLI、MCP 配置及分支优先工作流。",
    "descriptionEn": "Covers Neon's cloud backend primitives around Lakebase Postgres—Auth, Object Storage, Functions, AI Gateway, and Realtime—plus CLI and branch workflows.",
    "keywords": [
      "Neon",
      "Serverless Postgres",
      "分支工作流",
      "cloud backend"
    ]
  },
  {
    "id": "coreyhaines31/marketingskills/copywriting",
    "skillId": "copywriting",
    "name": "copywriting",
    "source": "coreyhaines31/marketingskills",
    "commit": "8fd2fcade2fd6629026e9dfe6d133b55b36968b9",
    "path": "skills/copywriting",
    "official": false,
    "category": "knowledge-research",
    "installs": 282228,
    "descriptionZh": "高转化产品文案撰写与改写技能：打磨官网首页、落地页、定价页与功能卖点标题。",
    "descriptionEn": "High-converting product copywriting guide for homepages, landing pages, pricing pages, and feature messaging.",
    "keywords": [
      "文案",
      "落地页",
      "landing page",
      "营销写作"
    ]
  },
  {
    "id": "obra/superpowers/subagent-driven-development",
    "skillId": "subagent-driven-development",
    "name": "subagent-driven-development",
    "source": "obra/superpowers",
    "commit": "22f0b463e7a5e579904dd6211a520321035526f7",
    "path": "skills/subagent-driven-development",
    "official": false,
    "category": "agents-workflows",
    "installs": 280674,
    "descriptionZh": "利用子智能体并行推进独立开发任务，按计划分工执行并汇总验收结果。",
    "descriptionEn": "Coordinates subagents to execute independent implementation tasks in parallel within a session.",
    "keywords": [
      "子智能体",
      "并行开发",
      "superpowers",
      "subagent"
    ]
  },
  {
    "id": "coreyhaines31/marketingskills/seo-audit",
    "skillId": "seo-audit",
    "name": "seo-audit",
    "source": "coreyhaines31/marketingskills",
    "commit": "8fd2fcade2fd6629026e9dfe6d133b55b36968b9",
    "path": "skills/seo-audit",
    "official": false,
    "category": "knowledge-research",
    "installs": 279753,
    "descriptionZh": "系统化 SEO 诊断与排查技能：定位流量下滑、收录障碍、Canonical 与多语言 Hreflang 配置问题。",
    "descriptionEn": "Structured SEO audit skill for diagnosing traffic drops, indexing issues, canonicals, and hreflang setups.",
    "keywords": [
      "seo",
      "搜索引擎优化",
      "流量诊断",
      "收录"
    ]
  },
  {
    "id": "wind-alice/alicemarket/wind-mcp-skill",
    "skillId": "wind-mcp-skill",
    "name": "wind-mcp-skill",
    "source": "wind-alice/alicemarket",
    "commit": "ab8fa4cfc7904fa28d2a7297cd293d192eda3b5e",
    "path": "skills/wind-mcp-skill",
    "official": false,
    "category": "knowledge-research",
    "installs": 276775,
    "descriptionZh": "接入万得（Wind）权威金融数据库，支持 A 股/港股/美股选股、行情、财报估值、基金 ETF、宏观经济与量化指标查询及验证。",
    "descriptionEn": "Queries and verifies authoritative global financial market data from Wind across equities, funds, indices, bonds, announcements, and macroeconomics.",
    "keywords": [
      "万得Wind",
      "金融数据",
      "A股港股美股",
      "financial research"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-license",
    "skillId": "remotion-license",
    "name": "remotion-license",
    "source": "remotion-dev/skills",
    "commit": "95b307d6c8b2de01548b5c8f8a1e396c18c83bbd",
    "path": "skills/remotion-license",
    "official": true,
    "category": "developer-tools",
    "installs": 274871,
    "descriptionZh": "解答 Remotion 商业授权与定价疑问，协助打开指定授权的结账页面，并管理项目成员与授权邀请。",
    "descriptionEn": "Answers Remotion licensing questions, opens checkout for configured licenses, and manages project members and invitations.",
    "keywords": [
      "Remotion授权",
      "商业许可",
      "成员管理",
      "licensing"
    ]
  },
  {
    "id": "anthropics/skills/pptx",
    "skillId": "pptx",
    "name": "pptx",
    "source": "anthropics/skills",
    "commit": "e4bb5d960d87126ff3b3a8af1a104b7db67560ba",
    "path": "skills/pptx",
    "official": true,
    "category": "knowledge-research",
    "installs": 273941,
    "descriptionZh": "Anthropic 官方 PowerPoint 技能：创建、编辑、美化与解析 `.pptx` / `.potx` 演示文稿。",
    "descriptionEn": "Official Anthropic PowerPoint skill for creating, editing, analyzing, and polishing `.pptx` / `.potx` slide decks.",
    "keywords": [
      "ppt",
      "幻灯片",
      "演示文稿",
      "powerpoint",
      "office"
    ]
  },
  {
    "id": "emilkowalski/skills/prototype",
    "skillId": "prototype",
    "name": "prototype",
    "source": "emilkowalski/skills",
    "commit": "f2a50de0df80919bea4a498af1c7d2b38bce5ebf",
    "path": "skills/prototype",
    "official": false,
    "category": "ui-experience",
    "installs": 271849,
    "descriptionZh": "针对同一个 UI 模块同时构建多个风格迥异的交互版本并置于可视化切换器中，方便用户实时对比体验并选定最佳方案。",
    "descriptionEn": "Builds multiple distinct interactive variants of a UI component behind a live visual picker so users can compare and promote the best version.",
    "keywords": [
      "UI原型",
      "多方案对比",
      "可视化切换",
      "UI prototyping"
    ]
  },
  {
    "id": "higgsfield-ai/skills/higgsfield-product-photoshoot",
    "skillId": "higgsfield-product-photoshoot",
    "name": "higgsfield-product-photoshoot",
    "source": "higgsfield-ai/skills",
    "commit": "27000402070db19d958789d05b3b52b6f4718d7c",
    "path": "higgsfield-product-photoshoot",
    "official": false,
    "category": "media-vision",
    "installs": 264259,
    "descriptionZh": "基于 Higgsfield 商拍提示词增强管线与 GPT Image 2 生成专业级产品棚拍、场景图、模特试穿及社交广告视觉素材。",
    "descriptionEn": "Creates studio product photography, lifestyle shots, virtual try-on visuals, and ad creatives using Higgsfield product-photoshoot enhancement on GPT Image 2.",
    "keywords": [
      "电商商拍",
      "产品摄影",
      "广告素材",
      "product photoshoot"
    ]
  },
  {
    "id": "higgsfield-ai/skills/higgsfield-soul-id",
    "skillId": "higgsfield-soul-id",
    "name": "higgsfield-soul-id",
    "source": "higgsfield-ai/skills",
    "commit": "27000402070db19d958789d05b3b52b6f4718d7c",
    "path": "higgsfield-soul-id",
    "official": false,
    "category": "media-vision",
    "installs": 262985,
    "descriptionZh": "根据人物面部照片训练专属 Higgsfield Soul Character 数字分身模型，为后续图像与视频生成提供高保真人物形象一致性。",
    "descriptionEn": "Trains a personalized Higgsfield Soul Character model from facial photos for identity-faithful image and video generation.",
    "keywords": [
      "数字分身",
      "人脸一致性",
      "Soul ID",
      "character training"
    ]
  },
  {
    "id": "higgsfield-ai/skills/higgsfield-marketplace-cards",
    "skillId": "higgsfield-marketplace-cards",
    "name": "higgsfield-marketplace-cards",
    "source": "higgsfield-ai/skills",
    "commit": "27000402070db19d958789d05b3b52b6f4718d7c",
    "path": "higgsfield-marketplace-cards",
    "official": false,
    "category": "media-vision",
    "installs": 260486,
    "descriptionZh": "通过 Higgsfield 生成符合电商平台规范的产品主图、副图、卖点信息图及 A+ 详情页视觉套图。",
    "descriptionEn": "Generates marketplace-compliant product main images, secondary shots, infographics, and A+ content visual sets via Higgsfield.",
    "keywords": [
      "电商主图",
      "A+页面",
      "产品详情图",
      "marketplace cards"
    ]
  },
  {
    "id": "obra/superpowers/using-git-worktrees",
    "skillId": "using-git-worktrees",
    "name": "using-git-worktrees",
    "source": "obra/superpowers",
    "commit": "22f0b463e7a5e579904dd6211a520321035526f7",
    "path": "skills/using-git-worktrees",
    "official": false,
    "category": "agents-workflows",
    "installs": 258338,
    "descriptionZh": "使用 Git Worktree 为新特性或并行计划创建隔离工作区，避免污染当前分支状态。",
    "descriptionEn": "Creates isolated Git worktrees for parallel feature work or implementation plans without disturbing the current workspace.",
    "keywords": [
      "git worktree",
      "分支隔离",
      "superpowers",
      "git"
    ]
  },
  {
    "id": "uxpilot-ai/frontend-design-skill/ui-design",
    "skillId": "ui-design",
    "name": "ui-design",
    "source": "uxpilot-ai/frontend-design-skill",
    "commit": "bb66c42c14385784d196b8b5c833946f082957f0",
    "path": "skills/ui-design",
    "official": false,
    "category": "ui-experience",
    "installs": 255281,
    "descriptionZh": "先借助 UX Pilot MCP 服务在可编辑画布上设计页面、仪表盘或落地页界面，确认设计稿后再按项目技术栈实现为前端代码。",
    "descriptionEn": "Designs UI screens on an editable UX Pilot canvas via MCP before implementing the approved design into the project's frontend stack.",
    "keywords": [
      "UX Pilot",
      "界面设计",
      "设计转代码",
      "UI design"
    ]
  },
  {
    "id": "anthropics/skills/pdf",
    "skillId": "pdf",
    "name": "pdf",
    "source": "anthropics/skills",
    "commit": "e4bb5d960d87126ff3b3a8af1a104b7db67560ba",
    "path": "skills/pdf",
    "official": true,
    "category": "knowledge-research",
    "installs": 247076,
    "descriptionZh": "Anthropic 官方 PDF 技能：提取文本与表格、合并拆分页面、填写表单与生成专业 PDF 文档。",
    "descriptionEn": "Official Anthropic PDF skill for reading text and tables, merging/splitting pages, filling forms, and generating PDFs.",
    "keywords": [
      "pdf",
      "文档解析",
      "表格提取",
      "anthropic"
    ]
  },
  {
    "id": "scrapegraphai/just-scrape/just-scrape",
    "skillId": "just-scrape",
    "name": "just-scrape",
    "source": "scrapegraphai/just-scrape",
    "commit": "a3d179ffe2695c5bb7aacffec2c6018d3d9f056e",
    "path": "skills/just-scrape",
    "official": false,
    "category": "web-browser",
    "installs": 245017,
    "descriptionZh": "通过 ScrapeGraph AI CLI 搜索、抓取、爬取网页并提取结构化数据与监控页面变化。",
    "descriptionEn": "Search, scrape, crawl, extract structured data, and monitor web pages via the ScrapeGraph AI CLI.",
    "keywords": [
      "爬虫",
      "结构化提取",
      "scrape",
      "数据采集"
    ]
  },
  {
    "id": "microsoft/playwright-cli/playwright-cli",
    "skillId": "playwright-cli",
    "name": "playwright-cli",
    "source": "microsoft/playwright-cli",
    "commit": "c872a33cec77fa03c28fa7c6d1ad99d15d04ce42",
    "path": "skills/playwright-cli",
    "official": true,
    "category": "web-browser",
    "installs": 239605,
    "descriptionZh": "微软官方 Playwright CLI 技能：驱动真实浏览器完成页面交互、端到端验证与测试脚本编写。",
    "descriptionEn": "Official Microsoft Playwright CLI skill for browser automation, web page verification, and Playwright testing.",
    "keywords": [
      "playwright",
      "微软",
      "端到端测试",
      "e2e"
    ]
  },
  {
    "id": "anthropics/skills/docx",
    "skillId": "docx",
    "name": "docx",
    "source": "anthropics/skills",
    "commit": "e4bb5d960d87126ff3b3a8af1a104b7db67560ba",
    "path": "skills/docx",
    "official": true,
    "category": "knowledge-research",
    "installs": 234936,
    "descriptionZh": "Anthropic 官方 Word 技能：创建、读取、排版与批注编辑 `.docx` / `.dotx` Word 文档。",
    "descriptionEn": "Official Anthropic Word skill for creating, reading, formatting, and editing `.docx` / `.dotx` documents.",
    "keywords": [
      "word",
      "docx",
      "文档编辑",
      "office"
    ]
  },
  {
    "id": "emilkowalski/skills/ask-sonner",
    "skillId": "ask-sonner",
    "name": "ask-sonner",
    "source": "emilkowalski/skills",
    "commit": "f2a50de0df80919bea4a498af1c7d2b38bce5ebf",
    "path": "skills/ask-sonner",
    "official": false,
    "category": "ui-experience",
    "installs": 233856,
    "descriptionZh": "指导 React 通知组件库 Sonner 的安装接入与用法，覆盖 Promise 加载提示、主题样式定制及不显示、层级被遮挡等常见故障排查。",
    "descriptionEn": "Guides installing, styling, and troubleshooting Sonner React toasts, including promise states, custom themes, dark mode, and z-index issues.",
    "keywords": [
      "Sonner",
      "Toast提示",
      "React组件",
      "troubleshooting"
    ]
  },
  {
    "id": "anthropics/skills/webapp-testing",
    "skillId": "webapp-testing",
    "name": "webapp-testing",
    "source": "anthropics/skills",
    "commit": "e4bb5d960d87126ff3b3a8af1a104b7db67560ba",
    "path": "skills/webapp-testing",
    "official": true,
    "category": "web-browser",
    "installs": 226973,
    "descriptionZh": "Anthropic 官方 Web 应用测试工具箱：借助 Playwright 验证本地前端功能、排查 UI 异常与交互问题。",
    "descriptionEn": "Official Anthropic toolkit for testing local web apps with Playwright, verifying UI flows, and debugging frontend bugs.",
    "keywords": [
      "web测试",
      "playwright",
      "ui调试",
      "anthropic"
    ]
  },
  {
    "id": "vercel-labs/agent-skills/deploy-to-vercel",
    "skillId": "deploy-to-vercel",
    "name": "deploy-to-vercel",
    "source": "vercel-labs/agent-skills",
    "commit": "5a37a6329fbad3666c3207392a6a7c0110e92efb",
    "path": "skills/deploy-to-vercel",
    "official": true,
    "category": "developer-tools",
    "installs": 219922,
    "descriptionZh": "Vercel 官方一键部署技能：将前端网站或全栈应用快速部署至 Vercel 并获取预览/线上链接。",
    "descriptionEn": "Official Vercel deployment skill for publishing applications and websites directly to Vercel.",
    "keywords": [
      "vercel",
      "部署",
      "deploy",
      "上线"
    ]
  },
  {
    "id": "vercel-labs/agent-skills/vercel-react-view-transitions",
    "skillId": "vercel-react-view-transitions",
    "name": "vercel-react-view-transitions",
    "source": "vercel-labs/agent-skills",
    "commit": "5a37a6329fbad3666c3207392a6a7c0110e92efb",
    "path": "skills/react-view-transitions",
    "official": true,
    "category": "ui-experience",
    "installs": 218823,
    "descriptionZh": "React View Transition API 指南：使用 `<ViewTransition>` 实现流畅自然的原生级页面过渡动效。",
    "descriptionEn": "Guide for building smooth, native-feeling transitions with React View Transition API (`<ViewTransition>`).",
    "keywords": [
      "动效",
      "view transition",
      "页面过渡",
      "react"
    ]
  },
  {
    "id": "anthropics/skills/xlsx",
    "skillId": "xlsx",
    "name": "xlsx",
    "source": "anthropics/skills",
    "commit": "e4bb5d960d87126ff3b3a8af1a104b7db67560ba",
    "path": "skills/xlsx",
    "official": true,
    "category": "knowledge-research",
    "installs": 214588,
    "descriptionZh": "Anthropic 官方 Excel 技能：读取、构建、清洗电子表格数据，编写公式、格式化与生成图表。",
    "descriptionEn": "Official Anthropic spreadsheet skill for reading, editing, cleaning, and building `.xlsx` workbooks with formulas.",
    "keywords": [
      "excel",
      "xlsx",
      "电子表格",
      "数据分析",
      "office"
    ]
  },
  {
    "id": "higgsfield-ai/skills/higgsfield-websites",
    "skillId": "higgsfield-websites",
    "name": "higgsfield-websites",
    "source": "higgsfield-ai/skills",
    "commit": "27000402070db19d958789d05b3b52b6f4718d7c",
    "path": "higgsfield-websites",
    "official": false,
    "category": "developer-tools",
    "installs": 202395,
    "descriptionZh": "通过 Higgsfield CLI 创建、编辑和部署基于 React 19 与 TanStack Start 的全栈网站、应用及多人小游戏至 Cloudflare Workers。",
    "descriptionEn": "Builds, edits, and deploys full-stack React 19 + TanStack Start websites, apps, and multiplayer games on Cloudflare Workers via the Higgsfield CLI.",
    "keywords": [
      "Higgsfield CLI",
      "Cloudflare Workers",
      "TanStack Start",
      "full-stack deploy"
    ]
  },
  {
    "id": "tt-a1i/archify/archify",
    "skillId": "archify",
    "name": "archify",
    "source": "tt-a1i/archify",
    "commit": "6aeebd3978c23270b33016d14f48c72a313a2f04",
    "path": "archify",
    "official": false,
    "category": "developer-tools",
    "installs": 201998,
    "descriptionZh": "基于代码证据或 Mermaid 生成可交互的架构图、流程图、时序图、ERD 与单页技术解析网页，支持明暗主题与 SVG/WebM 导出。",
    "descriptionEn": "Generates validated interactive architecture, sequence, data-flow, and ERD diagrams or one-page explainers as standalone HTML with SVG/WebM export.",
    "keywords": [
      "架构可视化",
      "流程图",
      "代码分析",
      "interactive diagrams"
    ]
  },
  {
    "id": "coreyhaines31/marketingskills/content-strategy",
    "skillId": "content-strategy",
    "name": "content-strategy",
    "source": "coreyhaines31/marketingskills",
    "commit": "8fd2fcade2fd6629026e9dfe6d133b55b36968b9",
    "path": "skills/content-strategy",
    "official": false,
    "category": "knowledge-research",
    "installs": 197705,
    "descriptionZh": "内容增长策略规划技能：确定选题优先级、内容矩阵与能够带来真实转化的文章规划。",
    "descriptionEn": "Content strategy framework for prioritizing topics, building content pillars, and driving customer acquisition.",
    "keywords": [
      "内容策略",
      "选题规划",
      "增长",
      "marketing"
    ]
  },
  {
    "id": "coreyhaines31/marketingskills/marketing-psychology",
    "skillId": "marketing-psychology",
    "name": "marketing-psychology",
    "source": "coreyhaines31/marketingskills",
    "commit": "b985a4d730746020a35e0cc5b40b41ce09b296d4",
    "path": "skills/marketing-psychology",
    "official": false,
    "category": "knowledge-research",
    "installs": 196908,
    "descriptionZh": "运用锚定效应、社会认同、稀缺性与损失厌恶等心理学原理及心智模型，指导营销策略制定与说服力评估。",
    "descriptionEn": "Applies psychological principles and mental models—such as anchoring, social proof, scarcity, and loss aversion—to inform marketing strategy and evaluate persuasion tactics.",
    "keywords": [
      "营销心理学",
      "marketing psychology",
      "心智模型",
      "persuasion"
    ]
  },
  {
    "id": "firebase/agent-skills/firebase-basics",
    "skillId": "firebase-basics",
    "name": "firebase-basics",
    "source": "firebase/agent-skills",
    "commit": "99954a30898bb5ddc8152ee10e124dc3b4106bf7",
    "path": "skills/firebase-basics",
    "official": true,
    "category": "developer-tools",
    "installs": 196702,
    "descriptionZh": "Firebase 官方入门与 CLI 配置技能：安装检查、登录鉴权与项目环境初始化。",
    "descriptionEn": "Official Firebase CLI setup skill covering installation, version checks, authentication, and project initialization.",
    "keywords": [
      "firebase",
      "google cloud",
      "cli",
      "初始化"
    ]
  },
  {
    "id": "firebase/agent-skills/firebase-auth-basics",
    "skillId": "firebase-auth-basics",
    "name": "firebase-auth-basics",
    "source": "firebase/agent-skills",
    "commit": "c95b90106b8264b009bc7011eb5a407bd99c8d77",
    "path": "skills/firebase-auth-basics",
    "official": true,
    "category": "developer-tools",
    "installs": 195578,
    "descriptionZh": "配置与集成 Firebase Authentication，实现应用的用户登录、身份管理以及基于认证规则的安全数据访问。",
    "descriptionEn": "Guides setup and integration of Firebase Authentication for user sign-in, user management, and rule-based secure data access.",
    "keywords": [
      "Firebase Auth",
      "身份认证",
      "user sign-in",
      "安全规则"
    ]
  },
  {
    "id": "higgsfield-ai/skills/higgsfield-video-explainer",
    "skillId": "higgsfield-video-explainer",
    "name": "higgsfield-video-explainer",
    "source": "higgsfield-ai/skills",
    "commit": "27000402070db19d958789d05b3b52b6f4718d7c",
    "path": "higgsfield-video-explainer",
    "official": false,
    "category": "media-vision",
    "installs": 190915,
    "descriptionZh": "Higgsfield 旧版解说视频技能的兼容入口，用于显式调用或延续既有的无露脸解说视频制作流程。",
    "descriptionEn": "Provides a compatibility entry point for the legacy Higgsfield video explainer workflow when explicitly invoked or continuing existing explainer projects.",
    "keywords": [
      "Higgsfield",
      "解说视频",
      "video explainer",
      "视频生成"
    ]
  },
  {
    "id": "firebase/agent-skills/firebase-hosting-basics",
    "skillId": "firebase-hosting-basics",
    "name": "firebase-hosting-basics",
    "source": "firebase/agent-skills",
    "commit": "c95b90106b8264b009bc7011eb5a407bd99c8d77",
    "path": "skills/firebase-hosting-basics",
    "official": true,
    "category": "developer-tools",
    "installs": 190622,
    "descriptionZh": "部署与配置经典 Firebase Hosting，支持静态网站、SPA 单页应用、自定义域名、重定向及预览通道管理。",
    "descriptionEn": "Deploys and configures classic Firebase Hosting for static websites and SPAs, including custom domains, firebase.json routing rules, and preview channels.",
    "keywords": [
      "Firebase Hosting",
      "静态托管",
      "SPA部署",
      "preview channel"
    ]
  },
  {
    "id": "firebase/agent-skills/firebase-app-hosting-basics",
    "skillId": "firebase-app-hosting-basics",
    "name": "firebase-app-hosting-basics",
    "source": "firebase/agent-skills",
    "commit": "c95b90106b8264b009bc7011eb5a407bd99c8d77",
    "path": "skills/firebase-app-hosting-basics",
    "official": true,
    "category": "developer-tools",
    "installs": 189806,
    "descriptionZh": "使用 Firebase App Hosting 部署与管理 Next.js、Angular 等服务端渲染全栈应用，涵盖配置、密钥与 GitHub CI/CD。",
    "descriptionEn": "Deploys and manages SSR full-stack apps like Next.js and Angular on Firebase App Hosting, covering apphosting.yaml configuration, secrets, and GitHub CI/CD.",
    "keywords": [
      "Firebase App Hosting",
      "SSR部署",
      "Next.js",
      "CI/CD"
    ]
  },
  {
    "id": "firebase/agent-skills/firebase-data-connect",
    "skillId": "firebase-data-connect",
    "name": "firebase-data-connect",
    "source": "firebase/agent-skills",
    "commit": "c95b90106b8264b009bc7011eb5a407bd99c8d77",
    "path": "skills/firebase-data-connect-basics",
    "official": true,
    "category": "developer-tools",
    "installs": 188792,
    "descriptionZh": "基于 PostgreSQL 构建与部署安全的 Firebase SQL Connect（Data Connect）后端，支持表关系建模、授权查询及类型安全 SDK 生成。",
    "descriptionEn": "Builds and deploys PostgreSQL-backed Firebase Data Connect backends with relational schemas, authorized queries and mutations, and type-safe SDK generation.",
    "keywords": [
      "Firebase Data Connect",
      "PostgreSQL",
      "SQL Connect",
      "类型安全SDK"
    ]
  },
  {
    "id": "antibrow/anti-detect-browser-skills/anti-detect-browser",
    "skillId": "anti-detect-browser",
    "name": "anti-detect-browser",
    "source": "antibrow/anti-detect-browser-skills",
    "commit": "b800e3a54d8d4f93ae5ee23c59d13b43df5d4462",
    "path": "anti-detect-browser",
    "official": false,
    "category": "web-browser",
    "installs": 188765,
    "descriptionZh": "通过标准 Playwright API 驱动带内核级真实设备指纹与独立持久化配置的 Chromium，结合代理对齐时区与 WebRTC 实现防风控隔离。",
    "descriptionEn": "Drives Chromium via standard Playwright APIs with kernel-level real-device fingerprints, persistent isolated profiles, and per-profile proxy IP alignment for timezone and WebRTC.",
    "keywords": [
      "反检测浏览器",
      "anti-detect browser",
      "Playwright",
      "设备指纹"
    ]
  },
  {
    "id": "coreyhaines31/marketingskills/ai-seo",
    "skillId": "ai-seo",
    "name": "ai-seo",
    "source": "coreyhaines31/marketingskills",
    "commit": "8fd2fcade2fd6629026e9dfe6d133b55b36968b9",
    "path": "skills/ai-seo",
    "official": false,
    "category": "knowledge-research",
    "installs": 185415,
    "descriptionZh": "面向 AI 搜索时代的 GEO / AI-SEO 优化：提升品牌在 ChatGPT、Perplexity 与 AI 摘要中的引用率。",
    "descriptionEn": "AI-SEO / GEO optimization guide to increase citations and recommendations in ChatGPT, Perplexity, and AI Overviews.",
    "keywords": [
      "geo",
      "ai搜索",
      "ai-seo",
      "chatgpt",
      "perplexity"
    ]
  },
  {
    "id": "cloudflare/skills/cloudflare",
    "skillId": "cloudflare",
    "name": "cloudflare",
    "source": "cloudflare/skills",
    "commit": "14472d57ac968d1a0322a568077277209b259183",
    "path": "skills/cloudflare",
    "official": true,
    "category": "developer-tools",
    "installs": 181177,
    "descriptionZh": "Cloudflare 官方产品选型与架构指南：覆盖应用托管、边缘 API、存储、网络与安全方案。",
    "descriptionEn": "Official Cloudflare architecture and product selection guide across apps, APIs, storage, networking, and security.",
    "keywords": [
      "cloudflare",
      "边缘计算",
      "架构选型",
      "cdn"
    ]
  },
  {
    "id": "coreyhaines31/marketingskills/copy-editing",
    "skillId": "copy-editing",
    "name": "copy-editing",
    "source": "coreyhaines31/marketingskills",
    "commit": "b985a4d730746020a35e0cc5b40b41ce09b296d4",
    "path": "skills/copy-editing",
    "official": false,
    "category": "knowledge-research",
    "installs": 180071,
    "descriptionZh": "润色、精简与校对现有营销文案并消除常见 AI 写作痕迹，支持局部精准修改而不从头重写。",
    "descriptionEn": "Edits, tightens, and proofreads existing marketing copy while removing AI writing tells without rewriting from scratch.",
    "keywords": [
      "文案编辑",
      "copy editing",
      "润色校对",
      "marketing copy"
    ]
  },
  {
    "id": "vercel-labs/agent-skills/vercel-cli-with-tokens",
    "skillId": "vercel-cli-with-tokens",
    "name": "vercel-cli-with-tokens",
    "source": "vercel-labs/agent-skills",
    "commit": "5a37a6329fbad3666c3207392a6a7c0110e92efb",
    "path": "skills/vercel-cli-with-tokens",
    "official": true,
    "category": "developer-tools",
    "installs": 178109,
    "descriptionZh": "通过访问令牌以非交互方式使用 Vercel CLI 完成项目部署、配置初始化与环境变量管理。",
    "descriptionEn": "Deploys and manages Vercel projects via Vercel CLI using non-interactive token authentication for automated deployments and environment variable setup.",
    "keywords": [
      "Vercel CLI",
      "Token认证",
      "自动部署",
      "deployment"
    ]
  },
  {
    "id": "coreyhaines31/marketingskills/programmatic-seo",
    "skillId": "programmatic-seo",
    "name": "programmatic-seo",
    "source": "coreyhaines31/marketingskills",
    "commit": "b985a4d730746020a35e0cc5b40b41ce09b296d4",
    "path": "skills/programmatic-seo",
    "official": false,
    "category": "knowledge-research",
    "installs": 177680,
    "descriptionZh": "基于模板与结构化数据批量构建高实用价值的规模化 SEO 页面，涵盖对比页、集成页、目录页与场景落地页。",
    "descriptionEn": "Designs high-utility programmatic SEO page sets—such as comparison, integration, directory, and location pages—from templates and structured data.",
    "keywords": [
      "程序化SEO",
      "programmatic SEO",
      "落地页模板",
      "organic growth"
    ]
  },
  {
    "id": "shadcn-ui/ui/shadcn",
    "skillId": "shadcn",
    "name": "shadcn",
    "source": "shadcn-ui/ui",
    "commit": "055aa6b7837b1808456a24beb4c97a677864aa82",
    "path": "skills/shadcn",
    "official": false,
    "category": "ui-experience",
    "installs": 177622,
    "descriptionZh": "shadcn/ui 组件与项目全周期管理：添加、检索、样式定制、排错与组件组合。",
    "descriptionEn": "Manages shadcn/ui components and projects: adding, searching, styling, debugging, and composing UI.",
    "keywords": [
      "shadcn",
      "radix",
      "tailwind",
      "组件库"
    ]
  },
  {
    "id": "coreyhaines31/marketingskills/marketing-ideas",
    "skillId": "marketing-ideas",
    "name": "marketing-ideas",
    "source": "coreyhaines31/marketingskills",
    "commit": "b985a4d730746020a35e0cc5b40b41ce09b296d4",
    "path": "skills/marketing-ideas",
    "official": false,
    "category": "knowledge-research",
    "installs": 173548,
    "descriptionZh": "依托 139 个经过验证的 SaaS 增长策略库，在时间或预算有限时为软件产品提供可落地的低成本获客创意。",
    "descriptionEn": "Draws on a library of 139 proven SaaS growth tactics to generate actionable marketing ideas for software products under tight time or budget constraints.",
    "keywords": [
      "营销创意",
      "marketing ideas",
      "SaaS增长",
      "growth tactics"
    ]
  },
  {
    "id": "cloudflare/skills/wrangler",
    "skillId": "wrangler",
    "name": "wrangler",
    "source": "cloudflare/skills",
    "commit": "14472d57ac968d1a0322a568077277209b259183",
    "path": "skills/wrangler",
    "official": true,
    "category": "developer-tools",
    "installs": 171162,
    "descriptionZh": "Cloudflare Wrangler CLI 官方技能：本地调试、配置 `wrangler.jsonc/toml` 与发布 Workers 服务。",
    "descriptionEn": "Official Wrangler CLI skill for local dev, configuration, and deploying Cloudflare Workers projects.",
    "keywords": [
      "wrangler",
      "cloudflare",
      "workers",
      "cli"
    ]
  },
  {
    "id": "higgsfield-ai/skills/higgsfield-youtube-thumbnail",
    "skillId": "higgsfield-youtube-thumbnail",
    "name": "higgsfield-youtube-thumbnail",
    "source": "higgsfield-ai/skills",
    "commit": "27000402070db19d958789d05b3b52b6f4718d7c",
    "path": "higgsfield-youtube-thumbnail",
    "official": false,
    "category": "media-vision",
    "installs": 169782,
    "descriptionZh": "通过 Higgsfield CLI 制作高点击率 YouTube 缩略图与竖屏视频封面，支持信息差构图、多人物身份保留与局部微调。",
    "descriptionEn": "Creates high-CTR YouTube thumbnails and vertical video covers via Higgsfield CLI with information-gap concepts, multi-identity preservation, and targeted edits.",
    "keywords": [
      "YouTube缩略图",
      "thumbnail",
      "Higgsfield",
      "视频封面"
    ]
  },
  {
    "id": "higgsfield-ai/skills/higgsfield-brandkit",
    "skillId": "higgsfield-brandkit",
    "name": "higgsfield-brandkit",
    "source": "higgsfield-ai/skills",
    "commit": "27000402070db19d958789d05b3b52b6f4718d7c",
    "path": "higgsfield-brandkit",
    "official": false,
    "category": "media-vision",
    "installs": 169000,
    "descriptionZh": "结合 Higgsfield CLI 与本地确定性工具生成完整视觉品牌体系，包含配色、SVG 标志、排版、样机及可编辑 PPTX/PDF 品牌手册。",
    "descriptionEn": "Builds and extends complete visual brand systems—palettes, SVG logo marks, typography, mockups, and editable PPTX/PDF brandbooks—via Higgsfield CLI.",
    "keywords": [
      "品牌视觉",
      "brand kit",
      "SVG标志",
      "品牌手册"
    ]
  },
  {
    "id": "cloudflare/skills/workers-best-practices",
    "skillId": "workers-best-practices",
    "name": "workers-best-practices",
    "source": "cloudflare/skills",
    "commit": "14472d57ac968d1a0322a568077277209b259183",
    "path": "skills/workers-best-practices",
    "official": true,
    "category": "developer-tools",
    "installs": 168444,
    "descriptionZh": "Cloudflare Workers 生产级最佳实践：路由、绑定、错误处理、冷启动与安全配置审查。",
    "descriptionEn": "Official production best practices for writing, reviewing, and configuring Cloudflare Workers.",
    "keywords": [
      "cloudflare workers",
      "边缘函数",
      "serverless"
    ]
  },
  {
    "id": "coreyhaines31/marketingskills/ad-creative",
    "skillId": "ad-creative",
    "name": "ad-creative",
    "source": "coreyhaines31/marketingskills",
    "commit": "b985a4d730746020a35e0cc5b40b41ce09b296d4",
    "path": "skills/ad-creative",
    "official": false,
    "category": "knowledge-research",
    "installs": 164926,
    "descriptionZh": "针对 Google、Meta、LinkedIn 与 TikTok 撰写并评估广告标题、正文与多角度创意变体，结合明确指标提出测试假设。",
    "descriptionEn": "Writes and evaluates ad headlines, primary text, and hook variations across Google, Meta, LinkedIn, and TikTok with metric-backed test hypotheses.",
    "keywords": [
      "广告创意",
      "ad creative",
      "投放文案",
      "A/B测试"
    ]
  },
  {
    "id": "dietrichgebert/ponytail/ponytail",
    "skillId": "ponytail",
    "name": "ponytail",
    "source": "dietrichgebert/ponytail",
    "commit": "ebd8654c2c627f721eb8f9c0d1bd4090a29f9e10",
    "path": ".openclaw/skills/ponytail",
    "official": false,
    "category": "agents-workflows",
    "installs": 161751,
    "descriptionZh": "极简资深工程师编码模式，强调用最少的新增代码彻底解决问题，并在回复末尾简明列出跳过项与潜在风险。",
    "descriptionEn": "Enforces a minimal-diff senior developer mode for coding tasks, solving problems with the smallest necessary change and reporting skipped checks and risks concisely.",
    "keywords": [
      "极简开发",
      "minimal diff",
      "编码模式",
      "coding agent"
    ]
  },
  {
    "id": "firebase/agent-skills/firebase-security-rules-auditor",
    "skillId": "firebase-security-rules-auditor",
    "name": "firebase-security-rules-auditor",
    "source": "firebase/agent-skills",
    "commit": "99954a30898bb5ddc8152ee10e124dc3b4106bf7",
    "path": "skills/firebase-security-rules-auditor",
    "official": true,
    "category": "developer-tools",
    "installs": 159713,
    "descriptionZh": "Firebase 官方安全规则审计技能：排查 Firestore 与 Cloud Storage 规则越权、绕过与逻辑漏洞。",
    "descriptionEn": "Official Firebase security auditor for Firestore and Cloud Storage rules, detecting privilege escalation and bypasses.",
    "keywords": [
      "firebase",
      "firestore",
      "安全规则",
      "权限审计"
    ]
  },
  {
    "id": "antibrow/anti-detect-browser-skills/multi-account-isolation",
    "skillId": "multi-account-isolation",
    "name": "multi-account-isolation",
    "source": "antibrow/anti-detect-browser-skills",
    "commit": "b800e3a54d8d4f93ae5ee23c59d13b43df5d4462",
    "path": "multi-account-isolation",
    "official": false,
    "category": "web-browser",
    "installs": 158197,
    "descriptionZh": "检测多个浏览器配置文件的真实隔离性，验证出口 IP 时区匹配、WebRTC 泄露、Canvas/WebGL 指纹稳定性及 Cookie 隔离。",
    "descriptionEn": "Audits browser profile isolation by verifying proxy IP timezone alignment, WebRTC leaks, Canvas/WebGL hash consistency, and persona/cookie separation.",
    "keywords": [
      "多账号隔离",
      "multi-account isolation",
      "指纹检测",
      "WebRTC"
    ]
  },
  {
    "id": "antibrow/anti-detect-browser-skills/browser-mcp-agent",
    "skillId": "browser-mcp-agent",
    "name": "browser-mcp-agent",
    "source": "antibrow/anti-detect-browser-skills",
    "commit": "b800e3a54d8d4f93ae5ee23c59d13b43df5d4462",
    "path": "browser-mcp-agent",
    "official": false,
    "category": "web-browser",
    "installs": 158182,
    "descriptionZh": "通过 MCP 工具调用为 AI 智能体提供带内核级真实设备指纹与持久化配置的真实浏览器，实现免写代码的稳定网页操作与登录态保持。",
    "descriptionEn": "Equips AI agents with a real browser over MCP tools featuring kernel-level device fingerprints and persistent profiles for login retention without Playwright code.",
    "keywords": [
      "浏览器MCP",
      "browser MCP",
      "AI网页操作",
      "持久化会话"
    ]
  },
  {
    "id": "autonnel/autonnel-skills/landing-page-conversion-audit",
    "skillId": "landing-page-conversion-audit",
    "name": "landing-page-conversion-audit",
    "source": "autonnel/autonnel-skills",
    "commit": "11d0fc793562413c9506e635297552b841bdf0a2",
    "path": "landing-page-conversion-audit",
    "official": false,
    "category": "knowledge-research",
    "installs": 156960,
    "descriptionZh": "审计落地页、销售页或结账流程的转化率漏洞，并按预期营收影响排序输出可执行优化清单。",
    "descriptionEn": "Audits landing, sales, and checkout pages for conversion leaks and produces a prioritized fix list ranked by expected revenue impact.",
    "keywords": [
      "转化率审计",
      "CRO",
      "landing page",
      "落地页优化"
    ]
  },
  {
    "id": "firebase/agent-skills/firebase-firestore",
    "skillId": "firebase-firestore",
    "name": "firebase-firestore",
    "source": "firebase/agent-skills",
    "commit": "c95b90106b8264b009bc7011eb5a407bd99c8d77",
    "path": "skills/firebase-firestore",
    "official": true,
    "category": "developer-tools",
    "installs": 156270,
    "descriptionZh": "创建、配置与查询 Cloud Firestore 数据库，涵盖数据建模、复合索引设计、安全规则与多端 SDK 集成。",
    "descriptionEn": "Sets up, models, indexes, and queries Cloud Firestore databases while guiding security rules and multi-platform SDK integrations.",
    "keywords": [
      "Firestore",
      "NoSQL数据库",
      "安全规则",
      "Firebase SDK"
    ]
  },
  {
    "id": "firebase/agent-skills/firebase-ai-logic-basics",
    "skillId": "firebase-ai-logic-basics",
    "name": "firebase-ai-logic-basics",
    "source": "firebase/agent-skills",
    "commit": "c95b90106b8264b009bc7011eb5a407bd99c8d77",
    "path": "skills/firebase-ai-logic-basics",
    "official": true,
    "category": "developer-tools",
    "installs": 155821,
    "descriptionZh": "在 Web、Android、iOS 和 Flutter 应用中集成 Firebase AI Logic，调用 Gemini 实现流式对话、多模态输入、函数调用及端云混合推理。",
    "descriptionEn": "Integrates Firebase AI Logic into web and mobile apps to call Gemini models with streaming, multimodal input, function calling, and hybrid inference.",
    "keywords": [
      "Firebase AI Logic",
      "Gemini集成",
      "多模态",
      "client SDK"
    ]
  },
  {
    "id": "vercel-labs/agent-skills/vercel-optimize",
    "skillId": "vercel-optimize",
    "name": "vercel-optimize",
    "source": "vercel-labs/agent-skills",
    "commit": "5a37a6329fbad3666c3207392a6a7c0110e92efb",
    "path": "skills/vercel-optimize",
    "official": true,
    "category": "developer-tools",
    "installs": 155110,
    "descriptionZh": "基于 Vercel 实测用量与代码扫描结果，针对 Next.js 等已部署项目定位高开销路由与性能瓶颈并给出排序优化方案。",
    "descriptionEn": "Analyzes Vercel metrics, usage, and codebases for deployed Next.js, SvelteKit, and Nuxt apps to deliver ranked cost and Core Web Vitals optimizations.",
    "keywords": [
      "Vercel优化",
      "性能优化",
      "Core Web Vitals",
      "cost optimization"
    ]
  },
  {
    "id": "coreyhaines31/marketingskills/cold-email",
    "skillId": "cold-email",
    "name": "cold-email",
    "source": "coreyhaines31/marketingskills",
    "commit": "b985a4d730746020a35e0cc5b40b41ce09b296d4",
    "path": "skills/cold-email",
    "official": false,
    "category": "knowledge-research",
    "installs": 154959,
    "descriptionZh": "撰写并优化 B2B 冷邮件外联话术与多触点跟进序列，涵盖辅助域名发信、送达率保障及回复自动停发策略。",
    "descriptionEn": "Crafts B2B cold outbound emails and multi-step cadences while enforcing secondary domain sending, list verification, and deliverability best practices.",
    "keywords": [
      "冷邮件",
      "cold email",
      "B2B外联",
      "deliverability"
    ]
  },
  {
    "id": "anthropics/skills/mcp-builder",
    "skillId": "mcp-builder",
    "name": "mcp-builder",
    "source": "anthropics/skills",
    "commit": "e4bb5d960d87126ff3b3a8af1a104b7db67560ba",
    "path": "skills/mcp-builder",
    "official": true,
    "category": "agents-workflows",
    "installs": 154719,
    "descriptionZh": "Anthropic 官方 MCP 开发指南：设计并构建高质量、易调用的 Model Context Protocol 服务器。",
    "descriptionEn": "Official Anthropic guide for designing and building high-quality Model Context Protocol (MCP) servers.",
    "keywords": [
      "mcp",
      "开发mcp",
      "anthropic",
      "protocol"
    ]
  },
  {
    "id": "autonnel/autonnel-skills/sales-funnel-blueprint",
    "skillId": "sales-funnel-blueprint",
    "name": "sales-funnel-blueprint",
    "source": "autonnel/autonnel-skills",
    "commit": "11d0fc793562413c9506e635297552b841bdf0a2",
    "path": "sales-funnel-blueprint",
    "official": false,
    "category": "knowledge-research",
    "installs": 154706,
    "descriptionZh": "将产品方案转化为可落地的分步销售漏斗规范，明确页面结构、价格阶梯、文案大纲及各环节核心转化指标。",
    "descriptionEn": "Turns a product offer into an actionable multi-step sales funnel blueprint detailing page structure, price ladder, copy outline, and step metrics.",
    "keywords": [
      "销售漏斗",
      "sales funnel",
      "价格阶梯",
      "conversion metrics"
    ]
  },
  {
    "id": "autonnel/autonnel-skills/server-side-conversion-tracking",
    "skillId": "server-side-conversion-tracking",
    "name": "server-side-conversion-tracking",
    "source": "autonnel/autonnel-skills",
    "commit": "11d0fc793562413c9506e635297552b841bdf0a2",
    "path": "server-side-conversion-tracking",
    "official": false,
    "category": "developer-tools",
    "installs": 154312,
    "descriptionZh": "部署服务端转化追踪（CAPI / Events API）并透传各平台点击 ID，解决 iOS 限制与广告拦截导致的订单漏报问题。",
    "descriptionEn": "Implements server-side conversion tracking (CAPI/Events API) and click ID passthrough to accurately report purchases to Meta, TikTok, Google, and Bing.",
    "keywords": [
      "服务端追踪",
      "CAPI",
      "conversion tracking",
      "归因分析"
    ]
  },
  {
    "id": "autonnel/autonnel-skills/post-purchase-upsell-flow",
    "skillId": "post-purchase-upsell-flow",
    "name": "post-purchase-upsell-flow",
    "source": "autonnel/autonnel-skills",
    "commit": "11d0fc793562413c9506e635297552b841bdf0a2",
    "path": "post-purchase-upsell-flow",
    "official": false,
    "category": "knowledge-research",
    "installs": 154245,
    "descriptionZh": "设计并实现结账后一键加购（Upsell）与降级推荐（Downsell）流程，在不降低主转化率的前提下提升客单价。",
    "descriptionEn": "Designs and implements one-click post-purchase upsell and downsell flows to raise average order value without hurting primary checkout conversion.",
    "keywords": [
      "购后加购",
      "upsell",
      "提升客单价",
      "AOV优化"
    ]
  },
  {
    "id": "autonnel/autonnel-skills/funnel-platform-picker",
    "skillId": "funnel-platform-picker",
    "name": "funnel-platform-picker",
    "source": "autonnel/autonnel-skills",
    "commit": "11d0fc793562413c9506e635297552b841bdf0a2",
    "path": "funnel-platform-picker",
    "official": false,
    "category": "knowledge-research",
    "installs": 154240,
    "descriptionZh": "对比 ClickFunnels、CartFlows、GoHighLevel 与开源自托管方案的真实总成本及锁定风险，辅助销售漏斗平台选型。",
    "descriptionEn": "Evaluates total cost and vendor lock-in across ClickFunnels, CartFlows, GoHighLevel, Shopify apps, and self-hosted tools to pick the right funnel platform.",
    "keywords": [
      "漏斗选型",
      "funnel builder",
      "ClickFunnels",
      "成本对比"
    ]
  },
  {
    "id": "autonnel/autonnel-skills/self-hosted-funnel-launch",
    "skillId": "self-hosted-funnel-launch",
    "name": "self-hosted-funnel-launch",
    "source": "autonnel/autonnel-skills",
    "commit": "11d0fc793562413c9506e635297552b841bdf0a2",
    "path": "self-hosted-funnel-launch",
    "official": false,
    "category": "developer-tools",
    "installs": 154087,
    "descriptionZh": "将自托管漏斗系统部署至 Cloudflare Workers 或 Docker，打通支付、商品目录与转化追踪并支持智能体通过 MCP 自动编辑发布。",
    "descriptionEn": "Deploys a self-hosted funnel builder to Cloudflare Workers or Docker with payments, catalog, tracking, and MCP-driven programmatic page management.",
    "keywords": [
      "自托管漏斗",
      "self-hosted funnel",
      "Cloudflare Workers",
      "MCP集成"
    ]
  },
  {
    "id": "uizze/uizze/image-to-ui",
    "skillId": "image-to-ui",
    "name": "image-to-ui",
    "source": "uizze/uizze",
    "commit": "63e3b0903250dcbefbd13dbcd212afadafc52850",
    "path": "skills/image-to-ui",
    "official": false,
    "category": "ui-experience",
    "installs": 153114,
    "descriptionZh": "根据设计图、截图或原型图片 1:1 还原前端界面代码，并通过渲染比对自动修正视觉细节差异。",
    "descriptionEn": "Recreates an image, screenshot, or mockup as a 1:1 UI implementation, then renders and compares the output to fix visible discrepancies.",
    "keywords": [
      "图片转UI",
      "image to UI",
      "设计稿还原",
      "visual comparison"
    ]
  },
  {
    "id": "vercel-labs/agent-skills/writing-guidelines",
    "skillId": "writing-guidelines",
    "name": "writing-guidelines",
    "source": "vercel-labs/agent-skills",
    "commit": "5a37a6329fbad3666c3207392a6a7c0110e92efb",
    "path": "skills/writing-guidelines",
    "official": true,
    "category": "knowledge-research",
    "installs": 152474,
    "descriptionZh": "对照官方写作规范指南审查技术文档与文案，检查语气风格、用词清晰度及表达规范合规性。",
    "descriptionEn": "Audits technical documentation and prose against Vercel Writing Guidelines for voice, tone, clarity, and style compliance.",
    "keywords": [
      "写作规范",
      "writing guidelines",
      "文档审查",
      "docs audit"
    ]
  },
  {
    "id": "firebase/agent-skills/firebase-crashlytics",
    "skillId": "firebase-crashlytics",
    "name": "firebase-crashlytics",
    "source": "firebase/agent-skills",
    "commit": "c95b90106b8264b009bc7011eb5a407bd99c8d77",
    "path": "skills/firebase-crashlytics",
    "official": true,
    "category": "developer-tools",
    "installs": 151847,
    "descriptionZh": "配置与接入 Firebase Crashlytics 崩溃监控服务，完成 SDK 集成与异常上报以提升应用稳定性。",
    "descriptionEn": "Guides provisioning and SDK integration of Firebase Crashlytics for real-time crash reporting and application stability monitoring.",
    "keywords": [
      "Crashlytics",
      "崩溃监控",
      "crash reporting",
      "Firebase"
    ]
  },
  {
    "id": "liarjsdev/liarjs-skills/browser-fingerprint-audit",
    "skillId": "browser-fingerprint-audit",
    "name": "browser-fingerprint-audit",
    "source": "liarjsdev/liarjs-skills",
    "commit": "4068c79209753c74f895a4a5a6d117fcde8d94d1",
    "path": "skills/browser-fingerprint-audit",
    "official": false,
    "category": "web-browser",
    "installs": 151746,
    "descriptionZh": "使用 liarjs CLI 全面检测浏览器指纹内部一致性，将 Canvas、WebGL、WebGPU、字体与 WebRTC 探针与 TLS/ASN 请求特征交叉评分。",
    "descriptionEn": "Audits browser fingerprint self-consistency via liarjs CLI across Canvas, WebGL, WebGPU, audio, fonts, WebRTC, and timezone against TLS/HTTP/ASN signals.",
    "keywords": [
      "浏览器指纹",
      "fingerprint audit",
      "liarjs",
      "一致性检测"
    ]
  },
  {
    "id": "liarjsdev/liarjs-skills/playwright-stealth-verify",
    "skillId": "playwright-stealth-verify",
    "name": "playwright-stealth-verify",
    "source": "liarjsdev/liarjs-skills",
    "commit": "4068c79209753c74f895a4a5a6d117fcde8d94d1",
    "path": "skills/playwright-stealth-verify",
    "official": false,
    "category": "web-browser",
    "installs": 151674,
    "descriptionZh": "利用 liarjs 库检测 Playwright、Puppeteer 或 CDP 驱动浏览器是否暴露自动化特征，量化评估反检测插件的实际隐蔽效果。",
    "descriptionEn": "Verifies whether Playwright, Puppeteer, Selenium, or CDP browsers expose headless or patched-API tells using liarjs consistency checks.",
    "keywords": [
      "Playwright反检测",
      "stealth verify",
      "headless检测",
      "liarjs"
    ]
  },
  {
    "id": "liarjsdev/liarjs-skills/fingerprint-ci-gate",
    "skillId": "fingerprint-ci-gate",
    "name": "fingerprint-ci-gate",
    "source": "liarjsdev/liarjs-skills",
    "commit": "4068c79209753c74f895a4a5a6d117fcde8d94d1",
    "path": "skills/fingerprint-ci-gate",
    "official": false,
    "category": "web-browser",
    "installs": 151600,
    "descriptionZh": "在 GitHub Actions 或 GitLab CI 中集成 liarjs 浏览器指纹基准比对门禁，防止内核构建或爬虫框架迭代引入指纹一致性回退。",
    "descriptionEn": "Adds a liarjs browser fingerprint regression gate to CI pipelines by diffing runs against a JSON baseline and failing builds below a consistency threshold.",
    "keywords": [
      "指纹CI门禁",
      "fingerprint CI",
      "回归测试",
      "headless detection"
    ]
  },
  {
    "id": "liarjsdev/liarjs-skills/fingerprint-failure-triage",
    "skillId": "fingerprint-failure-triage",
    "name": "fingerprint-failure-triage",
    "source": "liarjsdev/liarjs-skills",
    "commit": "4068c79209753c74f895a4a5a6d117fcde8d94d1",
    "path": "skills/fingerprint-failure-triage",
    "official": false,
    "category": "web-browser",
    "installs": 151553,
    "descriptionZh": "解析 liarjs 指纹检测报告中的失败检查项，精准归因至启动参数、页面注入层、代理网络或宿主机环境。",
    "descriptionEn": "Triages failing liarjs fingerprint checks by attributing signals like webdriver, worker-consistency, and gpu-triad to launch config, scripts, or network layers.",
    "keywords": [
      "指纹故障排查",
      "fingerprint triage",
      "检测归因",
      "liarjs"
    ]
  },
  {
    "id": "firebase/agent-skills/xcode-project-setup",
    "skillId": "xcode-project-setup",
    "name": "xcode-project-setup",
    "source": "firebase/agent-skills",
    "commit": "c95b90106b8264b009bc7011eb5a407bd99c8d77",
    "path": "skills/xcode-project-setup",
    "official": true,
    "category": "developer-tools",
    "installs": 150751,
    "descriptionZh": "在 macOS 环境下安全修改 Xcode 工程文件（.pbxproj），自动添加 Swift Package 依赖并完成目标链接。",
    "descriptionEn": "Safely modifies Xcode `.pbxproj` project files on macOS to add Swift Package dependencies like Firebase or Alamofire and link build targets.",
    "keywords": [
      "Xcode配置",
      "pbxproj",
      "Swift Package",
      "iOS开发"
    ]
  },
  {
    "id": "juliusbrussee/caveman/caveman-explore",
    "skillId": "caveman-explore",
    "name": "caveman-explore",
    "source": "juliusbrussee/caveman",
    "commit": "c5fea1e0b4f1a619f1c92f0ca5faa78d746bff97",
    "path": "skills/caveman-explore",
    "official": false,
    "category": "agents-workflows",
    "installs": 150293,
    "descriptionZh": "轻量只读代码库探索子智能体，用于冷启动定位与跨文件检索，仅返回精确文件路径与行号引用以节省主上下文开销。",
    "descriptionEn": "Read-only repository explorer subagent for cold-start orientation and cross-file localization that returns path:line citations to keep main context clean.",
    "keywords": [
      "代码探索",
      "repository explorer",
      "子智能体",
      "context saving"
    ]
  },
  {
    "id": "cloudflare/skills/web-perf",
    "skillId": "web-perf",
    "name": "web-perf",
    "source": "cloudflare/skills",
    "commit": "14472d57ac968d1a0322a568077277209b259183",
    "path": "skills/web-perf",
    "official": true,
    "category": "developer-tools",
    "installs": 149901,
    "descriptionZh": "Cloudflare 官方 Web 性能诊断技能：优化页面加载、Core Web Vitals 与 Lighthouse 评分。",
    "descriptionEn": "Official Web performance skill for auditing and optimizing Core Web Vitals, loading speed, and Lighthouse scores.",
    "keywords": [
      "性能优化",
      "lighthouse",
      "core web vitals",
      "测速"
    ]
  },
  {
    "id": "cloudflare/skills/durable-objects",
    "skillId": "durable-objects",
    "name": "durable-objects",
    "source": "cloudflare/skills",
    "commit": "14472d57ac968d1a0322a568077277209b259183",
    "path": "skills/durable-objects",
    "official": true,
    "category": "developer-tools",
    "installs": 149767,
    "descriptionZh": "Cloudflare Durable Objects 官方开发指南：构建强一致性的边缘持久化状态与实时协同服务。",
    "descriptionEn": "Official guide for building, debugging, and reviewing Cloudflare Durable Objects for stateful edge coordination.",
    "keywords": [
      "durable objects",
      "cloudflare",
      "有状态",
      "websocket"
    ]
  },
  {
    "id": "anthropics/skills/canvas-design",
    "skillId": "canvas-design",
    "name": "canvas-design",
    "source": "anthropics/skills",
    "commit": "e4bb5d960d87126ff3b3a8af1a104b7db67560ba",
    "path": "skills/canvas-design",
    "official": true,
    "category": "media-vision",
    "installs": 149441,
    "descriptionZh": "Anthropic 官方视觉海报与画布创作技能：运用设计原则输出高质量 PNG 与 PDF 视觉稿。",
    "descriptionEn": "Official Anthropic visual design skill for creating polished posters and artwork exported as PNG and PDF documents.",
    "keywords": [
      "海报设计",
      "画布",
      "png",
      "pdf",
      "visual"
    ]
  },
  {
    "id": "juliusbrussee/caveman/safe-refactor",
    "skillId": "safe-refactor",
    "name": "safe-refactor",
    "source": "juliusbrussee/caveman",
    "commit": "c5fea1e0b4f1a619f1c92f0ca5faa78d746bff97",
    "path": "skills/safe-refactor",
    "official": false,
    "category": "developer-tools",
    "installs": 149063,
    "descriptionZh": "在严格保持对外接口、失败行为与执行顺序不变的前提下分步重构代码，并通过前后验证确保行为等价。",
    "descriptionEn": "Guides behavior-preserving code refactoring—extraction, consolidation, and ownership moves—bracketed by verification before and after structural edits.",
    "keywords": [
      "安全重构",
      "safe refactor",
      "行为等价",
      "代码清理"
    ]
  },
  {
    "id": "juliusbrussee/caveman/caveman-learn",
    "skillId": "caveman-learn",
    "name": "caveman-learn",
    "source": "juliusbrussee/caveman",
    "commit": "c5fea1e0b4f1a619f1c92f0ca5faa78d746bff97",
    "path": "skills/caveman-learn",
    "official": false,
    "category": "agents-workflows",
    "installs": 149046,
    "descriptionZh": "解析 Caveman token 消耗分析报告并按项征得确认后执行精简优化，降低智能体上下文冗余与运行成本。",
    "descriptionEn": "Acts on Caveman learn token reports by applying consent-gated optimizations—such as trimming heavy instruction files or offloading context—to reduce agent token costs.",
    "keywords": [
      "Token优化",
      "caveman learn",
      "上下文精简",
      "agent cost"
    ]
  },
  {
    "id": "nutlope/hallmark/hallmark",
    "skillId": "hallmark",
    "name": "hallmark",
    "source": "nutlope/hallmark",
    "commit": "04977e15f3dfd6ee4b74c887dac3eb52665d6c92",
    "path": "skills/hallmark",
    "official": false,
    "category": "ui-experience",
    "installs": 147670,
    "descriptionZh": "网页与新页面视觉设计增强技能，避免千篇一律的 AI 模板感，打造具备专业设计质感的前端界面并支持定向重设计与审计。",
    "descriptionEn": "Elevates newly designed websites and pages beyond generic AI aesthetics with deliberate craft, supporting `/hallmark redesign` and design audits on request.",
    "keywords": [
      "网页设计",
      "UI质感",
      "hallmark",
      "redesign"
    ]
  },
  {
    "id": "prisma/skills/prisma-orm-setup",
    "skillId": "prisma-orm-setup",
    "name": "prisma-orm-setup",
    "source": "prisma/skills",
    "commit": "8bc720f16102b3acce16e789c027f19b26492e87",
    "path": "prisma-orm-setup",
    "official": true,
    "category": "developer-tools",
    "installs": 147347,
    "descriptionZh": "初始化或排查 Prisma ORM（兼容 v6/v7/v8）数据库连接配置，支持 PostgreSQL、MySQL、SQLite、MongoDB 等数据库及缺失 `DATABASE_URL` 修复。",
    "descriptionEn": "Sets up Prisma ORM (versions 6–8) and troubleshoots missing or unreachable `DATABASE_URL` connections across PostgreSQL, MySQL, SQLite, MongoDB, and Prisma Postgres.",
    "keywords": [
      "Prisma ORM",
      "数据库连接",
      "DATABASE_URL",
      "ORM配置"
    ]
  },
  {
    "id": "convex/agent-skills/convex-create-component",
    "skillId": "convex-create-component",
    "name": "convex-create-component",
    "source": "convex/agent-skills",
    "commit": "13849038a4d674250dceac448da2ae1a846d4d28",
    "path": "skills/convex-create-component",
    "official": false,
    "category": "developer-tools",
    "installs": 146969,
    "descriptionZh": "构建具备独立数据表与清晰应用边界的可复用 Convex 后端组件，适用于封装第三方集成或模块化后端能力。",
    "descriptionEn": "Builds reusable Convex backend components with isolated tables and clean app-facing APIs for modular logic and third-party integrations.",
    "keywords": [
      "Convex组件",
      "后端模块化",
      "convex component",
      "TypeScript"
    ]
  },
  {
    "id": "cloudflare/security-audit-skill/security-audit",
    "skillId": "security-audit",
    "name": "security-audit",
    "source": "cloudflare/security-audit-skill",
    "commit": "c1c8a8c1471069fb0e188eeaff69b8e8db6564a8",
    "path": "skills/security-audit",
    "official": true,
    "category": "developer-tools",
    "installs": 146625,
    "descriptionZh": "Cloudflare 官方安全审计技能：针对代码库、API、CLI 与服务进行漏洞扫描与安全审查。",
    "descriptionEn": "Official Cloudflare security audit skill for vulnerability reviews across codebases, APIs, CLIs, and services.",
    "keywords": [
      "安全审计",
      "代码审计",
      "cloudflare",
      "vulnerability"
    ]
  },
  {
    "id": "cloudflare/skills/agents-sdk",
    "skillId": "agents-sdk",
    "name": "agents-sdk",
    "source": "cloudflare/skills",
    "commit": "14472d57ac968d1a0322a568077277209b259183",
    "path": "skills/agents-sdk",
    "official": true,
    "category": "agents-workflows",
    "installs": 144923,
    "descriptionZh": "Cloudflare Agents SDK 官方开发技能：构建、调试与审查运行在边缘的有状态 AI Agent。",
    "descriptionEn": "Official Cloudflare Agents SDK skill for building, debugging, and reviewing stateful edge AI agents.",
    "keywords": [
      "cloudflare",
      "edge agent",
      "边缘智能体"
    ]
  },
  {
    "id": "convex/agent-skills/convex-quickstart",
    "skillId": "convex-quickstart",
    "name": "convex-quickstart",
    "source": "convex/agent-skills",
    "commit": "603f4920e15334e26614dcdca44816a4007ee255",
    "path": "skills/convex-quickstart",
    "official": false,
    "category": "developer-tools",
    "installs": 144274,
    "descriptionZh": "从一句话想法快速搭起 Convex 实时后端与 Web 前端模板，含实时同步与类型安全函数。",
    "descriptionEn": "Bootstraps a reactive Convex backend + web frontend template from a single idea with real-time sync.",
    "keywords": [
      "convex",
      "实时后端",
      "realtime",
      "全栈"
    ]
  },
  {
    "id": "firebase/agent-skills/firebase-remote-config-basics",
    "skillId": "firebase-remote-config-basics",
    "name": "firebase-remote-config-basics",
    "source": "firebase/agent-skills",
    "commit": "c95b90106b8264b009bc7011eb5a407bd99c8d77",
    "path": "skills/firebase-remote-config-basics",
    "official": true,
    "category": "developer-tools",
    "installs": 141316,
    "descriptionZh": "管理 Firebase Remote Config 远程配置模板、特性开关与版本历史，并在 Android/iOS 中集成参数拉取与实时监听。",
    "descriptionEn": "Manages Firebase Remote Config templates, feature flags, version history, and mobile SDK loading strategies including `fetchAndActivate()` and real-time listeners.",
    "keywords": [
      "Remote Config",
      "特性开关",
      "feature flags",
      "Firebase"
    ]
  },
  {
    "id": "cloudflare/skills/cloudflare-email-service",
    "skillId": "cloudflare-email-service",
    "name": "cloudflare-email-service",
    "source": "cloudflare/skills",
    "commit": "a1a43d22585ad23bc4e51dc45dd70be030315939",
    "path": "skills/cloudflare-email-service",
    "official": true,
    "category": "integrations-sharing",
    "installs": 139570,
    "descriptionZh": "基于实时文档实现或排查 Cloudflare Email Sending 事务性发信与 Email Routing 邮件路由集成配置。",
    "descriptionEn": "Implements and troubleshoots Cloudflare Email Sending and Email Routing integrations along with their email delivery configuration.",
    "keywords": [
      "Cloudflare Email",
      "邮件路由",
      "事务性邮件",
      "email delivery"
    ]
  },
  {
    "id": "better-auth/skills/better-auth-best-practices",
    "skillId": "better-auth-best-practices",
    "name": "better-auth-best-practices",
    "source": "better-auth/skills",
    "commit": "20c9e88a5c007461a703f1c213572b073196113e",
    "path": "better-auth/best-practices",
    "official": true,
    "category": "developer-tools",
    "installs": 136106,
    "descriptionZh": "Better Auth 官方最佳实践：配置服务端与客户端、数据库适配器、会话管理与登录插件。",
    "descriptionEn": "Official Better Auth best practices for server/client setup, database adapters, sessions, and auth plugins.",
    "keywords": [
      "认证",
      "登录",
      "auth",
      "better-auth",
      "鉴权"
    ]
  },
  {
    "id": "arvindrk/extract-design-system/extract-design-system",
    "skillId": "extract-design-system",
    "name": "extract-design-system",
    "source": "arvindrk/extract-design-system",
    "commit": "1873741ba8dea755e35e6e15134f7918cd58e036",
    "path": "skills/extract-design-system",
    "official": false,
    "category": "ui-experience",
    "installs": 132845,
    "descriptionZh": "从任意公开网站提取配色、字号、间距与圆角等设计原语，快速生成项目 Design Token 初始文件。",
    "descriptionEn": "Extracts visual design primitives from public websites and generates starter design token files.",
    "keywords": [
      "设计系统",
      "design token",
      "配色提取",
      "主题"
    ]
  },
  {
    "id": "cloudflare/skills/cloudflare-one",
    "skillId": "cloudflare-one",
    "name": "cloudflare-one",
    "source": "cloudflare/skills",
    "commit": "a1a43d22585ad23bc4e51dc45dd70be030315939",
    "path": "skills/cloudflare-one",
    "official": true,
    "category": "developer-tools",
    "installs": 131045,
    "descriptionZh": "设计、配置与审计 Cloudflare One 零信任及 SASE 架构，并指导非浏览器客户端安全访问受 Cloudflare Access 保护的资源。",
    "descriptionEn": "Designs, configures, and troubleshoots Cloudflare One Zero Trust and SASE deployments, including non-browser client access through Cloudflare Access.",
    "keywords": [
      "Cloudflare One",
      "Zero Trust",
      "零信任",
      "SASE"
    ]
  },
  {
    "id": "cloudflare/skills/turnstile-spin",
    "skillId": "turnstile-spin",
    "name": "turnstile-spin",
    "source": "cloudflare/skills",
    "commit": "a1a43d22585ad23bc4e51dc45dd70be030315939",
    "path": "skills/turnstile-spin",
    "official": true,
    "category": "developer-tools",
    "installs": 130257,
    "descriptionZh": "为前后端应用端到端接入、修复或迁移 Cloudflare Turnstile 人机验证组件，包含服务端 Siteverify 校验与实测验证。",
    "descriptionEn": "Integrates, repairs, or migrates Cloudflare Turnstile bot verification end-to-end across frontend widgets and server-side Siteverify validation.",
    "keywords": [
      "Cloudflare Turnstile",
      "人机验证",
      "Siteverify",
      "bot protection"
    ]
  },
  {
    "id": "anthropics/skills/web-artifacts-builder",
    "skillId": "web-artifacts-builder",
    "name": "web-artifacts-builder",
    "source": "anthropics/skills",
    "commit": "e4bb5d960d87126ff3b3a8af1a104b7db67560ba",
    "path": "skills/web-artifacts-builder",
    "official": true,
    "category": "ui-experience",
    "installs": 129233,
    "descriptionZh": "使用 React、Tailwind CSS 与现代前端组件构建多组件、可交互的精致 Web 成品。",
    "descriptionEn": "Toolkit for building elaborate, multi-component interactive web artifacts with React and Tailwind CSS.",
    "keywords": [
      "react",
      "tailwind",
      "web成品",
      "artifacts"
    ]
  },
  {
    "id": "anthropics/skills/brand-guidelines",
    "skillId": "brand-guidelines",
    "name": "brand-guidelines",
    "source": "anthropics/skills",
    "commit": "c82f95bc9d46711013adb11f692bcd915f559ce0",
    "path": "skills/brand-guidelines",
    "official": true,
    "category": "ui-experience",
    "installs": 128652,
    "descriptionZh": "为各类视觉产出物应用 Anthropic 官方品牌色彩体系、字体排版与视觉规范，确保文档与页面呈现统一的企业品牌风格。",
    "descriptionEn": "Applies Anthropic's official brand colors, typography, and visual design standards to slides, documents, and web artifacts.",
    "keywords": [
      "品牌规范",
      "brand guidelines",
      "视觉风格",
      "Anthropic"
    ]
  },
  {
    "id": "cloudflare/skills/cloudflare-one-migrations",
    "skillId": "cloudflare-one-migrations",
    "name": "cloudflare-one-migrations",
    "source": "cloudflare/skills",
    "commit": "a1a43d22585ad23bc4e51dc45dd70be030315939",
    "path": "skills/cloudflare-one-migrations",
    "official": true,
    "category": "developer-tools",
    "installs": 126254,
    "descriptionZh": "评估并规划从 Zscaler、Palo Alto Prisma 或传统 VPN/SWG/SD-WAN 向 Cloudflare One 迁移的策略映射、能力差距与分阶段上线方案。",
    "descriptionEn": "Assesses and plans migrations from legacy VPN, SWG, Zscaler, or Palo Alto SASE stacks to Cloudflare One with policy mapping and parity gap analysis.",
    "keywords": [
      "Cloudflare迁移",
      "SASE迁移",
      "VPN替代",
      "policy mapping"
    ]
  },
  {
    "id": "solana-foundation/solana-dev-skill/solana-dev",
    "skillId": "solana-dev",
    "name": "solana-dev",
    "source": "solana-foundation/solana-dev-skill",
    "commit": "c9da2624cc6baca5c8c2123ea50d92ef19f1c917",
    "path": "skills/solana-dev",
    "official": false,
    "category": "developer-tools",
    "installs": 124405,
    "descriptionZh": "Solana 区块链开发技能：编写 Anchor 合约、构建 dApp、创建代币与集成钱包连接。",
    "descriptionEn": "Solana development guide for writing Anchor programs, building dApps, tokens, and wallet integrations.",
    "keywords": [
      "solana",
      "web3",
      "anchor",
      "区块链"
    ]
  },
  {
    "id": "convex/agent-skills/convex",
    "skillId": "convex",
    "name": "convex",
    "source": "convex/agent-skills",
    "commit": "13849038a4d674250dceac448da2ae1a846d4d28",
    "path": "skills/convex",
    "official": false,
    "category": "developer-tools",
    "installs": 124304,
    "descriptionZh": "基于全栈 TypeScript 响应式后端平台 Convex 构建应用，一站式集成事务性数据库、服务端函数、定时任务、文件存储、认证及实时同步。",
    "descriptionEn": "Guides full-stack TypeScript backend development on Convex—covering reactive database queries, transactions, auth, scheduling, storage, and drop-in components.",
    "keywords": [
      "Convex",
      "实时后端",
      "TypeScript全栈",
      "reactive database"
    ]
  },
  {
    "id": "mastra-ai/skills/mastra",
    "skillId": "mastra",
    "name": "mastra",
    "source": "mastra-ai/skills",
    "commit": "045740138738bee82d5c9bbebea2f4373b5ca2dc",
    "path": "skills/mastra",
    "official": true,
    "category": "agents-workflows",
    "installs": 121936,
    "descriptionZh": "Mastra TypeScript AI 框架官方指南：涵盖 Agent、工作流、工具、记忆、工作区与存储。",
    "descriptionEn": "Official Mastra framework guide covering agents, workflows, tools, memory, workspaces, and storage.",
    "keywords": [
      "mastra",
      "typescript",
      "agent框架",
      "workflow"
    ]
  },
  {
    "id": "intellectronica/agent-skills/notion-api",
    "skillId": "notion-api",
    "name": "notion-api",
    "source": "intellectronica/agent-skills",
    "commit": "9b0e00ad1b941165e2506545bbfddafa34cf2cb8",
    "path": "skills/notion-api",
    "official": false,
    "category": "integrations-sharing",
    "installs": 120348,
    "descriptionZh": "通过 REST API 完整操作 Notion 页面、数据库、块内容与检索工作区知识。",
    "descriptionEn": "Comprehensive guide for reading, creating, querying, and updating Notion pages and databases via REST API.",
    "keywords": [
      "notion",
      "笔记",
      "知识库",
      "api"
    ]
  },
  {
    "id": "mcollina/skills/fastify-best-practices",
    "skillId": "fastify-best-practices",
    "name": "fastify-best-practices",
    "source": "mcollina/skills",
    "commit": "c75d70dbfbe991d8cec42aeda0b64ff14fbb9ac7",
    "path": "skills/fastify",
    "official": false,
    "category": "developer-tools",
    "installs": 118593,
    "descriptionZh": "指导基于 TypeScript/JavaScript 构建与调试 Fastify 后端及 REST API，涵盖插件封装、JSON Schema 校验、生命周期钩子、Pino 日志与生产性能优化。",
    "descriptionEn": "Guides Fastify Node.js backend and REST API development, covering plugins, JSON Schema validation, request lifecycle hooks, Pino logging, WebSockets, and production hardening.",
    "keywords": [
      "Fastify",
      "Node.js后端",
      "REST API",
      "TypeScript"
    ]
  },
  {
    "id": "spillwavesolutions/design-doc-mermaid/design-doc-mermaid",
    "skillId": "design-doc-mermaid",
    "name": "design-doc-mermaid",
    "source": "spillwavesolutions/design-doc-mermaid",
    "commit": "c36d83503d2ba9c1e51638dc2d8a34758a377dea",
    "path": "",
    "official": false,
    "category": "media-vision",
    "installs": 117941,
    "descriptionZh": "从需求文本或源码自动生成 Mermaid 流程图、时序图、类图、ER 图、状态图与 C4 架构图。",
    "descriptionEn": "Generates Mermaid flowcharts, sequence, class, ER, state, and C4 architecture diagrams from prose or source code.",
    "keywords": [
      "mermaid",
      "流程图",
      "架构图",
      "时序图",
      "图表"
    ]
  },
  {
    "id": "currents-dev/playwright-best-practices-skill/playwright-best-practices",
    "skillId": "playwright-best-practices",
    "name": "playwright-best-practices",
    "source": "currents-dev/playwright-best-practices-skill",
    "commit": "0b75b5835a87de1fdd202ba965f3bc5a27738fdf",
    "path": "playwright-best-practices",
    "official": false,
    "category": "web-browser",
    "installs": 117689,
    "descriptionZh": "Playwright 测试最佳实践：治理不稳定（Flaky）用例、实现 Page Object Model 与 CI/CD 提速。",
    "descriptionEn": "Playwright best practices for writing reliable tests, fixing flaky specs, Page Object Model, and CI optimization.",
    "keywords": [
      "playwright",
      "flaky",
      "pom",
      "自动化测试"
    ]
  },
  {
    "id": "2dmurali/review-loop-skill/review-loop",
    "skillId": "review-loop",
    "name": "review-loop",
    "source": "2dmurali/review-loop-skill",
    "commit": "0980fb7430997f7c8b26c694c9ff797ce7602378",
    "path": "review-loop",
    "official": false,
    "category": "agents-workflows",
    "installs": 117645,
    "descriptionZh": "启动执行与评审迭代闭环，派生评审子智能体按 1–10 分评估产出并给出可执行反馈，持续修订直至达到质量门槛。",
    "descriptionEn": "Runs an iterative worker-reviewer loop that spawns a critic subagent to score work 1–10 with actionable feedback until the quality gate is met.",
    "keywords": [
      "评审闭环",
      "review loop",
      "子智能体",
      "质量门禁"
    ]
  },
  {
    "id": "remotion-dev/skills/remotion-elements",
    "skillId": "remotion-elements",
    "name": "remotion-elements",
    "source": "remotion-dev/skills",
    "commit": "95b307d6c8b2de01548b5c8f8a1e396c18c83bbd",
    "path": "skills/remotion-elements",
    "official": true,
    "category": "media-vision",
    "installs": 115706,
    "descriptionZh": "通过 Remotion CLI 安装并注册可复用的 React 视频组件（标题、背景、图表、字幕样式等），加速程序化视频制作。",
    "descriptionEn": "Installs and registers reusable React video components—titles, backgrounds, charts, and captions—into Remotion projects and Remotion Studio.",
    "keywords": [
      "Remotion",
      "视频组件",
      "React视频",
      "motion graphics"
    ]
  },
  {
    "id": "anthropics/skills/theme-factory",
    "skillId": "theme-factory",
    "name": "theme-factory",
    "source": "anthropics/skills",
    "commit": "c82f95bc9d46711013adb11f692bcd915f559ce0",
    "path": "skills/theme-factory",
    "official": true,
    "category": "ui-experience",
    "installs": 112662,
    "descriptionZh": "提供 10 套预设专业配色与字体主题并支持即时定制生成，用于快速美化幻灯片、报告及 HTML 落地页等产出物。",
    "descriptionEn": "Styles slides, reports, and HTML pages using 10 curated font-and-color theme presets or dynamically generated custom themes.",
    "keywords": [
      "主题样式",
      "theme factory",
      "配色方案",
      "字体排版"
    ]
  },
  {
    "id": "nrwl/nx-ai-agents-config/nx-workspace",
    "skillId": "nx-workspace",
    "name": "nx-workspace",
    "source": "nrwl/nx-ai-agents-config",
    "commit": "c48696730a83a180dadf4a3ce759a682e2268ddd",
    "path": "generated/.agents/skills/nx-workspace",
    "official": false,
    "category": "developer-tools",
    "installs": 112284,
    "descriptionZh": "理解与排查 Nx Monorepo 工作区结构、项目依赖图、任务缓存与命令失败问题。",
    "descriptionEn": "Explores and troubleshoots Nx monorepo workspaces, project graphs, task pipelines, and command failures.",
    "keywords": [
      "nx",
      "monorepo",
      "工作区",
      "构建"
    ]
  },
  {
    "id": "anthropics/skills/doc-coauthoring",
    "skillId": "doc-coauthoring",
    "name": "doc-coauthoring",
    "source": "anthropics/skills",
    "commit": "c82f95bc9d46711013adb11f692bcd915f559ce0",
    "path": "skills/doc-coauthoring",
    "official": true,
    "category": "knowledge-research",
    "installs": 111561,
    "descriptionZh": "引导用户通过结构化协作流程撰写技术方案、PRD、决策文档与设计规范，高效完成上下文对齐、迭代打磨与读者视角校验。",
    "descriptionEn": "Guides users through a structured co-authoring workflow for specs, proposals, and decision docs—aligning context, iterating drafts, and verifying reader clarity.",
    "keywords": [
      "文档共创",
      "doc coauthoring",
      "技术方案",
      "PRD撰写"
    ]
  },
  {
    "id": "greensock/gsap-skills/gsap-core",
    "skillId": "gsap-core",
    "name": "gsap-core",
    "source": "greensock/gsap-skills",
    "commit": "aed9cfd3277740755f6bfc1155c7aa645403b760",
    "path": "skills/gsap-core",
    "official": false,
    "category": "ui-experience",
    "installs": 109826,
    "descriptionZh": "GSAP 核心动画 API 官方指南：涵盖 `gsap.to/from/fromTo`、缓动、错峰与响应式 `matchMedia()`。",
    "descriptionEn": "Official GSAP core API skill covering tweens, easing, staggers, defaults, and responsive `gsap.matchMedia()`.",
    "keywords": [
      "gsap",
      "动画",
      "animation",
      "tween"
    ]
  },
  {
    "id": "browser-act/skills/browser-act",
    "skillId": "browser-act",
    "name": "browser-act",
    "source": "browser-act/skills",
    "commit": "593316aa0f8ccd88bdf745c92b24a50641701973",
    "path": "browser-act",
    "official": false,
    "category": "web-browser",
    "installs": 108629,
    "descriptionZh": "面向 AI 智能体的浏览器自动化 CLI 技能，支持 JS 渲染抓取、持久化登录会话、并发多标签操作、表单交互、截屏及 XHR/HAR 抓包。",
    "descriptionEn": "Controls the `browser-act` CLI for AI browser automation, including JS-rendered extraction, persistent sessions, parallel tabs, form actions, screenshots, and HAR capture.",
    "keywords": [
      "browser-act",
      "浏览器自动化",
      "网页抓取",
      "HAR抓包"
    ]
  },
  {
    "id": "googlechrome/modern-web-guidance/modern-web-guidance",
    "skillId": "modern-web-guidance",
    "name": "modern-web-guidance",
    "source": "googlechrome/modern-web-guidance",
    "commit": "2b4aa13a72dd47cd135b06ce5abfccd92e19b24f",
    "path": "skills/modern-web-guidance",
    "official": false,
    "category": "ui-experience",
    "installs": 108397,
    "descriptionZh": "Chrome 团队现代 Web 开发指南：查询最新 HTML、CSS 与浏览器原生 JavaScript 最佳实践。",
    "descriptionEn": "Modern HTML, CSS, and client-side JavaScript best-practice guidance from the Chrome web ecosystem.",
    "keywords": [
      "chrome",
      "html",
      "css",
      "web标准"
    ]
  },
  {
    "id": "stripe/ai/stripe-best-practices",
    "skillId": "stripe-best-practices",
    "name": "stripe-best-practices",
    "source": "stripe/ai",
    "commit": "f10dc33c434e1daf5e001ec1c50594a6cde1bdbb",
    "path": "providers/agent-plugins/plugin/skills/stripe-best-practices",
    "official": true,
    "category": "developer-tools",
    "installs": 106916,
    "descriptionZh": "Stripe 官方支付集成最佳实践：沙盒环境规划、Checkout、订阅计费与 Webhook 安全处理。",
    "descriptionEn": "Official Stripe integration best practices covering sandboxes, APIs, subscriptions, and webhook handling.",
    "keywords": [
      "stripe",
      "支付",
      "订阅计费",
      "payment"
    ]
  },
  {
    "id": "wshobson/agents/typescript-advanced-types",
    "skillId": "typescript-advanced-types",
    "name": "typescript-advanced-types",
    "source": "wshobson/agents",
    "commit": "34e50fee32114afd9475f25d81492712f08cb71c",
    "path": "plugins/javascript-typescript/skills/typescript-advanced-types",
    "official": false,
    "category": "developer-tools",
    "installs": 105946,
    "descriptionZh": "深入驾驭 TypeScript 高级类型系统：泛型约束、条件类型、映射类型与模板字面量类型体操。",
    "descriptionEn": "Guides advanced TypeScript patterns including generics, conditional types, mapped types, and template literals.",
    "keywords": [
      "typescript",
      "类型系统",
      "泛型",
      "ts"
    ]
  },
  {
    "id": "firecrawl/cli/firecrawl",
    "skillId": "firecrawl",
    "name": "firecrawl",
    "source": "firecrawl/cli",
    "commit": "a9ce64e4d114fd203d8402ca000339d66e902cde",
    "path": "skills/firecrawl",
    "official": true,
    "category": "web-browser",
    "installs": 105873,
    "descriptionZh": "Firecrawl 官方 CLI 综合技能：面向联网调研、网页读取、结构化提取与多页面资料收集。",
    "descriptionEn": "Official Firecrawl CLI skill for live web research, reading pages, structured extraction, and gathering sources.",
    "keywords": [
      "firecrawl",
      "网页抓取",
      "联网搜索",
      "markdown"
    ]
  },
  {
    "id": "cloudflare/skills/sandbox-stable",
    "skillId": "sandbox-stable",
    "name": "sandbox-stable",
    "source": "cloudflare/skills",
    "commit": "a1a43d22585ad23bc4e51dc45dd70be030315939",
    "path": "skills/sandbox-stable",
    "official": true,
    "category": "developer-tools",
    "installs": 105099,
    "descriptionZh": "基于稳定版 `@cloudflare/sandbox` SDK 构建与维护运行在 Cloudflare Containers 上的隔离 Linux 沙箱应用，并由 Workers 驱动。",
    "descriptionEn": "Builds and maintains Workers-driven isolated Linux sandbox environments on Cloudflare Containers using the stable `@cloudflare/sandbox` package.",
    "keywords": [
      "Cloudflare Sandbox",
      "容器沙箱",
      "Workers",
      "Linux环境"
    ]
  },
  {
    "id": "greensock/gsap-skills/gsap-scrolltrigger",
    "skillId": "gsap-scrolltrigger",
    "name": "gsap-scrolltrigger",
    "source": "greensock/gsap-skills",
    "commit": "aed9cfd3277740755f6bfc1155c7aa645403b760",
    "path": "skills/gsap-scrolltrigger",
    "official": false,
    "category": "ui-experience",
    "installs": 104904,
    "descriptionZh": "GSAP 官方 ScrollTrigger 滚动动画技能，实现滚动触发补间、视差效果、元素钉选（Pin）及滚动进度同步（Scrub）。",
    "descriptionEn": "Official GSAP ScrollTrigger guide for building scroll-linked animations, parallax effects, pinned sections, and scrub-synchronized motion.",
    "keywords": [
      "GSAP",
      "ScrollTrigger",
      "滚动动画",
      "视差效果"
    ]
  },
  {
    "id": "anthropics/skills/algorithmic-art",
    "skillId": "algorithmic-art",
    "name": "algorithmic-art",
    "source": "anthropics/skills",
    "commit": "c82f95bc9d46711013adb11f692bcd915f559ce0",
    "path": "skills/algorithmic-art",
    "official": true,
    "category": "media-vision",
    "installs": 104708,
    "descriptionZh": "基于 p5.js 编写具备种子随机性与交互式参数探索的原创算法生成艺术，涵盖流场、粒子系统等计算美学表达。",
    "descriptionEn": "Creates original algorithmic and generative art—such as flow fields and particle systems—in p5.js with seeded randomness and interactive parameter controls.",
    "keywords": [
      "生成艺术",
      "algorithmic art",
      "p5.js",
      "粒子系统"
    ]
  },
  {
    "id": "cloudflare/skills/sandbox-next",
    "skillId": "sandbox-next",
    "name": "sandbox-next",
    "source": "cloudflare/skills",
    "commit": "a1a43d22585ad23bc4e51dc45dd70be030315939",
    "path": "skills/sandbox-next",
    "official": true,
    "category": "developer-tools",
    "installs": 104206,
    "descriptionZh": "基于预览版 `@cloudflare/sandbox@next`（SDK 1.0 预览版）开发与维护由 Workers 驱动的 Cloudflare 隔离 Linux 沙箱应用。",
    "descriptionEn": "Builds and maintains Workers-driven Cloudflare Sandbox apps on the `@cloudflare/sandbox@next` (1.0 preview) SDK using current preview types and docs.",
    "keywords": [
      "Cloudflare Sandbox",
      "SDK 1.0预览",
      "Containers",
      "沙箱开发"
    ]
  },
  {
    "id": "cloudflare/skills/sandbox-migrate-to-next",
    "skillId": "sandbox-migrate-to-next",
    "name": "sandbox-migrate-to-next",
    "source": "cloudflare/skills",
    "commit": "a1a43d22585ad23bc4e51dc45dd70be030315939",
    "path": "skills/sandbox-migrate-to-next",
    "official": true,
    "category": "developer-tools",
    "installs": 104089,
    "descriptionZh": "按步骤将现有稳定版 `@cloudflare/sandbox` 应用平滑迁移至 `@cloudflare/sandbox@next`（SDK 1.0 预览版）。",
    "descriptionEn": "Migrates existing Cloudflare Sandbox applications step-by-step from the stable `@cloudflare/sandbox` package to `@cloudflare/sandbox@next` (1.0 preview).",
    "keywords": [
      "Sandbox迁移",
      "版本升级",
      "Cloudflare",
      "SDK迁移"
    ]
  },
  {
    "id": "typesafe-ai/skills/typesafe-ai",
    "skillId": "typesafe-ai",
    "name": "typesafe-ai",
    "source": "typesafe-ai/skills",
    "commit": "302eea662c54bca6730873fe245bec1d69ebc23d",
    "path": "skills/typesafe-ai",
    "official": false,
    "category": "developer-tools",
    "installs": 103851,
    "descriptionZh": "集成与调试 TypeSafe System One 决策模型（如 Jev），用返回校准概率的类型安全问答替代脆弱正则或提示词解析逻辑。",
    "descriptionEn": "Integrates and debugs TypeSafe System One decision models (such as Jev) to replace brittle heuristics or LLM prompt-parsing with typed, probability-calibrated queries.",
    "keywords": [
      "TypeSafe AI",
      "决策模型",
      "类型安全",
      "概率校准"
    ]
  },
  {
    "id": "obsidianmd/obsidian-skills/obsidian-markdown",
    "skillId": "obsidian-markdown",
    "name": "obsidian-markdown",
    "source": "obsidianmd/obsidian-skills",
    "commit": "b110b2f8e9eb1f287892f937050dfd40af862cbb",
    "path": "plugins/obsidian/skills/obsidian-markdown",
    "official": false,
    "category": "knowledge-research",
    "installs": 103685,
    "descriptionZh": "编写与编辑 Obsidian 风格 Markdown：双链（Wikilinks）、嵌入、Callout 与 Frontmatter 属性。",
    "descriptionEn": "Create and edit Obsidian Flavored Markdown with wikilinks, embeds, callouts, and frontmatter properties.",
    "keywords": [
      "obsidian",
      "笔记",
      "markdown",
      "双链",
      "知识管理"
    ]
  },
  {
    "id": "addyosmani/agent-skills/code-review-and-quality",
    "skillId": "code-review-and-quality",
    "name": "code-review-and-quality",
    "source": "addyosmani/agent-skills",
    "commit": "57d90c8b288b6d87787e6451f24af6e095ef4488",
    "path": "skills/code-review-and-quality",
    "official": false,
    "category": "developer-tools",
    "installs": 103429,
    "descriptionZh": "在合并代码前开展多维度质量审查，系统评估自身、其他智能体或人类提交的 Diff 与 PR 的正确性、安全性及可维护性。",
    "descriptionEn": "Conducts multi-axis code reviews of diffs and pull requests across correctness, security, and maintainability before changes enter the main branch.",
    "keywords": [
      "代码审查",
      "code review",
      "质量评估",
      "PR检查"
    ]
  },
  {
    "id": "greensock/gsap-skills/gsap-timeline",
    "skillId": "gsap-timeline",
    "name": "gsap-timeline",
    "source": "greensock/gsap-skills",
    "commit": "aed9cfd3277740755f6bfc1155c7aa645403b760",
    "path": "skills/gsap-timeline",
    "official": false,
    "category": "ui-experience",
    "installs": 101562,
    "descriptionZh": "GSAP 官方时间轴（Timeline）技能，指导使用 `gsap.timeline()`、位置参数与嵌套时间轴编排多步骤序列化与并行动画。",
    "descriptionEn": "Official GSAP Timeline guide for choreographing multi-step sequenced and parallel animations using `gsap.timeline()`, position parameters, and nested playback.",
    "keywords": [
      "GSAP Timeline",
      "动画时间轴",
      "关键帧编排",
      "animation"
    ]
  },
  {
    "id": "browser-use/browser-use/browser-use",
    "skillId": "browser-use",
    "name": "browser-use",
    "source": "browser-use/browser-use",
    "commit": "753d629d76eb2b670f4cf467f3355bbe750f6845",
    "path": "browser_use/skills/browser-use",
    "official": true,
    "category": "web-browser",
    "installs": 101005,
    "descriptionZh": "通过 CDP 直接操控浏览器完成自动化操作、数据抓取、测试与截图，亦支持云端托管浏览器。",
    "descriptionEn": "Official Browser Use skill for direct CDP browser control, web scraping, testing, screenshots, and cloud browsers.",
    "keywords": [
      "cdp",
      "浏览器控制",
      "browser-use",
      "网页操作"
    ]
  },
  {
    "id": "greensock/gsap-skills/gsap-performance",
    "skillId": "gsap-performance",
    "name": "gsap-performance",
    "source": "greensock/gsap-skills",
    "commit": "aed9cfd3277740755f6bfc1155c7aa645403b760",
    "path": "skills/gsap-performance",
    "official": false,
    "category": "ui-experience",
    "installs": 100708,
    "descriptionZh": "GSAP 官方性能优化指南，通过优先使用 Transform、避免布局抖动及合理批处理实现流畅 60fps 动画渲染。",
    "descriptionEn": "Official GSAP performance guide for achieving smooth 60fps animations by favoring transforms, batching updates, and avoiding layout thrashing.",
    "keywords": [
      "GSAP性能",
      "60fps",
      "动画优化",
      "layout thrashing"
    ]
  },
  {
    "id": "addyosmani/agent-skills/security-and-hardening",
    "skillId": "security-and-hardening",
    "name": "security-and-hardening",
    "source": "addyosmani/agent-skills",
    "commit": "e997ac5b9a74eab332d5e9793bb38a38c8cfdd74",
    "path": "skills/security-and-hardening",
    "official": false,
    "category": "developer-tools",
    "installs": 100699,
    "descriptionZh": "代码安全加固指南：审计输入校验、身份认证、敏感数据处理与常见 Web/后端漏洞。",
    "descriptionEn": "Code security hardening guide covering input validation, authentication, sensitive data handling, and vulnerability audits.",
    "keywords": [
      "安全加固",
      "漏洞审计",
      "addyosmani",
      "security"
    ]
  },
  {
    "id": "greensock/gsap-skills/gsap-plugins",
    "skillId": "gsap-plugins",
    "name": "gsap-plugins",
    "source": "greensock/gsap-skills",
    "commit": "aed9cfd3277740755f6bfc1155c7aa645403b760",
    "path": "skills/gsap-plugins",
    "official": false,
    "category": "ui-experience",
    "installs": 97267,
    "descriptionZh": "GSAP 官方插件体系指南，涵盖插件注册及 Flip、Draggable、SplitText、ScrollSmoother、SVG 绘制与缓动插件的使用。",
    "descriptionEn": "Official GSAP plugins guide covering plugin registration and usage of Flip, Draggable, SplitText, ScrollSmoother, SVG, physics, and easing plugins.",
    "keywords": [
      "GSAP插件",
      "Flip动画",
      "Draggable",
      "SplitText"
    ]
  },
  {
    "id": "vercel/turborepo/turborepo",
    "skillId": "turborepo",
    "name": "turborepo",
    "source": "vercel/turborepo",
    "commit": "51d6ddfcbb35d7cc264ee9b6e0ef8f4f82fc23d1",
    "path": "skills/turborepo",
    "official": true,
    "category": "developer-tools",
    "installs": 96222,
    "descriptionZh": "Vercel 官方 Turborepo 技能：配置 `turbo.json` 任务管线、本地与远程缓存及 Monorepo 排错。",
    "descriptionEn": "Official Turborepo skill for configuring `turbo.json`, task pipelines, Remote Cache, and monorepo troubleshooting.",
    "keywords": [
      "turborepo",
      "monorepo",
      "vercel",
      "缓存"
    ]
  },
  {
    "id": "greensock/gsap-skills/gsap-react",
    "skillId": "gsap-react",
    "name": "gsap-react",
    "source": "greensock/gsap-skills",
    "commit": "aed9cfd3277740755f6bfc1155c7aa645403b760",
    "path": "skills/gsap-react",
    "official": false,
    "category": "ui-experience",
    "installs": 95830,
    "descriptionZh": "GSAP 官方 React 与 Next.js 集成技能，规范使用 `useGSAP` Hook、Ref 作用域管理及组件卸载时的动画资源清理。",
    "descriptionEn": "Official GSAP React and Next.js guide for implementing animations with `useGSAP`, scoped refs, `gsap.context()`, and proper unmount cleanup.",
    "keywords": [
      "GSAP React",
      "useGSAP",
      "Next.js动画",
      "生命周期清理"
    ]
  },
  {
    "id": "addyosmani/agent-skills/frontend-ui-engineering",
    "skillId": "frontend-ui-engineering",
    "name": "frontend-ui-engineering",
    "source": "addyosmani/agent-skills",
    "commit": "57d90c8b288b6d87787e6451f24af6e095ef4488",
    "path": "skills/frontend-ui-engineering",
    "official": false,
    "category": "ui-experience",
    "installs": 95787,
    "descriptionZh": "构建满足 WCAG 无障碍标准、响应式布局与精细交互状态的生产级前端界面，避免简陋的 AI 默认生成样式。",
    "descriptionEn": "Engineers production-quality, responsive, and WCAG-accessible frontend components, layouts, and state interactions beyond generic AI-generated UI.",
    "keywords": [
      "前端UI工程",
      "frontend UI",
      "WCAG无障碍",
      "响应式布局"
    ]
  },
  {
    "id": "herdrdev/herdr/herdr",
    "skillId": "herdr",
    "name": "herdr",
    "source": "herdrdev/herdr",
    "commit": "fc0f99a5c54e40e60270c4f91c20ebaef03bb924",
    "path": "skills/herdr",
    "official": false,
    "category": "agents-workflows",
    "installs": 94826,
    "descriptionZh": "控制面向编码智能体的终端多路复用器 Herdr，用于检查或管理工作区、标签页、窗格及其中运行的其他智能体进程。",
    "descriptionEn": "Controls the Herdr terminal multiplexer for coding agents to inspect and manage workspaces, tabs, panes, commands, and fellow running agents when requested.",
    "keywords": [
      "Herdr",
      "终端多路复用",
      "terminal multiplexer",
      "智能体协同"
    ]
  },
  {
    "id": "anthropics/skills/internal-comms",
    "skillId": "internal-comms",
    "name": "internal-comms",
    "source": "anthropics/skills",
    "commit": "c82f95bc9d46711013adb11f692bcd915f559ce0",
    "path": "skills/internal-comms",
    "official": true,
    "category": "knowledge-research",
    "installs": 93826,
    "descriptionZh": "按企业内部沟通标准格式撰写各类内部材料，涵盖状态周报、3P 进展、高管简报、事故复盘、FAQ 与公司通讯。",
    "descriptionEn": "Drafts structured internal communications—including 3P updates, status reports, leadership briefs, newsletters, FAQs, and incident reports—in company formats.",
    "keywords": [
      "内部沟通",
      "internal comms",
      "周报简报",
      "事故报告"
    ]
  },
  {
    "id": "greensock/gsap-skills/gsap-utils",
    "skillId": "gsap-utils",
    "name": "gsap-utils",
    "source": "greensock/gsap-skills",
    "commit": "aed9cfd3277740755f6bfc1155c7aa645403b760",
    "path": "skills/gsap-utils",
    "official": false,
    "category": "ui-experience",
    "installs": 93722,
    "descriptionZh": "GSAP 官方 `gsap.utils` 工具函数集指南，涵盖数值夹逼、范围映射、插值、随机、对齐吸附及函数管道组合等动画数学运算。",
    "descriptionEn": "Official GSAP `gsap.utils` guide for animation math and array helpers including `clamp`, `mapRange`, `normalize`, `interpolate`, `snap`, `wrap`, and `pipe`.",
    "keywords": [
      "gsap.utils",
      "动画数学",
      "范围映射",
      "GSAP工具"
    ]
  },
  {
    "id": "addyosmani/agent-skills/performance-optimization",
    "skillId": "performance-optimization",
    "name": "performance-optimization",
    "source": "addyosmani/agent-skills",
    "commit": "e997ac5b9a74eab332d5e9793bb38a38c8cfdd74",
    "path": "skills/performance-optimization",
    "official": false,
    "category": "developer-tools",
    "installs": 92427,
    "descriptionZh": "全栈性能优化指南：定位并优化前端渲染、后端接口、慢查询与数据库瓶颈。",
    "descriptionEn": "Full-stack performance optimization guide across frontend rendering, backend endpoints, queries, and databases.",
    "keywords": [
      "性能优化",
      "全栈调优",
      "addyosmani",
      "performance"
    ]
  },
  {
    "id": "obsidianmd/obsidian-skills/obsidian-cli",
    "skillId": "obsidian-cli",
    "name": "obsidian-cli",
    "source": "obsidianmd/obsidian-skills",
    "commit": "b110b2f8e9eb1f287892f937050dfd40af862cbb",
    "path": "plugins/obsidian/skills/obsidian-cli",
    "official": false,
    "category": "knowledge-research",
    "installs": 92286,
    "descriptionZh": "通过 Obsidian CLI 读写、搜索与管理本地知识库笔记、任务和元数据属性。",
    "descriptionEn": "Interact with Obsidian vaults via CLI to read, create, search, and manage notes, tasks, and properties.",
    "keywords": [
      "obsidian",
      "vault",
      "知识库",
      "cli"
    ]
  },
  {
    "id": "addyosmani/agent-skills/spec-driven-development",
    "skillId": "spec-driven-development",
    "name": "spec-driven-development",
    "source": "addyosmani/agent-skills",
    "commit": "57d90c8b288b6d87787e6451f24af6e095ef4488",
    "path": "skills/spec-driven-development",
    "official": false,
    "category": "developer-tools",
    "installs": 91544,
    "descriptionZh": "在编码前先编写目标清晰的需求规格与 PRD，将复杂需求拆解为可独立测试的能力模块并规划 V1/V2 迭代范围。",
    "descriptionEn": "Creates clear specifications and PRDs before coding, decomposing ambiguous requirements into testable capability maps and scoped V1/V2 backlogs.",
    "keywords": [
      "规格驱动开发",
      "spec-driven",
      "PRD编写",
      "需求拆解"
    ]
  },
  {
    "id": "addyosmani/agent-skills/documentation-and-adrs",
    "skillId": "documentation-and-adrs",
    "name": "documentation-and-adrs",
    "source": "addyosmani/agent-skills",
    "commit": "57d90c8b288b6d87787e6451f24af6e095ef4488",
    "path": "skills/documentation-and-adrs",
    "official": false,
    "category": "developer-tools",
    "installs": 90153,
    "descriptionZh": "撰写架构决策记录（ADR）与技术文档，并检测文档是否与已变更的公共 API 或代码实现产生漂移过期。",
    "descriptionEn": "Authors Architecture Decision Records (ADRs) and technical docs while detecting and preventing documentation drift when code and public APIs evolve.",
    "keywords": [
      "架构决策记录",
      "ADR",
      "文档同步",
      "docs drift"
    ]
  },
  {
    "id": "addyosmani/agent-skills/planning-and-task-breakdown",
    "skillId": "planning-and-task-breakdown",
    "name": "planning-and-task-breakdown",
    "source": "addyosmani/agent-skills",
    "commit": "57d90c8b288b6d87787e6451f24af6e095ef4488",
    "path": "skills/planning-and-task-breakdown",
    "official": false,
    "category": "agents-workflows",
    "installs": 90102,
    "descriptionZh": "将需求规格拆解为附带明确验收标准的小型有序任务，识别可并行执行的子任务以提升智能体开发交付可靠性。",
    "descriptionEn": "Breaks specifications into small, ordered, verifiable tasks with explicit acceptance criteria and identifies opportunities for parallel agent execution.",
    "keywords": [
      "任务拆解",
      "task breakdown",
      "开发规划",
      "验收标准"
    ]
  },
  {
    "id": "addyosmani/agent-skills/api-and-interface-design",
    "skillId": "api-and-interface-design",
    "name": "api-and-interface-design",
    "source": "addyosmani/agent-skills",
    "commit": "57d90c8b288b6d87787e6451f24af6e095ef4488",
    "path": "skills/api-and-interface-design",
    "official": false,
    "category": "developer-tools",
    "installs": 89704,
    "descriptionZh": "指导设计稳定且防误用的 REST/GraphQL 接口、模块边界与类型契约，规范前后端及内部模块间的公共接口。",
    "descriptionEn": "Guides the design of stable, hard-to-misuse REST/GraphQL endpoints, type contracts, and clean module or frontend-backend boundaries.",
    "keywords": [
      "API设计",
      "接口契约",
      "REST/GraphQL",
      "模块边界"
    ]
  },
  {
    "id": "greensock/gsap-skills/gsap-frameworks",
    "skillId": "gsap-frameworks",
    "name": "gsap-frameworks",
    "source": "greensock/gsap-skills",
    "commit": "aed9cfd3277740755f6bfc1155c7aa645403b760",
    "path": "skills/gsap-frameworks",
    "official": false,
    "category": "ui-experience",
    "installs": 89699,
    "descriptionZh": "GSAP 官方 Vue、Nuxt、Svelte 与 SvelteKit 集成指南，规范组件生命周期挂载、选择器作用域及销毁清理。",
    "descriptionEn": "Official GSAP guide for Vue, Nuxt, Svelte, and SvelteKit covering lifecycle hooks, scoped selectors, and cleanup on component unmount.",
    "keywords": [
      "GSAP Vue",
      "GSAP Svelte",
      "框架动画",
      "生命周期"
    ]
  },
  {
    "id": "addyosmani/agent-skills/code-simplification",
    "skillId": "code-simplification",
    "name": "code-simplification",
    "source": "addyosmani/agent-skills",
    "commit": "57d90c8b288b6d87787e6451f24af6e095ef4488",
    "path": "skills/code-simplification",
    "official": false,
    "category": "developer-tools",
    "installs": 89504,
    "descriptionZh": "在不改变原有功能行为的前提下精简复杂函数与模块，降低嵌套层级并提升代码可读性与可维护性。",
    "descriptionEn": "Refactors overly complex functions and modules to reduce nesting and improve readability and maintainability without altering existing behavior.",
    "keywords": [
      "代码简化",
      "code simplification",
      "降低复杂度",
      "重构清理"
    ]
  },
  {
    "id": "dietrichgebert/ponytail/ponytail-review",
    "skillId": "ponytail-review",
    "name": "ponytail-review",
    "source": "dietrichgebert/ponytail",
    "commit": "ebd8654c2c627f721eb8f9c0d1bd4090a29f9e10",
    "path": ".openclaw/skills/ponytail-review",
    "official": false,
    "category": "developer-tools",
    "installs": 89408,
    "descriptionZh": "按上线值班资深工程师视角审查代码 Diff，依次核查正确性、安全性、高并发承载、缺失测试、性能及可删除的冗余代码。",
    "descriptionEn": "Reviews code diffs in priority order—correctness, security, load resilience, missing tests, speed, and unnecessary lines—with concrete fix instructions.",
    "keywords": [
      "Diff审查",
      "code review",
      "安全性检查",
      "代码精简"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-gmail",
    "skillId": "gws-gmail",
    "name": "gws-gmail",
    "source": "googleworkspace/cli",
    "commit": "cd3697e07eb520056dcf142d0c7439bbb9ba32e9",
    "path": "skills/gws-gmail",
    "official": true,
    "category": "integrations-sharing",
    "installs": 89093,
    "descriptionZh": "Google Workspace 官方 Gmail 技能：通过 CLI 读取、搜索、撰写与发送管理邮件。",
    "descriptionEn": "Official Google Workspace Gmail skill for reading, searching, drafting, sending, and managing email.",
    "keywords": [
      "gmail",
      "邮件",
      "email",
      "google workspace"
    ]
  },
  {
    "id": "addyosmani/agent-skills/debugging-and-error-recovery",
    "skillId": "debugging-and-error-recovery",
    "name": "debugging-and-error-recovery",
    "source": "addyosmani/agent-skills",
    "commit": "57d90c8b288b6d87787e6451f24af6e095ef4488",
    "path": "skills/debugging-and-error-recovery",
    "official": false,
    "category": "developer-tools",
    "installs": 88963,
    "descriptionZh": "提供系统化根因排查与错误恢复流程，用于解决测试失败、构建中断、线上回归及异常堆栈定位问题。",
    "descriptionEn": "Guides systematic root-cause debugging for failing tests, broken builds, regressions, and unexpected runtime errors rather than guesswork fixes.",
    "keywords": [
      "根因调试",
      "debugging",
      "故障排查",
      "错误恢复"
    ]
  },
  {
    "id": "agentix-cloud/skills/agentix-ceo",
    "skillId": "agentix-ceo",
    "name": "agentix-ceo",
    "source": "agentix-cloud/skills",
    "commit": "9c768f4677a2907b36edce0e27073020ed9acf98",
    "path": "skills/agentix-ceo",
    "official": false,
    "category": "agents-workflows",
    "installs": 88836,
    "descriptionZh": "通过 Agentix 平台扮演多智能体团队编排者（CEO），创建职能角色、分配任务、派生 Modal 临时工智能体并监控执行进度。",
    "descriptionEn": "Acts as an orchestrator on the Agentix platform to define roles, assign tasks, spawn ephemeral worker agents on Modal, and monitor execution progress.",
    "keywords": [
      "多智能体编排",
      "Agentix",
      "任务分发",
      "worker orchestration"
    ]
  },
  {
    "id": "obsidianmd/obsidian-skills/obsidian-bases",
    "skillId": "obsidian-bases",
    "name": "obsidian-bases",
    "source": "obsidianmd/obsidian-skills",
    "commit": "9c9560a870fd490b0e1a847f2c8401a50e2d931d",
    "path": "plugins/obsidian/skills/obsidian-bases",
    "official": false,
    "category": "knowledge-research",
    "installs": 88293,
    "descriptionZh": "创建与编辑 Obsidian Bases（`.base`）数据库视图文件，通过 YAML 定义筛选规则、公式字段、表格/看板视图及汇总统计。",
    "descriptionEn": "Creates and edits Obsidian Bases (`.base`) YAML files to build database-style table, card, and kanban views of notes with filters, formulas, and summaries.",
    "keywords": [
      "Obsidian Bases",
      ".base文件",
      "知识库视图",
      "看板表格"
    ]
  },
  {
    "id": "firecrawl/cli/firecrawl-search",
    "skillId": "firecrawl-search",
    "name": "firecrawl-search",
    "source": "firecrawl/cli",
    "commit": "a9ce64e4d114fd203d8402ca000339d66e902cde",
    "path": "skills/firecrawl-search",
    "official": true,
    "category": "web-browser",
    "installs": 86091,
    "descriptionZh": "Firecrawl 官方联网检索技能：按关键词获取高相关网页摘要、全文内容并发现数据源。",
    "descriptionEn": "Official Firecrawl search skill for finding query-relevant web excerpts, full-page content, and data sources.",
    "keywords": [
      "firecrawl",
      "搜索",
      "web search",
      "资料检索"
    ]
  },
  {
    "id": "browser-act/skills/browser-act-skill-forge",
    "skillId": "browser-act-skill-forge",
    "name": "browser-act-skill-forge",
    "source": "browser-act/skills",
    "commit": "593316aa0f8ccd88bdf745c92b24a50641701973",
    "path": "browser-act-skill-forge",
    "official": false,
    "category": "web-browser",
    "installs": 85260,
    "descriptionZh": "通过 `browser-act` 探索目标网站与内部 API 并将其固化为可复用的 Skill 包（`SKILL.md` 与脚本），支持大规模批量数据采集而无需重复探索。",
    "descriptionEn": "Explores target websites and internal APIs via `browser-act` to forge reusable Skill packages (`SKILL.md` + scripts) for repeatable bulk data extraction.",
    "keywords": [
      "Skill锻造",
      "browser-act",
      "网站API逆向",
      "批量采集"
    ]
  },
  {
    "id": "firecrawl/cli/firecrawl-scrape",
    "skillId": "firecrawl-scrape",
    "name": "firecrawl-scrape",
    "source": "firecrawl/cli",
    "commit": "74cf2e6c6eb2a5b2d75d4b675bfad385d6534333",
    "path": "skills/firecrawl-scrape",
    "official": true,
    "category": "web-browser",
    "installs": 85148,
    "descriptionZh": "使用 Firecrawl CLI 并发抓取已知网页内容，或调用已发现的数据服务能力提取结构化结果。",
    "descriptionEn": "Scrapes known webpages concurrently or executes discovered data-provider workflows via Firecrawl CLI to retrieve clean content and structured results.",
    "keywords": [
      "Firecrawl",
      "网页抓取",
      "web scraping",
      "结构化提取"
    ]
  },
  {
    "id": "firecrawl/cli/firecrawl-agent",
    "skillId": "firecrawl-agent",
    "name": "firecrawl-agent",
    "source": "firecrawl/cli",
    "commit": "74cf2e6c6eb2a5b2d75d4b675bfad385d6534333",
    "path": "skills/firecrawl-agent",
    "official": true,
    "category": "web-browser",
    "installs": 82677,
    "descriptionZh": "调用 Firecrawl AI 自主导航智能体跨页面浏览网站并提取结构化数据，适用于需多步跳转或无现成工作流的复杂站点。",
    "descriptionEn": "Runs Firecrawl's AI agent to autonomously navigate across website pages and extract structured data when standard workflows do not cover the target.",
    "keywords": [
      "Firecrawl Agent",
      "自主浏览",
      "数据提取",
      "autonomous scraping"
    ]
  },
  {
    "id": "obsidianmd/obsidian-skills/json-canvas",
    "skillId": "json-canvas",
    "name": "json-canvas",
    "source": "obsidianmd/obsidian-skills",
    "commit": "9c9560a870fd490b0e1a847f2c8401a50e2d931d",
    "path": "plugins/obsidian/skills/json-canvas",
    "official": false,
    "category": "knowledge-research",
    "installs": 82550,
    "descriptionZh": "依据 JSON Canvas 1.0 规范创建和编辑 `.canvas` 节点连线文件，在 Obsidian 中构建思维导图、流程图与可视化白板。",
    "descriptionEn": "Creates and edits Obsidian JSON Canvas (`.canvas`) files with nodes, edges, and groups to build mind maps, flowcharts, and visual boards.",
    "keywords": [
      "JSON Canvas",
      ".canvas文件",
      "Obsidian白板",
      "思维导图"
    ]
  },
  {
    "id": "firecrawl/cli/firecrawl-crawl",
    "skillId": "firecrawl-crawl",
    "name": "firecrawl-crawl",
    "source": "firecrawl/cli",
    "commit": "74cf2e6c6eb2a5b2d75d4b675bfad385d6534333",
    "path": "skills/firecrawl-crawl",
    "official": true,
    "category": "web-browser",
    "installs": 82081,
    "descriptionZh": "使用 Firecrawl CLI 按链接深度与数量限制整站或按目录路径批量抓取多页面内容，适用于文档站全量采集。",
    "descriptionEn": "Bulk-crawls websites or specific path sections such as `/docs` via Firecrawl CLI, following links up to configured depth and page limits.",
    "keywords": [
      "Firecrawl Crawl",
      "整站爬取",
      "文档采集",
      "bulk crawl"
    ]
  },
  {
    "id": "obsidianmd/obsidian-skills/defuddle",
    "skillId": "defuddle",
    "name": "defuddle",
    "source": "obsidianmd/obsidian-skills",
    "commit": "9c9560a870fd490b0e1a847f2c8401a50e2d931d",
    "path": "plugins/obsidian/skills/defuddle",
    "official": false,
    "category": "web-browser",
    "installs": 81983,
    "descriptionZh": "使用 Defuddle CLI 从 HTML 网页中剔除导航栏与广告等冗余元素，提取干净的 Markdown 正文内容。",
    "descriptionEn": "Extracts clean Markdown from HTML web pages using the Defuddle CLI while stripping navigation, ads, and other page clutter.",
    "keywords": [
      "Defuddle",
      "网页转Markdown",
      "正文提取",
      "HTML清洗"
    ]
  },
  {
    "id": "pbakaus/impeccable/audit",
    "skillId": "audit",
    "name": "audit",
    "source": "pbakaus/impeccable",
    "commit": "9196bd73e0dd7c6b949ace432922ed1fbc1236e8",
    "path": "tests/oracle/workspaces/ctx-pin/.claude/skills/audit",
    "official": false,
    "category": "ui-experience",
    "installs": 81858,
    "descriptionZh": "来自 `pbakaus/impeccable` 技能集的自定义审计（audit）技能条目，用于执行用户定义的审查任务。",
    "descriptionEn": "A user-authored audit skill entry in the `pbakaus/impeccable` collection for running custom audit workflows.",
    "keywords": [
      "audit",
      "审计技能",
      "impeccable",
      "custom audit"
    ]
  },
  {
    "id": "expo/skills/expo-dev-client",
    "skillId": "expo-dev-client",
    "name": "expo-dev-client",
    "source": "expo/skills",
    "commit": "88d9bd79f3fa8452a778fbac65bae162c0b32ce4",
    "path": "plugins/expo/skills/expo-dev-client",
    "official": true,
    "category": "developer-tools",
    "installs": 81685,
    "descriptionZh": "Expo 官方开发客户端技能：本地构建或通过 TestFlight 分发 Expo Dev Client 进行内部联调测试。",
    "descriptionEn": "Official Expo skill for building and distributing Expo development clients locally or via TestFlight.",
    "keywords": [
      "expo",
      "testflight",
      "react native",
      "ios"
    ]
  },
  {
    "id": "firecrawl/cli/firecrawl-map",
    "skillId": "firecrawl-map",
    "name": "firecrawl-map",
    "source": "firecrawl/cli",
    "commit": "74cf2e6c6eb2a5b2d75d4b675bfad385d6534333",
    "path": "skills/firecrawl-map",
    "official": true,
    "category": "web-browser",
    "installs": 81586,
    "descriptionZh": "通过 Firecrawl CLI 发现并列出目标站点的全部 URL 结构，支持关键词搜索过滤以快速定位特定页面路径。",
    "descriptionEn": "Discovers and lists a website's URL structure via Firecrawl CLI with search filtering to locate specific pages across large sites.",
    "keywords": [
      "Firecrawl Map",
      "站点地图",
      "URL发现",
      "site structure"
    ]
  },
  {
    "id": "firecrawl/cli/firecrawl-download",
    "skillId": "firecrawl-download",
    "name": "firecrawl-download",
    "source": "firecrawl/cli",
    "commit": "74cf2e6c6eb2a5b2d75d4b675bfad385d6534333",
    "path": "skills/firecrawl-download",
    "official": true,
    "category": "web-browser",
    "installs": 81124,
    "descriptionZh": "通过实验性 `firecrawl x download` 命令将整站或指定栏目的 Markdown 与截图保存至本地，用于离线文档归档与参考。",
    "descriptionEn": "Downloads a site or section as local Markdown files and screenshots via Firecrawl CLI (`firecrawl x download`) for offline docs and reference.",
    "keywords": [
      "Firecrawl Download",
      "离线文档",
      "整站下载",
      "Markdown归档"
    ]
  },
  {
    "id": "squirrelscan/skills/audit-website",
    "skillId": "audit-website",
    "name": "audit-website",
    "source": "squirrelscan/skills",
    "commit": "d1b7e4f5d37cb1c88b35727568627b2892a264b7",
    "path": "skills/audit-website",
    "official": false,
    "category": "web-browser",
    "installs": 80866,
    "descriptionZh": "使用 squirrelscan 全面体检网站 SEO、性能、安全性与可访问性，并直接在代码中落地修复。",
    "descriptionEn": "Audits websites for SEO, performance, security, and accessibility findings and fixes them directly in code.",
    "keywords": [
      "网站体检",
      "seo",
      "性能检测",
      "audit"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-drive",
    "skillId": "gws-drive",
    "name": "gws-drive",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-drive",
    "official": true,
    "category": "integrations-sharing",
    "installs": 80789,
    "descriptionZh": "通过 `gws` 命令行工具管理 Google Drive 中的文件、文件夹与共享云端硬盘资源。",
    "descriptionEn": "Manages Google Drive files, folders, and shared drives directly from the command line using the `gws` CLI.",
    "keywords": [
      "Google Drive",
      "gws CLI",
      "云端硬盘",
      "文件管理"
    ]
  },
  {
    "id": "jakubkrehel/make-interfaces-feel-better/make-interfaces-feel-better",
    "skillId": "make-interfaces-feel-better",
    "name": "make-interfaces-feel-better",
    "source": "jakubkrehel/make-interfaces-feel-better",
    "commit": "7e2fab591128e6d41fa03e04f4a4926136c0b3cf",
    "path": "skills/make-interfaces-feel-better",
    "official": false,
    "category": "ui-experience",
    "installs": 80617,
    "descriptionZh": "运用设计工程原则打磨前端界面细节，优化悬停反馈、阴影边框、字体排版、视觉对齐及微交互入场动效。",
    "descriptionEn": "Applies design engineering principles to polish UI components, covering micro-interactions, stagger animations, optical alignment, shadows, borders, and typography.",
    "keywords": [
      "UI打磨",
      "设计工程",
      "微交互",
      "interface polish"
    ]
  },
  {
    "id": "cloudflare/skills/nextjs-on-cloudflare",
    "skillId": "nextjs-on-cloudflare",
    "name": "nextjs-on-cloudflare",
    "source": "cloudflare/skills",
    "commit": "a1a43d22585ad23bc4e51dc45dd70be030315939",
    "path": "skills/nextjs-on-cloudflare",
    "official": true,
    "category": "developer-tools",
    "installs": 79547,
    "descriptionZh": "指导使用 vinext 在 Cloudflare Workers 上构建、迁移和部署 Next.js 应用，并辅助在 vinext 与 OpenNext 之间做出架构选型。",
    "descriptionEn": "Guides building, migrating, and deploying Next.js applications on Cloudflare Workers with vinext, including choosing between vinext and OpenNext.",
    "keywords": [
      "Next.js",
      "Cloudflare Workers",
      "vinext",
      "应用迁移"
    ]
  },
  {
    "id": "addyosmani/web-quality-skills/accessibility",
    "skillId": "accessibility",
    "name": "accessibility",
    "source": "addyosmani/web-quality-skills",
    "commit": "afa8da942115f2961fdbfa80807ea0b232ff6c00",
    "path": "skills/accessibility",
    "official": false,
    "category": "ui-experience",
    "installs": 79060,
    "descriptionZh": "依据 WCAG 2.2 与 Lighthouse 标准审计并改进 Web 无障碍体验，全面增强屏幕阅读器适配与键盘导航支持。",
    "descriptionEn": "Audits and improves web accessibility against WCAG 2.2 and Lighthouse standards, enhancing screen reader support and keyboard navigation.",
    "keywords": [
      "Web无障碍",
      "a11y",
      "WCAG 2.2",
      "键盘导航"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-gmail-send",
    "skillId": "gws-gmail-send",
    "name": "gws-gmail-send",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-gmail-send",
    "official": true,
    "category": "integrations-sharing",
    "installs": 79051,
    "descriptionZh": "通过 `gws` 命令行工具快速构造并发送 Gmail 电子邮件，支持指定收件人、主题与正文参数。",
    "descriptionEn": "Sends emails through Gmail from the command line using `gws gmail +send` with recipient, subject, and body flags.",
    "keywords": [
      "Gmail发送",
      "gws CLI",
      "电子邮件",
      "email automation"
    ]
  },
  {
    "id": "amplitude/mcp-marketplace/add-analytics-instrumentation",
    "skillId": "add-analytics-instrumentation",
    "name": "add-analytics-instrumentation",
    "source": "amplitude/mcp-marketplace",
    "commit": "0653ce65ba46f67355091a8f0355fdc807ea6c27",
    "path": "plugins/amplitude/skills/add-analytics-instrumentation",
    "official": false,
    "category": "developer-tools",
    "installs": 78957,
    "descriptionZh": "面向 PR、分支或功能模块的端到端埋点工作流，自动读取代码变更、识别待追踪事件并一次性输出完整埋点方案。",
    "descriptionEn": "Runs an end-to-end analytics instrumentation workflow for a PR, branch, or feature—reading code, discovering trackable events, and producing a concrete tracking plan.",
    "keywords": [
      "埋点工作流",
      "analytics instrumentation",
      "Amplitude",
      "事件追踪"
    ]
  },
  {
    "id": "amplitude/mcp-marketplace/diff-intake",
    "skillId": "diff-intake",
    "name": "diff-intake",
    "source": "amplitude/mcp-marketplace",
    "commit": "0653ce65ba46f67355091a8f0355fdc807ea6c27",
    "path": "plugins/amplitude/skills/diff-intake",
    "official": false,
    "category": "developer-tools",
    "installs": 78886,
    "descriptionZh": "解析 PR 链接、分支对比或原始 Diff，生成结构化的 `change_brief` YAML 变更摘要供下游埋点技能使用。",
    "descriptionEn": "Reads a PR, branch comparison, or raw diff and generates a structured `change_brief` YAML summary as step 1 of analytics instrumentation.",
    "keywords": [
      "Diff分析",
      "change_brief",
      "PR摘要",
      "埋点前置"
    ]
  },
  {
    "id": "amplitude/mcp-marketplace/discover-analytics-patterns",
    "skillId": "discover-analytics-patterns",
    "name": "discover-analytics-patterns",
    "source": "amplitude/mcp-marketplace",
    "commit": "0653ce65ba46f67355091a8f0355fdc807ea6c27",
    "path": "plugins/amplitude/skills/discover-analytics-patterns",
    "official": false,
    "category": "developer-tools",
    "installs": 78879,
    "descriptionZh": "扫描代码库中现有的埋点 SDK 调用方式、函数签名与导入模式，在新增追踪前摸清项目既有埋点规范。",
    "descriptionEn": "Inspects the codebase to discover existing analytics SDK calls, function signatures, and import patterns before adding new event tracking.",
    "keywords": [
      "埋点模式发现",
      "analytics SDK",
      "代码扫描",
      "tracking patterns"
    ]
  },
  {
    "id": "amplitude/mcp-marketplace/discover-event-surfaces",
    "skillId": "discover-event-surfaces",
    "name": "discover-event-surfaces",
    "source": "amplitude/mcp-marketplace",
    "commit": "0653ce65ba46f67355091a8f0355fdc807ea6c27",
    "path": "plugins/amplitude/skills/discover-event-surfaces",
    "official": false,
    "category": "developer-tools",
    "installs": 78852,
    "descriptionZh": "基于 `diff-intake` 输出的 `change_brief` YAML，从兼顾工程与产品视角的维度穷举候选埋点事件供产品经理筛选决策。",
    "descriptionEn": "Consumes a `change_brief` YAML to generate an exhaustive list of candidate analytics events from a PM-minded engineering perspective for prioritization.",
    "keywords": [
      "候选事件发现",
      "event surfaces",
      "埋点梳理",
      "Amplitude"
    ]
  },
  {
    "id": "amplitude/mcp-marketplace/instrument-events",
    "skillId": "instrument-events",
    "name": "instrument-events",
    "source": "amplitude/mcp-marketplace",
    "commit": "0653ce65ba46f67355091a8f0355fdc807ea6c27",
    "path": "plugins/amplitude/skills/instrument-events",
    "official": false,
    "category": "developer-tools",
    "installs": 78811,
    "descriptionZh": "根据候选事件清单与代码上下文设计高优先级关键事件的精简属性及精确代码插入点，输出结构化 JSON 埋点方案 `trackingPlan`。",
    "descriptionEn": "Designs minimal properties and exact code insertion points for priority-3 events from `event_candidates` YAML, outputting a structured JSON `trackingPlan`.",
    "keywords": [
      "事件埋点方案",
      "trackingPlan",
      "属性设计",
      "Amplitude"
    ]
  },
  {
    "id": "amplitude/mcp-marketplace/taxonomy",
    "skillId": "taxonomy",
    "name": "taxonomy",
    "source": "amplitude/mcp-marketplace",
    "commit": "0653ce65ba46f67355091a8f0355fdc807ea6c27",
    "path": "plugins/amplitude/skills/taxonomy",
    "official": false,
    "category": "developer-tools",
    "installs": 78729,
    "descriptionZh": "提供 Amplitude 事件分类体系（Taxonomy）生成、命名规范校验、属性标准审计与数据治理评分的最佳实践基准。",
    "descriptionEn": "Serves as the source of truth for Amplitude event taxonomy generation, naming conventions, property standards, and tracking-plan data quality audits.",
    "keywords": [
      "事件分类体系",
      "event taxonomy",
      "数据治理",
      "Amplitude"
    ]
  },
  {
    "id": "nexscope-ai/amazon-skills/amazon-product-research",
    "skillId": "amazon-product-research",
    "name": "amazon-product-research",
    "source": "nexscope-ai/amazon-skills",
    "commit": "2bcb8cb019cfac6a1e420b11f86209df5ea47686",
    "path": "amazon-product-research",
    "official": false,
    "category": "knowledge-research",
    "installs": 78560,
    "descriptionZh": "面向亚马逊卖家的选品与市场机会分析技能，全面评估市场需求、竞争格局、利润空间、进入壁垒及采购定价与上市策略。",
    "descriptionEn": "Conducts Amazon product research and opportunity analysis—evaluating demand, competition, profit potential, entry barriers, sourcing, pricing, and go-to-market plans.",
    "keywords": [
      "亚马逊选品",
      "Amazon research",
      "市场机会分析",
      "跨境电商"
    ]
  },
  {
    "id": "wshobson/agents/tailwind-design-system",
    "skillId": "tailwind-design-system",
    "name": "tailwind-design-system",
    "source": "wshobson/agents",
    "commit": "9d52e668604840a521880eca430e4a6f1cf7b0e3",
    "path": "plugins/frontend-mobile-development/skills/tailwind-design-system",
    "official": false,
    "category": "ui-experience",
    "installs": 77978,
    "descriptionZh": "基于 Tailwind CSS v4 构建可扩展设计系统，涵盖 CSS-first 配置、设计令牌、组件库与响应式模式。",
    "descriptionEn": "Builds scalable design systems with Tailwind CSS v4, design tokens, component libraries, and responsive UI patterns.",
    "keywords": [
      "Tailwind CSS",
      "设计系统",
      "design tokens",
      "组件库"
    ]
  },
  {
    "id": "mvanhorn/last30days-skill/last30days",
    "skillId": "last30days",
    "name": "last30days",
    "source": "mvanhorn/last30days-skill",
    "commit": "7b4eb89f74979945734c6c8601ef25f78e5ce476",
    "path": "skills/last30days",
    "official": false,
    "category": "knowledge-research",
    "installs": 76984,
    "descriptionZh": "调研过去 30 天内的网络热点、产品反馈与行业动态，并内置诊断工具排查失效信息源。",
    "descriptionEn": "Researches trending topics and user feedback from the past 30 days while diagnosing broken data sources.",
    "keywords": [
      "趋势调研",
      "last30days",
      "信息检索",
      "市场洞察"
    ]
  },
  {
    "id": "firebase/agent-skills/extension-to-functions-codebase",
    "skillId": "extension-to-functions-codebase",
    "name": "extension-to-functions-codebase",
    "source": "firebase/agent-skills",
    "commit": "c95b90106b8264b009bc7011eb5a407bd99c8d77",
    "path": "skills/extension-to-functions-codebase",
    "official": true,
    "category": "developer-tools",
    "installs": 76322,
    "descriptionZh": "将已安装的 Firebase Extension 迁移为独立的 Cloud Functions 代码库或 npm 包，支持 V1 到 V2 触发器升级与生命周期挂钩。",
    "descriptionEn": "Migrates Firebase Extensions into standalone Cloud Functions codebases or npm packages with V1-to-V2 trigger upgrades and security rules.",
    "keywords": [
      "Firebase",
      "Cloud Functions",
      "扩展迁移",
      "Serverless"
    ]
  },
  {
    "id": "dietrichgebert/ponytail/ponytail-audit",
    "skillId": "ponytail-audit",
    "name": "ponytail-audit",
    "source": "dietrichgebert/ponytail",
    "commit": "ebd8654c2c627f721eb8f9c0d1bd4090a29f9e10",
    "path": ".openclaw/skills/ponytail-audit",
    "official": false,
    "category": "developer-tools",
    "installs": 74902,
    "descriptionZh": "对整个代码库进行按优先级排序的质量审计，覆盖 Bug 隐患、安全性、并发负载、测试缺失与冗余代码清理。",
    "descriptionEn": "Performs a prioritized whole-repo quality audit covering bugs, security, load resilience, missing tests, speed, and dead code removal.",
    "keywords": [
      "代码审计",
      "repo audit",
      "质量检查",
      "安全扫描"
    ]
  },
  {
    "id": "stripe/ai/stripe-projects",
    "skillId": "stripe-projects",
    "name": "stripe-projects",
    "source": "stripe/ai",
    "commit": "2946882adfee307ac5f3ab9954595df375d630a7",
    "path": "providers/agent-plugins/plugin/skills/stripe-projects",
    "official": true,
    "category": "integrations-sharing",
    "installs": 74066,
    "descriptionZh": "通过 Stripe MCP 或 Stripe CLI 一键开通与配置数据库、缓存、认证、监控及 LLM 等第三方基础设施服务与凭证。",
    "descriptionEn": "Provisions and configures third-party infrastructure services such as databases, auth, caching, monitoring, and LLM providers via Stripe MCP or CLI.",
    "keywords": [
      "Stripe CLI",
      "基础设施配置",
      "服务开通",
      "API 凭证"
    ]
  },
  {
    "id": "vercel/ai/ai-sdk",
    "skillId": "ai-sdk",
    "name": "ai-sdk",
    "source": "vercel/ai",
    "commit": "5c78cdec481c5d790d12600cc9256d1bd69442ad",
    "path": "skills/ai-sdk",
    "official": true,
    "category": "developer-tools",
    "installs": 73053,
    "descriptionZh": "指导使用 Vercel AI SDK 构建 AI 应用，涵盖 `generateText`、`streamText`、工具调用、结构化输出及 React 对话 Hooks。",
    "descriptionEn": "Assists in building AI-powered features with the Vercel AI SDK, covering streaming, tool calling, structured outputs, RAG, and React hooks.",
    "keywords": [
      "Vercel AI SDK",
      "LLM 开发",
      "流式输出",
      "tool calling"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-shared",
    "skillId": "gws-shared",
    "name": "gws-shared",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-shared",
    "official": true,
    "category": "integrations-sharing",
    "installs": 71987,
    "descriptionZh": "提供 Google Workspace CLI（`gws`）的通用认证配置、全局参数及输出格式化规范，作为各 Workspace 子命令的前置基础。",
    "descriptionEn": "Provides shared authentication, global flags, and output formatting patterns for the Google Workspace CLI (`gws`).",
    "keywords": [
      "Google Workspace",
      "gws CLI",
      "OAuth 认证",
      "办公集成"
    ]
  },
  {
    "id": "google-labs-code/stitch-skills/design-md",
    "skillId": "design-md",
    "name": "design-md",
    "source": "google-labs-code/stitch-skills",
    "commit": "7a82e1be1659aa5c1f3d99fdb5b4b34f4664e71a",
    "path": "plugins/stitch-utilities/skills/design-md",
    "official": true,
    "category": "ui-experience",
    "installs": 71646,
    "descriptionZh": "分析 Stitch 项目技术资产并提炼语义化设计系统规范，生成作为设计唯一事实来源的 `DESIGN.md` 文档。",
    "descriptionEn": "Analyzes Stitch project assets and synthesizes a semantic design system specification into a `DESIGN.md` source-of-truth file.",
    "keywords": [
      "DESIGN.md",
      "Stitch",
      "设计系统",
      "design system"
    ]
  },
  {
    "id": "dietrichgebert/ponytail/ponytail-debt",
    "skillId": "ponytail-debt",
    "name": "ponytail-debt",
    "source": "dietrichgebert/ponytail",
    "commit": "ebd8654c2c627f721eb8f9c0d1bd4090a29f9e10",
    "path": ".openclaw/skills/ponytail-debt",
    "official": false,
    "category": "developer-tools",
    "installs": 70834,
    "descriptionZh": "扫描代码库中的 `shortcut:` 与 `ponytail:` 注释标记，将刻意保留的技术债与升级路径汇总为单份技术债台账。",
    "descriptionEn": "Scans repositories for `shortcut:` and `ponytail:` comments to compile deferred technical debt and upgrade paths into a single ledger.",
    "keywords": [
      "技术债",
      "tech debt",
      "代码注释",
      "重构追踪"
    ]
  },
  {
    "id": "dietrichgebert/ponytail/ponytail-help",
    "skillId": "ponytail-help",
    "name": "ponytail-help",
    "source": "dietrichgebert/ponytail",
    "commit": "ebd8654c2c627f721eb8f9c0d1bd4090a29f9e10",
    "path": ".openclaw/skills/ponytail-help",
    "official": false,
    "category": "agents-workflows",
    "installs": 70623,
    "descriptionZh": "一次性展示 Ponytail 工作模式、各级别触发指令与可用技能的速查参考卡片，不修改任何本地状态。",
    "descriptionEn": "Displays a one-shot quick reference card for Ponytail modes, levels, skills, and commands without modifying persistent state.",
    "keywords": [
      "Ponytail",
      "速查手册",
      "help reference",
      "工作流模式"
    ]
  },
  {
    "id": "insforge/insforge-skills/insforge",
    "skillId": "insforge",
    "name": "insforge",
    "source": "insforge/insforge-skills",
    "commit": "83cc02fb576c2936253aea4b85fe597dda49ea63",
    "path": "skills/insforge",
    "official": false,
    "category": "developer-tools",
    "installs": 69601,
    "descriptionZh": "使用 InsForge 与 `@insforge/sdk` 编写全栈应用代码，覆盖数据库 CRUD、认证、S3 兼容存储、实时通信及 Stripe 支付集成。",
    "descriptionEn": "Guides app development with InsForge and `@insforge/sdk` across database CRUD, auth, S3-compatible storage, realtime, OpenRouter AI, and payments.",
    "keywords": [
      "InsForge",
      "全栈后端",
      "BaaS",
      "@insforge/sdk"
    ]
  },
  {
    "id": "insforge/insforge-skills/insforge-cli",
    "skillId": "insforge-cli",
    "name": "insforge-cli",
    "source": "insforge/insforge-skills",
    "commit": "83cc02fb576c2936253aea4b85fe597dda49ea63",
    "path": "skills/insforge-cli",
    "official": false,
    "category": "developer-tools",
    "installs": 69488,
    "descriptionZh": "通过 InsForge CLI 管理后端云基础设施，包括 SQL 迁移、RLS 策略、边缘函数、存储备份、密钥配置及第三方分析集成。",
    "descriptionEn": "Manages InsForge backend infrastructure via CLI, including SQL migrations, RLS policies, functions, storage, deployments, secrets, and analytics.",
    "keywords": [
      "InsForge CLI",
      "SQL 迁移",
      "RLS 策略",
      "云端部署"
    ]
  },
  {
    "id": "momentic-ai/skills/momentic-test",
    "skillId": "momentic-test",
    "name": "momentic-test",
    "source": "momentic-ai/skills",
    "commit": "88f2f87e5d2e526635d341d9d66ef5c6f3c14d60",
    "path": "skills/momentic-test",
    "official": false,
    "category": "developer-tools",
    "installs": 68586,
    "descriptionZh": "创建、运行并维护以 `*.test.yaml` 和 `*.module.yaml` 存储的 Momentic 浏览器、Android 与 iOS 端到端自动化测试。",
    "descriptionEn": "Creates, runs, and maintains Momentic browser, Android, and iOS automated tests and modules stored as YAML files.",
    "keywords": [
      "Momentic",
      "端到端测试",
      "E2E testing",
      "自动化测试"
    ]
  },
  {
    "id": "dietrichgebert/ponytail/ponytail-gain",
    "skillId": "ponytail-gain",
    "name": "ponytail-gain",
    "source": "dietrichgebert/ponytail",
    "commit": "ebd8654c2c627f721eb8f9c0d1bd4090a29f9e10",
    "path": ".openclaw/skills/ponytail-gain",
    "official": false,
    "category": "agents-workflows",
    "installs": 68324,
    "descriptionZh": "以记分板形式展示 Ponytail 在 Agent 编码基准测试中的代码精简度、成本节省与执行提速量化对比数据。",
    "descriptionEn": "Displays a one-shot scoreboard of Ponytail's measured agentic benchmark impact on code reduction, cost savings, and execution speed.",
    "keywords": [
      "Ponytail",
      "基准测试",
      "agent benchmark",
      "效能对比"
    ]
  },
  {
    "id": "nextlevelbuilder/ui-ux-pro-max-skill/design-system",
    "skillId": "design-system",
    "name": "design-system",
    "source": "nextlevelbuilder/ui-ux-pro-max-skill",
    "commit": "a3cceff753ff78e86908584bf1c36e4fbfb4365b",
    "path": ".claude/skills/design-system",
    "official": false,
    "category": "ui-experience",
    "installs": 67985,
    "descriptionZh": "构建三层设计令牌架构（基础→语义→组件）、CSS 变量、排版间距规范、组件规格说明及品牌合规幻灯片。",
    "descriptionEn": "Defines three-layer design token architectures, CSS variables, spacing and typography scales, component specs, and brand-compliant slides.",
    "keywords": [
      "设计令牌",
      "design tokens",
      "组件规范",
      "UI 架构"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-calendar",
    "skillId": "gws-calendar",
    "name": "gws-calendar",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-calendar",
    "official": true,
    "category": "integrations-sharing",
    "installs": 66895,
    "descriptionZh": "通过 `gws` 命令行工具管理 Google Calendar 日历资源与日程事件，支持创建、查询与调度操作。",
    "descriptionEn": "Manages Google Calendar resources and events using the `gws` CLI for scheduling, querying, and calendar administration.",
    "keywords": [
      "Google Calendar",
      "gws CLI",
      "日程管理",
      "日历集成"
    ]
  },
  {
    "id": "firecrawl/cli/firecrawl-interact",
    "skillId": "firecrawl-interact",
    "name": "firecrawl-interact",
    "source": "firecrawl/cli",
    "commit": "74cf2e6c6eb2a5b2d75d4b675bfad385d6534333",
    "path": "skills/firecrawl-interact",
    "official": true,
    "category": "web-browser",
    "installs": 66414,
    "descriptionZh": "基于 Firecrawl 在已抓取页面上启动实时浏览器会话，执行点击、填表、登录、分页和无限滚动等动态交互提取数据。",
    "descriptionEn": "Drives a live browser session on scraped pages via Firecrawl to click, fill forms, log in, paginate, and extract dynamic web content.",
    "keywords": [
      "Firecrawl",
      "浏览器交互",
      "动态网页抓取",
      "browser automation"
    ]
  },
  {
    "id": "insforge/insforge-skills/insforge-debug",
    "skillId": "insforge-debug",
    "name": "insforge-debug",
    "source": "insforge/insforge-skills",
    "commit": "83cc02fb576c2936253aea4b85fe597dda49ea63",
    "path": "skills/insforge-debug",
    "official": false,
    "category": "developer-tools",
    "installs": 65667,
    "descriptionZh": "诊断并排查 InsForge 项目中的运行时故障与上线前隐患，涵盖边缘函数超时、OAuth 登录异常、RLS 拒绝及索引性能审计。",
    "descriptionEn": "Diagnoses runtime failures and conducts proactive security, RLS, index, and health audits across InsForge projects.",
    "keywords": [
      "InsForge",
      "故障排查",
      "RLS 审计",
      "性能优化"
    ]
  },
  {
    "id": "higgsfield-ai/skills/higgsfield-faceless-video",
    "skillId": "higgsfield-faceless-video",
    "name": "higgsfield-faceless-video",
    "source": "higgsfield-ai/skills",
    "commit": "27000402070db19d958789d05b3b52b6f4718d7c",
    "path": "higgsfield-faceless-video",
    "official": false,
    "category": "media-vision",
    "installs": 65496,
    "descriptionZh": "制作并编辑无人出镜的解说视频、纪录片、绘本故事或儿童音乐视频，支持指定主题、时长、语言与画面比例。",
    "descriptionEn": "Creates and edits finished faceless explainer videos, documentaries, illustrated stories, and children's music videos with custom duration and aspect ratio.",
    "keywords": [
      "无人出镜视频",
      "faceless video",
      "AI 视频生成",
      "解说视频"
    ]
  },
  {
    "id": "nextlevelbuilder/ui-ux-pro-max-skill/design",
    "skillId": "design",
    "name": "design",
    "source": "nextlevelbuilder/ui-ux-pro-max-skill",
    "commit": "a3cceff753ff78e86908584bf1c36e4fbfb4365b",
    "path": ".claude/skills/design",
    "official": false,
    "category": "ui-experience",
    "installs": 65435,
    "descriptionZh": "覆盖品牌视觉识别、多风格 Logo 生成、企业形象系统（CIP）、HTML 演示文稿、横幅广告、SVG 图标及社媒配图的一体化设计工作流。",
    "descriptionEn": "Delivers end-to-end brand identity, multi-style logo and SVG icon generation, corporate identity mockups, HTML slides, banners, and social graphics.",
    "keywords": [
      "品牌设计",
      "Logo 生成",
      "视觉识别",
      "UI 设计"
    ]
  },
  {
    "id": "nextlevelbuilder/ui-ux-pro-max-skill/ui-styling",
    "skillId": "ui-styling",
    "name": "ui-styling",
    "source": "nextlevelbuilder/ui-ux-pro-max-skill",
    "commit": "a3cceff753ff78e86908584bf1c36e4fbfb4365b",
    "path": ".claude/skills/ui-styling",
    "official": false,
    "category": "ui-experience",
    "installs": 65042,
    "descriptionZh": "结合 shadcn/ui、Radix UI 与 Tailwind CSS 构建高可访问性的响应式用户界面、深色模式主题及统一视觉样式规范。",
    "descriptionEn": "Builds accessible, responsive user interfaces and dark-mode themes using shadcn/ui, Radix UI, Tailwind CSS, and canvas-based visual patterns.",
    "keywords": [
      "shadcn/ui",
      "Tailwind CSS",
      "UI 样式",
      "暗黑模式"
    ]
  },
  {
    "id": "insforge/insforge-skills/insforge-integrations",
    "skillId": "insforge-integrations",
    "name": "insforge-integrations",
    "source": "insforge/insforge-skills",
    "commit": "83cc02fb576c2936253aea4b85fe597dda49ea63",
    "path": "skills/insforge-integrations",
    "official": false,
    "category": "integrations-sharing",
    "installs": 64922,
    "descriptionZh": "为 InsForge 项目接入 Clerk、Auth0、WorkOS 等外部身份提供商以实现基于 JWT 的 RLS，或集成 OKX x402 链上按次计费。",
    "descriptionEn": "Integrates external auth providers like Clerk, Auth0, and WorkOS for JWT-based RLS or configures OKX x402 onchain billing in InsForge.",
    "keywords": [
      "InsForge",
      "第三方认证",
      "JWT RLS",
      "支付集成"
    ]
  },
  {
    "id": "google-labs-code/stitch-skills/enhance-prompt",
    "skillId": "enhance-prompt",
    "name": "enhance-prompt",
    "source": "google-labs-code/stitch-skills",
    "commit": "7a82e1be1659aa5c1f3d99fdb5b4b34f4664e71a",
    "path": "plugins/stitch-utilities/skills/enhance-prompt",
    "official": true,
    "category": "ui-experience",
    "installs": 64825,
    "descriptionZh": "将模糊的界面构想改写为结构化、适配 Stitch 的高精度 UI/UX 提示词，并自动注入设计系统上下文与专业视觉关键词。",
    "descriptionEn": "Transforms vague UI ideas into structured, Stitch-optimized prompts enriched with UI/UX keywords and design system context.",
    "keywords": [
      "提示词优化",
      "Stitch",
      "prompt engineering",
      "UI 生成"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-sheets",
    "skillId": "gws-sheets",
    "name": "gws-sheets",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-sheets",
    "official": true,
    "category": "integrations-sharing",
    "installs": 64793,
    "descriptionZh": "通过 `gws` CLI 读取、写入与管理 Google Sheets 电子表格数据，支持自动化表格操作流程。",
    "descriptionEn": "Reads, writes, and manages Google Sheets spreadsheets via the `gws` command-line interface.",
    "keywords": [
      "Google Sheets",
      "gws CLI",
      "电子表格",
      "数据读写"
    ]
  },
  {
    "id": "msmps/opentui-skill/opentui",
    "skillId": "opentui",
    "name": "opentui",
    "source": "msmps/opentui-skill",
    "commit": "0d61d6d89e3807528fd997c632c5745422e30cae",
    "path": "skill/opentui",
    "official": false,
    "category": "ui-experience",
    "installs": 64746,
    "descriptionZh": "基于 OpenTUI 的 Core、React 或 Solid API 开发终端用户界面（TUI），涵盖组件布局、键盘映射、动画效果与自动化测试。",
    "descriptionEn": "Builds terminal user interfaces (TUIs) with OpenTUI's Core, React, or Solid APIs, covering layout, keymaps, animations, and testing.",
    "keywords": [
      "OpenTUI",
      "终端界面",
      "TUI 开发",
      "terminal UI"
    ]
  },
  {
    "id": "firecrawl/skills/firecrawl-build-scrape",
    "skillId": "firecrawl-build-scrape",
    "name": "firecrawl-build-scrape",
    "source": "firecrawl/skills",
    "commit": "23117407e0fece07b03d6331335ac28e2d1d0dee",
    "path": "skills/build/firecrawl-build-scrape",
    "official": true,
    "category": "web-browser",
    "installs": 64258,
    "descriptionZh": "在应用代码中集成 Firecrawl `/scrape` 接口，针对已知 URL 提取 Markdown、HTML、链接、截图及结构化页面数据。",
    "descriptionEn": "Integrates Firecrawl's `/scrape` endpoint into product code to extract markdown, HTML, links, screenshots, and structured data from URLs.",
    "keywords": [
      "Firecrawl",
      "网页抓取",
      "web scraping",
      "结构化提取"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-docs",
    "skillId": "gws-docs",
    "name": "gws-docs",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-docs",
    "official": true,
    "category": "integrations-sharing",
    "installs": 64219,
    "descriptionZh": "通过 `gws` CLI 读取和编辑 Google Docs 文档，实现云端文档内容的自动化读写与处理。",
    "descriptionEn": "Reads and writes Google Docs documents programmatically using the `gws` command-line tool.",
    "keywords": [
      "Google Docs",
      "gws CLI",
      "文档读写",
      "办公自动化"
    ]
  },
  {
    "id": "firecrawl/skills/firecrawl-build-search",
    "skillId": "firecrawl-build-search",
    "name": "firecrawl-build-search",
    "source": "firecrawl/skills",
    "commit": "23117407e0fece07b03d6331335ac28e2d1d0dee",
    "path": "skills/build/firecrawl-build-search",
    "official": true,
    "category": "web-browser",
    "installs": 64172,
    "descriptionZh": "在应用与 Agent 工作流中集成 Firecrawl `/search` 接口，实现先全网检索再按需抓取正文内容的发现式工作流。",
    "descriptionEn": "Integrates Firecrawl's `/search` API into apps and agent workflows to discover web results by query and optionally hydrate page content.",
    "keywords": [
      "Firecrawl",
      "网页搜索",
      "web search",
      "内容提取"
    ]
  },
  {
    "id": "firecrawl/skills/firecrawl-build-onboarding",
    "skillId": "firecrawl-build-onboarding",
    "name": "firecrawl-build-onboarding",
    "source": "firecrawl/skills",
    "commit": "23117407e0fece07b03d6331335ac28e2d1d0dee",
    "path": "skills/build/firecrawl-build-onboarding",
    "official": true,
    "category": "integrations-sharing",
    "installs": 63900,
    "descriptionZh": "为项目配置 `FIRECRAWL_API_KEY` 凭证与 `.env` 环境变量，完成浏览器授权认证并引导选用合适的 Firecrawl SDK。",
    "descriptionEn": "Sets up `FIRECRAWL_API_KEY` credentials, `.env` configuration, browser authentication, and initial SDK selection for Firecrawl projects.",
    "keywords": [
      "Firecrawl",
      "API Key 配置",
      "SDK 接入",
      "环境初始化"
    ]
  },
  {
    "id": "nextlevelbuilder/ui-ux-pro-max-skill/banner-design",
    "skillId": "banner-design",
    "name": "banner-design",
    "source": "nextlevelbuilder/ui-ux-pro-max-skill",
    "commit": "a3cceff753ff78e86908584bf1c36e4fbfb4365b",
    "path": ".claude/skills/banner-design",
    "official": false,
    "category": "media-vision",
    "installs": 63867,
    "descriptionZh": "为社交媒体、广告投放、网站首图与印刷物料设计多种艺术风格的横幅视觉资产，支持结合生成式图像与版式设计。",
    "descriptionEn": "Designs banners across 22 art styles for social media, ads, website heroes, and print using generated or supplied visual assets.",
    "keywords": [
      "横幅设计",
      "banner design",
      "营销海报",
      "广告创意"
    ]
  },
  {
    "id": "firecrawl/skills/firecrawl-build-interact",
    "skillId": "firecrawl-build-interact",
    "name": "firecrawl-build-interact",
    "source": "firecrawl/skills",
    "commit": "23117407e0fece07b03d6331335ac28e2d1d0dee",
    "path": "skills/build/firecrawl-build-interact",
    "official": true,
    "category": "web-browser",
    "installs": 63856,
    "descriptionZh": "在代码中集成 Firecrawl `/interact` 接口，处理点击、表单填写、分页及需鉴权的多步动态网页交互抓取任务。",
    "descriptionEn": "Integrates Firecrawl's `/interact` endpoint for dynamic browser actions such as clicks, form fills, pagination, and authenticated flows.",
    "keywords": [
      "Firecrawl",
      "动态抓取",
      "表单交互",
      "web automation"
    ]
  },
  {
    "id": "tencent/wechatreading/weread-skills",
    "skillId": "weread-skills",
    "name": "weread-skills",
    "source": "tencent/wechatreading",
    "commit": "61c337269bdaf078615bdd8919ed2592043c142e",
    "path": "skills",
    "official": false,
    "category": "knowledge-research",
    "installs": 63845,
    "descriptionZh": "接入微信读书能力实现书城检索、个人书架管理、笔记划线与想法查询、书评浏览及阅读时长统计分析。",
    "descriptionEn": "Connects to WeChat Reading (WeRead) to search books, inspect reading progress and bookshelves, retrieve highlights and notes, and view reading statistics.",
    "keywords": [
      "微信读书",
      "WeRead",
      "读书笔记",
      "阅读统计"
    ]
  },
  {
    "id": "nextlevelbuilder/ui-ux-pro-max-skill/brand",
    "skillId": "brand",
    "name": "brand",
    "source": "nextlevelbuilder/ui-ux-pro-max-skill",
    "commit": "a3cceff753ff78e86908584bf1c36e4fbfb4365b",
    "path": ".claude/skills/brand",
    "official": false,
    "category": "ui-experience",
    "installs": 63626,
    "descriptionZh": "制定并审查品牌语调、视觉识别标准、核心传播信息框架与营销物料一致性，确保多渠道品牌合规。",
    "descriptionEn": "Establishes and audits brand voice, visual identity standards, messaging frameworks, and marketing asset consistency.",
    "keywords": [
      "品牌规范",
      "brand identity",
      "品牌语调",
      "视觉标准"
    ]
  },
  {
    "id": "nexscope-ai/ecommerce-skills/cross-border-ecommerce",
    "skillId": "cross-border-ecommerce",
    "name": "cross-border-ecommerce",
    "source": "nexscope-ai/ecommerce-skills",
    "commit": "55c38c0fcc487d68041199cbd6a6c70fdd3d1f8a",
    "path": "cross-border-ecommerce",
    "official": false,
    "category": "knowledge-research",
    "installs": 63377,
    "descriptionZh": "提供跨境电商出海顾问分析，从 8 个维度评估目标市场、对比 5 种履约模式并输出各国税费合规与本地支付扩张路线图。",
    "descriptionEn": "Advises on cross-border e-commerce expansion with 8-dimension market scoring, fulfillment model comparisons, tax compliance guides, and phased roadmaps.",
    "keywords": [
      "跨境电商",
      "市场评估",
      "税务合规",
      "出海规划"
    ]
  },
  {
    "id": "op7418/humanizer-zh/humanizer-zh",
    "skillId": "humanizer-zh",
    "name": "humanizer-zh",
    "source": "op7418/humanizer-zh",
    "commit": "f4518a8eab97b8bfebc66a89d34320a89bef6930",
    "path": "",
    "official": false,
    "category": "knowledge-research",
    "installs": 62706,
    "descriptionZh": "审校并润色中文文章、评论与文档，剔除空话套话与模板化表达，在保留事实依据与作者语感的同时提升自然度。",
    "descriptionEn": "Edits and polishes Chinese articles, reviews, and documents to remove filler and formulaic phrasing while preserving facts and author voice.",
    "keywords": [
      "中文润色",
      "Humanizer",
      "去 AI 味",
      "文本编辑"
    ]
  },
  {
    "id": "nextlevelbuilder/ui-ux-pro-max-skill/slides",
    "skillId": "slides",
    "name": "slides",
    "source": "nextlevelbuilder/ui-ux-pro-max-skill",
    "commit": "a3cceff753ff78e86908584bf1c36e4fbfb4365b",
    "path": ".claude/skills/slides",
    "official": false,
    "category": "ui-experience",
    "installs": 62447,
    "descriptionZh": "结合 Chart.js 数据可视化、设计令牌与响应式版式生成策略型 HTML 演示文稿，优化商业路演与营销汇报表达。",
    "descriptionEn": "Creates strategic HTML presentations featuring Chart.js visualizations, design tokens, responsive layouts, and copywriting formulas.",
    "keywords": [
      "HTML 幻灯片",
      "Chart.js",
      "演示文稿",
      "pitch deck"
    ]
  },
  {
    "id": "clerk/skills/clerk-setup",
    "skillId": "clerk-setup",
    "name": "clerk-setup",
    "source": "clerk/skills",
    "commit": "9ba9d98bccce7ad4729e144dd6ca79274eb7db13",
    "path": "skills/clerk-setup",
    "official": true,
    "category": "developer-tools",
    "installs": 61988,
    "descriptionZh": "使用 Clerk 插件、CLI 与官方框架模板为应用快速初始化或迁移 Clerk 身份认证系统，支持临时开发密钥免账号启动。",
    "descriptionEn": "Sets up or migrates Clerk authentication in applications using the Clerk CLI, plugins, and official framework quickstarts.",
    "keywords": [
      "Clerk",
      "身份认证",
      "auth setup",
      "脚手架"
    ]
  },
  {
    "id": "google-labs-code/stitch-skills/stitch-loop",
    "skillId": "stitch-loop",
    "name": "stitch-loop",
    "source": "google-labs-code/stitch-skills",
    "commit": "7a82e1be1659aa5c1f3d99fdb5b4b34f4664e71a",
    "path": "plugins/stitch-utilities/skills/stitch-loop",
    "official": true,
    "category": "agents-workflows",
    "installs": 61979,
    "descriptionZh": "指导 Agent 采用接力棒式的自主迭代循环模式，结合 Stitch 与浏览器工具持续生成网页并集成至站点项目中。",
    "descriptionEn": "Guides agents through an autonomous baton-passing loop pattern to iteratively generate and integrate website pages using Stitch.",
    "keywords": [
      "Stitch",
      "自主循环",
      "agent loop",
      "网站构建"
    ]
  },
  {
    "id": "addyosmani/web-quality-skills/seo",
    "skillId": "seo",
    "name": "seo",
    "source": "addyosmani/web-quality-skills",
    "commit": "afa8da942115f2961fdbfa80807ea0b232ff6c00",
    "path": "skills/seo",
    "official": false,
    "category": "web-browser",
    "installs": 61208,
    "descriptionZh": "依据 Lighthouse SEO 审计与 Google 搜索规范优化网站技术 SEO、元标签、站点地图及结构化数据，提升搜索可见度。",
    "descriptionEn": "Optimizes website search engine visibility with evidence-led audits covering technical SEO, meta tags, sitemaps, and structured data.",
    "keywords": [
      "SEO 优化",
      "Lighthouse",
      "结构化数据",
      "搜索引擎"
    ]
  },
  {
    "id": "resciencelab/opc-skills/seo-geo",
    "skillId": "seo-geo",
    "name": "seo-geo",
    "source": "resciencelab/opc-skills",
    "commit": "fbeb55692a0d5b63f4244fd6617228de031cbc70",
    "path": ".agents/skills/seo-geo",
    "official": false,
    "category": "web-browser",
    "installs": 60765,
    "descriptionZh": "兼顾传统搜索引擎（SEO）与 AI 生成式引擎（GEO）优化，提供关键词研究、JSON-LD Schema 标记及 AI 引用可见度提升方案。",
    "descriptionEn": "Optimizes websites for both traditional SEO and Generative Engine Optimization (GEO) across AI search engines using keyword research and JSON-LD schema markup.",
    "keywords": [
      "GEO 优化",
      "SEO",
      "JSON-LD",
      "AI 搜索排名"
    ]
  },
  {
    "id": "clerk/skills/clerk-custom-ui",
    "skillId": "clerk-custom-ui",
    "name": "clerk-custom-ui",
    "source": "clerk/skills",
    "commit": "9ba9d98bccce7ad4729e144dd6ca79274eb7db13",
    "path": "skills/clerk-custom-ui",
    "official": true,
    "category": "ui-experience",
    "installs": 60349,
    "descriptionZh": "基于 `useSignIn`、`useSignUp` Hooks 与主题样式系统打造高度定制化的 Clerk 登录注册流程及品牌化认证界面。",
    "descriptionEn": "Builds custom Clerk sign-in and sign-up flows using `useSignIn`/`useSignUp` hooks, themes, typography, and brand appearance styling.",
    "keywords": [
      "Clerk",
      "自定义登录",
      "认证 UI",
      "品牌主题"
    ]
  },
  {
    "id": "neondatabase/agent-skills/neon-object-storage",
    "skillId": "neon-object-storage",
    "name": "neon-object-storage",
    "source": "neondatabase/agent-skills",
    "commit": "13b4b84e425757c261eff578f414f3479c8505df",
    "path": "plugins/antigravity/skills/neon-object-storage",
    "official": true,
    "category": "developer-tools",
    "installs": 59640,
    "descriptionZh": "在 Neon 数据库项目中启用支持分支隔离的 S3 兼容对象存储，用于托管用户上传文件、图片、文档及头像等大对象数据。",
    "descriptionEn": "Provides S3-compatible object storage integrated with Neon database branches for storing uploads, images, documents, and user-generated files.",
    "keywords": [
      "Neon",
      "对象存储",
      "S3 兼容",
      "分支存储"
    ]
  },
  {
    "id": "google-labs-code/stitch-skills/shadcn-ui",
    "skillId": "shadcn-ui",
    "name": "shadcn-ui",
    "source": "google-labs-code/stitch-skills",
    "commit": "7a82e1be1659aa5c1f3d99fdb5b4b34f4664e71a",
    "path": "plugins/stitch-build/skills/shadcn-ui",
    "official": true,
    "category": "ui-experience",
    "installs": 59293,
    "descriptionZh": "指导发现、安装与定制 `shadcn/ui` 组件库，协助前端工程团队构建高可访问性且风格统一的现代化界面。",
    "descriptionEn": "Guides discovery, installation, customization, and best practices for integrating accessible `shadcn/ui` components into frontend apps.",
    "keywords": [
      "shadcn/ui",
      "React 组件",
      "UI 组件库",
      "前端定制"
    ]
  },
  {
    "id": "neondatabase/agent-skills/neon-functions",
    "skillId": "neon-functions",
    "name": "neon-functions",
    "source": "neondatabase/agent-skills",
    "commit": "13b4b84e425757c261eff578f414f3479c8505df",
    "path": "plugins/antigravity/skills/neon-functions",
    "official": true,
    "category": "developer-tools",
    "installs": 59191,
    "descriptionZh": "在 Neon 分支旁部署长运行无服务器 Node.js HTTP 函数，自动注入 `DATABASE_URL`，适用于流式 AI Agent、SSE、WebSocket 及 MCP 服务。",
    "descriptionEn": "Deploys long-running serverless Node.js HTTP functions next to Neon database branches for streaming AI agents, SSE, WebSockets, and MCP servers.",
    "keywords": [
      "Neon Functions",
      "Serverless",
      "Node.js",
      "长连接服务"
    ]
  },
  {
    "id": "clerk/skills/clerk-backend-api",
    "skillId": "clerk-backend-api",
    "name": "clerk-backend-api",
    "source": "clerk/skills",
    "commit": "9ba9d98bccce7ad4729e144dd6ca79274eb7db13",
    "path": "skills/clerk-backend-api",
    "official": true,
    "category": "developer-tools",
    "installs": 59009,
    "descriptionZh": "浏览并执行 Clerk Backend REST API，查询端点 Schema 并安全调用用户列表、组织管理等后端认证接口。",
    "descriptionEn": "Explores endpoint schemas and executes authenticated Clerk Backend REST API requests for managing users, organizations, and auth resources.",
    "keywords": [
      "Clerk API",
      "REST API",
      "用户管理",
      "后端接口"
    ]
  },
  {
    "id": "neondatabase/agent-skills/neon-ai-gateway",
    "skillId": "neon-ai-gateway",
    "name": "neon-ai-gateway",
    "source": "neondatabase/agent-skills",
    "commit": "13b4b84e425757c261eff578f414f3479c8505df",
    "path": "plugins/antigravity/skills/neon-ai-gateway",
    "official": true,
    "category": "integrations-sharing",
    "installs": 58795,
    "descriptionZh": "通过 Neon 分支内置的统一 AI 网关与单一凭证调用主流闭源及开源大语言模型与向量模型，免去多平台 API Key 管理。",
    "descriptionEn": "Routes requests to frontier and open-source LLMs and embedding models through a single Neon AI Gateway API and credential.",
    "keywords": [
      "Neon AI Gateway",
      "多模型路由",
      "LLM API",
      "向量嵌入"
    ]
  },
  {
    "id": "useosint/skills/is-this-photo-real",
    "skillId": "is-this-photo-real",
    "name": "is-this-photo-real",
    "source": "useosint/skills",
    "commit": "06243a5620b0c9c97502edd4ee9e31995a3bdccd",
    "path": "skills/is-this-photo-real",
    "official": false,
    "category": "media-vision",
    "installs": 58365,
    "descriptionZh": "通过溯源核查、ELA 误差分析、JPEG 噪声检测、光影一致性及 C2PA 凭证检验图片或视频的真伪，识别深度伪造与 AI 合成痕迹。",
    "descriptionEn": "Verifies image and video authenticity using provenance checks, error level analysis, noise forensics, lighting consistency, C2PA credentials, and deepfake indicators.",
    "keywords": [
      "图像鉴伪",
      "deepfake 检测",
      "OSINT",
      "C2PA 溯源"
    ]
  },
  {
    "id": "useosint/skills/investigate-without-getting-made",
    "skillId": "investigate-without-getting-made",
    "name": "investigate-without-getting-made",
    "source": "useosint/skills",
    "commit": "06243a5620b0c9c97502edd4ee9e31995a3bdccd",
    "path": "skills/investigate-without-getting-made",
    "official": false,
    "category": "knowledge-research",
    "installs": 58277,
    "descriptionZh": "为开源情报调查人员提供操作安全（OPSEC）指南，涵盖威胁建模、浏览器与 TLS 指纹隔离、代理/Tor 选型及调研身份防暴露。",
    "descriptionEn": "Guides OSINT investigator operational security (OPSEC), covering threat modeling, fingerprint isolation, research personas, and VPN, proxy, or Tor selection.",
    "keywords": [
      "OPSEC",
      "开源情报",
      "OSINT",
      "匿名调研"
    ]
  },
  {
    "id": "clerk/skills/clerk-nextjs-patterns",
    "skillId": "clerk-nextjs-patterns",
    "name": "clerk-nextjs-patterns",
    "source": "clerk/skills",
    "commit": "9ba9d98bccce7ad4729e144dd6ca79274eb7db13",
    "path": "skills/clerk-nextjs-patterns",
    "official": true,
    "category": "developer-tools",
    "installs": 58146,
    "descriptionZh": "讲解 Clerk 在 Next.js 中的进阶工程模式，包括中间件鉴权、Server Actions 保护、缓存隔离及独立 API 服务的 JWT 手动校验。",
    "descriptionEn": "Implements advanced Clerk integration patterns in Next.js, including middleware, Server Actions, caching behavior, and manual JWT verification.",
    "keywords": [
      "Clerk",
      "Next.js",
      "Server Actions",
      "JWT 校验"
    ]
  },
  {
    "id": "clerk/skills/clerk-webhooks",
    "skillId": "clerk-webhooks",
    "name": "clerk-webhooks",
    "source": "clerk/skills",
    "commit": "9ba9d98bccce7ad4729e144dd6ca79274eb7db13",
    "path": "skills/clerk-webhooks",
    "official": true,
    "category": "integrations-sharing",
    "installs": 57948,
    "descriptionZh": "配置并验签 Clerk Webhooks 事件流，实现用户、会话、组织及账单变更事件与本地数据库、通知系统之间的实时同步。",
    "descriptionEn": "Verifies and handles Clerk webhook events for users, sessions, organizations, and billing to power real-time database sync and notifications.",
    "keywords": [
      "Clerk",
      "Webhooks",
      "事件同步",
      "Svix 验签"
    ]
  },
  {
    "id": "useosint/skills/what-leaked-about-you",
    "skillId": "what-leaked-about-you",
    "name": "what-leaked-about-you",
    "source": "useosint/skills",
    "commit": "06243a5620b0c9c97502edd4ee9e31995a3bdccd",
    "path": "skills/what-leaked-about-you",
    "official": false,
    "category": "knowledge-research",
    "installs": 57872,
    "descriptionZh": "利用 Have I Been Pwned、DeHashed、IntelX 等渠道排查邮箱、用户名或手机号的数据泄露暴露面，辅助安全审计与应急响应。",
    "descriptionEn": "Checks and interprets data-breach exposure for emails, usernames, phones, or names across Have I Been Pwned, DeHashed, IntelX, and Snusbase.",
    "keywords": [
      "数据泄露查询",
      "OSINT",
      "密码安全审计",
      "HIBP"
    ]
  },
  {
    "id": "jakubkrehel/skills/better-ui",
    "skillId": "better-ui",
    "name": "better-ui",
    "source": "jakubkrehel/skills",
    "commit": "6d2a28b2c2fe56c853c4c5be6eebaac669a1e663",
    "path": "skills/better-ui",
    "official": false,
    "category": "ui-experience",
    "installs": 57667,
    "descriptionZh": "以精确到数值的标准打磨界面表面与图标细节，规范圆角半径、视觉对齐、阴影层级及图标交互状态。",
    "descriptionEn": "Polishes UI surfaces and icons using exact values for border radius, optical alignment, shadows, and interactive icon states.",
    "keywords": [
      "UI 细节打磨",
      "视觉对齐",
      "圆角阴影",
      "icon states"
    ]
  },
  {
    "id": "binance/binance-skills-hub/binance-agentic-wallet",
    "skillId": "binance-agentic-wallet",
    "name": "binance-agentic-wallet",
    "source": "binance/binance-skills-hub",
    "commit": "3e13cce63e11233006ebc6f2bbaa3a24fb5a62e3",
    "path": "skills/binance-web3/binance-agentic-wallet",
    "official": false,
    "category": "integrations-sharing",
    "installs": 56881,
    "descriptionZh": "接入 Binance Agentic Wallet 实现多链钱包连接、余额查询、代币转账与 DEX 兑换交易、限价单挂单及 ENS/.bnb 域名解析转账。",
    "descriptionEn": "Integrates Binance Agentic Wallet for wallet auth, balance checks, token swaps, DEX limit/market orders, MEV protection, and ENS/.bnb domain transfers.",
    "keywords": [
      "Binance Wallet",
      "Web3 钱包",
      "DEX 交易",
      "链上转账"
    ]
  },
  {
    "id": "cloudflare/skills/k2",
    "skillId": "k2",
    "name": "k2",
    "source": "cloudflare/skills",
    "commit": "a1a43d22585ad23bc4e51dc45dd70be030315939",
    "path": "skills/k2",
    "official": true,
    "category": "developer-tools",
    "installs": 56756,
    "descriptionZh": "构建与排查 Cloudflare K2 及 K2 Streams 持久化事件日志系统，覆盖流创建、Workers/HTTP 生产端接入、数据保留及订阅消费。",
    "descriptionEn": "Builds and troubleshoots Cloudflare K2 and K2 Streams durable logs across stream setup, Workers/HTTP producers, retention, and consumer subscriptions.",
    "keywords": [
      "Cloudflare K2",
      "持久化日志",
      "事件流",
      "Workers"
    ]
  },
  {
    "id": "useosint/skills/find-the-original-image",
    "skillId": "find-the-original-image",
    "name": "find-the-original-image",
    "source": "useosint/skills",
    "commit": "06243a5620b0c9c97502edd4ee9e31995a3bdccd",
    "path": "skills/find-the-original-image",
    "official": false,
    "category": "media-vision",
    "installs": 56660,
    "descriptionZh": "综合 Yandex、Google Lens、Bing、TinEye 与百度进行多引擎反向搜图及视频关键帧溯源，查找图片原始出处与首发来源。",
    "descriptionEn": "Performs reverse image searches across Yandex, Google Lens, Bing, TinEye, and Baidu—including video keyframes—to trace original image sources.",
    "keywords": [
      "以图搜图",
      "图片溯源",
      "OSINT",
      "reverse image search"
    ]
  },
  {
    "id": "alchaincyf/huashu-design/huashu-design",
    "skillId": "huashu-design",
    "name": "huashu-design",
    "source": "alchaincyf/huashu-design",
    "commit": "a57cad3f11bbe0e6e32fc2900675c3cab9b1634a",
    "path": "",
    "official": false,
    "category": "ui-experience",
    "installs": 56452,
    "descriptionZh": "以 HTML 作为设计媒介制作高保真原型、幻灯片、动效及商店宣传图，严格先输出三套方向初稿供选择后再深化执行与评审。",
    "descriptionEn": "Creates high-fidelity HTML prototypes, slides, animations, and app store visuals using a three-direction concept review workflow before execution.",
    "keywords": [
      "花叔Design",
      "高保真原型",
      "HTML 设计",
      "视觉方案"
    ]
  },
  {
    "id": "nozomio-labs/nia-skill/nia",
    "skillId": "nia",
    "name": "nia",
    "source": "nozomio-labs/nia-skill",
    "commit": "b253a81f257d219f9842d864f9991be287bfc66f",
    "path": "",
    "official": false,
    "category": "knowledge-research",
    "installs": 56376,
    "descriptionZh": "借助 Nia AI 对代码仓库、技术文档、论文、HuggingFace 数据集、Slack 及 Google Drive 进行索引、深度检索与自主研究。",
    "descriptionEn": "Indexes and searches codebases, docs, research papers, HuggingFace datasets, Slack, Drive, and X with Nia AI's autonomous research agents.",
    "keywords": [
      "Nia AI",
      "知识检索",
      "代码索引",
      "自主研究"
    ]
  },
  {
    "id": "clerk/skills/clerk-orgs",
    "skillId": "clerk-orgs",
    "name": "clerk-orgs",
    "source": "clerk/skills",
    "commit": "9ba9d98bccce7ad4729e144dd6ca79274eb7db13",
    "path": "skills/clerk-orgs",
    "official": true,
    "category": "developer-tools",
    "installs": 56107,
    "descriptionZh": "为 B2B 及多租户应用构建基于 Clerk Organizations 的团队工作区、角色权限控制（RBAC）、企业 SSO 与组织数据隔离。",
    "descriptionEn": "Implements B2B multi-tenant workspaces with Clerk Organizations, covering org switching, RBAC roles, verified domains, and enterprise SSO.",
    "keywords": [
      "Clerk Orgs",
      "多租户",
      "RBAC 权限",
      "B2B 架构"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-sheets-read",
    "skillId": "gws-sheets-read",
    "name": "gws-sheets-read",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-sheets-read",
    "official": true,
    "category": "integrations-sharing",
    "installs": 55087,
    "descriptionZh": "使用 `gws sheets +read` 命令按指定表格 ID 与单元格范围快速读取 Google Sheets 中的数据内容。",
    "descriptionEn": "Reads cell values from specified Google Sheets spreadsheet IDs and ranges via the `gws sheets +read` command.",
    "keywords": [
      "Google Sheets",
      "gws CLI",
      "表格读取",
      "数据提取"
    ]
  },
  {
    "id": "expo/skills/expo-module",
    "skillId": "expo-module",
    "name": "expo-module",
    "source": "expo/skills",
    "commit": "d7589dd9875ad491421babcd1cc530a330cee9d4",
    "path": "plugins/expo/skills/expo-module",
    "official": true,
    "category": "developer-tools",
    "installs": 54996,
    "descriptionZh": "指导使用 Expo Modules API（Swift、Kotlin、TypeScript）编写原生模块与原生视图，涵盖 DSL 定义、共享对象、自动链接与生命周期钩子。",
    "descriptionEn": "Guides authoring Expo native modules and views in Swift, Kotlin, and TypeScript using the Expo Modules API, config plugins, and autolinking.",
    "keywords": [
      "Expo Modules",
      "React Native",
      "原生模块",
      "Swift Kotlin"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-docs-write",
    "skillId": "gws-docs-write",
    "name": "gws-docs-write",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-docs-write",
    "official": true,
    "category": "integrations-sharing",
    "installs": 54675,
    "descriptionZh": "使用 `gws docs +write` 命令向指定的 Google Docs 云端文档末尾追加文本内容。",
    "descriptionEn": "Appends text content to a target Google Docs document using the `gws docs +write` command.",
    "keywords": [
      "Google Docs",
      "gws CLI",
      "文档写入",
      "文本追加"
    ]
  },
  {
    "id": "wind-alice/alicemarket/wind-find-finance-skill",
    "skillId": "wind-find-finance-skill",
    "name": "wind-find-finance-skill",
    "source": "wind-alice/alicemarket",
    "commit": "ab8fa4cfc7904fa28d2a7297cd293d192eda3b5e",
    "path": "skills/wind-find-finance-skill",
    "official": false,
    "category": "knowledge-research",
    "installs": 54486,
    "descriptionZh": "作为万得金融技能的能力发现与安装路由入口，根据行情、选股、板块轮动或回测需求检索目录并引导安装对应数据与工作流技能。",
    "descriptionEn": "Routes Wind financial analysis requests by checking the skill catalog and guiding installation of required financial data and workflow skills.",
    "keywords": [
      "万得金融",
      "Wind",
      "金融数据",
      "技能路由"
    ]
  },
  {
    "id": "better-auth/skills/better-auth-security-best-practices",
    "skillId": "better-auth-security-best-practices",
    "name": "better-auth-security-best-practices",
    "source": "better-auth/skills",
    "commit": "20c9e88a5c007461a703f1c213572b073196113e",
    "path": "security",
    "official": true,
    "category": "developer-tools",
    "installs": 54323,
    "descriptionZh": "加固 Better Auth 认证部署安全性，涵盖限流策略、密钥管理、CSRF 防护、可信域名配置、Cookie 安全、OAuth 令牌加密与审计日志。",
    "descriptionEn": "Hardens Better Auth deployments with rate limiting, secret management, CSRF protection, trusted origins, encrypted OAuth tokens, and audit logging.",
    "keywords": [
      "Better Auth",
      "认证安全",
      "CSRF 防护",
      "安全加固"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-calendar-agenda",
    "skillId": "gws-calendar-agenda",
    "name": "gws-calendar-agenda",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-calendar-agenda",
    "official": true,
    "category": "integrations-sharing",
    "installs": 53933,
    "descriptionZh": "使用 `gws calendar +agenda` 命令汇总查看名下所有 Google Calendar 日历中即将到来的日程安排。",
    "descriptionEn": "Lists upcoming events across all user Google Calendars using the `gws calendar +agenda` command.",
    "keywords": [
      "Google Calendar",
      "gws CLI",
      "日程概览",
      "待办议程"
    ]
  },
  {
    "id": "angular/skills/angular-developer",
    "skillId": "angular-developer",
    "name": "angular-developer",
    "source": "angular/skills",
    "commit": "784b990b038ce0a6bb3ca6630bfe09f605c007f7",
    "path": "angular-developer",
    "official": false,
    "category": "developer-tools",
    "installs": 53831,
    "descriptionZh": "提供 Angular 现代开发与架构指导，覆盖 Signals 响应式、依赖注入、路由、表单、SSR 混合渲染、无障碍及 CLI 工具链。",
    "descriptionEn": "Generates Angular code and architectural guidance covering signals, dependency injection, forms, routing, SSR hydration, ARIA, and testing.",
    "keywords": [
      "Angular",
      "Signals",
      "前端架构",
      "SSR 渲染"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-drive-upload",
    "skillId": "gws-drive-upload",
    "name": "gws-drive-upload",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-drive-upload",
    "official": true,
    "category": "integrations-sharing",
    "installs": 53675,
    "descriptionZh": "使用 `gws drive +upload` 命令将本地文件快速上传至 Google Drive，并自动识别与填充文件元数据。",
    "descriptionEn": "Uploads local files to Google Drive with automatic metadata detection via the `gws drive +upload` command.",
    "keywords": [
      "Google Drive",
      "gws CLI",
      "文件上传",
      "云盘集成"
    ]
  },
  {
    "id": "jakubkrehel/skills/better-typography",
    "skillId": "better-typography",
    "name": "better-typography",
    "source": "jakubkrehel/skills",
    "commit": "6d2a28b2c2fe56c853c4c5be6eebaac669a1e663",
    "path": "skills/better-typography",
    "official": false,
    "category": "ui-experience",
    "installs": 52880,
    "descriptionZh": "精细调整与审查界面文字排版，涵盖字阶比例、行距字距、字体加载特性、文本换行截断及标点符号规范。",
    "descriptionEn": "Configures and reviews UI typography from type scales and spacing to font features, line wrapping, truncation, and punctuation.",
    "keywords": [
      "字体排版",
      "typography",
      "字阶规范",
      "UI 文本"
    ]
  },
  {
    "id": "better-auth/skills/email-and-password-best-practices",
    "skillId": "email-and-password-best-practices",
    "name": "email-and-password-best-practices",
    "source": "better-auth/skills",
    "commit": "20c9e88a5c007461a703f1c213572b073196113e",
    "path": "better-auth/emailAndPassword",
    "official": true,
    "category": "developer-tools",
    "installs": 52796,
    "descriptionZh": "指导配置 Better Auth 邮箱密码认证，包括邮箱验证、密码重置流程、密码强度策略及自定义密码哈希算法。",
    "descriptionEn": "Configures email verification, password reset flows, password policies, and custom hashing algorithms for Better Auth credential login.",
    "keywords": [
      "Better Auth",
      "邮箱登录",
      "密码重置",
      "身份认证"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-calendar-insert",
    "skillId": "gws-calendar-insert",
    "name": "gws-calendar-insert",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-calendar-insert",
    "official": true,
    "category": "integrations-sharing",
    "installs": 52419,
    "descriptionZh": "使用 `gws calendar +insert` 命令通过指定标题、起止时间等参数在 Google Calendar 中快速新建日程事件。",
    "descriptionEn": "Creates new Google Calendar events with summary and start/end times via the `gws calendar +insert` command.",
    "keywords": [
      "Google Calendar",
      "gws CLI",
      "创建日程",
      "日历事件"
    ]
  },
  {
    "id": "firecrawl/cli/firecrawl-parse",
    "skillId": "firecrawl-parse",
    "name": "firecrawl-parse",
    "source": "firecrawl/cli",
    "commit": "74cf2e6c6eb2a5b2d75d4b675bfad385d6534333",
    "path": "skills/firecrawl-parse",
    "official": true,
    "category": "knowledge-research",
    "installs": 52276,
    "descriptionZh": "利用 `firecrawl parse` 将本地 PDF、DOCX、XLSX、HTML 等文档转换为结构清晰的 Markdown 文件并支持基于文档内容问答。",
    "descriptionEn": "Converts local PDF, DOCX, XLSX, and HTML files into clean markdown files on disk and answers questions about their contents via Firecrawl CLI.",
    "keywords": [
      "文档解析",
      "Firecrawl",
      "PDF 转 Markdown",
      "本地文件提取"
    ]
  },
  {
    "id": "convex/agent-skills/convex-expert",
    "skillId": "convex-expert",
    "name": "convex-expert",
    "source": "convex/agent-skills",
    "commit": "13849038a4d674250dceac448da2ae1a846d4d28",
    "path": "skills/convex-expert",
    "official": false,
    "category": "developer-tools",
    "installs": 52268,
    "descriptionZh": "专精 Convex 后端开发，覆盖 `convex/` 目录下的 Schema 建模、索引、Query/Mutation/Action、HTTP 端点、定时任务与对象形式函数语法。",
    "descriptionEn": "Provides specialist guidance for Convex backend development, covering schemas, indexes, object-form functions, HTTP actions, crons, and components.",
    "keywords": [
      "Convex",
      "后端开发",
      "数据库 Schema",
      "Serverless"
    ]
  },
  {
    "id": "convex/agent-skills/convex-auth",
    "skillId": "convex-auth",
    "name": "convex-auth",
    "source": "convex/agent-skills",
    "commit": "13849038a4d674250dceac448da2ae1a846d4d28",
    "path": "skills/convex-auth",
    "official": false,
    "category": "developer-tools",
    "installs": 52251,
    "descriptionZh": "为新建或现有 Convex 应用接入 `@convex-dev/auth` 认证体系，默认配置 Passkeys 通行密钥与 `auth.config.ts`。",
    "descriptionEn": "Adds Convex Auth sign-in with passkeys by default and configures `auth.config.ts` in new or existing Convex applications.",
    "keywords": [
      "Convex Auth",
      "Passkey",
      "登录认证",
      "@convex-dev/auth"
    ]
  },
  {
    "id": "convex/agent-skills/convex-authz",
    "skillId": "convex-authz",
    "name": "convex-authz",
    "source": "convex/agent-skills",
    "commit": "13849038a4d674250dceac448da2ae1a846d4d28",
    "path": "skills/convex-authz",
    "official": false,
    "category": "developer-tools",
    "installs": 52205,
    "descriptionZh": "审计并加固 Convex 应用权限控制，排查参数伪造身份、缺失文档归属校验及越权读写漏洞并执行 `tsc` 类型验证。",
    "descriptionEn": "Audits and hardens Convex authorization by scanning for identity impersonation, missing ownership checks, and data leaks, applying `requireIdentity`/`requireOwner`.",
    "keywords": [
      "Convex",
      "权限审计",
      "authz",
      "安全加固"
    ]
  },
  {
    "id": "convex/agent-skills/convex-migrate",
    "skillId": "convex-migrate",
    "name": "convex-migrate",
    "source": "convex/agent-skills",
    "commit": "13849038a4d674250dceac448da2ae1a846d4d28",
    "path": "skills/convex-migrate",
    "official": false,
    "category": "developer-tools",
    "installs": 52180,
    "descriptionZh": "使用 `@convex-dev/migrations` 对线上 Convex 应用执行零中断 Schema 变更、历史数据回填与校验器渐进式收紧。",
    "descriptionEn": "Performs zero-downtime schema changes and data backfills on deployed Convex apps using `@convex-dev/migrations`.",
    "keywords": [
      "Convex",
      "数据迁移",
      "Schema 升级",
      "数据回填"
    ]
  },
  {
    "id": "wshobson/agents/nodejs-backend-patterns",
    "skillId": "nodejs-backend-patterns",
    "name": "nodejs-backend-patterns",
    "source": "wshobson/agents",
    "commit": "9d52e668604840a521880eca430e4a6f1cf7b0e3",
    "path": "plugins/javascript-typescript/skills/nodejs-backend-patterns",
    "official": false,
    "category": "developer-tools",
    "installs": 52084,
    "descriptionZh": "指导基于 Express 或 Fastify 构建生产级 Node.js 后端服务，涵盖中间件设计、错误处理、身份鉴权、数据库集成与 API 规范。",
    "descriptionEn": "Guides building production-ready Node.js backend services with Express/Fastify, covering middleware, error handling, auth, databases, and API design.",
    "keywords": [
      "Node.js",
      "Express Fastify",
      "后端架构",
      "REST API"
    ]
  },
  {
    "id": "prisma/skills/prisma-postgres-upgrade",
    "skillId": "prisma-postgres-upgrade",
    "name": "prisma-postgres-upgrade",
    "source": "prisma/skills",
    "commit": "8bc720f16102b3acce16e789c027f19b26492e87",
    "path": "prisma-postgres-upgrade",
    "official": true,
    "category": "developer-tools",
    "installs": 51931,
    "descriptionZh": "将基于 PostgreSQL 的 Prisma ORM 6 或 7 项目一步升级至 Prisma 8，完整保留现有 `schema.prisma` 与线上数据以适配 Prisma Compute。",
    "descriptionEn": "Upgrades PostgreSQL projects from Prisma ORM 6 or 7 directly to Prisma 8 while preserving existing schemas and database data.",
    "keywords": [
      "Prisma 8",
      "PostgreSQL",
      "ORM 升级",
      "数据库迁移"
    ]
  },
  {
    "id": "multica-ai/andrej-karpathy-skills/karpathy-guidelines",
    "skillId": "karpathy-guidelines",
    "name": "karpathy-guidelines",
    "source": "multica-ai/andrej-karpathy-skills",
    "commit": "2c606141936f1eeef17fa3043a72095b4765b9c2",
    "path": "skills/karpathy-guidelines",
    "official": false,
    "category": "agents-workflows",
    "installs": 51752,
    "descriptionZh": "践行 Karpathy 提出的 AI 编码行为准则，避免过度复杂化、坚持最小化精准修改、显式暴露假设并设定可验证的成功标准。",
    "descriptionEn": "Enforces Andrej Karpathy's behavioral guidelines for LLM coding to curb overcomplication, make surgical edits, surface assumptions, and verify outcomes.",
    "keywords": [
      "Karpathy 准则",
      "AI 编程规范",
      "代码审查",
      "agents"
    ]
  },
  {
    "id": "neondatabase/agent-skills/neon-auth",
    "skillId": "neon-auth",
    "name": "neon-auth",
    "source": "neondatabase/agent-skills",
    "commit": "13b4b84e425757c261eff578f414f3479c8505df",
    "path": "plugins/antigravity/skills/neon-auth",
    "official": true,
    "category": "developer-tools",
    "installs": 51681,
    "descriptionZh": "为 Neon 应用快速接入托管版 Better Auth（Neon Auth），支持密码登录、邮箱 OTP、魔术链接、OAuth、Passkeys、多因素认证及 MCP 授权。",
    "descriptionEn": "Adds authentication to apps via Neon Auth (Managed Better Auth), supporting OTP, magic links, OAuth, passkeys, MFA, and organizations.",
    "keywords": [
      "Neon Auth",
      "Better Auth",
      "OAuth",
      "用户认证"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-gmail-triage",
    "skillId": "gws-gmail-triage",
    "name": "gws-gmail-triage",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-gmail-triage",
    "official": true,
    "category": "integrations-sharing",
    "installs": 51245,
    "descriptionZh": "使用 `gws gmail +triage` 命令快速拉取 Gmail 收件箱未读邮件摘要，按发件人、主题与日期完成分类梳理。",
    "descriptionEn": "Summarizes unread Gmail inbox messages by sender, subject, and date using the `gws gmail +triage` command.",
    "keywords": [
      "Gmail",
      "gws CLI",
      "邮件摘要",
      "收件箱整理"
    ]
  },
  {
    "id": "antfu/skills/vitest",
    "skillId": "vitest",
    "name": "vitest",
    "source": "antfu/skills",
    "commit": "891e3274dce6202665d6ad8bf5c5e629c102f31f",
    "path": "skills/vitest",
    "official": false,
    "category": "developer-tools",
    "installs": 51181,
    "descriptionZh": "基于 Vite 驱动的 Vitest 框架编写高质量单元测试，涵盖 Jest 兼容断言、Mock 模拟、覆盖率配置及测试过滤与 Fixture 管理。",
    "descriptionEn": "Writes fast unit tests with Vitest, covering Jest-compatible APIs, mocking, coverage configuration, test filtering, and fixtures.",
    "keywords": [
      "Vitest",
      "单元测试",
      "unit testing",
      "Mock 测试"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-sheets-append",
    "skillId": "gws-sheets-append",
    "name": "gws-sheets-append",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-sheets-append",
    "official": true,
    "category": "integrations-sharing",
    "installs": 51073,
    "descriptionZh": "使用 `gws sheets +append` 命令向指定的 Google Sheets 电子表格末尾自动追加新数据行。",
    "descriptionEn": "Appends new rows of data to a target Google Sheets spreadsheet via the `gws sheets +append` command.",
    "keywords": [
      "Google Sheets",
      "gws CLI",
      "追加行数据",
      "表格自动化"
    ]
  },
  {
    "id": "othmanadi/planning-with-files/planning-with-files",
    "skillId": "planning-with-files",
    "name": "planning-with-files",
    "source": "othmanadi/planning-with-files",
    "commit": "99bab1f368bfcf790f680d4a224814e9768dec9d",
    "path": ".agents/skills/planning-with-files",
    "official": false,
    "category": "agents-workflows",
    "installs": 51000,
    "descriptionZh": "为需要多步工具调用的复杂 Agent 任务提供基于本地 Markdown 文件（`task_plan.md`、`findings.md`、`progress.md`）的持久化规划与断点恢复工作流。",
    "descriptionEn": "Implements persistent file-based planning and session recovery for multi-step AI agent tasks using `task_plan.md`, `findings.md`, and `progress.md`.",
    "keywords": [
      "文件规划",
      "agent planning",
      "断点恢复",
      "多步工作流"
    ]
  },
  {
    "id": "clerk/skills/clerk-testing",
    "skillId": "clerk-testing",
    "name": "clerk-testing",
    "source": "clerk/skills",
    "commit": "9ba9d98bccce7ad4729e144dd6ca79274eb7db13",
    "path": "skills/clerk-testing",
    "official": true,
    "category": "developer-tools",
    "installs": 50889,
    "descriptionZh": "使用 Playwright 或 Cypress 为集成 Clerk 认证的应用编写端到端测试，验证登录态、注册与受保护路由流程。",
    "descriptionEn": "Guides end-to-end testing of Clerk authentication flows in Playwright or Cypress using testing tokens and development keys.",
    "keywords": [
      "Clerk",
      "E2E 测试",
      "Playwright",
      "Cypress"
    ]
  },
  {
    "id": "github/awesome-copilot/git-commit",
    "skillId": "git-commit",
    "name": "git-commit",
    "source": "github/awesome-copilot",
    "commit": "ddc1b0bf3722e2e08edf8178bf9a53b7b72f3268",
    "path": "skills/git-commit",
    "official": true,
    "category": "developer-tools",
    "installs": 49949,
    "descriptionZh": "检查代码变更差异并按逻辑拆分暂存文件，自动生成符合 Conventional Commits 规范的提交信息并执行 `git commit`。",
    "descriptionEn": "Inspects git diffs, stages related files into logical commits, generates Conventional Commits messages, and executes `git commit`.",
    "keywords": [
      "Git Commit",
      "Conventional Commits",
      "代码提交",
      "版本控制"
    ]
  },
  {
    "id": "flutter/agent-plugins/flutter-apply-architecture-best-practices",
    "skillId": "flutter-apply-architecture-best-practices",
    "name": "flutter-apply-architecture-best-practices",
    "source": "flutter/agent-plugins",
    "commit": "ff6d472ee66dbed566c4500edee460c94fde0a02",
    "path": "skills/flutter-apply-architecture-best-practices",
    "official": true,
    "category": "developer-tools",
    "installs": 49682,
    "descriptionZh": "按照 UI、Logic、Data 分层架构最佳实践规划或重构 Flutter 应用目录结构，提升大型跨端项目的可维护性与扩展性。",
    "descriptionEn": "Structures or refactors Flutter applications using recommended UI, Logic, and Data layered architecture patterns for scalability.",
    "keywords": [
      "Flutter",
      "分层架构",
      "项目结构",
      "跨端开发"
    ]
  },
  {
    "id": "googleworkspace/cli/gws-tasks",
    "skillId": "gws-tasks",
    "name": "gws-tasks",
    "source": "googleworkspace/cli",
    "commit": "8e945eed02a8230af122ec6247cc218d28c1f1ce",
    "path": "skills/gws-tasks",
    "official": true,
    "category": "integrations-sharing",
    "installs": 49667,
    "descriptionZh": "通过 `gws` 命令行工具管理 Google Tasks 任务清单与具体待办事项，支持增删改查等任务自动化操作。",
    "descriptionEn": "Manages Google Tasks task lists and to-do items from the command line using the `gws` CLI.",
    "keywords": [
      "Google Tasks",
      "gws CLI",
      "待办管理",
      "任务清单"
    ]
  },
  {
    "id": "flutter/agent-plugins/flutter-build-responsive-layout",
    "skillId": "flutter-build-responsive-layout",
    "name": "flutter-build-responsive-layout",
    "source": "flutter/agent-plugins",
    "commit": "ff6d472ee66dbed566c4500edee460c94fde0a02",
    "path": "skills/flutter-build-responsive-layout",
    "official": true,
    "category": "ui-experience",
    "installs": 49450,
    "descriptionZh": "运用 `LayoutBuilder`、`MediaQuery` 与 `Expanded/Flexible` 构建适配手机、平板及桌面多端屏幕尺寸的 Flutter 响应式布局。",
    "descriptionEn": "Builds adaptive Flutter layouts across mobile, tablet, and desktop screen sizes using `LayoutBuilder`, `MediaQuery`, and `Expanded/Flexible`.",
    "keywords": [
      "Flutter",
      "响应式布局",
      "adaptive UI",
      "多端适配"
    ]
  },
  {
    "id": "jakubkrehel/skills/better-colors",
    "skillId": "better-colors",
    "name": "better-colors",
    "source": "jakubkrehel/skills",
    "commit": "6d2a28b2c2fe56c853c4c5be6eebaac669a1e663",
    "path": "skills/better-colors",
    "official": false,
    "category": "ui-experience",
    "installs": 48941,
    "descriptionZh": "构建并审计界面色彩体系，支持生成色阶、命名语义化颜色令牌、转换色彩格式及实测文本背景对比度。",
    "descriptionEn": "Builds and audits color systems by generating tonal ramps, naming semantic tokens, converting formats, and measuring rendered contrast ratios.",
    "keywords": [
      "色彩系统",
      "color tokens",
      "对比度检测",
      "调色板"
    ]
  },
  {
    "id": "addyosmani/web-quality-skills/performance",
    "skillId": "performance",
    "name": "performance",
    "source": "addyosmani/web-quality-skills",
    "commit": "afa8da942115f2961fdbfa80807ea0b232ff6c00",
    "path": "skills/performance",
    "official": false,
    "category": "web-browser",
    "installs": 48796,
    "descriptionZh": "基于真实用户指标与浏览器性能追踪开展循证式 Web 性能优化，定位并解决首屏加载缓慢、运行时卡顿与核心 Web 指标瓶颈。",
    "descriptionEn": "Optimizes web loading speed and runtime performance using real-user signals and browser trace diagnostics.",
    "keywords": [
      "Web 性能优化",
      "Core Web Vitals",
      "加载提速",
      "性能审计"
    ]
  },
  {
    "id": "samber/cc-skills-golang/golang-code-style",
    "skillId": "golang-code-style",
    "name": "golang-code-style",
    "source": "samber/cc-skills-golang",
    "commit": "545e9d9aaf00df6a5ac8ff6c7bb3f977a6621bbf",
    "path": "skills/golang-code-style",
    "official": false,
    "category": "developer-tools",
    "installs": 48440,
    "descriptionZh": "规范 Go 语言编码风格，涵盖行宽与换行规则、变量声明、控制流清晰度以及注释取舍建议，提升 Go 代码可读性。",
    "descriptionEn": "Enforces Go code style conventions including line breaking, variable declarations, clear control flow, and meaningful commenting.",
    "keywords": [
      "Golang",
      "Go 代码规范",
      "code style",
      "代码审查"
    ]
  },
  {
    "id": "binance/binance-skills-hub/square-post",
    "skillId": "square-post",
    "name": "square-post",
    "source": "binance/binance-skills-hub",
    "commit": "3e13cce63e11233006ebc6f2bbaa3a24fb5a62e3",
    "path": "skills/binance/square-post",
    "official": false,
    "category": "integrations-sharing",
    "installs": 48129,
    "descriptionZh": "向币安广场（Binance Square）发布短文、多图动态、带封面长文章或自动截取封面的视频内容，完成内容分发与发布。",
    "descriptionEn": "Publishes short posts, multi-image updates, long-form articles, or videos with cover frames to Binance Square.",
    "keywords": [
      "币安广场",
      "Binance Square",
      "内容发布",
      "社媒分发"
    ]
  },
  {
    "id": "vuejs-ai/skills/vue-best-practices",
    "skillId": "vue-best-practices",
    "name": "vue-best-practices",
    "source": "vuejs-ai/skills",
    "commit": "198f0cd8f7f9c0a3d9b566ccc16de6677519ee78",
    "path": "skills/vue-best-practices",
    "official": false,
    "category": "developer-tools",
    "installs": 47899,
    "descriptionZh": "针对 Vue 3 项目提供以 `<script setup>` 组合式 API 和 TypeScript 为核心的工程最佳实践，覆盖 Vue Router、Pinia、SSR 及 `vue-tsc`。",
    "descriptionEn": "Enforces Vue 3 best practices centered on `<script setup>` Composition API, TypeScript, Vue Router, Pinia, SSR, and `vue-tsc`.",
    "keywords": [
      "Vue 3",
      "Composition API",
      "TypeScript",
      "Pinia"
    ]
  },
  {
    "id": "samber/cc-skills-golang/golang-testing",
    "skillId": "golang-testing",
    "name": "golang-testing",
    "source": "samber/cc-skills-golang",
    "commit": "545e9d9aaf00df6a5ac8ff6c7bb3f977a6621bbf",
    "path": "skills/golang-testing",
    "official": false,
    "category": "developer-tools",
    "installs": 47824,
    "descriptionZh": "编写生产级 Go 测试套件，覆盖表驱动测试、testify 套件与 Mock、并行测试、模糊测试、goleak 协程泄漏检测及代码覆盖率。",
    "descriptionEn": "Guides production-grade Go testing including table-driven tests, testify mocks, parallel execution, fuzzing, goleak detection, and coverage.",
    "keywords": [
      "Golang",
      "Go 测试",
      "table-driven",
      "goleak"
    ]
  },
  {
    "id": "samber/cc-skills-golang/golang-error-handling",
    "skillId": "golang-error-handling",
    "name": "golang-error-handling",
    "source": "samber/cc-skills-golang",
    "commit": "545e9d9aaf00df6a5ac8ff6c7bb3f977a6621bbf",
    "path": "skills/golang-error-handling",
    "official": false,
    "category": "developer-tools",
    "installs": 47752,
    "descriptionZh": "实践惯用的 Go 错误处理模式，涵盖 `%w` 包装、`errors.Is/As`、哨兵错误、单次处理原则、`slog` 结构化日志及 `samber/oops` 生产错误追踪。",
    "descriptionEn": "Implements idiomatic Go error handling with `%w` wrapping, `errors.Is/As`, sentinel errors, structured `slog` logging, and `samber/oops`.",
    "keywords": [
      "Golang",
      "错误处理",
      "slog 日志",
      "error handling"
    ]
  },
  {
    "id": "limrun-inc/skills/limrun-ios-simulator",
    "skillId": "limrun-ios-simulator",
    "name": "limrun-ios-simulator",
    "source": "limrun-inc/skills",
    "commit": "9eb6e74e8cb872ad2293919c3af9ea6d4db20e95",
    "path": "plugins/limrun/skills/limrun-ios-simulator",
    "official": false,
    "category": "developer-tools",
    "installs": 47694,
    "descriptionZh": "操控 Limrun 云端 iOS 模拟器进行应用启动、点击输入、读取无障碍树、录屏截图、代理抓包、日志查看与定时交互链测试。",
    "descriptionEn": "Controls Limrun cloud iOS simulators to launch apps, tap, inspect accessibility trees, capture screenshots/videos, proxy traffic, and inspect logs.",
    "keywords": [
      "Limrun",
      "iOS 模拟器",
      "云真机调试",
      "移动测试"
    ]
  },
  {
    "id": "limrun-inc/skills/limrun-xcode",
    "skillId": "limrun-xcode",
    "name": "limrun-xcode",
    "source": "limrun-inc/skills",
    "commit": "9eb6e74e8cb872ad2293919c3af9ea6d4db20e95",
    "path": "plugins/limrun/skills/limrun-xcode",
    "official": false,
    "category": "developer-tools",
    "installs": 47672,
    "descriptionZh": "使用 `lim xcode` 在远程 Xcode 环境构建、运行与测试 iOS/Mac 应用，无需本地 macOS 环境即可完成编译打包与签名发布。",
    "descriptionEn": "Builds, runs, and tests Apple/iOS apps on remote Xcode instances using `lim xcode` from Linux, Windows, macOS, or container environments.",
    "keywords": [
      "Limrun",
      "Xcode 远程构建",
      "iOS 打包",
      "XCTest"
    ]
  },
  {
    "id": "limrun-inc/skills/limrun-expo-development",
    "skillId": "limrun-expo-development",
    "name": "limrun-expo-development",
    "source": "limrun-inc/skills",
    "commit": "9eb6e74e8cb872ad2293919c3af9ea6d4db20e95",
    "path": "plugins/limrun/skills/limrun-expo-development",
    "official": false,
    "category": "developer-tools",
    "installs": 47651,
    "descriptionZh": "在 Limrun 云端环境中配置并迭代 Expo / React Native 应用，利用 dev-client 与 Metro 隧道实现远程模拟器上的 JS/TS 热重载开发。",
    "descriptionEn": "Runs and iterates on Expo and React Native apps on Limrun cloud simulators/emulators using dev-client builds and Metro tunnels for hot reload.",
    "keywords": [
      "Limrun",
      "Expo 开发",
      "React Native",
      "热重载"
    ]
  },
  {
    "id": "limrun-inc/skills/limrun-detox-testing",
    "skillId": "limrun-detox-testing",
    "name": "limrun-detox-testing",
    "source": "limrun-inc/skills",
    "commit": "9eb6e74e8cb872ad2293919c3af9ea6d4db20e95",
    "path": "plugins/limrun/skills/limrun-detox-testing",
    "official": false,
    "category": "developer-tools",
    "installs": 47643,
    "descriptionZh": "在 Limrun iOS 模拟器上配置、运行与调试 Detox 端到端测试，解决测试运行时挂载及通过目标隧道的 Mediator 连通性问题。",
    "descriptionEn": "Configures, runs, and debugs Detox E2E testing on Limrun iOS simulators, handling runtime attachment and mediator tunnel connectivity.",
    "keywords": [
      "Limrun",
      "Detox",
      "iOS E2E 测试",
      "端到端调试"
    ]
  },
  {
    "id": "limrun-inc/skills/limrun-xcode-bazel",
    "skillId": "limrun-xcode-bazel",
    "name": "limrun-xcode-bazel",
    "source": "limrun-inc/skills",
    "commit": "9eb6e74e8cb872ad2293919c3af9ea6d4db20e95",
    "path": "plugins/limrun/skills/limrun-xcode-bazel",
    "official": false,
    "category": "developer-tools",
    "installs": 47623,
    "descriptionZh": "维护基于传统 `lim xcode rbe` 沙盒的 Bazel iOS 构建与模拟器安装流程，排查已有 `.limrun/` 配置工作区的构建与上传异常。",
    "descriptionEn": "Maintains legacy `lim xcode rbe` Bazel iOS builds and remote simulator installations for existing workspaces configured with `.limrun/`.",
    "keywords": [
      "Limrun",
      "Bazel iOS",
      "远程构建",
      "Xcode RBE"
    ]
  },
  {
    "id": "jane-o-o-o-o/agent-pulse-skill/agent-pulse",
    "skillId": "agent-pulse",
    "name": "agent-pulse",
    "source": "jane-o-o-o-o/agent-pulse-skill",
    "commit": "c1db7c4a77fc2dc61974e2984a5db408f0c068b4",
    "path": "agent-pulse",
    "official": false,
    "category": "agents-workflows",
    "installs": 47563,
    "descriptionZh": "使用 Agent Pulse CLI 检查 Claude Code、Codex、Cursor、Antigravity 等本地 AI Agent 日志，统计 Token 消耗、成本预算与健康状态。",
    "descriptionEn": "Inspects local AI-agent logs across Claude Code, Codex, Cursor, Antigravity, and others via Agent Pulse CLI for token usage, cost forecasts, and health reports.",
    "keywords": [
      "Agent Pulse",
      "Token 统计",
      "Agent 监控",
      "成本分析"
    ]
  },
  {
    "id": "cursor/plugins/unslop",
    "skillId": "unslop",
    "name": "unslop",
    "source": "cursor/plugins",
    "commit": "ecaecf2a4bcdf75d2e0ebfcd3a20dcdbcb2320a8",
    "path": "harness/pstack/claude-code/skills/unslop",
    "official": false,
    "category": "knowledge-research",
    "installs": 47230,
    "descriptionZh": "按规则扫描并改写文本中的 AI 套话、空洞修饰与模糊归因，在保留原意和语气的前提下消除机器写作痕迹。",
    "descriptionEn": "Scans and rewrites text to strip AI writing tells, filler participles, and vague attributions while preserving meaning and tone.",
    "keywords": [
      "去AI味",
      "文本润色",
      "unslop",
      "writing edit"
    ]
  },
  {
    "id": "jakubkrehel/skills/better-layout",
    "skillId": "better-layout",
    "name": "better-layout",
    "source": "jakubkrehel/skills",
    "commit": "6d2a28b2c2fe56c853c4c5be6eebaac669a1e663",
    "path": "skills/better-layout",
    "official": false,
    "category": "ui-experience",
    "installs": 47009,
    "descriptionZh": "规范界面的分组、对齐、阅读顺序与响应式结构，并通过缩放、多语言翻译和 RTL 镜像测试确保布局稳健。",
    "descriptionEn": "Sets grouping, alignment, reading order, and responsive layout structure, then stress-tests them under resizing, translation, and RTL mirroring.",
    "keywords": [
      "页面布局",
      "响应式设计",
      "RTL适配",
      "layout"
    ]
  },
  {
    "id": "google-labs-code/stitch-skills/remotion",
    "skillId": "remotion",
    "name": "remotion",
    "source": "google-labs-code/stitch-skills",
    "commit": "7a82e1be1659aa5c1f3d99fdb5b4b34f4664e71a",
    "path": "plugins/stitch-build/skills/remotion",
    "official": true,
    "category": "media-vision",
    "installs": 46758,
    "descriptionZh": "结合 Stitch 应用界面设计与 Remotion 编程视频引擎，生成包含平滑转场、缩放与文字叠加的产品演示视频。",
    "descriptionEn": "Generates product walkthrough videos from Stitch app designs using Remotion with smooth transitions, zooming, and text overlays.",
    "keywords": [
      "Remotion",
      "Stitch",
      "演示视频",
      "walkthrough video"
    ]
  },
  {
    "id": "samber/cc-skills-golang/golang-security",
    "skillId": "golang-security",
    "name": "golang-security",
    "source": "samber/cc-skills-golang",
    "commit": "545e9d9aaf00df6a5ac8ff6c7bb3f977a6621bbf",
    "path": "skills/golang-security",
    "official": false,
    "category": "developer-tools",
    "installs": 46465,
    "descriptionZh": "提供 Go 代码安全实践与漏洞防护指南，涵盖注入防护、加密、SSRF、密钥管理、STRIDE 威胁建模及 gosec 静态扫描。",
    "descriptionEn": "Covers Golang security practices and vulnerability prevention, including injection defense, cryptography, SSRF, secrets management, threat modeling, and gosec SAST.",
    "keywords": [
      "Go安全",
      "漏洞防护",
      "gosec",
      "golang security"
    ]
  },
  {
    "id": "flutter/agent-plugins/flutter-fix-layout-issues",
    "skillId": "flutter-fix-layout-issues",
    "name": "flutter-fix-layout-issues",
    "source": "flutter/agent-plugins",
    "commit": "ff6d472ee66dbed566c4500edee460c94fde0a02",
    "path": "skills/flutter-fix-layout-issues",
    "official": true,
    "category": "developer-tools",
    "installs": 46156,
    "descriptionZh": "借助 Dart 和 Flutter MCP 工具诊断并修复 RenderFlex 溢出与无界约束等 Flutter 布局报错。",
    "descriptionEn": "Diagnoses and resolves Flutter layout errors such as RenderFlex overflows and unbounded viewport constraints using Dart and Flutter MCP tools.",
    "keywords": [
      "Flutter布局",
      "RenderFlex溢出",
      "约束错误",
      "layout fix"
    ]
  },
  {
    "id": "samber/cc-skills-golang/golang-concurrency",
    "skillId": "golang-concurrency",
    "name": "golang-concurrency",
    "source": "samber/cc-skills-golang",
    "commit": "545e9d9aaf00df6a5ac8ff6c7bb3f977a6621bbf",
    "path": "skills/golang-concurrency",
    "official": false,
    "category": "developer-tools",
    "installs": 45858,
    "descriptionZh": "指导 Go 并发模型设计，覆盖 goroutine 生命周期管理、channel 方向、互斥锁、errgroup、singleflight 及扇出扇入流水线。",
    "descriptionEn": "Guides Go concurrency design across goroutine lifecycles, channel ownership, sync primitives, errgroup, singleflight, worker pools, and fan-out/fan-in pipelines.",
    "keywords": [
      "Go并发",
      "goroutine",
      "channel",
      "errgroup"
    ]
  },
  {
    "id": "shadcn-ui/ui/migrate-radix-to-base",
    "skillId": "migrate-radix-to-base",
    "name": "migrate-radix-to-base",
    "source": "shadcn-ui/ui",
    "commit": "c666d3cf934de461faf5ebfb24717cf06ab3bbd5",
    "path": "skills/migrate-radix-to-base",
    "official": false,
    "category": "ui-experience",
    "installs": 45799,
    "descriptionZh": "将 React 及 shadcn 项目中的 Radix UI 组件与封装渐进迁移至 @base-ui/react，并在每一步保持项目可构建。",
    "descriptionEn": "Migrates React and shadcn components from Radix UI primitives to @base-ui/react while keeping the project buildable at every step.",
    "keywords": [
      "Radix迁移",
      "Base UI",
      "shadcn",
      "组件重构"
    ]
  },
  {
    "id": "jakubkrehel/skills/better-interface",
    "skillId": "better-interface",
    "name": "better-interface",
    "source": "jakubkrehel/skills",
    "commit": "6d2a28b2c2fe56c853c4c5be6eebaac669a1e663",
    "path": "skills/better-interface",
    "official": false,
    "category": "ui-experience",
    "installs": 45740,
    "descriptionZh": "协同无障碍、布局、文案、排版、色彩与动效等专项审查技能，对界面流程输出一份按优先级排序的综合评估报告。",
    "descriptionEn": "Orchestrates cross-discipline interface reviews across accessibility, layout, copy, typography, color, and motion into one ranked report.",
    "keywords": [
      "界面评审",
      "UI审查",
      "设计走查",
      "interface review"
    ]
  },
  {
    "id": "samber/cc-skills-golang/golang-design-patterns",
    "skillId": "golang-design-patterns",
    "name": "golang-design-patterns",
    "source": "samber/cc-skills-golang",
    "commit": "545e9d9aaf00df6a5ac8ff6c7bb3f977a6621bbf",
    "path": "skills/golang-design-patterns",
    "official": false,
    "category": "developer-tools",
    "installs": 45738,
    "descriptionZh": "梳理地道 Go 设计模式与架构风格，包括函数式选项、构造函数、优雅停机、超时重试、迭代器与整洁/六边形架构。",
    "descriptionEn": "Details idiomatic Go design patterns including functional options, constructors, graceful shutdown, resilience, iterators, and clean or hexagonal architectures.",
    "keywords": [
      "Go设计模式",
      "函数式选项",
      "优雅停机",
      "design patterns"
    ]
  },
  {
    "id": "limrun-inc/skills/limrun-maestro-testing",
    "skillId": "limrun-maestro-testing",
    "name": "limrun-maestro-testing",
    "source": "limrun-inc/skills",
    "commit": "9eb6e74e8cb872ad2293919c3af9ea6d4db20e95",
    "path": "plugins/limrun/skills/limrun-maestro-testing",
    "official": false,
    "category": "developer-tools",
    "installs": 45720,
    "descriptionZh": "在任意环境下通过 lim ios maestro 在 Limrun 云端 iOS 模拟器上编写、运行与调试 Maestro YAML UI 测试流。",
    "descriptionEn": "Runs, authors, and debugs Maestro YAML UI test flows on Limrun cloud iOS simulators from any OS or container via `lim ios maestro`.",
    "keywords": [
      "Maestro",
      "iOS UI测试",
      "云端模拟器",
      "Limrun"
    ]
  },
  {
    "id": "samber/cc-skills-golang/golang-performance",
    "skillId": "golang-performance",
    "name": "golang-performance",
    "source": "samber/cc-skills-golang",
    "commit": "545e9d9aaf00df6a5ac8ff6c7bb3f977a6621bbf",
    "path": "skills/golang-performance",
    "official": false,
    "category": "developer-tools",
    "installs": 45589,
    "descriptionZh": "针对性能剖析识别的瓶颈提供 Go 优化方案，涵盖减少内存分配、GC 调优、对象池化、缓存与热路径优化。",
    "descriptionEn": "Provides targeted Go performance optimization patterns for allocation reduction, CPU efficiency, GC tuning, object pooling, caching, and hot paths.",
    "keywords": [
      "Go性能优化",
      "GC调优",
      "内存分配",
      "hot path"
    ]
  },
  {
    "id": "jakubkrehel/skills/better-accessibility",
    "skillId": "better-accessibility",
    "name": "better-accessibility",
    "source": "jakubkrehel/skills",
    "commit": "6d2a28b2c2fe56c853c4c5be6eebaac669a1e663",
    "path": "skills/better-accessibility",
    "official": false,
    "category": "ui-experience",
    "installs": 45451,
    "descriptionZh": "对照 WCAG 2.2 标准检查并修复键盘焦点、ARIA 语义、表单可访问名称、屏幕阅读器播报以及缩放与动效问题。",
    "descriptionEn": "Audits and fixes keyboard focus, ARIA semantics, accessible names, forms, screen-reader announcements, motion, and zoom against WCAG 2.2.",
    "keywords": [
      "无障碍",
      "WCAG 2.2",
      "ARIA",
      "accessibility"
    ]
  },
  {
    "id": "flutter/agent-plugins/flutter-add-widget-test",
    "skillId": "flutter-add-widget-test",
    "name": "flutter-add-widget-test",
    "source": "flutter/agent-plugins",
    "commit": "ff6d472ee66dbed566c4500edee460c94fde0a02",
    "path": "skills/flutter-add-widget-test",
    "official": true,
    "category": "developer-tools",
    "installs": 45354,
    "descriptionZh": "使用 WidgetTester 编写 Flutter 组件级测试，验证界面数据渲染及点击、滚动、输入等用户交互响应。",
    "descriptionEn": "Implements component-level Flutter tests with WidgetTester to verify widget rendering and user interactions like tapping, scrolling, and text entry.",
    "keywords": [
      "WidgetTester",
      "Flutter测试",
      "组件测试",
      "widget test"
    ]
  },
  {
    "id": "expo/skills/expo-native-ui",
    "skillId": "expo-native-ui",
    "name": "expo-native-ui",
    "source": "expo/skills",
    "commit": "d7589dd9875ad491421babcd1cc530a330cee9d4",
    "path": "plugins/expo/skills/expo-native-ui",
    "official": true,
    "category": "ui-experience",
    "installs": 44864,
    "descriptionZh": "遵循 Apple HIG 与原生控件规范构建 Expo 界面，涵盖语义化色彩、SF Symbols、渐变、媒体与响应式布局。",
    "descriptionEn": "Guides building native-feeling Expo screens using Apple HIG styling, semantic colors, native controls, SF Symbols, media, and responsive layouts.",
    "keywords": [
      "Expo UI",
      "Apple HIG",
      "SF Symbols",
      "原生界面"
    ]
  },
  {
    "id": "samber/cc-skills-golang/golang-context",
    "skillId": "golang-context",
    "name": "golang-context",
    "source": "samber/cc-skills-golang",
    "commit": "545e9d9aaf00df6a5ac8ff6c7bb3f977a6621bbf",
    "path": "skills/golang-context",
    "official": false,
    "category": "developer-tools",
    "installs": 44773,
    "descriptionZh": "规范 Go 中 context.Context 的跨层传递、取消信号、超时截止、请求级传值及 context.WithoutCancel 的正确使用。",
    "descriptionEn": "Covers idiomatic context.Context propagation, cancellation, timeouts, request-scoped values, and context.WithoutCancel in Golang applications.",
    "keywords": [
      "context.Context",
      "Go超时控制",
      "上下文传递",
      "golang context"
    ]
  },
  {
    "id": "wheresryan22/anatomy/anatomy",
    "skillId": "anatomy",
    "name": "anatomy",
    "source": "wheresryan22/anatomy",
    "commit": "1482e8469b0a9e0d8cc18ea2740a01423d29ae80",
    "path": "",
    "official": false,
    "category": "media-vision",
    "installs": 44771,
    "descriptionZh": "绘制高精度交互式等距 SVG 剖面图解，将技术概念具象为带四阶明暗、精准遮挡与实时读数的物理器械插画。",
    "descriptionEn": "Creates detailed interactive isometric SVG technical figures with four-tone shading, painter's order, live readouts, and eased motion.",
    "keywords": [
      "等距SVG",
      "技术图解",
      "交互插画",
      "isometric SVG"
    ]
  },
  {
    "id": "expo/skills/eas-update-insights",
    "skillId": "eas-update-insights",
    "name": "eas-update-insights",
    "source": "expo/skills",
    "commit": "d7589dd9875ad491421babcd1cc530a330cee9d4",
    "path": "plugins/expo/skills/eas-update-insights",
    "official": true,
    "category": "developer-tools",
    "installs": 44718,
    "descriptionZh": "查询已发布 EAS Update 的崩溃率、安装启动量、包体积及各渠道内置包与 OTA 用户分布，支持在 CI 中门禁校验。",
    "descriptionEn": "Inspects published EAS Update health metrics—crash rates, installs, payload size, and embedded vs. OTA channel splits—for rollout checks and CI gating.",
    "keywords": [
      "EAS Update",
      "OTA热更新",
      "崩溃率监控",
      "Expo发布"
    ]
  },
  {
    "id": "limrun-inc/skills/limrun-gradle",
    "skillId": "limrun-gradle",
    "name": "limrun-gradle",
    "source": "limrun-inc/skills",
    "commit": "9eb6e74e8cb872ad2293919c3af9ea6d4db20e95",
    "path": "plugins/limrun/skills/limrun-gradle",
    "official": false,
    "category": "developer-tools",
    "installs": 44588,
    "descriptionZh": "通过 lim gradle build 在远程 Gradle 沙箱构建与签名 Android APK/AAB，支持磁盘快照复用缓存与私有隧道。",
    "descriptionEn": "Builds and signs Android APKs/AABs on remote Limrun Gradle sandboxes with cache snapshots, build logs, and private tunnels via `lim gradle build`.",
    "keywords": [
      "远程Gradle",
      "Android打包",
      "APK签名",
      "limrun"
    ]
  },
  {
    "id": "samber/cc-skills-golang/golang-database",
    "skillId": "golang-database",
    "name": "golang-database",
    "source": "samber/cc-skills-golang",
    "commit": "545e9d9aaf00df6a5ac8ff6c7bb3f977a6621bbf",
    "path": "skills/golang-database",
    "official": false,
    "category": "developer-tools",
    "installs": 44543,
    "descriptionZh": "提供 Go 数据库访问实战规范，涉及参数化查询、NULL 处理、事务隔离级别、连接池、批处理及 sqlx/pgx 用法。",
    "descriptionEn": "Guides Go database access across parameterized queries, transactions, isolation levels, connection pooling, batching, and database/sql, sqlx, or pgx.",
    "keywords": [
      "Go数据库",
      "pgx",
      "sqlx",
      "事务与连接池"
    ]
  },
  {
    "id": "shadcn/improve/improve",
    "skillId": "improve",
    "name": "improve",
    "source": "shadcn/improve",
    "commit": "cac56e1ebd3c279aa9153616cfeac7b174ab90f9",
    "path": "skills/improve",
    "official": false,
    "category": "agents-workflows",
    "installs": 44435,
    "descriptionZh": "以只读方式全面调研代码库，识别缺陷、安全隐患与技术债，并输出可直接交由其他 Agent 执行的分步改造计划。",
    "descriptionEn": "Audits any codebase in read-only mode to uncover bugs, tech debt, and roadmap opportunities, producing self-contained handoff plans for other agents.",
    "keywords": [
      "代码库审计",
      "任务交接",
      "规划Agent",
      "codebase audit"
    ]
  },
  {
    "id": "samber/cc-skills-golang/golang-naming",
    "skillId": "golang-naming",
    "name": "golang-naming",
    "source": "samber/cc-skills-golang",
    "commit": "545e9d9aaf00df6a5ac8ff6c7bb3f977a6621bbf",
    "path": "skills/golang-naming",
    "official": false,
    "category": "developer-tools",
    "installs": 44388,
    "descriptionZh": "规范 Go 包名、构造函数、接口、枚举 iota、错误变量及测试函数的命名约定，避免常见反模式。",
    "descriptionEn": "Defines Go naming conventions for packages, constructors, interfaces, iota enums, error values, getters, acronyms, and test functions.",
    "keywords": [
      "Go命名规范",
      "代码风格",
      "iota枚举",
      "golang naming"
    ]
  },
  {
    "id": "jakubkrehel/skills/better-writing",
    "skillId": "better-writing",
    "name": "better-writing",
    "source": "jakubkrehel/skills",
    "commit": "6d2a28b2c2fe56c853c4c5be6eebaac669a1e663",
    "path": "skills/better-writing",
    "official": false,
    "category": "ui-experience",
    "installs": 43993,
    "descriptionZh": "撰写并审查按钮标签、报错提示、空状态与确认文案等界面微文案，确保语气贴合产品并清晰指引下一步操作。",
    "descriptionEn": "Writes and reviews product interface copy—labels, errors, empty states, and confirmations—to match brand voice and guide next actions.",
    "keywords": [
      "UX文案",
      "微文案",
      "错误提示",
      "interface copy"
    ]
  },
  {
    "id": "antfu/skills/vite",
    "skillId": "vite",
    "name": "vite",
    "source": "antfu/skills",
    "commit": "891e3274dce6202665d6ad8bf5c5e629c102f31f",
    "path": "skills/vite",
    "official": false,
    "category": "developer-tools",
    "installs": 43889,
    "descriptionZh": "覆盖 Vite 构建配置、插件开发 API、SSR 服务端渲染以及基于 Rolldown 和 Oxc 的 Vite 8 迁移实践。",
    "descriptionEn": "Covers Vite configuration, plugin APIs, SSR setup, and migrating to Vite 8 powered by Rolldown and Oxc.",
    "keywords": [
      "Vite",
      "Rolldown",
      "vite.config",
      "前端构建"
    ]
  },
  {
    "id": "humanlayer/skills/show-me",
    "skillId": "show-me",
    "name": "show-me",
    "source": "humanlayer/skills",
    "commit": "4d69d20f6e9b57b4fcf0d501ccfb1be961f0f329",
    "path": "plugins/show-me/skills/show-me",
    "official": false,
    "category": "media-vision",
    "installs": 43813,
    "descriptionZh": "用精简伪代码草图、结构图或聚焦的 HTML 可视化产物，帮助用户直观理解当前讨论的逻辑与技术概念。",
    "descriptionEn": "Explains technical topics visually using concise diagrams, code-shape sketches, and focused HTML artifacts with minimal prose.",
    "keywords": [
      "可视化讲解",
      "HTML草图",
      "结构图",
      "visual explain"
    ]
  },
  {
    "id": "flutter/agent-plugins/flutter-add-integration-test",
    "skillId": "flutter-add-integration-test",
    "name": "flutter-add-integration-test",
    "source": "flutter/agent-plugins",
    "commit": "ff6d472ee66dbed566c4500edee460c94fde0a02",
    "path": "skills/flutter-add-integration-test",
    "official": true,
    "category": "developer-tools",
    "installs": 43786,
    "descriptionZh": "配置 Flutter Driver 并将 MCP 交互探索操作转化为基于 integration_test 包的持久化端到端集成测试。",
    "descriptionEn": "Configures Flutter Driver and converts MCP UI interactions into permanent integration tests using the `integration_test` package.",
    "keywords": [
      "Flutter集成测试",
      "integration_test",
      "Flutter Driver",
      "E2E测试"
    ]
  },
  {
    "id": "limrun-inc/skills/limrun-android-emulator",
    "skillId": "limrun-android-emulator",
    "name": "limrun-android-emulator",
    "source": "limrun-inc/skills",
    "commit": "9eb6e74e8cb872ad2293919c3af9ea6d4db20e95",
    "path": "plugins/limrun/skills/limrun-android-emulator",
    "official": false,
    "category": "developer-tools",
    "installs": 43351,
    "descriptionZh": "操控 Limrun 云端 Android 模拟器，支持安装 APK、UI 树读取、点击录屏、HAR 抓包、弱网模拟及远程 adb 调试。",
    "descriptionEn": "Controls Limrun cloud Android emulators for APK installation, UI tree inspection, screenshots, HAR traffic capture, network shaping, and remote adb.",
    "keywords": [
      "云端Android模拟器",
      "HAR抓包",
      "adb调试",
      "Limrun"
    ]
  },
  {
    "id": "flutter/agent-plugins/flutter-setup-declarative-routing",
    "skillId": "flutter-setup-declarative-routing",
    "name": "flutter-setup-declarative-routing",
    "source": "flutter/agent-plugins",
    "commit": "ff6d472ee66dbed566c4500edee460c94fde0a02",
    "path": "skills/flutter-setup-declarative-routing",
    "official": true,
    "category": "developer-tools",
    "installs": 43165,
    "descriptionZh": "使用 go_router 配置 Flutter 的 MaterialApp.router 声明式路由，支持 Web 历史栈与移动端深度链接。",
    "descriptionEn": "Sets up declarative URL-based routing in Flutter via `MaterialApp.router` and `go_router` for deep linking and browser history.",
    "keywords": [
      "go_router",
      "Flutter路由",
      "深度链接",
      "MaterialApp.router"
    ]
  },
  {
    "id": "flutter/agent-plugins/flutter-implement-json-serialization",
    "skillId": "flutter-implement-json-serialization",
    "name": "flutter-implement-json-serialization",
    "source": "flutter/agent-plugins",
    "commit": "ff6d472ee66dbed566c4500edee460c94fde0a02",
    "path": "skills/flutter-implement-json-serialization",
    "official": true,
    "category": "developer-tools",
    "installs": 43128,
    "descriptionZh": "基于 dart:convert 为 Flutter 数据模型手动编写类型安全的 fromJson 与 toJson 序列化方法。",
    "descriptionEn": "Builds Flutter model classes with manual `fromJson` and `toJson` serialization methods using `dart:convert`.",
    "keywords": [
      "Flutter JSON",
      "fromJson",
      "dart:convert",
      "数据模型"
    ]
  },
  {
    "id": "wshobson/agents/python-testing-patterns",
    "skillId": "python-testing-patterns",
    "name": "python-testing-patterns",
    "source": "wshobson/agents",
    "commit": "9d52e668604840a521880eca430e4a6f1cf7b0e3",
    "path": "plugins/python-development/skills/python-testing-patterns",
    "official": false,
    "category": "developer-tools",
    "installs": 43005,
    "descriptionZh": "提供基于 pytest 的 Python 测试策略，涵盖 fixture 设计、mock 隔离、参数化用例及测试驱动开发流程。",
    "descriptionEn": "Implements Python testing strategies with pytest, fixtures, mocking, parameterization, and test-driven development workflows.",
    "keywords": [
      "pytest",
      "Python测试",
      "Mock",
      "TDD"
    ]
  },
  {
    "id": "addyosmani/web-quality-skills/web-quality-audit",
    "skillId": "web-quality-audit",
    "name": "web-quality-audit",
    "source": "addyosmani/web-quality-skills",
    "commit": "afa8da942115f2961fdbfa80807ea0b232ff6c00",
    "path": "skills/web-quality-audit",
    "official": false,
    "category": "web-browser",
    "installs": 42832,
    "descriptionZh": "结合实时浏览器证据与源码检查执行网页质量审计，全面评估性能、无障碍、SEO、最佳实践及 Agent 可浏览性。",
    "descriptionEn": "Runs an evidence-led web quality audit combining live browser inspection and source review across performance, accessibility, SEO, and agentic browsing.",
    "keywords": [
      "网页质量审计",
      "Lighthouse",
      "SEO检查",
      "web audit"
    ]
  },
  {
    "id": "expo/skills/expo-ui",
    "skillId": "expo-ui",
    "name": "expo-ui",
    "source": "expo/skills",
    "commit": "d7589dd9875ad491421babcd1cc530a330cee9d4",
    "path": "plugins/expo/skills/expo-ui",
    "official": true,
    "category": "ui-experience",
    "installs": 42768,
    "descriptionZh": "使用 @expo/ui 构建基于 SwiftUI 与 Jetpack Compose 的跨端原生组件，覆盖弹窗、选择器、开关与分组表单。",
    "descriptionEn": "Builds native SwiftUI and Jetpack Compose UI in Expo via `@expo/ui` for bottom sheets, pickers, sliders, toggles, and grouped lists.",
    "keywords": [
      "@expo/ui",
      "SwiftUI",
      "Jetpack Compose",
      "Expo原生组件"
    ]
  },
  {
    "id": "tavily-ai/skills/tavily-search",
    "skillId": "tavily-search",
    "name": "tavily-search",
    "source": "tavily-ai/skills",
    "commit": "7805c202e844e1542d54a2458dbcec8e08245eef",
    "path": "skills/core/tavily-search",
    "official": true,
    "category": "web-browser",
    "installs": 42322,
    "descriptionZh": "调用 Tavily 搜索、网页正文提取、站点地图发现与多页爬取能力，检索最新网络事实并核验在线信息来源。",
    "descriptionEn": "Uses Tavily search, extract, map, and crawl tools to query live web information, verify facts, and collect content from websites.",
    "keywords": [
      "Tavily",
      "联网搜索",
      "网页抓取",
      "web search"
    ]
  },
  {
    "id": "flutter/agent-plugins/flutter-setup-localization",
    "skillId": "flutter-setup-localization",
    "name": "flutter-setup-localization",
    "source": "flutter/agent-plugins",
    "commit": "ff6d472ee66dbed566c4500edee460c94fde0a02",
    "path": "skills/flutter-setup-localization",
    "official": true,
    "category": "developer-tools",
    "installs": 42022,
    "descriptionZh": "为 Flutter 项目引入 flutter_localizations 与 intl 依赖，配置 pubspec.yaml 与 l10n.yaml 以启用代码生成国际化。",
    "descriptionEn": "Initializes Flutter internationalization by adding `flutter_localizations` and `intl`, enabling code generation in `pubspec.yaml`, and configuring `l10n.yaml`.",
    "keywords": [
      "Flutter国际化",
      "l10n.yaml",
      "intl",
      "多语言支持"
    ]
  },
  {
    "id": "flutter/agent-plugins/flutter-add-widget-preview",
    "skillId": "flutter-add-widget-preview",
    "name": "flutter-add-widget-preview",
    "source": "flutter/agent-plugins",
    "commit": "ff6d472ee66dbed566c4500edee460c94fde0a02",
    "path": "skills/flutter-add-widget-preview",
    "official": true,
    "category": "developer-tools",
    "installs": 42019,
    "descriptionZh": "利用 previews.dart 系统为新建或更新的 Flutter UI 组件添加交互式预览，辅助设计一致性检查。",
    "descriptionEn": "Adds interactive Flutter widget previews via the `previews.dart` system to inspect UI components and maintain design consistency.",
    "keywords": [
      "Flutter预览",
      "previews.dart",
      "Widget预览",
      "UI调试"
    ]
  },
  {
    "id": "cathrynlavery/diagram-design/diagram-design",
    "skillId": "diagram-design",
    "name": "diagram-design",
    "source": "cathrynlavery/diagram-design",
    "commit": "6b8ce869315da52c66f9b396fdaeeb0792281949",
    "path": "skills/diagram-design",
    "official": false,
    "category": "media-vision",
    "installs": 41959,
    "descriptionZh": "将架构图、时序图、甘特图、桑基图及 Wardley 地图等数十类图表渲染为 HTML/SVG/PNG，并支持导入 Mermaid 与 Draw.io。",
    "descriptionEn": "Creates dozens of branded architecture, process, data, and strategic diagrams as HTML/SVG/PNG with Draw.io, Mermaid, Excalidraw, and PlantUML import.",
    "keywords": [
      "架构图设计",
      "SVG图表",
      "Mermaid导入",
      "diagram design"
    ]
  },
  {
    "id": "uxpilot-ai/user-interview-skill/user-interview-guide",
    "skillId": "user-interview-guide",
    "name": "user-interview-guide",
    "source": "uxpilot-ai/user-interview-skill",
    "commit": "7f550e1019bf35375cfa7ff704e35481d4e0268e",
    "path": "skills/user-interview-guide",
    "official": false,
    "category": "knowledge-research",
    "installs": 41320,
    "descriptionZh": "将调研目标转化为中立的一对一用户访谈提纲与追问脚本，识别引导性或空泛问题，适用于需求发现与流失分析。",
    "descriptionEn": "Crafts and refines 1:1 user interview guides and moderator scripts with neutral questions and probes for discovery, churn, and concept testing.",
    "keywords": [
      "用户访谈",
      "访谈提纲",
      "UX调研",
      "user interview"
    ]
  },
  {
    "id": "flutter/agent-plugins/flutter-use-http-package",
    "skillId": "flutter-use-http-package",
    "name": "flutter-use-http-package",
    "source": "flutter/agent-plugins",
    "commit": "ff6d472ee66dbed566c4500edee460c94fde0a02",
    "path": "skills/flutter-use-http-package",
    "official": true,
    "category": "developer-tools",
    "installs": 41114,
    "descriptionZh": "使用 Flutter 官方 http 包发起 GET/POST/PUT/DELETE 请求，处理响应状态、权限配置及后台 JSON 解析。",
    "descriptionEn": "Executes REST API requests in Flutter using the `http` package, covering permissions, response handling, and background parsing.",
    "keywords": [
      "Flutter网络请求",
      "http包",
      "REST API",
      "接口调用"
    ]
  },
  {
    "id": "twostraws/swiftui-agent-skill/swiftui-pro",
    "skillId": "swiftui-pro",
    "name": "swiftui-pro",
    "source": "twostraws/swiftui-agent-skill",
    "commit": "f2920b63995263f57b3e198674e89a602efba6d2",
    "path": "swiftui-pro",
    "official": false,
    "category": "ui-experience",
    "installs": 41103,
    "descriptionZh": "从现代 API 用法、可维护性与渲染性能角度全面审查 SwiftUI 代码，精准指出弃用 API 与真实缺陷。",
    "descriptionEn": "Reviews SwiftUI code for modern API adoption, correctness, maintainability, and performance without nitpicking.",
    "keywords": [
      "SwiftUI审查",
      "Apple开发",
      "现代API",
      "swiftui-pro"
    ]
  },
  {
    "id": "pexoai/pexo-skills/pexo-agent",
    "skillId": "pexo-agent",
    "name": "pexo-agent",
    "source": "pexoai/pexo-skills",
    "commit": "d882791c42530289ef4b7745b099ce4764deac5c",
    "path": "skills/pexo-agent",
    "official": false,
    "category": "media-vision",
    "installs": 40778,
    "descriptionZh": "对接 Pexo API 自动调度 Seedance 2、Kling 3.0 等十余种视频模型，从文本、图片或音频生成带配乐与口型同步的多镜头视频。",
    "descriptionEn": "Produces multi-shot AI videos with music and lip sync from text, images, URLs, or audio via Pexo's API across Seedance 2, Kling 3.0, and more.",
    "keywords": [
      "AI视频生成",
      "多镜头",
      "Pexo",
      "video generation"
    ]
  },
  {
    "id": "wshobson/agents/brand-landingpage",
    "skillId": "brand-landingpage",
    "name": "brand-landingpage",
    "source": "wshobson/agents",
    "commit": "9d52e668604840a521880eca430e4a6f1cf7b0e3",
    "path": "plugins/brand-landingpage/skills/brand-landingpage",
    "official": false,
    "category": "ui-experience",
    "installs": 40469,
    "descriptionZh": "通过品牌视觉访谈确定配色、字体与图形语言，并借助 Stitch 生成及迭代可直接部署的品牌营销落地页 HTML。",
    "descriptionEn": "Runs a brand-identity interview for colors, typography, and shape language, then generates and iterates deployment-ready landing pages via Stitch.",
    "keywords": [
      "品牌落地页",
      "Stitch",
      "营销页面",
      "landing page"
    ]
  },
  {
    "id": "better-auth/skills/organization-best-practices",
    "skillId": "organization-best-practices",
    "name": "organization-best-practices",
    "source": "better-auth/skills",
    "commit": "20c9e88a5c007461a703f1c213572b073196113e",
    "path": "better-auth/organization",
    "official": true,
    "category": "developer-tools",
    "installs": 39994,
    "descriptionZh": "基于 Better Auth 的 organization 插件配置多租户组织架构，实现成员邀请、团队划分、自定义角色及 RBAC 权限控制。",
    "descriptionEn": "Implements multi-tenant organizations, member invitations, teams, custom roles, and RBAC using Better Auth's organization plugin.",
    "keywords": [
      "Better Auth",
      "多租户",
      "RBAC权限",
      "organization"
    ]
  },
  {
    "id": "addyosmani/web-quality-skills/core-web-vitals",
    "skillId": "core-web-vitals",
    "name": "core-web-vitals",
    "source": "addyosmani/web-quality-skills",
    "commit": "afa8da942115f2961fdbfa80807ea0b232ff6c00",
    "path": "skills/core-web-vitals",
    "official": false,
    "category": "web-browser",
    "installs": 39721,
    "descriptionZh": "结合现场数据与浏览器性能追踪，针对性优化 LCP、INP 和 CLS 三项核心网页指标以消除卡顿与布局偏移。",
    "descriptionEn": "Optimizes Core Web Vitals (LCP, INP, CLS) using field data and browser traces to fix slow loads, input lag, and layout shifts.",
    "keywords": [
      "Core Web Vitals",
      "LCP优化",
      "CLS",
      "网页性能"
    ]
  },
  {
    "id": "cloudai-x/threejs-skills/threejs-animation",
    "skillId": "threejs-animation",
    "name": "threejs-animation",
    "source": "cloudai-x/threejs-skills",
    "commit": "0e181866f095b5f06d005133876e926515390d95",
    "path": "skills/threejs-animation",
    "official": false,
    "category": "media-vision",
    "installs": 39574,
    "descriptionZh": "面向 Three.js r186 讲解关键帧、骨骼、变形目标与程序化动画及动作融合，同时覆盖 WebGL 与 WebGPU/TSL。",
    "descriptionEn": "Guides Three.js keyframe, skeletal, morph-target, and procedural animations plus clip blending across WebGL, WebGPU, and TSL.",
    "keywords": [
      "Three.js动画",
      "骨骼动画",
      "WebGPU",
      "glTF"
    ]
  },
  {
    "id": "ayghri/i-have-adhd/i-have-adhd",
    "skillId": "i-have-adhd",
    "name": "i-have-adhd",
    "source": "ayghri/i-have-adhd",
    "commit": "a4335cffce3664fbbd2731f6f7f376972641a3d8",
    "path": ".cursor/skills/i-have-adhd",
    "official": false,
    "category": "agents-workflows",
    "installs": 39556,
    "descriptionZh": "将 Agent 输出重塑为适合 ADHD 阅读者的格式：优先给出下一步行动、编号拆解步骤、跨轮重述状态并提供耗时预估。",
    "descriptionEn": "Shapes agent responses for ADHD readers by leading with the next action, numbering steps, restating state, curbing tangents, and estimating time.",
    "keywords": [
      "ADHD输出模式",
      "任务拆解",
      "防走神",
      "productivity"
    ]
  },
  {
    "id": "wshobson/agents/python-performance-optimization",
    "skillId": "python-performance-optimization",
    "name": "python-performance-optimization",
    "source": "wshobson/agents",
    "commit": "9d52e668604840a521880eca430e4a6f1cf7b0e3",
    "path": "plugins/python-development/skills/python-performance-optimization",
    "official": false,
    "category": "developer-tools",
    "installs": 39168,
    "descriptionZh": "使用 cProfile 与内存分析工具定位 Python 性能瓶颈，从 CPU 开销、内存占用和算法实现层面优化代码效率。",
    "descriptionEn": "Profiles and optimizes slow Python code using cProfile, memory profilers, and CPU or memory efficiency best practices.",
    "keywords": [
      "Python性能优化",
      "cProfile",
      "内存分析",
      "profiling"
    ]
  },
  {
    "id": "expo/skills/expo-data-fetching",
    "skillId": "expo-data-fetching",
    "name": "expo-data-fetching",
    "source": "expo/skills",
    "commit": "d7589dd9875ad491421babcd1cc530a330cee9d4",
    "path": "plugins/expo/skills/expo-data-fetching",
    "official": true,
    "category": "developer-tools",
    "installs": 38859,
    "descriptionZh": "指导 Expo 应用中的网络请求与数据获取，覆盖 fetch、React Query、SWR、鉴权请求、离线缓存及 Expo Router Loader。",
    "descriptionEn": "Implements and debugs Expo data fetching across fetch, React Query, SWR, authenticated requests, caching, offline support, and `useLoaderData`.",
    "keywords": [
      "Expo数据请求",
      "React Query",
      "离线缓存",
      "data fetching"
    ]
  },
  {
    "id": "expo/skills/expo-router",
    "skillId": "expo-router",
    "name": "expo-router",
    "source": "expo/skills",
    "commit": "d7589dd9875ad491421babcd1cc530a330cee9d4",
    "path": "plugins/expo/skills/expo-router",
    "official": true,
    "category": "developer-tools",
    "installs": 38825,
    "descriptionZh": "规范 Expo Router 文件路由、动态分组、原生 Stack/NativeTabs、模态表单弹窗及顶部搜索栏导航配置。",
    "descriptionEn": "Covers Expo Router file-based routing, dynamic routes, native Stack and NativeTabs, modals, form sheets, and header search bars.",
    "keywords": [
      "Expo Router",
      "文件路由",
      "原生导航",
      "NativeTabs"
    ]
  },
  {
    "id": "anysearch-ai/anysearch-skill/anysearch",
    "skillId": "anysearch",
    "name": "anysearch",
    "source": "anysearch-ai/anysearch-skill",
    "commit": "90fc1b192892ce90af86ba1b88b13e931794af6c",
    "path": "",
    "official": false,
    "category": "web-browser",
    "installs": 38823,
    "descriptionZh": "接入 AnySearch 实时搜索引擎，支持全网检索、垂直领域搜索、并发批量查询以及指定 URL 正文内容提取。",
    "descriptionEn": "Provides real-time web search, vertical domain search, parallel batch querying, and URL content extraction via AnySearch.",
    "keywords": [
      "AnySearch",
      "实时搜索",
      "批量检索",
      "URL提取"
    ]
  },
  {
    "id": "expo/skills/expo-upgrade",
    "skillId": "expo-upgrade",
    "name": "expo-upgrade",
    "source": "expo/skills",
    "commit": "d7589dd9875ad491421babcd1cc530a330cee9d4",
    "path": "plugins/expo/skills/expo-upgrade",
    "official": true,
    "category": "developer-tools",
    "installs": 38679,
    "descriptionZh": "提供 Expo SDK 跨版本升级指南与依赖冲突修复方案，涵盖 React 19、新架构与 React Compiler 迁移细节。",
    "descriptionEn": "Guides Expo SDK version upgrades and dependency fixes, including React 19, New Architecture, React Compiler, and native tabs migrations.",
    "keywords": [
      "Expo升级",
      "SDK迁移",
      "React 19",
      "依赖修复"
    ]
  },
  {
    "id": "clerk/skills/clerk-cli",
    "skillId": "clerk-cli",
    "name": "clerk-cli",
    "source": "clerk/skills",
    "commit": "9ba9d98bccce7ad4729e144dd6ca79274eb7db13",
    "path": "skills/clerk-cli",
    "official": true,
    "category": "developer-tools",
    "installs": 38633,
    "descriptionZh": "通过 clerk 命令行工具管理认证实例、用户与组织会话、用户模拟登录、本地 Webhook 测试及安全审计日志。",
    "descriptionEn": "Operates the `clerk` CLI for authentication, user and org management, impersonation, local webhook testing, security audits, and Clerk API calls.",
    "keywords": [
      "Clerk CLI",
      "身份认证",
      "Webhook测试",
      "用户管理"
    ]
  },
  {
    "id": "better-auth/skills/two-factor-authentication-best-practices",
    "skillId": "two-factor-authentication-best-practices",
    "name": "two-factor-authentication-best-practices",
    "source": "better-auth/skills",
    "commit": "20c9e88a5c007461a703f1c213572b073196113e",
    "path": "better-auth/twoFactor",
    "official": true,
    "category": "developer-tools",
    "installs": 38367,
    "descriptionZh": "使用 Better Auth 的 twoFactor 插件配置 TOTP 身份验证器、短信/邮件验证码、备用恢复码及受信任设备免密逻辑。",
    "descriptionEn": "Configures TOTP authenticator apps, email/SMS OTPs, backup codes, and trusted devices with Better Auth's `twoFactor` plugin.",
    "keywords": [
      "双因素认证",
      "2FA",
      "TOTP",
      "Better Auth"
    ]
  },
  {
    "id": "avdlee/swiftui-agent-skill/swiftui-expert-skill",
    "skillId": "swiftui-expert-skill",
    "name": "swiftui-expert-skill",
    "source": "avdlee/swiftui-agent-skill",
    "commit": "62bd760f005093d1e2e4de5db156e456a5f96400",
    "path": "skills/swiftui-expert-skill",
    "official": false,
    "category": "ui-experience",
    "installs": 38072,
    "descriptionZh": "深度指导 iOS/macOS SwiftUI 架构与重构，涵盖 @Observable 状态流、Liquid Glass、折叠屏双栏布局及 Instruments 追踪。",
    "descriptionEn": "Guides SwiftUI engineering for iOS and macOS across `@Observable` data flow, Liquid Glass, foldable layouts, API migration, and Instruments tracing.",
    "keywords": [
      "SwiftUI专家",
      "@Observable",
      "Liquid Glass",
      "iOS布局"
    ]
  },
  {
    "id": "antfu/skills/vue",
    "skillId": "vue",
    "name": "vue",
    "source": "antfu/skills",
    "commit": "891e3274dce6202665d6ad8bf5c5e629c102f31f",
    "path": "skills/vue",
    "official": false,
    "category": "developer-tools",
    "installs": 37698,
    "descriptionZh": "基于 Vue 3.5 提供组合式 API、script setup 宏、响应式系统以及 Transition/Teleport/Suspense 等内置组件写法。",
    "descriptionEn": "Provides Vue 3.5 Composition API, `<script setup>` macros, reactivity primitives, and built-in component patterns.",
    "keywords": [
      "Vue 3",
      "Composition API",
      "script setup",
      "响应式"
    ]
  },
  {
    "id": "neondatabase/agent-skills/neon-realtime",
    "skillId": "neon-realtime",
    "name": "neon-realtime",
    "source": "neondatabase/agent-skills",
    "commit": "13b4b84e425757c261eff578f414f3479c8505df",
    "path": "plugins/antigravity/skills/neon-realtime",
    "official": true,
    "category": "developer-tools",
    "installs": 37167,
    "descriptionZh": "基于 Lakebase Postgres 与 Neon Realtime 将任意 SQL 查询转为实时订阅流，替代轮询实现多端状态同步与乐观更新。",
    "descriptionEn": "Turns SQL queries on Lakebase Postgres into reactive live subscriptions with Neon Realtime for dashboards, sync, and optimistic mutations.",
    "keywords": [
      "Neon Realtime",
      "实时SQL",
      "Postgres同步",
      "useLiveQuery"
    ]
  },
  {
    "id": "dammyjay93/interface-design/interface-design",
    "skillId": "interface-design",
    "name": "interface-design",
    "source": "dammyjay93/interface-design",
    "commit": "2f9be3206855bcb2d1d0af262c8bae25cba6658d",
    "path": ".claude/skills/interface-design",
    "official": false,
    "category": "ui-experience",
    "installs": 37006,
    "descriptionZh": "面向仪表盘、管理后台与 SaaS 工具的产品界面设计指南，聚焦信息层级、设计令牌、状态完备性与系统一致性。",
    "descriptionEn": "Guides craft-first interface design for dashboards, admin panels, and SaaS products, focusing on layout hierarchy, tokens, states, and consistency.",
    "keywords": [
      "产品界面",
      "后台设计",
      "SaaS UI",
      "design tokens"
    ]
  },
  {
    "id": "sanity-io/agent-toolkit/sanity-best-practices",
    "skillId": "sanity-best-practices",
    "name": "sanity-best-practices",
    "source": "sanity-io/agent-toolkit",
    "commit": "bd564051b9a86d58fd26eb3ef2b11a83874e471e",
    "path": "skills/sanity-best-practices",
    "official": true,
    "category": "developer-tools",
    "installs": 36832,
    "descriptionZh": "涵盖 Sanity 内容建模、GROQ 查询、TypeGen 类型生成、可视化编辑、Sanity Functions 及 Next.js/Nuxt 等前端框架集成。",
    "descriptionEn": "Covers Sanity schema modeling, GROQ queries, TypeGen, Visual Editing, Sanity Functions, Blueprints, and frontend framework integrations.",
    "keywords": [
      "Sanity CMS",
      "GROQ查询",
      "TypeGen",
      "内容建模"
    ]
  },
  {
    "id": "replicas-group/skill/replicas-agent",
    "skillId": "replicas-agent",
    "name": "replicas-agent",
    "source": "replicas-group/skill",
    "commit": "8e2f9ec13f5caf42e0620347d6cd6cbd743d8254",
    "path": "",
    "official": false,
    "category": "agents-workflows",
    "installs": 36776,
    "descriptionZh": "为运行在 Replicas 云端远程虚拟机工作区内的后台编程 Agent 提供环境规范、服务预览暴露及操作参考。",
    "descriptionEn": "Guides background coding agents operating inside Replicas cloud VM workspaces on environment conventions, previews, and remote workflows.",
    "keywords": [
      "Replicas",
      "云端工作区",
      "后台Agent",
      "remote VM"
    ]
  },
  {
    "id": "vercel/next.js/next-cache-components-adoption",
    "skillId": "next-cache-components-adoption",
    "name": "next-cache-components-adoption",
    "source": "vercel/next.js",
    "commit": "ce79f4fc1e25805332d8400c738562ca9717a1d7",
    "path": "skills/next-cache-components-adoption",
    "official": true,
    "category": "developer-tools",
    "installs": 36726,
    "descriptionZh": "协助 Next.js 应用开启 Cache Components 模式，排查预渲染阻塞报错并权衡代码重构或路由级退出策略。",
    "descriptionEn": "Guides adopting Next.js Cache Components by enabling `cacheComponents`, resolving blocking-prerender errors, and running migration codemods.",
    "keywords": [
      "Next.js",
      "Cache Components",
      "预渲染优化",
      "codemod"
    ]
  },
  {
    "id": "firecrawl/firecrawl-workflows/firecrawl-deep-research",
    "skillId": "firecrawl-deep-research",
    "name": "firecrawl-deep-research",
    "source": "firecrawl/firecrawl-workflows",
    "commit": "d2a986240f9d786ae54fc33fcfd9ad37308e9cc3",
    "path": "skills/firecrawl-deep-research",
    "official": true,
    "category": "knowledge-research",
    "installs": 36662,
    "descriptionZh": "基于 Firecrawl 对复杂技术、政策或市场议题开展多角度深度研究，输出附完整引用的结构化分析报告。",
    "descriptionEn": "Produces rigorous, cited analytical reports with executive summaries, multi-angle findings, and contrarian views on complex topics via Firecrawl.",
    "keywords": [
      "深度研究",
      "Firecrawl",
      "分析报告",
      "deep research"
    ]
  },
  {
    "id": "zhaono1/agent-playbook/self-improving-agent",
    "skillId": "self-improving-agent",
    "name": "self-improving-agent",
    "source": "zhaono1/agent-playbook",
    "commit": "be7a9d7d17593abd8cf029d51c87dbd5b445351e",
    "path": "skills/self-improving-agent",
    "official": false,
    "category": "agents-workflows",
    "installs": 36464,
    "descriptionZh": "从任务失败、用户纠错或成功经验中提取有界且脱敏的改进候选项，运行可执行行为评测后再沉淀为持久规则。",
    "descriptionEn": "Extracts bounded, redacted lessons from failures or corrections, runs executable behavior evals, and gates durable updates to agent guidance.",
    "keywords": [
      "自我改进Agent",
      "经验沉淀",
      "行为评测",
      "self-improving"
    ]
  },
  {
    "id": "cloudai-x/threejs-skills/threejs-fundamentals",
    "skillId": "threejs-fundamentals",
    "name": "threejs-fundamentals",
    "source": "cloudai-x/threejs-skills",
    "commit": "0e181866f095b5f06d005133876e926515390d95",
    "path": "skills/threejs-fundamentals",
    "official": false,
    "category": "media-vision",
    "installs": 36214,
    "descriptionZh": "讲解 Three.js 场景搭建基础，包括雾效、相机与渲染器色调映射、动画循环、层级变换、数学运算与资源清理。",
    "descriptionEn": "Covers Three.js fundamentals including scenes, fog, cameras, tone mapping, render loops, object hierarchies, math, and cleanup for WebGL or WebGPU.",
    "keywords": [
      "Three.js基础",
      "3D场景",
      "WebGL",
      "WebGPU"
    ]
  },
  {
    "id": "hypit-ai/hypit/hypit",
    "skillId": "hypit",
    "name": "hypit",
    "source": "hypit-ai/hypit",
    "commit": "3297121b44aec2483d73b9f9615dfd25d85e875a",
    "path": "skills/hypit",
    "official": false,
    "category": "media-vision",
    "installs": 35806,
    "descriptionZh": "结合创作简报与参考素材使用 Hypit 导演并制作视频，涵盖生成式媒体编排、SVML/SVS/SVRun 编写及运行环境配置。",
    "descriptionEn": "Directs and produces videos with Hypit by combining generated media and authored SVML/SVS/SVRun components from briefs and references.",
    "keywords": [
      "Hypit",
      "视频制作",
      "SVML",
      "生成式媒体"
    ]
  },
  {
    "id": "wshobson/agents/nextjs-app-router-patterns",
    "skillId": "nextjs-app-router-patterns",
    "name": "nextjs-app-router-patterns",
    "source": "wshobson/agents",
    "commit": "9d52e668604840a521880eca430e4a6f1cf7b0e3",
    "path": "plugins/frontend-mobile-development/skills/nextjs-app-router-patterns",
    "official": false,
    "category": "developer-tools",
    "installs": 35671,
    "descriptionZh": "梳理 Next.js 14+ App Router 架构模式，包括服务端组件、流式渲染、并行路由及 SSR/SSG 数据获取优化。",
    "descriptionEn": "Covers Next.js 14+ App Router architecture with React Server Components, streaming, parallel routes, and SSR/SSG data-fetching patterns.",
    "keywords": [
      "Next.js App Router",
      "Server Components",
      "流式渲染",
      "SSR"
    ]
  },
  {
    "id": "hugmouse/skills/value",
    "skillId": "value",
    "name": "value",
    "source": "hugmouse/skills",
    "commit": "a7f13f86a0f5a10f116f7b05721346a8516fb739",
    "path": "value",
    "official": false,
    "category": "agents-workflows",
    "installs": 35540,
    "descriptionZh": "轻量级确定性 Skill，在触发时返回固定确认响应并终止执行，无外部依赖或额外权限需求。",
    "descriptionEn": "Deterministic, zero-dependency agent skill that returns a fixed acknowledgment and stops when invoked during work.",
    "keywords": [
      "确定性Skill",
      "轻量响应",
      "Agent协议",
      "value skill"
    ]
  },
  {
    "id": "jimliu/baoyu-skills/baoyu-post-to-wechat",
    "skillId": "baoyu-post-to-wechat",
    "name": "baoyu-post-to-wechat",
    "source": "jimliu/baoyu-skills",
    "commit": "bf1ff076e25f8da4a339eb1c8cf03361fea5ea4c",
    "path": "skills/baoyu-post-to-wechat",
    "official": false,
    "category": "integrations-sharing",
    "installs": 35478,
    "descriptionZh": "通过 API 或 Chrome CDP 将 Markdown、HTML 或多图贴图发布至微信公众号，并将 Markdown 外链自动转为文末引用。",
    "descriptionEn": "Publishes HTML, Markdown articles, or multi-image posts to WeChat Official Accounts via API or Chrome CDP with automatic footnote citations.",
    "keywords": [
      "微信公众号",
      "自动发文",
      "Chrome CDP",
      "baoyu"
    ]
  },
  {
    "id": "riekelt/technical-writer/technical-writing",
    "skillId": "technical-writing",
    "name": "technical-writing",
    "source": "riekelt/technical-writer",
    "commit": "d6c17be81adad54ee9b0fc90af54e3817846011d",
    "path": "plugins/technical-writer/skills/technical-writing",
    "official": false,
    "category": "knowledge-research",
    "installs": 35473,
    "descriptionZh": "提供技术文档写作的基础风格与真实性规范，适用于 README、设计文档、API 参考、故障复盘与操作手册。",
    "descriptionEn": "Establishes core truth and style rules for technical writing across READMEs, guides, specs, RFCs, postmortems, runbooks, and API references.",
    "keywords": [
      "技术写作",
      "文档规范",
      "API文档",
      "technical writing"
    ]
  },
  {
    "id": "github/awesome-copilot/excalidraw-diagram-generator",
    "skillId": "excalidraw-diagram-generator",
    "name": "excalidraw-diagram-generator",
    "source": "github/awesome-copilot",
    "commit": "ddc1b0bf3722e2e08edf8178bf9a53b7b72f3268",
    "path": "skills/excalidraw-diagram-generator",
    "official": true,
    "category": "media-vision",
    "installs": 35287,
    "descriptionZh": "根据自然语言描述生成可直接打开编辑的 .excalidraw JSON 图表文件，支持流程图、架构图、关系图与思维导图。",
    "descriptionEn": "Generates `.excalidraw` JSON diagrams—flowcharts, mind maps, relationship graphs, and system architectures—from natural language descriptions.",
    "keywords": [
      "Excalidraw",
      "手绘风格图",
      "流程图生成",
      "JSON图表"
    ]
  },
  {
    "id": "callstackincubator/agent-skills/react-native-best-practices",
    "skillId": "react-native-best-practices",
    "name": "react-native-best-practices",
    "source": "callstackincubator/agent-skills",
    "commit": "59e9d17446a248b21d86f078fcd0bd2d36db1ca4",
    "path": "skills/react-native-best-practices",
    "official": true,
    "category": "developer-tools",
    "installs": 35172,
    "descriptionZh": "提供 React Native 性能调优实践，解决 Hermes 引擎、JS 线程阻塞、桥接开销、FlashList 及掉帧卡顿问题。",
    "descriptionEn": "Provides React Native performance guidelines for FPS, TTI, bundle size, Hermes tuning, FlashList, native modules, and eliminating jank.",
    "keywords": [
      "React Native性能",
      "Hermes",
      "FlashList",
      "掉帧优化"
    ]
  },
  {
    "id": "mcp-use/mcp-use/mcp-apps-builder",
    "skillId": "mcp-apps-builder",
    "name": "mcp-apps-builder",
    "source": "mcp-use/mcp-use",
    "commit": "76cf4c237f0421757df910104c72bc132238d5dc",
    "path": "skills/mcp-apps-builder",
    "official": true,
    "category": "developer-tools",
    "installs": 35118,
    "descriptionZh": "使用 mcp-use 框架构建、调试与迁移 TypeScript MCP 服务端及 MCP Apps，涵盖工具、资源、视图与鉴权配置。",
    "descriptionEn": "Builds, debugs, migrates, and verifies TypeScript MCP servers and MCP Apps with `mcp-use` across tools, resources, Views, and auth.",
    "keywords": [
      "MCP服务器",
      "mcp-use",
      "TypeScript",
      "MCP Apps"
    ]
  },
  {
    "id": "jimliu/baoyu-skills/baoyu-image-gen",
    "skillId": "baoyu-image-gen",
    "name": "baoyu-image-gen",
    "source": "jimliu/baoyu-skills",
    "commit": "bf1ff076e25f8da4a339eb1c8cf03361fea5ea4c",
    "path": "skills/baoyu-image-gen",
    "official": false,
    "category": "media-vision",
    "installs": 35081,
    "descriptionZh": "支持 OpenAI、Google、即梦、Seedream 等十余家图像模型接口，完成文生图、参考图生图、比例控制与批量出图。",
    "descriptionEn": "Generates images via OpenAI, Google, Seedream, Jimeng, and 10+ APIs with text-to-image, reference images, aspect ratios, and batch prompt runs.",
    "keywords": [
      "AI生图",
      "文生图",
      "批量出图",
      "image generation"
    ]
  },
  {
    "id": "addyosmani/web-quality-skills/best-practices",
    "skillId": "best-practices",
    "name": "best-practices",
    "source": "addyosmani/web-quality-skills",
    "commit": "afa8da942115f2961fdbfa80807ea0b232ff6c00",
    "path": "skills/best-practices",
    "official": false,
    "category": "web-browser",
    "installs": 34809,
    "descriptionZh": "依据 Lighthouse 最佳实践审计标准检查 Web 应用的安全性、浏览器兼容性与现代前端代码质量。",
    "descriptionEn": "Applies modern web development best practices from Lighthouse audits to strengthen security, browser compatibility, and code quality.",
    "keywords": [
      "Web最佳实践",
      "Lighthouse",
      "前端安全",
      "浏览器兼容"
    ]
  },
  {
    "id": "mbfinotti/sales-skills/sales-icp-definition",
    "skillId": "sales-icp-definition",
    "name": "sales-icp-definition",
    "source": "mbfinotti/sales-skills",
    "commit": "b2ed3628695e523919af440eab77648e16c5eea8",
    "path": "skills/sales-icp-definition",
    "official": false,
    "category": "knowledge-research",
    "installs": 34696,
    "descriptionZh": "结合赢单/丢单数据或早期访谈定义理想客户画像（ICP），输出含公司属性、行为意图与否决项的加权评分标准。",
    "descriptionEn": "Defines an ideal customer profile (ICP) with firmographic, technographic, and intent criteria plus a weighted scoring rubric and disqualifiers.",
    "keywords": [
      "理想客户画像",
      "ICP定义",
      "B2B销售",
      "客户评分"
    ]
  },
  {
    "id": "mbfinotti/sales-skills/sales-pipeline-coverage-modeling",
    "skillId": "sales-pipeline-coverage-modeling",
    "name": "sales-pipeline-coverage-modeling",
    "source": "mbfinotti/sales-skills",
    "commit": "b2ed3628695e523919af440eab77648e16c5eea8",
    "path": "skills/sales-pipeline-coverage-modeling",
    "official": false,
    "category": "knowledge-research",
    "installs": 34590,
    "descriptionZh": "依据赢单率、季度时间窗口与季节性指数测算销售漏斗覆盖倍数及缺口，为 RevOps 制定新增商机目标。",
    "descriptionEn": "Models sales pipeline coverage ratios, seasonality, and quota-gap math from win rates for B2B and high-velocity RevOps planning.",
    "keywords": [
      "销售漏斗",
      "商机覆盖率",
      "RevOps",
      "pipeline coverage"
    ]
  },
  {
    "id": "mbfinotti/sales-skills/sales-account-tiering",
    "skillId": "sales-account-tiering",
    "name": "sales-account-tiering",
    "source": "mbfinotti/sales-skills",
    "commit": "b2ed3628695e523919af440eab77648e16c5eea8",
    "path": "skills/sales-account-tiering",
    "official": false,
    "category": "knowledge-research",
    "installs": 34548,
    "descriptionZh": "基于客户匹配度评分设计分层阈值、销售人均负载上限及各层级跟进节奏（1:1/1:few/1:many ABM），并设定重校准周期。",
    "descriptionEn": "Designs account tier cutoffs, rep capacity caps, ABM touch cadences, and recalibration schedules downstream of account fit scores.",
    "keywords": [
      "客户分层",
      "ABM策略",
      "销售人效",
      "account tiering"
    ]
  },
  {
    "id": "firecrawl/firecrawl-workflows/firecrawl-research-papers",
    "skillId": "firecrawl-research-papers",
    "name": "firecrawl-research-papers",
    "source": "firecrawl/firecrawl-workflows",
    "commit": "d2a986240f9d786ae54fc33fcfd9ad37308e9cc3",
    "path": "skills/firecrawl-research-papers",
    "official": true,
    "category": "knowledge-research",
    "installs": 34527,
    "descriptionZh": "利用 Firecrawl 学术索引检索 PubMed、arXiv 等论文与技术报告，通过语义扩展和正文核验生成文献综述。",
    "descriptionEn": "Searches and synthesizes papers from PubMed, bioRxiv, and arXiv using Firecrawl semantic paper search, citation expansion, and in-body verification.",
    "keywords": [
      "论文检索",
      "文献综述",
      "arXiv",
      "PubMed"
    ]
  },
  {
    "id": "mbfinotti/sales-skills/sales-market-sizing",
    "skillId": "sales-market-sizing",
    "name": "sales-market-sizing",
    "source": "mbfinotti/sales-skills",
    "commit": "b2ed3628695e523919af440eab77648e16c5eea8",
    "path": "skills/sales-market-sizing",
    "official": false,
    "category": "knowledge-research",
    "installs": 34520,
    "descriptionZh": "通过自上而下、自下而上与价值理论交叉测算 TAM、SAM 和 SOM，并结合销售产能上限服务区域与配额规划。",
    "descriptionEn": "Estimates TAM, SAM, and capacity-bounded SOM using top-down, bottom-up, and value-theory triangulation for territory and quota planning.",
    "keywords": [
      "市场规模测算",
      "TAM SAM SOM",
      "销售规划",
      "market sizing"
    ]
  },
  {
    "id": "software-mansion/argent/argent-metro-debugger",
    "skillId": "argent-metro-debugger",
    "name": "argent-metro-debugger",
    "source": "software-mansion/argent",
    "commit": "0f907a37b441a44dd3aa2572bebcf956b2f07358",
    "path": "packages/skills/skills/argent-metro-debugger",
    "official": false,
    "category": "developer-tools",
    "installs": 34458,
    "descriptionZh": "连接 Metro 与 CDP 运行时调试 React Native 应用，支持查看控制台日志、React 组件树、执行 JS 表达式与拦截 HTTP。",
    "descriptionEn": "Develops and debugs React Native apps and JS/CDP runtimes via Metro, exposing console logs, React trees, JS evaluation, and HTTP inspection.",
    "keywords": [
      "Metro调试",
      "React Native",
      "CDP运行时",
      "组件树检查"
    ]
  },
  {
    "id": "jimliu/baoyu-skills/baoyu-infographic",
    "skillId": "baoyu-infographic",
    "name": "baoyu-infographic",
    "source": "jimliu/baoyu-skills",
    "commit": "bf1ff076e25f8da4a339eb1c8cf03361fea5ea4c",
    "path": "skills/baoyu-infographic",
    "official": false,
    "category": "media-vision",
    "installs": 34430,
    "descriptionZh": "智能分析内容结构并匹配 21 种版式与 22 种视觉风格，生成高密度信息可视化大图与专业信息图。",
    "descriptionEn": "Analyzes content to pair 21 layouts with 22 visual styles and generate publication-ready, high-density infographics.",
    "keywords": [
      "信息图",
      "视觉摘要",
      "高密度大图",
      "infographic"
    ]
  },
  {
    "id": "mbfinotti/sales-skills/sales-kickoff",
    "skillId": "sales-kickoff",
    "name": "sales-kickoff",
    "source": "mbfinotti/sales-skills",
    "commit": "b2ed3628695e523919af440eab77648e16c5eea8",
    "path": "skills/sales-kickoff",
    "official": false,
    "category": "agents-workflows",
    "installs": 34428,
    "descriptionZh": "作为销售技能集合的入口路由器，匹配最适合当前任务的单一技能或编排技能链，并维护共享上下文文档 sales-context.md。",
    "descriptionEn": "Routes multi-topic sales requests to the right skill or ordered skill chain while bootstrapping and maintaining the shared `sales-context.md` artifact.",
    "keywords": [
      "销售技能路由",
      "任务编排",
      "sales-context",
      "router"
    ]
  },
  {
    "id": "firecrawl/cli/firecrawl-monitor",
    "skillId": "firecrawl-monitor",
    "name": "firecrawl-monitor",
    "source": "firecrawl/cli",
    "commit": "74cf2e6c6eb2a5b2d75d4b675bfad385d6534333",
    "path": "skills/firecrawl-monitor",
    "official": true,
    "category": "web-browser",
    "installs": 34427,
    "descriptionZh": "通过 Firecrawl 服务端定时巡检指定网页或全网关键词变更，由服务端完成抓取比对并通过 Webhook 或邮件告警。",
    "descriptionEn": "Monitors specific URLs or web-wide queries for content changes via Firecrawl, handling server-side diffing and webhook or email alerts.",
    "keywords": [
      "网页监控",
      "变更告警",
      "Webhook通知",
      "firecrawl monitor"
    ]
  },
  {
    "id": "mbfinotti/sales-skills/sales-hiring",
    "skillId": "sales-hiring",
    "name": "sales-hiring",
    "source": "mbfinotti/sales-skills",
    "commit": "b2ed3628695e523919af440eab77648e16c5eea8",
    "path": "skills/sales-hiring",
    "official": false,
    "category": "knowledge-research",
    "installs": 34413,
    "descriptionZh": "面向雇主提供 SDR/AE 招聘全流程方案，输出岗位记分卡、结构化面试题库、模拟电话评分标准及 30-60-90 天入职认证计划。",
    "descriptionEn": "Supports employer-side SDR and AE hiring with outcome scorecards, structured interview loops, scored mock calls, and 30-60-90 day ramp plans.",
    "keywords": [
      "销售招聘",
      "面试题库",
      "模拟电话",
      "30-60-90计划"
    ]
  },
  {
    "id": "petergyang/no-ai-slop/no-ai-slop",
    "skillId": "no-ai-slop",
    "name": "no-ai-slop",
    "source": "petergyang/no-ai-slop",
    "commit": "000650b156983f5159695b441477f4e63b25dc85",
    "path": "skills/no-ai-slop",
    "official": false,
    "category": "knowledge-research",
    "installs": 34402,
    "descriptionZh": "在不抹杀作者个人声音的前提下剔除文章中的 AI 腔调，使草稿更犀利自然，也可仅检测而不改写原文。",
    "descriptionEn": "Detects AI-slop patterns or edits drafts into sharper, direct human writing while preserving the author's personal voice.",
    "keywords": [
      "去AI腔",
      "文风润色",
      "文本检测",
      "no-ai-slop"
    ]
  },
  {
    "id": "mbfinotti/sales-skills/sales-radar",
    "skillId": "sales-radar",
    "name": "sales-radar",
    "source": "mbfinotti/sales-skills",
    "commit": "b2ed3628695e523919af440eab77648e16c5eea8",
    "path": "skills/sales-radar",
    "official": false,
    "category": "knowledge-research",
    "installs": 34400,
    "descriptionZh": "按用户角色、市场与时间预算筛选并维护高信噪比销售播客、通讯、社区与报告清单，附带源状态与停更巡检。",
    "descriptionEn": "Curates and verifies a personalized watch list of sales podcasts, newsletters, communities, and benchmark reports with freshness checks.",
    "keywords": [
      "销售信息源",
      "行业通讯",
      "播客清单",
      "sales radar"
    ]
  },
  {
    "id": "mbfinotti/sales-skills/sales-career",
    "skillId": "sales-career",
    "name": "sales-career",
    "source": "mbfinotti/sales-skills",
    "commit": "b2ed3628695e523919af440eab77648e16c5eea8",
    "path": "skills/sales-career",
    "official": false,
    "category": "knowledge-research",
    "installs": 34395,
    "descriptionZh": "辅导销售从业者准备面试、冷呼模拟、量化履历战绩、评估雇主与薪酬 Offer，规划从 SDR 到 AE 的职业进阶路径。",
    "descriptionEn": "Coaches sales candidates through SDR/AE interview prep, mock calls, quantified track records, employer diligence, and offer evaluation.",
    "keywords": [
      "销售职业发展",
      "面试辅导",
      "Offer评估",
      "sales career"
    ]
  },
  {
    "id": "lottiefiles/motion-design-skill/motion-design",
    "skillId": "motion-design",
    "name": "motion-design",
    "source": "lottiefiles/motion-design-skill",
    "commit": "d77a9fc8cb371cab1ba5420df5bfd232cd14c9bb",
    "path": "skills/motion-design",
    "official": false,
    "category": "ui-experience",
    "installs": 34209,
    "descriptionZh": "将迪士尼动画原则与缓动节奏编排融入 UI 设计，指导微交互、加载状态、页面转场与滚动动效，适配 CSS/GSAP/Lottie。",
    "descriptionEn": "Applies UI motion principles, timing, easing, and choreography to animations, micro-interactions, and transitions across CSS, Framer Motion, GSAP, and Lottie.",
    "keywords": [
      "动效设计",
      "微交互",
      "Lottie",
      "motion design"
    ]
  },
  {
    "id": "riekelt/technical-writer/reviewing-technical-prose",
    "skillId": "reviewing-technical-prose",
    "name": "reviewing-technical-prose",
    "source": "riekelt/technical-writer",
    "commit": "d6c17be81adad54ee9b0fc90af54e3817846011d",
    "path": "plugins/technical-writer/skills/reviewing-technical-prose",
    "official": false,
    "category": "knowledge-research",
    "installs": 34185,
    "descriptionZh": "在文档发布或 PR 评审前，依据禁用句式与事实核验规则审校并重写既有技术文本（不用于代码评审）。",
    "descriptionEn": "Reviews, critiques, and rewrites existing technical prose—such as PR docs—against banned-construction and claim-accuracy rules prior to shipping.",
    "keywords": [
      "技术文档审校",
      "PR文档评审",
      "文风检查",
      "prose review"
    ]
  },
  {
    "id": "riekelt/technical-writer/writing-design-docs",
    "skillId": "writing-design-docs",
    "name": "writing-design-docs",
    "source": "riekelt/technical-writer",
    "commit": "d6c17be81adad54ee9b0fc90af54e3817846011d",
    "path": "plugins/technical-writer/skills/writing-design-docs",
    "official": false,
    "category": "knowledge-research",
    "installs": 34137,
    "descriptionZh": "规范技术提案、RFC、设计文档与迁移方案的撰写，以结论先行的结构呈现待评审方案与权衡依据。",
    "descriptionEn": "Guides writing proposals, RFCs, design docs, specs, and migration plans structured conclusion-first for technical review before decisions are finalized.",
    "keywords": [
      "设计文档",
      "RFC写作",
      "技术提案",
      "design doc"
    ]
  },
  {
    "id": "mbfinotti/sales-skills/sales-objection-handling",
    "skillId": "sales-objection-handling",
    "name": "sales-objection-handling",
    "source": "mbfinotti/sales-skills",
    "commit": "b2ed3628695e523919af440eab77648e16c5eea8",
    "path": "skills/sales-objection-handling",
    "official": false,
    "category": "knowledge-research",
    "installs": 34008,
    "descriptionZh": "诊断价格、时机、竞品与决策权等销售异议背后的真实阻因，提供可直接口述的话术脚本或在硬性约束下果断止损。",
    "descriptionEn": "Diagnoses underlying causes of price, timing, competitor, and trust objections to craft spoken rebuttal scripts or identify disqualifying deals.",
    "keywords": [
      "销售异议处理",
      "价格谈判",
      "话术脚本",
      "objection handling"
    ]
  },
  {
    "id": "riekelt/technical-writer/writing-runbooks",
    "skillId": "writing-runbooks",
    "name": "writing-runbooks",
    "source": "riekelt/technical-writer",
    "commit": "d6c17be81adad54ee9b0fc90af54e3817846011d",
    "path": "plugins/technical-writer/skills/writing-runbooks",
    "official": false,
    "category": "knowledge-research",
    "installs": 33939,
    "descriptionZh": "撰写面向应急与运维执行的分步 Runbook、发布部署流程、版本迁移指南与故障排查清单，强调单步可执行与可复制。",
    "descriptionEn": "Structures step-by-step operational runbooks, release procedures, migration guides, and troubleshooting checklists with one copy-pasteable action per step.",
    "keywords": [
      "Runbook",
      "运维手册",
      "发布流程",
      "故障排查"
    ]
  },
  {
    "id": "riekelt/technical-writer/writing-changelogs",
    "skillId": "writing-changelogs",
    "name": "writing-changelogs",
    "source": "riekelt/technical-writer",
    "commit": "d6c17be81adad54ee9b0fc90af54e3817846011d",
    "path": "plugins/technical-writer/skills/writing-changelogs",
    "official": false,
    "category": "knowledge-research",
    "installs": 33932,
    "descriptionZh": "撰写以历史变更为核心的 Changelog 与版本发布说明，清晰概括每次发布或阶段交付的实际改动。",
    "descriptionEn": "Guides authoring historical changelog entries and release notes that summarize what changed in a release or work stretch.",
    "keywords": [
      "Changelog",
      "版本日志",
      "Release Notes",
      "变更记录"
    ]
  },
  {
    "id": "riekelt/principal-engineer/writing-unit-tests",
    "skillId": "writing-unit-tests",
    "name": "writing-unit-tests",
    "source": "riekelt/principal-engineer",
    "commit": "e805cfe00040fea4d0443ba3093c6707ee101e2e",
    "path": "plugins/principal-engineer/skills/writing-unit-tests",
    "official": false,
    "category": "developer-tools",
    "installs": 33930,
    "descriptionZh": "指导高质量单元测试的编写与重构，解决不稳定测试、慢测试、过度 Mock 及测试意图不清晰等可维护性问题。",
    "descriptionEn": "Improves the craft of writing and cleaning up unit tests, addressing flaky or slow suites, mocks, and unreadable behavioral claims.",
    "keywords": [
      "单元测试",
      "Flaky测试",
      "Mock重构",
      "unit tests"
    ]
  },
  {
    "id": "mbfinotti/sales-skills/sales-discovery-questions",
    "skillId": "sales-discovery-questions",
    "name": "sales-discovery-questions",
    "source": "mbfinotti/sales-skills",
    "commit": "b2ed3628695e523919af440eab77648e16c5eea8",
    "path": "skills/sales-discovery-questions",
    "official": false,
    "category": "knowledge-research",
    "installs": 33916,
    "descriptionZh": "按通话时长与客户画像编排涵盖痛点、根因、影响与紧迫度的销售探索问题清单，附追问阶梯与避坑禁问列表。",
    "descriptionEn": "Builds time-boxed sales discovery question sequences covering pain, root cause, impact, and urgency with follow-up ladders and do-not-ask rules.",
    "keywords": [
      "需求探索提问",
      "SPIN话术",
      "初访议程",
      "discovery questions"
    ]
  },
  {
    "id": "riekelt/principal-engineer/principal-engineering",
    "skillId": "principal-engineering",
    "name": "principal-engineering",
    "source": "riekelt/principal-engineer",
    "commit": "e805cfe00040fea4d0443ba3093c6707ee101e2e",
    "path": "plugins/principal-engineer/skills/principal-engineering",
    "official": false,
    "category": "developer-tools",
    "installs": 33890,
    "descriptionZh": "高风险软件系统规划、改动与排障的基础工程准则，要求所有决策锚定真实代码与运行实况而非臆测。",
    "descriptionEn": "Foundational engineering discipline for changing, planning, or diagnosing production software systems by grounding every decision in actual code and behavior.",
    "keywords": [
      "首席工程师",
      "系统排障",
      "工程规范",
      "principal engineering"
    ]
  },
  {
    "id": "firecrawl/firecrawl-workflows/firecrawl-website-design-clone",
    "skillId": "firecrawl-website-design-clone",
    "name": "firecrawl-website-design-clone",
    "source": "firecrawl/firecrawl-workflows",
    "commit": "d2a986240f9d786ae54fc33fcfd9ad37308e9cc3",
    "path": "skills/firecrawl-website-design-clone",
    "official": true,
    "category": "web-browser",
    "installs": 33870,
    "descriptionZh": "抓取既有网站的配色、字体、Logo 与首页文案并提取为 DESIGN.md 视觉规范，供参考复刻界面或对齐品牌风格。",
    "descriptionEn": "Extracts an existing website's visual system, logo, colors, fonts, and homepage messaging via Firecrawl into `DESIGN.md` for reference UI work.",
    "keywords": [
      "网页设计提取",
      "DESIGN.md",
      "Firecrawl",
      "视觉规范复刻"
    ]
  },
  {
    "id": "dontbesilent2025/dbskill/dbs",
    "skillId": "dbs",
    "name": "dbs",
    "source": "dontbesilent2025/dbskill",
    "commit": "bc281d0ee7d9f0d663924d38e84a567ba35c8194",
    "path": "skills/dbs",
    "official": false,
    "category": "agents-workflows",
    "installs": 33861,
    "descriptionZh": "dontbesilent 商业工具箱的技能调度台，在对话中承接问题、执行三位编号技能、查询隐藏款目录或组合互补能力推进任务。",
    "descriptionEn": "Task router and dispatcher for the dontbesilent business toolkit that selects, combines, or executes numbered skills directly in chat.",
    "keywords": [
      "技能调度台",
      "dbskill",
      "任务编排",
      "编号执行"
    ]
  },
  {
    "id": "riekelt/principal-engineer/grounding-before-coding",
    "skillId": "grounding-before-coding",
    "name": "grounding-before-coding",
    "source": "riekelt/principal-engineer",
    "commit": "e805cfe00040fea4d0443ba3093c6707ee101e2e",
    "path": "plugins/principal-engineer/skills/grounding-before-coding",
    "official": false,
    "category": "developer-tools",
    "installs": 33823,
    "descriptionZh": "在修改陌生代码或排查间歇性故障前强制测绘真实代码路径与数据，要求所有判断引用确切文件行号与查询实证。",
    "descriptionEn": "Requires mapping real code paths and running data queries with exact `file:line` citations before modifying unfamiliar code or diagnosing bugs.",
    "keywords": [
      "代码测绘",
      "根因排查",
      "源码实证",
      "grounding"
    ]
  },
  {
    "id": "riekelt/principal-engineer/guarding-architecture",
    "skillId": "guarding-architecture",
    "name": "guarding-architecture",
    "source": "riekelt/principal-engineer",
    "commit": "e805cfe00040fea4d0443ba3093c6707ee101e2e",
    "path": "plugins/principal-engineer/skills/guarding-architecture",
    "official": false,
    "category": "developer-tools",
    "installs": 33818,
    "descriptionZh": "在代码改动跨越模块边界、新增跨层调用或触及关键路径时，校验并守护系统结构性架构不变量。",
    "descriptionEn": "Enforces and authors structural architecture invariants whenever changes cross module boundaries, add inter-module calls, or touch critical paths.",
    "keywords": [
      "架构守护",
      "模块边界",
      "结构不变量",
      "architecture"
    ]
  },
  {
    "id": "riekelt/technical-writer/documenting-legacy-codebases",
    "skillId": "documenting-legacy-codebases",
    "name": "documenting-legacy-codebases",
    "source": "riekelt/technical-writer",
    "commit": "d6c17be81adad54ee9b0fc90af54e3817846011d",
    "path": "plugins/technical-writer/skills/documenting-legacy-codebases",
    "official": false,
    "category": "knowledge-research",
    "installs": 33813,
    "descriptionZh": "从遗留系统源码反向重建缺失或过时的技术文档，准确还原系统当前实际行为而非未落地的规划。",
    "descriptionEn": "Rebuilds missing or stale documentation directly from legacy codebase source code to accurately reflect what the existing system actually does.",
    "keywords": [
      "遗留系统文档",
      "源码逆向",
      "文档重建",
      "legacy codebase"
    ]
  },
  {
    "id": "riekelt/principal-engineer/testing-changes",
    "skillId": "testing-changes",
    "name": "testing-changes",
    "source": "riekelt/principal-engineer",
    "commit": "e805cfe00040fea4d0443ba3093c6707ee101e2e",
    "path": "plugins/principal-engineer/skills/testing-changes",
    "official": false,
    "category": "developer-tools",
    "installs": 33808,
    "descriptionZh": "判断新功能、缺陷修复或重构改动应当补充哪些层级与场景的测试，评估现有 diff 测试覆盖是否充分。",
    "descriptionEn": "Determines which tests a feature, bug fix, or refactor owes and evaluates whether a diff's test coverage adequately verifies behavior changes.",
    "keywords": [
      "测试覆盖评估",
      "变更验证",
      "Diff测试",
      "testing changes"
    ]
  },
  {
    "id": "riekelt/principal-engineer/verifying-before-done",
    "skillId": "verifying-before-done",
    "name": "verifying-before-done",
    "source": "riekelt/principal-engineer",
    "commit": "e805cfe00040fea4d0443ba3093c6707ee101e2e",
    "path": "plugins/principal-engineer/skills/verifying-before-done",
    "official": false,
    "category": "developer-tools",
    "installs": 33790,
    "descriptionZh": "在宣布任务完成、问题已修复或交付上线前执行严格实证核验，要求明确列出实际运行检查的项目与结果。",
    "descriptionEn": "Enforces concrete verification before claiming any work is done, fixed, passing, or shipped, requiring explicit evidence of what was checked.",
    "keywords": [
      "交付前核验",
      "结果实证",
      "质量门禁",
      "verification"
    ]
  }
]

/** Verified numeric GitHub owner IDs for all curated skill publishers. */
export const FEATURED_SKILL_OWNER_AVATAR_IDS: Readonly<Record<string, string>> = {
  "2dmurali": "3380865",
  "addyosmani": "110953",
  "agentix-cloud": "269657558",
  "alchaincyf": "127714341",
  "amplitude": "2291562",
  "angular": "139426",
  "antfu": "11247099",
  "anthropics": "76263028",
  "antibrow": "268527319",
  "anysearch-ai": "271186954",
  "arvindrk": "7334372",
  "autonnel": "283055447",
  "avdlee": "4329185",
  "ayghri": "32200675",
  "better-auth": "163827765",
  "binance": "69836600",
  "browser-act": "255086931",
  "browser-use": "192012301",
  "callstackincubator": "40356278",
  "cathrynlavery": "50469282",
  "clerk": "49538330",
  "cloudai-x": "252792870",
  "cloudflare": "314135",
  "convex": "81530787",
  "coreyhaines31": "34802794",
  "currents-dev": "81007196",
  "cursor": "126759922",
  "dammyjay93": "86404480",
  "designed-by-ai": "324864681",
  "dietrichgebert": "137048761",
  "dontbesilent2025": "230833095",
  "emilkowalski": "36730035",
  "expo": "12504344",
  "firebase": "1335026",
  "firecrawl": "135057108",
  "flowkit-labs": "316082748",
  "flutter": "14101776",
  "gencraft-labs": "338605454",
  "github": "9919",
  "google": "1342004",
  "google-labs-code": "161364575",
  "googlechrome": "1778935",
  "googleworkspace": "3708359",
  "greensock": "2386673",
  "herdrdev": "309108654",
  "heygen-com": "65394575",
  "higgsfield-ai": "146205480",
  "hugmouse": "44648612",
  "humanlayer": "177409041",
  "hypit-ai": "274059971",
  "insforge": "198419463",
  "intellectronica": "46264",
  "jakubkrehel": "87530089",
  "jane-o-o-o-o": "179437561",
  "jimliu": "648674",
  "juliusbrussee": "104168679",
  "larksuite": "54944174",
  "leonxlnx": "219127460",
  "liarjsdev": "299797865",
  "limrun-inc": "226156814",
  "lllllllama": "150129845",
  "lottiefiles": "30947444",
  "mastra-ai": "149120496",
  "mattpocock": "28293365",
  "mbfinotti": "25753404",
  "mcollina": "52195",
  "mcp-use": "207005519",
  "microsoft": "6154722",
  "momentic-ai": "139182344",
  "msmps": "7691252",
  "multica-ai": "254743058",
  "mvanhorn": "455140",
  "neondatabase": "77690634",
  "nexscope-ai": "265748764",
  "nextlevelbuilder": "246974152",
  "nozomio-labs": "193512167",
  "nrwl": "23692104",
  "nutlope": "63742054",
  "obra": "45416",
  "obsidianmd": "65011256",
  "op7418": "13505770",
  "othmanadi": "78882424",
  "pbakaus": "43004",
  "petergyang": "2383268",
  "pexoai": "265463178",
  "prime-skills": "304254504",
  "prisma": "17219288",
  "remotion-dev": "85344006",
  "replicas-group": "268698679",
  "resciencelab": "216806946",
  "riekelt": "1822200",
  "samber": "2951285",
  "sanity-io": "17177659",
  "scrapegraphai": "171017415",
  "shadcn": "124599",
  "shadcn-ui": "139895814",
  "software-mansion": "56880679",
  "solana-foundation": "58729655",
  "spillwavesolutions": "195786054",
  "squirrelscan": "252655516",
  "stablyai": "127256420",
  "stripe": "856813",
  "supabase": "54469796",
  "tavily-ai": "170207473",
  "tencent": "18461506",
  "tt-a1i": "53142663",
  "twostraws": "190200",
  "typesafe-ai": "171090879",
  "uizze": "307993953",
  "useosint": "320472618",
  "uxpilot-ai": "216700024",
  "vercel": "14985020",
  "vercel-labs": "108547162",
  "vuejs-ai": "257730754",
  "wheresryan22": "96392276",
  "wind-alice": "326295853",
  "wshobson": "553618",
  "zhaono1": "60601188"
}
