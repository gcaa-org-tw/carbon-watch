<script setup lang="ts">
import summary from '#records-data/summary.json'
import companyList from '~/assets/data/company-list.json'
import type { CompanyData } from '~/types/company'

definePageMeta({
  layout: 'landing',
  scrollToTop: (to, from) => to.name !== from.name,
})

const route = useRoute()

const currentTab = RECORDS_TABS.find(item => item.slug === (route.params.tab || ''))
if (!currentTab) {
  throw createError({
    statusCode: 404,
    message: '找不到此頁面',
  })
}
const tab = currentTab.key
const companies = companyList as CompanyData[]

useSeoMeta({
  title: '裁罰、工安與司法案件',
  description: '排碳大戶企業 2016 年起的環境裁罰、勞動裁罰、工安與職災及司法案件件數與罰鍰',
})
</script>

<template>
  <div class="rec-page">
    <RecordsSummaryTable :tab="tab" :summary="summary" :companies="companies" />
  </div>
</template>

<style scoped>
.rec-page {
  padding: 40px 64px 56px;
}

@media (max-width: 900px) {
  .rec-page {
    padding: 32px 24px 40px;
  }
}
</style>
