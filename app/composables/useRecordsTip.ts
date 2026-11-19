interface RecordsTipState {
  html: string
  x: number
  y: number
}

const tipTarget = (e: MouseEvent): Element | null =>
  e.target instanceof Element ? e.target.closest('[data-tip]') : null

export const useRecordsTip = () => {
  const tip = useState<RecordsTipState | null>('records-tip', () => null)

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

  return { tip, over, move, out, hide }
}
