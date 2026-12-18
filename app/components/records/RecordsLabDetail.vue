<script setup lang="ts">
import type { LabourRecord } from '~/types/records'

const props = defineProps<{
  record: LabourRecord
}>()

const r = computed(() => props.record)
const title = computed(() => labTitle(r.value))
const fine = computed(() => r.value['罰鍰金額'])
const lawGroups = computed(() => labLawGroups(r.value['違法法規法條']))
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
    <dd>
      <template v-if="lawGroups">
        <template v-for="(g, gi) in lawGroups" :key="g.law">
          <template v-if="gi">
            ；
          </template><template v-for="(c, ci) in g.clauses" :key="c.text">
            <template v-if="ci">
              、
            </template><ULink
              v-if="c.url"
              :to="c.url"
              target="_blank"
              rel="noopener noreferrer"
              class="lnk"
              raw
            >{{ ci ? c.text : `${g.law}${c.text}` }} ↗</ULink><template v-else>{{ ci ? c.text : `${g.law}${c.text}` }}</template>
          </template>
        </template>
      </template>
      <template v-else>
        {{ r['違法法規法條'] }}
      </template>
    </dd>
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
      <ULink
        v-if="s.url"
        :to="s.url"
        target="_blank"
        rel="noopener noreferrer"
        class="lnk"
        raw
      >{{ s.article }} ↗</ULink><template v-else>{{ s.article }}</template>：{{ s.text }}
    </div>
  </div>
</template>

<style scoped>
.sum-item {
  margin-top: 8px;
}
</style>
