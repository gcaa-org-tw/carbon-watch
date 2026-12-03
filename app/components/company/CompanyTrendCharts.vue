<script setup lang="ts">
import * as d3 from 'd3'

interface DataPoint {
  year: number
  value: number
}

interface ChartSpec {
  key: 'ghg' | 'ghgIntensity' | 'energy' | 'energyIntensity'
  title: string
  unit: string
  data: DataPoint[]
  formatValue: (v: number) => string
}

interface Props {
  ghg?: DataPoint[]
  ghgIntensity?: DataPoint[]
  energy?: DataPoint[]
  energyIntensity?: DataPoint[]
}

const props = defineProps<Props>()

const LINE_COLOR = 'var(--color-green-300)'
const LATEST_COLOR = 'var(--color-heat-5)'
const MONO_FONT = "'IBM Plex Mono', monospace"

const intensityFormat = (v: number) => {
  if (v > 0 && v < 0.01) return d3.format('.2r')(v)
  return v >= 100 ? d3.format(',.1f')(v) : d3.format(',.2f')(v)
}

const labelApprox = (v: number) => {
  if (Math.round(v / 1e4) < 1e4) return formatApprox(v)
  const [size, unit] = Math.round(v / 1e8) < 1e4 ? [1e8, '億'] : [1e12, '兆']
  const tenths = Math.round(v / size * 10) / 10
  return tenths < 100 ? `約${tenths.toFixed(1)}${unit}` : `約${Math.round(v / size).toLocaleString('zh-TW')}${unit}`
}

const isReported = (d: DataPoint) => d.value > 0
const reportedPoints = (spec: ChartSpec) => spec.data.filter(isReported)
const missingYears = (spec: ChartSpec) => spec.data.filter(d => !isReported(d)).map(d => d.year)

const charts = computed<ChartSpec[]>(() => {
  const list: ChartSpec[] = []
  if (props.ghg && props.ghg.length > 0) {
    list.push({
      key: 'ghg',
      title: '溫室氣體排放',
      unit: '公噸 CO₂e',
      data: props.ghg,
      formatValue: labelApprox,
    })
  }
  if (props.ghgIntensity && props.ghgIntensity.length > 0) {
    list.push({
      key: 'ghgIntensity',
      title: '溫室氣體排放密集度',
      unit: 'tCO₂e／百萬元 營收',
      data: props.ghgIntensity,
      formatValue: intensityFormat,
    })
  }
  if (props.energy && props.energy.length > 0) {
    list.push({
      key: 'energy',
      title: '能源使用總量',
      unit: 'MJ',
      data: props.energy,
      formatValue: labelApprox,
    })
  }
  if (props.energyIntensity && props.energyIntensity.length > 0) {
    list.push({
      key: 'energyIntensity',
      title: '能源使用密集度',
      unit: 'MJ／元 營收',
      data: props.energyIntensity,
      formatValue: intensityFormat,
    })
  }
  return list
})

const chartRefs = ref<Record<string, HTMLDivElement | null>>({})

function setChartRef(key: string, el: Element | unknown) {
  chartRefs.value[key] = (el as HTMLDivElement | null)
}

function drawChart(spec: ChartSpec) {
  const host = chartRefs.value[spec.key]
  if (!host) return

  d3.select(host).selectAll('*').remove()

  const reported = reportedPoints(spec)
  if (reported.length === 0) return

  const width = host.clientWidth || 300
  const height = 147
  const margin = { top: 45, right: 24, bottom: 24, left: 24 }
  const plotBottom = height - margin.bottom

  const maxVal = Math.max(...reported.map(d => d.value))
  const yScale = d3.scaleLinear()
    .domain([0, maxVal * 1.1])
    .nice()
    .range([plotBottom, margin.top])

  const years = reported.map(d => d.year)
  const firstYear = Math.min(...years)
  const lastYear = Math.max(...years)
  const xScale = (year: number) => reported.length < 2
    ? width / 2
    : margin.left + (year - firstYear) / (lastYear - firstYear) * (width - margin.left - margin.right)
  const labelY = (d: DataPoint) => reported.length < 2 ? yScale(d.value) - 6 : yScale(d.value) - 11

  const ariaLabel = `${spec.title}（單位：${spec.unit}）：${reported.map(d => `${d.year} 年 ${spec.formatValue(d.value)}`).join('、')}`

  const svg = d3.select(host)
    .append('svg')
    .attr('width', width)
    .attr('height', height)
    .attr('role', 'img')
    .attr('aria-label', ariaLabel)

  if (reported.length > 1) {
    const gradId = `trend-grad-${spec.key}`
    const grad = svg.append('defs').append('linearGradient')
      .attr('id', gradId)
      .attr('x1', 0)
      .attr('y1', 0)
      .attr('x2', 0)
      .attr('y2', 1)
    grad.append('stop').attr('offset', '0%').style('stop-color', LINE_COLOR).style('stop-opacity', 0.22)
    grad.append('stop').attr('offset', '100%').style('stop-color', LINE_COLOR).style('stop-opacity', 0)

    svg.append('path')
      .datum(reported)
      .style('fill', `url(#${gradId})`)
      .attr('d', d3.area<DataPoint>()
        .x(d => xScale(d.year))
        .y0(plotBottom)
        .y1(d => yScale(d.value)))

    svg.append('path')
      .datum(reported)
      .style('fill', 'none')
      .style('stroke', LINE_COLOR)
      .attr('stroke-width', 2)
      .attr('stroke-linejoin', 'round')
      .attr('stroke-linecap', 'round')
      .attr('d', d3.line<DataPoint>()
        .x(d => xScale(d.year))
        .y(d => yScale(d.value)))
  }

  const point = svg.selectAll('.trend-point')
    .data(reported)
    .enter()
    .append('g')
    .attr('class', 'trend-point')

  if (reported.length < 2) {
    const barWidth = Math.min(56, (width - margin.left - margin.right) * 0.3)
    point.append('rect')
      .attr('x', d => xScale(d.year) - barWidth / 2)
      .attr('y', d => yScale(d.value))
      .attr('width', barWidth)
      .attr('height', d => plotBottom - yScale(d.value))
      .attr('rx', 2)
      .style('fill', LINE_COLOR)
      .style('fill-opacity', 0.85)
  }
  else {
    point.append('circle')
      .attr('cx', d => xScale(d.year))
      .attr('cy', d => yScale(d.value))
      .attr('r', d => d.year === lastYear ? 4.5 : 3.5)
      .style('fill', d => d.year === lastYear ? LATEST_COLOR : LINE_COLOR)
      .style('stroke', 'var(--color-bg-surface)')
      .attr('stroke-width', 1.5)
  }

  point.append('text')
    .attr('class', 'trend-value')
    .attr('y', labelY)
    .attr('text-anchor', 'middle')
    .style('font-family', MONO_FONT)
    .style('font-size', '11.5px')
    .style('fill', 'var(--color-text-primary)')
    .style('paint-order', 'stroke')
    .style('stroke', 'var(--color-bg-surface)')
    .style('stroke-width', '3px')
    .style('stroke-linejoin', 'round')
    .text(d => spec.formatValue(d.value))
    .attr('x', function (d) {
      const half = this.getComputedTextLength() / 2
      return Math.min(Math.max(xScale(d.year), half), width - half)
    })

  let previous: DOMRect | null = null
  for (const label of svg.selectAll<SVGTextElement, DataPoint>('text.trend-value').nodes()) {
    let box = label.getBBox()
    if (previous && box.x - (previous.x + previous.width) < 8 && box.y < previous.y + previous.height && previous.y < box.y + box.height) {
      label.setAttribute('y', String(Number(label.getAttribute('y')) - (box.y + box.height - previous.y + 1)))
      box = label.getBBox()
    }
    previous = box
  }

  point.append('text')
    .attr('class', 'trend-year')
    .attr('x', d => xScale(d.year))
    .attr('y', height - 6)
    .attr('text-anchor', 'middle')
    .style('font-family', MONO_FONT)
    .style('font-size', '11px')
    .style('fill', 'var(--color-text-muted)')
    .text(d => String(d.year))
}

function drawAll() {
  for (const spec of charts.value) {
    drawChart(spec)
  }
}

onMounted(() => {
  nextTick(() => drawAll())
  const onResize = () => drawAll()
  window.addEventListener('resize', onResize)
  onUnmounted(() => window.removeEventListener('resize', onResize))
})

watch(charts, () => {
  nextTick(() => drawAll())
}, { deep: true })
</script>

<template>
  <div
    v-if="charts.length > 0"
    class="mt-8"
  >
    <h3 class="text-lg font-bold text-earth-brown mb-4">
      歷年趨勢
    </h3>
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      <div
        v-for="spec in charts"
        :key="spec.key"
        class="rounded-xl border border-bg-border bg-bg-surface px-5 py-4.5"
      >
        <div class="text-sm leading-relaxed font-medium text-text-primary">
          {{ spec.title }}
        </div>
        <div class="mb-4.5 text-xs leading-relaxed text-text-muted">
          單位：{{ spec.unit }}
        </div>
        <div
          :ref="(el) => setChartRef(spec.key, el)"
          class="w-full"
        />
        <p
          v-if="missingYears(spec).length > 0"
          class="mt-1 text-xs text-text-muted"
        >
          {{ missingYears(spec).join('、') }} 年不在排碳大戶名單
        </p>
      </div>
    </div>
  </div>
</template>
