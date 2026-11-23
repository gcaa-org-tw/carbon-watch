<script setup lang="ts">
const props = defineProps<{
  recordId: string | null
  tag: string
  tagKind: string
  companyName: string
  source: string
}>()

const emit = defineEmits<{ close: [] }>()

defineSlots<{
  default: () => unknown
  related?: () => unknown
}>()

const tip = useRecordsTip()
const lastId = ref<string | null>(null)

watch(() => props.recordId, (id) => {
  if (id) lastId.value = id
})

const onCloseAutoFocus = (e: Event) => {
  e.preventDefault()
  if (!lastId.value) return
  document.querySelector<HTMLElement>(`tr[data-rid="${CSS.escape(lastId.value)}"]`)?.focus({ preventScroll: true })
}

const content = { onCloseAutoFocus, 'aria-describedby': undefined }
const ui = { overlay: 'rec-drawer-bg', content: 'rec-drawer' }

const onOpen = (open: boolean) => {
  if (!open) emit('close')
}
</script>

<template>
  <USlideover
    :open="Boolean(recordId)"
    side="right"
    :title="`${tag} ${companyName}`"
    :content="content"
    :ui="ui"
    @update:open="onOpen"
  >
    <template #content>
      <div
        class="rec-drawer-in"
        @mouseover="tip.over"
        @mousemove="tip.move"
        @mouseout="tip.out"
        @click.capture="tip.click"
      >
        <div class="dh">
          <span><RecordsTag :kind="tagKind">{{ tag }}</RecordsTag><span class="co">{{ companyName }}</span></span>
          <button type="button" class="x" aria-label="關閉" @click="emit('close')">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              aria-hidden="true"
            ><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <slot />
        <div v-if="$slots.related" class="rel">
          <b>相關紀錄</b>
          <slot name="related" />
        </div>
        <div class="foot">
          {{ source }}。
        </div>
      </div>
    </template>
  </USlideover>
</template>

<style>
.rec-drawer-bg {
  z-index: 130;
  color: var(--color-text-primary);
  background: color-mix(in srgb, var(--color-bg-base) 60%, transparent);
}

.rec-drawer {
  z-index: 131;
  width: min(480px, 100%);
  max-width: none;
  overflow-y: auto;
  background: var(--color-bg-surface);
  border-left: 1px solid var(--color-bg-border);
  box-shadow: -16px 0 40px color-mix(in srgb, var(--color-bg-base) 70%, transparent);
}

.rec-drawer-in {
  padding: 20px 24px 28px;
  color: var(--color-text-secondary);
  font-size: 13px;
  line-height: 1.5;
}

.rec-drawer-in .dh {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.rec-drawer-in .dh .co {
  font-size: 12px;
  color: var(--color-text-muted);
  margin-left: 6px;
}

.rec-drawer-in .x {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  padding: 0;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 8px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.rec-drawer-in .x:hover {
  background: var(--color-bg-elevated);
  color: var(--color-text-primary);
}

.rec-drawer-in .x:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: 2px;
}

.rec-drawer-in h3 {
  font-size: 18px;
  font-weight: 700;
  line-height: 1.45;
  color: var(--color-text-primary);
  margin: 0 0 14px;
}

.rec-drawer-in .cnt-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 0 0 16px;
}

.rec-drawer-in .cnt-row > div {
  min-width: 120px;
  background: var(--color-bg-elevated);
  border-radius: 8px;
  padding: 10px 14px;
}

.rec-drawer-in .cnt-row .k {
  font-size: 12px;
  color: var(--color-text-muted);
}

.rec-drawer-in .cnt-row .v {
  font-family: 'IBM Plex Mono', 'Cascadia Code', monospace;
  font-size: 17px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.rec-drawer-in dl {
  display: grid;
  grid-template-columns: 7.5em minmax(0, 1fr);
  gap: 8px 12px;
  margin: 0;
  line-height: 1.6;
}

.rec-drawer-in dt {
  color: var(--color-text-muted);
}

.rec-drawer-in dd {
  margin: 0;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.rec-drawer-in .para {
  margin: 12px 0;
  padding: 12px 14px;
  background: var(--color-bg-elevated);
  border-radius: 8px;
  line-height: 1.8;
  overflow-wrap: anywhere;
}

.rec-drawer-in .para b {
  color: var(--color-text-primary);
  font-weight: 500;
}

.rec-drawer-in .acts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin: 14px 0;
}

.rec-drawer-in .lnk {
  color: var(--color-link);
}

.rec-drawer-in .lnk:hover {
  color: var(--color-link-hover);
}

.rec-drawer-in > p.muted {
  font-size: 12px;
  line-height: 1.7;
  color: var(--color-text-muted);
}

.rec-drawer-in .rel {
  margin-top: 16px;
}

.rec-drawer-in .rel > b {
  display: block;
  color: var(--color-text-primary);
  font-weight: 500;
  margin-bottom: 6px;
}

.rec-drawer-in .foot {
  margin-top: 16px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--color-text-muted);
}

@media (max-width: 640px) {
  .rec-drawer-in {
    padding: 16px;
  }

  .rec-drawer-in dl {
    grid-template-columns: 6.5em minmax(0, 1fr);
  }
}
</style>
