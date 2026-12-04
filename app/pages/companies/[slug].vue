<script setup lang="ts">
import type { CompanyData } from '~/types/company'
import companyList from '~/assets/data/company-list.json'

definePageMeta({
  layout: 'landing',
})

const route = useRoute()
const taxId = computed(() => route.params.slug as string)

// Load raw data
const companies = companyList as CompanyData[]
const company = companies.find(c => c.事業統編 === taxId.value)

// Handle 404
if (!company) {
  throw createError({
    statusCode: 404,
    statusMessage: '找不到該企業',
    message: `企業 ${taxId.value} 不存在`,
  })
}

// SEO
useSeoMeta({
  title: company.公司,
  description: `查看 ${company.公司} 的溫室氣體排放量、淨零目標與減量策略`
})
</script>

<template>
  <div class="mx-auto max-w-[90rem] px-6 pt-8 pb-10 min-[900px]:px-16 min-[900px]:pt-10 min-[900px]:pb-14">
    <CompanyOverviewSection
      :company="company"
      :all-companies="companies"
    />
  </div>
</template>
