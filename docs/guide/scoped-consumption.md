# 按需导入与应用隔离

APForm Core 1.25 支持 Element Plus `2.14.2` 和 `2.14.10`。应用显式安装其中一个版本，Vue 用 `^3.5.0`。已有应用可继续使用 `@apform-ui/core`、`style.css` 及原有的 chat、bpmn、chart 入口。

```sh
npm install @apform-ui/core@1.25.0 element-plus@2.14.10 vue@^3.5.0
```

| 入口 | 用途 |
| --- | --- |
| `@apform-ui/core/element` | Element Plus 的原始命名导出和类型。全量安装器以 `ElementPlus` 命名导出 |
| `@apform-ui/core/icons` | 公开图标。语义图标继续使用 `AppIcon` |
| `@apform-ui/core/locale` | `zhCN`、`zhTW`、`en`，其他语言按 `@apform-ui/core/locale/fr` 的方式导入。`gl` 需要 Element Plus `2.14.10` |
| `@apform-ui/core/scoped` | `ApformProvider`、`AppDialog`、`ConfirmDialog`、`FormDialog`、列表组件和反馈组合函数 |
| `@apform-ui/core/styles/scoped` | 编译带根选择器和 Element Plus 前缀的 CSS。支持 Vite 和 Node 构建脚本 |

## 样式与主题

给每个应用分配一个根类和 Element Plus 前缀，配置 Vite 插件并显式导入 CSS。`components` 写 Element Plus 样式目录名，插件从消费端安装的 Element Plus 读取依赖。例如 `pagination` 会带入 `input` 和 `select`。`elementStyleFiles` 可以列出实际文件，`compileScopedStyles` 可以在 Vite 以外生成 CSS。

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { apformScopedStyles } from '@apform-ui/core/styles/scoped'

export default defineConfig({
  plugins: [vue(), apformScopedStyles({
    inventory: {
      root: '.inventory-scope',
      namespace: 'inventory-el',
      components: ['button', 'dialog', 'select', 'alert'],
    },
  })],
})
```

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ElButton } from '@apform-ui/core/element'
import { ApformProvider, AppDialog } from '@apform-ui/core/scoped'
import 'virtual:apform/styles/inventory.css'

const open = ref(false)
</script>

<template>
  <ApformProvider
    class="inventory-scope"
    namespace="inventory-el"
    language="en"
    dialog-actions="close"
    style="--apf-color-primary: #345993"
  >
    <ElButton type="primary" @click="open = true">View details</ElButton>
    <AppDialog v-model="open" title="Notebook">
      In stock
    </AppDialog>
  </ApformProvider>
</template>
```

| CSS 配置 | 输出 |
| --- | --- |
| `components: ['button'], apform: false` | Element Plus 基础变量、按钮及其依赖 |
| `components: ['button', 'dialog']` | Element Plus 所选能力、APForm 令牌和 `/scoped` 的样式 |
| `components: 'all', apform: 'all'` | 全量 Element Plus、根入口与 `/scoped` 的 APForm 样式 |

作用域 CSS 使用 `@scope`，部署前应在应用支持的浏览器上检查。根节点和弹层应一起挂载，根节点避免 `overflow: hidden`，把滚动区放在根节点内部。应用可以在根节点声明品牌色、文字、边框、控件尺寸与圆角。派生令牌和 Element Plus 前缀变量会在作用域内解析。使用 `@apform-ui/themes` 时可以为目标节点创建独立插件并设置 `storageKey: false`、`followSystem: false`、`restoreOnUnmount: true`。已有全局样式和作用域样式分别引入到对应的应用入口。

## 语言与弹层

`language` 支持 `zh-CN`、`zh-TW` 和 `en`。把应用的当前语言传给 `language`，用 `translate(key, values)` 对接现有词典。返回 `undefined` 时使用 APForm 对应语言的默认文本。组件的显式文案属性和插槽优先。列表字段标签、状态词条、对话内容与业务提示由应用传入。

`AppDialog` 的页脚优先使用 `#footer`，其次使用组件的 `actions`、实例的 `dialogActions` 和库默认按钮。`showFooter=false` 显式隐藏页脚。`closeGuard(reason)` 可异步返回 `false` 保持打开，`fullscreen-change` 可用于重新测量内容，`close-error` 报告关闭守卫的异常。已有 `beforeClose(done)` 调用仍可使用。`ConfirmDialog` 和 `FormDialog` 默认保留确认、取消操作。正在提交时应绑定 `loading`。

`ApformProvider` 创建实例专属的浮层节点，节点在 Vue 应用挂载后可用。组合控件会沿用该节点。直接使用原语时，可以通过 `useApformScope()` 取得 `overlayTarget`，把它作为支持 `append-to` 的原语参数。服务调用使用 `useConfirm` 和 `useMessage` 可在本实例中显示并随实例卸载。`useConfirm` 的未决请求在卸载时按取消结算。原样转出的 Element Plus 全局服务保留原有调用语义。使用这些服务时需要传入目标和相应的 Vue 上下文，并保留自己的关闭句柄。

`AppPagination` 支持 `pageSizes`、`layout`、`pagerCount`、`teleported`。启用 `resetOnSizeChange` 后，更改条数时通过 `v-model:currentPage` 回到第一页。`SearchForm` 按回车提交，表单草稿在语言切换时保留。`TableRowActions` 接受链接、禁用及隐藏选项，`#action` 可渲染自己的路由链接。`BreadcrumbNav` 提供 `ariaLabel` 和当前页语义。`StatusTag` 的 `statusMap` 会随语言变化重新渲染，也可以传入 `unknownLabel`。

安装包验证示例在仓库的 `examples/scoped-consumer`。运行 `pnpm verify:pack` 会分别创建两个临时项目。加入 `--browser` 可运行 Chromium 验证。配置 `APFORM_BROWSER_CHANNEL=chrome` 可使用已经安装的 Chrome。已发布版本用 `pnpm verify:pack --registry --browser` 从 npm 安装后复测。
