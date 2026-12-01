<script setup lang="ts">
interface Props {
  x: number
  y: number
  maxWidth?: number
  flipHeight?: number
  interactive?: boolean
  measure?: boolean
}

defineOptions({ inheritAttrs: false })

const emit = defineEmits<{ measured: [] }>()

const props = withDefaults(defineProps<Props>(), {
  maxWidth: undefined,
  flipHeight: undefined,
  interactive: false,
  measure: false,
})

const OFFSET = 14
const EDGE = 8

const boxRef = ref<HTMLElement | null>(null)
const size = ref<{ width: number, height: number } | null>(null)
let observer: ResizeObserver | null = null

onMounted(() => {
  if (!props.measure || !boxRef.value) return
  observer = new ResizeObserver(() => {
    const el = boxRef.value
    if (!el) return
    size.value = { width: el.offsetWidth, height: el.offsetHeight }
    emit('measured')
  })
  observer.observe(boxRef.value)
})

onBeforeUnmount(() => observer?.disconnect())

const measuredPosition = (width: number, height: number) => {
  let left = props.x + OFFSET
  if (left + Math.max(width, props.maxWidth ?? 0) > window.innerWidth - EDGE) left = Math.max(EDGE, props.x - width - OFFSET)
  let top = props.y + OFFSET
  if (top + height > window.innerHeight - EDGE) {
    const above = props.y - height - OFFSET
    top = above >= EDGE ? above : Math.max(EDGE, window.innerHeight - height - EDGE)
  }
  return { left, top }
}

const style = computed(() => {
  let left = props.x + OFFSET
  let top = props.y + OFFSET
  if (props.measure && size.value && typeof window !== 'undefined') {
    ({ left, top } = measuredPosition(size.value.width, size.value.height))
  }
  else if (typeof window !== 'undefined') {
    if (props.maxWidth !== undefined && left + props.maxWidth > window.innerWidth) {
      left = Math.max(8, props.x - props.maxWidth - OFFSET)
    }
    if (props.flipHeight !== undefined && top + props.flipHeight > window.innerHeight) {
      top = Math.max(8, props.y - props.flipHeight - OFFSET)
    }
  }
  return {
    left: `${left}px`,
    top: `${top}px`,
    ...(props.maxWidth === undefined ? {} : { maxWidth: `${props.maxWidth}px` }),
    ...(props.measure
      ? {
          maxHeight: typeof window === 'undefined' ? `calc(100dvh - ${2 * EDGE}px)` : `${window.innerHeight - 2 * EDGE}px`,
          overflowY: 'auto' as const,
          overscrollBehavior: 'contain' as const,
        }
      : {}),
    ...(props.measure && !size.value ? { visibility: 'hidden' as const } : {}),
  }
})
</script>

<template>
  <Teleport to="body">
    <div
      ref="boxRef"
      v-bind="$attrs"
      class="fixed z-50 border border-earth-brown/30 rounded-lg shadow-xl"
      :class="{ 'pointer-events-none': !interactive }"
      :style="style"
    >
      <slot />
    </div>
  </Teleport>
</template>
