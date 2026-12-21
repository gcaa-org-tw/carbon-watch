<script setup lang="ts">
import type { LabourRecord, RecordsDates, TimelinePoint } from '~/types/records'
import type { RecordsFilterItem, RecordsSortKey } from '~/utils/records'
import type { LabFilterField } from '~/utils/recordsLabour'

const props = defineProps<{
  all: LabourRecord[]
  rows: LabourRecord[]
  dates: RecordsDates
  companyName: string
}>()

const OTHER = '其他'
const C = RECORDS_CHART
const COLUMNS = [
  { label: '處分日期', sort: 'date' },
  { label: '違反事項', sort: 'law' },
  { label: '事業單位名稱或負責人', sort: 'unit' },
  { label: '罰鍰金額（元）', sort: 'fine', align: 'r' as const },
  { label: '' },
]

const state = useCompanyRecordsState()
const highlight = useRecordsHighlight()
const f = computed(() => state.value.filters.lab)
const hoverId = ref<string | null>(null)
const search = ref<{ focus: () => void } | null>(null)
const actGroup = ref<{ focus: (key: string) => boolean } | null>(null)
const typeGroup = ref<{ focus: (key: string) => boolean } | null>(null)
const artBars = ref<{ focus: (key: string) => boolean } | null>(null)
const yearBars = ref<{ focus: (key: string) => boolean } | null>(null)

const actTip = dictTip(LAB_ACT_DESCRIPTIONS)

const except = (field: LabFilterField) => props.all.filter(labPass(f.value, field))

const types = computed(() => countBy(props.all, labTypes))
const acts = computed(() => countBy(props.all, r => r['法規別']))

const sortKey = (r: LabourRecord, s: string): RecordsSortKey => {
  if (s === 'fine') return r['罰鍰金額']
  if (s === 'law') return r['違反條文'][0] || ''
  if (s === 'unit') return r['事業單位名稱或負責人']
  return r['處分日期']
}

const sorted = computed(() => sortRecords(props.rows, f.value, recordsDefaultSort('lab'), sortKey, true))

const kpis = computed(() => {
  const rows = props.rows
  const missing = rows.filter(r => r['罰鍰金額'] === null).length
  const fine = rows.reduce((sum, r) => sum + (r['罰鍰金額'] || 0), 0)
  const byAct = (act: string) => rows.filter(r => r['法規別'] === act).length
  const fineKpi = rows.length > 0 && missing === rows.length
    ? { label: '罰鍰合計', value: '未公開', unit: `全數 ${missing} 筆未公開裁罰金額` }
    : { label: '罰鍰合計', value: formatMoney(fine), unit: `元${missing ? `，其中 ${missing} 筆未公開裁罰金額` : ''}` }
  return [
    { label: '裁處次數', value: rows.length, unit: '次' },
    fineKpi,
    ...LABOUR_ACTS.map(act => ({ label: act, value: byAct(act), unit: '次' })),
  ]
})

const yearRows = computed(() => except('year').map(r => ({ date: r['處分日期'], fine: r['罰鍰金額'] })))

const cover = computed(() => {
  const d = props.dates
  const synced = d['資料同步至'] || [d['勞基法裁處'], d['性工法裁處'], d['職災保險法裁處']].map(x => x['擷取日期']).sort()[0]
  return {
    2022: '勞工職業災害保險及保護法裁處自 2022 年 5 月起',
    ...(synced ? { [Number(synced.slice(0, 4))]: `資料更新至 ${recordsYearMonth(synced)}，之後的裁處尚未納入` } : {}),
  }
})

const typeRows = computed(() =>
  pairsFor(types.value, countBy(except('art'), labTypes)).map(([key, value]) => ({ key, value, color: C.bar })),
)

const lanes = computed(() => [
  ...types.value.map(([key]) => ({ key, label: labTypeName(key), color: C.bar })),
  ...(props.all.some(r => !r['違反條文'].length) ? [{ key: OTHER, label: OTHER, color: C.muted }] : []),
])

const pointTip = (r: LabourRecord, lane: string, recordTypes: string[]) => {
  const content = r['違反法規內容']
  const fine = r['罰鍰金額']
  return `<b>${escapeHtml(lane === OTHER ? r['違法法規法條'] : labTypeName(lane))}</b><span class="d">處分日期：${r['處分日期']}</span>`
    + escapeHtml(content.length > 60 ? `${content.slice(0, 60)}…` : content)
    + `<br>罰鍰金額：${fine === null ? '未公開裁罰金額' : `${formatCount(fine)} 元`}`
    + (recordTypes.length > 1 ? `<br>同次裁處另違反：${escapeHtml(recordTypes.filter(t => t !== lane).join('、'))}` : '')
}

const points = computed<TimelinePoint[]>(() => sorted.value.map((r) => {
  const recordTypes = labTypes(r)
  return {
    id: r['編號'],
    date: r['處分日期'],
    size: r['罰鍰金額'],
    marks: (recordTypes.length ? recordTypes : [OTHER]).map(lane => ({ lane, tip: pointTip(r, lane, recordTypes) })),
  }
}))

const actChips = computed(() =>
  pairsFor(acts.value, countBy(except('act'), r => r['法規別'])).map(([key, n]) => ({
    key,
    label: `${key} ${n} 筆`,
    on: f.value.act.includes(key),
    tip: actTip(key),
  })),
)

const typeChips = computed(() =>
  pairsFor(types.value.slice(0, 6), countBy(except('art'), labTypes)).map(([key, n]) => ({
    key,
    label: `${labTypeName(key)} ${n} 筆`,
    on: f.value.art.includes(key),
    tip: labTypeTip(key),
  })),
)

const filterItems = computed(() =>
  recordsFilterItems(f.value, LAB_FILTER_FIELDS, (field, value) => (field === 'art' ? labTypeName(value) : value)),
)

const toggle = (field: LabFilterField, value: string) => {
  f.value[field] = toggleValue(f.value[field], value)
}

const refocus = useRecordsFilterFocus(search, {
  act: key => actGroup.value?.focus(key),
  art: key => typeGroup.value?.focus(key) || artBars.value?.focus(key),
  year: key => yearBars.value?.focus(key),
})

const removeItem = (item: RecordsFilterItem) => {
  toggle(item.field as LabFilterField, item.value)
  refocus.removed(item)
}

const clearQ = () => {
  f.value.q = ''
  refocus.clearedQ()
}

const clearAll = (e: MouseEvent) => {
  clearRecordsFilters(state.value.filters, 'lab')
  if (!e.detail) search.value?.focus()
}

const focusRow = (id: string) => {
  hoverId.value = null
  highlight(id)
}

const detail = computed(() => (state.value.detail ? props.all.find(r => r['編號'] === state.value.detail) : undefined))

const plainItems = (r: LabourRecord) => !labItems(r).some(item => item.label)
</script>

<template>
  <div class="lab">
    <RecordsKpis :items="kpis" />

    <div class="grid2">
      <RecordsSection title="歷年裁處次數與罰鍰金額" note="點擊圖表可進行年份篩選">
        <RecordsDualBars
          ref="yearBars"
          :rows="yearRows"
          :color="C.bar"
          :cover="cover"
          :selected="f.year"
          @toggle="toggle('year', $event)"
        />
      </RecordsSection>
      <RecordsSection title="裁罰類型（次）" note="一次裁處違反多種類型時各類型分別計。點擊裁罰類型可進行篩選">
        <RecordsHBars
          ref="artBars"
          :rows="typeRows"
          :selected="f.art"
          :tip="labTypeTip"
          :name="labTypeName"
          unit="次"
          :bars="false"
          mono
          @toggle="toggle('art', $event)"
        />
      </RecordsSection>
    </div>

    <RecordsSection title="裁罰時間軸" note="一次裁處違反多種類型時，各類型的圓圈以直線相連。罰鍰金額越高圓圈面積越大，未公開裁罰金額的以空心圓表示。點擊圓圈可跳至清單中的該筆紀錄">
      <RecordsTimeline
        :points="points"
        :lanes="lanes"
        :radius="recordsFineRadius"
        :hover-id="hoverId"
        :lane-tip="labTypeTip"
        :label-width="280"
        @hover="hoverId = $event"
        @focus="focusRow"
      />
    </RecordsSection>

    <RecordsSection title="裁處清單">
      <div class="toolbar">
        <RecordsSearch ref="search" v-model="f.q" placeholder="搜尋違反內容、條文、事業單位" />
        <RecordsChipGroup ref="actGroup" label="法規別" :chips="actChips" @toggle="toggle('act', $event)" />
        <RecordsChipGroup ref="typeGroup" label="裁罰類型" :chips="typeChips" @toggle="toggle('art', $event)" />
        <span v-if="!isDefaultRecordsSort(state.filters, 'lab')" class="rsort">
          <RecordsChip @click="resetRecordsSort(state.filters, 'lab')">恢復預設排序</RecordsChip>
        </span>
      </div>

      <RecordsFilterBar
        :shown="rows.length"
        :total="all.length"
        :items="filterItems"
        :q="f.q"
        @remove="removeItem"
        @clear-q="clearQ"
        @clear-all="clearAll"
      />

      <RecordsTable
        :columns="COLUMNS"
        :rows="sorted"
        :sort="f"
        :hover-id="hoverId"
        @sort="toggleRecordsSort(f, $event)"
      >
        <template #row="{ row: r }">
          <td class="num">
            {{ r['處分日期'] }}
          </td>
          <td class="wrap items">
            <template v-if="plainItems(r)">
              {{ r['違反法規內容'] }}<br>
            </template>
            <template v-for="(item, i) in labItems(r)" :key="i">
              <br v-if="i">{{ item.label ? `${item.label} ` : '' }}<span class="muted small">{{ item.abbr }}</span>
            </template>
          </td>
          <td class="wrap unit">
            {{ r['事業單位名稱或負責人'] }}
          </td>
          <td class="r num">
            {{ r['罰鍰金額'] === null ? '未公開裁罰金額' : formatMoney(r['罰鍰金額']) }}
          </td>
          <td class="lnk">
            詳情 ›
          </td>
        </template>
      </RecordsTable>
    </RecordsSection>

    <RecordsDetailDrawer
      :record-id="detail ? detail['編號'] : null"
      tag="勞動裁罰"
      tag-kind="lab"
      :company-name="companyName"
      :source="recordsSource('lab', dates)"
      @close="state.detail = null"
    >
      <RecordsLabDetail v-if="detail" :record="detail" />
    </RecordsDetailDrawer>
  </div>
</template>

<style scoped>
.grid2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 32px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: flex-end;
  margin: 0 0 16px;
}

.rsort {
  margin-left: auto;
}

.num {
  font-variant-numeric: tabular-nums;
}

td.r {
  text-align: right;
}

td.wrap {
  white-space: normal;
  line-height: 1.6;
}

td.items {
  min-width: 20em;
}

td.unit {
  min-width: 10em;
  font-size: 13.5px;
}

td.lnk {
  font-size: 13.5px;
  color: var(--color-link);
}

.muted {
  color: var(--color-text-muted);
}

.small {
  font-size: 13px;
}

@media (max-width: 960px) {
  .grid2 {
    grid-template-columns: 1fr;
  }
}
</style>
