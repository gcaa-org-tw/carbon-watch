<script setup lang="ts">
import regionFactoryList from '~/assets/data/region-factory-list.json'

interface RegionFactory {
  管制編號: string
  廠名: string
  事業統編: string
  公司: string
  縣市: string
  範疇一: number
  範疇二: number
  總排放量: number
}

interface Point {
  x: number
  y: number
}

interface Props {
  縣市: string
  collapsible?: boolean
  openingClick?: Point | null
}

const props = withDefaults(defineProps<Props>(), {
  collapsible: false,
  openingClick: null,
})

const emit = defineEmits<{ rowHover: [管制編號: string | null] }>()

const COLLAPSED_ROWS = 10
const GUARD_RADIUS = 4

const yearLabel = `${DATA_YEAR} 年工廠排放量`

const expanded = ref(false)
const rowsRef = ref<HTMLUListElement | null>(null)

watch(() => props.縣市, () => {
  expanded.value = false
})

const factories = computed(() =>
  (regionFactoryList as RegionFactory[])
    .filter(f => f.縣市 === props.縣市)
    .sort((a, b) => b.總排放量 - a.總排放量)
)

const visibleFactories = computed(() =>
  props.collapsible && !expanded.value ? factories.value.slice(0, COLLAPSED_ROWS) : factories.value
)

const hiddenCount = computed(() => factories.value.length - visibleFactories.value.length)

const showAll = async () => {
  expanded.value = true
  await nextTick()
  const firstRevealed = rowsRef.value?.querySelectorAll('a')[COLLAPSED_ROWS]
  if (!firstRevealed) return
  firstRevealed.focus({ preventScroll: true })
  const { top, bottom } = firstRevealed.getBoundingClientRect()
  if (top < 0 || bottom > window.innerHeight) firstRevealed.scrollIntoView({ block: 'nearest' })
}

const guard = ref<Point | null>(props.openingClick)

watch(() => props.openingClick, (point) => {
  guard.value = point
})

const atGuard = (event: MouseEvent) =>
  guard.value !== null
  && Math.abs(event.clientX - guard.value.x) <= GUARD_RADIUS
  && Math.abs(event.clientY - guard.value.y) <= GUARD_RADIUS

const releaseGuard = (event: MouseEvent) => {
  if (guard.value && !atGuard(event)) guard.value = null
}

const ignoreOpeningClick = (event: MouseEvent) => {
  if (event.detail > 1 || (event.detail > 0 && atGuard(event))) event.preventDefault()
}

const hoveredRow = ref<string | null>(null)
const focusedRow = ref<string | null>(null)

watch(() => hoveredRow.value ?? focusedRow.value, key => emit('rowHover', key))

const enterRow = (event: PointerEvent, key: string) => {
  if (event.pointerType === 'mouse') hoveredRow.value = key
}

const focusRow = (event: FocusEvent, key: string) => {
  if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) focusedRow.value = key
}

const rows = computed(() =>
  visibleFactories.value.map(f => ({
    key: f.管制編號,
    廠名: f.廠名,
    公司: f.公司,
    排放量: formatEmissions(f.總排放量),
    to: { path: '/companies', query: { focus: f.事業統編 } },
  }))
)
</script>

<template>
  <div v-if="factories.length" class="factory-list" :class="{ collapsible }" @mousemove="releaseGuard">
    <div class="factory-head">
      <span>{{ yearLabel }}</span>
      <span>{{ factories.length }} 座</span>
    </div>
    <ul ref="rowsRef" class="factory-rows wide-scrollbar-mouse">
      <li v-for="row in rows" :key="row.key">
        <NuxtLink
          :to="row.to"
          class="factory-row"
          @click.capture="ignoreOpeningClick"
          @pointerenter="enterRow($event, row.key)"
          @pointerleave="hoveredRow = null"
          @focus="focusRow($event, row.key)"
          @blur="focusedRow = null"
        >
          <span class="factory-main">
            <span class="factory-name" :title="row.廠名">{{ row.廠名 }}</span>
            <span class="factory-company">{{ row.公司 }}</span>
          </span>
          <span class="factory-ton">{{ row.排放量 }}</span>
        </NuxtLink>
      </li>
    </ul>
    <UButton
      v-if="hiddenCount > 0"
      color="neutral"
      variant="ghost"
      block
      class="factory-more"
      @click="showAll"
    >
      顯示其餘 {{ hiddenCount }} 座
    </UButton>
  </div>
</template>

<style scoped>
.factory-list {
  background: var(--color-bg-elevated);
  border-bottom: 1px solid var(--color-bg-border);
}

.factory-list.collapsible {
  background: var(--color-bg-surface);
  border: 1px solid var(--color-bg-border);
  border-radius: 12px;
  overflow: hidden;
}

.factory-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 18px 8px 21px;
  font-size: 13px;
  color: var(--color-text-secondary);
  border-bottom: 1px solid var(--color-bg-border);
}

.factory-list.collapsible .factory-head {
  padding: 10px 16px;
}

.factory-rows {
  max-height: calc(52px * 10);
  overflow-y: auto;
}

.factory-list.collapsible .factory-rows {
  max-height: none;
  overflow: visible;
}

@media not all and (hover: hover) and (pointer: fine) {
  .factory-rows::-webkit-scrollbar {
    width: 4px;
  }

  .factory-rows::-webkit-scrollbar-track {
    background: transparent;
  }

  .factory-rows::-webkit-scrollbar-thumb {
    background: var(--color-bg-border);
    border-radius: 2px;
  }
}

.factory-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 52px;
  padding: 6px 18px 6px 21px;
  border-bottom: 1px solid var(--color-bg-border);
  text-decoration: none;
  transition: background 0.12s;
}

.factory-list.collapsible .factory-row {
  height: auto;
  min-height: 52px;
  padding: 6px 16px;
}

.factory-rows li:last-child .factory-row {
  border-bottom: none;
}

.factory-row:hover {
  background: var(--color-bg-overlay);
}

.factory-row:focus-visible {
  outline: 2px solid var(--color-green-200);
  outline-offset: -2px;
  background: var(--color-bg-overlay);
}

.factory-main {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.factory-name {
  font-size: 13.5px;
  line-height: 1.35;
  color: var(--color-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.factory-list.collapsible .factory-name {
  white-space: normal;
}

.factory-company {
  font-size: 12px;
  line-height: 1.35;
  color: var(--color-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.factory-ton {
  flex-shrink: 0;
  font-size: 13px;
  font-family: 'IBM Plex Mono', monospace;
  color: var(--color-text-primary);
}

.factory-list :deep(.factory-more) {
  color: var(--color-text-secondary);
  border-top: 1px solid var(--color-bg-border);
  border-radius: 0;
  font-size: 13.5px;
  padding: 12px 16px;
}

.factory-list :deep(.factory-more:hover),
.factory-list :deep(.factory-more:focus-visible) {
  color: var(--color-text-primary);
  background: var(--color-bg-overlay);
}

.factory-list :deep(.factory-more:focus-visible) {
  outline: 2px solid var(--color-green-200);
  outline-offset: -2px;
}
</style>
