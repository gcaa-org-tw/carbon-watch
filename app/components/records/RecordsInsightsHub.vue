<script setup lang="ts">
import type { CompanyData } from '~/types/company'
import type { AwardsData, InsightsTab, ProcurementData, RosterHistoryData } from '~/types/insights'
import type { CompanyRecordsSummary } from '~/types/records'

const props = defineProps<{
  tab: InsightsTab
  awards: AwardsData
  rosterHistory: RosterHistoryData
  procurement: ProcurementData
  summary: CompanyRecordsSummary[]
  companies: CompanyData[]
}>()

const TABS: Array<{ key: InsightsTab, label: string, to: string }> = [
  { key: 'awards', label: '永續與職安獎項', to: '/insights' },
  { key: 'roster', label: '排碳名單進出與用煤歸零', to: '/insights/roster-history' },
  { key: 'procurement', label: '政府公共採購', to: '/insights/procurement' },
]

const tabCounts = computed<Record<InsightsTab, number>>(() => ({
  awards: props.awards.meta['任一獲獎家數'],
  roster: props.rosterHistory.meta['退榜家數'],
  procurement: props.procurement.meta['有得標家數'],
}))
</script>

<template>
  <div class="ih">
    <header class="ih-head">
      <h1>延伸追蹤</h1>
      <p class="ih-sub">
        從正面獎項、排碳名單歷年進出與用煤歸零、以及政府公共採購得標紀錄三個切面，補充排碳大戶的氣候與勞動監督脈絡。完整資料口徑見
        <NuxtLink to="/data-source/#records-data-source" class="ih-link">資料來源與紀錄說明</NuxtLink>。
      </p>
    </header>

    <nav class="ih-tabs" aria-label="延伸追蹤分頁">
      <NuxtLink
        v-for="t in TABS"
        :key="t.key"
        :to="t.to"
        class="ih-tab"
        :class="{ on: tab === t.key }"
      >
        <span>{{ t.label }}</span>
        <span class="ih-cnt">{{ tabCounts[t.key] }}</span>
      </NuxtLink>
    </nav>

    <RecordsAwardsSection
      v-if="tab === 'awards'"
      :awards="awards"
      :summary="summary"
      :companies="companies"
    />
    <RecordsRosterHistorySection
      v-else-if="tab === 'roster'"
      :roster-history="rosterHistory"
    />
    <RecordsProcurementSection
      v-else
      :procurement="procurement"
      :summary="summary"
      :companies="companies"
    />
  </div>
</template>

<style scoped>
.ih {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
}

.ih-head h1 {
  font-size: 24px;
  font-weight: 700;
  line-height: 1.5;
  letter-spacing: -0.015em;
  color: var(--color-text-primary);
  margin: 0 0 8px;
}

.ih-sub {
  font-size: 13px;
  line-height: 1.7;
  color: var(--color-text-secondary);
  max-width: 52rem;
  margin: 0;
}

.ih-link {
  color: var(--color-green-mint);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.ih-link:hover {
  color: var(--color-link-hover);
}

.ih-tabs {
  display: flex;
  gap: 20px;
  border-bottom: 1px solid var(--color-bg-border);
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
}

.ih-tabs::-webkit-scrollbar {
  display: none;
}

.ih-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 0 12px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
  text-decoration: none;
  flex-shrink: 0;
  transition: color 0.15s;
}

.ih-tab:hover {
  color: var(--color-green-spring);
}

.ih-tab.on {
  color: var(--color-nav-active);
  font-weight: 700;
}

.ih-tab.on::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: var(--color-nav-active);
  border-radius: 1px;
}

.ih-cnt {
  padding: 1px 7px;
  border-radius: 9999px;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  background: var(--color-bg-overlay);
  color: var(--color-text-secondary);
}

.ih-tab.on .ih-cnt {
  color: var(--color-text-primary);
}
</style>
