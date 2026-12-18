<script setup lang="ts">
import dates from '#records-data/dates.json'

definePageMeta({
  layout: 'landing',
})

useHead({ htmlAttrs: { style: 'color-scheme: dark' }, bodyAttrs: { style: 'color-scheme: dark' } })

useSeoMeta({
  title: '紀錄資料使用說明書',
  description: '排碳大戶觀測站裁罰、工安與司法案件之資料串接原則、關鍵名詞定義、法令選取原因與完整篩選法條清單',
})
</script>

<template>
  <div class="rec-guide-page">
    <RecordsGuidePage :dates="dates" />
  </div>
</template>

<style scoped>
.rec-guide-page {
  width: 100%;
  max-width: 90.25rem;
  margin: 0 auto;
  padding: 40px 64px 72px;
  color: var(--color-text-primary);
}

@media (max-width: 900px) {
  .rec-guide-page {
    padding: 32px 24px 48px;
  }
}
</style>
