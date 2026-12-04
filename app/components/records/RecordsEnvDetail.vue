<script setup lang="ts">
import type { EnvRecord } from '~/types/records'

const props = defineProps<{
  record: EnvRecord
}>()

const r = computed(() => props.record)
const ems = computed(() => r.value['管制事業編號'])
const siteId = computed(() => r.value['違規人管制編號'])
const link = computed(() => `https://thaubing.gcaa.org.tw/${ems.value ? `facility/${encodeURIComponent(ems.value)}` : ''}`)
const showFacility = computed(() => !r.value['違規人名稱'] || Boolean(ems.value && ems.value !== siteId.value))
const petition = computed(() => (r.value['是否訴願訴訟'] === '是' ? `是${r.value['訴願訴訟結果'] ? `，${r.value['訴願訴訟結果']}` : ''}` : '否'))
const improve = computed(() => `${r.value['改善完妥與否'] || '-'}${r.value['限改日期'] ? `，限改日期 ${r.value['限改日期']}` : ''}`)
</script>

<template>
  <h3>{{ r['首項條文'] }}</h3>
  <div class="cnt-row">
    <div>
      <div class="k">
        罰鍰金額
      </div>
      <div class="v">
        {{ r['裁處金額'] ? `${formatCount(r['裁處金額'])} 元` : '未處罰鍰' }}
      </div>
    </div>
    <div>
      <div class="k">
        裁處時間
      </div>
      <div class="v">
        {{ r['裁處時間'] }}
      </div>
    </div>
  </div>
  <dl>
    <template v-if="r['違規人名稱']">
      <dt>違規人名稱</dt>
      <dd>{{ r['違規人名稱'] }}</dd>
    </template>
    <template v-if="r['違反地址']">
      <dt>違反地址</dt>
      <dd>{{ r['違反地址'] }}</dd>
    </template>
    <dt>裁處機關</dt>
    <dd>{{ r['裁處機關'] }}</dd>
    <dt>裁處書字號</dt>
    <dd>{{ r['裁處書字號'] }}</dd>
    <dt>違反時間</dt>
    <dd>{{ r['違反時間'] }}</dd>
    <dt>違反法令</dt>
    <dd>{{ r['違反法令'] }}</dd>
    <dt>污染類別</dt>
    <dd>{{ r['污染類別'] }}</dd>
    <dt>其他處罰方式</dt>
    <dd>{{ r['其他處罰方式'] }}</dd>
    <dt>改善完妥與否</dt>
    <dd>{{ improve }}</dd>
    <dt>是否訴願訴訟</dt>
    <dd>{{ petition }}</dd>
    <template v-if="r['陳述意見結果']">
      <dt>陳述意見結果</dt>
      <dd>{{ r['陳述意見結果'] }}</dd>
    </template>
    <template v-if="showFacility">
      <dt>事業名稱</dt>
      <dd>{{ r['事業名稱'] }}（{{ ems }}）</dd>
    </template>
  </dl>
  <div v-if="r['違反事實']" class="para">
    <b>違反事實</b><br>{{ r['違反事實'] }}
  </div>
  <div v-if="r['主旨']" class="para">
    <b>主旨</b><br>{{ r['主旨'] }}
  </div>
  <div v-if="r['裁處理由及法令']" class="para">
    <b>裁處理由及法令</b><br>{{ r['裁處理由及法令'] }}
  </div>
  <div class="acts">
    <ULink :to="link" target="_blank" rel="noopener" class="lnk" raw>
      完整歷年紀錄：透明足跡 ↗
    </ULink>
  </div>
  <p v-if="ems && siteId && ems !== siteId" class="muted">
    透明足跡依管制事業編號列出裁處紀錄，這筆在 {{ ems }} 的頁面，不在違規人管制編號 {{ siteId }} 的頁面。
  </p>
</template>
