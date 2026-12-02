<!-- eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars -->
<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import * as d3 from 'd3'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'

interface MapMarker {
  經度: number
  緯度: number
}

interface MapPoint {
  key: string
  經度: number
  緯度: number
  label: string
  count: number
  expanded: boolean
}

interface ScreenPoint {
  x: number
  y: number
}

interface PointActivation {
  key: string
  keys: string[]
  input: 'mouse' | 'touch' | 'keyboard'
  anchor: ScreenPoint
  pointer: ScreenPoint | null
  zoomed: boolean
}

interface Props {
  highlightedRegion?: string | null
  highlightedRegions?: string[]
  allowZoom?: boolean
  focusedRegion?: string | null
  validRegions?: string[]
  /** false = 純展示模式：hover 不變色、游標不變手指（首頁前十大用） */
  hoverHighlight?: boolean
  /** 廠區點位（wgs84），畫在縣市之上、不攔截滑鼠事件 */
  markers?: MapMarker[]
  points?: MapPoint[]
  pinZoom?: boolean
  pointsInert?: boolean
  linkedPoint?: string | null
}

interface RegionProperties {
  id: string
  name: string
}

const props = withDefaults(defineProps<Props>(), {
  highlightedRegion: null,
  highlightedRegions: () => [],
  allowZoom: true,
  focusedRegion: null,
  validRegions: () => [],
  hoverHighlight: true,
  markers: () => [],
  points: () => [],
  pinZoom: false,
  pointsInert: false,
  linkedPoint: null,
})

const emit = defineEmits<{
  regionClick: [regionName: string, pointer: ScreenPoint | null]
  regionHover: [regionName: string, clientX: number, clientY: number]
  regionLeave: [regionName: string]
  mapLoaded: []
  pointHover: [key: string, anchor: ScreenPoint]
  pointLeave: [key: string]
  pointActivate: [activation: PointActivation]
  viewChange: []
}>()

const svgRef = ref<SVGSVGElement | null>(null)
const containerRef = ref<HTMLDivElement | null>(null)
const zoomControlsRef = ref<HTMLDivElement | null>(null)
const zoomK = ref(1)
const zoomMin = ref(1)
const zoomMax = ref(8)
const showZoomControls = computed(() => props.pinZoom && !!props.focusedRegion)
const canZoomIn = computed(() => zoomK.value < zoomMax.value * 0.999)
const canZoomOut = computed(() => zoomK.value > zoomMin.value * 1.001)

let svg: d3.Selection<SVGSVGElement, unknown, null, undefined> | null = null
let g: d3.Selection<SVGGElement, unknown, null, undefined> | null = null
let zoom: d3.ZoomBehavior<SVGSVGElement, unknown> | null = null
let markersG: d3.Selection<SVGGElement, unknown, null, undefined> | null = null
let pointsG: d3.Selection<SVGGElement, unknown, null, undefined> | null = null
let zoomScale = 1
let viewTransform = d3.zoomIdentity
let fitScale = 1
let maxScale = 8
let fitBounds: [[number, number], [number, number]] | null = null
let pointXY = new Map<string, [number, number]>()
let hoveredKey: string | null = null
let rovingKey: string | null = null
let pointTapOrigin: { x: number, y: number } | null = null
let pointerFocus = false
let panning = false
let zoomRun = 0
let zoomAnchor: [number, number] | null = null
let pageScroll = { x: 0, y: 0 }
let mapProjection: d3.GeoProjection | null = null
let offshoreBounds = new Map<string, [[number, number], [number, number]]>()
// Timestamp until which synthetic clicks are ignored (set right after a
// touch tap is handled, to swallow the browser's follow-up ghost click).
let suppressClickUntil = 0
// Start point of an in-progress single-finger touch on a county path.
let tapOrigin: { x: number, y: number } | null = null

let drawnSize = { width: 0, height: 0 }
let drawRun = 0
let resizeObserver: ResizeObserver | null = null

const initMap = async () => {
  if (!svgRef.value || !containerRef.value) return

  // Clear any existing content
  d3.select(svgRef.value).selectAll('*').remove()

  const container = containerRef.value
  const width = container.clientWidth
  const height = container.clientHeight
  drawnSize = { width, height }
  const run = ++drawRun
  zoomScale = 1
  viewTransform = d3.zoomIdentity
  fitScale = 1
  fitBounds = null
  hoveredKey = null

  // Create SVG
  svg = d3.select(svgRef.value)
    .attr('width', width)
    .attr('height', height)
    .attr('viewBox', `0 0 ${width} ${height}`)

  // Create a group for zoom/pan
  g = svg.append('g')

  // Load TopoJSON data
  const topoData = await import('~/assets/tw-counties.json')
  
  // Convert TopoJSON to GeoJSON
  const topology = topoData as unknown as Topology
  const geoData = feature(
    topology,
    (topology.objects as { map: GeometryCollection }).map
  )

  // Create projection
  const projection = d3.geoMercator()
    .fitSize([width, height], geoData)
  mapProjection = projection
  maxScale = Math.max(8, SEPARATION_PX * EARTH_RADIUS_M * Math.cos(SOUTHMOST_LAT) / (SEPARATION_M * projection.scale()))

  const path = d3.geoPath().projection(projection)

  const offshoreTopo = await import('~/assets/tw-offshore-counties.json')
  if (run !== drawRun) return
  const offshoreTopology = offshoreTopo as unknown as Topology
  const offshoreData = feature(
    offshoreTopology,
    (offshoreTopology.objects as { map: GeometryCollection }).map
  )
  const insetPaths = drawOffshoreFrames(offshoreData.features, projection, width, height)

  // Draw counties
  g.selectAll('path')
    .data([...geoData.features, ...offshoreData.features])
    .enter()
    .append('path')
    .attr('d', (d: any) => (insetPaths.get(d.properties?.name) ?? path)(d))
    .attr('class', (d: any) => (insetPaths.has(d.properties?.name) ? 'county inset' : 'county'))
    .attr('data-name', (d: any) => d.properties?.name || '')
    .attr('fill', 'var(--color-surface-warm, #f5f5dc)')
    .attr('stroke', 'var(--color-earth-brown, #8B4513)')
    .attr('stroke-width', 1)
    .style('cursor', countyCursor)
    .on('click', function(_event: any, d: any) {
      // On touch devices the tap is handled in `touchend` below (the follow-up
      // synthetic click is suppressed by the svg touch handlers); skip the
      // ghost click that may still slip through.
      if (Date.now() < suppressClickUntil || zoomedIn()) return
      const regionName = d.properties?.name
      const isValid = props.validRegions.length === 0 || props.validRegions.includes(regionName)
      if (regionName && isValid) {
        emit('regionClick', regionName, { x: _event.clientX, y: _event.clientY })
      }
    })
    .on('touchstart', function(event: any) {
      tapOrigin = event.touches?.length === 1
        ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
        : null
    })
    .on('touchend', function(event: any, d: any) {
      if (!tapOrigin) return
      const ct = event.changedTouches?.[0]
      const moved = ct && Math.hypot(ct.clientX - tapOrigin.x, ct.clientY - tapOrigin.y) > 12
      tapOrigin = null
      if (moved || zoomedIn()) return
      const regionName = d.properties?.name
      const isValid = props.validRegions.length === 0 || props.validRegions.includes(regionName)
      if (regionName && isValid) {
        suppressClickUntil = Date.now() + 700
        emit('regionClick', regionName, null)
      }
    })
    .on('mouseenter', function(this: SVGPathElement, event: MouseEvent, d: any) {
      const regionName = d.properties?.name
      const isValid = props.validRegions.length === 0 || props.validRegions.includes(regionName)
      const isMultiHighlighted = props.highlightedRegions.includes(regionName)
      if (props.hoverHighlight && !props.focusedRegion && isValid && !isMultiHighlighted) {
        d3.select(this)
          .attr('fill', 'var(--color-earth-brown-light, #D2691E)')
          .attr('stroke-width', 2)
      }
      if (regionName) emit('regionHover', regionName, event.clientX, event.clientY)
    })
    .on('mousemove', function(this: SVGPathElement, event: MouseEvent, d: any) {
      const regionName = d.properties?.name
      if (regionName) emit('regionHover', regionName, event.clientX, event.clientY)
    })
    .on('mouseleave', function(this: SVGPathElement, _event: any, d: any) {
      const regionName = d.properties?.name
      if (regionName === props.highlightedRegion || regionName === props.focusedRegion) {
        d3.select(this)
          .attr('fill', 'var(--color-earth-brown, #8B4513)')
          .attr('stroke-width', 2)
      } else if (props.highlightedRegions.includes(regionName)) {
        d3.select(this)
          .attr('fill', 'var(--color-green-pure, #04B300)')
          .attr('stroke-width', 2)
      } else {
        d3.select(this)
          .attr('fill', 'var(--color-surface-warm, #f5f5dc)')
          .attr('stroke-width', 1)
      }
      if (regionName) emit('regionLeave', regionName)
    })

  // Factory dot layer sits above counties; never intercepts county hover
  markersG = g.append('g').attr('pointer-events', 'none')
  drawMarkers()
  pointsG = g.append('g')
  bindPointLayer()
  drawPoints()
  // 初次載入與 resize 重畫時，props 沒有變化事件、watcher 不會跑，
  // 這裡不套用一次的話 highlight 要等下一次 props 變化（輪播切換）才出現
  updateHighlight()

  zoom = d3.zoom<SVGSVGElement, unknown>()
    .scaleExtent([1, maxScale])
    .clickDistance(GUARD_PX)
    .on('start', (event) => {
      panning = event.sourceEvent?.type === 'mousedown'
    })
    .on('end', () => {
      panning = false
    })
    .on('zoom', (event) => {
      if (event.sourceEvent) zoomAnchor = null
      g?.attr('transform', event.transform)
      viewTransform = event.transform
      zoomScale = event.transform.k
      zoomK.value = zoomScale
      sizePoints()
      scaleStrokes()
      g?.selectAll('path.county').style('cursor', countyCursor)
      followPoints()
      emit('viewChange')
    })
  zoomK.value = 1
  setZoomLimits()

  if (props.pinZoom) {
    svg.call(zoom.filter((event: any) => {
      if (!props.focusedRegion) return false
      if (event.type === 'wheel') return event.ctrlKey
      if (event.type === 'mousedown') return event.button === 0 && zoomScale > fitScale * 1.001
      if (event.type.startsWith('touch')) return event.touches?.length >= 2
      return false
    }))
    svg.on('dblclick.zoom', null)
    svg.on('wheel.limit', (event: WheelEvent) => {
      if (props.focusedRegion && event.ctrlKey) event.preventDefault()
    }, { passive: false })
  } else if (props.allowZoom) {
    // For mobile, require 2 fingers for zoom/pan
    if ('ontouchstart' in window) {
      // Track touch state — single finger is reserved for tapping a county
      // (handled on the path's touchend); two fingers pan/zoom.
      let activeTouches = 0

      svg.on('touchstart', function(event: TouchEvent) {
        activeTouches = event.touches.length
        if (activeTouches < 2) {
          event.preventDefault()
          return false
        }
      }, { passive: false })

      svg.on('touchmove', function(event: TouchEvent) {
        activeTouches = event.touches.length
        if (activeTouches < 2) {
          event.preventDefault()
          return false
        }
      }, { passive: false })

      svg.on('touchend', function(event: TouchEvent) {
        activeTouches = event.touches.length
      })

      // Apply zoom with touch filter
      svg.call(zoom.filter((event: any) => {
        // For touch events, only allow if 2+ touches
        if (event.type.startsWith('touch')) {
          return event.touches && event.touches.length >= 2
        }
        // Allow all other events (mouse, etc)
        return true
      }))
    } else {
      // Desktop: normal zoom behavior
      svg.call(zoom)
    }
  }

  if (props.highlightedRegion) zoomToRegion(props.highlightedRegion)

  // Emit map loaded event
  emit('mapLoaded')
}

// 插圖框不超出主投影 (120.03°E, 22.95°N) 以西以南的範圍，該處主圖只有海面
const OFFSHORE_ORDER = ['連江縣', '金門縣']
const OFFSHORE_CORNER: [number, number] = [120.03, 22.95]

const drawOffshoreFrames = (
  features: GeoJSON.Feature[],
  projection: d3.GeoProjection,
  width: number,
  height: number,
) => {
  const insetPaths = new Map<string, d3.GeoPath<any, d3.GeoPermissibleObjects>>()
  offshoreBounds = new Map()
  const corner = projection(OFFSHORE_CORNER)
  if (!g || !corner) return insetPaths

  const pad = Math.max(4, width * 0.015)
  const gap = Math.max(4, height * 0.015)
  const availH = (height - pad - corner[1] - gap) / 2
  const frameW = Math.min(corner[0] - pad, availH * 1.8)
  const frameH = Math.min(availH, frameW * 0.9)
  const stackTop = height - pad - 2 * frameH - gap
  const left = corner[0] - frameW
  const fontSize = Math.max(9, Math.min(12, frameH * 0.16))
  const inner = Math.max(3, frameH * 0.08)
  if (frameH <= 0 || frameW <= 0) return insetPaths

  OFFSHORE_ORDER.forEach((name, i) => {
    const f = features.find(ft => ft.properties?.name === name)
    if (!f) return
    const top = stackTop + i * (frameH + gap)

    g!.append('rect')
      .attr('class', 'inset')
      .attr('x', left)
      .attr('y', top)
      .attr('width', frameW)
      .attr('height', frameH)
      .attr('rx', 2)
      .attr('fill', 'none')
      .attr('stroke', 'var(--color-earth-brown, #8B4513)')
      .attr('stroke-opacity', 0.4)
      .attr('stroke-width', 0.75)
      .attr('pointer-events', 'none')

    g!.append('text')
      .attr('class', 'inset')
      .attr('x', left + inner)
      .attr('y', top + inner)
      .attr('dominant-baseline', 'hanging')
      .attr('font-size', fontSize)
      .attr('fill', 'var(--color-earth-brown, #8B4513)')
      .attr('pointer-events', 'none')
      .text(name)

    const insetProjection = d3.geoMercator().fitExtent(
      [[left + inner, top + inner + fontSize * 1.3], [left + frameW - inner, top + frameH - inner]],
      f,
    )
    const insetPath = d3.geoPath().projection(insetProjection)
    insetPaths.set(name, insetPath)
    offshoreBounds.set(name, insetPath.bounds(f))
  })

  return insetPaths
}

// 廠區點位：淡紅實心圓點。淡紅 fill 對亮綠 highlight 亮度對比僅約 1:1（紅綠色弱
// 也難靠色相區辨），邊界由深色外圈承擔——surface-warm 對綠 6.8:1，亮度差對各型
// 色覺都成立；外徑 2r＋ring＝8px，與先前 × 記號同跨距
const MARKER_R = 3.25
const MARKER_RING = 1.5

const drawMarkers = () => {
  if (!markersG || !mapProjection) return
  const marks = markersG
    .selectAll<SVGCircleElement, MapMarker>('circle.factory-dot')
    .data(props.markers, d => `${d.經度},${d.緯度}`)

  marks.exit().remove()

  marks.enter()
    .append('circle')
    .attr('class', 'factory-dot')
    .attr('r', MARKER_R)
    .attr('fill', 'var(--color-accent-red-light, #FFA0A0)')
    .attr('stroke', 'var(--color-surface-warm, #213620)')
    .attr('stroke-width', MARKER_RING)
    .attr('opacity', 0)
    .merge(marks)
    .attr('transform', (d) => {
      const p = mapProjection!([d.經度, d.緯度])
      return p ? `translate(${p[0]}, ${p[1]})` : 'translate(-100, -100)'
    })
    .transition()
    .duration(200)
    .attr('opacity', 1)
}

const POINT_HIT_R = 6
const POINT_FOCUS_R = 7
const GUARD_PX = 4
const SEPARATION_M = 30
const SEPARATION_PX = 12
const EARTH_RADIUS_M = 6371008.8
const SOUTHMOST_LAT = 21.8 * Math.PI / 180
const ZOOM_STEP = 2

const pointScreen = (key: string): ScreenPoint | null => {
  const xy = pointXY.get(key)
  if (!xy || !svgRef.value) return null
  const box = svgRef.value.getBoundingClientRect()
  return { x: box.left + viewTransform.applyX(xy[0]), y: box.top + viewTransform.applyY(xy[1]) }
}

const pointsNear = (clientX: number, clientY: number): string[] => {
  const near: [string, number][] = []
  for (const key of pointXY.keys()) {
    const p = pointScreen(key)
    if (!p) continue
    const dist = Math.hypot(p.x - clientX, p.y - clientY)
    if (dist < POINT_HIT_R + 0.5) near.push([key, dist])
  }
  return near.sort((a, b) => a[1] - b[1]).map(([key]) => key)
}

const nearestPoint = (clientX: number, clientY: number): string | null => pointsNear(clientX, clientY)[0] ?? null

const zoomedIn = () => props.pinZoom && !!props.focusedRegion && zoomScale > fitScale * 1.001

const countyCursor = (d: any) => {
  if (!props.hoverHighlight || zoomedIn()) return 'default'
  const regionName = d.properties?.name
  const isValid = props.validRegions.length === 0 || props.validRegions.includes(regionName)
  return isValid ? 'pointer' : 'default'
}

const pointElement = (key: string) =>
  pointsG?.select<SVGGElement>(`g.factory-point[data-point-key="${CSS.escape(key)}"]`).node() ?? null

const activatePoint = (keys: string[], input: PointActivation['input'], pointer: ScreenPoint | null) => {
  const [key] = keys
  const anchor = key ? pointScreen(key) : null
  if (key && anchor) emit('pointActivate', { key, keys, input, anchor, pointer, zoomed: zoomedIn() })
}

const isHovered = (d: MapPoint) => d.key === hoveredKey || d.key === props.linkedPoint

const inView = (p: ScreenPoint) => {
  const box = svgRef.value?.getBoundingClientRect()
  return !!box
    && p.x >= Math.max(box.left, 0) && p.x <= Math.min(box.right, window.innerWidth)
    && p.y >= Math.max(box.top, 0) && p.y <= Math.min(box.bottom, window.innerHeight)
}

const showLinkedPoint = () => {
  const key = props.linkedPoint
  if (!key) return
  const anchor = pointScreen(key)
  if (anchor && inView(anchor)) emit('pointHover', key, anchor)
  else emit('pointLeave', key)
}

const hoverPoint = (key: string | null) => {
  if (key === hoveredKey) return
  if (hoveredKey) emit('pointLeave', hoveredKey)
  hoveredKey = key
  pointsG?.selectAll<SVGGElement, MapPoint>('g.factory-point').classed('hovered', isHovered)
  const anchor = key ? pointScreen(key) : null
  if (key && anchor) emit('pointHover', key, anchor)
}

const focusedPointKey = () => {
  const active = document.activeElement
  return active instanceof SVGGElement && pointsG?.node()?.contains(active) ? active.getAttribute('data-point-key') : null
}

const followPoints = () => {
  const focused = focusedPointKey()
  const anchor = focused && !panning && !pointerFocus ? pointScreen(focused) : null
  if (focused && anchor) emit('pointHover', focused, anchor)
  else if (focused) emit('pointLeave', focused)
  hoverPoint(null)
  showLinkedPoint()
}

const setRoving = (key: string | null) => {
  rovingKey = key
  pointsG?.selectAll<SVGGElement, MapPoint>('g.factory-point').attr('tabindex', d => (d.key === rovingKey && !props.pointsInert ? 0 : -1))
}

const revealPoint = (key: string) => {
  const p = pointScreen(key)
  if (!p || !svg || !zoom || !svgRef.value) return
  const box = svgRef.value.getBoundingClientRect()
  const mx = box.width / 4
  const my = box.height / 4
  if (p.x >= box.left + mx && p.x <= box.right - mx && p.y >= box.top + my && p.y <= box.bottom - my) return
  const xy = pointXY.get(key)!
  zoomAnchor = null
  zoom.translateTo(svg, xy[0], xy[1])
}

const moveFocus = (key: string, step: 'next' | 'prev' | 'first' | 'last') => {
  const keys = props.points.map(p => p.key)
  const i = keys.indexOf(key)
  const target = {
    next: keys[Math.min(keys.length - 1, i + 1)],
    prev: keys[Math.max(0, i - 1)],
    first: keys[0],
    last: keys[keys.length - 1],
  }[step]
  if (!target || target === key) return
  setRoving(target)
  pointElement(target)?.focus({ preventScroll: true })
}

const MOVE_KEYS: Record<string, 'next' | 'prev' | 'first' | 'last'> = {
  ArrowRight: 'next',
  ArrowDown: 'next',
  ArrowLeft: 'prev',
  ArrowUp: 'prev',
  Home: 'first',
  End: 'last',
}

const bindPointLayer = () => {
  if (!pointsG) return
  pointsG
    .on('mousemove', (event: MouseEvent) => {
      if (!panning) hoverPoint(nearestPoint(event.clientX, event.clientY))
    })
    .on('mouseleave', () => hoverPoint(null))
    .on('click', (event: MouseEvent) => {
      event.stopPropagation()
      if (Date.now() < suppressClickUntil) return
      const own = (event.target as Element).closest('g.factory-point')?.getAttribute('data-point-key') ?? null
      if (event.detail === 0) {
        if (own) activatePoint([own], 'keyboard', null)
        return
      }
      const near = pointsNear(event.clientX, event.clientY)
      const keys = near.length ? near : own ? [own] : []
      activatePoint(keys, 'mouse', { x: event.clientX, y: event.clientY })
    })
    .on('touchstart', (event: TouchEvent) => {
      pointTapOrigin = event.touches.length === 1
        ? { x: event.touches[0]!.clientX, y: event.touches[0]!.clientY }
        : null
    })
    .on('touchend', (event: TouchEvent) => {
      if (!pointTapOrigin) return
      const ct = event.changedTouches[0]
      const moved = !ct || Math.hypot(ct.clientX - pointTapOrigin.x, ct.clientY - pointTapOrigin.y) > 12
      pointTapOrigin = null
      if (moved) return
      const near = pointsNear(ct.clientX, ct.clientY)
      const own = (event.target as Element).closest('g.factory-point')?.getAttribute('data-point-key')
      const keys = near.length ? near : own ? [own] : []
      if (!keys.length) return
      suppressClickUntil = Date.now() + 700
      activatePoint(keys, 'touch', null)
    })
}

const sizePoints = () => {
  if (!pointsG) return
  pointsG.selectAll('circle.point-hit').attr('r', POINT_HIT_R / zoomScale)
  pointsG.selectAll('circle.point-dot').attr('r', MARKER_R / zoomScale)
  pointsG.selectAll('circle.point-halo, circle.point-focus').attr('r', POINT_FOCUS_R / zoomScale)
}

const drawPoints = () => {
  if (!pointsG || !mapProjection) return
  pointXY = new Map()
  for (const d of props.points) {
    const p = mapProjection([d.經度, d.緯度])
    if (p) pointXY.set(d.key, [p[0], p[1]])
  }
  if (hoveredKey && !pointXY.has(hoveredKey)) hoveredKey = null
  pointsG
    .attr('pointer-events', props.pointsInert ? 'none' : null)
    .attr('aria-hidden', props.pointsInert ? 'true' : null)

  const points = pointsG
    .selectAll<SVGGElement, MapPoint>('g.factory-point')
    .data([...props.points].reverse(), d => d.key)

  points.exit().remove()

  const entered = points.enter()
    .append('g')
    .attr('class', 'factory-point')
    .on('focus', function (this: SVGGElement, _event: FocusEvent, d: MapPoint) {
      if (rovingKey !== d.key) setRoving(d.key)
      if (pointerFocus) return
      revealPoint(d.key)
      if (window.scrollX !== pageScroll.x || window.scrollY !== pageScroll.y) {
        window.scrollTo(pageScroll.x, pageScroll.y)
        this.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
      const anchor = pointScreen(d.key)
      if (anchor) emit('pointHover', d.key, anchor)
    })
    .on('blur', (_event: FocusEvent, d: MapPoint) => emit('pointLeave', d.key))
    .on('keydown', (event: KeyboardEvent, d: MapPoint) => {
      const step = MOVE_KEYS[event.key]
      if (step) {
        event.preventDefault()
        moveFocus(d.key, step)
        return
      }
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      activatePoint([d.key], 'keyboard', null)
    })

  for (const ring of ['point-halo', 'point-focus']) {
    entered.append('circle')
      .attr('class', ring)
      .attr('fill', 'none')
      .attr('vector-effect', 'non-scaling-stroke')
  }
  entered.append('circle')
    .attr('class', 'point-hit')
    .attr('fill', 'transparent')
  entered.append('circle')
    .attr('class', 'point-dot')
    .attr('fill', 'var(--color-accent-red-light)')
    .attr('stroke', 'var(--color-surface-warm)')
    .attr('stroke-width', MARKER_RING)
    .attr('vector-effect', 'non-scaling-stroke')

  entered.merge(points)
    .attr('data-point-key', d => d.key)
    .attr('role', d => (d.count > 1 ? 'button' : 'link'))
    .attr('aria-label', d => d.label)
    .attr('aria-haspopup', d => (d.count > 1 ? 'dialog' : null))
    .attr('aria-expanded', d => (d.count > 1 ? String(d.expanded) : null))
    .classed('hovered', isHovered)
    .attr('transform', (d) => {
      const p = pointXY.get(d.key)
      return p ? `translate(${p[0]}, ${p[1]})` : 'translate(-100, -100)'
    })
    .order()

  setRoving(rovingKey && pointXY.has(rovingKey) ? rovingKey : props.points[0]?.key ?? null)
  sizePoints()
  setZoomLimits()
}

const trackPageScroll = () => {
  pageScroll = { x: window.scrollX, y: window.scrollY }
}

const trackPointerInput = (event: PointerEvent) => {
  pointerFocus = event.target instanceof Element && !!pointsG?.node()?.contains(event.target)
}

const MODALITY_KEYS = new Set(['Tab', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'])

const trackKeyInput = (event: KeyboardEvent) => {
  if (event.metaKey || event.ctrlKey || event.altKey || !MODALITY_KEYS.has(event.key)) return
  pointerFocus = false
}

const updateHighlight = () => {
  if (!g) return

  g.selectAll<SVGPathElement, any>('path.county')
    .attr('fill', (d: any) => {
      const regionName = d.properties?.name
      if (regionName === props.highlightedRegion || regionName === props.focusedRegion) {
        return 'var(--color-earth-brown, #8B4513)'
      }
      if (props.highlightedRegions.includes(regionName)) {
        return 'var(--color-green-pure, #04B300)'
      }
      return 'var(--color-surface-warm, #f5f5dc)'
    })
    .attr('stroke-width', (d: any) => {
      const regionName = d.properties?.name
      const isHighlighted = regionName === props.highlightedRegion ||
        regionName === props.focusedRegion ||
        props.highlightedRegions.includes(regionName)
      return isHighlighted ? 2 : 1
    })
}

const zoomToRegion = async (regionName: string) => {
  if (!g || !svg || !svgRef.value || !containerRef.value) return

  const container = containerRef.value
  const width = container.clientWidth
  const height = container.clientHeight

  const run = ++zoomRun
  zoomAnchor = null
  // Load TopoJSON data again for bounds calculation
  const topoData = await import('~/assets/tw-counties.json')
  if (run !== zoomRun) return
  const geoData = feature(
    topoData as unknown as Topology,
    (topoData as any).objects.map as GeometryCollection
  )

  // Find the feature for the region
  const regionFeature = geoData.features.find((f: any) => f.properties?.name === regionName)
  const insetBounds = offshoreBounds.get(regionName)
  if (!regionFeature && !insetBounds) return

  // Create projection
  const projection = d3.geoMercator()
    .fitSize([width, height], geoData)

  const path = d3.geoPath().projection(projection)

  // Get bounds of the region
  const bounds = insetBounds ?? path.bounds(regionFeature as any)
  const dx = bounds[1][0] - bounds[0][0]
  const dy = bounds[1][1] - bounds[0][1]
  const x = (bounds[0][0] + bounds[1][0]) / 2
  const y = (bounds[0][1] + bounds[1][1]) / 2
  
  const scale = Math.min(8, 0.5 / Math.max(dx / width, dy / height))
  const translate: [number, number] = [width / 2 - scale * x, height / 2 - scale * y]

  fitScale = scale
  fitBounds = bounds
  setZoomLimits()
  const showInsets = OFFSHORE_ORDER.includes(regionName)
  g.selectAll('.inset').style('display', () => (showInsets ? null : 'none'))

  // Animate zoom
  svg.transition()
    .duration(750)
    .call(
      zoom!.transform as any,
      d3.zoomIdentity.translate(translate[0], translate[1]).scale(scale)
    )
}

const resetZoom = () => {
  if (!svg || !zoom) return

  const run = ++zoomRun
  zoomAnchor = null
  fitScale = 1
  fitBounds = null
  setZoomLimits()
  svg.transition()
    .duration(750)
    .call(zoom.transform as any, d3.zoomIdentity)
    .on('end interrupt', () => {
      if (run === zoomRun) g?.selectAll('.inset').style('display', null)
    })
}

const setZoomLimits = () => {
  if (!zoom) return
  const min = props.pinZoom ? fitScale : 1
  const max = Math.max(maxScale, fitScale)
  zoom.scaleExtent([min, max])
  zoomMin.value = min
  zoomMax.value = max
  if (!props.pinZoom) return
  if (!fitBounds) {
    zoom.translateExtent([[-Infinity, -Infinity], [Infinity, Infinity]])
    return
  }
  let [[x0, y0], [x1, y1]] = fitBounds
  for (const [x, y] of pointXY.values()) {
    x0 = Math.min(x0, x)
    y0 = Math.min(y0, y)
    x1 = Math.max(x1, x)
    y1 = Math.max(y1, y)
  }
  const pad = Math.max(x1 - x0, y1 - y0) * 0.05
  zoom.translateExtent([[x0 - pad, y0 - pad], [x1 + pad, y1 + pad]])
}

const scaleStrokes = () => {
  if (!g) return
  const ratio = Math.min(1, fitScale / zoomScale)
  g.selectAll<SVGElement, unknown>('path.county, rect.inset').style('stroke-width', function () {
    return ratio < 1 ? `${Number(this.getAttribute('stroke-width')) * ratio}` : null
  })
}

const centralPoint = (): [number, number] | null => {
  const xy = [...pointXY.values()]
  if (!xy.length) return null
  const xs = xy.map(p => p[0])
  const ys = xy.map(p => p[1])
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2
  return xy.reduce((best, p) => (Math.hypot(p[0] - cx, p[1] - cy) < Math.hypot(best[0] - cx, best[1] - cy) ? p : best))
}

const zoomBy = (factor: number) => {
  if (!svg || !zoom) return
  const hadFocus = !!zoomControlsRef.value?.contains(document.activeElement)
  const run = svg.transition().duration(250)
  if (factor > 1 && zoomScale <= fitScale * 1.001) zoomAnchor = centralPoint()
  if (zoomAnchor) {
    const { width, height } = drawnSize
    const k = Math.max(zoomMin.value, Math.min(zoomMax.value, zoomScale * factor))
    const target = d3.zoomIdentity.translate(width / 2, height / 2).scale(k).translate(-zoomAnchor[0], -zoomAnchor[1])
    zoom.transform(run, zoom.constrain()(target, [[0, 0], [width, height]], zoom.translateExtent()))
  }
  else {
    zoom.scaleBy(run, factor)
  }
  run.on('end', () => nextTick(() => {
    const active = document.activeElement
    if (!hadFocus || (zoomControlsRef.value?.contains(active) && !(active as HTMLButtonElement).disabled)) return
    zoomControlsRef.value?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
  }))
}

watch(() => props.highlightedRegions, () => {
  updateHighlight()
}, { deep: true })

watch(() => props.markers, () => {
  drawMarkers()
}, { deep: true })

watch(() => [props.points, props.pointsInert], () => {
  drawPoints()
})

watch(() => props.linkedPoint, (_key, prev) => {
  pointsG?.selectAll<SVGGElement, MapPoint>('g.factory-point').classed('hovered', isHovered)
  if (prev) emit('pointLeave', prev)
  showLinkedPoint()
})

watch(() => props.highlightedRegion, async (newRegion) => {
  updateHighlight()

  // Zoom to highlighted region on desktop/tablet
  if (newRegion) {
    await nextTick()
    await zoomToRegion(newRegion)
  } else {
    resetZoom()
  }
})

watch(() => props.focusedRegion, async (newRegion) => {
  updateHighlight()
  
  if (newRegion && props.allowZoom) {
    await nextTick()
    await zoomToRegion(newRegion)
  } else if (!newRegion && props.allowZoom) {
    resetZoom()
  } else if (!newRegion && props.pinZoom && props.highlightedRegion) {
    await nextTick()
    await zoomToRegion(props.highlightedRegion)
  }
})

onMounted(() => {
  initMap()
  trackPageScroll()
  window.addEventListener('scroll', trackPageScroll, { passive: true })
  window.addEventListener('pointerdown', trackPointerInput, true)
  window.addEventListener('keydown', trackKeyInput, true)

  // The container can change size without a window resize (e.g. the phone carousel appearing below the map)
  resizeObserver = new ResizeObserver(() => {
    const el = containerRef.value
    if (!el || (el.clientWidth === drawnSize.width && el.clientHeight === drawnSize.height)) return
    initMap()
  })
  if (containerRef.value) resizeObserver.observe(containerRef.value)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('scroll', trackPageScroll)
  window.removeEventListener('pointerdown', trackPointerInput, true)
  window.removeEventListener('keydown', trackKeyInput, true)
})
</script>

<template>
  <div ref="containerRef" class="w-full h-full relative bg-surface-warm rounded-lg overflow-hidden">
    <svg ref="svgRef" class="block touch-none" />
    <div v-if="showZoomControls" ref="zoomControlsRef" class="zoom-controls absolute bottom-3 right-3 flex flex-col gap-1">
      <UButton
        icon="i-heroicons-plus-20-solid"
        color="neutral"
        variant="outline"
        size="sm"
        aria-label="放大地圖"
        :disabled="!canZoomIn"
        @click="zoomBy(ZOOM_STEP)"
      />
      <UButton
        icon="i-heroicons-minus-20-solid"
        color="neutral"
        variant="outline"
        size="sm"
        aria-label="縮小地圖"
        :disabled="!canZoomOut"
        @click="zoomBy(1 / ZOOM_STEP)"
      />
    </div>
  </div>
</template>

<style scoped>
svg :deep(.county) {
  transition: fill 0.2s ease, stroke-width 0.2s ease;
}

svg :deep(.factory-point) {
  cursor: pointer;
  outline: none;
}

svg :deep(.factory-point.hovered .point-dot),
svg :deep(.factory-point:focus-visible .point-dot) {
  fill: var(--color-pin-active);
}

svg :deep(.factory-point:focus-visible .point-halo) {
  stroke: var(--color-bg-surface);
  stroke-width: 5px;
}

svg :deep(.factory-point:focus-visible .point-focus) {
  stroke: var(--color-text-primary);
  stroke-width: 2px;
}

.zoom-controls :deep(button:focus-visible) {
  --tw-ring-shadow: inset 0 0 0 1px var(--ui-border-accented);
  outline: 2px solid var(--color-green-mint);
  outline-offset: 2px;
}
</style>
