<script setup lang="ts">
defineProps<{
  on?: boolean
  color?: string
  tip?: string
}>()
</script>

<template>
  <UButton
    class="chip"
    :class="{ on }"
    color="neutral"
    variant="ghost"
    :data-tip="tip || undefined"
  >
    <i v-if="color" :style="{ background: color }" />
    <slot />
  </UButton>
</template>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 10px;
  font-size: 12px;
  font-weight: 400;
  line-height: 1.5;
  color: var(--color-text-secondary);
  background: transparent;
  border: 1px solid var(--color-bg-border);
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s, border-color 0.15s, background 0.15s;
}

.chip:hover {
  color: var(--color-green-spring);
  border-color: var(--color-green-forest);
  background: transparent;
}

.chip.on {
  color: var(--color-green-200);
  border-color: var(--color-green-300);
  background: var(--color-bg-elevated);
}

.chip:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: 2px;
}

.chip i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
</style>
