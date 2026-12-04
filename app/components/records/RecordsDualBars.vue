<script setup lang="ts">
const props = defineProps<{
  rows: { date: string, fine: number | null }[]
  color: string
  cover: Partial<Record<number, string>>
  selected: string[]
}>()

const emit = defineEmits<{ toggle: [year: string] }>()

const W = 560
const H = 190
const L = 34
const RM = 52
const T = 18
const B = 26
const C = RECORDS_CHART

const period = useRecordsPeriod()
const hatchId = useId()

interface Series {
  values: number[]
  max: number
  color: string
  name: string
  tip: (v: number) => string
  label: (v: number) => string
}

const chart = computed(() => {
  const years = recordsYears(period.value)
  const ofYear = (year: number) => props.rows.filter(r => r.date.slice(0, 4) === String(year))
  const counts = years.map(year => ofYear(year).length)
  const fines = years.map(year => ofYear(year).reduce((sum, r) => sum + (r.fine || 0), 0))
  const known = years.map(year => ofYear(year).filter(r => r.fine !== null && r.fine !== undefined).length)
  const m1 = Math.max(2, Math.ceil(niceCeil(Math.max(...counts) * 1.1 || 1) / 2) * 2)
  const m2 = niceCeil(Math.max(...fines) * 1.1 || 1)
  const bw = (W - L - RM) / years.length
  const y = (v: number, m: number) => T + (H - T - B) * (1 - v / m)
  const series: Series[] = [
    { values: counts, max: m1, color: props.color, name: '裁處', tip: v => `${formatCount(v)} 次`, label: formatCount },
    { values: fines, max: m2, color: C.bar2, name: '罰鍰金額', tip: v => `${formatWan(v)} 元`, label: formatWan },
  ]
  const grid = [0, 0.5, 1].map(t => ({ y: y(m1 * t, m1), left: formatCount(m1 * t), right: formatWan(m2 * t) }))
  const columns = years.map((year, i) => {
    const miss = counts[i]! - known[i]!
    const note = [
      props.cover[year],
      miss ? (known[i] ? `${miss} 筆裁處沒有罰鍰金額，${counts[i]} 筆紀錄中有 ${known[i]} 筆記錄金額` : '裁處都沒有罰鍰金額') : '',
    ].filter(Boolean).join('；')
    const x0 = L + i * bw + bw * 0.14
    const w = bw * 0.36
    const marks = series.map((s, k) => {
      const v = s.values[i]!
      const x = x0 + k * w
      const partial = Boolean(k && miss)
      return {
        k,
        x,
        w,
        v,
        none: Boolean(k && miss && !known[i]),
        top: y(v, s.max),
        height: Math.max(0, y(0, s.max) - y(v, s.max)),
        base: y(0, s.max),
        color: s.color,
        partial,
        tip: escapeHtml(`${year} ${s.name}：${s.tip(v)}${partial ? `（${counts[i]} 筆紀錄中有 ${known[i]} 筆記錄金額）` : ''}`),
        label: s.label(v),
      }
    })
    return { year: String(year), x: L + i * bw, note, marks }
  })
  return { bw, grid, columns }
})

const isOn = (year: string) => props.selected.includes(year)
const yearClass = (year: string, extra?: string) => ['ya', extra, { off: props.selected.length > 0 && !isOn(year), on: isOn(year) }]

const root = ref<HTMLElement | null>(null)

defineExpose({ focus: (key: string) => focusRecordsControl(root.value, 'text.ya', chart.value.columns.findIndex(c => c.year === key)) })
</script>

<template>
  <div ref="root" class="dbars wide-scrollbar-mouse">
    <svg :viewBox="`0 0 ${W} ${H}`">
      <template v-for="g in chart.grid" :key="g.y">
        <line :x1="L" :x2="W - RM" :y1="g.y" :y2="g.y" :stroke="C.axis" stroke-opacity=".18" stroke-dasharray="3,3" />
        <text :x="L - 6" :y="g.y + 4" text-anchor="end" font-size="11" :fill="color">{{ g.left }}</text>
        <text :x="W - RM + 6" :y="g.y + 4" font-size="11" :fill="C.bar2">{{ g.right }}</text>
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
        />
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
        <template v-for="m in col.marks" :key="m.k">
          <text
            v-if="m.none"
            :x="m.x + m.w / 2 - 1"
            :y="m.base - 3"
            writing-mode="tb"
            text-anchor="end"
            font-size="9"
            :fill="C.muted"
            pointer-events="none"
          >未載明</text>
          <template v-else>
            <rect
              :class="yearClass(col.year, m.k ? undefined : 'c1')"
              :x="m.x"
              :y="m.top"
              :width="m.w - 2"
              :height="m.height"
              rx="2"
              :fill="m.color"
              :fill-opacity="m.partial ? '.45' : undefined"
              :data-tip="m.tip"
              @click="emit('toggle', col.year)"
            />
            <text
              v-if="m.v"
              :x="m.x + m.w / 2 - 1"
              :y="m.top - 3"
              text-anchor="middle"
              font-size="9"
              :fill="C.label"
              pointer-events="none"
            >{{ m.label }}</text>
          </template>
        </template>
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
    <div class="lg">
      <span :style="{ '--lgc': color }">裁處次數</span>
      <span :style="{ '--lgc': C.bar2 }">罰鍰金額</span>
    </div>
  </div>
</template>

<style scoped>
.dbars svg {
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
  margin-top: 6px;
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
  .dbars {
    overflow-x: auto;
  }

  .dbars svg {
    min-width: 520px;
  }
}
</style>
