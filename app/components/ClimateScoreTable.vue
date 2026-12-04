<script setup lang="ts">
import type { CompanyData } from '~/types/company'
import companyGradeMap from '~/assets/data/company-grade-map.json'

const props = withDefaults(defineProps<{
  rows: CompanyData[]
  showRank?: boolean
  showLegend?: boolean
  // 基金頁：插入燃煤使用量欄並預設以燃煤用量遞減排序（排放量為次要排序）
  coalFirst?: boolean
  showHoldingShare?: boolean
  moreLink?: { label: string, to: string }
  focusId?: string
  highContrast?: boolean
}>(), {
  showRank: false,
  showLegend: true,
  coalFirst: false,
  showHoldingShare: false,
  moreLink: undefined,
  focusId: '',
  highContrast: false,
})

/* ── 雷達圖評級 → 燈號 ─────────────────────────────────── */
// 承諾「絕對減量目標」＋ 行動 3 項 ＋ 透明度「再生能源使用率」「範疇三減量規劃」
const RADAR_FIELDS = [
  '2030年溫室氣體絕對減量目標',
  '2022-2024年能源效率進步率',
  '2030年能源效率進步目標',
  '2030年再生能源使用率目標',
  '2024年再生能源使用率',
  '範疇三及減量策略',
] as const

const GRADE_TO_DOT: Record<string, string> = {
  超乎期待: 'great',
  合乎標準: 'ok',
  有待加強: 'warn',
  遠低於期望: 'bad',
}

const 雷達圖級距 = companyGradeMap['雷達圖'] as Array<{ label: string, min: number, max?: number }>

const radarDot = (raw: string): string | null => {
  const n = Number.parseFloat(raw)
  if (Number.isNaN(n)) return null
  const grade = 雷達圖級距.find(g =>
    g.max !== undefined ? n >= g.min && n <= g.max : n >= g.min
  )
  return grade ? GRADE_TO_DOT[grade.label] ?? null : null
}

/* ── 格式化 ───────────────────────────────────────────── */
const hasReport = (company: CompanyData): boolean => company['有永續報告書'] !== false

const hasNoReportRow = computed(() => props.rows.some(company => !hasReport(company)))

const formatTarget = (raw: string): string => {
  if (raw.endsWith('%')) {
    const n = Number.parseFloat(raw)
    return Number.isNaN(n) ? NOT_DISCLOSED : `${n.toFixed(1)}%`
  }
  return raw
}

const targetText = (company: CompanyData): string => {
  const raw = company['2030 年減量目標設定']
  return reportPlaceholder(raw, hasReport(company)) ?? formatTarget(String(raw).trim())
}

const netZeroText = (company: CompanyData): string => {
  const raw = company['淨零目標年']
  const placeholder = reportPlaceholder(raw, hasReport(company))
  if (placeholder) return placeholder
  const s = String(raw).trim()
  return s === '無' || s === '無承諾' ? NOT_DISCLOSED : s
}

const isBlankField = (raw: unknown): boolean => {
  const s = String(raw ?? '').trim()
  return s === '' || s === 'NA'
}

const isUnrated = (company: CompanyData): boolean =>
  RADAR_FIELDS.slice(0, 5).every(field => isBlankField(company[field]))

const EMOJI_CHECK = String.fromCodePoint(0x2705)
const EMOJI_CROSS = String.fromCodePoint(0x274C)
const formatSbti = (raw: string): string => {
  if (!raw) return '—'
  if (raw === EMOJI_CHECK) return String.fromCodePoint(0x2713)
  if (raw === EMOJI_CROSS) return String.fromCodePoint(0x2717)
  return raw
}

/* ── 排序 ─────────────────────────────────────────────── */
const SORT_FIELDS: Record<string, keyof CompanyData> = {
  company: '公司',
  industry: '產業分類',
  holding: '持股比率',
  coal: '燃煤使用量（公噸）',
  emission: '溫室氣體排放量（公噸二氧化碳當量）',
  netZero: '淨零目標年',
  target2030: '2030 年減量目標設定',
  sbti: 'SBTi 承諾',
  d0: '2030年溫室氣體絕對減量目標',
  d1: '2030年再生能源使用率目標',
  d2: '2030年能源效率進步目標',
  d3: '2024年再生能源使用率',
  d4: '2022-2024年能源效率進步率',
  d5: '範疇三及減量策略',
}
const STRING_KEYS = new Set(['company', 'industry'])

const sortKey = ref<string>(props.coalFirst ? 'coal' : 'emission')
const sortDir = ref<'asc' | 'desc'>('desc')

const emissionValue = (c: CompanyData): number =>
  Number(String(c['溫室氣體排放量（公噸二氧化碳當量）'] ?? '').replace(/,/g, '')) || 0

const setSort = (key: string) => {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'desc' ? 'asc' : 'desc'
  } else {
    sortKey.value = key
    sortDir.value = STRING_KEYS.has(key) ? 'asc' : 'desc'
  }
}

const arrow = (key: string): string =>
  sortKey.value === key ? (sortDir.value === 'desc' ? '↓' : '↑') : ''

const ariaSort = (key: string): 'ascending' | 'descending' | undefined =>
  sortKey.value === key ? (sortDir.value === 'asc' ? 'ascending' : 'descending') : undefined

const sortValue = (company: CompanyData, key: string): number | string => {
  const field = SORT_FIELDS[key]
  if (key === 'netZero') return Number.parseFloat(netZeroText(company))
  if (key === 'target2030') return Number.parseFloat(targetText(company))
  if (key === 'd5' && isUnrated(company)) return Number.NaN
  const raw = field ? String(company[field] ?? '') : ''
  if (key === 'sbti') return sbtiRank(raw)
  if (STRING_KEYS.has(key)) return raw
  return Number.parseFloat(raw.replace(/[,%]/g, ''))
}

// Rank by absolute emissions, independent of the current sort.
const rankByCompany = computed(() => {
  const map = new Map<string, number>()
  ;[...props.rows]
    .sort((a, b) =>
      Number(String(b['溫室氣體排放量（公噸二氧化碳當量）'] ?? '').replace(/,/g, '')) -
      Number(String(a['溫室氣體排放量（公噸二氧化碳當量）'] ?? '').replace(/,/g, ''))
    )
    .forEach((c, i) => map.set(c['公司'], i + 1))
  return map
})

const sortedRows = computed(() => {
  const dir = sortDir.value === 'asc' ? 1 : -1
  return [...props.rows].sort((a, b) => {
    const av = sortValue(a, sortKey.value)
    const bv = sortValue(b, sortKey.value)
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
    if (cmp === 0 && sortKey.value === 'coal') {
      return emissionValue(b) - emissionValue(a)
    }
    return cmp
  })
})

const tableRows = computed(() =>
  sortedRows.value.map(company => ({
    rank: rankByCompany.value.get(company['公司']) ?? 0,
    公司: company['公司'],
    事業統編: company['事業統編'],
    產業分類: industryLabel(company['產業分類'], company['產業小類']),
    持股比率: company['持股比率'] || NOT_DISCLOSED,
    燃煤: formatTonnes(company['燃煤使用量（公噸）']),
    有燃煤: Number(String(company['燃煤使用量（公噸）'] ?? '').replace(/,/g, '')) > 0,
    排放量: formatEmissions(company['溫室氣體排放量（公噸二氧化碳當量）']),
    排放年度: fallbackEmissionYear(company),
    淨零目標年: netZeroText(company),
    減量目標: targetText(company),
    SBTi: formatSbti(company['SBTi 承諾']),
    dots: RADAR_FIELDS.map((field, i) =>
      i === RADAR_FIELDS.length - 1 && isUnrated(company) ? null : radarDot(company[field])
    ),
  }))
)

const FOCUS_BOTTOM_GAP = 16

const tableWrapRef = ref<HTMLDivElement | null>(null)

useTableScrollPadding(tableWrapRef)

watch(() => props.focusId, (id) => {
  const wrap = tableWrapRef.value
  const row = id ? wrap?.querySelector<HTMLElement>('tbody tr[aria-current="true"]') : null
  if (!wrap || !row) return
  const headHeight = wrap.querySelector('thead')?.offsetHeight ?? 0
  const rowTop = row.getBoundingClientRect().top - wrap.getBoundingClientRect().top + wrap.scrollTop
  const visibleHeight = wrap.clientHeight - headHeight
  wrap.scrollTop = rowTop - headHeight - (visibleHeight - row.offsetHeight) / 2
  const rowBottom = row.getBoundingClientRect().bottom + window.scrollY
  const top = Math.max(0, rowBottom + FOCUS_BOTTOM_GAP - window.innerHeight)
  if (Math.round(top) !== Math.round(window.scrollY)) window.scrollTo({ top })
}, { flush: 'post' })

const legendItems = [
  { dot: 'great', label: '超乎期待' },
  { dot: 'ok', label: '合乎標準' },
  { dot: 'warn', label: '有待加強' },
  { dot: 'bad', label: '遠低於期望' },
]
</script>

<template>
  <div class="score-table">
    <div v-if="showLegend" class="legend">
      <div v-for="item in legendItems" :key="item.dot" class="legend-item">
        <span class="dot" :class="`dot-${item.dot}`" />
        {{ item.label }}
      </div>
      <NuxtLink v-if="moreLink" :to="moreLink.to" class="legend-link">{{ moreLink.label }}</NuxtLink>
      <NuxtLink v-else to="/methodology" class="legend-link">了解分級標準 →</NuxtLink>
    </div>

    <div ref="tableWrapRef" class="table-wrap wide-scrollbar">
      <table class="tbl" :class="{ 'has-rank': showRank, 'tbl-hc': highContrast }">
        <thead>
          <tr>
            <th v-if="showRank" rowspan="2" class="col-sticky col-sticky-1 col-rank">#</th>
            <th
              rowspan="2"
              class="col-sticky col-sticky-last sortable"
              :class="[showRank ? 'col-sticky-2' : 'col-sticky-1', { active: sortKey === 'company' }]"
              :aria-sort="ariaSort('company')"
            >
              <button type="button" class="sort-btn" @click="setSort('company')">
                公司簡稱<span class="arrow">{{ arrow('company') }}</span>
              </button>
            </th>
            <th
              rowspan="2"
              class="sortable"
              :class="{ active: sortKey === 'industry' }"
              :aria-sort="ariaSort('industry')"
            >
              <button type="button" class="sort-btn" @click="setSort('industry')">
                產業分類<span class="arrow">{{ arrow('industry') }}</span>
              </button>
            </th>
            <th
              v-if="showHoldingShare"
              rowspan="2"
              class="r sortable"
              :class="{ active: sortKey === 'holding' }"
              :aria-sort="ariaSort('holding')"
            >
              <button type="button" class="sort-btn" @click="setSort('holding')">
                持股佔比<span class="arrow">{{ arrow('holding') }}</span>
              </button>
            </th>
            <th
              v-if="coalFirst"
              rowspan="2"
              class="r sortable"
              :class="{ active: sortKey === 'coal' }"
              :aria-sort="ariaSort('coal')"
            >
              <button type="button" class="sort-btn" @click="setSort('coal')">
                2025年<br>燃煤使用量<br>（公噸）<span class="arrow">{{ arrow('coal') || '↓' }}</span>
              </button>
            </th>
            <th
              rowspan="2"
              class="r sortable"
              :class="{ active: sortKey === 'emission' }"
              :aria-sort="ariaSort('emission')"
            >
              <button type="button" class="sort-btn" @click="setSort('emission')">
                2025年<br>溫室氣體<br>排放量<span class="arrow">{{ arrow('emission') || (coalFirst ? '' : '↓') }}</span>
              </button>
            </th>
            <th class="th-group gs" colspan="4">承諾</th>
            <th class="th-group gs" colspan="3">行動</th>
            <th class="th-group gs" colspan="2">透明度</th>
          </tr>
          <tr>
            <th class="c sortable gs" :class="{ active: sortKey === 'netZero' }" :aria-sort="ariaSort('netZero')">
              <button type="button" class="sort-btn" @click="setSort('netZero')">
                淨零<br>目標年<span class="arrow">{{ arrow('netZero') }}</span>
              </button>
            </th>
            <th class="c sortable" :class="{ active: sortKey === 'target2030' }" :aria-sort="ariaSort('target2030')">
              <button type="button" class="sort-btn" @click="setSort('target2030')">
                2030年<br>減量目標<span class="arrow">{{ arrow('target2030') }}</span>
              </button>
            </th>
            <th class="c sortable" :class="{ active: sortKey === 'sbti' }" :aria-sort="ariaSort('sbti')">
              <button type="button" class="sort-btn" @click="setSort('sbti')">
                SBTi<br>承諾<span class="arrow">{{ arrow('sbti') }}</span>
              </button>
            </th>
            <th class="c sortable" :class="{ active: sortKey === 'd0' }" :aria-sort="ariaSort('d0')">
              <button type="button" class="sort-btn" @click="setSort('d0')">
                2030年<br>絕對減量<br>目標<span class="arrow">{{ arrow('d0') }}</span>
              </button>
            </th>
            <th class="c sortable gs" :class="{ active: sortKey === 'd4' }" :aria-sort="ariaSort('d4')">
              <button type="button" class="sort-btn" @click="setSort('d4')">
                近三年<br>（2022–2024）<br>能源密集度變化<span class="arrow">{{ arrow('d4') }}</span>
              </button>
            </th>
            <th class="c sortable" :class="{ active: sortKey === 'd2' }" :aria-sort="ariaSort('d2')">
              <button type="button" class="sort-btn" @click="setSort('d2')">
                2030年<br>能源效率<br>進步目標<span class="arrow">{{ arrow('d2') }}</span>
              </button>
            </th>
            <th class="c sortable" :class="{ active: sortKey === 'd1' }" :aria-sort="ariaSort('d1')">
              <button type="button" class="sort-btn" @click="setSort('d1')">
                2030年<br>再生能源<br>使用率目標<span class="arrow">{{ arrow('d1') }}</span>
              </button>
            </th>
            <th class="c sortable gs" :class="{ active: sortKey === 'd3' }" :aria-sort="ariaSort('d3')">
              <button type="button" class="sort-btn" @click="setSort('d3')">
                2024年<br>再生能源<br>使用率<span class="arrow">{{ arrow('d3') }}</span>
              </button>
            </th>
            <th class="c sortable" :class="{ active: sortKey === 'd5' }" :aria-sort="ariaSort('d5')">
              <button type="button" class="sort-btn" @click="setSort('d5')">
                範疇三<br>減量規劃<span class="arrow">{{ arrow('d5') }}</span>
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in tableRows"
            :key="row.公司"
            :aria-current="row.事業統編 === focusId ? 'true' : undefined"
          >
            <td v-if="showRank" class="td-rank col-sticky col-sticky-1 col-rank">
              {{ row.rank }}
            </td>
            <td class="col-sticky col-sticky-last" :class="showRank ? 'col-sticky-2' : 'col-sticky-1'">
              <NuxtLink class="td-company" :to="companyPath(row.事業統編)">
                {{ row.公司 }}
              </NuxtLink>
            </td>
            <td><span class="badge">{{ row.產業分類 }}</span></td>
            <td v-if="showHoldingShare" class="r td-num">{{ row.持股比率 }}</td>
            <td v-if="coalFirst" class="r">
              <span :class="row.有燃煤 ? 'td-num td-coal' : row.燃煤 === '—' ? 'td-muted' : 'td-num'">{{ row.燃煤 }}</span>
            </td>
            <td class="r td-num">
              {{ row.排放量 }}<span v-if="row.排放年度" class="td-year-note">（{{ row.排放年度 }} 年）</span>
            </td>
            <td class="c td-muted gs">{{ row.淨零目標年 }}</td>
            <td class="c td-muted">{{ row.減量目標 }}</td>
            <td class="c td-muted td-sbti">{{ row.SBTi }}</td>
            <td v-for="(dot, di) in row.dots" :key="di" class="c" :class="{ gs: di === 1 || di === 4 }">
              <span v-if="dot" class="dot" :class="`dot-${dot}`" />
              <span v-else class="dot-empty">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p class="table-note">
      <template v-if="hasNoReportRow">NA 表示企業無發行永續報告書，</template>— 表示該企業未揭露
    </p>

    <p v-if="tableRows.length === 0" class="empty-note">找不到符合條件的企業</p>
  </div>
</template>

<style scoped>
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
  font-size: 12px;
  color: var(--color-text-secondary);
}

.legend-link {
  margin-left: auto;
  font-size: 12px;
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

.dot-great { background: var(--color-status-great); }
.dot-ok { background: var(--color-status-ok); }
.dot-warn { background: var(--color-status-warn); }
.dot-bad { background: var(--color-status-bad); }

.dot-empty {
  color: var(--color-text-muted);
  font-size: 11px;
}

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
  font-size: 13px;
  min-width: 940px;
}

.tbl thead th {
  background: var(--color-bg-elevated);
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.07em;
  padding: 11px 8px;
  text-align: left;
  border-bottom: 1px solid var(--color-bg-border);
  white-space: nowrap;
  position: sticky;
  top: 0;
  z-index: 20;
}

.tbl thead tr:nth-child(2) th {
  top: 38px;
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
  font-size: 10px;
}

.tbl thead th.th-group {
  background: var(--color-bg-overlay) !important;
  color: var(--color-green-50) !important;
  font-size: 12px !important;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-align: center !important;
  border-bottom: 2px solid var(--color-green-400) !important;
  height: 38px;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
}

.tbl th.gs,
.tbl td.gs {
  border-left: 1px solid var(--color-group-divider);
}

.tbl tbody tr {
  transition: background 0.1s;
}

.tbl tbody td {
  padding: 11px 8px;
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
.tbl tbody tr:hover .td-rank,
.tbl tbody tr:hover .td-year-note,
.tbl tbody tr:hover .dot-empty {
  color: var(--color-text-primary);
}

.tbl tbody tr:hover .td-company {
  color: var(--color-link-hover);
}

.tbl tbody tr:hover .td-coal {
  color: var(--color-status-bad-on-hover);
}

.tbl tbody td.r { text-align: right; }
.tbl tbody td.c { text-align: center; }

.tbl tbody tr[aria-current='true'] td {
  box-shadow: inset 0 2px 0 var(--color-green-spring), inset 0 -2px 0 var(--color-green-spring);
}

.tbl tbody tr[aria-current='true'] td.gs {
  border-left: none;
  padding-left: 9px;
  box-shadow: inset 0 2px 0 var(--color-green-spring), inset 0 -2px 0 var(--color-green-spring), inset 1px 0 0 var(--color-group-divider);
}

.tbl tbody tr[aria-current='true'] .col-sticky-last::before {
  top: 2px;
  bottom: 2px;
}

.tbl tbody tr[aria-current='true'] td:first-child {
  box-shadow: inset 2px 0 0 var(--color-green-spring), inset 0 2px 0 var(--color-green-spring), inset 0 -2px 0 var(--color-green-spring);
}

.tbl tbody tr[aria-current='true'] td:last-child {
  box-shadow: inset -2px 0 0 var(--color-green-spring), inset 0 2px 0 var(--color-green-spring), inset 0 -2px 0 var(--color-green-spring);
}

/* ── 凍結左側欄位（手機橫向捲動時保持可見）───────────── */
.col-sticky {
  position: sticky;
  z-index: 6;
  background: var(--color-bg-base);
}

.tbl thead .col-sticky {
  z-index: 30;
  background: var(--color-bg-elevated);
}

.col-sticky-1 { left: 0; }
.col-sticky-2 { left: 44px; }

.col-rank {
  width: 44px;
  min-width: 44px;
}

.col-sticky-last {
  min-width: 96px;
}

.tbl tbody tr:hover .col-sticky {
  background: var(--color-bg-hover);
}

.col-sticky-last::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  width: 1px;
  background: var(--color-bg-border);
}

.td-rank {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 12px;
  color: var(--color-text-muted);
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
  font-family: 'IBM Plex Mono', monospace;
  font-size: 13.5px;
  color: var(--color-text-primary);
}

.td-muted {
  color: var(--color-text-muted);
  font-size: 13px;
}

/* 燃煤使用量有值即為「遠低於期望」（company-grade-map ≥1）→ 以警示色標示 */
.td-coal {
  color: var(--color-status-bad);
}

.td-sbti {
  font-size: 12px;
}

.td-year-note {
  margin-left: 4px;
  font-size: 11px;
  color: var(--color-text-muted);
}

.badge {
  display: inline-block;
  font-size: 12px;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 4px;
  background: var(--color-bg-overlay);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-bg-border);
  width: max-content;
  max-width: calc(10em + 18px);
  white-space: normal;
}

@media (max-width: 640px) {
  .td-company {
    display: inline-block;
    width: max-content;
    max-width: 5em;
    white-space: normal;
  }

  .badge {
    max-width: calc(5em + 18px);
  }
}

.table-note {
  font-size: 12px;
  color: var(--color-text-muted);
}

.empty-note {
  padding: 32px 0;
  text-align: center;
  font-size: 14px;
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
.tbl-hc .td-num:not(.td-coal),
.tbl-hc .td-muted,
.tbl-hc .td-sbti,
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
