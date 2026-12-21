<script setup lang="ts">
const props = defineProps<{
  rows: { key: string, value: number, color: string }[]
  selected: string[]
  unit: string
  bars: boolean
  mono?: boolean
  tip?: (key: string) => string
  name?: (key: string) => string
}>()

const emit = defineEmits<{ toggle: [key: string] }>()

const max = computed(() => Math.max(...props.rows.map(row => row.value)))
const dots = computed(() => max.value <= 10 && !props.bars)

const labelTip = (key: string) => props.tip?.(key) || undefined
const markTip = (row: { key: string, value: number }) => `${escapeHtml(row.key)}：${row.value}${props.unit ? ` ${props.unit}` : ''}`

const root = ref<HTMLElement | null>(null)

defineExpose({ focus: (key: string) => focusRecordsControl(root.value, '.lbl', props.rows.findIndex(r => r.key === key)) })
</script>

<template>
  <div v-if="!rows.length" class="empty">
    無
  </div>
  <div v-else ref="root" class="hb wide-scrollbar-mouse" :class="{ wide: Boolean(name), mono }">
    <div
      v-for="row in rows"
      :key="row.key"
      class="hrow act"
      :class="{ on: selected.includes(row.key) }"
      @click="emit('toggle', row.key)"
    >
      <span
        class="lbl act"
        :class="{ on: selected.includes(row.key) }"
        role="button"
        tabindex="0"
        :aria-pressed="selected.includes(row.key)"
        :data-tip="labelTip(row.key)"
        :title="labelTip(row.key) ? undefined : row.key"
        @keydown.enter.space.prevent="emit('toggle', row.key)"
      >{{ name ? name(row.key) : row.key }}</span>
      <div class="bar" :class="{ dots }">
        <template v-if="dots">
          <i
            v-for="n in row.value"
            :key="n"
            :style="{ background: row.color }"
            :data-tip="markTip(row)"
          />
        </template>
        <i
          v-else
          :style="{ width: `${max ? row.value / max * 100 : 0}%`, background: row.color }"
          :data-tip="markTip(row)"
        />
      </div>
      <span class="v num">{{ formatCount(row.value) }}</span>
    </div>
  </div>
</template>

<style scoped>
.hb {
  display: grid;
  grid-template-columns: 9em 1fr 3.5em;
  gap: 8px 12px;
  align-items: center;
  font-size: 13px;
  color: var(--color-text-secondary);
  max-height: 216px;
  overflow-y: auto;
  padding-right: 4px;
}

.hb.wide {
  grid-template-columns: fit-content(55%) 1fr 3.5em;
}

.hb.wide .lbl {
  white-space: normal;
}

.hrow {
  display: contents;
}

.hrow.act > * {
  cursor: pointer;
}

.lbl {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hrow.act:hover .lbl,
.lbl.act:focus-visible,
.lbl.on {
  color: var(--color-green-200);
  font-weight: 600;
}

.lbl.act:focus-visible {
  outline: 2px solid var(--color-green-200);
  outline-offset: -2px;
}

.bar {
  height: 12px;
  display: flex;
  background: var(--color-bg-elevated);
  border-radius: 3px;
  overflow: hidden;
}

.bar i {
  display: block;
  height: 100%;
}

.bar.dots {
  background: transparent;
  gap: 3px;
  overflow: visible;
}

.bar.dots i {
  width: 12px;
  border-radius: 50%;
  flex: none;
}

.hrow.on .bar:not(.dots),
.hrow.act:hover .bar:not(.dots),
.lbl.act:focus-visible + .bar:not(.dots) {
  background: var(--color-bg-overlay);
}

.hb.mono .hrow.on .bar i,
.hb.mono .hrow.act:hover .bar i,
.hb.mono .lbl.act:focus-visible + .bar i {
  background: var(--color-green-200) !important;
}

.v {
  text-align: right;
  font-family: 'IBM Plex Mono', 'Cascadia Code', monospace;
  color: var(--color-text-primary);
}

.num {
  font-variant-numeric: tabular-nums;
}

.empty {
  text-align: center;
  padding: 28px 12px;
  font-size: 13.5px;
  color: var(--color-text-muted);
  border: 1px dashed var(--color-bg-border);
  border-radius: 8px;
}

@media (max-width: 960px) {
  .hb {
    grid-template-columns: 7em 1fr 3.5em;
  }
}
</style>
