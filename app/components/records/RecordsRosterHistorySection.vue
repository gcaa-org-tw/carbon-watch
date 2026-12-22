<script setup lang="ts">
import type { RosterHistoryData } from '~/types/insights'

const props = defineProps<{
  rosterHistory: RosterHistoryData
}>()

const reasonFilter = ref('')
const exitedSearch = ref('')
const coalSearch = ref('')

const maxYearlyCount = computed(() =>
  Math.max(1, ...props.rosterHistory.yearly.map(y => y['企業數'])),
)

const reasons = computed(() => Object.keys(props.rosterHistory.meta['退榜原因統計']))

const filteredExited = computed(() => {
  const q = exitedSearch.value.trim().toLowerCase()
  return props.rosterHistory.exited.filter((r) => {
    if (reasonFilter.value && r['退榜原因大類'] !== reasonFilter.value) return false
    if (q && !`${r['代表事業名稱']} ${r['事業統編']} ${r['細項判讀']} ${r['備註']}`.toLowerCase().includes(q)) return false
    return true
  })
})

const filteredCoalZero = computed(() => {
  const q = coalSearch.value.trim().toLowerCase()
  return props.rosterHistory.coalZero.filter((r) => {
    if (q && !`${r['公司名稱']} ${r['特定集團']} ${r['產業別']}`.toLowerCase().includes(q)) return false
    return true
  })
})

const coalYears = ['2022', '2023', '2024', '2025', '2026']
const fmtNum = (n: number) => (n > 0 ? Math.round(n).toLocaleString('en-US') : '0')
const isCoalCounter = (s: string) => s.includes('仍') || s.includes('燒煤')
const isCoalDrop = (s: string) => s.includes('退煤') || s.includes('減煤') || s.includes('歸零')
</script>

<template>
  <div class="sec">
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">104–113 年累計唯一統編</div>
        <div class="kpi-val">{{ rosterHistory.meta['累計唯一統編數'] }}<span class="kpi-unit"> 家（現行前台 {{ rosterHistory.meta['現行名單家數'] }} 家）</span></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">曾入榜但 114 年退出</div>
        <div class="kpi-val kpi-warn">{{ rosterHistory.meta['退榜家數'] }}<span class="kpi-unit"> 家（詳下表原因初判）</span></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">2025–2026 年用煤歸零</div>
        <div class="kpi-val">{{ rosterHistory.meta['用煤歸零家數'] }}<span class="kpi-unit"> / {{ rosterHistory.meta['實質用煤母體家數'] }} 家實質用煤企業</span></div>
      </div>
    </div>

    <div class="panel">
      <h2>104–113 年盤查家數變化與制度斷點</h2>
      <p class="sec-note">
        111 年（2022）環境部擴大納管第二批排放源，列管家數由 165 家驟增至 304 家。比較歷年趨勢時應留意此一制度斷點，避免將納管擴大誤讀為新增排碳大戶。
      </p>
      <div class="bars">
        <div v-for="y in rosterHistory.yearly" :key="y['民國年']" class="bar-row">
          <div class="bar-label">
            <span>{{ y['民國年'] }} 年（{{ y['西元年'] }}）</span>
            <span v-if="y['制度說明']" class="break-tag">擴大納管斷點</span>
          </div>
          <div class="bar-track">
            <div
              class="bar-fill"
              :class="{ 'bar-break': Boolean(y['制度說明']) }"
              :style="{ width: `${(y['企業數'] / maxYearlyCount) * 100}%` }"
            />
          </div>
          <div class="bar-num">
            <strong>{{ y['企業數'] }}</strong>
            <span class="bar-delta">+{{ y['新增家數'] }} / -{{ y['移出家數'] }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h2>退出排碳名單企業（{{ filteredExited.length }} / {{ rosterHistory.meta['退榜家數'] }} 家）</h2>
        <div class="controls">
          <input
            v-model="exitedSearch"
            type="search"
            placeholder="搜尋企業、統編或備註"
            class="ctrl-input"
            aria-label="搜尋退出名單企業"
          >
          <select v-model="reasonFilter" class="ctrl-sel" aria-label="篩選退榜原因">
            <option value="">全部原因</option>
            <option v-for="rs in reasons" :key="rs" :value="rs">{{ rs }}（{{ rosterHistory.meta['退榜原因統計'][rs] }}）</option>
          </select>
        </div>
      </div>
      <p class="sec-note">
        退榜不等同於減碳成功：47 家中有 19 家屬於併廠換統編（6）、分拆重組（4）、關廠／破產（6）或原本未達門檻（3）；交叉用煤資料亦顯示 2 家企業退榜後仍有申報大量用煤。
      </p>
      <div class="tbl-wrap wide-scrollbar">
        <table class="tbl">
          <thead>
            <tr>
              <th class="text-left">代表事業名稱</th>
              <th class="text-left">統編</th>
              <th class="text-left">在榜（民國）</th>
              <th class="text-right">峰值（噸）</th>
              <th class="text-right">末年（噸）</th>
              <th class="text-left">退榜原因大類</th>
              <th class="text-left">用煤交叉</th>
              <th class="text-left">佐證與備註</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!filteredExited.length">
              <td colspan="8" class="empty-cell">查無符合條件的企業</td>
            </tr>
            <tr v-for="r in filteredExited" :key="r['事業統編']">
              <td class="font-medium">{{ r['代表事業名稱'] }}</td>
              <td class="td-muted num-left">{{ r['事業統編'] }}</td>
              <td class="td-muted">{{ r['在榜起迄'] }}</td>
              <td class="num">{{ fmtNum(r['峰值排放']) }}</td>
              <td class="num">{{ fmtNum(r['末年排放']) }}</td>
              <td>{{ r['退榜原因大類'] }}</td>
              <td
                :class="isCoalCounter(r['用煤交叉']) ? 'bad-text' : isCoalDrop(r['用煤交叉']) ? 'ok-text' : 'td-muted'"
              >
                {{ r['用煤交叉'] }}
              </td>
              <td class="note-cell">{{ r['備註'] || r['細項判讀'] }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h2>全量用煤企業歸零追蹤（{{ filteredCoalZero.length }} / {{ rosterHistory.meta['用煤歸零家數'] }} 家）</h2>
        <input
          v-model="coalSearch"
          type="search"
          placeholder="搜尋公司名稱或產業別"
          class="ctrl-input"
          aria-label="搜尋用煤歸零企業"
        >
      </div>
      <div class="tbl-wrap wide-scrollbar">
        <table class="tbl">
          <thead>
            <tr>
              <th class="text-left">公司名稱</th>
              <th class="text-left">產業別</th>
              <th class="text-right">最後用煤年</th>
              <th class="text-right">2020–2024 峰值（噸）</th>
              <th v-for="yr in coalYears" :key="yr" class="text-right">{{ yr }}（噸）</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!filteredCoalZero.length">
              <td colspan="9" class="empty-cell">查無符合條件的企業</td>
            </tr>
            <tr v-for="r in filteredCoalZero" :key="r['公司名稱']">
              <td class="font-medium">{{ r['公司名稱'] }}</td>
              <td class="td-muted">{{ r['產業別'] }}</td>
              <td class="num">{{ r['最後用煤年'] }}</td>
              <td class="num">{{ fmtNum(r['峰值用煤量']) }}</td>
              <td v-for="yr in coalYears" :key="yr" class="num">{{ fmtNum(r['歷年用煤'][yr] ?? 0) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sec {
  display: flex;
  flex-direction: column;
  gap: 20px;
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

.panel {
  background: var(--color-bg-surface);
  border: 1px solid var(--color-bg-border);
  border-radius: 12px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.panel h2 {
  font-size: 16px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0;
}

.panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sec-note {
  font-size: 13px;
  line-height: 1.65;
  color: var(--color-text-secondary);
  margin: 0;
}

.bars {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bar-row {
  display: grid;
  grid-template-columns: 200px 1fr 125px;
  gap: 12px;
  align-items: center;
  font-size: 12px;
}

.bar-label {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.break-tag {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--color-bg-overlay);
  color: var(--color-status-warn);
}

.bar-track {
  height: 12px;
  border-radius: 9999px;
  background: var(--color-bg-elevated);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 9999px;
  background: var(--color-green-300);
}

.bar-break {
  background: var(--color-status-warn);
}

.bar-num {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-primary);
}

.bar-delta {
  color: var(--color-text-muted);
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.ctrl-input,
.ctrl-sel {
  background: var(--color-bg-base);
  border: 1px solid var(--color-bg-border);
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 13px;
  color: var(--color-text-primary);
}

.ctrl-input:focus-visible,
.ctrl-sel:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: 1px;
}

.tbl-wrap {
  border: 1px solid var(--color-bg-border);
  border-radius: 10px;
  overflow: auto;
  max-height: 460px;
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
  padding: 8px 10px;
  white-space: nowrap;
}

.tbl tbody td {
  padding: 7px 10px;
  border-top: 1px solid var(--color-bg-border);
  color: var(--color-text-primary);
  white-space: nowrap;
}

.tbl tbody tr:hover td {
  background: var(--color-bg-hover);
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.num-left {
  font-variant-numeric: tabular-nums;
}

.td-muted {
  color: var(--color-text-secondary);
}

.note-cell {
  white-space: normal;
  min-width: 220px;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.bad-text {
  color: var(--color-status-bad-on-hover);
  font-weight: 600;
}

.ok-text {
  color: var(--color-green-mint);
  font-weight: 600;
}

.empty-cell {
  text-align: center;
  padding: 24px 12px;
  color: var(--color-text-secondary);
}

@media (max-width: 768px) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }

  .bar-row {
    grid-template-columns: 1fr 110px;
  }

  .bar-track {
    grid-column: 1 / -1;
    order: 3;
  }

  .ctrl-input,
  .ctrl-sel {
    width: 100%;
  }
}
</style>
