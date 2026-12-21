<script setup lang="ts">
import type { RecordsDates } from '~/types/records'

interface FundPeriod {
  年度: number
  季別: number
}

interface DownloadItem {
  key: string
  name: string
  dateText: string
  csvFile: string
  csvDownload: string
  csvLabel: string
  xlsxFile: string
  xlsxDownload: string
}

const props = defineProps<{
  dates: RecordsDates
  emissionYear: number
  fundPeriod: FundPeriod
}>()

const config = useRuntimeConfig()

function latestDate(values: Array<string | undefined>): string {
  const valid = values.filter((v): v is string => Boolean(v && v.trim()))
  if (valid.length === 0) return ''
  return [...valid].sort().at(-1) ?? ''
}

function downloadHref(file: string): string {
  const base = (config.app.baseURL || '/').replace(/\/?$/, '/')
  return `${base}downloads/${file}`
}

const items = computed<DownloadItem[]>(() => {
  const d = props.dates
  const envSynced = d['資料同步至'] || d['環境裁處']?.['擷取日期']
  const envLatest = d['環境裁處']?.['最新裁處日期']
  const envDate = envSynced
    ? (envLatest ? `資料更新至 ${envSynced}（最新裁處 ${envLatest}）` : `資料更新至 ${envSynced}`)
    : ''

  const labMax = d['資料同步至'] || latestDate([
    d['勞基法裁處']?.['擷取日期'],
    d['性工法裁處']?.['擷取日期'],
    d['職災保險法裁處']?.['擷取日期'],
  ])
  const oshMax = latestDate([
    d['職安法裁處']?.['擷取日期'],
    d['重大職災']?.['擷取日期'],
    d['重大職災網頁']?.['擷取日期'],
    d['職場重大災害檢查']?.['擷取日期'],
  ])
  const judDate = d['司法案件']?.['檢索至']

  const fundYear = props.fundPeriod['年度'] + 1911
  const fundQuarter = props.fundPeriod['季別']

  return [
    {
      key: 'easy',
      name: '氣候績效資料（簡易版）',
      dateText: `排放量至 ${props.emissionYear} 年；氣候指標至 2024 年`,
      csvFile: 'easy.csv',
      csvDownload: '氣候績效資料_簡易版.csv',
      csvLabel: '下載 CSV',
      xlsxFile: 'easy.xlsx',
      xlsxDownload: '氣候績效資料_簡易版.xlsx',
    },
    {
      key: 'pro',
      name: '氣候績效資料（專業版）',
      dateText: `排放量與燃煤至 ${props.emissionYear} 年；氣候指標至 2024 年`,
      csvFile: 'pro.csv',
      csvDownload: '氣候績效資料_專業版.csv',
      csvLabel: '下載 CSV',
      xlsxFile: 'pro.xlsx',
      xlsxDownload: '氣候績效資料_專業版.xlsx',
    },
    {
      key: 'env',
      name: '環境裁罰紀錄',
      dateText: envDate,
      csvFile: 'env.csv',
      csvDownload: '環境裁罰紀錄.csv',
      csvLabel: '下載 CSV',
      xlsxFile: 'env.xlsx',
      xlsxDownload: '環境裁罰紀錄.xlsx',
    },
    {
      key: 'lab',
      name: '勞動裁罰紀錄',
      dateText: labMax ? `資料更新至 ${labMax}` : '',
      csvFile: 'lab.csv',
      csvDownload: '勞動裁罰紀錄.csv',
      csvLabel: '下載 CSV',
      xlsxFile: 'lab.xlsx',
      xlsxDownload: '勞動裁罰紀錄.xlsx',
    },
    {
      key: 'osh',
      name: '工安與職災紀錄',
      dateText: oshMax ? `資料更新至 ${oshMax}` : '',
      csvFile: 'osh.zip',
      csvDownload: '工安與職災紀錄.zip',
      csvLabel: '下載 CSV（ZIP）',
      xlsxFile: 'osh.xlsx',
      xlsxDownload: '工安與職災紀錄.xlsx',
    },
    {
      key: 'jud',
      name: '司法案件清單（刑事判決）',
      dateText: judDate
        ? `不含行政訴訟，行政裁罰請見各裁罰紀錄；檢索至 ${judDate}`
        : '不含行政訴訟，行政裁罰請見各裁罰紀錄',
      csvFile: 'jud.csv',
      csvDownload: '司法案件清單.csv',
      csvLabel: '下載 CSV',
      xlsxFile: 'jud.xlsx',
      xlsxDownload: '司法案件清單.xlsx',
    },
    {
      key: 'funds',
      name: '基金持股對照',
      dateText: `${fundYear} 年第 ${fundQuarter} 季`,
      csvFile: 'funds.csv',
      csvDownload: '基金持股對照.csv',
      csvLabel: '下載 CSV',
      xlsxFile: 'funds.xlsx',
      xlsxDownload: '基金持股對照.xlsx',
    },
  ]
})
</script>

<template>
  <section class="dl-wrap">
    <h1>資料下載</h1>
    <p class="dl-intro">
      各資料集提供 CSV 與 XLSX 格式（欄位說明附於 XLSX 表頭附註），依
      <a
        href="https://creativecommons.org/licenses/by-nc/4.0/deed.zh-hant"
        target="_blank"
        rel="noopener noreferrer"
      >創用 CC 姓名標示─非商業性 4.0 國際</a>
      授權條款釋出。
    </p>

    <div class="detail-card dl-list">
      <div
        v-for="item in items"
        :key="item.key"
        class="dl-row"
      >
        <div class="dl-meta">
          <div class="dl-name">
            {{ item.name }}
          </div>
          <div
            v-if="item.dateText"
            class="dl-date"
          >
            {{ item.dateText }}
          </div>
        </div>
        <div class="dl-actions">
          <a
            :href="downloadHref(item.csvFile)"
            :download="item.csvDownload"
            class="dl-btn-link"
          >
            <UButton
              as="span"
              variant="outline"
              color="neutral"
              size="sm"
              class="dl-btn"
              icon="i-heroicons-arrow-down-tray"
              :label="item.csvLabel"
            />
          </a>
          <a
            :href="downloadHref(item.xlsxFile)"
            :download="item.xlsxDownload"
            class="dl-btn-link"
          >
            <UButton
              as="span"
              variant="outline"
              color="neutral"
              size="sm"
              class="dl-btn"
              icon="i-heroicons-arrow-down-tray"
              label="下載 XLSX"
            />
          </a>
        </div>
      </div>
    </div>

    <p class="dl-src-note">
      本網站收錄名單企業 2016 年起之現行公開紀錄；各來源機關、收錄範圍與更新頻率見「<NuxtLink :to="{ path: '/data-source', hash: '#records-data-source' }">資料來源</NuxtLink>」頁。
    </p>
  </section>
</template>

<style scoped>
.dl-wrap {
  max-width: 900px;
}

.dl-wrap h1 {
  font-size: 24px;
  font-weight: 700;
  color: var(--color-text-primary);
  letter-spacing: -0.015em;
  line-height: 1.5;
  margin-bottom: 12px;
}

.dl-intro {
  font-size: 14.5px;
  line-height: 1.85;
  color: var(--color-text-secondary);
  margin-bottom: 24px;
}

.dl-list {
  overflow: hidden;
}

.dl-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-bg-border);
}

.dl-row:last-child {
  border-bottom: 0;
}

.dl-meta {
  min-width: 0;
}

.dl-name {
  font-size: 15.5px;
  font-weight: 600;
  color: var(--color-text-primary);
  line-height: 1.5;
}

.dl-date {
  font-size: 13px;
  color: var(--color-text-muted);
  margin-top: 2px;
  line-height: 1.6;
}

.dl-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  flex-shrink: 0;
}

.dl-btn-link {
  display: inline-flex;
  text-decoration: none;
  border-radius: 6px;
}

.dl-btn-link :deep(.dl-btn) {
  color: var(--color-text-primary);
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-bg-border);
  box-shadow: none;
  transition: color 0.15s, border-color 0.15s, background-color 0.15s;
}

.dl-btn-link:hover :deep(.dl-btn),
.dl-btn-link:focus-visible :deep(.dl-btn) {
  color: var(--color-green-spring);
  border-color: var(--color-green-forest);
  background: var(--color-bg-hover);
}

.dl-btn-link:focus-visible {
  outline: 2px solid var(--color-green-200);
  outline-offset: 2px;
}

.dl-src-note {
  margin-top: 20px;
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--color-text-muted);
}

@media (max-width: 640px) {
  .dl-row {
    flex-direction: column;
    align-items: flex-start;
    padding: 14px 16px;
    gap: 12px;
  }

  .dl-actions {
    width: 100%;
  }
}
</style>
