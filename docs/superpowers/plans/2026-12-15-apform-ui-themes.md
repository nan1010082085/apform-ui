# @apform-ui/themes 重建计划

> **Status: RELEASED @2.0.0** — 2026-12-15 完成 core@1.23.0 / themes@2.0.0 发布与文档站上线；随后完成组件硬编码清零、`chartPalette` 单一实现、文档站可见主题切换/定制的修复闭环。设计真相源：`docs/superpowers/specs/2026-12-15-apform-ui-themes-design.md`

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** 把 `@apform-ui/themes` 从占位包重建为「主题契约 + 派生 CSS + 预置主题 + 轻量切换器」，使宿主覆盖 5 个 CSS 变量即完成品牌换肤，并使暗色主题对全部 163 个 `--apf-*` 生效。

**Architecture:** 默认值仍只由 `core/src/tokens/tokens.css` 声明（themes 不重复默认值）；themes 只增加两类规则 —— 派生层（`@supports (color: color-mix(...))` 内把六档阶梯与 `--el-*` 桥接改为引用主色）与预设层（`[data-theme="x"]` 覆盖）。颜色真相在 CSS，插件只负责切换、持久化、系统偏好、防 FOUC、图表色板读取。

**Tech Stack:** TypeScript 5.7、Vite 6 lib（对齐 `packages/plugins`）、Vitest 3、Node 22、Vue 3.5（仅插件入口）。

**Spec:** `docs/superpowers/specs/2026-12-15-apform-ui-themes-design.md`

---

## Global Constraints

- **单一真相源**：`--apf-*` 是唯一命名空间；themes **禁止**引入新前缀、**禁止**复制 core 的默认值（反目标 A2）。
- **颜色不靠 JS 算**：首屏颜色必须由静态 CSS 决定（反目标 A3）；JS 只补 CSS 算不了的 `-rgb` 与图表读取。
- **物理删除旧物**：core 的 `theme/dark.css` 与 `"./theme/*"` export 直接删除，不做"新旧并存"（仓库原则）。
- **不加 `@layer`**：本次不重构级联，见 Spec §9 P2。
- **不跨项目**：只在 `ui/` 内改动；四个业务 app 的接入是独立工作项（Spec §6.3）。
- **门禁先行**：契约 gate 先于实现落地，后续每个 PR 必须 `pnpm gate` 全绿。
- 发版走 `pnpm release`（`scripts/publish-with-docs.sh`），禁止手搓 `npm publish`。

---

## 已决决策（2026-12-15 用户批准，直接按此实现，不再询问）

| # | 决定 | 后果（写代码时照做） |
|---|---|---|
| **D1** | `-hover` / `-light` / `-lighter` **保持显式设计值，不参与派生** | 派生层只有六条 EP 阶梯；`brand-example` 保持 5 变量；`-bg-light` 改为 `var(--apf-color-primary-lighter)` |
| **D2** | 暗色预置主色 **`#409eff`**；品牌暗色作为第二个示例 preset `brand-dark` | `presets/dark.json` 主色 `#409eff`；新增 `presets/brand-dark-example.json`（`extends: "dark"` + 5 变量）；`compile` 支持 `extends` |

---

## File Structure（ui/packages/themes）

| 路径 | 职责 |
|---|---|
| `manifest/tokens.json` | 契约源（163 个 `--apf-*` + 别名 + 派生公式）；gate 与 docs 直接读取，无需构建 |
| `presets/light.json` | 仅 `{ id, colorScheme }`，无覆盖 |
| `presets/dark.json` | 暗色差异项（收编 `core/src/theme/dark.css`），主色 `#409eff` |
| `presets/brand-example.json` | 换色示例：5 个变量（D1 口径） |
| `presets/brand-dark-example.json` | 品牌暗色示例：`extends: "dark"` + 5 个变量 |
| `src/types.ts` | `TokenEntry` / `DerivedRule` / `ThemePreset` |
| `src/derive.ts` | 颜色数学：`mixHex` / `hexToRgb`（唯一实现，compile 与 plugin 共用） |
| `src/compile.ts` | manifest + presets → `dist/{derive,light,dark,themes}.css` |
| `src/build.ts` | `buildThemeCss({ selector, seed })` → 宿主静态 CSS 串 |
| `src/plugin.ts` | `createThemePlugin` / `useTheme` |
| `src/ssr.ts` | `themeInitScript()` 内联防 FOUC 脚本 |
| `src/chart.ts` | 转发 `@apform-ui/core/chart` 的唯一 `chartPalette` 实现 |
| `src/index.ts` | 公开出口 |
| `scripts/build-css.mjs` | Node 入口调 `compile.ts` |
| `scripts/bootstrap-manifest.mjs` | 一次性：解析 core `tokens.css` 生成 manifest 骨架 |
| `dist/` | `index.js`、`*.d.ts`、`derive.css`、`light.css`、`dark.css`、`themes.css`、`tokens.json` |

---

## Phase 0 — 契约与门禁（先立规矩）

### Task 0.1 manifest 骨架生成

- [x] 写 `ui/scripts/bootstrap-manifest.mjs`：解析 `packages/core/src/tokens/tokens.css`，按 `--apf-*` 声明生成条目（`name` / `default` / `aliases` 从 Layer B 反查），输出 `packages/themes/manifest/tokens.json`
- [x] 人工校准：为 6 档主色阶梯填 `derived: { fn:'mix', of:'--apf-color-primary', weight, with }`；5 个 `-rgb` 填 `fn:'rgb'`；Layer C `--c-*` 填 `fn:'alias'`
- [x] 校验条目数 = 163，且 `aliases` 覆盖 Layer B 全部 163 条
- [x] 为每条填 `group`（color/text/bg/border/fill/input/shadow/size/radius/space/font/motion/z）与 `type`

**验收**：`node -e "const m=require('./packages/themes/manifest/tokens.json'); console.log(m.tokens.length)"` 输出 `163`；随机抽 10 条与 `tokens.css` 默认值逐一比对一致。

### Task 0.2 契约 gate

- [x] 写 `ui/scripts/check-theme-contract.mjs`，四类检查：
  1. core 源码里每个 `var(--apf-*)` 名称必须存在于 manifest
  2. manifest 每个 `--apf-*` 必须在 `core/src/tokens/tokens.css` 有声明（或标记 `declaredIn: 'preset'`）
  3. `core/styles/element-override.css` 中 `--el-*: #hex` 硬编码 → 失败（必须引用 token）
  4. 组件样式硬编码色零容忍：任何独立 hex/rgba 直接失败，不保留存量基线
- [x] 清理 43 个组件文件中的 125 处 hex 与 61 处 rgba，并删除 `theme-hardcoded-baseline.json`
- [x] 根 `package.json` 加 `"check:theme-contract": "node scripts/check-theme-contract.mjs"`，并挂进 `gate` 链（`check:visual` 之后）
- [x] 自测：临时在任一组件加 `color: #abcdef;` → 期望 `exit 1`；移除后 `exit 0`

**验收**：`pnpm check:theme-contract` 在干净树上 exit 0；负向自测 exit 1 且给出文件:行号。

---

## Phase 1 — core 派生层（让"改一个变量"真正成立）

> 依赖 Phase 0 的 manifest 已锁定公式。本阶段只改 `packages/core`。

### Task 1.1 六档阶梯改为派生

- [x] `packages/core/src/tokens/tokens.css:49-54`：保留静态 hex 作 fallback，追加 `@supports (color: color-mix(in srgb, red 50%, white))` 块
- [x] 选择器用 `:root, [data-theme]`（**不是**只 `:root`）——保证子树 `data-theme` 能就地重算（Spec §5.4）
- [x] 六条规则：
  ```css
  --apf-color-primary-light-3: color-mix(in srgb, var(--apf-color-primary) 70%, #fff);
  --apf-color-primary-light-5: color-mix(in srgb, var(--apf-color-primary) 50%, #fff);
  --apf-color-primary-light-7: color-mix(in srgb, var(--apf-color-primary) 30%, #fff);
  --apf-color-primary-light-8: color-mix(in srgb, var(--apf-color-primary) 20%, #fff);
  --apf-color-primary-light-9: color-mix(in srgb, var(--apf-color-primary) 10%, #fff);
  --apf-color-primary-dark-2:  color-mix(in srgb, var(--apf-color-primary) 80%, #000);
  ```
- [x] `--apf-color-primary-bg-light` 改为 `var(--apf-color-primary-lighter)`（默认值不变，仍是 `#EEF5FF`）
- [x] **不要动** `-primary-hover` / `-primary-light` / `-primary-lighter`：三者是设计值，保持静态 hex（决策 D1；旧文"`-lighter` 指向 `light-9`"作废）

**验收**：`pnpm --filter @apform-ui/core test` 通过；在 playground devtools 改 `--apf-color-primary: #7C3AED`，六档 `getComputedStyle` 读出紫系值。

### Task 1.2 EP 桥接去硬编码

- [x] `packages/core/styles/element-override.css:21-26`：`--el-color-primary-light-3/5/7/8/9`、`--el-color-primary-dark-2` 改为 `var(--color-primary-light-3/…)`
- [x] 保留 `--el-color-primary` / `-rgb` 的既有 `var()` 映射，不动

**验收**：该文件内 `--el-color-primary*` 无任何 `#hex`（Task 0.2 检查项 3 覆盖）；改主色后 `el-button` hover 背景跟随。

### Task 1.3 token 自动到位（解决业务 app 0 声明）

- [x] `packages/core/src/index.ts` 顶部加 `import './tokens/tokens.css'`
- [x] `packages/core/src/chat.ts` 顶部加同句（`design-tokens.css` 经 `@import` 去重，勿重复引）
- [x] `packages/core/src/bpmn.ts` 不加（画布不需要完整令牌）
- [x] 重建后确认 `dist/apform-ui.css`、`dist/chat.css` 各含 `--apf-color-primary` 声明
- [x] 更新 `docs/guide/css-size.json` 基线（预期 style.css +约 16 KB），并在 CHANGELOG 记录增量

**验收**：`grep -c -- '--apf-color-primary:' packages/core/dist/apform-ui.css` 输出 `1`；`pnpm css:size` 基线刷新且 commit 中含说明。

### Task 1.4 图表色板改读 CSS

- [x] `src/tokens/index.ts`：`COLORS` / `CHART_COLORS` 保留但标注为 fallback 常量
- [x] `MetricChart.vue:15,97,119,143-188`：改为 `chartPalette()`（Phase 3 交付）；本阶段先把调用点抽成 `const palette = computed(() => props.palette ?? CHART_COLORS)` 便于替换
- [x] 补单测：`palette` 缺省时仍走 `CHART_COLORS`

**验收**：`pnpm --filter @apform-ui/core test` 通过；`MetricChart` 不直接 import `CHART_COLORS`（改由 props/注入）。

---

## Phase 2 — themes 包骨架与编译

### Task 2.1 包骨架

- [x] `packages/themes/package.json` 重写：`version: 2.0.0`（1.0.0 已发布占位，按 breaking 升 major）、`type: module`、`files: ["dist","manifest","presets","README.md","LICENSE"]`
- [x] `peerDependencies`: `{ "@apform-ui/core": ">=1.23.0 <2.0.0", "vue": "^3.5.0" }`；`@apform-ui/core/chart` 作为唯一图表色板实现的运行时入口
- [x] `exports`：
  ```json
  {
    ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" },
    "./derive.css": "./dist/derive.css",
    "./light.css": "./dist/light.css",
    "./dark.css": "./dist/dark.css",
    "./themes.css": "./dist/themes.css",
    "./tokens.json": "./dist/tokens.json",
    "./presets/*.json": "./presets/*.json"
  }
  ```
- [x] `scripts`: `build` = `vite build && node scripts/build-css.mjs`，`test` = `vitest run`
- [x] `vite.config.ts` 对齐 `packages/plugins/vite.config.ts`（external: `vue`），入口 `src/index.ts`

**验收**：`pnpm --filter @apform-ui/themes build` 产出 `dist/index.js` + `dist/index.d.ts` + 四个 CSS + `tokens.json`。

### Task 2.2 颜色数学（TDD）

- [x] 先写测试 `src/derive.spec.ts`，用当前值做黄金样本：
  - `mixHex('#0060A2', '#ffffff', 0.7) === '#4d90be'`（实施校准：sRGB 8-bit 舍入）
  - `mixHex('#0060A2', '#000000', 0.8) === '#004d82'`
  - `hexToRgb('#0060A2') === '0, 96, 162'`
- [x] 实现 `src/derive.ts`：`mixHex(base, other, weight)` 采用 `Math.round` 逐通道（与 SCSS `mix()` 对齐）
- [x] 边界用例：weight 0 → other、1 → base、非法 hex 抛错

**验收**：黄金样本三条全绿；`pnpm --filter @apform-ui/themes test` 通过。

### Task 2.3 编译器

- [x] `src/compile.ts`：读 manifest + presets，输出
  - `derive.css`：`@supports` 块 + `:root, [data-theme]` 的 `mix` / `alias` 规则
  - `light.css`：`[data-theme="light"] { color-scheme: light }`（无覆盖）
  - `dark.css`：`[data-theme="dark"], html.dark { color-scheme: dark; …差异项 }`
  - `examples.css`：由 `brand-example.json` / `brand-dark-example.json` 生成 `[data-theme="brand"]` / `[data-theme="brand-dark"]` 两块
  - `themes.css`：`@import './derive.css'; @import './light.css'; @import './dark.css'; @import './examples.css';`
  - `tokens.json`：manifest 原样副本
- [x] 支持 `extends`：先铺父预设（递归，禁止环）声明，再叠自身 `overrides`；父 id 不存在 → 构建期抛错
- [x] 输出**稳定排序**（按 manifest 顺序），保证 diff 可读
- [x] 单测：快照比对 `derive.css`；断言 `dark.css` / `examples.css` 覆盖的 token 全部在 manifest 内；`brand-dark` 的最终声明集 = `dark` 声明集 ∪ 自身 5 条

**验收**：`pnpm --filter @apform-ui/themes test` 通过；`dist/dark.css` 中每个变量名都能在 `manifest/tokens.json` 找到。

### Task 2.4 预设内容

- [x] `presets/dark.json`：从 `packages/core/src/theme/dark.css` 提取差异，映射到 `--apf-*`（不复用 Layer B 值）；主色取 **`#409eff`**，`-rgb` 取 `64, 158, 255`（决策 D2）
- [x] 覆盖范围必须含：color 阶梯、text、bg、border、fill、input、shadow、scrollbar
- [x] 暗色预设**不得**改写 `-hover` / `-light` / `-lighter` 的派生关系：要么保留设计值，要么给出该主题下显式值（决策 D1）
- [x] `presets/brand-example.json`：`{ "id": "brand", "colorScheme": "light", "overrides": { "--apf-color-primary": "#7C3AED", "--apf-color-primary-rgb": "124, 58, 237", "--apf-color-primary-hover": "#8F5BF2", "--apf-color-primary-light": "#8F5BF2", "--apf-color-primary-lighter": "#F3EEFF" } }`
- [x] `presets/brand-dark-example.json`：`{ "id": "brand-dark", "label": "品牌暗色", "colorScheme": "dark", "extends": "dark", "overrides": { 同 5 个 key，暗色取值见 Spec §5.5 } }`
- [x] 断言：两个示例的 `overrides` 都只有 5 个变量（守护"最小换肤集"承诺）

**验收**：`pnpm --filter @apform-ui/themes test` 通过；`dark.json` 变量数 ≤ manifest 中 color/text/bg/border/fill/input/shadow 组总数；`dist/examples.css` 里 `brand-dark` 块含 `dark` 全部声明 + 5 条覆盖。

---

## Phase 3 — 运行时

### Task 3.1 插件

- [x] `src/plugin.ts`：`createThemePlugin(opts)` 返回 Vue Plugin；`install` 时读 `storageKey` → 默认取 `defaultTheme`；`followSystem` 且有 dark 预设时读 `matchMedia('(prefers-color-scheme: dark)')` 并监听变化
- [x] 设置 `target.setAttribute(attribute, id)`；`colorScheme === 'dark'` 时同步 `target.classList.toggle('dark', true)`（EP 互操作）
- [x] `setTheme` 写 `localStorage`（`storageKey === false` 时跳过）
- [x] `useTheme()` 通过 `inject` 取上下文；未安装插件时抛明确错误（不静默兜底）
- [x] 单测（happy-dom）：默认主题、持久化读取、系统偏好、`toggle` 往返、卸载移除监听

**验收**：`pnpm --filter @apform-ui/themes test` 通过；单测覆盖 5 条路径。

### Task 3.2 防 FOUC 脚本

- [x] `src/ssr.ts`：`themeInitScript()` 返回 `<script>` 内联串（读 localStorage + `prefers-color-scheme` → 写 `data-theme` + `.dark`），与插件共用同一份解析逻辑
- [x] 脚本必须可安全内联（无 `</script>` 注入面；对取值做白名单校验）
- [x] 单测：生成的串在 happy-dom 执行后 `documentElement.dataset.theme` 正确

**验收**：单测三条（存 light / 存 dark / 无存储跟随系统）全绿。

### Task 3.3 图表色板

- [x] `packages/core/src/tokens/chartPalette.ts`：唯一 `chartPalette(el = document.documentElement)` 用 `getComputedStyle` 读 `--apf-color-primary/success/warning/danger/info`、`--apf-border-base`、`--apf-border-light`、`--apf-bg-white`、`--apf-text-title`，返回 `CHART_COLORS` 同形状对象（含 `series` 8 色）
- [x] 新增 `packages/core/src/chart.ts` 独立入口 `@apform-ui/core/chart`
- [x] `packages/themes/src/chart.ts` 只 re-export core 的 `chartPalette`，并增加“同一函数引用”单测
- [x] `series` 前三色取 primary/success/warning，其余保留现有静态扩展色
- [x] 单测（jsdom+注入内联样式）：赋值后读出的值等于注入值
- [x] 回填 Phase 1 Task 1.4：`MetricChart` 改用 `chartPalette()`

**验收**：core 单测通过；暗色页面下 `chartPalette().tooltipBg` 返回深色。

> 实施校准：唯一实现位于 `@apform-ui/core/chart`；`MetricChart` 直接调用它，`@apform-ui/themes` 的公开 `chartPalette` 直接 re-export 同一函数，避免 core 反向依赖 themes，也避免两份读取/fallback 逻辑漂移。

---

## Phase 4 — 收编暗色与清场

### Task 4.1 删除 core 旧暗色

- [x] 删 `packages/core/src/theme/dark.css`
- [x] 删 `packages/core/package.json` 的 `"./theme/*"` export，`files` 中移除 `"src/theme"`
- [x] `playground/src/main.ts:9` 改 `import '@apform-ui/themes/dark.css'`，并补 `@apform-ui/themes/derive.css`
- [x] playground `App.vue:39-40` 的 `dataset.theme` 切换改用 `useTheme()`（或保留手写，但需同时切 `.dark` class）
- [x] CHANGELOG 记 `BREAKING(theme)`：`@apform-ui/core/theme/dark.css` → `@apform-ui/themes/dark.css`

**验收**：`grep -rn "core/theme" ui/ --include=*.ts --include=*.vue` 无结果（除 CHANGELOG/迁移文档）；`pnpm docs:build` 通过。

### Task 4.2 playground 换肤对照页

- [x] 新增 `playground/src/views/guide/ThemingDemo.vue`，路由 `/guide/theming`
- [x] 页面顶部提供主题切换（`light` / `dark` / `brand` / `brand-dark`），其中后两个来自 `@apform-ui/themes/examples.css`
- [x] 页面提供 5 个输入框（primary / rgb / hover / light / lighter），实时写 `document.documentElement.style.setProperty`
- [x] 文档站顶栏新增可见「主题」菜单（预设切换 + 定制主题入口）；文档外壳、示例区与 API 表消费 `--apf-*`；定制页增加取色器、快捷品牌配色、CSS 预览与复制
- [x] 放置 `el-button`（default/hover/disabled/link）、`el-tag`（plain）、`el-switch`、`el-pagination`、`el-input` 作为联动画布
- [x] 额外放一块浅底卡片（用 `--apf-color-primary-bg-light`）与一行 hover 态按钮，用来肉眼确认 D1：换主色后 hover 与浅底必须同时跟随，且默认品牌下二者外观与改前一致
- [x] 侧栏指南链接指向 `docs/guide/themes.md`（Phase 5 产出）

**验收**：人工验收 V1（Spec §8）；截图存档到 PR。

---

## Phase 5 — 文档与发版

### Task 5.1 指南文档

- [x] 新增 `docs/guide/themes.md`：定位与边界、最小换肤集（5 变量及"为什么 hover/light/lighter 不派生"）、作用域用法、暗色接入、插件用法、`chartPalette`、`buildThemeCss`（SSR）、两个示例预设（`brand` / `brand-dark`，含 `extends` 写法）
- [x] 文档中的 token 表格**由 `manifest/tokens.json` 生成**（`scripts/gen-theme-docs.mjs`），禁止手抄
- [x] 更新 `docs/guide/tokens.md`：把"在 `:root` 覆盖 `--apf-color-primary` 即可"改为指向 `themes.md` 的完整口径
- [x] 更新 `docs/guide/browsers.md`：基线改为实际情况（`color-mix` 需 Chrome 111 / Safari 16.2），并说明 fallback 行为
- [x] 更新 `packages/core/README.md` 主题段与仓库根 `README.md` 包表

**验收**：`pnpm check:shallow-docs` 通过；`themes.md` 中每个变量名都能在 manifest 命中。

### Task 5.2 门禁与版本同步

- [x] `scripts/check-version-sync.mjs` 扩展到 `@apform-ui/themes`（README「当前版本」与 `package.json` 一致）
- [x] `scripts/pre-publish-check.sh` 确认 `themes` 分支可用（`check:themes` 已存在但未验证）
- [x] `pnpm gate` 全绿，含新增 `check:theme-contract`

**验收**：`pnpm gate` exit 0。

### Task 5.3 发版

- [x] `packages/core` bump `1.22.6 → 1.23.0`，`packages/themes` 置 `2.0.0`
- [x] `pnpm release`（gate → npm publish core → 文档站部署）
- [x] themes 首次发布：`cd packages/themes && npm publish --access public`（确认 `dist/` 完整）
- [x] `npm view @apform-ui/themes dist-tags` 与 `npm view @apform-ui/core version` 核对
- [x] 发版说明标注：**四个业务 app 需升级 core 到 1.23.0 才会自动带上 `--apf-*`**（Spec §6.3）
- 版本决策（2026-12-15）：npm 已存在 `@apform-ui/themes@1.0.0`（2026-08-27 发布），用户确认按 breaking 变更发布 `@apform-ui/themes@2.0.0`

**验收**：两个包 npm 可见；文档站 `pyflow.icu/schema-platform/apform-ui/guide/theming` 可访问且换肤 demo 可用。

---

## Out of Scope（独立工作项，不在本计划内）

| 事项 | 归属 | 前置 |
|---|---|---|
| editor / flow / ua / ai 升级 core 至 `^1.23.0` 并验证 token 生效 | 业务仓 | 本计划 Phase 5 完成 |
| `@layer apf.tokens/theme/components` 级联重构 | 下一迭代 | Spec §9 P2 |
| 主题设计器 / 可视化编辑器 | 独立产品 | — |

---

## 回滚策略

| 步骤 | 回滚 |
|---|---|
| Phase 1（core 派生层） | 单 commit 还原 `tokens.css` / `element-override.css`；静态 hex 仍在，功能不受影响 |
| Phase 1 Task 1.3（token 进 dist） | 移除两行 import 即回到现状 |
| Phase 4 Task 4.1（删 dark.css） | `git revert` 该 commit；`playground` 引用一并恢复 |
| 发版后 | 发布 patch 版本回退行为；不做 `npm unpublish` |
