<script setup lang="ts">
/**
 * 主题换肤对照页：预设切换 + 5 变量实时覆盖 + Element Plus 联动画布
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useClipboard } from '@apform-ui/core'
import { useTheme } from '@apform-ui/themes'
import { useDocsLocale } from '../../composables/useDocsLocale'
import { themePresetLabel } from '../../utils/themePresets'
import themesMd from '../../../../docs/guide/themes.md?raw'
import { renderGuideMd } from '../../utils/renderGuideMd'

interface ThemeField {
  name: string
  label: string
  fallback: string
  hint: string
  colorPicker?: boolean
}

interface BrandPreset {
  id: string
  label: string
  swatch: string
  values: Record<string, string>
}

const { theme, setTheme, presets } = useTheme()
const { locale } = useDocsLocale()
const { copy } = useClipboard()

const THEME_OPTIONS = computed(() =>
  presets.map((preset) => ({
    id: preset.id,
    label: themePresetLabel(preset, locale.value),
  })),
)

const FIELDS: readonly ThemeField[] = [
  {
    name: '--apf-color-primary',
    label: '主色',
    fallback: '#0060A2',
    hint: '#7C3AED',
    colorPicker: true,
  },
  {
    name: '--apf-color-primary-rgb',
    label: 'RGB',
    fallback: '0, 96, 162',
    hint: '124, 58, 237',
  },
  {
    name: '--apf-color-primary-hover',
    label: 'Hover',
    fallback: '#4581E9',
    hint: '#8F5BF2',
    colorPicker: true,
  },
  {
    name: '--apf-color-primary-light',
    label: 'Light',
    fallback: '#4581E9',
    hint: '#8F5BF2',
    colorPicker: true,
  },
  {
    name: '--apf-color-primary-lighter',
    label: 'Lighter',
    fallback: '#EEF5FF',
    hint: '#F3EEFF',
    colorPicker: true,
  },
]

const BRAND_PRESETS: readonly BrandPreset[] = [
  {
    id: 'ocean',
    label: '品牌蓝',
    swatch: '#0060A2',
    values: {
      '--apf-color-primary': '#0060A2',
      '--apf-color-primary-rgb': '0, 96, 162',
      '--apf-color-primary-hover': '#4581E9',
      '--apf-color-primary-light': '#4581E9',
      '--apf-color-primary-lighter': '#EEF5FF',
    },
  },
  {
    id: 'violet',
    label: '品牌紫',
    swatch: '#7C3AED',
    values: {
      '--apf-color-primary': '#7C3AED',
      '--apf-color-primary-rgb': '124, 58, 237',
      '--apf-color-primary-hover': '#8F5BF2',
      '--apf-color-primary-light': '#8F5BF2',
      '--apf-color-primary-lighter': '#F3EEFF',
    },
  },
  {
    id: 'jade',
    label: '翡翠绿',
    swatch: '#178A63',
    values: {
      '--apf-color-primary': '#178A63',
      '--apf-color-primary-rgb': '23, 138, 99',
      '--apf-color-primary-hover': '#28AE80',
      '--apf-color-primary-light': '#28AE80',
      '--apf-color-primary-lighter': '#E9F7F1',
    },
  },
  {
    id: 'amber',
    label: '暖橙',
    swatch: '#C25E00',
    values: {
      '--apf-color-primary': '#C25E00',
      '--apf-color-primary-rgb': '194, 94, 0',
      '--apf-color-primary-hover': '#E97A18',
      '--apf-color-primary-light': '#E97A18',
      '--apf-color-primary-lighter': '#FFF4E8',
    },
  },
]

const values = ref<Record<string, string>>({})
const customActive = ref(false)
const copied = ref(false)
const demoSwitch = ref(true)
const demoPage = ref(2)
const demoInput = ref('主题输入框')

const guideHtml = computed(() =>
  renderGuideMd(themesMd.replace(/^# .+\r?\n+/, '')),
)

const currentThemeLabel = computed(
  () => THEME_OPTIONS.value.find((option) => option.id === theme.value)?.label ?? theme.value,
)

const activeBrandId = computed(() => {
  if (!customActive.value) return ''
  const normalize = (value: string | undefined) => (value ?? '').replace(/\s+/g, '').toLowerCase()
  return BRAND_PRESETS.find((preset) =>
    FIELDS.every((field) => normalize(values.value[field.name]) === normalize(preset.values[field.name])),
  )?.id ?? ''
})

const cssPreview = computed(() => {
  const declarations = FIELDS.map((field) => {
    const value = values.value[field.name]?.trim() || field.fallback
    return `  ${field.name}: ${value};`
  })
  return `:root {\n${declarations.join('\n')}\n}`
})

function normalizeHex(value: string): string | null {
  const full = value.trim().match(/^#([0-9a-f]{6})$/i)
  if (full) return `#${full[1]}`.toUpperCase()
  const short = value.trim().match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i)
  if (!short) return null
  return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toUpperCase()
}

function pickerValue(value: string | undefined, fallback: string): string {
  return normalizeHex(value ?? '') ?? normalizeHex(fallback) ?? '#000000'
}

function clearInlineOverrides(): void {
  const root = document.documentElement
  for (const field of FIELDS) root.style.removeProperty(field.name)
  customActive.value = false
}

function readThemeValues(): void {
  const styles = getComputedStyle(document.documentElement)
  const next: Record<string, string> = {}
  for (const field of FIELDS) {
    next[field.name] = styles.getPropertyValue(field.name).trim() || field.fallback
  }
  values.value = next
}

function resetCustom(): void {
  clearInlineOverrides()
  readThemeValues()
}

function selectTheme(id: string): void {
  clearInlineOverrides()
  if (theme.value !== id) setTheme(id)
  void nextTick(readThemeValues)
}

function applyInlineValue(name: string, value: string): void {
  values.value = { ...values.value, [name]: value }
  const root = document.documentElement
  const trimmed = value.trim()
  if (trimmed) root.style.setProperty(name, trimmed)
  else root.style.removeProperty(name)
  customActive.value = FIELDS.some(
    (field) => root.style.getPropertyValue(field.name).trim() !== '',
  )
}

function syncRgbFromHex(hex: string): void {
  const normalized = normalizeHex(hex)
  if (!normalized) return
  const channel = (offset: number) => Number.parseInt(normalized.slice(offset, offset + 2), 16)
  applyInlineValue(
    '--apf-color-primary-rgb',
    `${channel(1)}, ${channel(3)}, ${channel(5)}`,
  )
}

function onValueChange(name: string, value: string | number): void {
  const normalized = String(value)
  applyInlineValue(name, normalized)
  if (name === '--apf-color-primary') syncRgbFromHex(normalized)
}

function applyBrandPreset(preset: BrandPreset): void {
  clearInlineOverrides()
  const next: Record<string, string> = {}
  for (const field of FIELDS) {
    const value = preset.values[field.name] ?? field.fallback
    next[field.name] = value
    document.documentElement.style.setProperty(field.name, value)
  }
  values.value = next
  customActive.value = true
}

async function copyCss(): Promise<void> {
  const ok = await copy(cssPreview.value)
  if (!ok) return
  copied.value = true
  window.setTimeout(() => {
    copied.value = false
  }, 1600)
}

watch(theme, async () => {
  clearInlineOverrides()
  await nextTick()
  readThemeValues()
})

onMounted(readThemeValues)
</script>

<template>
  <div class="theming-page">
    <header class="theming-hero">
      <p class="eyebrow">GUIDE · THEMING</p>
      <h1>主题与品牌换肤</h1>
      <p class="lead">
        覆盖 5 个 CSS 变量完成品牌换肤；六档阶梯与 Element Plus 桥接自动跟随。
        主题真相在 CSS，JS 只负责切换与读取。
      </p>
      <div class="theme-switcher" role="group" aria-label="主题预设">
        <button
          v-for="option in THEME_OPTIONS"
          :key="option.id"
          type="button"
          class="theme-chip"
          :class="{ active: theme === option.id }"
          @click="selectTheme(option.id)"
        >
          <span class="preset-swatch" :data-theme="option.id" aria-hidden="true">
            <i class="preset-swatch-primary" />
            <i class="preset-swatch-soft" />
          </span>
          {{ option.label }}
          <code>{{ option.id }}</code>
        </button>
      </div>
    </header>

    <section id="customize" class="theming-panel">
      <div class="panel-head">
        <div>
          <h2>切换与定制主题</h2>
          <p>
            选择快捷品牌色或直接编辑 5 个变量；输入会实时写入
            <code>document.documentElement.style</code>，切换预设会先清理自定义覆盖。
          </p>
        </div>
        <div class="panel-actions">
          <span class="theme-state" :class="{ custom: customActive }">
            {{ customActive ? '自定义覆盖中' : `当前预设：${currentThemeLabel}` }}
          </span>
          <el-button v-if="customActive" link type="primary" @click="resetCustom">
            重置自定义
          </el-button>
        </div>
      </div>

      <div class="brand-presets" role="group" aria-label="快捷品牌配色">
        <button
          v-for="preset in BRAND_PRESETS"
          :key="preset.id"
          type="button"
          class="brand-chip"
          :class="{ active: activeBrandId === preset.id }"
          @click="applyBrandPreset(preset)"
        >
          <i class="brand-dot" :style="{ backgroundColor: preset.swatch }" />
          {{ preset.label }}
        </button>
      </div>

      <div class="field-grid">
        <label v-for="field in FIELDS" :key="field.name" class="theme-field">
          <span class="field-label">
            {{ field.label }}
            <code>{{ field.name }}</code>
          </span>
          <span class="field-control">
            <input
              v-if="field.colorPicker"
              type="color"
              class="theme-color-picker"
              :value="pickerValue(values[field.name], field.fallback)"
              :aria-label="`${field.label}取色`"
              @input="onValueChange(field.name, ($event.target as HTMLInputElement).value)"
            />
            <el-input
              :model-value="values[field.name] ?? ''"
              :placeholder="field.hint"
              @update:model-value="onValueChange(field.name, $event)"
            />
          </span>
        </label>
      </div>
      <p class="panel-hint">
        改主色会自动同步 RGB 通道并派生六档阶梯；<code>-hover</code> / <code>-light</code> /
        <code>-lighter</code> 是显式设计值，需要同时调整对应输入。
      </p>

      <div class="css-export">
        <div class="css-export-head">
          <span>当前 CSS 覆盖</span>
          <button type="button" class="copy-btn" @click="copyCss">
            {{ copied ? '已复制' : '复制 CSS' }}
          </button>
        </div>
        <pre class="css-preview"><code>{{ cssPreview }}</code></pre>
      </div>
    </section>

    <section class="canvas-grid">
      <div class="canvas-card">
        <h2>Element Plus 联动画布</h2>
        <div class="control-row">
          <el-button>默认按钮</el-button>
          <el-button type="primary">主按钮（悬停查看）</el-button>
          <el-button type="primary" disabled>禁用按钮</el-button>
          <el-button type="primary" link>链接按钮</el-button>
        </div>
        <div class="control-row">
          <el-tag type="primary" effect="plain">plain 标签</el-tag>
          <el-switch v-model="demoSwitch" />
          <el-input v-model="demoInput" class="demo-input" />
        </div>
        <div class="control-row">
          <el-pagination
            v-model:current-page="demoPage"
            layout="prev, pager, next"
            :total="60"
            :page-size="10"
            :pager-count="5"
          />
        </div>
      </div>

      <div class="canvas-card soft-card">
        <h2>D1 换肤校验</h2>
        <p>
          浅底读取 <code>--apf-color-primary-bg-light</code>（指向
          <code>-lighter</code>），hover 样例读取 <code>--apf-color-primary-hover</code>。
        </p>
        <div class="d1-row">
          <span class="d1-swatch">浅底卡片</span>
          <span class="d1-hover">hover 态</span>
          <el-button type="primary" class="d1-hover-btn">悬停我</el-button>
        </div>
      </div>
    </section>

    <hr class="divider" />

    <article class="guide-doc" v-html="guideHtml" />
  </div>
</template>

<style scoped>
.theming-page {
  max-width: 980px;
  padding: 8px 8px 56px;
}

.theming-hero {
  padding: 24px 28px;
  border: 1px solid var(--apf-border-light, #ebedf3);
  border-radius: 16px;
  background:
    radial-gradient(110% 120% at 0% 0%, var(--apf-color-primary-bg-light, #eef5ff), transparent 58%),
    var(--apf-bg-surface, #fafbfc);
}

.eyebrow {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--apf-color-primary, #0060a2);
}

.theming-hero h1 {
  margin: 0 0 10px;
  font-size: 30px;
  letter-spacing: -0.02em;
}

.lead {
  max-width: 720px;
  margin: 0;
  color: var(--apf-text-regular, #606266);
  line-height: 1.75;
}

.theme-switcher {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 20px;
}

.theme-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px 6px 8px;
  border: 1px solid var(--apf-border-base, #d5dde3);
  border-radius: 999px;
  background: var(--apf-bg-white, #fff);
  color: var(--apf-text-primary, #333);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.preset-swatch {
  width: 28px;
  height: 18px;
  display: inline-flex;
  overflow: hidden;
  border: 1px solid var(--apf-border-base);
  border-radius: 5px;
  background: var(--apf-bg-white);
}

.preset-swatch-primary {
  flex: 1;
  background: var(--apf-color-primary);
}

.preset-swatch-soft {
  flex: 1;
  background: var(--apf-color-primary-lighter);
}

.theme-chip code {
  color: var(--apf-text-muted, #909399);
  font-size: 11px;
}

.theme-chip.active {
  border-color: var(--apf-color-primary, #0060a2);
  background: var(--apf-color-primary-bg-light, #eef5ff);
  color: var(--apf-color-primary, #0060a2);
  font-weight: 600;
}

.theming-panel,
.canvas-card {
  margin-top: 16px;
  padding: 20px;
  border: 1px solid var(--apf-border-light, #ebedf3);
  border-radius: 14px;
  background: var(--apf-bg-white, #fff);
}

.theming-panel {
  scroll-margin-top: 76px;
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 16px;
}

.panel-head h2,
.canvas-card h2 {
  margin: 0 0 6px;
  font-size: 16px;
}

.panel-head p,
.canvas-card p {
  margin: 0;
  color: var(--apf-text-secondary, #666);
  font-size: 13px;
  line-height: 1.65;
}

.panel-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.theme-state {
  display: inline-flex;
  align-items: center;
  padding: 4px 9px;
  border: 1px solid var(--apf-border-base);
  border-radius: 999px;
  background: var(--apf-bg-gray);
  color: var(--apf-text-secondary);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.theme-state.custom {
  border-color: color-mix(in srgb, var(--apf-color-primary) 30%, var(--apf-border-base));
  background: var(--apf-color-primary-bg-light);
  color: var(--apf-color-primary);
}

.brand-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.brand-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border: 1px solid var(--apf-border-base);
  border-radius: 8px;
  background: var(--apf-bg-surface);
  color: var(--apf-text-regular);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, color 0.15s;
}

.brand-chip:hover,
.brand-chip.active {
  border-color: color-mix(in srgb, var(--apf-color-primary) 35%, var(--apf-border-base));
  background: var(--apf-color-primary-bg-light);
  color: var(--apf-color-primary);
}

.brand-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--apf-text-title) 14%, transparent);
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.theme-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-control {
  display: flex;
  align-items: center;
  gap: 8px;
}

.field-control :deep(.el-input) {
  flex: 1;
  min-width: 0;
}

.theme-color-picker {
  width: 38px;
  height: 32px;
  flex: none;
  padding: 2px;
  border: 1px solid var(--apf-border-base);
  border-radius: 6px;
  background: var(--apf-bg-white);
  cursor: pointer;
}

.theme-color-picker::-webkit-color-swatch-wrapper {
  padding: 0;
}

.theme-color-picker::-webkit-color-swatch {
  border: none;
  border-radius: 4px;
}

.field-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--apf-text-regular, #606266);
}

.field-label code,
.panel-hint code,
.canvas-card code {
  font-size: 11px;
  color: var(--apf-color-primary, #0060a2);
}

.panel-hint {
  margin: 14px 0 0;
  color: var(--apf-text-muted, #909399);
  font-size: 12px;
  line-height: 1.6;
}

.css-export {
  margin-top: 16px;
  border: 1px solid var(--apf-border-light);
  border-radius: 10px;
  overflow: hidden;
  background: var(--apf-bg-surface);
}

.css-export-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--apf-border-light);
  background: var(--apf-bg-gray);
  color: var(--apf-text-secondary);
  font-size: 12px;
  font-weight: 600;
}

.copy-btn {
  padding: 3px 9px;
  border: 1px solid color-mix(in srgb, var(--apf-color-primary) 28%, var(--apf-border-base));
  border-radius: 6px;
  background: var(--apf-bg-white);
  color: var(--apf-color-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.copy-btn:hover {
  background: var(--apf-color-primary-bg-light);
}

.css-preview {
  margin: 0;
  padding: 12px 14px;
  overflow: auto;
  color: var(--apf-text-primary);
  font-family: var(--docs-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12px;
  line-height: 1.55;
}

.css-preview code {
  padding: 0;
  background: transparent;
  color: inherit;
}

.canvas-grid {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 16px;
}

.control-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
}

.demo-input {
  width: 180px;
}

.soft-card {
  background: var(--apf-color-primary-bg-light, #eef5ff);
  border-color: color-mix(in srgb, var(--apf-color-primary) 18%, var(--apf-border-light));
}

.d1-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 18px;
}

.d1-swatch,
.d1-hover {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 14px;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 500;
}

.d1-swatch {
  border: 1px solid var(--apf-color-primary, #0060a2);
  color: var(--apf-color-primary, #0060a2);
  background: var(--apf-color-primary-bg-light, #eef5ff);
}

.d1-hover {
  color: var(--apf-text-inverse, #fff);
  background: var(--apf-color-primary-hover, #4581e9);
}

.divider {
  margin: 32px 0 8px;
  border: 0;
  border-top: 1px solid var(--apf-border-light, #ebedf3);
}

.guide-doc {
  max-width: 880px;
  padding: 8px 8px 48px;
  line-height: 1.7;
  color: var(--apf-text-primary, #333);
}

.guide-doc :deep(h1) {
  font-size: 28px;
  margin: 0 0 16px;
}

.guide-doc :deep(h2) {
  font-size: 20px;
  margin: 28px 0 12px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--apf-border-light, #ebedf3);
}

.guide-doc :deep(h3) {
  font-size: 16px;
  margin: 22px 0 8px;
}

.guide-doc :deep(p) {
  margin: 0 0 12px;
}

.guide-doc :deep(code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.9em;
  background: color-mix(in srgb, var(--apf-color-primary) 7%, transparent);
  padding: 1px 5px;
  border-radius: 4px;
}

.guide-doc :deep(.guide-pre) {
  background: var(--apf-bg-surface);
  color: var(--apf-text-primary);
  border: 1px solid var(--apf-border-light);
  padding: 14px 16px;
  border-radius: 8px;
  overflow: auto;
  margin: 12px 0 16px;
}

.guide-doc :deep(.guide-pre code) {
  background: transparent;
  color: inherit;
  padding: 0;
}

.guide-doc :deep(.guide-table-wrap) {
  overflow: auto;
  margin: 12px 0 16px;
}

.guide-doc :deep(.guide-table) {
  border-collapse: collapse;
  width: 100%;
  font-size: 13px;
}

.guide-doc :deep(.guide-table th),
.guide-doc :deep(.guide-table td) {
  border: 1px solid var(--apf-border-light, #e3e8ef);
  padding: 8px 10px;
  text-align: left;
  vertical-align: top;
}

.guide-doc :deep(.guide-table th) {
  background: var(--apf-bg-gray, #f5f6fa);
}

.guide-doc :deep(ul) {
  padding-left: 1.25rem;
  margin: 0 0 12px;
}

@media (max-width: 820px) {
  .field-grid,
  .canvas-grid {
    grid-template-columns: 1fr;
  }

  .theming-hero {
    padding: 20px;
  }

  .panel-head {
    align-items: stretch;
  }

  .panel-actions {
    justify-content: space-between;
  }
}
</style>
