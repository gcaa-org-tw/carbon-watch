<script setup lang="ts">
import type { EnvRecord, RecordsDates, TimelinePoint } from '~/types/records'
import type { EnvFilterField, RecordsFilterItem, RecordsSortKey } from '~/utils/records'

const props = defineProps<{
  all: EnvRecord[]
  rows: EnvRecord[]
  dates: RecordsDates
  companyName: string
}>()

const ALL_FACILITIES = '__all__'
const C = RECORDS_CHART
const COLUMNS = [
  { label: '裁處時間', sort: 'date' },
  { label: '違反時間', sort: 'tdate' },
  { label: '裁罰對象', sort: 'fac' },
  { label: '違反法條', sort: 'law' },
  { label: '污染類別', sort: 'sub' },
  { label: '違反事實' },
  { label: '罰鍰金額（元）', sort: 'fine', align: 'r' as const },
  { label: '' },
]

const state = useCompanyRecordsState()
const highlight = useRecordsHighlight()
const f = computed(() => state.value.filters.env)
const hoverId = ref<string | null>(null)
const search = ref<{ focus: () => void } | null>(null)
const lawGroup = ref<{ focus: (key: string) => boolean } | null>(null)
const typeBars = ref<{ focus: (key: string) => boolean } | null>(null)
const yearBars = ref<{ focus: (key: string) => boolean } | null>(null)
const facSelect = ref<HTMLSelectElement | null>(null)

const lawTip = dictTip(ENV_LAW_DESCRIPTIONS)
const typeTip = dictTip(ENV_TYPE_DESCRIPTIONS)

const except = (field: EnvFilterField) => props.all.filter(envPass(f.value, field))

const laws = computed(() => countBy(props.all, r => r['法規名稱']))
const types = computed(() => countBy(props.all, r => r['裁罰類型']))
const facilities = computed(() => countBy(props.all, r => r['裁罰對象']))

const sortKey = (r: EnvRecord, s: string): RecordsSortKey => {
  if (s === 'fine') return r['裁處金額']
  if (s === 'tdate') return r['違反時間'] || null
  if (s === 'fac') return r['裁罰對象']
  if (s === 'law') return r['違反法令']
  if (s === 'sub') return r['污染類別']
  return r['裁處時間']
}

const sorted = computed(() => sortRecords(props.rows, f.value, recordsDefaultSort('env'), sortKey))

const kpis = computed(() => {
  const daily = props.rows.filter(isDailyPenalty).length
  const fine = props.rows.reduce((sum, r) => sum + (r['裁處金額'] || 0), 0)
  return [
    { label: '裁處次數', value: props.rows.length, unit: `次${daily ? `，其中按日連續處罰 ${daily} 次` : ''}` },
    { label: '罰鍰合計', value: formatMoney(fine), unit: '元' },
  ]
})

const yearRows = computed(() => except('year').map(r => ({ date: r['裁處時間'], fine: r['裁處金額'] })))

const cover = computed(() => {
  const latest = props.dates['環境裁處']['最新裁處日期']
  return latest ? { [Number(latest.slice(0, 4))]: `資料至 ${recordsYearMonth(latest)}` } : {}
})

const typeRows = computed(() =>
  pairsFor(types.value, countBy(except('type'), r => r['裁罰類型'])).map(([key, value]) => ({ key, value, color: C.bar })),
)

const hbBars = computed(() => Math.max(0, ...typeRows.value.map(row => row.value)) > 10)

const lanes = computed(() => laws.value.map(([key]) => ({ key, label: key, color: C.bar })))

const sizeMax = computed(() => Math.max(0, ...props.all.map(r => r['裁處金額'] || 0)) || 1)

const pointTip = (r: EnvRecord) =>
  `<b>${escapeHtml(r['首項條文'])}</b><span class="d">裁處時間：${r['裁處時間']}\u3000${escapeHtml(r['裁罰對象'])}</span>${escapeHtml(r['主旨'])}`
  + (r['違規人名稱'] && r['違規人名稱'] !== r['事業名稱'] ? `<br>違規人名稱：${escapeHtml(r['違規人名稱'])}` : '')

const points = computed<TimelinePoint[]>(() => sorted.value.map(r => ({
  id: r['編號'],
  date: r['裁處時間'],
  size: r['裁處金額'],
  marks: [{ lane: r['法規名稱'], tip: pointTip(r) }],
})))

const lawChips = computed(() =>
  pairsFor(laws.value, countBy(except('law'), r => r['法規名稱'])).map(([key, n]) => ({
    key,
    label: `${key} ${n} 筆`,
    on: f.value.law.includes(key),
    tip: lawTip(key),
  })),
)

const facilityItems = computed(() => [
  { label: `全部裁罰對象（${facilities.value.length}）`, value: ALL_FACILITIES },
  ...facilities.value.map(([key, n]) => ({ label: `${key}（${n}）`, value: key })),
])

const facility = computed({
  get: () => f.value.fac[0] ?? ALL_FACILITIES,
  set: (value: string) => {
    f.value.fac = value === ALL_FACILITIES ? [] : [value]
  },
})

const filterItems = computed(() => recordsFilterItems(f.value, ENV_FILTER_FIELDS))

const toggle = (field: EnvFilterField, value: string) => {
  f.value[field] = toggleValue(f.value[field], value)
}

const focusFacility = () => {
  const el = facSelect.value
  el?.focus()
  return Boolean(el)
}

const refocus = useRecordsFilterFocus(search, {
  law: key => lawGroup.value?.focus(key),
  type: key => typeBars.value?.focus(key),
  fac: focusFacility,
  year: key => yearBars.value?.focus(key),
})

const removeItem = (item: RecordsFilterItem) => {
  toggle(item.field as EnvFilterField, item.value)
  refocus.removed(item)
}

const clearQ = () => {
  f.value.q = ''
  refocus.clearedQ()
}

const clearAll = (e: MouseEvent) => {
  clearRecordsFilters(state.value.filters, 'env')
  if (!e.detail) search.value?.focus()
}

const focusRow = (id: string) => {
  hoverId.value = null
  highlight(id)
}

const detail = computed(() => (state.value.detail ? props.all.find(r => r['編號'] === state.value.detail) : undefined))

const fact = (r: EnvRecord) => {
  const text = r['違反事實'] || r['裁處理由及法令']
  return text.length > 60 ? `${text.slice(0, 60)}…` : text
}
</script>

<template>
  <div class="env">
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
      <RecordsSection title="裁罰類型（次）" note="點擊裁罰類型可進行篩選">
        <RecordsHBars
          ref="typeBars"
          :rows="typeRows"
          :selected="f.type"
          :tip="typeTip"
          unit="次"
          :bars="hbBars"
          mono
          @toggle="toggle('type', $event)"
        />
      </RecordsSection>
    </div>

    <RecordsSection title="裁罰時間軸" note="罰鍰金額越高圓圈面積越大。點擊圓圈可跳至清單中的該筆紀錄">
      <RecordsTimeline
        :points="points"
        :lanes="lanes"
        :size-max="sizeMax"
        :hover-id="hoverId"
        :lane-tip="lawTip"
        @hover="hoverId = $event"
        @focus="focusRow"
      />
    </RecordsSection>

    <RecordsSection title="裁處清單">
      <div class="toolbar">
        <RecordsSearch ref="search" v-model="f.q" placeholder="搜尋違反事實、條文、裁罰對象、縣市與字號" />
        <RecordsChipGroup ref="lawGroup" label="違反法條" :chips="lawChips" @toggle="toggle('law', $event)" />
        <div class="fg">
          <span class="flabel">裁罰對象</span>
          <span class="selw">
            <select ref="facSelect" v-model="facility" class="sel" aria-label="裁罰對象">
              <option v-for="item in facilityItems" :key="item.value" :value="item.value">{{ item.label }}</option>
            </select>
          </span>
        </div>
        <span v-if="!isDefaultRecordsSort(state.filters, 'env')" class="rsort">
          <RecordsChip @click="resetRecordsSort(state.filters, 'env')">恢復預設排序</RecordsChip>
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
            {{ r['裁處時間'] }}
          </td>
          <td class="num">
            {{ r['違反時間'] }}
          </td>
          <td class="wrap fac">
            {{ r['裁罰對象'] }}
          </td>
          <td class="wrap law">
            {{ r['首項條文'] }}<template v-if="r['違反法令'] !== r['首項條文']">
              {{ ' ' }}<span class="muted">等</span>
            </template><template v-if="isDailyPenalty(r)">
              {{ ' ' }}<span class="muted small">按日連續處罰</span>
            </template><template v-if="r['案件廢止']">
              {{ ' ' }}<RecordsTag>案件廢止</RecordsTag>
            </template>
          </td>
          <td>{{ r['污染類別'] }}</td>
          <td class="wrap fact">
            {{ fact(r) }}
          </td>
          <td class="r num">
            {{ r['裁處金額'] ? formatMoney(r['裁處金額']) : '未處罰鍰' }}
          </td>
          <td class="lnk">
            詳情 ›
          </td>
        </template>
      </RecordsTable>
    </RecordsSection>

    <RecordsDetailDrawer
      :record-id="detail ? detail['編號'] : null"
      tag="環境裁罰"
      tag-kind="env"
      :company-name="companyName"
      :source="recordsSource('env', dates)"
      @close="state.detail = null"
    >
      <RecordsEnvDetail v-if="detail" :record="detail" />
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

.fg {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.flabel {
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.selw {
  position: relative;
  display: inline-flex;
  max-width: 100%;
}

.selw::after {
  content: '';
  position: absolute;
  right: 12px;
  top: 50%;
  width: 6px;
  height: 6px;
  margin-top: -5px;
  box-sizing: content-box;
  border-right: 1.5px solid var(--color-text-secondary);
  border-bottom: 1.5px solid var(--color-text-secondary);
  transform: rotate(45deg);
  pointer-events: none;
}

.sel {
  appearance: none;
  height: 30px;
  min-width: 9.5rem;
  max-width: 100%;
  padding: 0 32px 0 10px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-primary);
  background: var(--color-bg-elevated);
  border: 0;
  border-radius: 8px;
  box-shadow: inset 0 0 0 1px var(--color-bg-border);
  cursor: pointer;
  transition: box-shadow 0.15s;
  text-overflow: ellipsis;
}

.sel:hover {
  box-shadow: inset 0 0 0 1px var(--color-green-forest);
}

.sel:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 1px var(--color-green-pure);
}

.sel option {
  background: var(--color-bg-elevated);
  color: var(--color-text-primary);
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

td.fac {
  min-width: 9em;
  font-size: 12px;
}

td.law {
  min-width: 12em;
}

td.fact {
  min-width: 20em;
  font-size: 12px;
}

td.lnk {
  font-size: 13px;
  color: var(--color-link);
}

td.lnk:hover {
  color: var(--color-link-hover);
}

.muted {
  color: var(--color-text-muted);
}

.small {
  font-size: 12px;
}

@media (max-width: 960px) {
  .grid2 {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .fg {
    flex: 1 1 100%;
    max-width: none;
  }

  .selw,
  .sel {
    width: 100%;
  }
}
</style>
