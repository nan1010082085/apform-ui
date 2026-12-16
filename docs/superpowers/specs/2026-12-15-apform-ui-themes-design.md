# @apform-ui/themes 设计文档

> Status: **IMPLEMENTED — 2026-12-15**
> 日期：2026-12-15
> 关联：`@apform-ui/core@1.23.0`、`@apform-ui/themes@2.0.0`、`docs/guide/themes.md`、`docs/guide/tokens.md`、`docs/guide/architecture.md`
> 计划：`docs/superpowers/plans/2026-12-15-apform-ui-themes.md`

---

## 1. 意图（Intent）与结论

**宿主能不能只靠 CSS 覆盖达成自定义主题？能，但当前缺三样东西：** 一份覆盖清单、一套派生关系、一个主题作用域约定。三者都在 `--apf-*` 变量体系内，所以答案不是"再加一层运行时主题引擎"，而是**把已有的令牌体系补成一份可验证的契约**。

`@apform-ui/themes` 的定位因此是：

> **主题契约 + 主题产物 + 运行时切换器。**
> 颜色真相永远在 CSS 变量里；插件只负责"切"和"读"，不负责"算"。

为什么现在做：v1.22 已把 `--apf-*` 定为唯一真相源（`tokens.css` Layer A 163 个 token），但派生阶梯是硬编码 hex（`tokens.css:42-54`、`element-override.css:19-26`），导致"改主色"只改了扁平部分，hover / plain / disabled / EP 组件仍是旧品牌蓝。`@apform-ui/themes@1.0.0` 是 2026-08 的 monorepo 占位，从未迭代、文档未收录，且只覆盖 Layer B（`themes/dark.css:10` 选择器是 `:root`，连切回都做不到）。core 另有一份 3651 行的 `src/theme/dark.css`（`:root[data-theme="dark"]`，0 处 `--apf-*`）。**同一件事有两份半成品，合并成一份是本次的核心动作。**

---

## 2. 目标 / 非目标 / 反目标

### 目标

| # | 目标 | 可验证 |
|---|---|---|
| G1 | 宿主覆盖 **5 个变量**完成品牌换肤，`-3/-5/-7/-8/-9/dark-2` 六档阶梯自动跟随 | playground「换肤对照」页改一个色值，EP 按钮 hover/plain/disabled 与 `el-tag` 全部联动 |
| G2 | 自定义主题可用 **CSS 选择器作用域**（整页或子树），无需重载 | `data-theme` 挂 `<html>` 与挂 `<div>` 两种都能生效 |
| G3 | 暗色主题对 **163 个 `--apf-*`** 完整生效（现在 0 处） | 暗色下 39 个引用 `--apf-*` 的组件全部变色 |
| G4 | 令牌契约**机器可验证**：core 新增未登记 token → gate 失败 | `pnpm check:theme-contract` |
| G5 | 切主题**无 FOUC**，SSR 可用 | `themeInitScript()` 注入 + SSR 首屏截图 |
| G6 | ECharts 色板跟随主题（补 CSS→canvas 的断桥） | 暗色下 `MetricChart` 轴线/提示/色序变深色 |

### 非目标（本次不做）

- **主题可视化编辑器 / 设计器 UI**（未来独立产品，不在本包）
- **组件级 token**（如 `--apf-button-bg`）：只到语义层；组件级定制属 core
- **CSS-in-JS / 运行时注入 `<style>`**：产物是静态 CSS
- **接管 Element Plus 结构样式**：只桥接 `--el-*` 变量，不写 EP 组件选择器
- **字体文件分发**：只给 `--apf-font-family-*` 变量
- **CSS `@layer` 重构**：会改变 4 个业务 app 的全局级联，需单独回归 → 见 §9 P2
- **业务 app 接入改造**（editor / flow / ua / ai 引 `tokens.css`）：独立工作项，见 §6.3

### 反目标（技术上做成了也算失败）

- **A1**：宿主被要求"跑一个构建脚本才能换色"——那等于没解决 G1。
- **A2**：themes 包自己声明一套默认值，与 core `tokens.css` 形成第二真相源。
- **A3**：主题依赖 JS 在运行时算色——首屏闪一下旧品牌色，且 SSR 不可用。
- **A4**：为了让暗色"看起来能跑"，继续保留 core 的 `theme/dark.css`。

---

## 3. 约束（来自现状）

| 约束 | 出处 | 影响 |
|---|---|---|
| `--apf-*` 是唯一真相源，Layer B/C 是别名 | `tokens.css` 注释、`docs/guide/tokens.md` | themes **不得**引入新前缀；只能消费/派生 `--apf-*` |
| 163 个 `--apf-*`，668 处引用，280 处无 fallback | 源码统计 | 漏一个 token 就有一个组件不跟随主题 |
| 组件内独立 hex / rgba 硬编码 | `src/components/**` | CSS 覆盖管不到；已清零并由零容忍 gate 防回归 |
| 图表色板是 JS 常量 | `src/tokens/index.ts:9,25`、`MetricChart.vue:15` | 必须提供运行时读取通道 |
| `element-plus` peer 精确 `2.14.2` | `packages/core/package.json` | `--el-color-primary-light-*` 阶梯公式固定，可安全按 EP 公式派生 |
| 业务 app 只引 `core/style.css`，**不引 `tokens.css`**；dist CSS 内 0 条 token 声明 | `editor|flow|ua|ai/app` 的 `main.ts` + dist 检查 | 不修这条，themes 装了也不生效 |
| 浏览器基线声明 Chrome 90 / Safari 15 | `docs/guide/browsers.md` | `color-mix()` 需 Chrome 111 / Safari 16.2，**基线已过期**（core 已有 39 处 `color-mix`） |
| 仓库原则：沉淀 = 物理删除旧规则 | `schema-platform/CLAUDE.md` | 不允许"新旧两套并存" |

---

## 4. 方案对比

### 方案 A：纯 CSS 变量覆盖（现状文档的做法）

宿主在 `:root` 覆盖 `--apf-color-primary`。

- ✅ 零成本、零依赖、SSR 天然可用
- ❌ **不成立**：六档阶梯与 `--el-color-primary-light-*` 都是硬编码 hex，hover/plain/disabled 不跟随；`-rgb` 无法从 hex 派生
- 判定：把它当"基线目标"，不当作方案

### 方案 B：运行时主题引擎（插件注入 `<style>` / CSS-in-JS）

插件在 `app.use()` 时按主题对象生成一套 CSS 注入 `<head>`。

- ✅ API 最舒适，能算任意派生（含 `-rgb`）
- ❌ 首屏 FOUC（A3）；SSR 首屏错色；样式表体积随主题数增长；与"CSS 即真相源"的既有架构冲突
- ❌ 覆盖粒度失控：注入样式必须与 core 选择器打优先级仗
- 判定：**拒绝**

### 方案 C：契约 + 派生 CSS + 静态预设 + 轻插件（采用）

1. **契约**：`tokens.json` 清单（名字/类型/默认/别名/是否派生/派生公式），由 core 的 `tokens.css` 引导生成并人工校准。
2. **派生**：`derive.css` 用 `color-mix()` 把六档阶梯与 `--el-color-*` 桥接改为引用主色，`@supports` 包裹、静态 hex 作 fallback —— 宿主只改主色即全联动。
3. **预设**：`presets/*.json` → 编译成 `[data-theme="x"]` 作用域的 CSS；`dark` 收编 core 的 `theme/dark.css`。
4. **插件**：`createThemePlugin` 只做 `data-theme` 切换 / 持久化 / `prefers-color-scheme` / 防 FOUC 脚本 / 图表色板读取；**不算色**。
5. **门禁**：`check:theme-contract` 守住"契约 ↔ 源码"不漂移。

- ✅ 满足 G1–G6；SSR 与无 JS 都可用（默认主题即静态 CSS）
- ✅ 保留"CSS 即真相源"，不新增运行时层
- ❌ `color-mix` 浏览器下限抬到 Chrome 111 / Safari 16.2 —— 用 `@supports` + 静态 fallback 兜住老浏览器（落后浏览器看到默认品牌色的正确画面，只是换色不联动）
- 判定：**采用**

---

## 5. 设计

### 5.1 分层

```
宿主 CSS（品牌覆盖，5 个变量，最后加载）
        ↓ 只写变量，不写选择器优先级
[data-theme="dark"|"brand-x"]   预设层（themes/presets）
        ↓
:root, [data-theme]             派生层（themes/derive.css，@supports color-mix）
        ↓
:root                          defaults（core/src/tokens/tokens.css —— 唯一默认值）
        ↓
--el-*                         EP 桥接（core/styles/element-override.css，改为引用）
```

关键取舍：**默认值只由 core 的 `tokens.css` 声明，themes 不重复声明任何默认值**（避免 A2）。themes 只增加"派生关系"和"作用域覆盖"两类规则。

### 5.2 契约：manifest schema

源文件 `packages/themes/manifest/tokens.json`（JSON 为源，便于 docs / 外部工具消费，且 gate 无需构建）：

```json
{
  "schemaVersion": 1,
  "coreRange": ">=1.23.0 <2.0.0",
  "tokens": [
    {
      "name": "--apf-color-primary",
      "group": "color",
      "type": "color",
      "default": "#0060A2",
      "aliases": ["--color-primary"],
      "derived": null,
      "doc": "品牌主色 — 换肤唯一必改项"
    },
    {
      "name": "--apf-color-primary-light-3",
      "group": "color",
      "type": "color",
      "default": "#4d90be",
      "aliases": ["--color-primary-light-3", "--el-color-primary-light-3"],
      "derived": { "fn": "mix", "of": "--apf-color-primary", "weight": 0.7, "with": "#ffffff" }
    },
    {
      "name": "--apf-color-primary-rgb",
      "group": "color",
      "type": "rgb-triplet",
      "default": "0, 96, 162",
      "aliases": ["--color-primary-rgb", "--el-color-primary-rgb"],
      "derived": { "fn": "rgb", "of": "--apf-color-primary" },
      "note": "CSS 无法派生，需插件/buildThemeCss 或宿主显式给"
    }
  ]
}
```

`derived.fn` 三值：

| fn | 含义 | 产物 |
|---|---|---|
| `mix` | `color-mix(in srgb, <of> <weight*100>%, <with>)` | `@supports` 内 CSS 规则 |
| `rgb` | 从 `of` 取 r,g,b | **仅 JS**：`buildThemeCss()` / 插件在挂载时按需写入 |
| `alias` | `var(<of>)` | `:root` 内 CSS 规则 |

派生公式按 sRGB 线性混色并做 8-bit 四舍五入（实施校准：`mix(#0060A2, white, 70%) = #4d90be`，`mix(#0060A2, black, 80%) = #004d82`；静态 hex fallback 同步为该值，避免 `@supports` 前后出现 ±1 色阶漂移）：

```
-light-3 = 70% primary + 30% white      -light-8 = 20% primary + 80% white
-light-5 = 50% / 50%                    -light-9 = 10% primary + 90% white
-light-7 = 30% / 70%                    -dark-2  = 80% primary + 20% black
```

### 5.3 最小换肤集（回答"到底要覆盖几个"）

| 必须 | 变量 | 说明 |
|---|---|---|
| ① | `--apf-color-primary` | 品牌主色 |
| ② | `--apf-color-primary-rgb` | `rgba()` 场景，CSS 算不了 |
| ③ | `--apf-color-primary-hover` | 设计值 `#4581E9`，**保持显式，不派生**（决策 D1） |
| ④ | `--apf-color-primary-light` | 设计值 `#4581E9`，**保持显式，不派生**（决策 D1） |
| ⑤ | `--apf-color-primary-lighter` | 设计值 `#EEF5FF`，**保持显式，不派生**（决策 D1） |

**自动跟随（不用写）**：`-light-3/5/7/8/9`、`-dark-2`、`-bg-light`(→`-lighter` 别名)、`--c-primary*`、`--el-color-primary*`。

**为什么 ③④⑤ 不派生（决策 D1）**：它们不是 EP 阶梯的另一档，而是品牌视觉设计值。

- `#4581E9`（hover/light）比 `light-3` 派生值 `#4d90be` 更亮更蓝；改为派生等于在默认品牌下改掉"最常被触碰的 hover 色"，属可见回归。
- `#EEF5FF`（lighter）与 `light-9` `#e6eff6` 不等：前者更饱和，是刻意选的浅底；派生会让所有浅底卡片（28 处 `-bg-light` 使用点）发灰。
- 语义上"主色 + 三个设计值"才是宿主的心智模型，派生只负责 EP 那套机械阶梯。宿主少填两个变量的收益，抵不上默认外观漂移。

配套修正（消除旧文自相矛盾）：`--apf-color-primary-bg-light` 由"指向 `-light-9`"改为 `var(--apf-color-primary-lighter)`——默认值不变（两者当前同为 `#EEF5FF`），宿主换主色后浅底随 ⑤ 一起走。原 C3 中"`-lighter` 指向 `light-9`"的写法作废。

> 这是"只用 CSS 覆盖能不能达成自定义主题"的诚实答案：**5 行，不是 1 行，也不是 1 个插件。**

### 5.4 选择器与级联

```css
/* 派生层：declared 在可能持有主题的元素上，才能就地解析 var(--apf-color-primary) */
@supports (color: color-mix(in srgb, red 50%, white)) {
  :root,
  [data-theme] {
    --apf-color-primary-light-3: color-mix(in srgb, var(--apf-color-primary) 70%, #fff);
    /* … */
    --apf-color-primary-rgb-fallback: 0, 0, 0; /* 不受影响，见 5.3 */
  }
}

/* 预设层 */
[data-theme="dark"],
html.dark {            /* EP 互操作：html.dark 仍生效 */
  color-scheme: dark;
  --apf-color-primary: #409eff;
  /* … 覆盖需要变的所有 --apf-* */
}

[data-theme="light"] { color-scheme: light; }  /* 无覆盖 = 回落到 :root 默认 */
```

**为什么派生块挂在 `:root, [data-theme]` 而不是只 `:root`**：自定义属性在**声明它的元素**上完成 `var()` 替换。只声明在 `:root` 时，子树 `data-theme` 换了主色，派生值不会重算。挂到 `[data-theme]` 后，子树元素重新声明派生属性，就地解析，主题可安全作用域化（G2）。

### 5.5 包结构

```
packages/themes/
├── package.json            # v2.0.0，peer @apform-ui/core（chartPalette 运行时转发 core/chart）
├── README.md
├── manifest/tokens.json    # 契约源（gate 直接读，不需构建）
├── presets/
│   ├── light.json          # 仅 { id, colorScheme }，无覆盖
│   ├── dark.json           # 收编 core/src/theme/dark.css；主色 #409eff（决策 D2）
│   ├── brand-example.json  # 换色示例（5 变量，编译进 examples.css）
│   └── brand-dark-example.json  # 品牌暗色示例：extends dark + 5 变量（决策 D2）
├── src/
│   ├── index.ts            # 公开出口
│   ├── types.ts
│   ├── derive.ts           # 颜色数学（唯一实现，build 与 plugin 共用）
│   ├── build.ts            # buildThemeCss({ seed, overrides, selector })
│   ├── compile.ts          # manifest + presets → dist/*.css
│   ├── plugin.ts           # createThemePlugin / useTheme
│   ├── chart.ts            # 转发 @apform-ui/core/chart 的唯一实现
│   └── ssr.ts              # themeInitScript()
├── scripts/build-css.mjs   # node 入口 → compile
└── dist/                   # index.js, *.d.ts, derive.css, dark.css, light.css, themes.css, examples.css, tokens.json
```

**预设 schema**（`presets/*.json`）：

```json
{
  "id": "brand-dark",
  "label": "品牌暗色",
  "colorScheme": "dark",
  "extends": "dark",
  "overrides": {
    "--apf-color-primary": "#4581E9",
    "--apf-color-primary-rgb": "69, 129, 233",
    "--apf-color-primary-hover": "#6B9DF0",
    "--apf-color-primary-light": "#6B9DF0",
    "--apf-color-primary-lighter": "#132A45"
  }
}
```

`extends` 让"品牌暗色"只写差异项、不复制 `dark.json` 全量（避免仓内第二真相源）；`compile` 先铺父预设声明，再叠 `overrides`，输出 `[data-theme="<id>"]` 块，顺序按 manifest。`colorScheme: dark` 决定 `color-scheme: dark` 与 `html.dark` 互操作 class。

`examples.css` 收两个示例预设（`brand` / `brand-dark`），静态 CSS、随包发布，供文档与 playground 直接 `import`——示例因此可验收，而不是躺在 docs 里的死 JSON。

### 5.6 公开 API

```ts
// 运行时（仅 G5/G6 需要；纯 CSS 用法不引入 JS）
createThemePlugin(opts?: {
  presets?: { id: string; label?: string; colorScheme?: 'light' | 'dark' }[]
  defaultTheme?: string          // 默认 'light'
  storageKey?: string | false    // 默认 'apf-theme'；false 关持久化
  attribute?: string             // 默认 'data-theme'
  followSystem?: boolean         // 默认 true（存在 dark 预设时）
  target?: HTMLElement           // 默认 documentElement
}): Plugin

useTheme(): {
  theme: Ref<string>
  setTheme(id: string): void
  toggle(): void
  presets: readonly ThemePreset[]
  colorScheme: ComputedRef<'light' | 'dark'>
}

themeInitScript(opts?): string   // <script> 内联串，放 <head>，防 FOUC

chartPalette(el?: HTMLElement): {
  primary: string; success: string; warning: string; danger: string; info: string
  series: string[]
  axisLine: string; splitLine: string; tooltipBg: string; tooltipText: string
}

// 构建期（SSR / 无 color-mix / 生成品牌静态 CSS）
buildThemeCss(opts: {
  selector?: string             // 默认 ':root'
  seed?: Partial<Record<string, string>>
}): string
```

`chartPalette` 的唯一实现位于 `@apform-ui/core/chart`；`MetricChart` 与 `@apform-ui/themes` 都调用这一入口，不再各自维护 CSS 读取与 fallback 常量。`buildThemeCss` 的颜色数学仍由 themes 的 `derive.ts` 独占。

### 5.7 版本与兼容

| 项 | 约定 |
|---|---|
| themes 首个正式版本 | `2.0.0`（1.0.0 已是已发布占位包，按破坏性重建升 major） |
| peer | `@apform-ui/core: ">=1.23.0 <2.0.0"`、`vue: "^3.5.0"`；发版时必须与提供 `./chart` 导出的 core 版本同批发布 |
| manifest `schemaVersion` | 破坏性结构调整才 +1；新增 token 只加条目 |
| core 新增 token | themes minor（补 manifest 条目） |
| core 删除/重命名 token | themes major + core major |
| gate 行为 | 未登记 token → 失败（G4），不允许"先合后补" |

### 5.8 core 侧必须配套（否则本包不成立）

| # | 变更 | 文件 | 为什么 |
|---|---|---|---|
| C1 | 六档阶梯改 `color-mix` + `@supports`，静态 hex 作 fallback | `packages/core/src/tokens/tokens.css:42-54` | G1 |
| C2 | `--el-color-primary-light-*` / `-dark-2` 改为 `var(--color-primary-light-*)`，删 6 处硬编码 | `packages/core/styles/element-override.css:19-26` | G1 |
| C3 | `--apf-color-primary-bg-light` 改为 `var(--apf-color-primary-lighter)`；`-lighter` 保持自身声明、不派生 | `tokens.css` | 浅底随 ⑤ 跟随，且不把 `-lighter` 派生掉（决策 D1） |
| C4 | `src/index.ts` / `src/chat.ts` 增加 `import './tokens/tokens.css'` | 两入口 | 业务 app 已引 `style.css`，让 token 自动到位（解决 0 声明） |
| C5 | 新增 `@apform-ui/core/chart` 导出，`MetricChart` 改用 `chartPalette()`；themes 直接转发该入口 | `src/chart.ts`、`MetricChart.vue`、`themes/src/chart.ts` | G6，单一实现 |
| C6 | 删除 `packages/core/src/theme/dark.css` 与 `"./theme/*"` export | `package.json`、`playground/src/main.ts:9` | 反目标 A4 |
| C7 | 清掉组件样式全部独立 hex/rgb，删除存量基线，门禁零容忍 | `src/components/**`、`scripts/check-theme-contract.mjs` | 组件像素随主题变化 |

> C4 会让 `style.css` 体积 +约 16 KB（`tokens.css` 16299 B）。需同步 `docs/guide/css-size.json` 基线，属预期。

---

## 6. 边界

### 6.1 本包负责

- 令牌契约（manifest）与其校验 gate
- 派生规则与派生 CSS
- 预置主题（light / dark）与品牌示例
- 主题作用域约定（`data-theme` 属性）
- 运行时切换器、防 FOUC 脚本、图表色板转发（唯一实现位于 core）
- 契约文档（自动从 manifest 生成表格）

### 6.2 本包不负责（明确划出）

| 事项 | 归属 |
|---|---|
| 组件样式硬编码色回归 | **core**；`check-theme-contract` 零容忍拦截，不保留存量基线 |
| 组件级 / 业务级 token（`--apf-button-*` 等） | **core**（若确有需求） |
| EP 组件结构样式适配 | **core** `element-override.css` |
| 字体文件、图标资源 | 宿主 |
| 主题设计器 / 可视化编辑器 | 未来独立产品 |
| `@layer` 级联重构 | 未来 P2（§9） |
| 业务 app 引 `tokens.css` / 改硬编码 | **业务仓**，独立工作项 |

### 6.3 依赖顺序（不在本包边界内，但阻塞验收）

themes 装好后，业务 app 仍不生效，除非先满足：`@apform-ui/core` 已发布含 C4 的版本，且业务 app 升级到该版本。**这条必须写进发布说明**，否则会被判定"做了没用"。

---

## 7. 迁移与废弃

| 旧 | 新 | 处理 |
|---|---|---|
| `import '@apform-ui/core/theme/dark.css'` | `import '@apform-ui/themes/dark.css'` | core 1.23.0 **物理删除**文件与 export，CHANGELOG 标 `BREAKING(theme)`；全仓仅 `playground/src/main.ts:9` 引用 |
| `@apform-ui/themes` v1.0.0（已发布占位：`:root` 选择器、空 `light.css`、只覆盖 Layer B） | `@apform-ui/themes@2.0.0` 重建 | npm 已有 1.0.0，不可原地覆盖；按 breaking 重建升 major，显式使用 `light.css` / `dark.css` / `themes.css` |
| `@apform-ui/core/styles/fg-theme.css` | 不变 | `.fg` 作用域，与 token 体系正交 |

> 依仓库原则（沉淀 = 物理删除被替代的旧规则），不做"新旧并存 + 弃用标注"。

---

## 8. 验收标准

| # | 标准 | 验证方式 |
|---|---|---|
| V1 | 只改 5 个变量，EP `el-button`（default/hover/disabled）、`el-tag` plain、`el-switch`、分页选中态全部变色 | playground `/guide/theming` 对照页，人工 + 截图 |
| V2 | `data-theme` 挂 `<html>` 与挂子树 `<div>` 都生效 | 单测（jsdom 计算样式）+ playground |
| V3 | 组件样式独立 hex/rgb 为 0，切换主题不残留固定色 | `pnpm check:theme-contract` + 暗色截图对比 |
| V4 | core 新增一个 `--apf-*` 未登记 manifest → `pnpm check:theme-contract` 失败 | 门禁自测（临时加一行，期望 exit 1） |
| V5 | 首帧无 FOUC；SSR 首屏正确 | `themeInitScript()` 注入后 Playwright 首帧截图 |
| V6 | 暗色下 `MetricChart` 轴线/提示背景/色序为深色值；themes 与 core 共用同一 `chartPalette` | core/themes 单测 + 产物 import 检查 |
| V7 | `pnpm gate` 全绿；`css:size` 基线更新并记录增量 | CI |
| V8 | 文档站顶栏可见主题预设与「定制主题」入口；切换预设会改变文档外壳与示例画布 | Playwright 验证 + `verify-live-docs` 断言 |

---

## 9. 风险与已决决策

| 风险 | 影响 | 缓解 |
|---|---|---|
| **浏览器基线已过期**：声明 Chrome 90 / Safari 15，但 core 已有 39 处 `color-mix`（需 Chrome 111 / Safari 16.2） | 文档与实际不符，用户误解 | 本次一并把 `docs/guide/browsers.md` 基线更新为实际值，并说明 fallback 行为 |
| `color-mix` 在 `@supports` 外的老浏览器：换色不联动 | 老环境视觉不一致 | 静态 fallback 保证默认品牌下画面正确；文档写明"换色需现代浏览器" |
| `-rgb` 无法纯 CSS 派生 | 少数 `rgba()` 场景需手写 | 最小换肤集已含；插件与 `buildThemeCss` 可代算 |
| C4 让 `style.css` 变大 | 下载体积 +16 KB | 可接受；`chat.css` 同理；记录到 size 基线 |
| C6 删除 `theme/*` export | 外部用户可能引用 | 1.22 → 1.23 为 minor，但它是半成品且与 `docs/guide/tokens.md` 从未提为稳定 API；在 CHANGELOG 标 breaking 并给迁移行 |
| **P2 候选**：引入 `@layer apf.tokens, apf.theme, apf.components` 让宿主无需关心加载顺序 | 级联语义更强，但需回归 4 个 app | 本次不做，列为下一个迭代 |

**已决决策（2026-12-15，用户批准）**

| # | 问题 | 决定 | 依据 | 落点 |
|---|---|---|---|---|
| D1 | `-hover` / `-light` / `-lighter` 是否也改派生？ | **不派生，保持显式设计 token** | 三者是设计值，不是 EP 阶梯：`#4581E9` 若派生为 `#4d90be` 会把最常触碰的 hover 色变灰变暗，属默认外观回归；`#EEF5FF` 派生为 `#e6eff6` 会让 28 处浅底卡片发灰。语义统一不值这个视觉代价 | §5.3 五行最小集不变；§5.8 C3 改为 `-bg-light` → `-lighter` 别名 |
| D2 | 暗色预置主色取哪个？ | **`#409eff`**（与 EP 暗色一致）；`#0060A2` 的品牌暗色变体做成第二个 preset 示例 `brand-dark` | 默认暗色先求稳，不与 EP 组件色打架；品牌暗色属"换肤演示"，用 `extends: "dark"` + 5 变量表达，不污染默认预设 | §5.5 `presets/dark.json` + `brand-dark-example.json`；`dist/examples.css` |

两件事都已落成可执行条目，本规格不再有开放问题。

---

## 10. 留给构建者

- manifest 首次生成用脚本解析 `tokens.css` 引导，**必须人工校准 `derived` 与 `aliases`**（自动解析猜不出派生语义）
- `derive.ts` 的颜色数学需与 `color-mix(in srgb, …)` 逐位一致（含舍入），单测用当前 6 个 hex 值做黄金样本
- 预设 JSON 只写差异项，**禁止复制全量默认值**（否则 A2 复发）
- `compile.ts` 输出必须稳定排序（按 manifest 顺序），保证 diff 可读
