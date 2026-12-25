# Changelog

> `@apform-ui/core` 独立版本日志。完整叙事以 [`../../CHANGELOG.md`](../../CHANGELOG.md) 为准；本文件与 `package.json` version 同步维护。

## 1.25.0 — 2026-12-25

- 新增 Element Plus、图标与语言的统一按需出口
- 为独立 Vue 应用提供作用域样式和弹层上下文
- 增强弹框、搜索、分页和表格操作

## 1.24.0 — 2026-12-16

### Features

- 新增 `@apform-ui/core/chart` 独立入口，导出 `chartPalette()`、`resolveChartPalette()` 与 `ChartPalette`，供 `MetricChart` 与 `@apform-ui/themes` 共用

### Fixes

- 清理 43 个组件文件中的 125 处独立 hex 与 61 处 rgba；组件样式全部改用 `--apf-*` 与 `color-mix()`，主题契约门禁改为零容忍
- `MetricChart` 与 `@apform-ui/themes` 统一使用唯一 `chartPalette()` 实现，消除重复 CSS 读取与 fallback 常量
- `@apform-ui/themes@2.1.0` 同步发布，peer 要求 `@apform-ui/core >=1.24.0 <2.0.0`

## 1.23.0 — 2026-12-15

### Features

- 六档主色阶梯改为 `@supports (color: color-mix(...))` 派生；静态 hex fallback 与派生值对齐
- `--el-color-primary-light-3/5/7/8/9`、`--el-color-primary-dark-2` 改为引用 `--color-primary-*`，删除 6 处硬编码
- `--apf-color-primary-bg-light` 改为 `--apf-color-primary-lighter` 别名；`-hover` / `-light` / `-lighter` 保持显式设计值
- `:root, [data-theme]` 重算派生与 Layer B/C 别名，支持子树 `data-theme` 主题
- `core` 与 `core/chat` JS 入口自动引入 `tokens.css`；`style.css` +17.5 KB、`chat.css` +16.6 KB
- `MetricChart` 新增 `palette` prop；缺省读取 `--apf-*` 并回落 `CHART_COLORS`，主题变化时刷新
- `@apform-ui/themes@2.0.0` 同步发布（重建已发布的 1.0.0 占位包）：契约 manifest、派生 CSS、暗色/品牌预设、插件与防 FOUC 脚本

### Breaking

- 删除 `core/theme/dark.css` 与 `./theme/*` export；改用 `@apform-ui/themes/dark.css` 或 `@apform-ui/themes/themes.css`

### Fixes

- 修正 13 个未登记 `--apf-*` 引用（`--apf-border-color`、`--apf-bg-surface-muted` 等）到已登记 token
- 补齐 sub-build dts 声明的 `env.d.ts` / `shims-vue-virtual-scroller.d.ts`
- `JsonDetailDialog` 直接引用 `NodeResultPreview.vue`，消除 playground 动态分包循环依赖警告

## 1.22.6 — 2026-11-24

- 文档：peer 表述改为精确依赖
- 同步 core README 版本号与 npm
- 去除「钉死」话术

## 1.22.5 — 2026-11-24

- 审查四线：视觉铁律门禁
- Chat --c-* 归一到 --apf-*
- 19 个浅 doc.ts 补齐
- token 迁移指南

## 1.22.4 — 2026-11-24

- 审查跟进：监控文档去彩条描述
- ApprovalCard/StatCard doc
- AppUserPanel/SuggestionCard 色值对齐品牌 token

## 1.22.3 — 2026-11-24

- 去掉 ApprovalCard/内联审批/LogStream/blockquote 左侧彩条，统一为状态点与克制边框

## 1.22.2 — 2026-11-24

- ServiceGrid/StatCard 去掉左侧彩条，改为状态点与克制边框

## 1.22.1 — 2026-11-24

- 修复 InputNumber 右侧步进上下键高度不均（ThresholdSlider / element-override）

## 1.22.0 — 2026-11-24

### 破坏性变更

- 无。仍兼容 1.21.x 消费方式；`element-plus` 继续钉 `2.14.2`。

### 新增

- npm 包内 `LICENSE`、`sideEffects`、完整 `exports`（含 `./vite` types、`./package.json`）
- 发版辅助：`pnpm scan:sensitive` / `pnpm verify:pack` / `pnpm css:size`；CI 四关与 Dependabot
- 指南与场景页：兼容矩阵、SSR、optional peer、浏览器、Token、FAQ、选型、i18n、a11y；五场景整页拼法
- Top 高频组件 `doc.ts` 深化；`examples/vite-minimal` 试玩模板；`ROADMAP.md` / 运营清单

### 修复

- CONTRIBUTING 与对外发布清单对齐（允许场景指南；禁止内嵌 StackBlitz）

### 废弃

- 无 API 废弃。WorkBuddy 专家包明确后置，不在本版本交付。

## 1.21.3 — 2026-11-19

- 发版流水线：`pnpm release` = publish + 强制部署/校验 pyflow 文档站
- `postpublish` 安全网：裸 npm publish 仍同步文档

## 1.21.2 — 2026-11-19

- 重发 1.21.1（npm 暂存未放行）

## 1.21.1 — 2026-11-19

- Playground：ExpertPicker / CitationBlock 文档页
- 组件 Doc 元数据补充默认可空专家与 playground 路径

## 1.21.0 — 2026-11-18

- 新增 CitationBlock
- 专家回答引用/出处结构化展示

## 1.20.1 — 2026-11-18

- 跟进 1.20.0 npm 暂存未放行
- 重发 ExpertPicker 交付

## 1.20.0 — 2026-11-18

- 新增 Chat ExpertPicker
- 与 ModelPicker 同形态供澄语 Composer 工具行

## 1.19.0 — 2026-10-09

- 可选 peer 未安装时由 Vite 插件解析到空模块，缺包不再让整站在启动阶段失败

## 1.18.3 — 2026-09-22

- ModelPicker 文档：pro/flash 均为全模态

## 1.18.2 — 2026-09-22

### Fixes

- link/text 按钮 hover、MessageList 间距、FlowPreviewShell 溢出裁剪
- `SCHEMA_UI_VERSION` 与 `package.json` 同源 + `check:version`

详见 monorepo `ui/CHANGELOG.md` 同版本条目。
