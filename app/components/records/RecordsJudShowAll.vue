<script setup lang="ts">
const state = useCompanyRecordsState()

const ui = {
  base: 'rec-check-box',
  indicator: 'rec-check-indicator',
  label: 'rec-check-label',
}
</script>

<template>
  <span class="chk" :data-tip="JUD_SHOW_ALL_TIP">
    <UCheckbox
      v-model="state.filters.jud.showAll"
      label="也顯示公司為被害人或無關主要案情的案件"
      :ui="ui"
    />
  </span>
</template>

<style scoped>
.chk {
  display: inline-flex;
  align-items: center;
  height: 30px;
  white-space: nowrap;
  cursor: pointer;
}

.chk :deep(.rec-check-box) {
  --tw-ring-color: var(--color-text-muted);
}

.chk :deep(.rec-check-indicator) {
  background-color: var(--color-green-pure);
  color: var(--color-text-inverted);
}

.chk :deep(.rec-check-label) {
  font-size: 13.5px;
  font-weight: 400;
  color: var(--color-text-secondary);
}
</style>
