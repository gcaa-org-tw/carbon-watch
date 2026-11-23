<script setup lang="ts">
import summary from '#records-data/summary.json'
import companyList from '~/assets/data/company-list.json'
import type { CompanyData } from '~/types/company'

definePageMeta({
  layout: 'landing',
  scrollToTop: (to, from) => to.matched[0] !== from.matched[0],
})

const companies = companyList as CompanyData[]

useSeoMeta({
  title: '裁罰、工安與司法案件',
  description: '排碳大戶企業 2016 年起的環境裁罰、勞動裁罰、工安與職災及司法案件件數與罰鍰',
})

useHead({ htmlAttrs: { style: 'color-scheme: dark' }, bodyAttrs: { style: 'color-scheme: dark' } })
</script>

<template>
  <div class="rec-page">
    <NuxtPage :summary="summary" :companies="companies" />
  </div>
</template>

<style scoped>
.rec-page {
  width: 100%;
  max-width: 90.25rem;
  margin: 0 auto;
  padding: 40px 64px 56px;
  color: var(--color-text-primary);
}

@media (max-width: 900px) {
  .rec-page {
    padding: 32px 24px 40px;
  }
}
</style>
