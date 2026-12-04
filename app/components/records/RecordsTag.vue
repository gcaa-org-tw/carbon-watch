<script setup lang="ts">
defineProps<{
  kind?: string
}>()
</script>

<template>
  <span class="cat" :class="kind"><slot /></span>
</template>

<style scoped>
.cat {
  display: inline-block;
  font-size: 11px;
  font-weight: 500;
  line-height: 18px;
  padding: 0 6px;
  border-radius: 4px;
  color: var(--color-text-secondary);
  background: var(--color-bg-overlay);
  white-space: nowrap;
  vertical-align: middle;
}

.cat.env {
  color: var(--color-green-200);
}

.cat.lab {
  color: var(--color-heat-2);
}

.cat.jud {
  color: var(--color-heat-1);
}

.cat.pen {
  color: var(--color-text-secondary);
}

.cat.accd {
  color: var(--color-status-bad-on-hover);
}

.cat.ctr {
  color: var(--color-accent-red-light);
}
</style>
