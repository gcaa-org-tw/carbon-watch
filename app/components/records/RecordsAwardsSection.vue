<script setup lang="ts">
import type { CompanyData } from '~/types/company'
import type { AwardsData } from '~/types/insights'
import type { CompanyRecordsSummary } from '~/types/records'

const props = defineProps<{
  awards: AwardsData
  summary: CompanyRecordsSummary[]
  companies: CompanyData[]
}>()

interface AwardRow {
  ubn: string
  name: string
  industry: string
  tcsa: number
  gvm: number
  cw: number
  nat: number
  fourTotal: number
  latestFourYear: number | null
  pilotYears: number[]
  nosaYears: number[]
  envCount: number
  labCount: number
  oshPenaltyCount: number
  oshOwnCount: number
  oshContractorCount: number
  hasOshContrast: boolean
  hasMolAward: boolean
}

type SortKey = 'fourTotal' | 'tcsa' | 'gvm' | 'cw' | 'nat' | 'molCount' | 'oshOwnCount' | 'oshContractorCount' | 'envCount' | 'labCount' | 'name'

const search = ref('')
const selectedIndustry = ref('')
const onlyContrast = ref(false)
const onlyMolAward = ref(false)
const sortKey = ref<SortKey>('fourTotal')
const sortDir = ref<'asc' | 'desc'>('desc')

const companyByUbn = computed(() => {
  const map = new Map<string, CompanyData>()
  for (const c of props.companies) map.set(c['事業統編'], c)
  return map
})

const summaryTotals = computed(() => {
  const map = new Map<string, { env: number, lab: number, oshPen: number, oshOwn: number, oshCon: number }>()
  for (const s of props.summary) {
    let env = 0
    let lab = 0
    let oshPen = 0
    let oshOwn = 0
    let oshCon = 0
    for (const yr of Object.values(s['年度'])) {
      if (!yr) continue
      for (const v of Object.values(yr['環境裁罰'] ?? {})) env += v?.['件數'] ?? 0
      for (const v of Object.values(yr['勞動裁罰'] ?? {})) lab += v?.['件數'] ?? 0
      oshPen += yr['工安與職災']?.['職安法裁處'] ?? 0
      oshOwn += yr['工安與職災']?.['重大職災'] ?? 0
      oshCon += yr['工安與職災']?.['承攬商事故'] ?? 0
    }
    map.set(s['事業統編'], { env, lab, oshPen, oshOwn, oshCon })
  }
  return map
})

const allRows = computed<AwardRow[]>(() =>
  props.awards.companies.map((a) => {
    const c = companyByUbn.value.get(a['事業統編'])
    const t = summaryTotals.value.get(a['事業統編']) ?? { env: 0, lab: 0, oshPen: 0, oshOwn: 0, oshCon: 0 }
    return {
      ubn: a['事業統編'],
      name: c?.['公司'] ?? a['事業統編'],
      industry: c?.['產業分類'] ?? '',
      tcsa: a.TCSA,
      gvm: a['遠見'],
      cw: a['天下'],
      nat: a['國家永續'],
      fourTotal: a['四獎合計'],
      latestFourYear: a['最新四獎年'],
      pilotYears: a['領航企業年度'],
      nosaYears: a['國家職安獎年度'],
      envCount: t.env,
      labCount: t.lab,
      oshPenaltyCount: t.oshPen,
      oshOwnCount: t.oshOwn,
      oshContractorCount: t.oshCon,
      hasOshContrast: t.oshOwn + t.oshCon > 0,
      hasMolAward: a['領航企業年度'].length > 0 || a['國家職安獎年度'].length > 0,
    }
  }),
)

const industries = computed(() =>
  [...new Set(allRows.value.map(r => r.industry).filter(Boolean))].sort((a, b) => zhCollator.compare(a, b)),
)

const contrastCount = computed(() => allRows.value.filter(r => r.hasOshContrast).length)
const molCount = computed(() => allRows.value.filter(r => r.hasMolAward).length)

const filteredRows = computed(() => {
  const q = search.value.trim().toLowerCase()
  const list = allRows.value.filter((r) => {
    if (selectedIndustry.value && r.industry !== selectedIndustry.value) return false
    if (onlyContrast.value && !r.hasOshContrast) return false
    if (onlyMolAward.value && !r.hasMolAward) return false
    if (q && !`${r.name} ${r.ubn} ${r.industry}`.toLowerCase().includes(q)) return false
    return true
  })
  const dir = sortDir.value === 'asc' ? 1 : -1
  return list.sort((a, b) => {
    const key = sortKey.value
    if (key === 'name') return zhCollator.compare(a.name, b.name) * dir
    const val = (r: AwardRow): number => {
      if (key === 'molCount') return r.pilotYears.length + r.nosaYears.length
      return r[key]
    }
    return (val(a) - val(b)) * dir || b.fourTotal - a.fourTotal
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

const arrow = (key: SortKey) => (sortKey.value === key ? (sortDir.value === 'desc' ? '↓' : '↑') : '')
const formatYears = (years: number[]) => (years.length ? years.join('、') : '—')
</script>

<template>
  <div class="sec">
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">四大永續獎獲獎企業</div>
        <div class="kpi-val">{{ awards.meta['四大永續獎獲獎家數'] }}<span class="kpi-unit"> / {{ awards.meta['涵蓋企業數'] }} 家</span></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">勞動部職安衛兩獎</div>
        <div class="kpi-val">{{ molCount }}<span class="kpi-unit"> 家（領航 {{ awards.meta['領航企業家數'] }}／國職安 {{ awards.meta['國家職安獎家數'] }}）</span></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">獲獎且查有重大職災</div>
        <div class="kpi-val kpi-warn">{{ contrastCount }}<span class="kpi-unit"> 家（含承攬商事故，2018 年起）</span></div>
      </div>
    </div>

    <p class="sec-note">
      依《國家職業安全衛生獎參選及評審作業程序》第 2 條，參選當年度及前三年度內，所屬（含承攬人及再承攬人）勞動場所不得發生重大職災。下列裁罰與職災筆數取自本站 2016 年起（重大職災 2018 年起）公開紀錄；五星獎與金安獎因常掛於單一廠區或工程標案，暫不列入。
    </p>

    <div class="controls">
      <input
        v-model="search"
        type="search"
        placeholder="搜尋企業名稱或統編"
        class="ctrl-input"
        aria-label="搜尋獲獎企業"
      >
      <select v-model="selectedIndustry" class="ctrl-sel" aria-label="篩選產業別">
        <option value="">全部產業</option>
        <option v-for="ind in industries" :key="ind" :value="ind">{{ ind }}</option>
      </select>
      <label class="ctrl-chk">
        <input v-model="onlyContrast" type="checkbox">
        <span>僅看有重大職災反差</span>
      </label>
      <label class="ctrl-chk">
        <input v-model="onlyMolAward" type="checkbox">
        <span>僅看職安衛兩獎</span>
      </label>
    </div>

    <div class="tbl-wrap wide-scrollbar">
      <table class="tbl">
        <thead>
          <tr>
            <th class="text-left">
              <button type="button" class="sort-btn" @click="setSort('name')">企業 {{ arrow('name') }}</button>
            </th>
            <th class="text-left">產業別</th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('tcsa')">TCSA {{ arrow('tcsa') }}</button>
            </th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('gvm')">遠見 {{ arrow('gvm') }}</button>
            </th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('cw')">天下 {{ arrow('cw') }}</button>
            </th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('nat')">國家永續 {{ arrow('nat') }}</button>
            </th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('fourTotal')">四獎合計 {{ arrow('fourTotal') }}</button>
            </th>
            <th class="text-left">
              <button type="button" class="sort-btn" @click="setSort('molCount')">領航／國家職安獎 {{ arrow('molCount') }}</button>
            </th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('envCount')">環境裁罰 {{ arrow('envCount') }}</button>
            </th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('labCount')">勞動裁罰 {{ arrow('labCount') }}</button>
            </th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('oshOwnCount')">重大職災 {{ arrow('oshOwnCount') }}</button>
            </th>
            <th class="text-right">
              <button type="button" class="sort-btn" @click="setSort('oshContractorCount')">承攬商事故 {{ arrow('oshContractorCount') }}</button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!filteredRows.length">
            <td colspan="12" class="empty-cell">查無符合條件的企業</td>
          </tr>
          <tr v-for="r in filteredRows" :key="r.ubn">
            <td>
              <NuxtLink :to="companyRecordsPath(r.ubn, 'osh')" class="co-link">{{ r.name }}</NuxtLink>
            </td>
            <td class="td-muted">{{ r.industry }}</td>
            <td class="num">{{ r.tcsa || '—' }}</td>
            <td class="num">{{ r.gvm || '—' }}</td>
            <td class="num">{{ r.cw || '—' }}</td>
            <td class="num">{{ r.nat || '—' }}</td>
            <td class="num strong">{{ r.fourTotal || '—' }}</td>
            <td class="mol-cell">
              <div v-if="r.pilotYears.length" class="mol-line">領航：{{ formatYears(r.pilotYears) }}</div>
              <div v-if="r.nosaYears.length" class="mol-line">國職安：{{ formatYears(r.nosaYears) }}</div>
              <span v-if="!r.pilotYears.length && !r.nosaYears.length" class="td-muted">—</span>
            </td>
            <td class="num">{{ r.envCount || '—' }}</td>
            <td class="num">{{ r.labCount || '—' }}</td>
            <td class="num" :class="r.oshOwnCount > 0 ? 'bad-num' : ''">{{ r.oshOwnCount || '—' }}</td>
            <td class="num" :class="r.oshContractorCount > 0 ? 'warn-num' : ''">{{ r.oshContractorCount || '—' }}</td>
          </tr>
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

.kpi-warn {
  color: var(--color-status-warn);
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
  min-width: 210px;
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

.tbl tbody tr:hover td {
  background: var(--color-bg-hover);
}

.sort-btn {
  background: transparent;
  border: 0;
  color: inherit;
  cursor: pointer;
  padding: 0;
  font: inherit;
  white-space: nowrap;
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

.strong {
  font-weight: 700;
}

.bad-num {
  color: var(--color-status-bad-on-hover);
  font-weight: 600;
}

.warn-num {
  color: var(--color-status-warn);
  font-weight: 600;
}

.td-muted {
  color: var(--color-text-secondary);
}

.mol-cell {
  white-space: normal;
  min-width: 150px;
  font-size: 12px;
  line-height: 1.5;
}

.mol-line {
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
}
</style>
