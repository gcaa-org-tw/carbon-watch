<script setup lang="ts">
import type { CompanyData } from '~/types/company'
import { LEGEND_ITEMS, isUnrated, radarGrade, type RadarField, type ScoreGrade } from '~/utils/climateScore'

const props = withDefaults(defineProps<{
  rows: CompanyData[]
  showLegend?: boolean
  moreLink?: { label: string, to: string }
  // 基金頁：把燃煤使用量欄移到排放量前，並預設以燃煤用量遞減排序
  coalFirst?: boolean
  showHoldingShare?: boolean
  highContrast?: boolean
}>(), {
  showLegend: true,
  moreLink: undefined,
  coalFirst: false,
  showHoldingShare: false,
  highContrast: false,
})

/* ── 欄位定義 ─────────────────────────────────────────── */
type Kind = 'company' | 'badge' | 'status' | 'num' | 'text'

interface Col {
  key: keyof CompanyData
  label: string
  align?: 'r' | 'c'
  kind: Kind
  sortable?: boolean
}

const COAL_KEY = '燃煤使用量（公噸）' as const
const CAPACITY_KEY = '再生能源設置容量' as const
const EMISSION_KEY = '溫室氣體排放量（公噸二氧化碳當量）' as const
const HOLDING_KEY = '持股比率' as const

const SCORE_COLUMN_MAP: Partial<Record<keyof CompanyData, RadarField>> = {
  '2030 年減量目標設定': '2030年溫室氣體絕對減量目標',
  '近三年能效進步率': '2022-2024年能源效率進步率',
  '節能目標設定': '2030年能源效率進步目標',
  '中期再生能源目標設定': '2030年再生能源使用率目標',
  '再生能源使用率': '2024年再生能源使用率',
  '範疇三減量規劃': '範疇三及減量策略',
}

const SCOPE3_RADAR_FIELD: RadarField = '範疇三及減量策略'

const cellGrade = (company: CompanyData, key: keyof CompanyData): ScoreGrade | undefined => {
  const radarField = SCORE_COLUMN_MAP[key]
  if (!radarField) return undefined
  if (radarField === SCOPE3_RADAR_FIELD && isUnrated(company)) return undefined
  return radarGrade(company[radarField]) ?? undefined
}

const TARGET_YEAR_KEYS: Partial<Record<keyof CompanyData, keyof CompanyData>> = {
  節能目標設定: '節能目標年設定',
  中期再生能源目標設定: '再生能源目標年設定',
}

const BASE_COLUMNS: Col[] = [
  { key: '公司', label: '公司簡稱', kind: 'company', sortable: true },
  { key: '產業分類', label: '產業分類', kind: 'badge', sortable: true },
  { key: '溫室氣體排放量（公噸二氧化碳當量）', label: '2025年溫室氣體排放量', align: 'r', kind: 'num', sortable: true },
  { key: '淨零目標年', label: '淨零目標年', align: 'c', kind: 'text', sortable: true },
  { key: '2030 年減量目標設定', label: '2030年減量目標設定', align: 'c', kind: 'text', sortable: true },
  { key: 'SBTi 承諾', label: 'SBTi 承諾', align: 'c', kind: 'status', sortable: true },
  { key: '有具體減量策略', label: '有關鍵減量策略', align: 'c', kind: 'status', sortable: true },
  { key: '範疇三揭露', label: '範疇三揭露', align: 'c', kind: 'status', sortable: true },
  { key: '範疇三減量規劃', label: '範疇三減量規劃', align: 'c', kind: 'status', sortable: true },
  { key: '近三年能效進步率', label: '近三年（2022–2024）能源密集度變化率', align: 'c', kind: 'num', sortable: true },
  { key: '節能目標設定', label: '節能目標設定', align: 'c', kind: 'num', sortable: true },
  { key: '再生能源使用率', label: '2024年再生能源使用率', align: 'c', kind: 'num', sortable: true },
  { key: '再生能源設置容量', label: '2024年再生能源設置容量（kW）', align: 'r', kind: 'num', sortable: true },
  { key: '是否完成用電大戶再生能源設置義務', label: '用電大戶再生能源設置義務', align: 'c', kind: 'status', sortable: true },
  { key: '中期再生能源目標設定', label: '中期再生能源目標設定', align: 'c', kind: 'num', sortable: true },
  { key: 'RE100 承諾', label: 'RE100 承諾', align: 'c', kind: 'status', sortable: true },
  { key: '燃煤使用量（公噸）', label: '2025年燃煤使用量（公噸）', align: 'r', kind: 'num', sortable: true },
]

// coalFirst：把燃煤欄移到企業名稱／產業分類之後、排放量之前（基金頁倡議框架）
const HOLDING_COLUMN: Col = { key: HOLDING_KEY, label: '持股佔比', align: 'r', kind: 'num', sortable: true }

const COLUMNS = computed<Col[]>(() => {
  const coal = props.coalFirst ? BASE_COLUMNS.find(c => c.key === COAL_KEY) : undefined
  const rest = coal ? BASE_COLUMNS.filter(c => c.key !== COAL_KEY) : BASE_COLUMNS
  return [
    ...rest.slice(0, 2),
    ...(props.showHoldingShare ? [HOLDING_COLUMN] : []),
    ...(coal ? [coal] : []),
    ...rest.slice(2),
  ]
})

/* ── 格式化 ───────────────────────────────────────────── */
const parseNum = (raw: unknown): number => {
  if (typeof raw === 'number') return raw
  const s = String(raw ?? '').replace(/,/g, '').trim()
  if (s.endsWith('%')) {
    const n = Number.parseFloat(s.slice(0, -1))
    return Number.isNaN(n) ? NaN : n / 100
  }
  return Number.parseFloat(s)
}

const hasReport = (company: CompanyData): boolean => company['有永續報告書'] !== false

const REPORT_KEYS = new Set<keyof CompanyData>([
  '淨零目標年',
  '2030 年減量目標設定',
  '範疇三揭露',
  '範疇三減量規劃',
  '近三年能效進步率',
  '節能目標設定',
  '再生能源使用率',
  '再生能源設置容量',
  '中期再生能源目標設定',
  'RE100 承諾',
  '有具體減量策略',
])
const OBLIGATION_KEY = '是否完成用電大戶再生能源設置義務'
const RE100_KEY = 'RE100 承諾'

const placeholderFor = (company: CompanyData, col: Col): string | undefined => {
  if (!REPORT_KEYS.has(col.key)) return undefined
  const has = hasReport(company)
  const raw = company[col.key]
  return reportPlaceholder(raw as string | undefined, has)
}

const isBlank = (raw: unknown) => {
  const s = String(raw ?? '').trim()
  return s === '' || s === 'NA'
}

const formatPercent = (s: string): string => {
  const n = Number.parseFloat(s.slice(0, -1))
  return Number.isNaN(n) ? s : `${n.toFixed(1)}%`
}

const targetYearNote = (company: CompanyData, col: Col): string | undefined => {
  const yearKey = TARGET_YEAR_KEYS[col.key]
  const year = yearKey ? String(company[yearKey] ?? '').trim() : ''
  return /^\d{4}$/.test(year) ? `（${year} 年）` : undefined
}

const EMOJI_CHECK = String.fromCodePoint(0x2705)
const EMOJI_CROSS = String.fromCodePoint(0x274C)
const TEXT_CHECK = String.fromCodePoint(0x2713)
const TEXT_CROSS = String.fromCodePoint(0x2717)

type Cell =
  | { kind: 'company', text: string }
  | { kind: 'badge', text: string }
  | { kind: 'num', text: string, grade?: ScoreGrade, note?: string }
  | { kind: 'text', text: string, grade?: ScoreGrade }
  | { kind: 'status', tone: 'yes' | 'no' | 'text', text: string, grade?: ScoreGrade }

const statusCell = (company: CompanyData, col: Col): Extract<Cell, { kind: 'status' }> => {
  const raw = company[col.key]
  const grade = cellGrade(company, col.key)
  if (REPORT_KEYS.has(col.key)) {
    const text = reportCheck(raw as string | undefined, hasReport(company), col.key === RE100_KEY)
    if (text === TEXT_CHECK) return { kind: 'status', tone: 'yes', text, grade }
    if (text === TEXT_CROSS) return { kind: 'status', tone: 'no', text, grade }
    return { kind: 'status', tone: 'text', text, grade }
  }
  const s = String(raw ?? '').trim()
  if (col.key === OBLIGATION_KEY) {
    return s === EMOJI_CHECK
      ? { kind: 'status', tone: 'yes', text: TEXT_CHECK }
      : { kind: 'status', tone: 'no', text: TEXT_CROSS }
  }
  if (s === EMOJI_CHECK) return { kind: 'status', tone: 'yes', text: TEXT_CHECK, grade }
  if (s === EMOJI_CROSS) return { kind: 'status', tone: 'no', text: TEXT_CROSS, grade }
  if (s === '') return { kind: 'status', tone: 'text', text: '—', grade }
  return { kind: 'status', tone: 'text', text: s, grade }
}

const buildCell = (company: CompanyData, col: Col): Cell => {
  const raw = company[col.key]
  const grade = cellGrade(company, col.key)

  switch (col.kind) {
    case 'company':
      return { kind: 'company', text: String(raw ?? '') }
    case 'badge':
      return { kind: 'badge', text: String(raw ?? '') }
    case 'status':
      return statusCell(company, col)
    case 'num': {
      const placeholder = placeholderFor(company, col)
      if (placeholder) return { kind: 'num', text: placeholder, grade }
      if (isBlank(raw)) return { kind: 'num', text: '—', grade }
      if (col.key === EMISSION_KEY) {
        const year = fallbackEmissionYear(company)
        return { kind: 'num', text: formatEmissions(String(raw)), note: year ? `（${year} 年）` : undefined }
      }
      if (col.key === COAL_KEY || col.key === CAPACITY_KEY) return { kind: 'num', text: formatTonnes(String(raw)) }
      const s = String(raw).trim()
      if (col.key === HOLDING_KEY) return { kind: 'num', text: s }
      if (/^-?[\d,]+(\.\d+)?$/.test(s)) {
        const n = parseNum(s)
        return { kind: 'num', text: Number.isNaN(n) ? s : n.toLocaleString('zh-TW'), grade }
      }
      if (s.endsWith('%')) {
        return { kind: 'num', text: formatPercent(s), grade, note: targetYearNote(company, col) }
      }
      return { kind: 'num', text: s, grade }
    }
    default: {
      const placeholder = placeholderFor(company, col)
      if (placeholder) return { kind: 'text', text: placeholder, grade }
      if (isBlank(raw)) return { kind: 'text', text: '—', grade }
      const s = String(raw).trim()
      if (col.key === '淨零目標年' && (s === '無' || s === '無承諾')) return { kind: 'text', text: NOT_DISCLOSED, grade }
      if (s.endsWith('%')) return { kind: 'text', text: formatPercent(s), grade }
      return { kind: 'text', text: s, grade }
    }
  }
}

const tableWrapRef = ref<HTMLDivElement | null>(null)

useTableScrollPadding(tableWrapRef)

/* ── 排序 ─────────────────────────────────────────────── */
const defaultSortKey = (): keyof CompanyData => (props.coalFirst ? COAL_KEY : EMISSION_KEY)

const sortKey = ref<keyof CompanyData>(defaultSortKey())
const sortDir = ref<'asc' | 'desc'>('desc')

const emissionValue = (c: CompanyData): number => {
  const n = parseNum(c[EMISSION_KEY])
  return Number.isNaN(n) ? 0 : n
}

const isTextCol = (col: Col): boolean => col.kind === 'company' || col.kind === 'badge'

const setSort = (col: Col) => {
  if (!col.sortable) return
  if (sortKey.value === col.key) {
    sortDir.value = sortDir.value === 'desc' ? 'asc' : 'desc'
  } else {
    sortKey.value = col.key
    sortDir.value = isTextCol(col) ? 'asc' : 'desc'
  }
}

const ariaSort = (col: Col): 'ascending' | 'descending' | undefined =>
  sortKey.value === col.key ? (sortDir.value === 'asc' ? 'ascending' : 'descending') : undefined

const arrow = (col: Col): string => {
  if (sortKey.value === col.key) return sortDir.value === 'desc' ? '↓' : '↑'
  return col.key === defaultSortKey() ? '↓' : ''
}

const sortValue = (company: CompanyData, col: Col): number | string => {
  const raw = company[col.key]
  if (isTextCol(col)) return String(raw ?? '')
  if (col.key === 'SBTi 承諾') return sbtiRank(raw)
  if (col.kind === 'status') {
    const { text } = statusCell(company, col)
    if (text === TEXT_CHECK) return 3
    if (text === TEXT_CROSS) return 2
    if (text === NOT_DISCLOSED) return 1
    return Number.NaN
  }
  if (placeholderFor(company, col)) return Number.NaN
  return parseNum(raw)
}

const sortedRows = computed(() => {
  const col = COLUMNS.value.find(c => c.key === sortKey.value)
  if (!col) return props.rows
  const dir = sortDir.value === 'asc' ? 1 : -1
  return [...props.rows].sort((a, b) => {
    const av = sortValue(a, col)
    const bv = sortValue(b, col)
    let cmp: number
    if (typeof av === 'number' && typeof bv === 'number') {
      const aNaN = Number.isNaN(av)
      const bNaN = Number.isNaN(bv)
      if (aNaN && bNaN) cmp = 0
      else if (aNaN) return 1
      else if (bNaN) return -1
      else cmp = (av - bv) * dir
    }
    else {
      cmp = zhCollator.compare(String(av), String(bv)) * dir
    }
    // 燃煤優先排序：用量相同時以絕對排放量遞減為次要排序
    if (cmp === 0 && sortKey.value === COAL_KEY) {
      return emissionValue(b) - emissionValue(a)
    }
    return cmp
  })
})

const tableRows = computed(() =>
  sortedRows.value.map(company => ({
    company: company['公司'],
    事業統編: company['事業統編'],
    cells: COLUMNS.value.map(col => ({ col, cell: buildCell(company, col) })),
  }))
)
</script>

<template>
  <div class="score-table">
    <div v-if="showLegend" class="legend">
      <div v-for="item in LEGEND_ITEMS" :key="item.grade" class="legend-item">
        <span class="dot" :class="`dot-${item.grade}`" />
        {{ item.label }}
      </div>
      <NuxtLink v-if="moreLink" :to="moreLink.to" class="legend-link">{{ moreLink.label }}</NuxtLink>
      <NuxtLink v-else to="/methodology" class="legend-link">了解分級標準 →</NuxtLink>
    </div>

    <div ref="tableWrapRef" class="table-wrap wide-scrollbar">
      <table class="tbl tbl-pro" :class="{ 'tbl-hc': highContrast }">
        <thead>
          <tr>
            <th
              v-for="col in COLUMNS"
              :key="col.key"
              :class="[
                col.align,
                {
                  sortable: col.sortable,
                  active: sortKey === col.key,
                  'col-sticky': col.kind === 'company',
                },
              ]"
              :aria-sort="ariaSort(col)"
            >
              <button v-if="col.sortable" type="button" class="sort-btn" @click="setSort(col)">
                {{ col.label }}<span class="arrow">{{ arrow(col) }}</span>
              </button>
              <template v-else>
                {{ col.label }}
              </template>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableRows" :key="row.company">
            <td
              v-for="{ col, cell } in row.cells"
              :key="col.key"
              :class="[col.align, { 'col-sticky': cell.kind === 'company' }]"
            >
              <NuxtLink
                v-if="cell.kind === 'company'"
                class="td-company"
                :to="companyPath(row.事業統編)"
              >
                {{ cell.text }}
              </NuxtLink>

              <span v-else-if="cell.kind === 'badge'" class="badge">{{ cell.text }}</span>

              <span
                v-else-if="cell.kind === 'num'"
                class="td-num"
                :class="cell.grade ? `td-grade-${cell.grade}` : ''"
              >{{ cell.text }}<span v-if="cell.note" class="td-year-note">{{ cell.note }}</span></span>

              <span
                v-else
                :class="[
                  cell.grade
                    ? `td-grade-${cell.grade}`
                    : cell.kind === 'status' && cell.tone === 'yes'
                      ? 'td-status-yes'
                      : cell.kind === 'status' && cell.tone === 'no'
                        ? 'td-status-no'
                        : 'td-muted',
                  { 'td-sbti': col.key === 'SBTi 承諾' },
                ]"
              >{{ cell.text }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p class="table-note">無法取得資料的部分用 NA 表示</p>

    <p v-if="tableRows.length === 0" class="empty-note">
      找不到符合條件的企業
    </p>
  </div>
</template>

<style scoped>
/* 表格樣式對齊易讀版 ClimateScoreTable（設計稿 .tbl / .tbl-pro） */
.score-table {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.legend {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
  align-items: center;
  padding: 12px 16px;
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-bg-border);
  border-radius: 8px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.legend-link {
  margin-left: auto;
  font-size: 13px;
  color: var(--color-link);
}

.legend-link:hover {
  color: var(--color-link-hover);
}

.dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  vertical-align: middle;
}

.dot-great { background: var(--color-status-great-text); }
.dot-ok { background: var(--color-status-ok); }
.dot-warn { background: var(--color-status-warn); }
.dot-bad { background: var(--color-status-bad); }

.table-wrap {
  border: 1px solid var(--color-bg-border);
  border-radius: 12px;
  overflow: auto;
  max-height: calc(100vh - 190px);
}


.tbl {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13.5px;
}

.tbl-pro {
  min-width: 1580px;
}

.tbl thead th {
  background: var(--color-bg-elevated);
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.06em;
  padding: 9px 10px;
  text-align: left;
  border-bottom: 1px solid var(--color-bg-border);
  white-space: nowrap;
  position: sticky;
  top: 0;
  z-index: 20;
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

.tbl thead th.r { text-align: right; }
.tbl thead th.c { text-align: center; }

.sortable {
  cursor: pointer;
  transition: color 0.15s;
}

.sortable:hover {
  color: var(--color-text-secondary);
}

.sortable.active {
  color: var(--color-green-spring);
}

.arrow {
  display: inline-block;
  margin-left: 3px;
  font-size: 11px;
}

.tbl tbody tr {
  transition: background 0.1s;
}

.tbl tbody td {
  padding: 9px 10px;
  vertical-align: middle;
  white-space: nowrap;
  border-bottom: 1px solid var(--color-bg-border);
}

.tbl tbody tr:last-child td {
  border-bottom: none;
}

.tbl tbody tr:hover td {
  background: var(--color-bg-hover);
}

.tbl tbody tr:hover td:first-child {
  box-shadow: inset 3px 0 0 var(--color-green-300);
}

.tbl tbody tr:hover .td-muted,
.tbl tbody tr:hover .td-year-note {
  color: var(--color-text-primary);
}

.tbl tbody tr:hover .td-company {
  color: var(--color-link-hover);
}

.tbl tbody tr:hover .td-grade-great {
  color: var(--color-status-great-on-hover);
}

.tbl tbody tr:hover .td-grade-ok {
  color: var(--color-status-ok);
}

.tbl tbody tr:hover .td-grade-warn {
  color: var(--color-status-warn);
}

.tbl tbody tr:hover .td-grade-bad,
.tbl tbody tr:hover .td-status-no {
  color: var(--color-status-bad-on-hover);
}

.tbl tbody td.r { text-align: right; }
.tbl tbody td.c { text-align: center; }

/* ── 凍結企業名稱欄 ───────────────────────────────────── */
.col-sticky {
  position: sticky;
  left: 0;
  z-index: 6;
  min-width: 120px;
  background: var(--color-bg-base);
}

.tbl thead .col-sticky {
  z-index: 30;
  background: var(--color-bg-elevated);
}

.tbl tbody tr:hover .col-sticky {
  background: var(--color-bg-hover);
}

.col-sticky::before {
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
  cursor: pointer;
}

.td-company:hover {
  color: var(--color-link-hover);
}

.td-num {
  font-family: 'IBM Plex Mono', 'Cascadia Code', monospace;
  font-size: 13.5px;
  color: var(--color-text-primary);
}

.td-grade-great {
  color: var(--color-status-great-text);
}

.td-grade-ok {
  color: var(--color-status-ok);
}

.td-grade-warn {
  color: var(--color-status-warn);
}

.td-grade-bad {
  color: var(--color-status-bad);
}

.td-status-yes {
  color: var(--color-text-primary);
}

.td-status-no {
  color: var(--color-status-bad);
}

.td-muted {
  color: var(--color-text-muted);
}

.td-year-note {
  margin-left: 4px;
  font-size: 12px;
  color: var(--color-text-muted);
}

.td-sbti {
  font-size: 13px;
}

.badge {
  display: inline-block;
  font-size: 13px;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 4px;
  background: var(--color-bg-overlay);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-bg-border);
}

.table-note {
  font-size: 13px;
  color: var(--color-text-muted);
}

.empty-note {
  padding: 32px 0;
  text-align: center;
  font-size: 14.5px;
  color: var(--color-text-muted);
}

.tbl-hc thead th:not(.th-group) {
  background: var(--color-bg-border);
}

.tbl-hc thead th:not(.th-group):not(.active) {
  color: var(--color-text-primary);
}

.tbl-hc tbody td,
.tbl-hc .td-rank,
.tbl-hc .td-num:not(.td-grade-great, .td-grade-ok, .td-grade-warn, .td-grade-bad),
.tbl-hc .td-muted,
.tbl-hc .td-sbti:not(.td-status-no),
.tbl-hc .badge {
  color: var(--color-text-primary);
}

.tbl-hc .td-company {
  color: var(--color-link);
}

.tbl-hc .td-company:hover {
  color: var(--color-link-hover);
}
</style>
