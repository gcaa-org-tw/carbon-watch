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
  <UInput
    ref="input"
    v-model="q"
    class="input"
    icon="i-heroicons-magnifying-glass"
    :placeholder="placeholder"
    :aria-label="placeholder"
    :ui="{ base: 'rec-q' }"
  >
    <template v-if="q" #trailing>
      <UButton
        color="neutral"
        variant="link"
        size="sm"
        icon="i-heroicons-x-mark"
        aria-label="清除搜尋"
        class="rec-q-clear"
        @click="clear"
      />
    </template>
  </UInput>
</template>

<style scoped>
.input {
  width: 22rem;
  max-width: 100%;
}

.input :deep(.rec-q) {
  height: 30px;
  font-size: 13px;
  color: var(--color-text-primary);
  background-color: var(--color-bg-elevated);
  border-radius: 8px;
  box-shadow: inset 0 0 0 1px var(--color-bg-border);
  transition: box-shadow 0.15s;
}

.input :deep(.rec-q:hover) {
  box-shadow: inset 0 0 0 1px var(--color-green-forest);
}

.input :deep(.rec-q:focus),
.input :deep(.rec-q:focus-visible) {
  box-shadow: inset 0 0 0 1px var(--color-green-pure);
  outline: none;
}

.input :deep(.rec-q::placeholder) {
  color: var(--color-text-muted);
}

.input :deep(.rec-q-clear) {
  color: var(--color-text-muted);
}

.input :deep(.rec-q-clear:hover) {
  color: var(--color-text-primary);
}

@media (max-width: 640px) {
  .input {
    width: 100%;
  }
}
</style>
