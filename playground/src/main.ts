import { createApp, defineComponent, h, type Component } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/dist/index.css'
import '@apform-ui/core/tokens.css'
import '@apform-ui/core/design-tokens.css'
import '@apform-ui/core/styles/element-override.css'
import '@apform-ui/core/bpmn.css'
import '@apform-ui/themes/derive.css'
import '@apform-ui/themes/light.css'
import '@apform-ui/themes/dark.css'
import '@apform-ui/themes/examples.css'
import { createThemePlugin } from '@apform-ui/themes'
import { componentDocs, type ComponentDoc } from '@apform-ui/core/docs'
import App from './App.vue'
import DocHost from './components/DocHost.vue'
import { playgroundRoutes, routeComponents } from './routes'

/**
 * 无独立 doc 文件时的兜底元数据（仅标题；空表不渲染 API 区）
 * @param name 侧栏标签名
 */
function fallbackDoc(name: string): ComponentDoc {
  return {
    name,
    titleZh: '',
    description: `${name} 用法示例。`,
  }
}

/**
 * 有文档元数据则套 DocHost；无元数据也套兜底 DocHost，保证每页有标题
 * @param label 侧栏标签
 * @param loader 异步 demo 加载器
 */
function wrapPage(
  label: string,
  loader: () => Promise<{ default: unknown }>,
): () => Promise<Component> {
  const docName = label.replace(/\s*\(alias\)\s*$/i, '')
  return async () => {
    const mod = await loader()
    const Demo = mod.default as Component
    const resolvedName = componentDocs[docName] ? docName : undefined
    return defineComponent({
      name: `Doc_${docName}`,
      setup() {
        return () =>
          h(DocHost, {
            docName: resolvedName,
            fallbackDoc: resolvedName ? undefined : fallbackDoc(docName),
            demo: Demo,
          })
      },
    })
  }
}

/** 指南 / 场景页：不套组件 API DocHost */
function isBareDocPath(path: string): boolean {
  return path === '/' || path.startsWith('/guide/') || path.startsWith('/scenes/')
}

const router = createRouter({
  history: createWebHistory('/schema-platform/apform-ui/'),
  routes: playgroundRoutes.map((r) => {
    const { path, label } = r
    const guide = 'guide' in r ? (r as { guide?: string }).guide : undefined
    return {
      path,
      meta: guide ? { guide } : {},
      /** Overview / 指南 / 场景不套组件 API 壳 */
      component: isBareDocPath(path)
        ? routeComponents[path]
        : wrapPage(label, routeComponents[path]),
    }
  }),
})

const app = createApp(App)
app.use(ElementPlus, { locale: zhCn })
app.use(createThemePlugin({
  presets: [
    { id: 'light', label: '明亮', colorScheme: 'light' },
    { id: 'dark', label: '暗色', colorScheme: 'dark' },
    { id: 'brand', label: '品牌示例', colorScheme: 'light' },
    { id: 'brand-dark', label: '品牌暗色', colorScheme: 'dark' },
  ],
  defaultTheme: 'light',
}))
app.use(router)
app.mount('#app')
