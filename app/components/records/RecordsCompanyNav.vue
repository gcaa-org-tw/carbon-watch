<script setup lang="ts">
const props = defineProps<{ taxId: string }>()

const SECTIONS = [
  { id: 's-radar', label: '氣候績效' },
  { id: 's-trend', label: '歷年氣候趨勢' },
]
const JUMP_GAP = 11
const CURRENT_SLACK = 28

const nav = ref<HTMLElement | null>(null)
const current = ref<string | null>(null)
const recordsPath = computed(() => companyRecordsPath(props.taxId, 'env'))

const sectionTop = (id: string): number => {
  const anchor = document.getElementById(id)
  const target = anchor?.nextElementSibling ?? anchor
  return target ? target.getBoundingClientRect().top : Infinity
}

const landing = (): number => {
  const el = nav.value
  return el ? parseFloat(getComputedStyle(el).top) + el.offsetHeight + JUMP_GAP : 0
}

const jump = (id: string) => {
  const top = sectionTop(id)
  if (top === Infinity) return
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  window.scrollTo({ top: window.scrollY + top - landing(), behavior })
}

const sync = () => {
  const limit = landing() + CURRENT_SLACK
  current.value = SECTIONS.filter(s => sectionTop(s.id) < limit).at(-1)?.id ?? null
}

onMounted(() => {
  window.addEventListener('scroll', sync, { passive: true })
  sync()
})

onBeforeUnmount(() => window.removeEventListener('scroll', sync))
</script>

<template>
  <nav ref="nav" class="secnav" aria-label="頁內段落">
    <button
      v-for="s in SECTIONS"
      :key="s.id"
      type="button"
      class="sn"
      :class="{ on: current === s.id }"
      @click="jump(s.id)"
    >
      {{ s.label }}
    </button>
    <NuxtLink :to="recordsPath" class="sn">
      裁罰、工安與司法案件
    </NuxtLink>
  </nav>
</template>

<style scoped>
.secnav {
  position: sticky;
  top: 57px;
  z-index: 20;
  display: flex;
  gap: 24px;
  overflow-x: auto;
  scrollbar-width: none;
  white-space: nowrap;
  background: var(--color-bg-base);
  border-bottom: 1px solid var(--color-bg-border);
  margin: 16px 0 -16px;
}

.secnav::-webkit-scrollbar {
  display: none;
}

.sn {
  position: relative;
  flex: none;
  padding: 10px 0 12px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
  background: transparent;
  border: 0;
  cursor: pointer;
}

.sn:hover {
  color: var(--color-green-spring);
}

.sn:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: -2px;
}

.sn.on {
  color: var(--color-nav-active);
  font-weight: 700;
}

.sn.on::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: var(--color-nav-active);
  border-radius: 1px;
}

:global(.overflow-hidden:has(.secnav)) {
  overflow: clip;
}

/* escaped so the Tailwind scanner finds no new utility name in this file */
:global(div:has(> .secnav)) {
  display: \63ontents;
}
</style>
