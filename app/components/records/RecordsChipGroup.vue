<script setup lang="ts">
const props = defineProps<{
  label: string
  tip?: string
  chips: { key: string, label: string, on: boolean, tip?: string, color?: string }[]
}>()

defineEmits<{ toggle: [key: string] }>()

const root = ref<HTMLElement | null>(null)

defineExpose({ focus: (key: string) => focusRecordsControl(root.value, '.chip', props.chips.findIndex(c => c.key === key)) })
</script>

<template>
  <div ref="root" class="fg">
    <span
      class="flabel"
      :class="{ tipd: tip }"
      :data-tip="tip || undefined"
      :tabindex="tip ? 0 : undefined"
    >{{ label }}</span>
    <div class="chips">
      <RecordsChip
        v-for="chip in chips"
        :key="chip.key"
        :on="chip.on"
        :tip="chip.tip"
        :color="chip.color"
        @click="$emit('toggle', chip.key)"
      >
        {{ chip.label }}
      </RecordsChip>
    </div>
  </div>
</template>

<style scoped>
.fg {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.flabel {
  align-self: flex-start;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.flabel.tipd {
  cursor: help;
}

.flabel:focus-visible {
  color: var(--color-text-primary);
  outline: 2px solid var(--color-green-mint);
  outline-offset: 2px;
  border-radius: 3px;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

@media (max-width: 640px) {
  .fg {
    flex: 1 1 100%;
    max-width: none;
  }
}
</style>
