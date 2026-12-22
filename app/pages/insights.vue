<script setup lang="ts">
import awardsJson from '~/assets/data/records-extras/awards.json'
import rosterHistoryJson from '~/assets/data/records-extras/roster-history.json'
import procurementJson from '~/assets/data/records-extras/procurement.json'
import summaryJson from '#records-data/summary.json'
import companyList from '~/assets/data/company-list.json'
import type { CompanyData } from '~/types/company'
import type { AwardsData, ProcurementData, RosterHistoryData } from '~/types/insights'

definePageMeta({
  layout: 'landing',
  scrollToTop: (to, from) => to.matched[0] !== from.matched[0],
})

const awards = awardsJson as AwardsData
const rosterHistory = rosterHistoryJson as RosterHistoryData
const procurement = procurementJson as ProcurementData
const companies = companyList as CompanyData[]

useSeoMeta({
  title: '延伸追蹤',
  description: '排碳大戶永續與職安衛獎項反差對照、排碳名單歷年進出與用煤歸零追蹤、政府公共採購得標紀錄',
})

useHead({ htmlAttrs: { style: 'color-scheme: dark' }, bodyAttrs: { style: 'color-scheme: dark' } })
</script>

<template>
  <div class="ins-page">
    <NuxtPage
      :awards="awards"
      :roster-history="rosterHistory"
      :procurement="procurement"
      :summary="summaryJson"
      :companies="companies"
    />
  </div>
</template>

<style scoped>
.ins-page {
  width: 100%;
  max-width: 90.25rem;
  margin: 0 auto;
  padding: 40px 64px 56px;
  color: var(--color-text-primary);
}

@media (max-width: 900px) {
  .ins-page {
    padding: 32px 24px 40px;
  }
}
</style>
