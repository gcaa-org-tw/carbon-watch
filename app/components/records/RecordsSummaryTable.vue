<script setup lang="ts">
import type { CompanyData } from '~/types/company'
import type { CompanyRecordsSummary, EnvOption, RecordsKind, RecordsTab } from '~/types/records'

const props = defineProps<{
  tab: RecordsTab
  summary: CompanyRecordsSummary[]
  companies: CompanyData[]
}>()

interface Column {
  key: string
  label: string
  kind: 'name' | 'count' | 'fine'
  group?: string
}

interface VisibleColumn extends Column {
  groupStart: boolean
}

type HeaderCell = { group: true, label: string, span: number } | { group: false, column: VisibleColumn }

interface Row {
  name: string
  taxId: string
  values: Record<string, number>
}

const ALL_INDUSTRIES = '全部產業'

const NAME_COLUMN: Column = { key: 'name', label: '企業', kind: 'name' }

const TAB_COLUMNS: Record<RecordsTab, Column[]> = {
  all: [
    NAME_COLUMN,
    { key: 'env', label: '環境裁罰（件）', kind: 'count' },
    { key: 'envFine', label: '環境罰鍰（元）', kind: 'fine' },
    { key: 'lab', label: '勞動裁罰（件）', kind: 'count' },
    { key: 'labFine', label: '勞動罰鍰（元）', kind: 'fine' },
    { key: 'oshPen', label: '職安法裁處（件）', kind: 'count' },
    { key: 'oshAcc', label: '重大職災（件）', kind: 'count' },
  ],
  env: [
    NAME_COLUMN,
    ...ENV_TYPES.flatMap((type): Column[] => [
      { key: `env-${type}`, label: '件', kind: 'count', group: type },
      { key: `env-${type}-fine`, label: '罰鍰（元）', kind: 'fine', group: type },
    ]),
    { key: 'envFine', label: '罰鍰合計（元）', kind: 'fine' },
  ],
  lab: [
    NAME_COLUMN,
    ...LABOUR_ACTS.flatMap((act): Column[] => [
      { key: `lab-${act}`, label: '件', kind: 'count', group: `違反${act}` },
      { key: `lab-${act}-fine`, label: '罰鍰（元）', kind: 'fine', group: `違反${act}` },
    ]),
    { key: 'labFine', label: '罰鍰合計（元）', kind: 'fine' },
  ],
  osh: [
    NAME_COLUMN,
    { key: 'oshPen', label: '職安法裁處（件）', kind: 'count' },
    { key: 'oshChk', label: '職場重大災害檢查（次）', kind: 'count' },
    { key: 'oshAcc', label: '重大職災（件）', kind: 'count' },
  ],
  jud: [
    NAME_COLUMN,
    ...JUD_CATEGORIES.map((category): Column => ({ key: `jud-${category}`, label: `${category}（件）`, kind: 'count' })),
  ],
}

const DEFAULT_SORT: Record<RecordsTab, string> = { all: 'env', env: 'envFine', lab: 'labFine', osh: 'oshPen', jud: 'jud' }

const BADGE_TABS = ['env', 'lab', 'osh', 'jud'] as const

const ALL_COLUMN_TABS: Record<string, RecordsKind | undefined> = { env: 'env', envFine: 'env', lab: 'lab', labFine: 'lab', oshPen: 'osh', oshAcc: 'osh' }

const tip = useRecordsTip()

const tableWrapRef = ref<HTMLDivElement | null>(null)

useTableScrollPadding(tableWrapRef)

onBeforeUnmount(tip.hide)

const search = useState('records-search', () => '')
const industry = useState('records-industry', () => ALL_INDUSTRIES)
const envOff = useState<EnvOption[]>('records-env-off', () => [])
const judAll = useState('records-jud-all', () => false)
const period = useRecordsPeriod()

const sortKey = ref(DEFAULT_SORT[props.tab])
const sortDir = ref(-1)

const resetSort = () => {
  sortKey.value = DEFAULT_SORT[props.tab]
  sortDir.value = -1
}

const setSort = (key: string) => {
  if (sortKey.value === key) {
    sortDir.value = -sortDir.value
    return
  }
  sortKey.value = key
  sortDir.value = -1
}

const tabPath = (slug: string) => (slug ? `/records/${slug}/` : '/records/')

const rowPath = (taxId: string) => companyRecordsPath(taxId, props.tab === 'all' ? 'env' : props.tab)

const openRow = (event: MouseEvent, taxId: string) => {
  if ((event.target as Element).closest('a')) return
  navigateTo(rowPath(taxId))
}

const columnTab = (column: VisibleColumn) => (props.tab === 'all' ? ALL_COLUMN_TABS[column.key] : undefined)

const openColumn = (event: MouseEvent, taxId: string, column: VisibleColumn) => {
  const kind = columnTab(column)
  if (!kind) return
  event.stopPropagation()
  navigateTo(companyRecordsPath(taxId, kind))
}

const emission = (company: CompanyData) =>
  Number(String(company['溫室氣體排放量（公噸二氧化碳當量）'] ?? '').replace(/,/g, '')) || 0

const rankedCompanies = computed(() => [...props.companies].sort((a, b) => emission(b) - emission(a)))

const industryOptions = computed(() => {
  const counts = new Map<string, number>()
  for (const company of rankedCompanies.value) {
    counts.set(company['產業分類'], (counts.get(company['產業分類']) ?? 0) + 1)
  }
  return [
    { label: ALL_INDUSTRIES, value: ALL_INDUSTRIES },
    ...[...counts]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ label: `${name}（${count}）`, value: name })),
  ]
})

const envOptionsOn = computed(() => ENV_OPTIONS.filter(option => !envOff.value.includes(option.key)))

const toggleEnvOption = (key: EnvOption, on: boolean | 'indeterminate') => {
  envOff.value = on === true ? envOff.value.filter(off => off !== key) : [...envOff.value, key]
}

const columns = computed<VisibleColumn[]>(() => {
  const visible = TAB_COLUMNS[props.tab].filter(column =>
    props.tab !== 'env' || !column.group || envOptionsOn.value.some(option => option.type === column.group),
  )
  const twoRows = visible.some(column => column.group)
  return visible.map((column, i) => ({
    ...column,
    groupStart: twoRows && i > 0 && visible[i - 1]!.group !== column.group,
  }))
})

const twoRows = computed(() => columns.value.some(column => column.group))

const headerTop = computed<HeaderCell[]>(() =>
  columns.value.flatMap((column, i): HeaderCell[] => {
    if (!column.group) return [{ group: false, column }]
    if (columns.value[i - 1]?.group === column.group) return []
    return [{ group: true, label: column.group, span: columns.value.filter(c => c.group === column.group).length }]
  }),
)

const groupedColumns = computed(() => columns.value.filter(column => column.group))

const nameWidth = computed(() => {
  const ems = Math.max(0, ...props.companies.map(company =>
    [...company['公司']].reduce((sum, char) => sum + (/[\u2E80-\uFFFF]/.test(char) ? 1 : 0.65), 0),
  ))
  return `max(7em, ${ems}em + ${props.tab === 'env' ? 18 : 24}px)`
})

const tableMinWidth = computed(() => {
  const width = props.tab === 'env'
    ? 90
    : Math.ceil(Math.max(...columns.value.slice(1).map(column => column.label.length)) * 13.38 + 41)
  return `calc(${nameWidth.value} + ${(columns.value.length - 1) * width}px)`
})

watch(() => columns.value.map(column => column.key), (keys) => {
  if (sortKey.value !== DEFAULT_SORT[props.tab] && !keys.includes(sortKey.value)) resetSort()
})

watch(() => props.tab, resetSort)

const yearsByCompany = computed(() => new Map(props.summary.map(entry => [entry['事業統編'], entry['年度']])))

const selectedYears = computed(() =>
  RECORDS_YEARS.filter(year => year >= period.value.start && year <= period.value.end).map(String),
)

const rowValues = (ubn: string | undefined): Record<string, number> => {
  const values: Record<string, number> = {}
  const add = (key: string, n: number) => {
    values[key] = (values[key] ?? 0) + n
  }
  const envOn = props.tab === 'env' ? envOptionsOn.value : ENV_OPTIONS
  const byYear = ubn ? yearsByCompany.value.get(ubn) : undefined
  for (const year of selectedYears.value) {
    const data = byYear?.[year]
    if (!data) continue
    for (const option of ENV_OPTIONS) {
      const record = data['環境裁罰']?.[option.key]
      if (!record) continue
      add('env', record['件數'])
      if (!envOn.includes(option)) continue
      add('envFine', record['罰鍰'])
      add(`env-${option.type}`, record['件數'])
      add(`env-${option.type}-fine`, record['罰鍰'])
    }
    for (const act of LABOUR_ACTS) {
      const record = data['勞動裁罰']?.[act]
      if (!record) continue
      const missing = record['缺金額件數'] ?? 0
      add('lab', record['件數'])
      add('labFine', record['罰鍰'])
      add(`lab-${act}`, record['件數'])
      add(`lab-${act}-fine`, record['罰鍰'])
      if (missing) {
        add('labFine-missing', missing)
        add(`lab-${act}-fine-missing`, missing)
      }
    }
    const osh = data['工安與職災']
    if (osh) {
      add('osh', osh['職安法裁處'] + osh['重大職災'])
      add('oshPen', osh['職安法裁處'])
      add('oshChk', osh['職場重大災害檢查'])
      add('oshAcc', osh['重大職災'])
    }
    for (const category of JUD_CATEGORIES) {
      const record = data['司法案件']?.[category]
      if (!record) continue
      const n = record['計入'] + (judAll.value ? record['不計入'] : 0)
      add('jud', n)
      add(`jud-${category}`, n)
    }
  }
  return values
}

const filteredRows = computed<Row[]>(() =>
  rankedCompanies.value
    .filter(company =>
      (industry.value === ALL_INDUSTRIES || company['產業分類'] === industry.value)
      && (!search.value || company['公司'].includes(search.value) || (company['公司全名'] ?? '').includes(search.value)),
    )
    .map(company => ({ name: company['公司'], taxId: company['事業統編'], values: rowValues(company['事業統編']) })),
)

const value = (row: Row, key: string): number => row.values[key] ?? 0
const missingFine = (row: Row, key: string): number => row.values[`${key}-missing`] ?? 0

const sortedRows = computed(() => {
  const key = sortKey.value
  const dir = sortDir.value
  return [...filteredRows.value].sort((a, b) =>
    (key === 'name' ? zhCollator.compare(a.name, b.name) : value(a, key) - value(b, key)) * dir,
  )
})

const tabCounts = computed(() =>
  Object.fromEntries(BADGE_TABS.map(key => [key, filteredRows.value.reduce((sum, row) => sum + value(row, key), 0)])),
)

const headClass = (column: VisibleColumn) => [
  'sortable',
  {
    active: sortKey.value === column.key,
    'col-sticky': column.kind === 'name',
    gs: column.groupStart,
    c: column.kind === 'count',
    r: column.kind === 'fine',
  },
]

const arrow = (column: VisibleColumn) => {
  if (sortKey.value !== column.key) return ''
  return sortDir.value < 0 ? '↓' : '↑'
}

const ariaSort = (column: VisibleColumn) => {
  if (sortKey.value !== column.key) return undefined
  return sortDir.value < 0 ? 'descending' : 'ascending'
}

const selectUi = {
  base: 'filter-sel',
  content: 'min-w-fit bg-surface-warm border border-green-deep/40',
  item: 'text-earth-brown data-highlighted:bg-green-deep/30 data-highlighted:text-white',
}

const checkboxUi = {
  base: 'rec-check-box',
  indicator: 'rec-check-indicator',
  label: 'rec-check-label',
}

</script>

<template>
  <div
    class="rec"
    @mouseover="tip.over"
    @mousemove="tip.move"
    @mouseout="tip.out"
    @focusin="tip.focus"
    @focusout="tip.blur"
  >
    <h1>裁罰、工安與司法案件</h1>
    <p class="rec-intro">
      資料收錄自 2016 年起；預設顯示近 5 年。點擊各欄位表頭可自訂排序方式。完整規則、名詞定義與法條清單見<NuxtLink to="/records/guide/">紀錄資料使用說明書</NuxtLink>。
    </p>

    <nav class="rec-tabs" aria-label="紀錄類別">
      <NuxtLink
        v-for="item in RECORDS_TABS"
        :key="item.key"
        :to="tabPath(item.slug)"
        :class="{ on: item.key === tab }"
        :aria-current="item.key === tab ? 'page' : undefined"
      >
        {{ item.label }}<span v-if="item.key !== 'all'" class="rec-tab-count">{{ tabCounts[item.key] }}</span>
      </NuxtLink>
    </nav>

    <div class="rec-notice">
      {{ RECORDS_NOTES[tab] }}
    </div>

    <p v-if="!summary.length" class="empty-note">
      尚未載入紀錄資料
    </p>

    <template v-else>
      <div class="filter-bar">
        <div class="filter-group filter-group-search">
          <label class="filter-label" for="rec-q">搜尋企業</label>
          <UInput
            id="rec-q"
            v-model="search"
            icon="i-heroicons-magnifying-glass"
            placeholder="搜尋企業名稱"
            :ui="{ base: 'filter-sel', root: 'w-full' }"
          >
            <template v-if="search" #trailing>
              <UButton
                color="neutral"
                variant="link"
                size="sm"
                icon="i-heroicons-x-mark"
                aria-label="清除搜尋"
                class="filter-clear-q"
                @click="search = ''"
              />
            </template>
          </UInput>
        </div>

        <div class="filter-group">
          <label class="filter-label" for="rec-ind">產業</label>
          <USelect
            id="rec-ind"
            v-model="industry"
            :items="industryOptions"
            trailing-icon="i-heroicons-chevron-down"
            :ui="selectUi"
          />
        </div>

        <span v-if="tab === 'jud'" class="chk">
          <UCheckbox
            v-model="judAll"
            label="也計入公司為被害人或無關主要案情的案件"
            :ui="checkboxUi"
          />
        </span>

        <RecordsPeriodSelect />
      </div>

      <div v-if="tab === 'env'" class="env-options">
        <span v-for="option in ENV_OPTIONS" :key="option.key" class="chk" :data-tip="option.description">
          <UCheckbox
            :model-value="!envOff.includes(option.key)"
            :disabled="!envOff.includes(option.key) && envOptionsOn.length === 1"
            :label="option.key"
            :ui="checkboxUi"
            @update:model-value="toggleEnvOption(option.key, $event)"
          />
        </span>
      </div>

      <div ref="tableWrapRef" class="table-wrap wide-scrollbar">
        <table class="tbl" :class="{ 'tbl-env': tab === 'env' }" :style="{ minWidth: tableMinWidth }">
          <colgroup>
            <col :style="{ width: nameWidth }">
          </colgroup>
          <thead>
            <tr>
              <template v-for="cell in headerTop" :key="cell.group ? `group-${cell.label}` : cell.column.key">
                <th v-if="cell.group" class="th-group gs" :colspan="cell.span">
                  {{ cell.label }}
                </th>
                <th
                  v-else
                  :rowspan="twoRows ? 2 : undefined"
                  :class="headClass(cell.column)"
                  :aria-sort="ariaSort(cell.column)"
                >
                  <button type="button" class="sort-btn" @click="setSort(cell.column.key)">
                    {{ cell.column.label }}<span class="arrow">{{ arrow(cell.column) }}</span>
                  </button>
                </th>
              </template>
            </tr>
            <tr v-if="twoRows">
              <th
                v-for="column in groupedColumns"
                :key="column.key"
                :class="headClass(column)"
                :aria-sort="ariaSort(column)"
              >
                <button type="button" class="sort-btn" @click="setSort(column.key)">
                  {{ column.label }}<span class="arrow">{{ arrow(column) }}</span>
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!sortedRows.length">
              <td :colspan="columns.length" class="empty-row">
                找不到符合條件的企業
              </td>
            </tr>
            <tr
              v-for="(row, i) in sortedRows"
              :key="i"
              class="row-link"
              @click="openRow($event, row.taxId)"
            >
              <template v-for="column in columns" :key="column.key">
                <td v-if="column.kind === 'name'" class="col-sticky">
                  <NuxtLink class="td-company" :to="rowPath(row.taxId)">
                    {{ row.name }}
                  </NuxtLink>
                </td>
                <td
                  v-else-if="column.kind === 'fine'"
                  class="r td-num td-fine"
                  :class="{ gs: column.groupStart }"
                  @click="openColumn($event, row.taxId, column)"
                >
                  <template v-if="value(row, column.key)">
                    {{ formatMoney(value(row, column.key)) }}<span v-if="missingFine(row, column.key)" class="td-miss">（含 {{ missingFine(row, column.key) }} 筆未公開）</span>
                  </template>
                  <span v-else-if="missingFine(row, column.key)" class="td-miss-only">未公開（{{ missingFine(row, column.key) }} 筆）</span>
                  <template v-else>
                    -
                  </template>
                </td>
                <td v-else class="c" :class="{ gs: column.groupStart }" @click="openColumn($event, row.taxId, column)">
                  <span class="td-num" :class="{ 'td-zero': !value(row, column.key) }">{{ value(row, column.key) }}</span>
                </td>
              </template>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <RecordsTip />
  </div>
</template>

<style scoped>
.rec {
  min-width: 0;
}

.rec h1 {
  font-size: 24px;
  font-weight: 700;
  color: var(--color-text-primary);
  letter-spacing: -0.015em;
  line-height: 1.5;
  margin-bottom: 18px;
}

.rec-intro {
  max-width: 900px;
  font-size: 14.5px;
  line-height: 1.9;
  color: var(--color-text-secondary);
  margin-top: -6px;
}

.rec-tabs {
  display: flex;
  gap: 24px;
  margin: 20px 0;
  border-bottom: 1px solid var(--color-bg-border);
  overflow-x: auto;
  scrollbar-width: none;
}

.rec-tabs::-webkit-scrollbar {
  display: none;
}

.rec-tabs a {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 0 12px;
  font-size: 14.5px;
  font-weight: 500;
  color: var(--color-text-secondary);
  white-space: nowrap;
  transition: color 0.15s;
}

.rec-tabs a:hover {
  color: var(--color-green-spring);
}

.rec-tabs a:focus-visible {
  outline-offset: -2px;
}

.rec-tabs a.on {
  color: var(--color-nav-active);
  font-weight: 700;
}

.rec-tabs a.on::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: var(--color-nav-active);
  border-radius: 1px;
}

.rec-tab-count {
  font-family: 'IBM Plex Mono', 'Cascadia Code', monospace;
  font-size: 12px;
  font-weight: 400;
  line-height: 19px;
  padding: 0 6px;
  border-radius: 4px;
  background: var(--color-bg-overlay);
  color: var(--color-text-secondary);
}

.rec-notice {
  max-width: 900px;
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--color-text-secondary);
  margin: 10px 0 12px;
}

.filter-bar {
  display: flex;
  gap: 12px 16px;
  align-items: flex-end;
  flex-wrap: wrap;
  margin: 0 0 16px;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.filter-group-search {
  min-width: 15rem;
  flex: 1 1 18rem;
  max-width: 22rem;
}

.filter-label {
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.filter-bar :deep(.filter-sel) {
  min-width: 9.5rem;
  color: var(--color-text-primary);
  font-size: 13.5px;
  background-color: var(--color-bg-elevated);
  border-radius: 8px;
  box-shadow: inset 0 0 0 1px var(--color-bg-border);
  transition: box-shadow 0.15s;
}

.filter-bar :deep(.filter-sel:hover) {
  box-shadow: inset 0 0 0 1px var(--color-green-forest) !important;
}

.filter-bar :deep(.filter-sel:focus),
.filter-bar :deep(.filter-sel:focus-within) {
  box-shadow: inset 0 0 0 1px var(--color-green-pure) !important;
  outline: none;
}

.filter-bar :deep(.filter-sel:focus-visible) {
  box-shadow: inset 0 0 0 1px var(--color-green-200) !important;
  outline: 2px solid var(--color-green-200);
  outline-offset: 2px;
}

.filter-bar :deep(.filter-sel::placeholder) {
  color: var(--color-text-muted);
}

.filter-bar :deep(.filter-clear-q) {
  color: var(--color-text-muted);
}

.filter-bar :deep(.filter-clear-q:hover) {
  color: var(--color-green-spring);
}

.filter-bar :deep(.filter-clear-q:focus-visible) {
  outline: 2px solid var(--color-green-200);
  outline-offset: -2px;
}

.chk {
  display: inline-flex;
  align-items: center;
  height: 30px;
  white-space: nowrap;
}

.rec :deep(.rec-check-box) {
  --tw-ring-color: var(--color-text-muted);
}

.rec :deep(.rec-check-indicator) {
  background-color: var(--color-green-pure);
  color: var(--color-text-inverted);
}

.rec :deep(.rec-check-label) {
  font-size: 13.5px;
  font-weight: 400;
  color: var(--color-text-secondary);
}

.env-options {
  display: flex;
  flex-wrap: wrap;
  gap: 0 18px;
  align-items: flex-end;
  margin: 0 0 16px;
}

.table-wrap {
  border: 1px solid var(--color-bg-border);
  border-radius: 12px;
  overflow: auto;
  max-height: calc(100vh - 190px);
}

.tbl {
  width: 100%;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13.5px;
  color: var(--color-text-secondary);
}

.tbl thead th {
  position: sticky;
  top: 0;
  z-index: 20;
  background: var(--color-bg-border);
  color: var(--color-text-primary);
  font-size: 12.5px;
  font-weight: 500;
  letter-spacing: 0.07em;
  line-height: 1.5;
  padding: 11px 12px;
  text-align: left;
  vertical-align: middle;
  border-bottom: 1px solid var(--color-bg-border);
  white-space: nowrap;
}

.tbl thead th::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 1px;
  background: var(--color-bg-border);
}

.tbl thead tr:nth-child(2) th {
  top: 38px;
}

.tbl .r { text-align: right; }
.tbl .c { text-align: center; }

.tbl th.sortable {
  cursor: pointer;
  transition: color 0.15s;
}

.tbl th.active {
  color: var(--color-green-spring);
}

.arrow {
  display: inline-block;
  margin-left: 3px;
  font-size: 11px;
}

.tbl th.th-group {
  background: var(--color-bg-overlay);
  color: var(--color-green-50);
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-align: center;
  height: 38px;
  padding: 0 12px;
  border-bottom: 2px solid var(--color-green-400);
}

.tbl th.gs,
.tbl td.gs {
  border-left: 1px solid var(--color-group-divider);
}

.tbl tbody tr {
  transition: background 0.1s;
}

.tbl tbody td {
  padding: 11px 12px;
  vertical-align: middle;
  white-space: nowrap;
  border-bottom: 1px solid var(--color-bg-border);
}

.tbl tbody tr:last-child td {
  border-bottom: none;
}

.tbl tbody tr.row-link:hover td {
  background: var(--color-bg-hover);
}

.tbl tbody tr.row-link:hover td:first-child {
  box-shadow: inset 3px 0 0 var(--color-green-300);
}

.tbl .col-sticky {
  position: sticky;
  left: 0;
  z-index: 6;
  background: var(--color-bg-base);
}

.tbl thead .col-sticky {
  z-index: 30;
  background: var(--color-bg-border);
}

.tbl tbody tr.row-link:hover .col-sticky {
  background: var(--color-bg-hover);
}

.tbl .col-sticky::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  width: 1px;
  background: var(--color-bg-border);
}

.td-company {
  font-weight: 500;
  color: var(--color-link);
}

.td-company:hover {
  color: var(--color-link-hover);
}

.td-num {
  font-family: 'IBM Plex Mono', 'Cascadia Code', monospace;
  font-size: 13.5px;
  color: var(--color-text-primary);
}

.td-zero {
  color: var(--color-text-muted);
}

.td-miss {
  display: block;
  font-family: 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif;
  font-size: 12px;
  line-height: 1.4;
  color: var(--color-text-muted);
}

.td-miss-only {
  font-family: 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif;
  font-size: 13px;
  color: var(--color-text-muted);
}

.tbl tbody tr.row-link:hover .td-company {
  color: var(--color-link-hover);
}

.tbl tbody tr.row-link:hover .td-zero {
  color: var(--color-text-primary);
}

.tbl tbody tr.row-link:hover .td-miss,
.tbl tbody tr.row-link:hover .td-miss-only {
  color: var(--color-text-secondary);
}

.tbl tbody tr.row-link {
  cursor: pointer;
}

.tbl tbody tr td.empty-row {
  white-space: normal;
  text-align: center;
  padding: 32px 12px;
  color: var(--color-text-muted);
}

.tbl.tbl-env thead th,
.tbl.tbl-env th.th-group {
  white-space: normal;
  padding-left: 4px;
  padding-right: 4px;
  letter-spacing: 0.02em;
}

.tbl.tbl-env tbody td {
  padding-left: 4px;
  padding-right: 6px;
}

.tbl.tbl-env .col-sticky {
  padding-left: 12px;
}

.tbl.tbl-env td.td-fine {
  font-size: 13.5px;
  white-space: nowrap;
}

.empty-note {
  padding: 32px 0;
  text-align: center;
  font-size: 14.5px;
  color: var(--color-text-muted);
}

@media (max-width: 640px) {
  .filter-group,
  .filter-group-search {
    flex: 1 1 100%;
    max-width: none;
  }
}
</style>
