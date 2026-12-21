<script setup lang="ts">
import type { OshAccidentRecord, OshPenaltyRecord, OshRecord, RecordsDates, RecordsReports, TimelineLink, TimelinePoint } from '~/types/records'
import type { RecordsFilterItem, RecordsSortKey } from '~/utils/records'
import type { OshFilterField } from '~/utils/recordsOsh'

const props = defineProps<{
  all: OshRecord[]
  rows: OshRecord[]
  full: OshRecord[]
  dates: RecordsDates
  reports: RecordsReports
  companyName: string
}>()

const COLORS = {
  osh: 'var(--color-text-secondary)',
  toshms: 'var(--color-heat-2)',
  own: 'var(--color-heat-4)',
  ctr: 'var(--color-accent-red-light)',
}
const NO_CHECK = '職場重大災害檢查的註記只有 2024 年起的處分'
const NO_ACCIDENT = `重大職災資料 2018 年起，這一年沒有事故紀錄；${NO_CHECK}`
const COLUMNS = [
  { label: '處分／發生日期', sort: 'date', tip: '職安法裁處為處分日期，重大職災為發生日期。' },
  { label: '類型', sort: 'kind' },
  { label: '內容', sort: 'content' },
  { label: '事業單位', sort: 'unit' },
  { label: '罰鍰金額（元）', sort: 'fine', align: 'r' as const },
  { label: '' },
]
const LANES = (['osh', 'toshms', 'own', 'ctr'] as const).map(key => ({ key, label: OSH_KIND_LABELS[key]!, color: COLORS[key] }))
const KIND_CHIPS = [
  { key: 'osh', label: '職安法裁處', unit: '件' },
  { key: 'toshms', label: '職場重大災害檢查', unit: '次' },
  { key: 'accd', label: '重大職災', unit: '件' },
  { key: 'contractor', label: '承攬商事故', unit: '件' },
]

const state = useCompanyRecordsState()
const focus = useRecordsFocus()
const f = computed(() => state.value.filters.osh)
const hoverId = ref<string | null>(null)
const search = ref<{ focus: () => void } | null>(null)
const kindGroup = ref<{ focus: (key: string) => boolean } | null>(null)
const typeBars = ref<{ focus: (key: string) => boolean } | null>(null)
const lawBars = ref<{ focus: (key: string) => boolean } | null>(null)
const yearBars = ref<{ focus: (key: string) => boolean } | null>(null)

const isPenalty = (r: OshRecord): r is OshPenaltyRecord => r['紀錄類型'] === '職安法裁處'
const isAccident = (r: OshRecord): r is OshAccidentRecord => r['紀錄類型'] === '重大職災'
const isOwn = (r: OshRecord): r is OshAccidentRecord => isAccident(r) && !r['承攬商事故']

const split = (rows: OshRecord[]) => {
  const penalties = rows.filter(isPenalty)
  const accidents = rows.filter(isAccident)
  return {
    osh: penalties,
    chk: penalties.filter(r => r['列於職場重大災害檢查']),
    acc: accidents.filter(r => !r['承攬商事故']),
    ctr: accidents.filter(r => r['承攬商事故']),
  }
}

const except = (field: OshFilterField) => props.all.filter(oshPass(f.value, field))
const injured = (rows: OshAccidentRecord[]) => rows.reduce((sum, r) => sum + r['罹災人數（數量）'], 0)

const kpis = computed(() => {
  const s = split(props.rows)
  const missing = s.osh.filter(r => (r['列於職場重大災害檢查'] && !r['罰鍰金額']) || r['罰鍰金額'] === null || r['罰鍰金額'] === undefined).length
  const fine = s.osh.reduce((sum, r) => sum + (r['罰鍰金額'] || 0), 0)
  const fineKpi = s.osh.length > 0 && missing === s.osh.length
    ? { label: '職安法罰鍰合計', value: '未公開', unit: `全數 ${missing} 筆未公開裁罰金額` }
    : { label: '職安法罰鍰合計', value: formatMoney(fine), unit: `元${missing ? `，其中 ${missing} 筆未公開裁罰金額` : ''}` }
  return [
    { label: '職安法裁處', value: s.osh.length, unit: `次${s.chk.length ? `，其中職場重大災害檢查 ${s.chk.length} 次` : ''}` },
    fineKpi,
    { label: '重大職災', value: s.acc.length, unit: `件，${oshInjured(injured(s.acc))}` },
    { label: '承攬商事故', value: s.ctr.length, unit: `件，${oshInjured(injured(s.ctr))}；不包含在企業本身重大職災統計` },
  ]
})

const cover = computed(() => {
  const d = props.dates
  const earliest = [d['職安法裁處'], d['重大職災'], d['重大職災網頁'], d['職場重大災害檢查']].map(x => x['擷取日期']).sort()[0]
  return {
    2016: NO_ACCIDENT,
    2017: NO_ACCIDENT,
    2018: NO_CHECK,
    2019: NO_CHECK,
    2020: NO_CHECK,
    2021: NO_CHECK,
    2022: NO_CHECK,
    2023: NO_CHECK,
    ...(earliest ? { [Number(earliest.slice(0, 4))]: `資料擷取於 ${recordsYearMonth(earliest)}，之後的紀錄尚未納入` } : {}),
  }
})

const yearSeries = computed(() => {
  const s = split(except('year'))
  const dates = (rows: OshRecord[]) => rows.map(r => r['日期'])
  return [
    { name: '職安法裁處', color: COLORS.osh, dates: dates(s.osh) },
    { name: '職場重大災害檢查', color: COLORS.toshms, dates: dates(s.chk) },
    { name: '重大職災', color: COLORS.own, dates: dates(s.acc) },
  ]
})

const typeRows = computed(() =>
  pairsFor(
    countBy(props.all.filter(isOwn), r => r['災害類型']),
    countBy(except('type').filter(isOwn), r => r['災害類型']),
  ).map(([key, value]) => ({ key, value, color: COLORS.own })),
)

const lawRows = computed(() =>
  pairsFor(
    countBy(props.all.filter(isPenalty), oshLaw),
    countBy(except('law').filter(isPenalty), oshLaw),
  ).map(([key, value]) => ({ key, value, color: COLORS.osh })),
)

const hbBars = computed(() => Math.max(0, ...typeRows.value.map(row => row.value), ...lawRows.value.map(row => row.value)) > 10)

const typeTip = dictTip(OSH_ACCIDENT_TYPES)

const sortKey = (r: OshRecord, s: string): RecordsSortKey => {
  if (s === 'content') return isAccident(r) ? r['災害類型'] : oshLaw(r)
  if (s === 'unit') return isAccident(r) ? r['事業單位'] : r['事業單位名稱或負責人']
  if (s === 'fine') return isAccident(r) || (r['列於職場重大災害檢查'] && !r['罰鍰金額']) ? null : r['罰鍰金額']
  if (s !== 'kind') return r['日期']
  if (isAccident(r)) return 'a'
  return r['列於職場重大災害檢查'] ? 'b' : 'c'
}

const sorted = computed(() => sortRecords(props.rows, f.value, recordsDefaultSort('osh'), sortKey, true))

const laneOf = (r: OshRecord): string => {
  if (isAccident(r)) return r['承攬商事故'] ? 'ctr' : 'own'
  return r['列於職場重大災害檢查'] ? 'toshms' : 'osh'
}

const pointTip = (r: OshRecord): string => {
  if (isAccident(r)) {
    return `<b>${escapeHtml(r['災害類型'])}，${oshInjured(r['罹災人數（數量）'])}</b><span class="d">發生日期：${r['日期']}\u3000${escapeHtml(r['縣市'])}</span>`
      + `事業單位：${escapeHtml(r['事業單位'])}${r['承攬商事故'] ? '（承攬商）' : ''}<br>${escapeHtml(r['場所（肇災處）'])}`
  }
  const content = r['違反法規內容']
  const fine = r['罰鍰金額']
  return `<b>${escapeHtml(oshLaw(r))}</b><span class="d">處分日期：${r['日期']}\u3000職安法裁處</span>`
    + escapeHtml(content.slice(0, 60)) + (content.length > 60 ? '…' : '')
    + `<br>罰鍰金額：${(r['列於職場重大災害檢查'] && !fine) || fine === null || fine === undefined ? '未公開裁罰金額' : `${formatCount(fine)} 元`}`
}

const points = computed<TimelinePoint[]>(() => sorted.value.map(r => ({
  id: r['編號'],
  date: r['日期'],
  size: null,
  marks: [{ lane: laneOf(r), tip: pointTip(r) }],
})))

const links = computed<TimelineLink[]>(() => {
  const visible = new Set(sorted.value.map(r => r['編號']))
  const seen = new Set<string>()
  const out: TimelineLink[] = []
  for (const r of sorted.value) {
    for (const relId of r['相關紀錄'] ?? []) {
      if (!visible.has(relId)) continue
      const pair = r['編號'] < relId ? `${r['編號']}|${relId}` : `${relId}|${r['編號']}`
      if (seen.has(pair)) continue
      seen.add(pair)
      out.push({ from: r['編號'], to: relId })
    }
  }
  return out
})

const kindChips = computed(() => {
  const s = split(except('kind'))
  const counts: Record<string, number> = { osh: s.osh.length, toshms: s.chk.length, accd: s.acc.length, contractor: s.ctr.length }
  return KIND_CHIPS.map(chip => ({
    key: chip.key,
    label: `${chip.label} ${counts[chip.key]} ${chip.unit}`,
    on: f.value.kind.includes(chip.key),
    tip: oshKindTip(chip.key),
  }))
})

const filterItems = computed(() =>
  recordsFilterItems(f.value, OSH_FILTER_FIELDS, (field, value) => (field === 'kind' ? OSH_KIND_LABELS[value] || value : value)),
)

const toggle = (field: OshFilterField, value: string) => {
  f.value[field] = toggleValue(f.value[field], value)
}

const refocus = useRecordsFilterFocus(search, {
  kind: key => kindGroup.value?.focus(key),
  type: key => typeBars.value?.focus(key),
  law: key => lawBars.value?.focus(key),
  year: key => yearBars.value?.focus(key),
})

const removeItem = (item: RecordsFilterItem) => {
  toggle(item.field as OshFilterField, item.value)
  refocus.removed(item)
}

const clearQ = () => {
  f.value.q = ''
  refocus.clearedQ()
}

const clearAll = (e: MouseEvent) => {
  clearRecordsFilters(state.value.filters, 'osh')
  if (!e.detail) search.value?.focus()
}

const byId = computed(() => new Map(props.full.map(r => [r['編號'], r])))

const related = (r: OshRecord): OshRecord[] =>
  (r['相關紀錄'] ?? []).map(id => byId.value.get(id)).filter((q): q is OshRecord => Boolean(q))

const rowRelText = (q: OshRecord): string =>
  isPenalty(q) ? `職安法裁處：${q['日期']}\u3000${oshLaw(q)}` : `重大職災：${q['日期']}\u3000${q['災害類型']}`

const fineText = (r: OshRecord): string => {
  if (isAccident(r)) return '—'
  const fine = r['罰鍰金額']
  if ((r['列於職場重大災害檢查'] && !fine) || fine === null || fine === undefined) return '未公開裁罰金額'
  return formatMoney(fine)
}

const focusRec = (id: string, open = false, keep = false) => {
  const target = byId.value.get(id)
  if (!target) return
  focus('osh', { id, date: target['日期'] }, () => oshPass(f.value)(target), open, keep)
}

const focusPoint = (id: string) => {
  hoverId.value = null
  focusRec(id)
}

const detail = computed(() => (state.value.detail ? byId.value.get(state.value.detail) : undefined))
const detailRelated = computed(() => (detail.value?.['相關紀錄']?.length ? related(detail.value) : null))
</script>

<template>
  <div class="osh">
    <RecordsKpis :items="kpis" />

    <div class="grid2">
      <RecordsSection title="歷年紀錄" note="點擊圖表可進行年份篩選">
        <RecordsYearBars
          ref="yearBars"
          :series="yearSeries"
          :stacked="false"
          :cover="cover"
          :selected="f.year"
          @toggle="toggle('year', $event)"
        />
      </RecordsSection>
      <RecordsSection title="重大職災類型（件）" note="點擊圖表可進行篩選">
        <RecordsHBars
          ref="typeBars"
          :rows="typeRows"
          :selected="f.type"
          :tip="typeTip"
          unit="件"
          :bars="hbBars"
          @toggle="toggle('type', $event)"
        />
      </RecordsSection>
    </div>

    <RecordsSection title="違反條文" note="職安法裁處。點擊圖表可進行篩選">
      <RecordsHBars
        ref="lawBars"
        :rows="lawRows"
        :selected="f.law"
        :tip="oshLawTip"
        unit="次"
        :bars="hbBars"
        @toggle="toggle('law', $event)"
      />
    </RecordsSection>

    <RecordsSection title="時間軸">
      <template #note>
        <span class="ptlg">
          <span v-for="lane in LANES" :key="lane.key">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" :fill="lane.color" fill-opacity=".8" :stroke="lane.color" /></svg>{{ lane.label }}
          </span>
          <span v-if="links.length">虛線連接同一起災害事件及其後續裁處</span>
          <span>點擊圓圈可跳至清單中的該筆紀錄</span>
        </span>
      </template>
      <RecordsTimeline
        :points="points"
        :lanes="LANES"
        :links="links"
        :size-max="1"
        :hover-id="hoverId"
        :lane-tip="oshKindTip"
        @hover="hoverId = $event"
        @focus="focusPoint"
      />
    </RecordsSection>

    <RecordsSection title="紀錄清單">
      <div class="toolbar">
        <RecordsSearch ref="search" v-model="f.q" placeholder="搜尋災害類型、條文、內容、事業單位" />
        <RecordsChipGroup ref="kindGroup" label="類型" :chips="kindChips" @toggle="toggle('kind', $event)" />
        <span v-if="!isDefaultRecordsSort(state.filters, 'osh')" class="rsort">
          <RecordsChip @click="resetRecordsSort(state.filters, 'osh')">恢復預設排序</RecordsChip>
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
        :dim="r => isAccident(r) && r['承攬商事故']"
        :hover-id="hoverId"
        @sort="toggleRecordsSort(f, $event)"
      >
        <template #row="{ row: r }">
          <td class="num">
            {{ r['日期'] }}
          </td>
          <td>
            <RecordsTag :kind="isAccident(r) ? 'accd' : 'pen'">{{ r['紀錄類型'] }}</RecordsTag><template v-if="isPenalty(r) && r['列於職場重大災害檢查']">
              {{ ' ' }}<RecordsTag kind="accd">職場重大災害檢查</RecordsTag>
            </template>
          </td>
          <td class="wrap cbody">
            <b v-if="isAccident(r)">{{ r['災害類型'] }}，{{ oshInjured(r['罹災人數（數量）']) }}</b>
            <b v-else>{{ oshLaw(r) }}</b>
            <div
              v-for="q in related(r)"
              :key="q['編號']"
              class="muted rell"
              role="button"
              tabindex="0"
              :data-id="q['編號']"
              @click.stop="focusRec(q['編號'], false, true)"
              @keydown.enter.space.prevent.stop="focusRec(q['編號'], false, true)"
            >{{ rowRelText(q) }} ›</div>
          </td>
          <td class="wrap unit">
            <template v-if="isAccident(r)">
              {{ r['事業單位'] }}<template v-if="r['承攬商事故']">
                {{ ' ' }}<RecordsTag kind="ctr">承攬商</RecordsTag>
              </template>
            </template>
            <template v-else>
              {{ r['事業單位名稱或負責人'] }}
            </template>
          </td>
          <td class="r num">
            {{ fineText(r) }}
          </td>
          <td class="lnk">
            詳情 ›
          </td>
        </template>
      </RecordsTable>
    </RecordsSection>

    <RecordsDetailDrawer
      :record-id="detail ? detail['編號'] : null"
      :tag="detail?.['紀錄類型'] ?? ''"
      :tag-kind="detail && isAccident(detail) ? 'accd' : 'pen'"
      :company-name="companyName"
      :source="recordsSource('osh', dates)"
      @close="state.detail = null"
    >
      <template v-if="detail">
        <RecordsOshAccidentDetail v-if="isAccident(detail)" :record="detail" :report="reports[detail['編號']]" />
        <RecordsOshPenaltyDetail v-else :record="detail" />
      </template>
      <template v-if="detailRelated" #related>
        <div
          v-for="q in detailRelated"
          :key="q['編號']"
          class="rline"
          role="button"
          tabindex="0"
          :data-id="q['編號']"
          @click="focusRec(q['編號'], true)"
          @keydown.enter.space.prevent="focusRec(q['編號'], true)"
        >
          <RecordsTag :kind="isAccident(q) ? 'accd' : 'pen'">{{ q['紀錄類型'] }}</RecordsTag> {{ q['日期'] }}&#x3000;{{ oshRecText(q) }} ›
        </div>
      </template>
    </RecordsDetailDrawer>
  </div>
</template>

<style scoped>
.grid2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 32px;
}

.ptlg {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 12px;
}

.ptlg span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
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

td.cbody {
  min-width: 22em;
}

td.cbody b {
  color: var(--color-text-primary);
  font-weight: 500;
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

.rell {
  font-size: 13px;
  margin-top: 4px;
  cursor: pointer;
}

.rline {
  padding: 8px 6px;
  border-top: 1px solid var(--color-bg-border);
  cursor: pointer;
  border-radius: 4px;
}

.rline:hover {
  background: var(--color-bg-elevated);
  color: var(--color-text-primary);
}

.rline:focus-visible {
  outline: 2px solid var(--color-green-200);
  outline-offset: -2px;
}

@media (max-width: 960px) {
  .grid2 {
    grid-template-columns: 1fr;
  }
}
</style>
