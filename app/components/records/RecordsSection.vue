<script setup lang="ts">
defineProps<{
  title: string
  note?: string
}>()
</script>

<template>
  <div class="panel-sec">
    <h4>{{ title }}<small v-if="note || $slots.note"><slot name="note">{{ note }}</slot></small></h4>
    <slot />
  </div>
</template>

<style scoped>
.panel-sec {
  margin-top: 28px;
  min-width: 0;
}

.panel-sec > h4 {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  font-size: 14.5px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: 12px;
}

.panel-sec > h4 small {
  font-size: 13px;
  font-weight: 400;
  color: var(--color-text-muted);
}

@media (max-width: 640px) {
  .panel-sec {
    overflow-x: auto;
  }
}
</style>
