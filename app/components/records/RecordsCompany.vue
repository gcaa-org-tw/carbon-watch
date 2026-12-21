<script setup lang="ts">
import type { CompanyRecords, RecordsDates, RecordsKind, RecordsReports } from '~/types/records'

const props = defineProps<{
  companyName: string
  taxId: string
  tab: RecordsKind
  records: CompanyRecords | null
  dates: RecordsDates
  reports: RecordsReports
}>()

const EMPTY_RECORDS: CompanyRecords = {
  事業統編: '',
  環境裁罰: [],
  勞動裁罰: [],
  工安與職災: [],
  司法案件: [],
  '2016年以前筆數': { 勞動裁罰: 0, 工安與職災: 0, 司法案件: 0 },
}

enterCompanyRecords(props.companyName)

const state = useCompanyRecordsState()
const tip = useRecordsTip()
const data = computed(() => props.records ?? EMPTY_RECORDS)
const { periodRows, rows } = useCompanyRecordRows(data)

watch(() => props.tab, () => {
  state.value.detail = null
  tip.hide()
})

const panelEmpty = computed(() => {
  if (props.tab !== 'jud') return !periodRows.value[props.tab].length
  return !periodRows.value.jud.some(r => state.value.filters.jud.showAll || r['計入統計'])
})

const emptyNote = computed(() => {
  const n = props.tab === 'jud' ? periodRows.value.jud.length : 0
  return n ? `另有 ${n} 件公司非當事人的案件。` : ''
})
</script>

<template>
  <div
    class="rc"
    @mouseover="tip.over"
    @mousemove="tip.move"
    @mouseout="tip.out"
    @focusin="tip.focus"
    @focusout="tip.blur"
    @pointerdown.capture="tip.down"
    @click.capture="tip.click"
  >
    <div class="rc-head">
      <div>
        <nav class="rc-crumb" aria-label="導覽路徑">
          <NuxtLink to="/companies">依企業查詢</NuxtLink>
          ›
          <NuxtLink :to="companyPath(taxId)">{{ companyName }}</NuxtLink>
          › 紀錄
        </nav>
        <h1>{{ companyName }}&#x3000;裁罰、工安與司法案件</h1>
      </div>
      <div class="rc-ctl">
        <RecordsPeriodSelect />
      </div>
    </div>

    <RecordsCompanyCards :tax-id="taxId" :tab="tab" :rows="rows" />

    <RecordsCompanyPanel :tab="tab" :records="data" :dates="dates" :empty="panelEmpty" :empty-note="emptyNote">
      <RecordsEnvTab
        v-if="tab === 'env'"
        :all="periodRows.env"
        :rows="rows.env"
        :dates="dates"
        :company-name="companyName"
      />
      <RecordsLabTab
        v-else-if="tab === 'lab'"
        :all="periodRows.lab"
        :rows="rows.lab"
        :dates="dates"
        :company-name="companyName"
      />
      <RecordsOshTab
        v-else-if="tab === 'osh'"
        :all="periodRows.osh"
        :rows="rows.osh"
        :full="data['工安與職災']"
        :dates="dates"
        :reports="reports"
        :company-name="companyName"
      />
      <RecordsJudTab
        v-else
        :all="periodRows.jud"
        :rows="rows.jud"
        :dates="dates"
        :company-name="companyName"
      />
      <template v-if="tab === 'jud'" #empty>
        <div class="toolbar">
          <RecordsJudShowAll />
        </div>
      </template>
    </RecordsCompanyPanel>

    <RecordsTip />
    <RecordsToTop />
  </div>
</template>

<style scoped>
.rc {
  display: flex;
  flex-direction: column;
  min-width: 0;
  color: var(--color-text-primary);
}

.rc-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px 20px;
  padding-bottom: 24px;
}

.rc-ctl {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

.rc-crumb {
  font-size: 13.5px;
  color: var(--color-text-secondary);
  margin-bottom: 14px;
}

.rc-crumb a {
  color: var(--color-text-secondary);
  transition: color 0.15s;
}

.rc-crumb a:hover {
  color: var(--color-green-spring);
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: flex-end;
  margin: 0 0 16px;
}

.rc h1 {
  font-size: 24px;
  font-weight: 700;
  line-height: 1.5;
  color: var(--color-text-primary);
  letter-spacing: -0.015em;
  margin-bottom: 4px;
}
</style>
