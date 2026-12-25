# @apform-ui/themes

当前版本：**2.2.0**。配合 `@apform-ui/core >=1.24.0 <2.0.0` 使用。

> 2.0.0 是对已发布 1.0.0 占位包的重建：旧的无后缀 CSS 导出改为显式 `light.css` / `dark.css` / `themes.css`，并新增主题插件、防 FOUC 与图表色板 API。

> 2.1.0 起 `chartPalette()` 直接转发 `@apform-ui/core/chart`，不再维护第二份色板读取器；需与包含该入口的 core 1.24+ 配套。

主题契约 + 派生 CSS + 预置主题 + 轻量切换器。颜色真相在 `--apf-*` CSS 变量里；插件只负责切换、持久化、跟随系统偏好、防 FOUC 和读取图表色板。

## 安装

```bash
npm install @apform-ui/themes
```

## 最小换肤集（5 个变量）

```ts
import '@apform-ui/core/style.css'
import '@apform-ui/core/styles/element-override.css'
import '@apform-ui/themes/themes.css'
```

```css
:root {
  --apf-color-primary: #7C3AED;
  --apf-color-primary-rgb: 124, 58, 237;
  --apf-color-primary-hover: #8F5BF2;
  --apf-color-primary-light: #8F5BF2;
  --apf-color-primary-lighter: #F3EEFF;
}
```

六档 EP 主色阶梯（`-light-3/5/7/8/9`、`-dark-2`）与 `--el-color-primary*` 自动跟随。`-hover` / `-light` / `-lighter` 保持显式设计值。

## 预设与作用域

- `@apform-ui/themes/light.css`：明亮主题（无默认值复制）
- `@apform-ui/themes/dark.css`：暗色主题（主色 `#409eff`，兼容 `html.dark`）
- `@apform-ui/themes/examples.css`：`brand` 与 `brand-dark` 两个示例
- `@apform-ui/themes/themes.css`：按顺序聚合 derive / light / dark / examples
- `@apform-ui/themes/tokens.json`：163 个 `--apf-*` 的契约清单

`data-theme` 可以挂在 `<html>`，也可以挂在任意子树；派生层和 `--el-*` 桥接会在 `[data-theme]` 上就地重算。

## 运行时插件

```ts
import { createApp } from 'vue'
import { createThemePlugin, useTheme } from '@apform-ui/themes'

const app = createApp(App)
app.use(createThemePlugin({
  presets: [
    { id: 'light', colorScheme: 'light' },
    { id: 'dark', colorScheme: 'dark' },
    { id: 'brand', colorScheme: 'light' },
    { id: 'brand-dark', colorScheme: 'dark' },
  ],
  defaultTheme: 'light',
}))

const { theme, setTheme, toggle, colorScheme } = useTheme()
setTheme('brand-dark')
toggle()
```

选项：`presets`、`defaultTheme`（默认 `light`）、`storageKey`（默认 `apf-theme`，`false` 关闭持久化）、`attribute`（默认 `data-theme`）、`followSystem`、`target`（默认 `document.documentElement`）。

传入 `target` 可对一个挂载点应用主题。给独立挂载点传入 `storageKey: false` 和 `followSystem: false`，通过 `restoreOnUnmount: true` 在卸载时恢复挂载点原有主题属性和暗色类。

## 防 FOUC

```ts
import { themeInitScript } from '@apform-ui/themes'

const script = themeInitScript({
  presets: [
    { id: 'light', colorScheme: 'light' },
    { id: 'dark', colorScheme: 'dark' },
  ],
})
```

将返回的 `<script>` 放到 `<head>` 最前面；脚本与插件共用初始主题解析逻辑，并只接受白名单中的主题 id。

## 图表色板与静态构建

```ts
import { buildThemeCss, chartPalette } from '@apform-ui/themes'

const palette = chartPalette()
const css = buildThemeCss({
  seed: {
    '--apf-color-primary': '#7C3AED',
  },
})
```

`chartPalette()` 直接转发 `@apform-ui/core/chart`，与 `MetricChart` 共用唯一实现；无 DOM 或变量缺失时回落 `CHART_COLORS`。

`buildThemeCss()` 只输出 seed 涉及的值及其派生项，不重复 core 默认值；适合 SSR 或静态品牌产物。

## 文档

完整说明与自动生成的 163 条 token 表见仓库 `docs/guide/themes.md`。
