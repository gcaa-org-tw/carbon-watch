<script setup lang="ts">
import type { LabourRecord } from '~/types/records'

const props = defineProps<{
  record: LabourRecord
}>()

const r = computed(() => props.record)
const title = computed(() => labTitle(r.value))
const fine = computed(() => r.value['罰鍰金額'])
const summaries = computed(() => labSummaries(r.value))
</script>

<template>
  <h3>{{ title }}</h3>
  <div class="cnt-row">
    <div>
      <div class="k">
        罰鍰金額
      </div>
      <div class="v">
        {{ fine === null ? '未公開裁罰金額' : `${formatCount(fine)} 元` }}
      </div>
    </div>
    <div>
      <div class="k">
        處分日期
      </div>
      <div class="v">
        {{ r['處分日期'] }}
      </div>
    </div>
  </div>
  <dl>
    <dt>公告日期</dt>
    <dd>{{ r['公告日期'] }}</dd>
    <dt>主管機關</dt>
    <dd>{{ r['主管機關'] }}</dd>
    <dt>處分字號</dt>
    <dd>{{ r['處分字號'] }}</dd>
    <dt>違反法條</dt>
    <dd>{{ labLaw(r['違法法規法條']) }}</dd>
    <dt>事業單位名稱或負責人</dt>
    <dd>{{ r['事業單位名稱或負責人'] }}</dd>
    <template v-if="r['備註說明']">
      <dt>備註說明</dt>
      <dd>{{ r['備註說明'] }}</dd>
    </template>
  </dl>
  <div v-if="r['違反法規內容'] && r['違反法規內容'] !== title" class="para">
    <b>違反法規內容</b><br>{{ r['違反法規內容'] }}
  </div>
  <div v-if="summaries.length" class="para">
    <b>法條規定摘要</b>
    <div v-for="(s, i) in summaries" :key="i" class="sum-item">
      {{ s.article }}：{{ s.text }}
    </div>
  </div>
</template>

<style scoped>
.sum-item {
  margin-top: 8px;
}
</style>
