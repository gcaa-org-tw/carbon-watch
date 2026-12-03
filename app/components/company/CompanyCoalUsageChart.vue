<script setup lang="ts">
import * as d3 from 'd3'

interface DataPoint {
  year: number
  value: number
}

interface Props {
  data: DataPoint[]
}

const props = defineProps<Props>()

const chartRef = ref<HTMLDivElement | null>(null)

const LINE_COLOR = 'var(--color-green-300)'
const LATEST_COLOR = 'var(--color-heat-5)'
const MONO_FONT = "'IBM Plex Mono', monospace"

onMounted(() => {
  if (chartRef.value && props.data.length > 0) {
    drawChart()
  }
  const handleResize = () => {
    if (chartRef.value && props.data.length > 0) {
      drawChart()
    }
  }
  window.addEventListener('resize', handleResize)
  onUnmounted(() => {
    window.removeEventListener('resize', handleResize)
  })
})

watch(() => props.data, () => {
  if (chartRef.value && props.data.length > 0) {
    drawChart()
  }
}, { deep: true })

function drawChart() {
  if (!chartRef.value || props.data.length === 0) return

  d3.select(chartRef.value).selectAll('*').remove()

  const width = chartRef.value.clientWidth || 600
  const height = 170
  const margin = { top: 30, right: 44, bottom: 24, left: 44 }
  const plotBottom = height - margin.bottom
  const single = props.data.length < 2

  const maxValue = (d3.max(props.data, d => d.value) ?? 0) || 1
  const yScale = d3.scaleLinear()
    .domain([0, maxValue * 1.1])
    .nice()
    .range([plotBottom, margin.top])

  const [firstYear, lastYear] = d3.extent(props.data, d => d.year) as [number, number]
  const xScale = (year: number) => single
    ? width / 2
    : margin.left + (year - firstYear) / (lastYear - firstYear) * (width - margin.left - margin.right)

  const svg = d3.select(chartRef.value)
    .append('svg')
    .attr('width', width)
    .attr('height', height)
    .attr('role', 'img')
    .attr('aria-label', `歷年燃煤使用量（單位：公噸）：${props.data.map(d => `${d.year} 年 ${formatApprox(d.value)}`).join('、')}`)

  if (!single) {
    const gradient = svg.append('defs')
      .append('linearGradient')
      .attr('id', 'areaGradient')
      .attr('x1', 0)
      .attr('y1', 0)
      .attr('x2', 0)
      .attr('y2', 1)
    gradient.append('stop').attr('offset', '0%').style('stop-color', LINE_COLOR).style('stop-opacity', 0.22)
    gradient.append('stop').attr('offset', '100%').style('stop-color', LINE_COLOR).style('stop-opacity', 0)

    svg.append('path')
      .datum(props.data)
      .style('fill', 'url(#areaGradient)')
      .attr('d', d3.area<DataPoint>()
        .x(d => xScale(d.year))
        .y0(plotBottom)
        .y1(d => yScale(d.value)))

    svg.append('path')
      .datum(props.data)
      .style('fill', 'none')
      .style('stroke', LINE_COLOR)
      .attr('stroke-width', 2)
      .attr('stroke-linejoin', 'round')
      .attr('stroke-linecap', 'round')
      .attr('d', d3.line<DataPoint>()
        .x(d => xScale(d.year))
        .y(d => yScale(d.value)))
  }

  const point = svg.selectAll('.coal-point')
    .data(props.data)
    .enter()
    .append('g')
    .attr('class', 'coal-point')

  if (single) {
    const barWidth = Math.min(64, (width - margin.left - margin.right) * 0.3)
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
      .style('stroke', 'var(--color-bg-base)')
      .attr('stroke-width', 1.5)
  }

  point.append('text')
    .attr('class', 'coal-value')
    .attr('x', d => xScale(d.year))
    .attr('y', d => yScale(d.value) - (single ? 6 : 11))
    .attr('text-anchor', 'middle')
    .style('font-family', MONO_FONT)
    .style('font-size', '11.5px')
    .style('fill', 'var(--color-text-primary)')
    .style('paint-order', 'stroke')
    .style('stroke', 'var(--color-bg-base)')
    .style('stroke-width', '3px')
    .style('stroke-linejoin', 'round')
    .text(d => formatApprox(d.value))

  point.append('text')
    .attr('class', 'coal-year')
    .attr('x', d => xScale(d.year))
    .attr('y', height - 6)
    .attr('text-anchor', 'middle')
    .style('font-family', MONO_FONT)
    .style('font-size', '11px')
    .style('fill', 'var(--color-text-muted)')
    .text(d => String(d.year))
}
</script>

<template>
  <div class="mt-8">
    <h3 class="text-lg font-bold text-earth-brown mb-1">
      歷年燃煤使用量
    </h3>
    <div class="mb-3.5 text-xs text-text-muted">
      單位：公噸
    </div>
    <div ref="chartRef" class="w-full" />
    <div class="flex justify-center mt-2">
      <div class="flex items-center gap-2 text-sm text-earth-brown/70">
        <span class="w-3 h-0.5 bg-green-300" />
        <span>燃煤使用量</span>
      </div>
    </div>
  </div>
</template>
