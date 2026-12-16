<script setup lang="ts">
/**
 * 文档站主题切换器：顶栏直接切换预设，并提供定制入口
 */
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { useTheme } from '@apform-ui/themes'
import { useDocsLocale } from '../composables/useDocsLocale'
import { themePresetLabel } from '../utils/themePresets'

const { theme, setTheme, presets } = useTheme()
const { locale, t } = useDocsLocale()
const rootRef = useTemplateRef<HTMLElement>('root')
const triggerRef = useTemplateRef<HTMLButtonElement>('trigger')
const open = ref(false)

const currentPreset = computed(
  () => presets.find((preset) => preset.id === theme.value) ?? presets[0],
)

const currentLabel = computed(() =>
  currentPreset.value
    ? themePresetLabel(currentPreset.value, locale.value)
    : theme.value,
)

function closeMenu(returnFocus = false): void {
  open.value = false
  if (returnFocus) triggerRef.value?.focus()
}

function chooseTheme(id: string): void {
  setTheme(id)
  closeMenu(true)
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (!open.value) return
  const root = rootRef.value
  if (root && event.target instanceof Node && !root.contains(event.target)) {
    closeMenu()
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
})
</script>

<template>
  <div
    ref="root"
    class="theme-control"
    @keydown.esc.stop="closeMenu(true)"
  >
    <button
      ref="trigger"
      type="button"
      class="theme-trigger"
      aria-haspopup="menu"
      aria-controls="docs-theme-menu"
      :aria-expanded="open"
      :title="t.themeSwitcher"
      @click="open = !open"
    >
      <svg class="theme-trigger-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10 3a7 7 0 1 0 0 14c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.2 0-1.1.9-2 2-2h1.4A2.6 2.6 0 0 0 17 7.9C16.4 5 13.5 3 10 3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
        <circle cx="6.5" cy="8" r="1" fill="currentColor" />
        <circle cx="9.5" cy="6" r="1" fill="currentColor" />
        <circle cx="6.5" cy="11.5" r="1" fill="currentColor" />
      </svg>
      <span class="theme-trigger-label">{{ t.themeSwitcher }}</span>
      <span class="theme-trigger-current">{{ currentLabel }}</span>
      <svg class="theme-trigger-chevron" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="m3 4.5 3 3 3-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>

    <div
      v-if="open"
      id="docs-theme-menu"
      class="theme-menu"
      role="menu"
      aria-labelledby="docs-theme-menu-title"
    >
      <p id="docs-theme-menu-title" class="theme-menu-title">{{ t.themePresets }}</p>
      <button
        v-for="preset in presets"
        :key="preset.id"
        type="button"
        role="menuitemradio"
        class="theme-option"
        :class="{ active: theme === preset.id }"
        :aria-checked="theme === preset.id"
        @click="chooseTheme(preset.id)"
      >
        <span class="theme-swatch" :data-theme="preset.id" aria-hidden="true">
          <i class="theme-swatch-primary" />
          <i class="theme-swatch-soft" />
        </span>
        <span class="theme-option-copy">
          <strong>{{ themePresetLabel(preset, locale) }}</strong>
          <code>{{ preset.id }}</code>
        </span>
        <svg v-if="theme === preset.id" class="theme-option-check" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="m3.5 8.2 2.8 2.8 6.2-6.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <router-link
        class="theme-customize"
        to="/guide/theming#customize"
        role="menuitem"
        @click="closeMenu()"
      >
        <span>{{ t.themeCustomize }}</span>
        <span aria-hidden="true">→</span>
      </router-link>
    </div>
  </div>
</template>

<style scoped>
.theme-control {
  position: relative;
}

.theme-trigger {
  height: 32px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border: 1px solid var(--apf-border-base);
  border-radius: 8px;
  background: var(--apf-bg-white);
  color: var(--apf-text-regular);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}

.theme-trigger:hover,
.theme-trigger[aria-expanded='true'] {
  color: var(--apf-color-primary);
  border-color: color-mix(in srgb, var(--apf-color-primary) 35%, var(--apf-border-base));
  background: var(--apf-color-primary-bg-light);
}

.theme-trigger-icon {
  width: 15px;
  height: 15px;
  color: var(--apf-color-primary);
  flex-shrink: 0;
}

.theme-trigger-current {
  padding-left: 6px;
  border-left: 1px solid var(--apf-border-light);
  color: var(--apf-text-muted);
  font-weight: 500;
  white-space: nowrap;
}

.theme-trigger-chevron {
  width: 11px;
  height: 11px;
  color: var(--apf-text-muted);
  transition: transform 0.15s ease;
}

.theme-trigger[aria-expanded='true'] .theme-trigger-chevron {
  transform: rotate(180deg);
}

.theme-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 50;
  width: 256px;
  padding: 8px;
  border: 1px solid var(--apf-border-base);
  border-radius: 12px;
  background: var(--apf-bg-white);
  box-shadow: var(--apf-shadow-lg);
}

.theme-menu-title {
  margin: 4px 8px 8px;
  color: var(--apf-text-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.theme-option {
  width: 100%;
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) 16px;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--apf-text-primary);
  text-align: left;
  font: inherit;
  cursor: pointer;
}

.theme-option:hover {
  background: var(--apf-bg-gray);
}

.theme-option.active {
  border-color: color-mix(in srgb, var(--apf-color-primary) 28%, var(--apf-border-base));
  background: var(--apf-color-primary-bg-light);
}

.theme-swatch {
  width: 40px;
  height: 26px;
  display: flex;
  overflow: hidden;
  border: 1px solid var(--apf-border-base);
  border-radius: 6px;
  background: var(--apf-bg-white);
}

.theme-swatch-primary {
  flex: 1;
  background: var(--apf-color-primary);
}

.theme-swatch-soft {
  flex: 1;
  background: var(--apf-color-primary-lighter);
}

.theme-option-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.theme-option-copy strong {
  font-size: 13px;
  font-weight: 600;
}

.theme-option-copy code {
  color: var(--apf-text-muted);
  font-family: var(--docs-mono);
  font-size: 11px;
}

.theme-option-check {
  width: 16px;
  height: 16px;
  color: var(--apf-color-primary);
}

.theme-customize {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 6px;
  padding: 10px 8px 4px;
  border-top: 1px solid var(--apf-border-light);
  color: var(--apf-color-primary);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.theme-customize:hover {
  color: var(--apf-color-primary-hover);
}

@media (max-width: 720px) {
  .theme-trigger-current {
    display: none;
  }
}
</style>
