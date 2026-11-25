<script setup lang="ts">
import type { CompanyRecords, RecordsDates, RecordsKind } from '~/types/records'

const props = defineProps<{
  tab: RecordsKind
  records: CompanyRecords
  dates: RecordsDates
  empty: boolean
  emptyNote?: string
}>()

const OSH_REPORT_NOTE = '重大職業災害公開網只提供 2026 年起發生案件的檢查報告，較早的案件沒有報告可連結'

const period = useRecordsPeriod()

const before2016 = computed(() => {
  const counts = props.records['2016年以前筆數']
  if (props.tab === 'lab') return counts['勞動裁罰']
  if (props.tab === 'osh') return counts['工安與職災']
  if (props.tab === 'jud') return counts['司法案件']
  return 0
})

const coverage = computed(() => [
  RECORDS_SINCE[props.tab],
  ...(before2016.value ? [`2016 年以前另有 ${before2016.value} ${RECORDS_UNITS[props.tab]}，未收錄`] : []),
  ...(props.tab === 'osh' ? [OSH_REPORT_NOTE] : []),
].join('；'))

const source = computed(() => recordsSource(props.tab, props.dates))
</script>

<template>
  <section class="rcp">
    <p class="rcp-notice">
      {{ RECORDS_COMPANY_NOTES[tab] }}
    </p>

    <template v-if="empty">
      <div class="rcp-empty">
        <b>{{ formatRecordsPeriod(period) }}查無紀錄</b>{{ emptyNote }}
      </div>
      <slot name="empty" />
    </template>
    <slot v-else />

    <div class="rcp-src">
      <span>{{ coverage }}</span>
      <span>{{ source }}</span>
    </div>
  </section>
</template>

<style scoped>
.rcp {
  margin-top: 14px;
  padding: 24px;
  background: var(--color-bg-surface);
  border: 1px solid var(--color-bg-border);
  border-radius: 12px;
}

.rcp-notice {
  max-width: 50%;
  font-size: 13px;
  line-height: 1.8;
  color: var(--color-text-secondary);
  margin-bottom: 12px;
}

.rcp-empty {
  text-align: center;
  padding: 28px 12px;
  font-size: 13px;
  color: var(--color-text-muted);
  border: 1px dashed var(--color-bg-border);
  border-radius: 8px;
}

.rcp-empty b {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-bottom: 4px;
}

.rcp-src {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px 16px;
  margin-top: 12px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--color-text-muted);
}

@media (max-width: 960px) {
  .rcp-notice {
    max-width: none;
  }
}

@media (max-width: 640px) {
  .rcp {
    padding: 16px;
  }
}
</style>
