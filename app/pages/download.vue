<script setup lang="ts">
import dates from '#records-data/dates.json'
import emissionChange from '~/assets/data/emission-change.json'
import fundPeriod from '~/assets/data/fund-period.json'

definePageMeta({
  layout: 'landing',
})

useSeoMeta({
  title: '資料下載',
  description: '下載排碳大戶觀測站的氣候績效、環境裁罰、勞動裁罰、工安與職災、司法案件與基金持股資料（CSV 與 XLSX）',
})

useHead({ htmlAttrs: { style: 'color-scheme: dark' }, bodyAttrs: { style: 'color-scheme: dark' } })
</script>

<template>
  <div class="rec-page">
    <RecordsDownloadList
      :dates="dates"
      :emission-year="emissionChange['年度']"
      :fund-period="fundPeriod"
    />
    <RecordsDataSourceNotes />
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
