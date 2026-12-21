<script setup lang="ts">
import type { JudRecord, RecordsDates } from '~/types/records'
import type { RecordsFilterItem, RecordsSortKey } from '~/utils/records'
import type { JudFilterField } from '~/utils/recordsJud'

const props = defineProps<{
  all: JudRecord[]
  rows: JudRecord[]
  dates: RecordsDates
  companyName: string
}>()

const COLUMNS = [
  { label: '案件類別', sort: 'cat' },
  { label: '裁判案由', sort: 'cause' },
  { label: '公司角色', sort: 'role', tip: JUD_ROLE_HEAD_TIP },
  { label: '最高審級法院', sort: 'court' },
  { label: '起始裁判日', sort: 'start' },
  { label: '最新裁判日', sort: 'end', tip: JUD_LATEST_DATE_TIP },
  { label: '裁判結果分類', sort: 'code' },
  { label: '案情摘要' },
  { label: '' },
]
const CODE_NOTE = '整個案件對公司這一方（公司、員工與承攬商）的結果，以最後一次實體裁判為準。點擊圖表可進行篩選'

const state = useCompanyRecordsState()
const f = computed(() => state.value.filters.jud)
const search = ref<{ focus: () => void } | null>(null)
const catGroup = ref<{ focus: (key: string) => boolean } | null>(null)
const roleGroup = ref<{ focus: (key: string) => boolean } | null>(null)
const catBars = ref<{ focus: (key: string) => boolean } | null>(null)
const roleBars = ref<{ focus: (key: string) => boolean } | null>(null)
const codeBars = ref<{ focus: (key: string) => boolean } | null>(null)
const yearBars = ref<{ focus: (key: string) => boolean } | null>(null)

const shown = (r: JudRecord) => f.value.showAll || r['計入統計']

const visible = computed(() => props.all.filter(shown))
const listed = computed(() => props.rows.filter(shown))

const tally = <K extends string>(list: K[], key: (r: JudRecord) => string, field: JudFilterField) => {
  const sub = visible.value.filter(judPass(f.value, field))
  return list
    .filter(x => visible.value.some(r => key(r) === x))
    .map(x => ({ key: x, value: sub.filter(r => key(r) === x).length }))
}

const catCounts = computed(() => tally(JUD_CATEGORIES, r => r['案件類別'], 'cat'))
const roleCounts = computed(() => tally(JUD_ROLE_GROUPS, r => r['角色分組'], 'rg'))

const catRows = computed(() => catCounts.value.map(row => ({ ...row, color: JUD_CATEGORY_COLORS[row.key] })))
const roleRows = computed(() => roleCounts.value.map(row => ({ ...row, color: JUD_ROLE_COLORS[row.key] })))
const codeRows = computed(() =>
  tally(JUD_OUTCOMES, r => r['裁判結果分類'], 'code').map(row => ({ ...row, color: RECORDS_CHART.bar })),
)

const hbBars = computed(() => Math.max(0, ...[...catRows.value, ...roleRows.value, ...codeRows.value].map(row => row.value)) > 10)

const cover = computed(() => ({ 2026: `檢索至 ${props.dates['司法案件']['檢索至']}` }))

const yearSeries = computed(() => [
  { name: '案件', color: RECORDS_CHART.bar, dates: visible.value.filter(judPass(f.value, 'year')).map(r => r['最新裁判日']) },
])

const sortKey = (r: JudRecord, s: string): RecordsSortKey => {
  if (s === 'n') return r['裁判書數']
  if (s === 'start') return r['起始裁判日']
  if (s === 'cat') return r['案件類別']
  if (s === 'cause') return r['裁判案由']
  if (s === 'role') return r['角色分組']
  if (s === 'code') return r['裁判結果分類'] || ''
  return r['最新裁判日']
}

const compareCourt = (a: JudRecord, b: JudRecord, s: string, dir: number): number | undefined => {
  if (s !== 'court') return undefined
  const ca = a['最高審級法院']
  const cb = b['最高審級法院']
  if (ca === cb) return 0
  if (!ca) return 1
  if (!cb) return -1
  const tierDiff = judCourtTier(ca) - judCourtTier(cb)
  if (tierDiff) return tierDiff * dir
  return zhCollator.compare(ca, cb)
}

const sorted = computed(() => sortRecords(listed.value, f.value, recordsDefaultSort('jud'), sortKey, true, compareCourt))

const kpis = computed(() => {
  const counted = props.rows.filter(r => r['計入統計']).length
  return [
    { label: '案件', value: counted, unit: '件' },
    { label: '公司非當事人', value: props.rows.length - counted, unit: '件（被害人、僅提及或角色不確定）' },
    { label: '裁判書', value: listed.value.reduce((sum, r) => sum + r['裁判書數'], 0), unit: '份' },
    { label: '有罪', value: listed.value.filter(r => /有罪/.test(r['裁判結果分類'])).length, unit: '件（含部分有罪）' },
  ]
})

const catTip = dictTip(JUD_CATEGORY_DESCRIPTIONS)
const roleTip = dictTip(JUD_ROLE_DESCRIPTIONS)
const codeTip = dictTip(JUD_OUTCOME_DESCRIPTIONS)

const catChips = computed(() => catCounts.value.map(({ key, value }) => ({
  key,
  label: `${key} ${value} 件`,
  on: f.value.cat.includes(key),
  color: JUD_CATEGORY_COLORS[key],
  tip: catTip(key),
})))

const roleChips = computed(() => roleCounts.value.map(({ key, value }) => ({
  key,
  label: `${key} ${value} 件`,
  on: f.value.rg.includes(key),
  color: JUD_ROLE_COLORS[key],
  tip: roleTip(key),
})))

const filterItems = computed(() => recordsFilterItems(f.value, JUD_FILTER_FIELDS))

const toggle = (field: JudFilterField, value: string) => {
  f.value[field] = toggleValue(f.value[field], value)
}

const refocus = useRecordsFilterFocus(search, {
  cat: key => catGroup.value?.focus(key) || catBars.value?.focus(key),
  rg: key => roleGroup.value?.focus(key) || roleBars.value?.focus(key),
  code: key => codeBars.value?.focus(key),
  year: key => yearBars.value?.focus(key),
})

const removeItem = (item: RecordsFilterItem) => {
  toggle(item.field as JudFilterField, item.value)
  refocus.removed(item)
}

const clearQ = () => {
  f.value.q = ''
  refocus.clearedQ()
}

const clearAll = (e: MouseEvent) => {
  clearRecordsFilters(state.value.filters, 'jud')
  if (!e.detail) search.value?.focus()
}

const detail = computed(() => (state.value.detail ? props.all.find(r => r['編號'] === state.value.detail) : undefined))
</script>

<template>
  <div class="jud">
    <RecordsKpis :items="kpis" />

    <div class="grid2">
      <RecordsSection title="歷年案件（依最新裁判日）" note="點擊圖表可進行年份篩選">
        <RecordsYearBars
          ref="yearBars"
          :series="yearSeries"
          stacked
          :cover="cover"
          :selected="f.year"
          @toggle="toggle('year', $event)"
        />
      </RecordsSection>
      <RecordsSection title="案件類別" note="點擊圖表可進行篩選">
        <RecordsHBars
          ref="catBars"
          :rows="catRows"
          :selected="f.cat"
          :tip="catTip"
          unit="件"
          :bars="hbBars"
          @toggle="toggle('cat', $event)"
        />
      </RecordsSection>
    </div>

    <div class="grid2">
      <RecordsSection title="公司角色" note="點擊圖表可進行篩選">
        <RecordsHBars
          ref="roleBars"
          :rows="roleRows"
          :selected="f.rg"
          :tip="roleTip"
          unit="件"
          :bars="hbBars"
          @toggle="toggle('rg', $event)"
        />
      </RecordsSection>
      <RecordsSection title="裁判結果分類" :note="CODE_NOTE">
        <RecordsHBars
          ref="codeBars"
          :rows="codeRows"
          :selected="f.code"
          :tip="codeTip"
          unit="件"
          :bars="hbBars"
          mono
          @toggle="toggle('code', $event)"
        />
      </RecordsSection>
    </div>

    <RecordsSection title="案件清單">
      <div class="toolbar">
        <RecordsSearch ref="search" v-model="f.q" placeholder="搜尋裁判案由、案情、法院" />
        <RecordsJudShowAll />
      </div>
      <div class="toolbar">
        <RecordsChipGroup ref="catGroup" label="案件類別" :chips="catChips" @toggle="toggle('cat', $event)" />
        <RecordsChipGroup ref="roleGroup" label="公司角色" :tip="JUD_ROLE_HEAD_TIP" :chips="roleChips" @toggle="toggle('rg', $event)" />
        <span v-if="!isDefaultRecordsSort(state.filters, 'jud')" class="rsort">
          <RecordsChip @click="resetRecordsSort(state.filters, 'jud')">恢復預設排序</RecordsChip>
        </span>
      </div>

      <RecordsFilterBar
        :shown="sorted.length"
        :total="visible.length"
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
        :dim="r => !r['計入統計']"
        empty="目前篩選條件下沒有案件"
        @sort="toggleRecordsSort(f, $event)"
      >
        <template #row="{ row: r }">
          <td>
            <i class="cdot" :style="{ background: JUD_CATEGORY_COLORS[r['案件類別']] }" />{{ r['案件類別'] }}
          </td>
          <td class="wrap cause">
            {{ r['裁判案由'] }}
          </td>
          <td>
            <span class="role"><i class="cdot" :style="{ background: JUD_ROLE_COLORS[r['角色分組']] }" />{{ r['角色分組'] }}</span>
          </td>
          <td>
            {{ r['最高審級法院'] || '-' }}
          </td>
          <td class="num">
            {{ r['起始裁判日'] }}
          </td>
          <td class="num">
            {{ r['最新裁判日'] }}
          </td>
          <td class="wrap result">
            <template v-if="r['裁判結果分類'] || r['最新裁判結果']">
              <b v-if="r['裁判結果分類']">{{ r['裁判結果分類'] }}</b>
              <br v-if="r['裁判結果分類'] && r['最新裁判結果']">
              <span v-if="r['最新裁判結果']" class="muted small">{{ r['最新裁判結果'] }}</span>
            </template>
            <template v-else>
              -
            </template>
          </td>
          <td class="wrap summary">
            {{ r['案情摘要'] }}
          </td>
          <td class="lnk">
            詳情 ›
          </td>
        </template>
      </RecordsTable>
    </RecordsSection>

    <RecordsDetailDrawer
      :record-id="detail ? detail['編號'] : null"
      :tag="detail?.['案件類別'] ?? ''"
      tag-kind="jud"
      :company-name="companyName"
      :source="recordsSource('jud', dates)"
      @close="state.detail = null"
    >
      <RecordsJudDetail v-if="detail" :record="detail" />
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

td.wrap {
  white-space: normal;
  line-height: 1.6;
}

td.cause {
  min-width: 9em;
}

td.result {
  min-width: 12em;
}

td.result b {
  color: var(--color-text-primary);
  font-weight: 500;
}

td.summary {
  min-width: 22em;
  font-size: 13.5px;
}

.cdot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 6px;
  vertical-align: 1px;
}

.role {
  display: inline-block;
  font-size: 12px;
  color: var(--color-text-secondary);
  font-weight: 500;
  line-height: 19px;
  padding: 0 6px;
  border-radius: 4px;
  background: var(--color-bg-overlay);
  white-space: nowrap;
  vertical-align: middle;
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
