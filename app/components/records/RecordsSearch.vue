<script setup lang="ts">
defineProps<{
  placeholder: string
}>()

const q = defineModel<string>({ required: true })
const input = ref<HTMLInputElement | null>(null)

const focus = () => input.value?.focus({ preventScroll: true })

const clear = () => {
  q.value = ''
  focus()
}

defineExpose({ focus })
</script>

<template>
  <div class="input">
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.5"
      aria-hidden="true"
    ><circle cx="11" cy="11" r="7" /><line x1="16.5" y1="16.5" x2="21" y2="21" /></svg>
    <input
      ref="input"
      v-model="q"
      :placeholder="placeholder"
      :aria-label="placeholder"
    >
    <button
      v-if="q"
      type="button"
      class="qx"
      aria-label="清除搜尋"
      @click="clear"
    >
      ×
    </button>
  </div>
</template>

<style scoped>
.input {
  position: relative;
  display: flex;
  align-items: center;
  height: 30px;
  width: 22rem;
  max-width: 100%;
  background: var(--color-bg-elevated);
  border-radius: 8px;
  box-shadow: inset 0 0 0 1px var(--color-bg-border);
  transition: box-shadow 0.15s;
  color: var(--color-text-muted);
}

.input:hover {
  box-shadow: inset 0 0 0 1px var(--color-green-forest);
}

.input:focus-within {
  box-shadow: inset 0 0 0 1px var(--color-green-pure);
}

.input svg {
  position: absolute;
  left: 10px;
  width: 16px;
  height: 16px;
  pointer-events: none;
}

.input input {
  flex: 1;
  min-width: 0;
  height: 100%;
  background: transparent;
  border: 0;
  outline: none;
  padding: 0 30px 0 34px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-primary);
}

.input input::placeholder {
  color: var(--color-text-muted);
}

.qx {
  position: absolute;
  right: 6px;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 0;
  border-radius: 4px;
  color: var(--color-text-muted);
  cursor: pointer;
  padding: 0;
  font-size: 15px;
  line-height: 1;
}

.qx:hover {
  color: var(--color-text-primary);
}

.qx:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .input {
    width: 100%;
  }
}
</style>
