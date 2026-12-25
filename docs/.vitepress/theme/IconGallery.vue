<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { iconFontFamily, iconGlyphs } from '../../../uni_modules/vapor-ui/components/vp-icon/icons'
import { buildIconKeywords, isFillIcon } from './icon-keywords'

type StyleFilter = 'all' | 'outline' | 'fill'
type CopyMode = 'name' | 'tag'

interface IconItem {
  name: string
  glyph: string
  hex: string
  lower: string
  compact: string
  segments: string[]
  isFill: boolean
  keywords: string
}

interface HighlightPart {
  text: string
  match: boolean
}

const allIcons: IconItem[] = Object.entries(iconGlyphs).map(([name, glyph]) => {
  const lower = name.toLowerCase()
  const codePoint = glyph.codePointAt(0)
  return {
    name,
    glyph,
    hex: codePoint != null ? codePoint.toString(16).toLowerCase() : '',
    lower,
    compact: lower.replace(/[-_]/g, ''),
    segments: lower.split(/[-_]+/),
    isFill: isFillIcon(name),
    keywords: buildIconKeywords(name)
  }
})

const query = ref('')
const styleFilter = ref<StyleFilter>('all')
const copyMode = ref<CopyMode>('name')
const copiedName = ref('')
const toastText = ref('')
const toastVisible = ref(false)
const mounted = ref(false)
const galleryRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)

let copiedTimer: ReturnType<typeof setTimeout> | null = null
let toastTimer: ReturnType<typeof setTimeout> | null = null

const normalizedQuery = computed(() => query.value.trim().toLowerCase())
const queryTokens = computed(() =>
  normalizedQuery.value ? normalizedQuery.value.split(/\s+/).filter(Boolean) : []
)

function matchToken(item: IconItem, token: string): boolean {
  const compactToken = token.replace(/[-_]/g, '')
  if (item.lower.includes(token)) return true
  if (compactToken && item.compact.includes(compactToken)) return true
  const hexToken = token.replace(/^(\\u|u\+|0x)/i, '')
  if (/^[0-9a-f]{3,5}$/i.test(hexToken) && item.hex.includes(hexToken)) return true
  if (item.keywords.includes(token)) return true
  return false
}

function scoreMatch(item: IconItem, fullQuery: string, tokens: string[]): number {
  const compactQuery = fullQuery.replace(/[\s\-_]/g, '')
  if (item.lower === fullQuery || item.compact === compactQuery) return 0
  if (item.lower.startsWith(fullQuery) || (compactQuery && item.compact.startsWith(compactQuery))) {
    return 1
  }
  if (tokens.every((t) => item.segments.some((seg) => seg === t || seg.startsWith(t)))) {
    return 2
  }
  if (tokens.every((t) => item.lower.includes(t) || item.compact.includes(t.replace(/[-_]/g, '')))) {
    return 3
  }
  return 4
}

/** 仅按搜索词过滤（未按线框/实底裁剪），用于计算各风格标签页的实时数量 */
const queryMatchedIcons = computed<IconItem[]>(() => {
  const tokens = queryTokens.value
  const full = normalizedQuery.value
  if (tokens.length === 0) return allIcons

  const compactFull = full.replace(/[\s\-_]/g, '')
  const matched = allIcons.filter((item) => {
    if (tokens.every((token) => matchToken(item, token))) return true
    // 兼容把无连字符复合名拆成多词输入，如 "arrow left" -> "arrowleft"
    if (compactFull && item.compact.includes(compactFull)) return true
    return false
  })

  return matched
    .map((item, idx) => ({ item, idx, score: scoreMatch(item, full, tokens) }))
    .sort((a, b) => (a.score !== b.score ? a.score - b.score : a.idx - b.idx))
    .map((entry) => entry.item)
})

const styleCounts = computed(() => {
  let outline = 0
  let fill = 0
  for (const item of queryMatchedIcons.value) {
    if (item.isFill) fill++
    else outline++
  }
  return {
    all: queryMatchedIcons.value.length,
    outline,
    fill
  }
})

const filteredIcons = computed<IconItem[]>(() => {
  if (styleFilter.value === 'all') return queryMatchedIcons.value
  const wantFill = styleFilter.value === 'fill'
  return queryMatchedIcons.value.filter((item) => item.isFill === wantFill)
})

/** 仅对 ASCII 搜索词在英文图标名中做安全分段高亮（无 v-html） */
const highlightTerms = computed<string[]>(() => {
  return queryTokens.value
    .filter((t) => /^[a-z0-9_-]+$/i.test(t) && t.length > 0)
    .sort((a, b) => b.length - a.length)
})

function getNameParts(name: string): HighlightPart[] {
  const terms = highlightTerms.value
  if (terms.length === 0) return [{ text: name, match: false }]

  const lower = name.toLowerCase()
  const len = name.length
  const flags = new Array<boolean>(len).fill(false)

  for (const term of terms) {
    let start = 0
    while (start < len) {
      const idx = lower.indexOf(term, start)
      if (idx === -1) break
      for (let i = idx; i < idx + term.length; i++) {
        flags[i] = true
      }
      start = idx + term.length
    }
  }

  const parts: HighlightPart[] = []
  let i = 0
  while (i < len) {
    const isMatch = flags[i]
    let j = i + 1
    while (j < len && flags[j] === isMatch) j++
    parts.push({ text: name.slice(i, j), match: isMatch })
    i = j
  }
  return parts
}

function getCopyPayload(name: string): string {
  return copyMode.value === 'tag' ? `<vp-icon name="${name}" />` : name
}

function clearQuery() {
  query.value = ''
  inputRef.value?.focus()
}

function resetAllFilters() {
  query.value = ''
  styleFilter.value = 'all'
  inputRef.value?.focus()
}

function fallbackCopy(text: string): boolean {
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.top = '-9999px'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

async function copyIcon(name: string) {
  const payload = getCopyPayload(name)
  let ok = false
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(payload)
      ok = true
    } else {
      ok = fallbackCopy(payload)
    }
  } catch {
    ok = fallbackCopy(payload)
  }

  if (ok) {
    copiedName.value = name
    if (copiedTimer) clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => {
      copiedName.value = ''
    }, 1400)
    showToast(`已复制 ${payload}`)
  } else {
    showToast('复制失败，请手动复制')
  }
}

function showToast(message: string) {
  toastText.value = message
  toastVisible.value = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastVisible.value = false
  }, 1800)
}

/** 当用户滚到长图标列表中部并在吸顶搜索框输入时，自动回到网格顶部查看结果 */
watch(normalizedQuery, () => {
  if (typeof window === 'undefined' || !galleryRef.value) return
  const navHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vp-nav-height')) || 64
  const rect = galleryRef.value.getBoundingClientRect()
  if (rect.top < navHeight - 8) {
    const targetTop = window.scrollY + rect.top - navHeight - 12
    window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' })
  }
})

onMounted(() => {
  mounted.value = true
})

onBeforeUnmount(() => {
  if (copiedTimer) clearTimeout(copiedTimer)
  if (toastTimer) clearTimeout(toastTimer)
})
</script>

<template>
  <div ref="galleryRef" class="vp-icon-gallery">
    <div class="vp-icon-gallery__toolbar">
      <div class="vp-icon-gallery__search">
        <svg
          class="vp-icon-gallery__search-icon"
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" stroke-linecap="round" />
        </svg>
        <input
          ref="inputRef"
          v-model="query"
          type="text"
          inputmode="search"
          autocomplete="off"
          spellcheck="false"
          class="vp-icon-gallery__input"
          placeholder="输入关键词自动搜索（支持中英文，如 search、arrow、搜索、关闭）"
          aria-label="搜索图标"
          @keydown.esc="clearQuery"
        />
        <button
          v-if="query"
          type="button"
          class="vp-icon-gallery__clear"
          title="清空搜索"
          aria-label="清空搜索"
          @click="clearQuery"
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6L6 18M6 6l12 12" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      <div class="vp-icon-gallery__controls">
        <div class="vp-icon-gallery__tabs" role="tablist" aria-label="图标风格筛选">
          <button
            type="button"
            role="tab"
            class="vp-icon-gallery__tab"
            :class="{ 'is-active': styleFilter === 'all' }"
            :aria-selected="styleFilter === 'all'"
            @click="styleFilter = 'all'"
          >
            <span>全部</span>
            <span class="vp-icon-gallery__tab-count">{{ styleCounts.all }}</span>
          </button>
          <button
            type="button"
            role="tab"
            class="vp-icon-gallery__tab"
            :class="{ 'is-active': styleFilter === 'outline' }"
            :aria-selected="styleFilter === 'outline'"
            @click="styleFilter = 'outline'"
          >
            <span>线框</span>
            <span class="vp-icon-gallery__tab-count">{{ styleCounts.outline }}</span>
          </button>
          <button
            type="button"
            role="tab"
            class="vp-icon-gallery__tab"
            :class="{ 'is-active': styleFilter === 'fill' }"
            :aria-selected="styleFilter === 'fill'"
            @click="styleFilter = 'fill'"
          >
            <span>实底</span>
            <span class="vp-icon-gallery__tab-count">{{ styleCounts.fill }}</span>
          </button>
        </div>

        <div class="vp-icon-gallery__mode" role="group" aria-label="点击复制格式">
          <button
            type="button"
            class="vp-icon-gallery__mode-btn"
            :class="{ 'is-active': copyMode === 'name' }"
            :aria-pressed="copyMode === 'name'"
            @click="copyMode = 'name'"
          >
            复制名称
          </button>
          <button
            type="button"
            class="vp-icon-gallery__mode-btn"
            :class="{ 'is-active': copyMode === 'tag' }"
            :aria-pressed="copyMode === 'tag'"
            @click="copyMode = 'tag'"
          >
            复制代码
          </button>
        </div>
      </div>

      <div class="vp-icon-gallery__meta">
        <span v-if="normalizedQuery">
          找到 <strong>{{ filteredIcons.length }}</strong> 个匹配图标（共 {{ allIcons.length }} 个）
        </span>
        <span v-else>
          共 <strong>{{ filteredIcons.length }}</strong> 个图标，点击任意图标即可{{
            copyMode === 'tag' ? '复制组件标签' : '复制图标名称'
          }}
        </span>
      </div>
    </div>

    <div v-if="filteredIcons.length > 0" class="vp-icon-gallery__grid">
      <button
        v-for="item in filteredIcons"
        :key="item.name"
        type="button"
        class="vp-icon-gallery__item"
        :class="{ 'is-copied': copiedName === item.name }"
        :title="`点击复制 ${getCopyPayload(item.name)}`"
        :aria-label="`复制图标 ${item.name}`"
        @click="copyIcon(item.name)"
      >
        <span
          class="vp-icon-gallery__glyph"
          :style="{ fontFamily: iconFontFamily }"
          aria-hidden="true"
        >{{ item.glyph }}</span>
        <span v-if="copiedName === item.name" class="vp-icon-gallery__copied-label">已复制</span>
        <span v-else class="vp-icon-gallery__name">
          <template v-for="(part, idx) in getNameParts(item.name)" :key="idx">
            <mark v-if="part.match" class="vp-icon-gallery__mark">{{ part.text }}</mark>
            <template v-else>{{ part.text }}</template>
          </template>
        </span>
      </button>
    </div>

    <div v-else class="vp-icon-gallery__empty">
      <div class="vp-icon-gallery__empty-title">
        未找到与「{{ query.trim() }}」匹配的{{
          styleFilter === 'outline' ? '线框' : styleFilter === 'fill' ? '实底' : ''
        }}图标
      </div>
      <div class="vp-icon-gallery__empty-actions">
        <button
          v-if="styleFilter !== 'all' && styleCounts.all > 0"
          type="button"
          class="vp-icon-gallery__empty-btn is-primary"
          @click="styleFilter = 'all'"
        >
          查看「全部」中的 {{ styleCounts.all }} 个结果
        </button>
        <button
          type="button"
          class="vp-icon-gallery__empty-btn"
          @click="resetAllFilters"
        >
          清空搜索条件
        </button>
      </div>
    </div>

    <Teleport v-if="mounted" to="body">
      <Transition name="vp-icon-toast">
        <div
          v-if="toastVisible"
          class="vp-icon-gallery__toast"
          role="status"
          aria-live="polite"
        >
          {{ toastText }}
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style>
@font-face {
  font-family: 'vapor';
  src: url('../../../uni_modules/vapor-ui/static/vapor-icons.woff2') format('woff2');
  font-weight: normal;
  font-style: normal;
  font-display: swap;
}

.vp-icon-gallery__toast {
  position: fixed;
  bottom: 28px;
  left: 50%;
  z-index: 200;
  max-width: calc(100vw - 32px);
  padding: 9px 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  background-color: var(--vp-c-text-1);
  color: var(--vp-c-bg);
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
  transform: translateX(-50%);
  pointer-events: none;
}

.vp-icon-toast-enter-active,
.vp-icon-toast-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.vp-icon-toast-enter-from,
.vp-icon-toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}
</style>

<style scoped>
.vp-icon-gallery {
  margin-top: 16px;
}

.vp-icon-gallery__toolbar {
  padding: 12px 0 10px;
  background-color: var(--vp-c-bg);
}

@media (min-width: 960px) {
  .vp-icon-gallery__toolbar {
    position: sticky;
    top: var(--vp-nav-height, 64px);
    z-index: 10;
    border-bottom: 1px solid var(--vp-c-divider);
    margin-bottom: 14px;
  }
}

.vp-icon-gallery__search {
  position: relative;
  display: flex;
  align-items: center;
}

.vp-icon-gallery__search-icon {
  position: absolute;
  left: 12px;
  color: var(--vp-c-text-3);
  pointer-events: none;
}

.vp-icon-gallery__input {
  width: 100%;
  height: 40px;
  padding: 0 36px 0 38px;
  border: 1px solid var(--vp-c-border);
  border-radius: 10px;
  background-color: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-size: 14px;
  line-height: 1.4;
  transition: border-color 0.2s, background-color 0.2s, box-shadow 0.2s;
}

.vp-icon-gallery__input::placeholder {
  color: var(--vp-c-text-3);
}

.vp-icon-gallery__input:hover {
  border-color: var(--vp-c-text-3);
}

.vp-icon-gallery__input:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-bg);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}

.vp-icon-gallery__clear {
  position: absolute;
  right: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--vp-c-text-3);
  cursor: pointer;
  transition: color 0.15s, background-color 0.15s;
}

.vp-icon-gallery__clear:hover {
  background-color: var(--vp-c-default-soft);
  color: var(--vp-c-text-1);
}

.vp-icon-gallery__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  margin-top: 10px;
}

.vp-icon-gallery__tabs,
.vp-icon-gallery__mode {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background-color: var(--vp-c-bg-soft);
}

.vp-icon-gallery__tab,
.vp-icon-gallery__mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  transition: color 0.15s, background-color 0.15s, box-shadow 0.15s;
}

.vp-icon-gallery__tab:hover,
.vp-icon-gallery__mode-btn:hover {
  color: var(--vp-c-text-1);
}

.vp-icon-gallery__tab.is-active,
.vp-icon-gallery__mode-btn.is-active {
  background-color: var(--vp-c-bg);
  color: var(--vp-c-brand-1);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.vp-icon-gallery__tab-count {
  font-size: 11px;
  color: var(--vp-c-text-3);
  font-variant-numeric: tabular-nums;
}

.vp-icon-gallery__tab.is-active .vp-icon-gallery__tab-count {
  color: var(--vp-c-brand-1);
}

.vp-icon-gallery__meta {
  margin-top: 8px;
  font-size: 12px;
  color: var(--vp-c-text-2);
  line-height: 1.5;
}

.vp-icon-gallery__meta strong {
  color: var(--vp-c-text-1);
  font-weight: 600;
}

.vp-icon-gallery__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(116px, 1fr));
  gap: 10px;
  margin-top: 12px;
}

@media (max-width: 480px) {
  .vp-icon-gallery__grid {
    grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
    gap: 8px;
  }
}

.vp-icon-gallery__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 86px;
  padding: 14px 8px 11px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background-color: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  cursor: pointer;
  user-select: none;
  transition: border-color 0.18s, background-color 0.18s, transform 0.18s, box-shadow 0.18s;
}

.vp-icon-gallery__item:hover {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-bg);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  transform: translateY(-1px);
}

.vp-icon-gallery__item:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 1px;
}

.vp-icon-gallery__item:active {
  transform: translateY(0);
}

.vp-icon-gallery__item.is-copied {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
}

.vp-icon-gallery__glyph {
  font-size: 26px;
  font-style: normal;
  font-weight: normal;
  line-height: 1;
  color: var(--vp-c-text-1);
  transition: color 0.18s, transform 0.18s;
}

.vp-icon-gallery__item:hover .vp-icon-gallery__glyph,
.vp-icon-gallery__item.is-copied .vp-icon-gallery__glyph {
  color: var(--vp-c-brand-1);
  transform: scale(1.12);
}

.vp-icon-gallery__name {
  width: 100%;
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  line-height: 1.35;
  color: var(--vp-c-text-2);
  text-align: center;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.vp-icon-gallery__item:hover .vp-icon-gallery__name {
  color: var(--vp-c-text-1);
}

.vp-icon-gallery__copied-label {
  font-size: 11px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--vp-c-brand-1);
}

.vp-icon-gallery__mark {
  padding: 0 1px;
  border-radius: 3px;
  background-color: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.vp-icon-gallery__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 14px;
  padding: 40px 20px;
  border: 1px dashed var(--vp-c-divider);
  border-radius: 12px;
  background-color: var(--vp-c-bg-soft);
  text-align: center;
}

.vp-icon-gallery__empty-title {
  font-size: 14px;
  color: var(--vp-c-text-2);
}

.vp-icon-gallery__empty-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.vp-icon-gallery__empty-btn {
  height: 32px;
  padding: 0 14px;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background-color: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 13px;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background-color 0.15s;
}

.vp-icon-gallery__empty-btn:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.vp-icon-gallery__empty-btn.is-primary {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}
</style>
