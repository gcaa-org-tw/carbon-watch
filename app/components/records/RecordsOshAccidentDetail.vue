<script setup lang="ts">
import type { InspectionReport, OshAccidentRecord } from '~/types/records'

const props = defineProps<{
  record: OshAccidentRecord
  report?: InspectionReport
}>()

const r = computed(() => props.record)
const reportLabel = computed(() => {
  const report = props.report
  if (!report) return ''
  return `${report['報告檔名']}（PDF${report['頁數'] ? `，${report['頁數']} 頁` : ''}）`
})
</script>

<template>
  <h3>{{ r['災害類型'] }}事故</h3>
  <div class="cnt-row">
    <div>
      <div class="k">
        罹災人數（數量）
      </div>
      <div class="v">
        {{ r['罹災人數（數量）'] }} 人
      </div>
    </div>
    <div>
      <div class="k">
        發生日期
      </div>
      <div class="v">
        {{ r['日期'] }}
      </div>
    </div>
  </div>
  <dl>
    <dt>事業單位</dt>
    <dd>
      {{ r['事業單位'] }}<template v-if="r['承攬商事故']">
        {{ ' ' }}<RecordsTag kind="ctr">承攬商</RecordsTag>
      </template><template v-if="r['事業單位統一編號']">
        <br><span class="mono muted">{{ r['事業單位統一編號'] }}</span>
      </template>
    </dd>
    <dt>業主</dt>
    <dd>
      {{ r['業主'] || '-' }}<template v-if="r['肇災場所']">
        <br><span class="muted small">事業單位與業主皆非本公司，惟場所（肇災處）載明本公司廠區，故歸類為承攬商事故（與本公司重大職災分開列計）</span>
      </template><template v-if="r['業主統一編號']">
        <br><span class="mono muted">{{ r['業主統一編號'] }}</span>
      </template>
    </dd>
    <dt>行業別</dt>
    <dd>{{ r['行業別'] }}</dd>
    <template v-if="r['工程名稱']">
      <dt>工程名稱</dt>
      <dd>{{ r['工程名稱'] }}</dd>
    </template>
    <dt>縣市</dt>
    <dd>{{ r['縣市'] }}</dd>
    <template v-if="r['地址']">
      <dt>地址</dt>
      <dd>{{ r['地址'] }}</dd>
    </template>
    <dt>勞動檢查機構</dt>
    <dd>{{ r['勞動檢查機構'] }}</dd>
    <template v-if="r['停工日期']">
      <dt>停工日期</dt>
      <dd>{{ r['停工日期'] }}</dd>
    </template>
    <template v-if="r['復工日期']">
      <dt>復工日期</dt>
      <dd>{{ r['復工日期'] }}</dd>
    </template>
    <template v-if="report?.['報告檔名']">
      <dt>檢查報告</dt>
      <dd>
        <ULink
          v-if="report['報告連結']"
          :to="report['報告連結']"
          target="_blank"
          rel="noopener"
          class="lnk"
          raw
        >
          {{ reportLabel }} ↗
        </ULink>
        <template v-else>
          {{ report['報告檔名'] }}
        </template>
      </dd>
    </template>
  </dl>
  <div class="para">
    <b>場所（肇災處）</b><br>{{ r['場所（肇災處）'] || '-' }}
  </div>
</template>

<style scoped>
.mono {
  font-family: 'IBM Plex Mono', 'Cascadia Code', monospace;
  font-size: 12px;
}

.muted {
  color: var(--color-text-muted);
}

.small {
  font-size: 12px;
}
</style>
