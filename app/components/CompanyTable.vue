<script setup lang="ts">
import type { CompanyData } from '~/types/company'

interface Props {
  rows: CompanyData[]
  isPro?: boolean
  showLegend?: boolean
  showRank?: boolean
  // 基金頁的倡議框架：在企業名稱／產業分類之後插入單一燃煤使用量欄，
  // 並預設以燃煤用量遞減排序（溫室氣體排放量為次要排序）。首頁與
  // /companies 不傳，維持無燃煤欄。
  coalFirst?: boolean
  showHoldingShare?: boolean
  moreLink?: { label: string, to: string }
  focusId?: string
  highContrast?: boolean
}

withDefaults(defineProps<Props>(), {
  isPro: false,
  highContrast: false,
  showLegend: true,
  showRank: false,
  coalFirst: false,
  showHoldingShare: false,
  moreLink: undefined,
  focusId: '',
})
</script>

<template>
  <!-- 易讀版：氣候績效檢核表（分組表頭 + 燈號），首頁與 /companies 共用 -->
  <ClimateScoreTable
    v-if="!isPro"
    :rows="rows"
    :show-rank="showRank"
    :show-legend="showLegend"
    :coal-first="coalFirst"
    :show-holding-share="showHoldingShare"
    :more-link="moreLink"
    :focus-id="focusId"
    :high-contrast="highContrast"
  />

  <ProCompanyTable
    v-else
    :rows="rows"
    :show-legend="showLegend"
    :more-link="moreLink"
    :coal-first="coalFirst"
    :show-holding-share="showHoldingShare"
    :high-contrast="highContrast"
  />
</template>
