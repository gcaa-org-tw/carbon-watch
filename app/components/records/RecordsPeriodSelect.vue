<script setup lang="ts">
const period = useRecordsPeriod()

const firstYear = RECORDS_YEARS[0]!
const lastYear = RECORDS_LAST_YEAR
const midYear = Math.round((firstYear + lastYear) / 2)

const isDefault = computed(() => period.value.start === RECORDS_DEFAULT_START && period.value.end === RECORDS_LAST_YEAR)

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
      <div class="period-slider-wrap">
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
  height: 18px;
  display: flex;
  align-items: center;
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
