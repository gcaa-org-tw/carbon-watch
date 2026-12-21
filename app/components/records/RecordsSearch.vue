<script setup lang="ts">
defineProps<{
  placeholder: string
}>()

const q = defineModel<string>({ required: true })
const input = ref<{ inputRef: HTMLInputElement | null } | null>(null)

const focus = () => input.value?.inputRef?.focus({ preventScroll: true })

const clear = () => {
  q.value = ''
  focus()
}

defineExpose({ focus })
</script>

<template>
  <div class="input">
    <UInput
      ref="input"
      v-model="q"
      icon="i-heroicons-magnifying-glass"
      :placeholder="placeholder"
      :aria-label="placeholder"
      :ui="{ base: 'filter-sel', root: 'w-full' }"
    >
      <template v-if="q" #trailing>
        <UButton
          color="neutral"
          variant="link"
          size="sm"
          icon="i-heroicons-x-mark"
          aria-label="清除搜尋"
          class="filter-clear-q"
          @click="clear"
        />
      </template>
    </UInput>
  </div>
</template>

<style scoped>
.input {
  width: 22rem;
  max-width: 100%;
}

.input :deep(.filter-sel) {
  color: var(--color-text-primary);
  font-size: 14px;
  background-color: var(--color-bg-elevated);
  border-radius: 8px;
  box-shadow: inset 0 0 0 1px var(--color-bg-border);
  transition: box-shadow 0.15s;
}

.input :deep(.filter-sel:hover) {
  box-shadow: inset 0 0 0 1px var(--color-green-forest) !important;
}

.input :deep(.filter-sel:focus),
.input :deep(.filter-sel:focus-within) {
  box-shadow: inset 0 0 0 1px var(--color-green-pure) !important;
  outline: none;
}

.input :deep(.filter-sel:focus-visible) {
  box-shadow: inset 0 0 0 1px var(--color-nav-active) !important;
  outline: 2px solid var(--color-nav-active);
  outline-offset: 2px;
}

.input :deep(.filter-sel::placeholder) {
  color: var(--color-text-muted);
}

.input :deep(.filter-clear-q) {
  color: var(--color-text-muted);
}

.input :deep(.filter-clear-q:hover) {
  color: var(--color-green-spring);
}

.input :deep(.filter-clear-q:focus-visible) {
  outline: 2px solid var(--color-nav-active);
  outline-offset: -2px;
}

@media (max-width: 640px) {
  .input {
    width: 100%;
  }
}
</style>
