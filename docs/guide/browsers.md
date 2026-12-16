# 浏览器支持

| 浏览器 | 最低版本 | 说明 |
|--------|----------|------|
| Chrome | 111+ | `color-mix()` 基线；主要开发与文档站验证环境 |
| Edge | 111+ | 同 Chromium |
| Firefox | 113+ | `color-mix()` 基线；复杂 canvas/PDF 请自测 |
| Safari | 16.2+ | `color-mix()` 基线 |
| iOS Safari | 16.2+ | 对话输入、文件预览建议真机抽测 |

## 主题派生与旧浏览器

`@apform-ui/themes/derive.css` 使用 `color-mix(in srgb, ...)` 派生六档主色阶梯；core 的组件样式也已在部分场景使用 `color-mix()`，因此上表是实际基线。

旧浏览器不支持 `color-mix()` 时会落到 `tokens.css` 的静态 hex fallback：默认品牌仍能正常显示，但自定义主色不会联动 EP 六档阶梯与浅底。需要旧浏览器支持静态品牌色时，使用 `buildThemeCss()` 在构建期预计算。

## 不做

- **Internet Explorer**：与 Vue 3 一致，不支持，不提供 polyfill 包。
- 不为旧 Android WebView 单独维护；若必须支持，由宿主自行 polyfill `ResizeObserver` / `structuredClone` 等。

## Polyfill

本库不内置 core-js。若目标环境缺少：

- `ResizeObserver`（部分布局/图表）
- `IntersectionObserver`（懒加载预览）

请在宿主入口按需引入。
