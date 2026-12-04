<script setup lang="ts">
import dates from '#records-data/dates.json'
import reports from '#records-data/reports.json'
import companyList from '~/assets/data/company-list.json'
import type { CompanyData } from '~/types/company'
import type { CompanyRecords } from '~/types/records'

definePageMeta({
  layout: 'landing',
  key: route => String(route.params.slug),
  scrollToTop: (to, from) => to.name !== from.name || to.params.slug !== from.params.slug,
  validate: route => Boolean(COMPANY_RECORDS_TABS[String(route.params.tab ?? '')]) || { statusCode: 404, statusMessage: '找不到此頁面' },
})

const route = useRoute()
const taxId = String(route.params.slug)

const company = (companyList as CompanyData[]).find(c => c['事業統編'] === taxId)
if (!company) {
  throw createError({
    statusCode: 404,
    statusMessage: '找不到該企業',
    message: `企業 ${taxId} 不存在`,
  })
}

const companyName = company['公司']
const records = await (__MIRROR_BUILD__
  ? import('#records-data/bundles/index.json')
      .then((module: { default: Record<string, string> }) => import(`#records-data/bundles/${module.default[taxId]}.json`))
      .then((module: { default: Record<string, CompanyRecords> }) => module.default[taxId] ?? null)
  : import(`#records-data/companies/${taxId}.json`)
      .then((module: { default: CompanyRecords }) => module.default)
).catch(() => null)

const tab = computed(() => COMPANY_RECORDS_TABS[String(route.params.tab ?? '')] ?? 'env')

useHead({ htmlAttrs: { style: 'color-scheme: dark' }, bodyAttrs: { style: 'color-scheme: dark' } })

useSeoMeta({
  title: `${companyName} 紀錄`,
  description: `${companyName} 2016 年起的環境裁罰、勞動裁罰、工安與職災及司法案件紀錄`,
})
</script>

<template>
  <div class="rec-page">
    <RecordsCompany
      :company-name="companyName"
      :tax-id="taxId"
      :tab="tab"
      :records="records"
      :dates="dates"
      :reports="reports"
    />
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
