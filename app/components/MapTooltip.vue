<script setup lang="ts">
interface Props {
  x: number
  y: number
  maxWidth?: number
  flipHeight?: number
  interactive?: boolean
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Props>(), {
  maxWidth: undefined,
  flipHeight: undefined,
  interactive: false,
})

const OFFSET = 14

const style = computed(() => {
  let left = props.x + OFFSET
  let top = props.y + OFFSET
  if (typeof window !== 'undefined') {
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
  }
})
</script>

<template>
  <Teleport to="body">
    <div
      v-bind="$attrs"
      class="fixed z-50 border border-earth-brown/30 rounded-lg shadow-xl"
      :class="{ 'pointer-events-none': !interactive }"
      :style="style"
    >
      <slot />
    </div>
  </Teleport>
</template>
