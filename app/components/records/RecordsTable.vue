<script setup lang="ts" generic="T extends { 編號: string }">
import type { RecordsSort } from '~/types/records'

const props = defineProps<{
  columns: { label: string, sort?: string, align?: 'r', tip?: string }[]
  rows: T[]
  sort: RecordsSort
  hoverId?: string | null
  dim?: (row: T) => boolean
  empty?: string
}>()

const emit = defineEmits<{ sort: [key: string] }>()

defineSlots<{ row: (scope: { row: T }) => unknown }>()

const state = useCompanyRecordsState()

const tableWrapRef = ref<HTMLDivElement | null>(null)

useTableScrollPadding(tableWrapRef)

const open = (id: string) => {
  state.value.detail = id
}

const arrow = (key: string) => (props.sort.sort === key ? (props.sort.dir < 0 ? '↓' : '↑') : '')

const ariaSort = (key: string) => (props.sort.sort === key ? (props.sort.dir < 0 ? 'descending' : 'ascending') : undefined)
</script>

<template>
  <div ref="tableWrapRef" class="stw table-wrap wide-scrollbar">
    <table class="st">
      <thead>
        <tr>
          <template v-for="col in columns" :key="col.label">
            <th
              v-if="col.sort"
              class="sortable"
              :class="[{ sorted: sort.sort === col.sort }, col.align]"
              :data-tip="col.tip"
              :aria-sort="ariaSort(col.sort)"
            >
              <button type="button" class="sort-btn" @click="emit('sort', col.sort)">
                {{ col.label }}<span class="arr">{{ arrow(col.sort) }}</span>
              </button>
            </th>
            <th v-else :class="col.align" :data-tip="col.tip">
              {{ col.label }}
            </th>
          </template>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in rows"
          :key="row.編號"
          class="row"
          :class="{ dim: dim?.(row), focus: state.focus === row.編號, hov: hoverId === row.編號 }"
          tabindex="0"
          :data-rid="row.編號"
          @click="open(row.編號)"
          @keydown.enter.space.self.prevent="open(row.編號)"
        >
          <slot name="row" :row="row" />
        </tr>
        <tr v-if="!rows.length">
          <td :colspan="columns.length" class="empty-row">
            {{ empty ?? '目前條件下沒有紀錄' }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.stw {
  border: 1px solid var(--color-bg-border);
  border-radius: 12px;
  overflow: auto;
  max-height: calc(100vh - 190px);
}

.st {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13.5px;
  color: var(--color-text-primary);
}

.st thead th {
  position: sticky;
  top: 0;
  z-index: 20;
  background: var(--color-bg-border);
  color: var(--color-text-primary);
  font-size: 12.5px;
  font-weight: 500;
  letter-spacing: 0.07em;
  line-height: 1.5;
  padding: 11px 12px;
  text-align: left;
  vertical-align: middle;
  border-bottom: 1px solid var(--color-bg-border);
  white-space: nowrap;
}

.st thead th::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 1px;
  background: var(--color-bg-border);
}

.st th.r {
  text-align: right;
}

.st th.sortable {
  cursor: pointer;
  transition: color 0.15s;
}

.st th.sorted {
  color: var(--color-green-spring);
}

.arr {
  display: inline-block;
  margin-left: 3px;
  font-size: 11px;
}

.st tbody tr {
  transition: background 0.1s;
}

.st tbody tr:last-child :deep(td) {
  border-bottom: none;
}

.st :deep(td) {
  padding: 11px 12px;
  vertical-align: middle;
  white-space: nowrap;
  border-bottom: 1px solid var(--color-bg-border);
}

.st tr.row {
  cursor: pointer;
}

.st tr.dim :deep(td) {
  color: var(--color-text-muted);
}

.st tbody tr.row:not(.focus):hover :deep(td),
.st tbody tr.hov:not(.focus) :deep(td) {
  background: var(--color-bg-hover);
}

.st tbody tr.row:hover :deep(td:first-child),
.st tbody tr.hov :deep(td:first-child) {
  box-shadow: inset 3px 0 0 var(--color-green-300);
}

.st tbody tr.dim:hover :deep(td),
.st tbody tr.dim.hov :deep(td),
.st tbody tr.row:hover :deep(.muted),
.st tbody tr.row.hov :deep(.muted) {
  color: var(--color-text-primary);
}

.st tbody tr.row:hover :deep(.lnk),
.st tbody tr.row.hov :deep(.lnk),
.st tbody tr.row:hover :deep(a),
.st tbody tr.row.hov :deep(a),
.st tbody tr.row:hover :deep(td .rell),
.st tbody tr.row.hov :deep(td .rell) {
  color: var(--color-link-hover);
}

.st tr.focus :deep(td) {
  background: var(--color-green-800);
  transition: background 0.4s;
}

.st tr.row:focus-visible {
  outline: 2px solid var(--color-green-200);
  outline-offset: -2px;
}

.empty-row {
  white-space: normal !important;
  text-align: center;
  padding: 32px 12px !important;
  color: var(--color-text-muted);
}
</style>
