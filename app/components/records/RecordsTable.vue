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

const open = (id: string) => {
  state.value.detail = id
}

const arrow = (key: string) => (props.sort.sort === key ? (props.sort.dir < 0 ? '↓' : '↑') : '')

const ariaSort = (key: string) => (props.sort.sort === key ? (props.sort.dir < 0 ? 'descending' : 'ascending') : undefined)
</script>

<template>
  <div class="stw">
    <table class="st">
      <thead>
        <tr>
          <template v-for="col in columns" :key="col.label">
            <th
              v-if="col.sort"
              class="sortable"
              :class="[{ sorted: sort.sort === col.sort }, col.align]"
              :data-tip="col.tip"
              tabindex="0"
              :aria-sort="ariaSort(col.sort)"
              @click="emit('sort', col.sort)"
              @keydown.enter.space.prevent="emit('sort', col.sort)"
            >
              {{ col.label }}<span class="arr">{{ arrow(col.sort) }}</span>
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

.stw::-webkit-scrollbar {
  width: 4px;
  height: 4px;
}

.stw::-webkit-scrollbar-track {
  background: transparent;
}

.stw::-webkit-scrollbar-thumb {
  background: var(--color-bg-border);
  border-radius: 2px;
}

.st {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.st thead th {
  position: sticky;
  top: 0;
  z-index: 20;
  background: var(--color-bg-elevated);
  color: var(--color-text-muted);
  font-size: 12px;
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

.st th.sortable:hover {
  color: var(--color-text-secondary);
}

.st th.sorted {
  color: var(--color-green-spring);
}

.st th.sortable:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: -2px;
}

.arr {
  display: inline-block;
  margin-left: 3px;
  font-size: 10px;
}

.st tbody tr {
  transition: background 0.1s;
}

.st tbody tr:hover {
  background: var(--color-bg-elevated);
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

.st tr.hov :deep(td) {
  background: var(--color-bg-elevated);
}

.st tr.focus :deep(td) {
  background: var(--color-green-800);
  transition: background 0.4s;
}

.st tr.row:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: -2px;
}

.empty-row {
  white-space: normal !important;
  text-align: center;
  padding: 32px 12px !important;
  color: var(--color-text-muted);
}
</style>
