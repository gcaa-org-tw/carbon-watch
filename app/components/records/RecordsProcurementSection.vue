<script setup lang="ts">
import type { CompanyData } from '~/types/company'
import type { ProcurementData, TenderSummary } from '~/types/insights'
import type { CompanyRecordsSummary } from '~/types/records'

const props = defineProps<{
  procurement: ProcurementData
  summary: CompanyRecordsSummary[]
  companies: CompanyData[]
}>()

interface ProcRow {
  ubn: string
  name: string
  industry: string
  count: number
  totalAmount: number
  missingAmount: number
  agencies: string[]
  tenders: TenderSummary[]
  recentViolations: number
  recentOsh: number
}

type SortKey = 'totalAmount' | 'count' | 'recentViolations' | 'recentOsh' | 'name'

const search = ref('')
const selectedIndustry = ref('')
const onlyWithViolations = ref(false)
const expanded = ref<Set<string>>(new Set())
const sortKey = ref<SortKey>('totalAmount')
const sortDir = ref<'asc' | 'desc'>('desc')

const companyByUbn = computed(() => {
  const map = new Map<string, CompanyData>()
  for (const c of props.companies) map.set(c['事業統編'], c)
  return map
})

const recentTotals = computed(() => {
  const map = new Map<string, { viol: number, osh: number }>()
  for (const s of props.summary) {
    let viol = 0
    let osh = 0
    for (const [yrKey, yr] of Object.entries(s['年度'])) {
      const y = Number(yrKey)
      if (y < 2022 || !yr) continue
      for (const v of Object.values(yr['環境裁罰'] ?? {})) viol += v?.['件數'] ?? 0
      for (const v of Object.values(yr['勞動裁罰'] ?? {})) viol += v?.['件數'] ?? 0
      osh += (yr['工安與職災']?.['重大職災'] ?? 0) + (yr['工安與職災']?.['承攬商事故'] ?? 0)
    }
    map.set(s['事業統編'], { viol, osh })
  }
  return map
})

const allRows = computed<ProcRow[]>(() =>
  props.procurement.companies.map((p) => {
    const c = companyByUbn.value.get(p['事業統編'])
    const rt = recentTotals.value.get(p['事業統編']) ?? { viol: 0, osh: 0 }
    return {
      ubn: p['事業統編'],
      name: c?.['公司'] ?? p['事業統編'],
      industry: c?.['產業分類'] ?? '',
      count: p['得標件數'],
      totalAmount: p['得標總金額'],
      missingAmount: p['缺金額件數'],
      agencies: p['主要機關'],
      tenders: p['代表標案'],
      recentViolations: rt.viol,
      recentOsh: rt.osh,
    }
  }),
)

const industries = computed(() =>
  [...new Set(allRows.value.map(r => r.industry).filter(Boolean))].sort((a, b) => zhCollator.compare(a, b)),
)

const filteredRows = computed(() => {
  const q = search.value.trim().toLowerCase()
  const list = allRows.value.filter((r) => {
    if (selectedIndustry.value && r.industry !== selectedIndustry.value) return false
    if (onlyWithViolations.value && r.recentViolations + r.recentOsh === 0) return false
    if (q && !`${r.name} ${r.ubn} ${r.industry} ${r.agencies.join(' ')}`.toLowerCase().includes(q)) return false
    return true
  })
  const dir = sortDir.value === 'asc' ? 1 : -1
  return list.sort((a, b) => {
    if (sortKey.value === 'name') return zhCollator.compare(a.name, b.name) * dir
    return (a[sortKey.value] - b[sortKey.value]) * dir || b.totalAmount - a.totalAmount
  })
})

const setSort = (key: SortKey) => {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'desc' ? 'asc' : 'desc'
    return
  }
  sortKey.value = key
  sortDir.value = key === 'name' ? 'asc' : 'desc'
}

const toggleExpand = (ubn: string) => {
  const next = new Set(expanded.value)
  if (next.has(ubn)) next.delete(ubn)
  else next.add(ubn)
  expanded.value = next
}

const arrow = (key: SortKey) => (sortKey.value === key ? (sortDir.value === 'desc' ? '↓' : '↑') : '')
const formatTwd = (val: number | null): string => {
  if (val === null) return '未公開'
  if (val >= 100_000_000) return `${(val / 100_000_000).toFixed(2)} 億元`
  if (val >= 10_000) return `${Math.round(val / 10_000).toLocaleString('en-US')} 萬元`
  return `${Math.round(val).toLocaleString('en-US')} 元`
}
</script>

<template>
  <div class="sec">
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">有得標紀錄企業（{{ procurement.meta['期間'] }}）</div>
        <div class="kpi-val">{{ procurement.meta['有得標家數'] }}<span class="kpi-unit"> 家</span></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">累計得標決標件數</div>
        <div class="kpi-val">{{ procurement.meta['總件數'].toLocaleString('en-US') }}<span class="kpi-unit"> 件</span></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">累計公開決標總金額</div>
        <div class="kpi-val">{{ formatTwd(procurement.meta['總金額']) }}</div>
      </div>
    </div>

    <p class="sec-note">
      來源為 OpenFun 政府採購公告 API（僅計「決標公告」且該統編實際列於得標廠商之案件，排除更正決標與定期彙送避免重複）。點擊任一企業列可展開前五筆金額最大之代表標案與政府電子採購網原始連結。
    </p>

    <div class="controls">
      <input
        v-model="search"
        type="search"
        placeholder="搜尋企業、統編或招標機關"
        class="ctrl-input"
        aria-label="搜尋得標企業"
      >
      <select v-model="selectedIndustry" class="ctrl-sel" aria-label="篩選產業別">
        <option value="">全部產業</option>
        <option v-for="ind in industries" :key="ind" :value="ind">{{ ind }}</option>
      </select>
      <label class="ctrl-chk">
        <input v-model="onlyWithViolations" type="checkbox">
        <span>僅看同期有裁罰或重大職災</span>
      </label>
    </div>

    <div class="tbl-wrap wide-scrollbar">
      <table class="tbl">
        <thead>
          <tr>
            <th class="text-left">
              <button type="button" class="sort-btn" @click="setSort('name')">企業（點擊展開標案） {{ arrow('name') }}</button>
            </th>
            <th class="text-left">產業別</th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('count')">得標件數 {{ arrow('count') }}</button>
            </th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('totalAmount')">得標總金額 {{ arrow('totalAmount') }}</button>
            </th>
            <th class="text-left">主要招標機關</th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('recentViolations')">2022 起環勞裁罰 {{ arrow('recentViolations') }}</button>
            </th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('recentOsh')">2022 起重大職災 {{ arrow('recentOsh') }}</button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!filteredRows.length">
            <td colspan="7" class="empty-cell">查無符合條件的企業</td>
          </tr>
          <template v-for="r in filteredRows" :key="r.ubn">
            <tr class="parent-row" @click="toggleExpand(r.ubn)">
              <td>
                <span class="caret">{{ expanded.has(r.ubn) ? '▾' : '▸' }}</span>
                <NuxtLink :to="companyPath(r.ubn)" class="co-link" @click.stop>{{ r.name }}</NuxtLink>
              </td>
              <td class="td-muted">{{ r.industry }}</td>
              <td class="num">{{ r.count.toLocaleString('en-US') }}</td>
              <td class="num">
                {{ formatTwd(r.totalAmount) }}
                <span v-if="r.missingAmount > 0" class="miss-note">（{{ r.missingAmount }} 件未公開）</span>
              </td>
              <td class="agency-cell">{{ r.agencies.join('、') || '—' }}</td>
              <td class="num">{{ r.recentViolations || '—' }}</td>
              <td class="num" :class="r.recentOsh > 0 ? 'bad-num' : ''">{{ r.recentOsh || '—' }}</td>
            </tr>
            <tr v-if="expanded.has(r.ubn)" class="detail-row">
              <td colspan="7" class="detail-cell">
                <div class="tender-list">
                  <div v-for="(t, i) in r.tenders" :key="`${r.ubn}-${i}`" class="tender-item">
                    <span class="tender-date">{{ t['日期'] }}</span>
                    <span class="tender-unit">{{ t['機關'] }}</span>
                    <a
                      v-if="t['連結']"
                      :href="t['連結']"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="tender-link"
                    >{{ t['案名'] }}</a>
                    <span v-else class="tender-title">{{ t['案名'] }}</span>
                    <span class="tender-amt">{{ formatTwd(t['金額']) }}</span>
                  </div>
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.sec {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.kpi-card {
  background: var(--color-bg-surface);
  border: 1px solid var(--color-bg-border);
  border-radius: 10px;
  padding: 14px 16px;
}

.kpi-label {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.kpi-val {
  font-size: 24px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--color-green-mint);
  margin-top: 4px;
}

.kpi-unit {
  font-size: 12px;
  font-weight: 400;
  color: var(--color-text-secondary);
}

.sec-note {
  font-size: 13px;
  line-height: 1.65;
  color: var(--color-text-secondary);
  margin: 0;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
  align-items: center;
}

.ctrl-input,
.ctrl-sel {
  background: var(--color-bg-surface);
  border: 1px solid var(--color-bg-border);
  border-radius: 8px;
  padding: 7px 11px;
  font-size: 13px;
  color: var(--color-text-primary);
}

.ctrl-input {
  min-width: 220px;
}

.ctrl-input:focus-visible,
.ctrl-sel:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: 1px;
}

.ctrl-chk {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--color-text-secondary);
  cursor: pointer;
}

.ctrl-chk input {
  accent-color: var(--color-green-pure);
}

.tbl-wrap {
  border: 1px solid var(--color-bg-border);
  border-radius: 12px;
  overflow: auto;
  max-height: 680px;
}

.tbl {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13px;
}

.tbl thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background: var(--color-bg-border);
  color: var(--color-text-primary);
  font-weight: 500;
  padding: 9px 10px;
  white-space: nowrap;
}

.tbl tbody td {
  padding: 8px 10px;
  border-top: 1px solid var(--color-bg-border);
  color: var(--color-text-primary);
  white-space: nowrap;
}

.parent-row {
  cursor: pointer;
}

.parent-row:hover td {
  background: var(--color-bg-hover);
}

.caret {
  display: inline-block;
  width: 16px;
  color: var(--color-text-muted);
}

.sort-btn {
  background: transparent;
  border: 0;
  color: inherit;
  cursor: pointer;
  padding: 0;
  font: inherit;
}

.sort-btn:hover {
  color: var(--color-green-mint);
}

.co-link {
  color: var(--color-green-mint);
  font-weight: 500;
  text-decoration: none;
}

.co-link:hover {
  text-decoration: underline;
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.miss-note {
  font-size: 12px;
  color: var(--color-text-muted);
}

.bad-num {
  color: var(--color-status-bad-on-hover);
  font-weight: 600;
}

.td-muted {
  color: var(--color-text-secondary);
}

.agency-cell {
  white-space: normal;
  min-width: 220px;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.detail-row td {
  background: var(--color-bg-base);
  padding: 12px 16px;
  white-space: normal;
}

.tender-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tender-item {
  display: grid;
  grid-template-columns: 92px 180px 1fr 110px;
  gap: 10px;
  align-items: baseline;
  font-size: 12px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--color-bg-border);
}

.tender-item:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.tender-date {
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.tender-unit {
  color: var(--color-text-secondary);
}

.tender-link {
  color: var(--color-green-mint);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.tender-link:hover {
  color: var(--color-link-hover);
}

.tender-title {
  color: var(--color-text-primary);
}

.tender-amt {
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-primary);
}

.empty-cell {
  text-align: center;
  padding: 28px 12px;
  color: var(--color-text-secondary);
}

@media (max-width: 768px) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }

  .ctrl-input {
    width: 100%;
    min-width: 0;
  }

  .tender-item {
    grid-template-columns: 1fr;
    gap: 2px;
  }

  .tender-amt {
    text-align: left;
  }
}
</style>
