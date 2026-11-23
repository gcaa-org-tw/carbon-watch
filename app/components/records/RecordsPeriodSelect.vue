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
</script>

<template>
  <div class="period-group">
    <span class="period-label">期間</span>
    <div class="period">
      <span class="period-selw">
        <select v-model="period.start" class="period-sel" aria-label="起始年度">
          <option v-for="year in startYears" :key="year" :value="year">
            {{ year }}
          </option>
        </select>
      </span>
      <span class="period-to">至</span>
      <span class="period-selw">
        <select v-model="period.end" class="period-sel" aria-label="結束年度">
          <option v-for="year in endYears" :key="year" :value="year">
            {{ year }}
          </option>
        </select>
      </span>
      <button v-if="!isDefault" type="button" class="period-reset" @click="reset">
        回到近五年
      </button>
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
  font-size: 11px;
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
  font-size: 13px;
  color: var(--color-text-muted);
}

.period-selw {
  position: relative;
  display: inline-flex;
  max-width: 100%;
}

.period-selw::after {
  content: '';
  box-sizing: content-box;
  position: absolute;
  right: 12px;
  top: 50%;
  width: 6px;
  height: 6px;
  margin-top: -5px;
  border-right: 1.5px solid var(--color-text-secondary);
  border-bottom: 1.5px solid var(--color-text-secondary);
  transform: rotate(45deg);
  pointer-events: none;
}

.period-sel {
  -webkit-appearance: none;
  appearance: none;
  height: 30px;
  min-width: 5.5rem;
  max-width: 100%;
  padding: 0 32px 0 10px;
  font-size: 13px;
  color: var(--color-text-primary);
  background: var(--color-bg-elevated);
  border: 0;
  border-radius: 8px;
  box-shadow: inset 0 0 0 1px var(--color-bg-border);
  cursor: pointer;
  transition: box-shadow 0.15s;
  text-overflow: ellipsis;
}

.period-sel:hover {
  box-shadow: inset 0 0 0 1px var(--color-green-forest);
}

.period-sel:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 1px var(--color-green-pure);
}

.period-sel option {
  background: var(--color-bg-elevated);
  color: var(--color-text-primary);
}

.period-reset {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  font-size: 12px;
  font-weight: 500;
  color: var(--color-text-muted);
  background: transparent;
  border: 1px solid var(--color-bg-border);
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s, border-color 0.15s;
}

.period-reset:hover {
  color: var(--color-green-spring);
  border-color: var(--color-green-forest);
}

.period-reset:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .period-group {
    flex: 1 1 100%;
    max-width: none;
  }
}
</style>
