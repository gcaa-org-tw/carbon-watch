<script setup lang="ts">
import type { CompanyData } from '~/types/company'
import type { CompanyRecordsSummary } from '~/types/records'

defineProps<{
  summary: CompanyRecordsSummary[]
  companies: CompanyData[]
}>()

const route = useRoute()

const currentTab = RECORDS_TABS.find(item => item.slug && item.slug === route.params.tab)
if (!currentTab) {
  throw createError({
    statusCode: 404,
    message: '找不到此頁面',
  })
}
const tab = currentTab.key
</script>

<template>
  <RecordsSummaryTable :tab="tab" :summary="summary" :companies="companies" />
</template>
