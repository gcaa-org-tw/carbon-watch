<script setup lang="ts">
const SHOW_AFTER = 900

const state = useCompanyRecordsState()
const scrolled = ref(false)

const sync = () => {
  scrolled.value = window.scrollY > SHOW_AFTER
}

const toCards = () => {
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  document.querySelector('.rcc')?.scrollIntoView({ behavior, block: 'start' })
}

onMounted(() => {
  window.addEventListener('scroll', sync, { passive: true })
  sync()
})

onBeforeUnmount(() => window.removeEventListener('scroll', sync))
</script>

<template>
  <Teleport to="body">
    <button
      v-if="scrolled && !state.detail"
      type="button"
      class="totop"
      @click="toCards"
    >
      ↑ 回到類別
    </button>
  </Teleport>
</template>

<style scoped>
.totop {
  position: fixed;
  right: 16px;
  bottom: 56px;
  z-index: 65;
  height: 32px;
  padding: 0 14px;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.5;
  color: var(--color-text-secondary);
  background: var(--color-bg-surface);
  border: 1px solid var(--color-bg-border);
  border-radius: 8px;
  cursor: pointer;
}

.totop:hover {
  color: var(--color-green-spring);
  border-color: var(--color-green-forest);
}

.totop:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: 2px;
}
</style>
