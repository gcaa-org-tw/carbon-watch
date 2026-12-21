<script setup lang="ts">
defineProps<{
  items: { label: string, value: string | number, unit: string }[]
}>()
</script>

<template>
  <div class="sum">
    <div v-for="item in items" :key="item.label">
      <div class="k">
        {{ item.label }}
      </div>
      <div class="v">
        {{ item.value }}<small v-if="item.unit">{{ item.unit }}</small>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sum {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
  margin: 4px 0 8px;
}

.sum > div {
  min-width: 0;
  background: var(--color-bg-elevated);
  border-radius: 8px;
  padding: 12px 16px;
}

.k {
  font-size: 12px;
  color: var(--color-text-muted);
}

.v {
  font-family: 'IBM Plex Mono', 'Cascadia Code', monospace;
  font-size: 22px;
  font-weight: 500;
  line-height: 1.3;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.v small {
  font-family: 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif;
  font-size: 12px;
  font-weight: 400;
  color: var(--color-text-secondary);
  margin-left: 4px;
}

@media (max-width: 640px) {
  .v {
    font-size: 20px;
  }
}
</style>
