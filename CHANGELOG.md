## 1.25.0 — 2026-12-25

- 新增 Element Plus、图标与语言的统一按需出口
- 为独立 Vue 应用提供作用域样式和弹层上下文
- 增强弹框、搜索、分页和表格操作

## 1.24.0 — 2026-12-16

### Features

- 新增 `@apform-ui/core/chart` 独立入口，导出 `chartPalette()`、`resolveChartPalette()` 与 `ChartPalette`；`MetricChart` 与 themes 共用同一实现
- 发布 `@apform-ui/themes@2.1.0`：`chartPalette()` 直接转发 `@apform-ui/core/chart`，不再维护第二份色板读取器；peer 要求 `@apform-ui/core >=1.24.0 <2.0.0`
- 文档站顶栏新增可见「主题」菜单，支持预设切换与「定制主题」入口；文档外壳、组件示例区与 API 表消费 `--apf-*`；定制页增加快捷品牌配色、取色器、RGB 同步、CSS 预览与复制

### Fixes

- 清理 43 个组件文件中的 125 处独立 hex 与 61 处 rgba，组件样式全部改用 `--apf-*` 与 `color-mix()`
- 删除 `scripts/theme-hardcoded-baseline.json`；`check:theme-contract` 组件硬编码色改为零容忍门禁
- 发版脚本同步发布 `@apform-ui/core` 与 `@apform-ui/themes`，避免 themes 漏发

## 1.23.0 — 2026-12-15

### Features

- 新增 `@apform-ui/themes@2.0.0`（重建已发布的 1.0.0 占位包）：163 条 `--apf-*` 契约清单、`color-mix` 派生 CSS、`light` / `dark` / `brand` / `brand-dark` 预设、主题插件、防 FOUC 脚本、`chartPalette()` 与 `buildThemeCss()`
- `@apform-ui/core@1.23.0`：六档主色阶梯与 `--el-color-primary*` 桥接改为从 `--apf-color-primary` 派生；`core` / `chat` 入口自动携带 `tokens.css`
- `MetricChart` 默认读取 `--apf-*` 色板并支持 `palette` prop；暗色下轴线、提示和色系跟随主题
- `data-theme` 支持挂在 `<html>` 或任意子树；暗色主题由旧 `core/theme/dark.css` 收编到 `@apform-ui/themes/dark.css`
- 新增 `pnpm check:theme-contract` 与 `pnpm check:theme-docs`：拦截未登记 token、硬编码 `--el-*`、新增组件硬编码色与过期的 manifest 文档表
- 新增 playground `/guide/theming` 换肤对照页，支持预设切换与 5 变量实时编辑

### Breaking

- 删除 `@apform-ui/core/theme/dark.css` 与 `@apform-ui/core/theme/*` export；迁移到 `@apform-ui/themes/dark.css` 或 `@apform-ui/themes/themes.css`
- `@apform-ui/themes` 移除旧 1.0.0 的无后缀 `./dark` / `./light` 导出，统一改为 `./dark.css` / `./light.css` / `./themes.css`；升级请改用显式 `.css` 入口
- 四个业务 app 需升级 `@apform-ui/core` 到 `^1.23.0` 才会自动带上 `--apf-*` 声明

### Chore

- `style.css` 体积约 +17.5 KB、`chat.css` 约 +16.6 KB（注入 `tokens.css`），已刷新 `docs/guide/css-size.json`
- 浏览器基线更新为 Chrome / Edge 111+、Firefox 113+、Safari 16.2+
- 修复 playground 构建中 `NodeResultPreview` 经 barrel 分包产生的循环依赖警告

## 1.22.0

### Features

- 正式发布准备：P0 产物门槛、CI/社区文件、指南与五场景、Top10 API、试玩模板与 ROADMAP

### Chore

- WorkBuddy 专家包后置；audit 高危报告不阻断（Dependabot 跟进）

## 1.21.3

### Chore

- `pnpm release` 强制 npm + pyflow 文档站同次完成；`postpublish` / `docs:verify` 防漏部署

## 1.21.2

### Docs

- 重发 1.21.1（npm 暂存未放行）：ExpertPicker / CitationBlock playground

## 1.21.1

### Docs

- Playground：`ExpertPicker` / `CitationBlock` 文档示例与路由
- 组件 Doc：专家默认可空（null=通用）

# Changelog

## 1.19.0

### Features

- 可选 peer（`xlsx`、`echarts`、`pdfjs-dist`、`vue-virtual-scroller`、`@vue-flow/*`）未安装时，宿主 Vite 插件 `apformOptionalPeers()` 解析到空模块。缺包不再在启动阶段拖垮整站；装上真实包后富交互自动可用
- 库构建把 `echarts` 标为 external，与其它可选 peer 一致

## 1.18.3

### Docs

- `ModelPicker` / playground：`mimo-v2.6-pro` 与 flash 同为全模态（不再写「编码」）

## 1.18.2

### Fixes

- `element-override`：primary/danger 实心 hover 排除 `.is-link` / `.is-text`，避免 SearchForm「收起/展开」hover 白字消失
- `MessageList` / `MessageBubble`：纵向 flex 下取消 `margin:auto` 收缩，列表用 `gap` 分行，对话气泡不再挤在中间
- `FlowPreviewShell`：画布区 `overflow:hidden` + 子项铺满，避免内容溢出盖住底栏按钮
- 版本：`SCHEMA_UI_VERSION` 改为从 `package.json` 派生；新增 `check:version` 门禁（gate / 发版 / 文档部署）

### Docs

- `BpmnFlowPreviewCanvas` demo：去掉错误的 480px 外包，对齐真实 `FlowPreviewCard` 用法
- `RagContextPanel` demo：`relative` 锚在 Composer 同级 dock，浮层不再贴顶裁切
- `ModelPicker` / `PromptOptimizeButton`：文档注明库不绑定模型；平台侧默认对话为 `mimo-v2.6-flash`
- playground `ModelPickerDemo`：示例列表对齐 Mimo Flash / Pro；修复源码字符串 `</script>` 截断 SFC

## 1.18.1

### Docs

- `CharacterViewsPreview` / `NodeResultPreview`：补 `doc.ts` 并登记 `componentDocs`
- playground：新增 `/character-views-preview`（同页演示直连组件与 `NodeResultPreview` + `character-views`）

## 1.18.0

### Features

- `resolveResultBlocks` / `NodeResultPreview`：新增 `character-views` 块，按角色名分组展示正/侧/背三视图（不再拍平进 `media` 网格）
- `CharacterViewsPreview`：角色名 + 带「正/侧/背」标签的缩略图行

### Consumers

- workflow-agent-xingyun：角色 → 三视图气泡按角色分组展示

## 1.17.3

### Docs

- 架构定位文档 + README/getting-started 明确 EP 能力面与 token 视觉

## 1.17.2

### Improvements

- `GeneratingPlaceholder`：出图占位更大、shimmer/脉冲更明显，默认比例 `4 / 3`

## 1.17.1

### Improvements

- （占位版本号；视觉增强见 1.17.2）

## 1.17.0

### Features

- `GeneratingPlaceholder`：对话「生成中」占位（`image` / `text` / `generic`），shimmer + 三点动画，避免进度文案当正文

### Consumers

- workflow-agent-xingyun：文生图 RUNNING 态接入

## 1.16.0

### Features

- `Composer.actionShape` / `PromptOptimizeButton.shape`: `square` | `round`，应用侧控制操作按钮外形（平台方块 / 终端圆形）

### Consumers

- schema-platform AI：`action-shape="square"` / `shape="square"`
- workflow-agent-xingyun：默认 `round`


## 1.15.1

### Fixes

- `NodeResultPreview`：显式传入空 `blocks` 时不再回落解析 `data`，避免应用侧过滤后误显「无输出」

## 1.15.0

### Features

- `resolveResultBlocks` / `NodeResultPreview` 支持应用侧可控预览：
  - `audience?: 'operator' | 'user'`（默认 `operator`，兼容节点调试）
  - `includeLeftoverFields` / `includeFallbackFieldTables` 细粒度覆盖
  - `audience: 'user'` 时不输出「其他字段」与 images 等 fallback 元数据表，仅保留 media / 正文 / 剧本等对人可读结果
- `extractBusinessResultTables` 新增 `includeFallbackFieldTables` 选项

### Consumers

- workflow-agent-xingyun：聊天气泡 `audience: 'user'`

## 1.14.2

### Fixes

- `normalizeNodeOutput`：有 `imageUrls` 时跳过 `portraitUrls` / 三视图镜像字段，避免落库后 CDN 与平台 URL 同图双份预览
- 视频形态优先采平台 `mediaUrls`（video hint），避免 CDN `videoUrl` 与平台 URL 双份且误判为图片

### Consumers

- schema-platform：`editor` / `flow` / `ua` / `ai/app` → `@apform-ui/core@^1.14.2`

## 1.13.0

### Features

- 新增 `PromptOptimizeButton`：提示词优化 ✨ 纯 UI 按钮
- `Composer` 支持 `promptOptimize: { request, tooltip? }`，注入后在发送左侧渲染默认 ✨
- 新增 `#optimize` scoped slot（`text / setText / disabled / loading / optimize`）
- `#actions` scoped 透出 `canSend / send / optimizeProps`
- 新增 `optimize-error` 事件；`defineExpose({ getText, setText, optimize })`

### Consumers

- schema-platform：`editor` / `flow` / `ua` / `ai/app` / `forum-app` → `@apform-ui/core@^1.13.0`
- workflow-agent-xingyun / workflow-agent-chat → `@apform-ui/core@^1.13.0`

## 1.11.1

### Docs

- 根 README 与 `packages/core/README.md` 对齐多入口、peers、组件清单与样式路径
- 新增 `docs/guide/getting-started.md`、`docs/guide/migration.md`
- playground Overview 标明三入口用法；补 `BpmnFlowPreviewCanvas` API 元数据

### Fixes

- 导出 `@apform-ui/core/chat.css`、`@apform-ui/core/bpmn.css`（产物此前已构建，此前未进 `exports`）

## 1.11.0

### Features

- 多入口拆分：`@apform-ui/core`（通用）、`@apform-ui/core/chat`（对话轻量）、`@apform-ui/core/bpmn`（BPMN 预览）
- `BpmnFlowPreviewCanvas` 迁出主入口，仅从 `/bpmn` 导出；`@vue-flow/*` 为 optional peer
- 对话场景可避免将 vue-flow 打进业务包

### Notes

- 消费者：对话请改从 `@apform-ui/core/chat` 引入；BPMN 请改从 `@apform-ui/core/bpmn` 并安装 vue-flow peers
- 样式：`1.11.0` 可用 `style.css`；按入口拆分的 `chat.css` / `bpmn.css` 请升至 `^1.11.1`

## 1.8.0

### Features

- 监控组件套件（Vigil）：`TimeRangePicker`、`MetricChart`、`StatCard`、`SeverityBadge`、`ServiceGrid`、`StatusTimeline`、`LogStream`、`ThresholdSlider`
- 新增 `useRealtime`（同 URL 复用 WS、指数退避、心跳、按 projectId 过滤）
- 新增 `CHART_COLORS` / `formatMetricValue`；`echarts` 为 optional peer
- 设计令牌：`--apf-*` 为规范名，`--color-*` 等为兼容别名

### Fixes

- MetricChart：loading 结束后正确初始化；`replaceMerge: ['series']`；清理 ResizeObserver
- LogStream：unshift 滚动补偿；固定行高 + 侧栏展示 payload；`reach-bottom` 加载更早
- useRealtime：实例 handler 卸载清理；多 project 订阅隔离
- TimeRangePicker：自定义面板回填；StatCard：仅无 `to` 时 emit click

### Docs

- `docs/guide/monitoring-components.md` 规格文档
- playground「监控」分组 + demos
- README 组件清单 / 主题令牌说明更新

### Notes

- npm 消费请升至 `^1.8.0`；MetricChart 需自行安装 `echarts`

## 1.7.0

### Features

- Message 预览链路修复：`MessageBubble` 内嵌 `AttachmentPreviewModal`，摘要传入 `attachments`，支持 `attachmentId` 匹配与不可点 hint
- `AttachmentPreviewModal`：图片缩放/滚轮、真正下载、PDF 走 `PdfPreviewCard`
- `PdfPreviewCard` / `ExcelPreviewCard`：optional peer `pdfjs-dist` / `xlsx` 富交互，无 peer 回退壳
- `DocumentPreviewPanel` 默认接入增强预览卡
- 新增 `AppUserPanel`、`SliderCaptcha`（`fetchCaptcha` 注入）
- 新增 `useClipboard`；`HintText` 支持 `content` prop（FieldTip 兼容）

### Docs

- **主迭代设计文档闭合**（2026-09-05）：C3/C4、Batch5、其余未入库 B 级一律不做；后续另开设计

### Notes

- 消费者：同仓 `file:` 直连源码；会议系统等 npm 消费请升至 `^1.7.0`

## 1.6.1

- PdfPreviewCard / ExcelPreviewCard 入库（iframe / props 壳）
