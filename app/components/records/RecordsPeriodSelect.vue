<script setup lang="ts">
const period = useRecordsPeriod()

const firstYear = RECORDS_YEARS[0]!
const lastYear = RECORDS_LAST_YEAR
const midYear = Math.round((firstYear + lastYear) / 2)
const totalSteps = lastYear - firstYear

const sliderWrapRef = ref<HTMLElement | null>(null)
const isDraggingRange = ref(false)
let dragState: { pointerId: number, startX: number, originStart: number, span: number, stepPx: number } | null = null

const isDefault = computed(() => period.value.start === RECORDS_DEFAULT_START && period.value.end === RECORDS_LAST_YEAR)
const rangeSpan = computed(() => period.value.end - period.value.start)
const canDragRange = computed(() => rangeSpan.value > 0 && rangeSpan.value < totalSteps)

const rangeDragStyle = computed(() => ({
  left: `calc(${((period.value.start - firstYear) / totalSteps) * 100}% + 8px)`,
  right: `calc(${((lastYear - period.value.end) / totalSteps) * 100}% + 8px)`,
}))

const startRangeDrag = (event: PointerEvent) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return
  const trackWidth = sliderWrapRef.value?.querySelector<HTMLElement>('.period-track')?.getBoundingClientRect().width
    ?? sliderWrapRef.value?.getBoundingClientRect().width
    ?? 0
  if (trackWidth <= 0) return
  event.preventDefault()
  event.stopPropagation()
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  dragState = {
    pointerId: event.pointerId,
    startX: event.clientX,
    originStart: period.value.start,
    span: period.value.end - period.value.start,
    stepPx: trackWidth / totalSteps,
  }
  isDraggingRange.value = true
}

const onRangeDrag = (event: PointerEvent) => {
  if (!dragState || event.pointerId !== dragState.pointerId) return
  const delta = Math.round((event.clientX - dragState.startX) / dragState.stepPx)
  const nextStart = Math.max(firstYear, Math.min(lastYear - dragState.span, dragState.originStart + delta))
  const nextEnd = nextStart + dragState.span
  if (nextStart !== period.value.start || nextEnd !== period.value.end) {
    period.value = { start: nextStart, end: nextEnd }
  }
}

const endRangeDrag = (event: PointerEvent) => {
  if (!dragState || event.pointerId !== dragState.pointerId) return
  try {
    (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId)
  }
  catch {
    void 0
  }
  dragState = null
  isDraggingRange.value = false
}

const range = computed<number[]>({
  get: () => [period.value.start, period.value.end],
  set: (val) => {
    const [a, b] = val
    if (a === undefined || b === undefined) return
    const start = Math.min(a, b)
    const end = Math.max(a, b)
    if (start !== period.value.start || end !== period.value.end) {
      period.value = { start, end }
    }
  },
})

const companyRecords = useCompanyRecordsState()

watch(() => [period.value.start, period.value.end], () => {
  for (const kind of RECORDS_KINDS) companyRecords.value.filters[kind].year = []
})

const reset = () => {
  period.value = { start: RECORDS_DEFAULT_START, end: RECORDS_LAST_YEAR }
}
</script>

<template>
  <div class="period-group">
    <div class="period-head">
      <span class="period-label">期間</span>
      <span class="period-val">{{ formatRecordsPeriod(period) }}</span>
      <button
        v-if="!isDefault"
        type="button"
        class="period-reset"
        @click="reset"
      >
        回到近五年
      </button>
    </div>
    <div class="period-control">
      <div
        ref="sliderWrapRef"
        class="period-slider-wrap"
        :class="{ 'is-dragging-range': isDraggingRange }"
      >
        <USlider
          v-model="range"
          :min="firstYear"
          :max="lastYear"
          :step="1"
          :min-steps-between-thumbs="0"
          size="sm"
          aria-label="篩選年度區間"
          :ui="{
            root: 'period-slider',
            track: 'period-track',
            range: 'period-range',
            thumb: 'period-thumb',
          }"
        />
        <div
          v-if="canDragRange"
          class="period-range-drag"
          :style="rangeDragStyle"
          title="拖曳以平移已選年份區間"
          @pointerdown="startRangeDrag"
          @pointermove="onRangeDrag"
          @pointerup="endRangeDrag"
          @pointercancel="endRangeDrag"
        />
      </div>
      <div class="period-scale" aria-hidden="true">
        <span>{{ firstYear }}</span>
        <span>{{ midYear }}</span>
        <span>{{ lastYear }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.period-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 248px;
  flex-shrink: 0;
  min-width: 0;
}

.period-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.period-label {
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.period-val {
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-primary);
  white-space: nowrap;
}

.period-reset {
  margin-left: auto;
  font-size: 11px;
  line-height: 1.4;
  color: var(--color-text-muted);
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s;
}

.period-reset:hover,
.period-reset:focus-visible {
  color: var(--color-green-spring);
}

.period-reset:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: 2px;
  border-radius: 3px;
}

.period-control {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 32px;
}

.period-slider-wrap {
  position: relative;
  height: 18px;
  display: flex;
  align-items: center;
}

.period-range-drag {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 1;
  cursor: grab;
  touch-action: none;
}

.period-slider-wrap.is-dragging-range .period-range-drag {
  cursor: grabbing;
}

.period-slider-wrap:has(.period-range-drag:hover) :deep(.period-range),
.period-slider-wrap.is-dragging-range :deep(.period-range) {
  background: var(--color-green-mint);
}

.period-control :deep(.period-slider) {
  width: 100%;
}

.period-control :deep(.period-track) {
  height: 5px;
  background: var(--color-bg-overlay);
  border-radius: 9999px;
  cursor: pointer;
}

.period-control :deep(.period-range) {
  background: var(--color-green-300);
  border-radius: 9999px;
}

.period-control :deep(.period-thumb) {
  width: 14px;
  height: 14px;
  border-radius: 9999px;
  background: var(--color-bg-base);
  border: 2px solid var(--color-green-mint);
  box-shadow: none;
  cursor: grab;
  transition: transform 0.12s, border-color 0.12s, background-color 0.12s;
}

.period-control :deep(.period-thumb:hover),
.period-control :deep(.period-thumb:active),
.period-control :deep(.period-thumb:focus-visible) {
  background: var(--color-green-mint);
  border-color: var(--color-green-100);
  transform: scale(1.12);
}

.period-control :deep(.period-thumb:focus-visible) {
  outline: 2px solid var(--color-green-pure);
  outline-offset: 2px;
}

.period-scale {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  line-height: 14px;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-muted);
  user-select: none;
}

@media (max-width: 640px) {
  .period-group {
    width: 100%;
    flex: 1 1 100%;
    max-width: none;
  }
}
</style>
