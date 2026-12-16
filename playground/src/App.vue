<script setup lang="ts">
/**
 * 文档站壳层 — 顶栏 + 左导航 + 主内容；侧栏分组支持中英文切换
 */
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { SCHEMA_UI_VERSION } from '@apform-ui/core'
import { playgroundRoutes, type PlaygroundRoute } from './routes'
import { useDocsLocale } from './composables/useDocsLocale'
import ThemeSwitcher from './components/ThemeSwitcher.vue'

const route = useRoute()
const router = useRouter()
const navQuery = ref('')
const { t, locale, toggleLocale, groupLabel, routeLabel } = useDocsLocale()

const navGroups = computed(() => {
  const q = navQuery.value.trim().toLowerCase()
  const map = new Map<string, PlaygroundRoute[]>()
  for (const item of playgroundRoutes) {
    if (item.path === '/') continue
    const gLabel = groupLabel(item.group).toLowerCase()
    const label = routeLabel(item).toLowerCase()
    if (
      q &&
      !item.label.toLowerCase().includes(q) &&
      !label.includes(q) &&
      !item.group.toLowerCase().includes(q) &&
      !gLabel.includes(q)
    ) {
      continue
    }
    const list = map.get(item.group) ?? []
    list.push(item)
    map.set(item.group, list)
  }
  return [...map.entries()]
})

function onSearchEnter() {
  const q = navQuery.value.trim().toLowerCase()
  if (!q) return
  const hit = playgroundRoutes.find(
    (r) =>
      r.path !== '/'
      && (
        r.label.toLowerCase().includes(q)
        || routeLabel(r).toLowerCase().includes(q)
      ),
  )
  if (hit) router.push(hit.path)
}
</script>

<template>
  <div class="docs">
    <header class="topbar">
      <router-link to="/" class="logo">
        <img src="./assets/logo.svg" alt="APForm" class="logo-icon" />
        <span class="logo-text">APForm</span>
        <span class="logo-version">v{{ SCHEMA_UI_VERSION }}</span>
      </router-link>

      <div class="top-center">
        <label class="top-search">
          <svg class="search-icon" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd" />
          </svg>
          <input
            v-model="navQuery"
            type="search"
            :placeholder="t.searchPlaceholder"
            @keydown.enter.prevent="onSearchEnter"
          />
          <kbd class="search-kbd">⌘K</kbd>
        </label>
      </div>

      <div class="top-actions">
        <button
          type="button"
          class="lang-btn"
          :title="locale === 'zh' ? 'Switch to English' : '切换到中文'"
          @click="toggleLocale"
        >
          {{ t.langSwitch }}
        </button>
        <a href="https://github.com/nan1010082085" target="_blank" class="icon-btn" title="GitHub">
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M10 0C4.477 0 0 4.484 0 10.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0110 4.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.203 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0020 10.017C20 4.484 15.522 0 10 0z" clip-rule="evenodd" />
          </svg>
        </a>
        <ThemeSwitcher />
      </div>
    </header>

    <div class="body">
      <aside class="sidebar">
        <nav class="side-nav">
          <router-link
            to="/"
            class="side-link"
            :class="{ active: route.path === '/' }"
          >
            {{ t.overviewNav }}
          </router-link>

          <div v-for="[group, items] in navGroups" :key="group" class="side-group">
            <div class="side-group-title">{{ groupLabel(group) }}</div>
            <router-link
              v-for="item in items"
              :key="item.path"
              :to="item.path"
              class="side-link"
              :class="{ active: route.path === item.path }"
            >
              {{ routeLabel(item) }}
            </router-link>
          </div>
        </nav>
      </aside>

      <main class="main">
        <router-view :key="route.path" />
      </main>
    </div>
  </div>
</template>

<style>
:root {
  --docs-bg: var(--apf-bg-white);
  --docs-bg-soft: var(--apf-bg-gray);
  --docs-border: var(--apf-border-light);
  --docs-text: var(--apf-text-title);
  --docs-muted: var(--apf-text-muted);
  --docs-regular: var(--apf-text-regular);
  --docs-primary: var(--apf-color-primary);
  --docs-primary-soft: var(--apf-color-primary-bg-light);
  --docs-accent: var(--apf-color-primary-hover);
  --docs-sidebar: 248px;
  --docs-font: 'IBM Plex Sans', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  --docs-mono: 'JetBrains Mono', Consolas, Monaco, monospace;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html,
body,
#app {
  min-height: 100%;
}

body {
  font-family: var(--docs-font);
  color: var(--docs-text);
  background: var(--docs-bg);
  -webkit-font-smoothing: antialiased;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}

.docs {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 30;
  height: 56px;
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 0 24px;
  border-bottom: 1px solid var(--apf-border-light);
  background: color-mix(in srgb, var(--apf-bg-white) 78%, transparent);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--docs-text);
  flex-shrink: 0;
}

.logo-icon {
  width: 28px;
  height: 28px;
}

.logo-text {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.03em;
  color: var(--docs-primary);
}

.logo-version {
  font-size: 11px;
  color: var(--docs-muted);
  padding: 2px 6px;
  background: var(--docs-bg-soft);
  border-radius: 4px;
  font-weight: 500;
}

.top-center {
  flex: 1;
  display: flex;
  justify-content: center;
}

.top-search {
  position: relative;
  width: 100%;
  max-width: 400px;
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  width: 16px;
  height: 16px;
  color: var(--docs-muted);
  pointer-events: none;
}

.top-search input {
  width: 100%;
  height: 36px;
  padding: 0 60px 0 36px;
  border: 1px solid var(--docs-border);
  border-radius: 10px;
  background: var(--docs-bg-soft);
  color: var(--apf-text-primary);
  font-size: 13px;
  font-family: var(--docs-font);
  outline: none;
  transition: all 0.2s ease;
}

.top-search input:focus {
  border-color: var(--docs-primary);
  background: var(--apf-bg-white);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--apf-color-primary) 12%, transparent);
}

.search-kbd {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  padding: 2px 6px;
  font-size: 11px;
  font-family: var(--docs-mono);
  color: var(--docs-muted);
  background: var(--docs-bg);
  border: 1px solid var(--docs-border);
  border-radius: 4px;
  pointer-events: none;
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.lang-btn {
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--docs-border);
  border-radius: 8px;
  background: transparent;
  color: var(--docs-regular);
  font-size: 12px;
  font-weight: 600;
  font-family: var(--docs-font);
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}

.lang-btn:hover {
  color: var(--docs-primary);
  border-color: color-mix(in srgb, var(--apf-color-primary) 35%, var(--apf-border-base));
  background: var(--docs-primary-soft);
}

.icon-btn {
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--docs-regular);
  cursor: pointer;
  transition: all 0.15s ease;
  text-decoration: none;
}

.icon-btn svg {
  width: 18px;
  height: 18px;
}

.icon-btn:hover {
  background: var(--docs-bg-soft);
  color: var(--docs-text);
}

.body {
  display: flex;
  flex: 1;
  min-height: 0;
}

.sidebar {
  position: sticky;
  top: 56px;
  align-self: flex-start;
  width: var(--docs-sidebar);
  height: calc(100vh - 56px);
  overflow-y: auto;
  border-right: 1px solid var(--docs-border);
  background: var(--apf-bg-white);
  flex-shrink: 0;
}

.side-nav {
  padding: 12px 12px 32px;
}

.side-group {
  margin-top: 14px;
}

.side-group-title {
  padding: 8px 12px 6px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--docs-muted);
}

.side-link {
  display: block;
  padding: 7px 12px;
  border-radius: 6px;
  color: var(--docs-regular);
  text-decoration: none;
  font-size: 13px;
  line-height: 1.4;
  transition: background 0.15s, color 0.15s;
}

.side-link:hover {
  color: var(--docs-primary);
  background: var(--docs-primary-soft);
}

.side-link.active {
  color: var(--docs-primary);
  background: var(--docs-primary-soft);
  font-weight: 600;
}

.main {
  flex: 1;
  min-width: 0;
  padding: 28px 32px 72px;
  background: var(--apf-bg-white);
}

@media (max-width: 960px) {
  .body {
    flex-direction: column;
  }

  .sidebar {
    position: relative;
    top: 0;
    width: 100%;
    height: auto;
    max-height: 40vh;
    border-right: none;
    border-bottom: 1px solid var(--docs-border);
  }

  .main {
    padding: 20px 16px 48px;
  }
}
</style>
