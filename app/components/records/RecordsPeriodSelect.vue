<script setup lang="ts">
const period = useRecordsPeriod()

const startYears = computed(() => RECORDS_YEARS.filter(year => year <= period.value.end))
const endYears = computed(() => RECORDS_YEARS.filter(year => year >= period.value.start))
const isDefault = computed(() => period.value.start === RECORDS_DEFAULT_START && period.value.end === RECORDS_LAST_YEAR)

const companyRecords = useCompanyRecordsState()

watch(() => [period.value.start, period.value.end], () => {
  for (const kind of RECORDS_KINDS) companyRecords.value.filters[kind].year = []
})

const reset = () => {
  period.value = { start: RECORDS_DEFAULT_START, end: RECORDS_LAST_YEAR }
}

const selectUi = {
  base: 'period-sel',
  content: 'min-w-fit bg-surface-warm border border-green-deep/40',
  item: 'text-earth-brown data-highlighted:bg-green-deep/30 data-highlighted:text-white',
}
</script>

<template>
  <div class="period-group">
    <span class="period-label">期間</span>
    <div class="period">
      <USelect
        v-model="period.start"
        :items="startYears"
        aria-label="起始年度"
        trailing-icon="i-heroicons-chevron-down"
        :ui="selectUi"
      />
      <span class="period-to">至</span>
      <USelect
        v-model="period.end"
        :items="endYears"
        aria-label="結束年度"
        trailing-icon="i-heroicons-chevron-down"
        :ui="selectUi"
      />
      <UButton
        v-if="!isDefault"
        color="neutral"
        variant="ghost"
        class="period-reset"
        @click="reset"
      >
        回到近五年
      </UButton>
    </div>
  </div>
</template>

<style scoped>
.period-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.period-label {
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.period {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.period-to {
  font-size: 13.5px;
  color: var(--color-text-muted);
}

.period :deep(.period-sel) {
  min-width: 6.5rem;
  color: var(--color-text-primary);
  font-size: 13.5px;
  background-color: var(--color-bg-elevated);
  border-radius: 8px;
  box-shadow: inset 0 0 0 1px var(--color-bg-border);
  transition: box-shadow 0.15s;
}

.period :deep(.period-sel:hover) {
  box-shadow: inset 0 0 0 1px var(--color-green-forest) !important;
}

.period :deep(.period-sel:focus) {
  box-shadow: inset 0 0 0 1px var(--color-green-pure) !important;
  outline: none;
}

.period :deep(.period-sel:focus-visible) {
  box-shadow: inset 0 0 0 1px var(--color-green-200) !important;
  outline: 2px solid var(--color-green-200);
  outline-offset: 2px;
}

.period :deep(.period-reset) {
  color: var(--color-text-muted);
  border: 1px solid var(--color-bg-border);
  border-radius: 8px;
  font-size: 13.5px;
  padding: 8px 14px;
  transition: color 0.15s, border-color 0.15s;
}

.period :deep(.period-reset:hover),
.period :deep(.period-reset:focus-visible) {
  color: var(--color-green-spring);
  border-color: var(--color-green-forest);
  background: transparent;
}

.period :deep(.period-reset:focus-visible) {
  outline: 2px solid var(--color-green-200);
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .period-group {
    flex: 1 1 100%;
    max-width: none;
  }
}
</style>
