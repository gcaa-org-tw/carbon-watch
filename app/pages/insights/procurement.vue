<script setup lang="ts">
import type { CompanyData } from '~/types/company'
import type { AwardsData, ProcurementData, RosterHistoryData } from '~/types/insights'
import type { CompanyRecordsSummary } from '~/types/records'

defineProps<{
  awards: AwardsData
  rosterHistory: RosterHistoryData
  procurement: ProcurementData
  summary: CompanyRecordsSummary[]
  companies: CompanyData[]
}>()
</script>

<template>
  <RecordsInsightsHub
    tab="procurement"
    :awards="awards"
    :roster-history="rosterHistory"
    :procurement="procurement"
    :summary="summary"
    :companies="companies"
  />
</template>
