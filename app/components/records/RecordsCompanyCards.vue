<script setup lang="ts">
import type { CompanyRecordRows, JudCategory, JudRecord, RecordsKind } from '~/types/records'

const props = defineProps<{
  taxId: string
  tab: RecordsKind
  rows: CompanyRecordRows
}>()

interface Card {
  kind: RecordsKind
  label: string
  count: number
  sub: string
}

const state = useCompanyRecordsState()

const sumFine = (fines: (number | null)[]) => fines.reduce<number>((sum, fine) => sum + (fine ?? 0), 0)

const hasFilters = (kind: RecordsKind) => {
  const filters = state.value.filters[kind]
  return Boolean(filters.q) || Object.values(filters).some(value => Array.isArray(value) && value.length > 0)
}

const judCounted = (rows: JudRecord[], category: JudCategory) =>
  rows.filter(r => r['計入統計'] && r['案件類別'] === category).length

const oshSub = (count: number, none: string) => {
  const rows = props.rows.osh
  const penalties = rows.filter(r => r['紀錄類型'] === '職安法裁處')
  const checks = penalties.filter(r => r['列於職場重大災害檢查'])
  const accidents = rows.filter(r => r['紀錄類型'] === '重大職災' && !r['承攬商事故'])
  const contractor = rows.filter(r => r['紀錄類型'] === '重大職災' && r['承攬商事故'])
  if (!count && !contractor.length) return none
  return `職安法裁處 ${penalties.length} 次`
    + (checks.length ? `（職場重大災害檢查 ${checks.length} 次）` : '')
    + `、重大職災 ${accidents.length} 件`
    + (contractor.length ? `；另分開列計承攬商事故 ${contractor.length} 件` : '')
}

const judSub = (count: number, none: string) => {
  const rows = props.rows.jud
  if (count) return `環境刑事 ${judCounted(rows, '環境刑事')} 件、勞動刑事 ${judCounted(rows, '勞動刑事')} 件、誠信法遵刑事 ${judCounted(rows, '誠信法遵刑事')} 件`
  return rows.length ? `不計入公司為被害人或無關主要案情的案件 ${rows.length} 件` : none
}

const labSub = () => {
  const fines = props.rows.lab.map(r => r['罰鍰金額'])
  const missing = fines.filter(fine => fine === null).length
  if (missing === fines.length) return `罰鍰未公開（${missing} 筆）`
  return `罰鍰合計 ${formatMoney(sumFine(fines))} 元${missing ? `（含 ${missing} 筆未公開金額）` : ''}`
}

const cardSub = (kind: RecordsKind, count: number) => {
  const none = hasFilters(kind) ? '目前條件下沒有紀錄' : '此期間無紀錄'
  if (kind === 'osh') return oshSub(count, none)
  if (kind === 'jud') return judSub(count, none)
  if (!count) return none
  if (kind === 'lab') return labSub()
  return `罰鍰合計 ${formatMoney(sumFine(props.rows.env.map(r => r['裁處金額'])))} 元`
}

const cardCount = (kind: RecordsKind) => {
  if (kind === 'jud') return props.rows.jud.filter(r => r['計入統計']).length
  if (kind === 'osh') return props.rows.osh.filter(r => !(r['紀錄類型'] === '重大職災' && r['承攬商事故'])).length
  return props.rows[kind].length
}

const cards = computed<Card[]>(() =>
  RECORDS_KINDS.map((kind) => {
    const count = cardCount(kind)
    return {
      kind,
      label: RECORDS_TABS.find(item => item.key === kind)!.label,
      count,
      sub: cardSub(kind, count),
    }
  }),
)
</script>

<template>
  <nav class="rcc" aria-label="紀錄類別">
    <NuxtLink
      v-for="card in cards"
      :key="card.kind"
      :to="companyRecordsPath(taxId, card.kind)"
      class="rcc-card detail-card"
      :class="{ on: card.kind === tab }"
      :aria-current="card.kind === tab ? 'page' : undefined"
    >
      <span class="rcc-label">{{ card.label }}</span>
      <span class="rcc-value">{{ card.count }}<small>{{ RECORDS_UNITS[card.kind] }}</small></span>
      <span class="rcc-sub">{{ card.sub }}</span>
    </NuxtLink>
  </nav>
</template>

<style scoped>
.rcc {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  scroll-margin-top: 112px;
}

.rcc-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px 18px;
  transition: border-color 0.15s;
}

.rcc-card:hover {
  border-color: var(--color-green-forest);
}

.rcc-card:focus-visible {
  outline: 2px solid var(--color-green-200);
  outline-offset: 2px;
}

.rcc-card.on {
  border-color: var(--color-green-300);
}

.rcc-card.on::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -7px;
  width: 12px;
  height: 12px;
  box-sizing: content-box;
  background: var(--color-bg-surface);
  border-right: 1px solid var(--color-green-300);
  border-bottom: 1px solid var(--color-green-300);
  transform: translateX(-50%) rotate(45deg);
}

.rcc-label {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.rcc-card.on .rcc-label {
  color: var(--color-green-200);
}

.rcc-value {
  font-family: 'IBM Plex Mono', 'Cascadia Code', monospace;
  font-size: 28px;
  font-weight: 500;
  line-height: 1.25;
  color: var(--color-text-primary);
}

.rcc-value small {
  font-family: 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif;
  font-size: 13px;
  font-weight: 400;
  color: var(--color-text-secondary);
  margin-left: 4px;
}

.rcc-sub {
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-text-muted);
}

@media (max-width: 960px) {
  .rcc {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .rcc-value {
    font-size: 24px;
  }
}

@media (max-width: 560px) {
  .rcc {
    grid-template-columns: 1fr;
  }
}
</style>
