<script setup lang="ts">
const state = useCompanyRecordsState()
</script>

<template>
  <label class="chk" :data-tip="JUD_SHOW_ALL_TIP">
    <input
      v-model="state.filters.jud.showAll"
      type="checkbox"
      role="checkbox"
      :aria-checked="state.filters.jud.showAll"
    > 也顯示公司為被害人或無關主要案情的案件
  </label>
</template>

<style scoped>
.chk {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 30px;
  font-size: 13px;
  color: var(--color-text-secondary);
  cursor: pointer;
  white-space: nowrap;
}

.chk input {
  width: 15px;
  height: 15px;
  margin: 0;
  accent-color: var(--color-green-pure);
  cursor: pointer;
}

.chk input:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: 2px;
}
</style>
