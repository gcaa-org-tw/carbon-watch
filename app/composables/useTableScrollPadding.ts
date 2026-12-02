import type { Ref } from 'vue'

export const useTableScrollPadding = (wrapRef: Ref<HTMLElement | null>) => {
  let observer: ResizeObserver | null = null

  const update = () => {
    const wrap = wrapRef.value
    const head = wrap?.querySelector('thead')
    if (!wrap || !head) return
    const left = wrap.getBoundingClientRect().left + wrap.clientLeft
    const frozenRight = [...head.querySelectorAll<HTMLElement>('.col-sticky')]
      .reduce((max, th) => Math.max(max, th.getBoundingClientRect().right - left), 0)
    wrap.style.setProperty('--head-h', `${head.offsetHeight}px`)
    wrap.style.setProperty('--frozen-w', `${Math.round(frozenRight)}px`)
  }

  const revealHeader = (event: FocusEvent) => {
    const target = event.target
    if (target instanceof HTMLElement && target.closest('thead') && target.matches(':focus-visible')) {
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }

  onMounted(() => {
    const wrap = wrapRef.value
    const head = wrap?.querySelector('thead')
    if (!wrap || !head) return
    wrap.addEventListener('focusin', revealHeader)
    observer = new ResizeObserver(update)
    observer.observe(wrap)
    observer.observe(head)
    head.querySelectorAll('.col-sticky').forEach(th => observer?.observe(th))
  })

  onBeforeUnmount(() => {
    wrapRef.value?.removeEventListener('focusin', revealHeader)
    observer?.disconnect()
  })
}
