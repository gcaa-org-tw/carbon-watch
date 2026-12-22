<script setup lang="ts">
import awardsJson from '~/assets/data/records-extras/awards.json'
import procurementJson from '~/assets/data/records-extras/procurement.json'
import type { AwardsData, ProcurementData } from '~/types/insights'

const props = defineProps<{ taxId: string }>()

const awardEntry = computed(() =>
  (awardsJson as AwardsData).companies.find(c => c['事業統編'] === props.taxId) ?? null,
)

const procEntry = computed(() =>
  (procurementJson as ProcurementData).companies.find(c => c['事業統編'] === props.taxId) ?? null,
)

const formatTwd = (val: number): string => {
  if (val >= 100_000_000) return `${(val / 100_000_000).toFixed(2)} 億元`
  if (val >= 10_000) return `${Math.round(val / 10_000).toLocaleString('en-US')} 萬元`
  return `${Math.round(val).toLocaleString('en-US')} 元`
}
</script>

<template>
  <section v-if="awardEntry || procEntry" class="rch">
    <NuxtLink v-if="awardEntry" to="/insights" class="rch-card">
      <div class="rch-label">永續與職安衛獎項</div>
      <div class="rch-val">
        <span v-if="awardEntry['四獎合計'] > 0">四大永續獎 {{ awardEntry['四獎合計'] }} 次</span>
        <span v-if="awardEntry['領航企業年度'].length">領航 {{ awardEntry['領航企業年度'].length }} 次</span>
        <span v-if="awardEntry['國家職安獎年度'].length">國職安 {{ awardEntry['國家職安獎年度'].length }} 次</span>
      </div>
    </NuxtLink>
    <NuxtLink v-if="procEntry" to="/insights/procurement" class="rch-card">
      <div class="rch-label">政府公共採購（2022–2026）</div>
      <div class="rch-val">
        <span>{{ procEntry['得標件數'].toLocaleString('en-US') }} 件得標</span>
        <span>{{ formatTwd(procEntry['得標總金額']) }}</span>
      </div>
    </NuxtLink>
  </section>
</template>

<style scoped>
.rch {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
  margin-top: 20px;
}

.rch-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 16px;
  border-radius: 10px;
  background: var(--color-bg-surface);
  border: 1px solid var(--color-bg-border);
  text-decoration: none;
  transition: border-color 0.15s, background-color 0.15s;
}

.rch-card:hover {
  border-color: var(--color-green-300);
  background: var(--color-bg-elevated);
}

.rch-label {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.rch-val {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--color-green-mint);
}
</style>
