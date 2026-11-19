<script setup lang="ts">
import type { RecordsFilterItem } from '~/utils/records'

defineProps<{
  shown: number
  total: number
  items: RecordsFilterItem[]
  q: string
}>()

defineEmits<{
  remove: [item: RecordsFilterItem]
  clearQ: []
  clearAll: [event: MouseEvent]
}>()
</script>

<template>
  <div v-if="items.length || q" class="fbar">
    <span class="fn">符合 <b>{{ shown }}</b>／{{ total }} 筆</span>
    <RecordsChip
      v-for="item in items"
      :key="`${item.field}-${item.value}`"
      on
      :aria-label="`移除條件 ${item.label}`"
      @click="$emit('remove', item)"
    >
      {{ item.label }} ×
    </RecordsChip>
    <RecordsChip v-if="q" on aria-label="清除搜尋" @click="$emit('clearQ')">
      搜尋「{{ q }}」 ×
    </RecordsChip>
    <RecordsChip @click="$emit('clearAll', $event)">
      清除全部
    </RecordsChip>
  </div>
</template>

<style scoped>
.fbar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  margin: 0 0 12px;
  font-size: 12px;
  color: var(--color-text-muted);
}

.fn {
  margin-right: 4px;
}

.fn b {
  font-family: 'IBM Plex Mono', 'Cascadia Code', monospace;
  font-weight: 500;
  color: var(--color-green-spring);
}
</style>
