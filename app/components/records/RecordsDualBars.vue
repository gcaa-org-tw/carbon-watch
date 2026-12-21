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
const T = 20
const B = 26
const MIN_Y = 10
const MIN_GAP = 13
const C = RECORDS_CHART

const period = useRecordsPeriod()
const hatchId = useId()

interface ChartLabel {
  y: number
  text: string
  inside?: boolean
}

interface ChartColumn {
  year: string
  x: number
  cx: number
  note: string
  colTip: string
  count: number
  barX: number
  barW: number
  barTop: number
  barHeight: number
  barTip: string
  barLabel: ChartLabel | null
  allMissing: boolean
  missingY: number
  hasFinePoint: boolean
  partial: boolean
  zero: boolean
  dotY: number
  fineTip: string
  fineLabel: ChartLabel | null
}

const placeLabels = (
  barTop: number,
  dotY: number,
  count: number,
  hasFinePoint: boolean,
  fine: number,
  maxY: number,
): { barLabelY: number | null, barLabelInside: boolean, fineLabelY: number | null } => {
  let barLabelY: number | null = null
  let barLabelInside = false
  if (count > 0) {
    barLabelY = barTop - 4
    if (hasFinePoint && barLabelY > dotY - 8 && barLabelY < dotY + 12) {
      if (dotY < barTop - 1) {
        const inside = Math.max(barTop + 11, dotY + 14)
        if (inside <= maxY) {
          barLabelY = inside
          barLabelInside = true
        }
        else {
          barLabelY = Math.max(MIN_Y, dotY - 8)
        }
      }
      else {
        barLabelY = Math.max(MIN_Y, Math.min(barTop - 4, dotY - 8))
      }
    }
  }

  let fineLabelY: number | null = null
  if (hasFinePoint && fine > 0) {
    const above = dotY - 9
    const below = dotY + 14
    const isClear = (pos: number) => pos >= MIN_Y && pos <= maxY && (barLabelY === null || Math.abs(pos - barLabelY) >= MIN_GAP)
    if (isClear(above)) {
      fineLabelY = above
    }
    else if (isClear(below)) {
      fineLabelY = below
    }
    else if (barLabelY !== null) {
      const up = Math.min(above, barLabelY - MIN_GAP)
      fineLabelY = up >= MIN_Y ? up : Math.min(maxY, Math.max(below, barLabelY + MIN_GAP))
    }
    else {
      fineLabelY = Math.max(MIN_Y, Math.min(maxY, above))
    }
  }

  return { barLabelY, barLabelInside, fineLabelY }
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
  const barW = Math.min(34, bw * 0.52)
  const base = H - B
  const maxY = base - 3
  const y = (v: number, m: number) => T + (H - T - B) * (1 - v / m)
  const grid = [0, 0.5, 1].map(t => ({ y: y(m1 * t, m1), left: formatCount(m1 * t), right: formatWan(m2 * t) }))

  const columns: ChartColumn[] = years.map((year, i) => {
    const count = counts[i]!
    const fine = fines[i]!
    const knownCount = known[i]!
    const miss = count - knownCount
    const allMissing = miss > 0 && knownCount === 0
    const partial = miss > 0 && knownCount > 0
    const hasFinePoint = !allMissing
    const zero = count === 0 && miss === 0
    const note = [
      props.cover[year],
      miss ? (knownCount ? `其中 ${miss} 筆未公開裁罰金額` : `全數 ${miss} 筆未公開裁罰金額`) : '',
    ].filter(Boolean).join('；')
    const x = L + i * bw
    const cx = x + bw / 2
    const barTop = y(count, m1)
    const barHeight = Math.max(0, base - barTop)
    const dotY = y(fine, m2)
    const { barLabelY, barLabelInside, fineLabelY } = placeLabels(barTop, dotY, count, hasFinePoint, fine, maxY)
    const summary = `${year}：裁處 ${formatCount(count)} 次、罰鍰 ${allMissing ? '未公開' : `${formatWan(fine)} 元`}`
    const colTip = note ? `${escapeHtml(summary)}<br>${escapeHtml(note)}` : escapeHtml(summary)
    const barTip = escapeHtml(`${year} 裁處：${formatCount(count)} 次${allMissing ? `（全數 ${miss} 筆未公開裁罰金額）` : ''}`)
    const fineTip = escapeHtml(`${year} 罰鍰金額：${formatWan(fine)} 元${partial ? `（其中 ${miss} 筆未公開裁罰金額）` : ''}`)

    return {
      year: String(year),
      x,
      cx,
      note,
      colTip,
      count,
      barX: cx - barW / 2,
      barW,
      barTop,
      barHeight,
      barTip,
      barLabel: barLabelY !== null ? { y: barLabelY, text: formatCount(count), inside: barLabelInside } : null,
      allMissing,
      missingY: barLabelY !== null ? Math.max(MIN_Y, barLabelY - 12) : T + 10,
      hasFinePoint,
      partial,
      zero,
      dotY,
      fineTip,
      fineLabel: fineLabelY !== null ? { y: fineLabelY, text: formatWan(fine) } : null,
    }
  })

  const paths: string[] = []
  let segment: string[] = []
  for (const col of columns) {
    if (col.hasFinePoint) {
      segment.push(`${col.cx.toFixed(1)},${col.dotY.toFixed(1)}`)
    }
    else {
      if (segment.length >= 2) paths.push(`M${segment.join('L')}`)
      segment = []
    }
  }
  if (segment.length >= 2) paths.push(`M${segment.join('L')}`)

  const hasPartial = columns.some(col => col.partial)
  return { bw, grid, columns, paths, hasPartial }
})

const isOn = (year: string) => props.selected.includes(year)
const isDim = (year: string) => props.selected.length > 0 && !isOn(year)
const yearClass = (year: string, extra?: string) => ['ya', extra, { off: isDim(year), on: isOn(year) }]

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
          :data-tip="col.colTip"
          @click="emit('toggle', col.year)"
        />
        <rect
          v-if="col.barHeight > 0"
          :class="yearClass(col.year, 'c1')"
          :x="col.barX"
          :y="col.barTop"
          :width="col.barW"
          :height="col.barHeight"
          rx="2"
          :fill="color"
          :data-tip="col.barTip"
          @click="emit('toggle', col.year)"
        />
        <text
          :class="yearClass(col.year)"
          role="button"
          tabindex="0"
          :aria-pressed="isOn(col.year)"
          :data-tip="col.colTip"
          :x="col.cx"
          :y="H - 8"
          text-anchor="middle"
          font-size="11"
          :fill="C.label"
          @click="emit('toggle', col.year)"
          @keydown.enter.space.prevent="emit('toggle', col.year)"
        >{{ col.year }}{{ col.note ? '*' : '' }}</text>
      </g>
      <g class="fline" :class="{ dimmed: selected.length > 0 }" pointer-events="none">
        <path
          v-for="(d, idx) in chart.paths"
          :key="`c-${idx}`"
          class="fline-halo"
          :d="d"
          fill="none"
        />
        <path
          v-for="(d, idx) in chart.paths"
          :key="`s-${idx}`"
          class="fline-stroke"
          :d="d"
          fill="none"
          :stroke="C.bar2"
        />
      </g>
      <template v-for="col in chart.columns" :key="`pt-${col.year}`">
        <g
          v-if="col.hasFinePoint"
          :class="yearClass(col.year, 'ypt')"
          :data-tip="col.fineTip"
          @click="emit('toggle', col.year)"
        >
          <circle
            class="dot"
            :class="{ hollow: col.partial, zero: col.zero }"
            :cx="col.cx"
            :cy="col.dotY"
            :r="col.partial ? 4.5 : col.zero ? 3 : 4"
            :fill="col.partial ? 'var(--color-bg-surface)' : C.bar2"
            :stroke="col.partial ? C.bar2 : 'var(--color-bg-surface)'"
            :stroke-width="col.partial ? 2 : 1.5"
          />
          <circle
            :cx="col.cx"
            :cy="col.dotY"
            r="6.5"
            fill="transparent"
          />
        </g>
        <text
          v-if="col.barLabel"
          class="val"
          :class="{ off: isDim(col.year), inside: col.barLabel.inside }"
          :x="col.cx"
          :y="col.barLabel.y"
          text-anchor="middle"
          font-size="9"
          :fill="col.barLabel.inside ? 'var(--color-green-50)' : color"
          pointer-events="none"
        >{{ col.barLabel.text }}</text>
        <text
          v-if="col.fineLabel"
          class="val"
          :class="{ off: isDim(col.year) }"
          :x="col.cx"
          :y="col.fineLabel.y"
          text-anchor="middle"
          font-size="9"
          :fill="C.label"
          pointer-events="none"
        >{{ col.fineLabel.text }}</text>
        <text
          v-if="col.allMissing"
          class="val"
          :class="{ off: isDim(col.year) }"
          :x="col.cx"
          :y="col.missingY"
          text-anchor="middle"
          font-size="8.5"
          :fill="C.muted"
          pointer-events="none"
        >未公開</text>
      </template>
      <defs>
        <pattern :id="hatchId" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" :stroke="C.hatch" stroke-width="2" />
        </pattern>
      </defs>
    </svg>
    <div class="lg">
      <span class="lg-item">
        <svg class="lg-ic" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <rect x="2" y="2" width="8" height="8" rx="2" :fill="color" fill-opacity=".75" />
        </svg>
        裁處次數
      </span>
      <span class="lg-item">
        <svg class="lg-ic" width="18" height="12" viewBox="0 0 18 12" aria-hidden="true">
          <line x1="1" y1="6" x2="17" y2="6" :stroke="C.bar2" stroke-width="2" />
          <circle cx="9" cy="6" r="3" :fill="C.bar2" stroke="var(--color-bg-surface)" stroke-width="1" />
        </svg>
        罰鍰金額
      </span>
      <span v-if="chart.hasPartial" class="lg-item">
        <svg class="lg-ic" width="18" height="12" viewBox="0 0 18 12" aria-hidden="true">
          <line x1="1" y1="6" x2="17" y2="6" :stroke="C.bar2" stroke-width="2" />
          <circle cx="9" cy="6" r="3" fill="var(--color-bg-surface)" :stroke="C.bar2" stroke-width="1.8" />
        </svg>
        部分未公開金額
      </span>
    </div>
  </div>
</template>

<style scoped>
.dbars > svg {
  width: 100%;
  height: auto;
  display: block;
}

.ya {
  cursor: pointer;
}

rect.ya.c1 {
  fill-opacity: 0.72;
}

rect.ya.off,
.ypt.off,
.val.off {
  opacity: 0.3;
}

.ycol:hover rect.ya.c1,
rect.ya.c1.on,
rect.ya.c1:hover,
.ycol:has(text.ya:focus-visible) rect.ya.c1 {
  fill: var(--color-green-200);
  fill-opacity: 0.92;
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

.ycol:hover .yhit,
.yhit.on,
.ycol:has(text.ya:focus-visible) .yhit {
  fill: var(--color-bg-elevated);
}

.fline-halo {
  stroke: var(--color-bg-surface);
  stroke-width: 4;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-opacity: 0.78;
}

.fline-stroke {
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.fline.dimmed {
  opacity: 0.45;
}

.ypt:hover circle.dot:not(.hollow),
.ypt.on circle.dot:not(.hollow) {
  fill: var(--color-text-primary);
}

.ypt:hover circle.dot.hollow,
.ypt.on circle.dot.hollow {
  stroke: var(--color-text-primary);
}

.val {
  paint-order: stroke;
  stroke: var(--color-bg-surface);
  stroke-width: 3px;
  stroke-linejoin: round;
}

.val.inside {
  stroke-width: 2.5px;
}

.lg {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 6px;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.lg-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.lg-ic {
  width: auto;
  height: 12px;
  flex: none;
}

@media (max-width: 640px) {
  .dbars {
    overflow-x: auto;
  }

  .dbars > svg {
    min-width: 520px;
  }
}
</style>
