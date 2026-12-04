<script setup lang="ts">
const props = defineProps<{
  series: { name: string, color: string, dates: string[] }[]
  stacked: boolean
  cover: Partial<Record<number, string>>
  selected: string[]
}>()

const emit = defineEmits<{ toggle: [year: string] }>()

const W = 560
const H = 180
const L = 44
const RM = 10
const T = 16
const B = 26
const C = RECORDS_CHART

const period = useRecordsPeriod()
const hatchId = useId()

const chart = computed(() => {
  const years = recordsYears(period.value)
  const values = props.series.map(s => years.map(year => s.dates.filter(d => d.slice(0, 4) === String(year)).length))
  const totals = years.map((_, i) => {
    const column = values.map(v => v[i]!)
    return props.stacked ? column.reduce((sum, v) => sum + v, 0) : Math.max(...column)
  })
  const max = Math.max(...totals) * 1.2 || 1
  const bw = (W - L - RM) / years.length
  const y = (v: number) => T + (H - T - B) * (1 - v / max)
  const grid = [0, 0.5, 1].map(t => ({ y: y(max * t), label: formatCount(max * t) }))
  const single = props.series.length === 1
  const columns = years.map((year, i) => {
    const x0 = L + i * bw + bw * 0.18
    const w = bw * 0.64
    const gw = w / props.series.length
    let base = 0
    const bars = props.series.flatMap((s, k) => {
      const v = values[k]![i]!
      const title = `${year} ${s.name}：${formatCount(v)}`
      if (!props.stacked) {
        return [{ k, x: x0 + k * gw, y: y(v), w: gw - 2, height: Math.max(0, y(0) - y(v)), color: s.color, title, label: v ? { x: x0 + k * gw + gw / 2 - 1, y: y(v) - 3, text: formatCount(v) } : null }]
      }
      if (!v) return []
      const bar = { k, x: x0, y: y(base + v), w, height: Math.max(0, y(base) - y(base + v) - 1), color: s.color, title, label: null }
      base += v
      return [bar]
    })
    const total = props.stacked && base ? { x: x0 + w / 2, y: y(base) - 4, text: formatCount(base) } : null
    return { year: String(year), x: L + i * bw, note: props.cover[year], bars, total }
  })
  return { bw, grid, columns, single }
})

const isOn = (year: string) => props.selected.includes(year)
const yearClass = (year: string, extra?: string) => ['ya', extra, { off: props.selected.length > 0 && !isOn(year), on: isOn(year) }]

const root = ref<HTMLElement | null>(null)

defineExpose({ focus: (key: string) => focusRecordsControl(root.value, 'text.ya', chart.value.columns.findIndex(c => c.year === key)) })
</script>

<template>
  <div ref="root" class="ybars wide-scrollbar-mouse">
    <svg :viewBox="`0 0 ${W} ${H}`">
      <template v-for="g in chart.grid" :key="g.y">
        <line :x1="L" :x2="W - RM" :y1="g.y" :y2="g.y" :stroke="C.axis" stroke-opacity=".18" stroke-dasharray="3,3" />
        <text :x="L - 6" :y="g.y + 4" text-anchor="end" font-size="11" :fill="C.label">{{ g.label }}</text>
      </template>
      <g v-for="col in chart.columns" :key="col.year" class="ycol">
        <rect
          v-if="col.note"
          :x="col.x + 2"
          :y="T"
          :width="chart.bw - 4"
          :height="H - T - B"
          :fill="`url(#${hatchId})`"
          opacity=".5"
        ><title>{{ col.note }}</title></rect>
        <rect
          class="yhit"
          :class="{ on: isOn(col.year) }"
          :x="col.x"
          :y="T"
          :width="chart.bw"
          :height="H - T"
          fill="transparent"
          :data-tip="col.note ? escapeHtml(`${col.year}：${col.note}`) : undefined"
          @click="emit('toggle', col.year)"
        />
        <template v-for="bar in col.bars" :key="bar.k">
          <rect
            :class="yearClass(col.year, chart.single ? 'c1' : undefined)"
            :x="bar.x"
            :y="bar.y"
            :width="bar.w"
            :height="bar.height"
            rx="2"
            :fill="bar.color"
            @click="emit('toggle', col.year)"
          ><title>{{ bar.title }}</title></rect>
          <text
            v-if="bar.label"
            :x="bar.label.x"
            :y="bar.label.y"
            text-anchor="middle"
            font-size="9"
            :fill="C.label"
            pointer-events="none"
          >{{ bar.label.text }}</text>
        </template>
        <text
          v-if="col.total"
          :x="col.total.x"
          :y="col.total.y"
          text-anchor="middle"
          font-size="10"
          :fill="C.label"
          pointer-events="none"
        >{{ col.total.text }}</text>
        <text
          :class="yearClass(col.year)"
          role="button"
          tabindex="0"
          :aria-pressed="isOn(col.year)"
          :data-tip="col.note ? escapeHtml(`${col.year}：${col.note}`) : undefined"
          :x="col.x + chart.bw / 2"
          :y="H - 8"
          text-anchor="middle"
          font-size="11"
          :fill="C.label"
          @click="emit('toggle', col.year)"
          @keydown.enter.space.prevent="emit('toggle', col.year)"
        >{{ col.year }}{{ col.note ? '*' : '' }}</text>
      </g>
      <defs>
        <pattern :id="hatchId" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" :stroke="C.hatch" stroke-width="2" />
        </pattern>
      </defs>
    </svg>
    <div v-if="!chart.single" class="lg">
      <span v-for="s in series" :key="s.name" :style="{ '--lgc': s.color }">{{ s.name }}</span>
    </div>
  </div>
</template>

<style scoped>
.ybars svg {
  width: 100%;
  height: auto;
  display: block;
}

.ya {
  cursor: pointer;
}

rect.ya.off {
  opacity: 0.3;
}

rect.ya.c1.on,
rect.ya.c1:hover,
.ycol:has(text.ya:focus-visible) rect.ya.c1 {
  fill: var(--color-green-200);
}

text.ya:hover,
text.ya:focus-visible,
text.ya.on {
  fill: var(--color-green-200);
  font-weight: 700;
}

text.ya:focus-visible {
  outline: 2px solid var(--color-green-pure);
  outline-offset: 2px;
}

.yhit {
  fill: transparent;
  cursor: pointer;
}

.yhit:hover,
.yhit.on,
.ycol:has(text.ya:focus-visible) .yhit {
  fill: var(--color-bg-elevated);
}

.lg {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 8px;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.lg span::before {
  content: '';
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  margin-right: 6px;
  vertical-align: -1px;
  background: var(--lgc);
}

@media (max-width: 640px) {
  .ybars {
    overflow-x: auto;
  }

  .ybars svg {
    min-width: 520px;
  }
}
</style>
