<script setup lang="ts">
import type { OshPenaltyRecord } from '~/types/records'

const props = defineProps<{
  record: OshPenaltyRecord
}>()

const r = computed(() => props.record)
const check = computed(() => r.value['資料來源'] === '職場重大災害檢查訊息')
const fine = computed(() => {
  const v = r.value['罰鍰金額']
  if (r.value['列於職場重大災害檢查'] && !v) return '有罰鍰，金額未公開'
  return v === null || v === undefined ? '未載明' : `${formatCount(v)} 元`
})
</script>

<template>
  <h3>
    {{ oshLaw(r) }}<template v-if="r['列於職場重大災害檢查']">
      &#x3000;<RecordsTag kind="accd">職場重大災害檢查</RecordsTag>
    </template>
  </h3>
  <div class="cnt-row">
    <div>
      <div class="k">
        處分日期
      </div>
      <div class="v">
        {{ r['日期'] }}
      </div>
    </div>
    <div v-if="!check">
      <div class="k">
        罰鍰金額
      </div>
      <div class="v">
        {{ fine }}
      </div>
    </div>
    <div v-if="r['災害發生日期']">
      <div class="k">
        災害發生日期
      </div>
      <div class="v">
        {{ r['災害發生日期'] }}
      </div>
    </div>
  </div>
  <dl>
    <template v-if="r['公告日期']">
      <dt>公告日期</dt>
      <dd>{{ r['公告日期'] }}</dd>
    </template>
    <dt>{{ check ? '縣市 / 單位別' : '主管機關' }}</dt>
    <dd>{{ r['主管機關'] }}</dd>
    <dt>處分字號</dt>
    <dd>{{ r['處分字號'] }}</dd>
    <dt>{{ check ? '違反法規法條' : '違法法規法條' }}</dt>
    <dd>{{ r['違法法規法條'] }}</dd>
    <template v-if="r['災害類型']">
      <dt>災害類型</dt>
      <dd>{{ r['災害類型'] }}</dd>
      <dt>災害發生地</dt>
      <dd>{{ r['災害發生地'] }}</dd>
    </template>
    <template v-if="r['工程名稱']">
      <dt>工程名稱</dt>
      <dd>{{ r['工程名稱'] }}</dd>
    </template>
    <dt>{{ check ? '事業單位名稱(負責人) / 自然人姓名' : '事業單位名稱或負責人' }}</dt>
    <dd>{{ r['事業單位名稱或負責人'] }}</dd>
    <template v-if="check">
      <dt>罰鍰</dt>
      <dd>有罰鍰，金額未公開</dd>
    </template>
  </dl>
  <div class="para">
    <b>{{ check ? '違法法規內容' : '違反法規內容' }}</b><br>{{ r['違反法規內容'] }}
  </div>
</template>

<style scoped>
h3 .cat {
  margin-left: 8px;
}
</style>
