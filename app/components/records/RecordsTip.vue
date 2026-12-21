<script setup lang="ts">
const { tip, hide } = useRecordsTip()
const el = ref<HTMLElement | null>(null)

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') hide()
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))

watch(tip, (value) => {
  const box = el.value
  if (!value || !box) return
  let x = value.x + 14
  let y = value.y + 14
  if (x + 330 > window.innerWidth) x = Math.max(8, value.x - 330)
  if (y + box.offsetHeight > window.innerHeight) y = value.y - box.offsetHeight - 10
  box.style.left = `${x}px`
  box.style.top = `${y}px`
}, { flush: 'post' })
</script>

<template>
  <Teleport to="body">
    <!-- eslint-disable vue/no-v-html -->
    <div
      v-if="tip"
      ref="el"
      class="rec-tip"
      v-html="tip.html"
    />
  </Teleport>
</template>

<style scoped>
.rec-tip {
  position: fixed;
  z-index: 140;
  pointer-events: none;
  max-width: 320px;
  padding: 8px 10px;
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--color-text-secondary);
  background: var(--color-bg-elevated);
  border: 1px solid color-mix(in srgb, var(--color-text-secondary) 30%, transparent);
  border-radius: 6px;
}

.rec-tip :deep(b) {
  display: block;
  color: var(--color-text-primary);
  font-weight: 600;
}

.rec-tip :deep(.d) {
  display: block;
  color: var(--color-text-muted);
}
</style>
