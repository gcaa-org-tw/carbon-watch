interface RecordsTipState {
  html: string
  x: number
  y: number
}

const ACTION = 'a[href], button, input, select, textarea, label, [role=button], [role=checkbox], [tabindex="0"], .hrow.act, .ya, .yhit, circle.pt'

const tipTarget = (e: Event): Element | null =>
  e.target instanceof Element ? e.target.closest('[data-tip]') : null

export const useRecordsTip = () => {
  const tip = useState<RecordsTipState | null>('records-tip', () => null)
  let touch = false

  const over = (e: MouseEvent) => {
    const el = tipTarget(e)
    if (!el) return
    tip.value = { html: el.getAttribute('data-tip') ?? '', x: e.clientX, y: e.clientY }
  }

  const move = (e: MouseEvent) => {
    if (!tip.value) return
    tip.value = { ...tip.value, x: e.clientX, y: e.clientY }
  }

  const out = (e: MouseEvent) => {
    if (tipTarget(e)) tip.value = null
  }

  const hide = () => {
    tip.value = null
  }

  const focus = (e: FocusEvent) => {
    const el = tipTarget(e)
    if (!el || !(e.target instanceof Element)) return
    const box = e.target.getBoundingClientRect()
    tip.value = { html: el.getAttribute('data-tip') ?? '', x: box.left, y: box.bottom }
  }

  const blur = (e: FocusEvent) => {
    const el = tipTarget(e)
    if (el && !el.matches(':hover')) hide()
  }

  const down = (e: PointerEvent) => {
    touch = e.pointerType === 'touch'
  }

  const click = (e: MouseEvent) => {
    const el = tipTarget(e)
    if (touch && el instanceof HTMLTableCellElement) {
      tip.value = { html: el.getAttribute('data-tip') ?? '', x: e.clientX, y: e.clientY }
      return
    }
    if (e.target instanceof Element && e.target.closest(ACTION)) hide()
  }

  return { tip, over, move, out, click, hide, focus, blur, down }
}
