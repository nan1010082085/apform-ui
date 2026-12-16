# 主题系统（@apform-ui/themes）

`@apform-ui/themes` 是主题契约、静态 CSS 产物、预置主题和轻量切换器的集合。**颜色真相始终在 CSS 变量里**：插件只负责切换、持久化、跟随系统偏好、防 FOUC 和读取图表色板，不在运行时算色。

文档站顶栏提供「主题」菜单，可直接切换 `light` / `dark` / `brand` / `brand-dark`；菜单中的「定制主题」会进入 `/guide/theming#customize`，可实时编辑 5 个变量、选择快捷品牌配色并复制 CSS。文档外壳、组件示例区与 API 表均消费 `--apf-*`，切换或覆盖变量会同步生效。

## 定位与边界

- 负责：`--apf-*` 契约清单、派生规则、`light` / `dark` / 示例预设、`data-theme` 作用域、主题插件、`themeInitScript()`、`chartPalette()`、`buildThemeCss()`。
- 不负责：组件级 token、主题可视化编辑器、Element Plus 结构样式、字体文件、CSS `@layer` 级联重构、业务应用接入。
- 版本契约：`@apform-ui/themes@2.1.0` 配合 `@apform-ui/core >=1.24.0 <2.0.0`。core 1.24 新增 `@apform-ui/core/chart`（`MetricChart` 与 themes 共用唯一色板实现）；core 1.23 起，`@apform-ui/core` 与 `@apform-ui/core/chat` 的 JS 入口会自动带上 `tokens.css`。

## 推荐引入顺序

```ts
import '@apform-ui/core/style.css'
import '@apform-ui/core/styles/element-override.css'
import '@apform-ui/themes/themes.css'
// 宿主品牌覆盖放在最后（或使用作用域选择器）
```

`themes.css` 已按依赖顺序聚合 `derive.css`、`light.css`、`dark.css`、`examples.css`。只需要暗色时也可以分别引入 `@apform-ui/themes/derive.css` 与 `@apform-ui/themes/dark.css`。

## 最小换肤集

宿主只覆盖 5 个变量即可完成品牌换肤：

| 变量 | 说明 |
|---|---|
| `--apf-color-primary` | 品牌主色 |
| `--apf-color-primary-rgb` | 主色 RGB 通道，`rgba()` 场景必需；CSS 无法从 hex 派生 |
| `--apf-color-primary-hover` | 品牌悬停色，显式设计值 |
| `--apf-color-primary-light` | 品牌浅色，显式设计值 |
| `--apf-color-primary-lighter` | 品牌浅底，显式设计值 |

```css
:root {
  --apf-color-primary: #7C3AED;
  --apf-color-primary-rgb: 124, 58, 237;
  --apf-color-primary-hover: #8F5BF2;
  --apf-color-primary-light: #8F5BF2;
  --apf-color-primary-lighter: #F3EEFF;
}
```

为什么不是只改 1 个变量：

- `-hover` / `-light` / `-lighter` 是设计值，不是 Element Plus 机械阶梯。若强行派生，默认品牌下最常被触碰的 hover 色与 28 处浅底卡片会发生可见变化，因此保持显式。
- `--apf-color-primary-rgb` 在纯 CSS 中无法由 hex 派生，需要宿主显式给出；`buildThemeCss()` 在构建期可以代算。
- 自动跟随主色的部分：`--apf-color-primary-light-3/5/7/8/9`、`--apf-color-primary-dark-2`、`--apf-color-primary-bg-light`（别名指向 `--apf-color-primary-lighter`）、Layer B / Layer C 兼容别名、`--el-color-primary*` 桥接。

## 作用域用法

主题不要求整页重载。`themes` 的选择器和派生层都覆盖 `[data-theme]`，因此挂在 `<html>` 或任意子树都生效：

```html
<html data-theme="light">
  <body>
    <section data-theme="dark">
      <el-button type="primary">局部暗色</el-button>
    </section>
  </body>
</html>
```

`--color-*` 等 Layer B 别名和 `--el-*` 桥接也声明在 `:root, [data-theme]` 上，子树主题内会就地重算，不会继承旧品牌的已解析值。

## 暗色接入

`dark` 预设默认主色为 `#409eff`，与 Element Plus 暗色互操作类 `html.dark` 并存；暗色下的六档主色阶梯改为向页面底色混色，品牌暗色仍可继续派生：

```ts
import '@apform-ui/themes/derive.css'
import '@apform-ui/themes/dark.css'
```

```ts
document.documentElement.dataset.theme = 'dark'
document.documentElement.classList.add('dark')
```

## 运行时插件

```ts
import { createApp } from 'vue'
import { createThemePlugin, useTheme } from '@apform-ui/themes'
import App from './App.vue'

const app = createApp(App)
app.use(createThemePlugin({
  presets: [
    { id: 'light', label: '明亮', colorScheme: 'light' },
    { id: 'dark', label: '暗色', colorScheme: 'dark' },
    { id: 'brand', label: '品牌示例', colorScheme: 'light' },
    { id: 'brand-dark', label: '品牌暗色', colorScheme: 'dark' },
  ],
  defaultTheme: 'light',
}))
app.mount('#app')
```

```ts
const { theme, setTheme, toggle, presets, colorScheme } = useTheme()
setTheme('brand')
```

插件选项：

| 选项 | 默认值 | 说明 |
|---|---|---|
| `presets` | `light` / `dark` | 主题白名单；`colorScheme` 决定是否同步 `.dark` |
| `defaultTheme` | `light` | 无存储且未跟随系统时的主题 |
| `storageKey` | `apf-theme` | `false` 关闭持久化 |
| `attribute` | `data-theme` | 写入 `target` 的属性名 |
| `followSystem` | 有暗色预设时 `true` | 无手动选择时跟随 `prefers-color-scheme` |
| `target` | `document.documentElement` | 属性与 `.dark` 的目标元素 |

`useTheme()` 必须在安装插件之后使用；未安装时直接抛出明确错误。应用卸载时自动移除系统偏好监听。

## 防 FOUC 脚本

把 `themeInitScript()` 生成的 `<script>` 放到 `<head>` 最前面，可在首帧前写入 `data-theme` 与 `.dark`：

```ts
import { themeInitScript } from '@apform-ui/themes'

const headScript = themeInitScript({
  presets: [
    { id: 'light', colorScheme: 'light' },
    { id: 'dark', colorScheme: 'dark' },
  ],
  defaultTheme: 'light',
})
```

脚本只接受预设白名单中的 id，并对内联值做转义；它与插件共用同一套初始主题解析逻辑。

## SSR 与静态品牌 CSS

`buildThemeCss()` 只输出 seed 涉及的值及其派生项，不重复 core 的全量默认值，适合 SSR 或需要固定品牌产物的场景：

```ts
import { buildThemeCss } from '@apform-ui/themes'

const css = buildThemeCss({
  selector: ':root',
  seed: {
    '--apf-color-primary': '#7C3AED',
    '--apf-color-primary-rgb': '124, 58, 237',
    '--apf-color-primary-hover': '#8F5BF2',
    '--apf-color-primary-light': '#8F5BF2',
    '--apf-color-primary-lighter': '#F3EEFF',
  },
})
```

如果 seed 只给 `--apf-color-primary`，`buildThemeCss()` 会代算 `-rgb` 与六档阶梯，适合最简场景；显式提供的 token 永远优先于计算结果。

## 图表色板

```ts
import { chartPalette } from '@apform-ui/themes'

const palette = chartPalette()
```

`@apform-ui/themes` 直接转发 `@apform-ui/core/chart` 的 `chartPalette()`；`MetricChart` 使用同一实现，不存在第二套 CSS 读取或 fallback 常量。返回 `primary / success / warning / danger / info / series / axisLine / splitLine / tooltipBg / tooltipText`，无变量时回落 `CHART_COLORS`。`MetricChart` 也支持通过 `palette` prop 显式覆盖；主题属性变化时会刷新图表色板。

## 示例预设与 extends

两个示例预设随包发布：

```ts
import '@apform-ui/themes/examples.css'
```

- `brand`：5 个变量切换紫色品牌（`colorScheme: light`）。
- `brand-dark`：`extends: "dark"` + 5 个品牌暗色覆盖，只写差异，不复制暗色全量。

```json
{
  "id": "brand-dark",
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

编译器先递归铺开父预设，再叠加自身覆盖；循环继承、缺失父预设、未知 token 都会在构建期直接失败。

## 浏览器兼容

派生层使用 `color-mix(in srgb, ...)`，实际基线为 Chrome / Edge 111+、Firefox 113+、Safari / iOS Safari 16.2+。老浏览器会用 `tokens.css` 中的静态 hex fallback，默认品牌仍可正常显示，但自定义主色不会联动六档阶梯。详见 [浏览器支持](./browsers.md)。

## Token 契约与完整清单

契约源为 `packages/themes/manifest/tokens.json`，收录 163 个 `--apf-*` token、兼容别名、派生公式与分组。`pnpm check:theme-contract` 会拦截未登记 token、硬编码 `--el-*` 颜色以及组件样式中的独立 hex/rgb 色值；组件硬编码色为零容忍，不保留存量基线。下表由 `scripts/gen-theme-docs.mjs` 从 manifest 自动生成，禁止手改：

<!-- THEME_TOKENS_START -->
### 颜色（color · 32）

| Token | 默认值 | 派生 | 说明 |
|---|---|---|---|
| `--apf-color-primary` | `#0060A2` | — | 品牌主色 — 换肤必改项 |
| `--apf-color-primary-hover` | `#4581E9` | — | 品牌悬停色 — 设计值，不参与派生 |
| `--apf-color-primary-light` | `#4581E9` | — | 品牌浅色 — 设计值，不参与派生 |
| `--apf-color-primary-lighter` | `#EEF5FF` | — | 品牌更浅色/浅底 — 设计值，不参与派生 |
| `--apf-color-primary-dark` | `#0060A2` | — | 主色 |
| `--apf-color-primary-rgb` | `0, 96, 162` | JS rgb(--apf-color-primary) | 主色 RGB 通道 — 换肤时显式提供；CSS 无法派生，需 buildThemeCss 或宿主显式提供 |
| `--apf-color-primary-light-3` | `#4d90be` | color-mix(var(--apf-color-primary) 70%, #ffffff) | 主色 |
| `--apf-color-primary-light-5` | `#80b0d1` | color-mix(var(--apf-color-primary) 50%, #ffffff) | 主色 |
| `--apf-color-primary-light-7` | `#b3cfe3` | color-mix(var(--apf-color-primary) 30%, #ffffff) | 主色 |
| `--apf-color-primary-light-8` | `#ccdfec` | color-mix(var(--apf-color-primary) 20%, #ffffff) | 主色 |
| `--apf-color-primary-light-9` | `#e6eff6` | color-mix(var(--apf-color-primary) 10%, #ffffff) | 主色 |
| `--apf-color-primary-dark-2` | `#004d82` | color-mix(var(--apf-color-primary) 80%, #000000) | 主色 |
| `--apf-color-success` | `#26A036` | — | 功能色 |
| `--apf-color-success-light` | `#36B37E` | — | 功能色 |
| `--apf-color-success-bg` | `rgba(82, 196, 26, 0.1)` | — | 功能色 |
| `--apf-color-success-rgb` | `38, 160, 54` | JS rgb(--apf-color-success) | 功能色；CSS 无法派生，需 buildThemeCss 或宿主显式提供 |
| `--apf-color-warning` | `#F09700` | — | 功能色 |
| `--apf-color-warning-light` | `#FF6010` | — | 功能色 |
| `--apf-color-warning-bg` | `rgba(255, 191, 0, 0.1)` | — | 功能色 |
| `--apf-color-warning-rgb` | `240, 151, 0` | JS rgb(--apf-color-warning) | 功能色；CSS 无法派生，需 buildThemeCss 或宿主显式提供 |
| `--apf-color-danger` | `#E50113` | — | 功能色 |
| `--apf-color-danger-light` | `#FF6B55` | — | 功能色 |
| `--apf-color-danger-bg` | `rgba(255, 1, 1, 0.08)` | — | 功能色 |
| `--apf-color-danger-rgb` | `229, 1, 19` | JS rgb(--apf-color-danger) | 功能色；CSS 无法派生，需 buildThemeCss 或宿主显式提供 |
| `--apf-color-info` | `#4581E9` | — | 功能色 |
| `--apf-color-info-light` | `#E5EFF6` | — | 功能色 |
| `--apf-color-info-bg` | `rgba(22, 119, 255, 0.08)` | — | 功能色 |
| `--apf-color-info-rgb` | `69, 129, 233` | JS rgb(--apf-color-info) | 功能色；CSS 无法派生，需 buildThemeCss 或宿主显式提供 |
| `--apf-color-pending` | `#FFBF00` | — | 功能色 |
| `--apf-color-approved` | `#52C41A` | — | 功能色 |
| `--apf-color-rejected` | `#FF6010` | — | 功能色 |
| `--apf-color-primary-bg-light` | `var(--apf-color-primary-lighter)` | var(--apf-color-primary-lighter) | 品牌浅底 — 跟随 primary-lighter |

### 文字（text · 8）

| Token | 默认值 | 派生 | 说明 |
|---|---|---|---|
| `--apf-text-title` | `#303133` | — | 文字 |
| `--apf-text-primary` | `#333333` | — | 文字 |
| `--apf-text-regular` | `#606266` | — | 文字 |
| `--apf-text-secondary` | `#666666` | — | 文字 |
| `--apf-text-muted` | `#909399` | — | 文字 |
| `--apf-text-placeholder` | `#969FA8` | — | 文字 |
| `--apf-text-disabled` | `#C0C4CC` | — | 文字 |
| `--apf-text-inverse` | `#FFFFFF` | — | 文字 |

### 背景（bg · 10）

| Token | 默认值 | 派生 | 说明 |
|---|---|---|---|
| `--apf-bg-white` | `#FFFFFF` | — | 背景 |
| `--apf-bg-page` | `#F5F6FA` | — | 背景 |
| `--apf-bg-gray-light` | `#FAFAFA` | — | 背景 |
| `--apf-bg-gray` | `#F5F7FA` | — | 背景 |
| `--apf-bg-gray-dark` | `#E4E7ED` | — | 背景 |
| `--apf-bg-gray-darker` | `#E8E8E8` | — | 背景 |
| `--apf-bg-hover` | `#E5EFF6` | — | 背景 |
| `--apf-bg-surface` | `#FAFBFC` | — | 背景 |
| `--apf-bg-canvas-dot` | `#D0D5DD` | — | 背景 |
| `--apf-bg-overlay` | `rgba(0, 0, 0, 0.4)` | — | 背景 |

### 边框（border · 3）

| Token | 默认值 | 派生 | 说明 |
|---|---|---|---|
| `--apf-border-base` | `#D5DDE3` | — | 边框 |
| `--apf-border-light` | `#EBEDF3` | — | 边框 |
| `--apf-border-dark` | `#D5DDE3` | — | 边框 |

### 填充 / 遮罩 / 禁用 / 滚动条（fill · 16）

| Token | 默认值 | 派生 | 说明 |
|---|---|---|---|
| `--apf-fill` | `#F0F2F5` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-fill-light` | `#F5F7FA` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-fill-lighter` | `#FAFAFA` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-fill-extra-light` | `#FAFBFC` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-fill-dark` | `#E4E7ED` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-fill-darker` | `#DCDFE6` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-fill-blank` | `#FFFFFF` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-mask` | `rgba(0, 0, 0, 0.4)` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-mask-extra-light` | `rgba(0, 0, 0, 0.12)` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-disabled-bg` | `#E0E0E6` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-disabled-text` | `#C0C4CC` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-disabled-border` | `#E0E0E6` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-scrollbar-bg` | `#F5F7FA` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-scrollbar-thumb` | `#C0C4CC` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-scrollbar-thumb-hover` | `#909399` | — | 填充 / 遮罩 / 禁用 / 滚动条 |
| `--apf-scrollbar-thumb-active` | `#606266` | — | 填充 / 遮罩 / 禁用 / 滚动条 |

### 输入框（input · 6）

| Token | 默认值 | 派生 | 说明 |
|---|---|---|---|
| `--apf-input-border-default` | `#EBEDF3` | — | 输入框 |
| `--apf-input-border-hover` | `#4581E9` | — | 输入框 |
| `--apf-input-border-focus` | `#1369C1` | — | 输入框 |
| `--apf-input-border-disabled` | `#E0E0E6` | — | 输入框 |
| `--apf-input-bg-disabled` | `#E0E0E6` | — | 输入框 |
| `--apf-input-border-error` | `#C4040F` | — | 输入框 |

### 阴影（shadow · 4）

| Token | 默认值 | 派生 | 说明 |
|---|---|---|---|
| `--apf-shadow-sm` | `0 1px 2px rgba(0, 0, 0, 0.05)` | — | 阴影 |
| `--apf-shadow-md` | `0 4px 12px rgba(0, 0, 0, 0.08)` | — | 阴影 |
| `--apf-shadow-lg` | `0 8px 24px rgba(0, 0, 0, 0.12)` | — | 阴影 |
| `--apf-overlay-bg` | `rgba(0, 0, 0, 0.4)` | — | 阴影 |

### 字体（font · 23）

| Token | 默认值 | 派生 | 说明 |
|---|---|---|---|
| `--apf-font-family-base` | `'Microsoft YaHei', '微软雅黑', 'PingFang SC', 'Hiragino Sans GB', 'Helvetica Neue', Helvetica, Arial, sans-serif` | — | 字体 |
| `--apf-font-family-semibold` | `'Microsoft YaHei', '微软雅黑', 'Microsoft YaHei Semibold', 'MicrosoftYaHeiSemibold', 'PingFang SC', sans-serif` | — | 字体 |
| `--apf-font-family-number` | `'Microsoft YaHei', '微软雅黑', 'DIN Alternate', Arial, sans-serif` | — | 字体 |
| `--apf-font-family-mono` | `Consolas, Monaco, monospace` | — | 字体 |
| `--apf-font-size-10` | `10px` | — | 字体 |
| `--apf-font-size-11` | `11px` | — | 字体 |
| `--apf-font-size-12` | `12px` | — | 字体 |
| `--apf-font-size-13` | `13px` | — | 字体 |
| `--apf-font-size-14` | `14px` | — | 字体 |
| `--apf-font-size-15` | `15px` | — | 字体 |
| `--apf-font-size-16` | `16px` | — | 字体 |
| `--apf-font-size-18` | `18px` | — | 字体 |
| `--apf-font-size-20` | `20px` | — | 字体 |
| `--apf-font-size-22` | `22px` | — | 字体 |
| `--apf-font-size-24` | `24px` | — | 字体 |
| `--apf-font-size-28` | `28px` | — | 字体 |
| `--apf-font-weight-regular` | `400` | — | 字体 |
| `--apf-font-weight-medium` | `500` | — | 字体 |
| `--apf-font-weight-semibold` | `600` | — | 字体 |
| `--apf-font-weight-bold` | `700` | — | 字体 |
| `--apf-line-height-tight` | `1.25` | — | 字体 |
| `--apf-line-height-normal` | `1.5` | — | 字体 |
| `--apf-line-height-relaxed` | `1.75` | — | 字体 |

### 尺寸（size · 44）

| Token | 默认值 | 派生 | 说明 |
|---|---|---|---|
| `--apf-control-size` | `small` | — | 尺寸 |
| `--apf-control-size-sm` | `small` | — | 尺寸 |
| `--apf-control-size-md` | `default` | — | 尺寸 |
| `--apf-control-size-lg` | `large` | — | 尺寸 |
| `--apf-control-height-xs` | `24px` | — | 尺寸 |
| `--apf-control-height-sm` | `28px` | — | 尺寸 |
| `--apf-control-height-md` | `32px` | — | 尺寸 |
| `--apf-control-height-lg` | `40px` | — | 尺寸 |
| `--apf-control-height-xl` | `44px` | — | 尺寸 |
| `--apf-list-row-height` | `48px` | — | 尺寸 |
| `--apf-table-cell-padding-y` | `8px` | — | 尺寸 |
| `--apf-header-height` | `56px` | — | 尺寸 |
| `--apf-conversation-header-height` | `68px` | — | 尺寸 |
| `--apf-dialog-footer-height` | `60px` | — | 尺寸 |
| `--apf-toolbar-height` | `48px` | — | 尺寸 |
| `--apf-tabs-height` | `40px` | — | 尺寸 |
| `--apf-sidebar-width` | `240px` | — | 尺寸 |
| `--apf-sidebar-width-collapsed` | `64px` | — | 尺寸 |
| `--apf-page-padding-x` | `24px` | — | 尺寸 |
| `--apf-page-padding-y` | `24px` | — | 尺寸 |
| `--apf-page-header-padding-top` | `28px` | — | 尺寸 |
| `--apf-icon-size-xs` | `12px` | — | 尺寸 |
| `--apf-icon-size-sm` | `14px` | — | 尺寸 |
| `--apf-icon-size-md` | `16px` | — | 尺寸 |
| `--apf-icon-size-lg` | `20px` | — | 尺寸 |
| `--apf-icon-size-xl` | `24px` | — | 尺寸 |
| `--apf-form-field-width` | `220px` | — | 尺寸 |
| `--apf-form-label-width` | `88px` | — | 尺寸 |
| `--apf-form-field-gap` | `6px` | — | 尺寸 |
| `--apf-avatar-size-sm` | `24px` | — | 尺寸 |
| `--apf-avatar-size-md` | `32px` | — | 尺寸 |
| `--apf-avatar-size-lg` | `40px` | — | 尺寸 |
| `--apf-avatar-size-xl` | `48px` | — | 尺寸 |
| `--apf-composer-textarea-min-height` | `96px` | — | 尺寸 |
| `--apf-composer-textarea-min-height-mobile` | `84px` | — | 尺寸 |
| `--apf-composer-textarea-max-height` | `220px` | — | 尺寸 |
| `--apf-button-height` | `var(--apf-control-height-md)` | var(--apf-control-height-md) | 尺寸 |
| `--apf-button-height-sm` | `var(--apf-control-height-sm)` | var(--apf-control-height-sm) | 尺寸 |
| `--apf-button-height-lg` | `var(--apf-control-height-lg)` | var(--apf-control-height-lg) | 尺寸 |
| `--apf-input-height` | `var(--apf-control-height-md)` | var(--apf-control-height-md) | 尺寸 |
| `--apf-input-height-sm` | `var(--apf-control-height-sm)` | var(--apf-control-height-sm) | 尺寸 |
| `--apf-input-height-lg` | `var(--apf-control-height-lg)` | var(--apf-control-height-lg) | 尺寸 |
| `--apf-detail-item-height` | `var(--apf-list-row-height)` | var(--apf-list-row-height) | 尺寸 |
| `--apf-page-padding-bottom` | `var(--apf-page-padding-y)` | var(--apf-page-padding-y) | 尺寸 |

### 圆角（radius · 7）

| Token | 默认值 | 派生 | 说明 |
|---|---|---|---|
| `--apf-radius-sm` | `2px` | — | 尺寸 |
| `--apf-radius-md` | `4px` | — | 尺寸 |
| `--apf-radius-6` | `6px` | — | 尺寸 |
| `--apf-radius-8` | `8px` | — | 尺寸 |
| `--apf-radius-lg` | `10px` | — | 尺寸 |
| `--apf-radius-xl` | `12px` | — | 尺寸 |
| `--apf-radius-full` | `999px` | — | 尺寸 |

### 间距（space · 10）

| Token | 默认值 | 派生 | 说明 |
|---|---|---|---|
| `--apf-space-xs` | `4px` | — | 尺寸 |
| `--apf-space-sm` | `8px` | — | 尺寸 |
| `--apf-space-md` | `16px` | — | 尺寸 |
| `--apf-space-lg` | `24px` | — | 尺寸 |
| `--apf-space-xl` | `32px` | — | 尺寸 |
| `--apf-space-2xl` | `48px` | — | 尺寸 |
| `--apf-space-3xl` | `64px` | — | 尺寸 |
| `--apf-space-10` | `10px` | — | 尺寸 |
| `--apf-space-12` | `12px` | — | 尺寸 |
| `--apf-space-20` | `20px` | — | 尺寸 |
<!-- THEME_TOKENS_END -->
