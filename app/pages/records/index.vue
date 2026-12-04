<script setup lang="ts">
import type { CompanyData } from '~/types/company'
import type { CompanyRecordsSummary } from '~/types/records'

defineProps<{
  summary: CompanyRecordsSummary[]
  companies: CompanyData[]
}>()
</script>

<template>
  <RecordsSummaryTable tab="all" :summary="summary" :companies="companies" />
</template>
