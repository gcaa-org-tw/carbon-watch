<script setup lang="ts">
import type { JudRecord } from '~/types/records'

const props = defineProps<{
  record: JudRecord
}>()

const r = computed(() => props.record)

const extras = computed(() => {
  const rec = r.value
  const rows: [string, string, string?][] = [
    ['責任歸屬', rec['責任歸屬'], JUD_LIABILITY_TIP],
    ['被害人身分', rec['被害人身分']],
    ['原處分類型', rec['原處分類型'], JUD_NATURE_TIP],
    ['原處分金額', rec['原處分金額']],
    ['法人罰金或法院維持的罰鍰', rec['法人罰金或法院維持的罰鍰']],
    ['個人刑度', rec['個人刑度']],
    ['承攬商罰金', rec['承攬商罰金']],
  ]
  return rows.filter(([, value]) => value && value !== '無')
})

const judgments = computed(() =>
  [...r.value['裁判書']].sort((a, b) => (a['裁判日'] < b['裁判日'] ? 1 : a['裁判日'] > b['裁判日'] ? -1 : 0)),
)
</script>

<template>
  <h3>{{ r['裁判案由'] }}</h3>
  <div class="cnt-row">
    <div>
      <div class="k">
        裁判書
      </div>
      <div class="v">
        {{ r['裁判書數'] }} 份
      </div>
    </div>
    <div>
      <div class="k">
        最新裁判日
      </div>
      <div class="v">
        {{ r['最新裁判日'] }}
      </div>
    </div>
  </div>
  <dl>
    <dt>案件識別碼</dt>
    <dd class="mono">
      {{ r['案件識別碼'] || r['編號'] }}
    </dd>
    <dt>案件類別</dt>
    <dd>{{ r['案件類別'] }}</dd>
    <template v-if="r['公司角色']">
      <dt>公司角色</dt>
      <dd>{{ r['公司角色'] }}</dd>
    </template>
    <dt>最高審級法院</dt>
    <dd>{{ r['最高審級法院'] }}</dd>
    <dt>起始裁判日</dt>
    <dd>{{ r['起始裁判日'] }}</dd>
    <dt class="tipd" :data-tip="JUD_RESULT_TIP" tabindex="0">
      裁判結果
    </dt>
    <dd>
      {{ r['最新裁判結果'] || '-' }}<template v-if="r['裁判結果分類']">
        <br><span class="muted small">結果分類：{{ r['裁判結果分類'] }}</span>
      </template>
    </dd>
    <template v-for="[label, value, tip] in extras" :key="label">
      <dt :class="{ tipd: tip }" :data-tip="tip" :tabindex="tip ? 0 : undefined">
        {{ label }}
      </dt>
      <dd>{{ value }}</dd>
    </template>
  </dl>
  <div v-if="r['案情摘要']" class="para">
    <b>案情摘要</b><br>{{ r['案情摘要'] }}
  </div>
  <div class="para">
    <b>裁判書（{{ r['裁判書數'] }}）</b>
    <div v-for="(j, i) in judgments" :key="i" class="jd">
      <span class="num">{{ j['裁判日'] }}</span>&#x3000;{{ j['法院'] }}&#x3000;<ULink
        :to="judJudgmentUrl(j['裁判書代號'])"
        target="_blank"
        rel="noopener"
        class="lnk"
        raw
      >全文 ↗</ULink><br>{{ j['裁判結果'] }}<template v-if="j['案情摘要']">
        <br><span class="muted small">{{ j['案情摘要'] }}</span>
      </template>
    </div>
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

.num {
  font-variant-numeric: tabular-nums;
}

.tipd {
  justify-self: start;
  text-decoration: \75nderline dotted;
  cursor: help;
}

.tipd:focus-visible {
  color: var(--color-text-primary);
  outline: 2px solid var(--color-green-mint);
  outline-offset: 2px;
  border-radius: 3px;
}

.jd {
  margin-top: 8px;
}
</style>
