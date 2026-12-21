<script setup lang="ts">
import type { TimelineLane, TimelineLink, TimelinePoint } from '~/types/records'

const props = defineProps<{
  points: TimelinePoint[]
  lanes: TimelineLane[]
  links?: TimelineLink[]
  sizeMax?: number
  radius?: (size: number) => number
  hoverId: string | null
  laneTip?: (key: string) => string
  labelWidth?: number
}>()

const emit = defineEmits<{
  focus: [id: string]
  hover: [id: string | null]
}>()

const LANE_H = 22
const RM = 24
const T = 10
const HIT_R = 5
const C = RECORDS_CHART

const period = useRecordsPeriod()
const viewport = ref(1440)

let resizeTimer: ReturnType<typeof setTimeout> | undefined
const onResize = () => {
  if (window.innerWidth === viewport.value) return
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    viewport.value = window.innerWidth
  }, 150)
}

onMounted(() => {
  viewport.value = window.innerWidth
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  clearTimeout(resizeTimer)
  window.removeEventListener('resize', onResize)
})

const chart = computed(() => {
  const W = Math.max(500, (Math.min(viewport.value, 1440) - 82) / 1.2)
  const L = Math.min(props.labelWidth || 110, Math.round(W * 0.34))
  const height = LANE_H * props.lanes.length + T + 4
  const maxChars = props.labelWidth ? Math.floor((L - 12) / 11.5) : 9
  const { start, end } = period.value
  const t0 = Date.UTC(start, 0, 1)
  const t1 = end >= 2026 ? Date.UTC(2026, 9, 1) : Date.UTC(end + 1, 0, 1)
  const x = (d: string) => L + Math.min(1, Math.max(0, (Date.parse(`${d}T00:00:00Z`) - t0) / (t1 - t0))) * (W - L - RM)
  const laneY = (i: number) => T + i * LANE_H + LANE_H / 2
  const index = new Map(props.lanes.map((lane, i) => [lane.key, i]))

  const lanes = props.lanes.map((lane, i) => {
    const tip = props.laneTip?.(lane.key) || undefined
    return {
      key: lane.key,
      y: laneY(i),
      tip,
      text: lane.label.length > maxChars ? `${lane.label.slice(0, maxChars)}…` : lane.label,
      full: lane.label,
    }
  })
  const years = recordsYears(period.value).map(year => ({ year, x: x(`${year}-01-01`) }))
  const sorted = [...props.points].sort((a, b) => (b.size || 0) - (a.size || 0))
  const placed = sorted.map(p => ({
    p,
    cx: x(p.date).toFixed(1),
    marks: p.marks.filter(m => index.has(m.lane)).map(m => ({ ...m, li: index.get(m.lane)! })),
  }))
  const ties = placed
    .filter(q => q.marks.length > 1)
    .map(q => {
      const ys = q.marks.map(m => laneY(m.li))
      return { id: q.p.id, x: q.cx, y1: Math.min(...ys), y2: Math.max(...ys) }
    })
  const circles = placed.flatMap(q => q.marks.map((m, n) => {
    const s = q.p.size
    const hollow = Boolean(props.radius) && (s === null || s === undefined)
    const r = props.radius
      ? hollow ? HIT_R : props.radius(s ?? 0)
      : s === null || s === undefined ? 5 : 5 + Math.sqrt(s / (props.sizeMax ?? 1)) * 4.5
    return {
      key: `${q.p.id}-${n}`,
      id: q.p.id,
      tip: m.tip,
      cx: q.cx,
      cy: laneY(m.li),
      r: r.toFixed(1),
      hit: hollow || r < HIT_R,
      hollow,
      color: props.lanes[m.li]!.color,
      opacity: q.p.dim ? 0.3 : 0.8,
    }
  }))
  const posById = new Map<string, { x: number, y: number }>()
  for (const q of placed) {
    const first = q.marks[0]
    if (first) posById.set(q.p.id, { x: Number(q.cx), y: laneY(first.li) })
  }
  const crossLinks = (props.links ?? []).flatMap((link) => {
    const a = posById.get(link.from)
    const b = posById.get(link.to)
    if (!a || !b) return []
    const mx = ((a.x + b.x) / 2).toFixed(1)
    return [{
      key: `${link.from}-${link.to}`,
      from: link.from,
      to: link.to,
      d: `M${a.x.toFixed(1)},${a.y} C${mx},${a.y} ${mx},${b.y} ${b.x.toFixed(1)},${b.y}`,
    }]
  })
  const hits = circles.filter(c => c.hit)
  return { W, L, height, lanes, years, ties, crossLinks, circles, hits, bottom: T + LANE_H * props.lanes.length }
})

const linkedToHover = computed(() => {
  const id = props.hoverId
  const out = new Set<string>()
  if (!id || !props.links?.length) return out
  for (const link of props.links) {
    if (link.from === id) out.add(link.to)
    else if (link.to === id) out.add(link.from)
  }
  return out
})
</script>

<template>
  <div class="tlbox wide-scrollbar-mouse">
    <div v-if="!points.length" class="empty">
      <b>目前條件下沒有紀錄</b>
    </div>
    <div v-else class="tlin">
      <div class="tlscroll wide-scrollbar-mouse">
        <svg :viewBox="`0 0 ${chart.W} ${chart.height}`" role="img" aria-label="時間軸散點圖">
          <template v-for="lane in chart.lanes" :key="lane.key">
            <line class="lane" :x1="chart.L" :x2="chart.W - RM" :y1="lane.y" :y2="lane.y" />
            <text
              :x="chart.L - 8"
              :y="lane.y + 4"
              text-anchor="end"
              font-size="11"
              :fill="C.label"
              :data-tip="lane.tip"
            >{{ lane.text }}<title v-if="!lane.tip">{{ lane.full }}</title></text>
          </template>
          <line
            v-for="g in chart.years"
            :key="g.year"
            :x1="g.x"
            :x2="g.x"
            :y1="T"
            :y2="chart.bottom"
            :stroke="C.axis"
            stroke-opacity=".18"
            stroke-dasharray="3,3"
          />
          <path
            v-for="link in chart.crossLinks"
            :key="`xl-${link.key}`"
            class="xlink"
            :class="{ hov: hoverId === link.from || hoverId === link.to }"
            :d="link.d"
          />
          <line
            v-for="tie in chart.ties"
            :key="`tie-${tie.id}`"
            class="tie"
            :class="{ hov: hoverId === tie.id }"
            :data-id="tie.id"
            :x1="tie.x"
            :x2="tie.x"
            :y1="tie.y1"
            :y2="tie.y2"
          />
          <circle
            v-for="c in chart.circles"
            :key="c.key"
            class="pt"
            :class="{ hov: hoverId === c.id || linkedToHover.has(c.id) }"
            :data-id="c.id"
            :data-tip="c.tip"
            :cx="c.cx"
            :cy="c.cy"
            :r="c.r"
            :fill="c.hollow ? 'none' : c.color"
            :stroke="c.color"
            :fill-opacity="c.opacity"
            @mouseenter="emit('hover', c.id)"
            @mouseleave="emit('hover', null)"
            @click="emit('focus', c.id)"
          />
          <circle
            v-for="c in chart.hits"
            :key="`hit-${c.key}`"
            class="pt hit"
            :data-id="c.id"
            :data-tip="c.tip"
            :cx="c.cx"
            :cy="c.cy"
            :r="HIT_R"
            fill="transparent"
            @mouseenter="emit('hover', c.id)"
            @mouseleave="emit('hover', null)"
            @click="emit('focus', c.id)"
          />
        </svg>
        <svg class="tlax" :viewBox="`0 0 ${chart.W} 22`" aria-hidden="true">
          <text
            v-for="g in chart.years"
            :key="g.year"
            :x="g.x"
            y="15"
            text-anchor="middle"
            font-size="11"
            :fill="C.label"
          >{{ g.year }}</text>
        </svg>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tlbox svg {
  display: block;
  width: 100%;
  height: auto;
}

.lane {
  fill: none;
  stroke: var(--color-bg-border);
}

.pt {
  cursor: pointer;
}

.tlscroll {
  max-height: 224px;
  overflow-y: auto;
  scrollbar-gutter: stable;
}

@media not all and (hover: hover) and (pointer: fine) {
  .tlscroll::-webkit-scrollbar {
    width: 4px;
  }

  .tlscroll::-webkit-scrollbar-thumb {
    background: var(--color-bg-border);
    border-radius: 2px;
  }
}

.tlax {
  position: sticky;
  bottom: 0;
  background: var(--color-bg-surface);
}

.tlscroll:focus-visible .tlax {
  clip-path: inset(0 2px 2px);
}

.pt:hover,
.pt.hov {
  stroke: var(--color-text-primary);
  stroke-width: 2;
}

.pt.hit {
  stroke: none;
}

.tie {
  stroke: var(--color-text-muted);
  stroke-width: 1.5;
  pointer-events: none;
}

.tie.hov {
  stroke: var(--color-text-primary);
}

.xlink {
  fill: none;
  stroke: var(--color-text-muted);
  stroke-width: 1.25;
  stroke-dasharray: 3 3;
  stroke-opacity: 0.45;
  pointer-events: none;
  transition: stroke 0.15s, stroke-opacity 0.15s;
}

.xlink.hov {
  stroke: var(--color-text-primary);
  stroke-width: 1.8;
  stroke-dasharray: none;
  stroke-opacity: 0.95;
}

.empty {
  text-align: center;
  padding: 28px 12px;
  font-size: 13.5px;
  color: var(--color-text-muted);
  border: 1px dashed var(--color-bg-border);
  border-radius: 8px;
}

.empty b {
  display: block;
  font-size: 14.5px;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-bottom: 4px;
}

@media (max-width: 640px) {
  .tlbox {
    overflow-x: auto;
  }

  .tlin {
    min-width: 520px;
  }
}
</style>
