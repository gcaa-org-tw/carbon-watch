<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch, resolveComponent } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import regionEmissionList from '~/assets/data/region-emission-list.json'
import regionFactoryList from '~/assets/data/region-factory-list.json'

interface RegionEmission {
  縣市: string
  總排放量: number
  總排放量佔比: number
  企業數: number
}

interface RegionFactory {
  管制編號: string
  廠名: string
  事業統編: string
  公司: string
  縣市: string
  總排放量: number
  經度?: number
  緯度?: number
}

interface LocatedFactory extends RegionFactory {
  經度: number
  緯度: number
}

interface ScreenPoint {
  x: number
  y: number
}

interface FactoryPoint {
  key: string
  經度: number
  緯度: number
  factories: LocatedFactory[]
}

interface PointTip extends ScreenPoint {
  key: string
  keys: string[]
}

interface PointActivation {
  key: string
  keys: string[]
  input: 'mouse' | 'touch' | 'keyboard'
  anchor: ScreenPoint
  pointer: ScreenPoint | null
  zoomed: boolean
}

const regions = regionEmissionList as RegionEmission[]
const NuxtLink = resolveComponent('NuxtLink')

const activeCardIndex = ref(0)
const highlightedRegion = ref<string | null>(null)
const selectedRegion = ref<string | null>(null)
const carouselRef = ref<HTMLDivElement | null>(null)
const cardsContainerRef = ref<HTMLDivElement | null>(null)
const isPhone = ref(false)
const blinkingRegion = ref<string | null>(null)
const mapLoaded = ref(false)
const hoveredRegion = ref<string | null>(null)
const hoverPos = ref({ x: 0, y: 0 })
const phoneFactoryListRef = ref<ComponentPublicInstance | null>(null)
const openingClick = ref<{ x: number, y: number } | null>(null)

const REVEAL_ROWS = 3
const GUARD_RADIUS = 4
const POINT_TIP_WIDTH = 360
const SAME_SITE_M = 30
const EARTH_RADIUS_M = 6371008.8
const pointYearLabel = `${DATA_YEAR} 年工廠排放量`

const previewTip = ref<PointTip | null>(null)
const openTip = ref<PointTip | null>(null)
const pointTipRef = ref<HTMLElement | null>(null)
const mapGuard = ref<ScreenPoint | null>(null)
let focusTipOnMeasure = false
let tipFromKeyboard = false
let cardHoverHold: ScreenPoint | null = null

const regionSlugMap: Record<string, string> = {
  '台北市': 'taipei',
  '新北市': 'new_taipei',
  '桃園市': 'taoyuan',
  '台中市': 'taichung',
  '台南市': 'tainan',
  '高雄市': 'kaohsiung',
  '基隆市': 'keelung_city',
  '新竹市': 'hsinchu_city',
  '嘉義市': 'chiayi_city',
  '新竹縣': 'hsinchu_county',
  '苗栗縣': 'miaoli',
  '彰化縣': 'changhua',
  '南投縣': 'nantou',
  '雲林縣': 'yunlin',
  '嘉義縣': 'chiayi_county',
  '屏東縣': 'pingtung',
  '宜蘭縣': 'yilan',
  '花蓮縣': 'hualien',
  '台東縣': 'taitung',
  '澎湖縣': 'penghu',
  '金門縣': 'kinmen',
  '連江縣': 'matsu',
}

const ALL_COUNTIES = Object.keys(regionSlugMap)

const localNetZeroUrl = computed(() => {
  if (!selectedRegion.value) return ''
  const slug = regionSlugMap[selectedRegion.value]
  return slug ? `https://localnetzero.gcaa.org.tw/r/${slug}` : ''
})

const companiesUrl = computed(() =>
  selectedRegion.value ? `/companies?region=${encodeURIComponent(selectedRegion.value)}` : ''
)

const validRegionNames = computed(() => regions.map(r => r.縣市))
const maxBars = computed(() => Math.max(...regions.map(r => r.總排放量佔比)))

const regionDataMap = Object.fromEntries(regions.map(r => [r.縣市, r]))

const mergedRegions = computed(() => {
  const withData = regions.map(r => ({ ...r, disabled: false }))
  const withoutData = ALL_COUNTIES
    .filter(name => !regionDataMap[name])
    .map(name => ({ 縣市: name, 總排放量: 0, 總排放量佔比: 0, 企業數: 0, disabled: true }))
  return [...withData, ...withoutData]
})

onMounted(() => {
  const checkViewport = () => {
    isPhone.value = window.innerWidth < 768
  }

  checkViewport()
  window.addEventListener('resize', checkViewport)

  const handleWheel = (e: WheelEvent) => {
    if (!cardsContainerRef.value) return
    const container = cardsContainerRef.value
    const isScrollingDown = e.deltaY > 0
    const isAtTop = container.scrollTop === 0
    const isAtBottom = container.scrollTop + container.clientHeight >= container.scrollHeight - 1
    if ((isScrollingDown && !isAtBottom) || (!isScrollingDown && !isAtTop)) {
      e.stopPropagation()
    }
  }

  cardsContainerRef.value?.addEventListener('wheel', handleWheel, { passive: false })

  return () => {
    window.removeEventListener('resize', checkViewport)
    cardsContainerRef.value?.removeEventListener('wheel', handleWheel)
  }
})

const hasMobileFocus = ref(false)

const focusedRegion = computed(() => {
  if (isPhone.value && hasMobileFocus.value && activeCardIndex.value >= 0) {
    return mergedRegions.value[activeCardIndex.value]?.縣市 || null
  }
  return null
})

const handleScroll = () => {
  if (!carouselRef.value || !isPhone.value) return
  const scrollLeft = carouselRef.value.scrollLeft
  const cardWidth = window.innerWidth * 0.7 + 16
  const newIndex = Math.round(scrollLeft / cardWidth)
  if (newIndex !== activeCardIndex.value) {
    hasMobileFocus.value = true
    activeCardIndex.value = newIndex
    // Keep the region actions in sync once the user has engaged with the map.
    if (selectedRegion.value) {
      selectedRegion.value = mergedRegions.value[newIndex]?.縣市 ?? null
    }
  }
}

// Mobile: surface the region actions + focus that county on the map and the
// carousel (mirrors the desktop click behaviour instead of navigating away).
const selectRegionOnMobile = async (regionName: string) => {
  selectedRegion.value = regionName
  const mergedIndex = mergedRegions.value.findIndex(r => r.縣市 === regionName)
  if (mergedIndex === -1) return
  hasMobileFocus.value = true
  activeCardIndex.value = mergedIndex
  await nextTick()
  const cardWidth = window.innerWidth * 0.7 + 16
  carouselRef.value?.scrollTo({ left: mergedIndex * cardWidth })
}

const revealPhoneFactoryList = () => {
  const el: unknown = phoneFactoryListRef.value?.$el
  if (!(el instanceof HTMLElement)) return
  const firstRow = el.querySelector('a')
  if (!firstRow) return
  const twoRowsBottom = firstRow.getBoundingClientRect().top + 2 * Number.parseFloat(getComputedStyle(firstRow).minHeight)
  const overflow = twoRowsBottom - window.innerHeight
  if (overflow > 0) window.scrollBy({ top: overflow, behavior: 'smooth' })
}

const handleCardClick = async (region: string, event: MouseEvent) => {
  if (isPhone.value) {
    if (selectedRegion.value === region) {
      selectedRegion.value = null
      return
    }
    await selectRegionOnMobile(region)
    revealPhoneFactoryList()
    return
  }
  const card = event.currentTarget as HTMLElement
  const cardTop = card.getBoundingClientRect().top
  openingClick.value = { x: event.clientX, y: event.clientY }
  selectedRegion.value = selectedRegion.value === region ? null : region
  highlightedRegion.value = selectedRegion.value
  if (!selectedRegion.value) holdCardHover(event)
  await nextTick()
  const container = cardsContainerRef.value
  if (!container) return
  container.scrollTop += card.getBoundingClientRect().top - cardTop
  if (selectedRegion.value === region) revealFactoryListStart(card, container)
}

const revealFactoryListStart = (card: HTMLElement, container: HTMLElement) => {
  const rows = card.querySelectorAll('.factory-row')
  const lastRow = rows[Math.min(REVEAL_ROWS, rows.length) - 1]
  if (!lastRow) return
  const overflow = Math.ceil(lastRow.getBoundingClientRect().bottom - container.getBoundingClientRect().bottom)
  if (overflow > 0) container.scrollBy({ top: overflow, behavior: 'smooth' })
}

const handleMapClick = async (regionName: string, pointer: ScreenPoint | null = null) => {
  mapGuard.value = pointer
  if (isPhone.value) {
    await selectRegionOnMobile(regionName)
    return
  }

  if (selectedRegion.value === regionName) {
    selectedRegion.value = null
    highlightedRegion.value = null
    return
  }

  selectedRegion.value = regionName
  highlightedRegion.value = regionName
  openingClick.value = null
  nextTick(() => scrollCardIntoView(regionName))

  const regionIndex = regions.findIndex(r => r.縣市 === regionName)
  if (regionIndex === -1) return

  blinkingRegion.value = regionName

  setTimeout(() => { blinkingRegion.value = null }, 3000)
}

const handleCardHover = (regionName: string | null) => {
  if (!isPhone.value && !selectedRegion.value && !cardHoverHold) {
    highlightedRegion.value = regionName
  }
}

const handleCardFocus = (regionName: string) => {
  cardHoverHold = null
  handleCardHover(regionName)
}

const handleCardBlur = (event: FocusEvent) => {
  const item = (event.currentTarget as HTMLElement).closest('[data-region-index]')
  if (!item?.matches(':hover')) handleCardHover(null)
}

const holdCardHover = (event: MouseEvent) => {
  cardHoverHold = { x: event.clientX, y: event.clientY }
}

const releaseCardHover = (event: MouseEvent) => {
  if (cardHoverHold && (event.clientX !== cardHoverHold.x || event.clientY !== cardHoverHold.y)) cardHoverHold = null
}

const releasePin = (event: MouseEvent) => {
  holdCardHover(event)
  selectedRegion.value = null
  highlightedRegion.value = null
}

const scrollCardIntoView = (regionName: string) => {
  const index = mergedRegions.value.findIndex(r => r.縣市 === regionName)
  const cardElement = document.querySelector(`[data-region-index="${index}"]`) as HTMLElement | null
  const container = cardsContainerRef.value
  if (!cardElement || !container) return
  const top = cardElement.offsetTop - container.offsetTop
  const bottom = top + cardElement.offsetHeight
  if (top >= container.scrollTop && bottom <= container.scrollTop + container.clientHeight) return
  const scrollTop = top - (container.clientHeight / 2) + (cardElement.offsetHeight / 2)
  container.scrollTo({ top: Math.max(0, scrollTop), behavior: 'smooth' })
}

const handleMapHover = (regionName: string, clientX: number, clientY: number) => {
  if (isPhone.value) return
  hoverPos.value = { x: clientX, y: clientY }
  if (hoveredRegion.value === regionName) return
  hoveredRegion.value = regionName
  if (!selectedRegion.value) scrollCardIntoView(regionName)
}

const handleMapLeave = () => {
  hoveredRegion.value = null
}

const hoverShare = computed(() => {
  if (!hoveredRegion.value) return ''
  const p = regionDataMap[hoveredRegion.value]?.總排放量佔比 ?? 0
  if (p <= 0) return '無製造業排碳大戶'
  return `佔全台製造業排放 ${p < 0.1 ? '<0.1' : p.toFixed(1)}%`
})

const metersApart = (a: LocatedFactory, b: LocatedFactory) => {
  const toRad = Math.PI / 180
  const dx = (b.經度 - a.經度) * toRad * Math.cos((a.緯度 + b.緯度) / 2 * toRad)
  const dy = (b.緯度 - a.緯度) * toRad
  return Math.hypot(dx, dy) * EARTH_RADIUS_M
}

const groupSameSites = (factories: LocatedFactory[]) => {
  const groups: LocatedFactory[][] = []
  const rest = [...factories]
  while (rest.length) {
    const group = rest.splice(0, 1)
    for (let i = 0; i < group.length; i++) {
      for (let j = rest.length - 1; j >= 0; j--) {
        if (metersApart(group[i]!, rest[j]!) <= SAME_SITE_M) group.push(...rest.splice(j, 1))
      }
    }
    groups.push(group)
  }
  return groups
}

const pointRegion = computed(() => selectedRegion.value ?? (isPhone.value ? null : highlightedRegion.value))

const factoryPoints = computed<FactoryPoint[]>(() => {
  if (!pointRegion.value) return []
  const located = (regionFactoryList as RegionFactory[]).filter(
    (f): f is LocatedFactory => f.縣市 === pointRegion.value && f.經度 !== undefined && f.緯度 !== undefined,
  )
  const total = (p: FactoryPoint) => p.factories.reduce((sum, f) => sum + f.總排放量, 0)
  return groupSameSites(located)
    .map((group) => {
      const factories = [...group].sort((a, b) => b.總排放量 - a.總排放量)
      const lead = factories[0]!
      return { key: `${lead.經度},${lead.緯度}`, 經度: lead.經度, 緯度: lead.緯度, factories }
    })
    .sort((a, b) => total(b) - total(a))
})

const mapPoints = computed(() =>
  factoryPoints.value.map((p) => {
    const names = p.factories.map(f => `${f.公司} ${f.廠名} ${formatEmissions(f.總排放量)}`).join('、')
    return {
      key: p.key,
      經度: p.經度,
      緯度: p.緯度,
      count: p.factories.length,
      label: p.factories.length > 1 ? `${p.factories.length} 座工廠：${names}` : names,
      expanded: openTip.value?.key === p.key,
    }
  })
)

const linkedFactory = ref<string | null>(null)

const linkedPoint = computed(() =>
  linkedFactory.value ? factoryPoints.value.find(p => p.factories.some(f => f.管制編號 === linkedFactory.value))?.key ?? null : null
)

const activeTip = computed(() => openTip.value ?? previewTip.value)

const focusRoute = (ubn: string) => ({ path: '/companies/', query: { focus: ubn } })

const tipRows = computed(() => {
  const keys = activeTip.value?.keys ?? []
  const factories = factoryPoints.value.filter(p => keys.includes(p.key)).flatMap(p => p.factories)
  return factories.sort((a, b) => b.總排放量 - a.總排放量).map(f => ({
    key: f.管制編號,
    公司: f.公司,
    廠名: f.廠名,
    排放量: formatEmissions(f.總排放量),
    to: focusRoute(f.事業統編),
  }))
})

const atMapGuard = (pointer: ScreenPoint) =>
  mapGuard.value !== null
  && Math.abs(pointer.x - mapGuard.value.x) <= GUARD_RADIUS
  && Math.abs(pointer.y - mapGuard.value.y) <= GUARD_RADIUS

const releaseMapGuard = (event: MouseEvent) => {
  if (mapGuard.value && !atMapGuard({ x: event.clientX, y: event.clientY })) mapGuard.value = null
}

const handlePointHover = (key: string, anchor: ScreenPoint) => {
  previewTip.value = { key, keys: [key], ...anchor }
}

const handlePointLeave = (key: string) => {
  if (previewTip.value?.key === key) previewTip.value = null
}

const focusPoint = (key: string) => {
  const el = document.querySelector(`.factory-point[data-point-key="${CSS.escape(key)}"]`)
  if (el instanceof SVGElement) el.focus({ preventScroll: true })
}

const closeOpenTip = (refocus = false) => {
  const key = openTip.value?.key
  openTip.value = null
  if (!refocus || !key) return
  focusPoint(key)
  previewTip.value = null
}

const focusTipLink = () => {
  const link = pointTipRef.value?.querySelector('a')
  link?.focus({ preventScroll: true })
  return !!link && document.activeElement === link
}

const handleTipMeasured = async () => {
  if (!focusTipOnMeasure) return
  focusTipOnMeasure = false
  await nextTick()
  focusTipLink()
}

const handlePointActivate = async ({ key, keys, input, anchor, pointer, zoomed }: PointActivation) => {
  const point = factoryPoints.value.find(p => p.key === key)
  if (!point) return
  if (pointer && !zoomed && atMapGuard(pointer)) {
    if (selectedRegion.value) handleMapClick(selectedRegion.value, pointer)
    return
  }
  if (openTip.value?.key === key) {
    closeOpenTip(input === 'keyboard')
    return
  }
  const [only] = point.factories
  if (input !== 'touch' && keys.length === 1 && point.factories.length === 1 && only) {
    await navigateTo(focusRoute(only.事業統編))
    return
  }
  previewTip.value = null
  openTip.value = { key, keys, ...anchor }
  tipFromKeyboard = input === 'keyboard'
  if (input !== 'keyboard') return
  await nextTick()
  focusTipOnMeasure = !focusTipLink()
}

const handleTipKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Tab' || !openTip.value || !pointTipRef.value) return
  const links = pointTipRef.value.querySelectorAll('a, button')
  const edge = event.shiftKey ? links[0] : links[links.length - 1]
  if (document.activeElement !== edge) return
  event.preventDefault()
  closeOpenTip(true)
}

const handleDocumentPointerDown = (event: PointerEvent) => {
  if (!openTip.value || !(event.target instanceof Element)) return
  if (pointTipRef.value?.contains(event.target) || event.target.closest('.factory-point')) return
  closeOpenTip()
}

const handleDocumentKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape') return
  if (openTip.value) closeOpenTip(true)
  else previewTip.value = null
}

const clearPointTips = () => {
  previewTip.value = null
  openTip.value = null
}

const handleWindowScroll = () => {
  const active = document.activeElement
  const key = previewTip.value?.key
  if (!openTip.value && key && active instanceof SVGElement && active.getAttribute('data-point-key') === key) {
    const box = active.getBoundingClientRect()
    previewTip.value = { key, keys: [key], x: box.left + box.width / 2, y: box.top + box.height / 2 }
    return
  }
  clearPointTips()
}

const handleViewChange = () => {
  openTip.value = null
}

watch(selectedRegion, clearPointTips)
watch([selectedRegion, isPhone], () => {
  linkedFactory.value = null
})

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown, true)
  document.addEventListener('keydown', handleDocumentKeydown)
  window.addEventListener('scroll', handleWindowScroll, { passive: true })
  window.addEventListener('resize', clearPointTips)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown, true)
  document.removeEventListener('keydown', handleDocumentKeydown)
  window.removeEventListener('scroll', handleWindowScroll)
  window.removeEventListener('resize', clearPointTips)
})

const handleMapLoaded = () => {
  mapLoaded.value = true
  if (isPhone.value && carouselRef.value) {
    carouselRef.value.scrollLeft = 0
  }
}

const showMobileCarousel = computed(() => isPhone.value && mapLoaded.value)

const heatItems = [
  { label: '≥ 20%',           color: 'var(--color-heat-6)' },
  { label: '10–20%',          color: 'var(--color-heat-5)' },
  { label: '5–10%',           color: 'var(--color-heat-4)' },
  { label: '2–5%',            color: 'var(--color-heat-3)' },
  { label: '0.5–2%',          color: 'var(--color-heat-2)' },
  { label: '< 0.5%',          color: 'var(--color-heat-1)' },
  { label: '無製造業排碳大戶', color: 'var(--color-heat-0)' },
]
</script>

<template>
  <section class="region-section">
    <div class="section-head">
      <h2>各縣市排碳大戶排放量</h2>
    </div>

    <!-- Desktop layout -->
    <div v-if="!isPhone" class="map-layout">
      <div ref="cardsContainerRef" class="region-list wide-scrollbar-mouse" @mousemove="releaseCardHover">
        <div
          v-for="(region, index) in mergedRegions"
          :key="region.縣市"
          :data-region-index="index"
          :class="{ pinned: selectedRegion === region.縣市 }"
          v-bind="region.disabled ? {} : {
            onClick: (event: MouseEvent) => handleCardClick(region.縣市, event),
            onMouseenter: () => handleCardHover(region.縣市),
            onMouseleave: () => handleCardHover(null),
          }"
        >
          <div class="relative">
            <RegionEmissionCard
              :縣市="region.縣市"
              :總排放量="region.總排放量"
              :總排放量佔比="region.總排放量佔比"
              :企業數="region.企業數"
              :max-bars="maxBars"
              :is-active="(selectedRegion ?? hoveredRegion ?? highlightedRegion) === region.縣市"
              :should-blink="blinkingRegion === region.縣市"
              :disabled="region.disabled"
              v-bind="region.disabled ? {} : { role: 'button', tabindex: 0, 'aria-pressed': selectedRegion === region.縣市 }"
              @keydown.enter.space.prevent="($event.currentTarget as HTMLElement).click()"
              @focus="handleCardFocus(region.縣市)"
              @blur="handleCardBlur"
            />
            <UButton
              v-if="selectedRegion === region.縣市"
              icon="i-heroicons-x-mark-20-solid"
              color="neutral"
              variant="ghost"
              size="xs"
              aria-label="取消選取"
              class="pin-close absolute right-2 top-1/2 -translate-y-1/2"
              @click.stop="releasePin"
            />
          </div>
          <RegionFactoryList
            v-if="selectedRegion === region.縣市"
            :縣市="region.縣市"
            :opening-click="openingClick"
            @click.stop
            @row-hover="linkedFactory = $event"
          />
        </div>
      </div>
      <div class="map-container" @mousemove="releaseMapGuard">
        <div v-if="selectedRegion" class="region-actions">
          <div class="rname">{{ selectedRegion }}</div>
          <NuxtLink :to="companiesUrl" class="btn-act">
            排碳大戶氣候績效表現
          </NuxtLink>
          <a
            v-if="localNetZeroUrl"
            :href="localNetZeroUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-act"
          >
            地方淨零觀測站<UIcon name="i-heroicons-arrow-top-right-on-square-20-solid" class="ext" aria-hidden="true" />
          </a>
        </div>
        <TaiwanMap
          :highlighted-region="highlightedRegion"
          :focused-region="selectedRegion"
          :allow-zoom="false"
          :pin-zoom="true"
          :valid-regions="validRegionNames"
          :points="mapPoints"
          :points-inert="!selectedRegion"
          :linked-point="linkedPoint"
          @region-click="handleMapClick"
          @region-hover="handleMapHover"
          @region-leave="handleMapLeave"
          @map-loaded="handleMapLoaded"
          @point-hover="handlePointHover"
          @point-leave="handlePointLeave"
          @point-activate="handlePointActivate"
          @view-change="handleViewChange"
        />
      </div>
    </div>

    <!-- Mobile layout -->
    <div v-else class="flex flex-col gap-4" style="height: calc(80vh - 6rem);">
      <div class="mobile-map" :class="showMobileCarousel ? 'flex-1 min-h-0' : 'flex-1'" @mousemove="releaseMapGuard">
        <div v-if="selectedRegion" class="region-actions">
          <div class="rname">{{ selectedRegion }}</div>
          <NuxtLink :to="companiesUrl" class="btn-act">
            排碳大戶氣候績效表現
          </NuxtLink>
          <a
            v-if="localNetZeroUrl"
            :href="localNetZeroUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-act"
          >
            地方淨零觀測站<UIcon name="i-heroicons-arrow-top-right-on-square-20-solid" class="ext" aria-hidden="true" />
          </a>
        </div>
        <TaiwanMap
          :focused-region="focusedRegion"
          :allow-zoom="true"
          :valid-regions="validRegionNames"
          :points="mapPoints"
          @region-click="handleMapClick"
          @map-loaded="handleMapLoaded"
          @point-activate="handlePointActivate"
          @view-change="handleViewChange"
        />
      </div>
      <div
        v-show="showMobileCarousel"
        ref="carouselRef"
        class="wide-scrollbar-mouse flex-shrink-0 flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-4 pt-2"
        style="-webkit-overflow-scrolling: touch;"
        @scroll="handleScroll"
      >
        <div
          v-for="(region, index) in mergedRegions"
          :key="region.縣市"
          :data-region-index="index"
          class="flex-none snap-start"
          style="flex: 0 0 70vw;"
          v-bind="region.disabled ? {} : { onClick: (event: MouseEvent) => handleCardClick(region.縣市, event) }"
        >
          <RegionEmissionCard
            :縣市="region.縣市"
            :總排放量="region.總排放量"
            :總排放量佔比="region.總排放量佔比"
            :企業數="region.企業數"
            :max-bars="maxBars"
            :is-active="index === activeCardIndex"
            :disabled="region.disabled"
            v-bind="region.disabled ? {} : { role: 'button', tabindex: 0, 'aria-pressed': selectedRegion === region.縣市 }"
            @keydown.enter.space.prevent="($event.currentTarget as HTMLElement).click()"
          />
        </div>
      </div>
    </div>

    <RegionFactoryList
      v-if="isPhone && selectedRegion"
      ref="phoneFactoryListRef"
      :縣市="selectedRegion"
      collapsible
      class="mt-4"
    />

    <!-- Heat legend — 放在地圖下方 -->
    <div class="heat-legend">
      <span class="heat-label">佔全台製造業排放</span>
      <div v-for="item in heatItems" :key="item.label" class="heat-item">
        <span class="heat-chip" :style="{ background: item.color }" />
        {{ item.label }}
      </div>
    </div>

    <MapTooltip
      v-if="hoveredRegion"
      :x="hoverPos.x"
      :y="hoverPos.y"
      class="bg-surface-warm text-earth-brown px-3 py-2"
    >
      <div class="font-semibold text-green-mint text-sm whitespace-nowrap">{{ hoveredRegion }}</div>
      <div class="text-xs text-earth-brown mt-0.5 whitespace-nowrap">{{ hoverShare }}</div>
    </MapTooltip>

    <MapTooltip
      v-if="activeTip && tipRows.length"
      :x="activeTip.x"
      :y="activeTip.y"
      :max-width="POINT_TIP_WIDTH"
      measure
      :interactive="openTip !== null"
      class="wide-scrollbar-mouse bg-surface-warm text-earth-brown"
      @keydown="handleTipKeydown"
      @measured="handleTipMeasured"
    >
      <div ref="pointTipRef" :role="openTip ? 'dialog' : undefined" :aria-label="openTip ? pointYearLabel : undefined">
        <div class="sticky top-0 z-10 flex items-center justify-between gap-3 px-3 py-2 bg-surface-mint border-b border-earth-brown/20 rounded-t-lg text-xs whitespace-nowrap">
          <span>{{ pointYearLabel }}</span>
          <span class="flex items-center gap-2">
            <span v-if="tipRows.length > 1">{{ tipRows.length }} 座</span>
            <UButton
              v-if="openTip"
              icon="i-heroicons-x-mark-20-solid"
              color="neutral"
              variant="ghost"
              size="xs"
              aria-label="關閉"
              class="tip-close -my-1"
              @click="closeOpenTip(tipFromKeyboard)"
            />
          </span>
        </div>
        <ul>
          <li v-for="row in tipRows" :key="row.key" class="border-t border-earth-brown/15 first:border-t-0">
            <component
              :is="openTip ? NuxtLink : 'div'"
              v-bind="openTip ? { to: row.to } : {}"
              class="point-tip-row flex items-center gap-3 px-3 py-1.5"
            >
              <span class="flex flex-col flex-1 min-w-0">
                <span class="font-semibold text-green-mint text-sm">{{ row.公司 }}</span>
                <span class="text-xs">{{ row.廠名 }}</span>
              </span>
              <span class="text-xs tabular-nums font-medium whitespace-nowrap">{{ row.排放量 }}</span>
              <UIcon v-if="openTip" name="i-heroicons-chevron-right-20-solid" class="shrink-0" aria-hidden="true" />
            </component>
          </li>
        </ul>
      </div>
    </MapTooltip>
  </section>
</template>

<style scoped>
.region-section {
  padding: 56px 64px;
  border-top: 1px solid transparent;
  background: linear-gradient(var(--color-bg-border), var(--color-bg-border)) top / calc(100% - 128px) 1px no-repeat border-box;
}

.section-head {
  margin-bottom: 22px;
}

.heat-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  align-items: center;
  margin-top: 16px;
  padding: 11px 16px;
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-bg-border);
  border-radius: 8px;
}

.heat-label {
  font-size: 11px;
  color: var(--color-text-muted);
  margin-right: 2px;
}

.heat-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--color-text-secondary);
  font-family: 'IBM Plex Mono', monospace;
}

.heat-chip {
  width: 22px;
  height: 10px;
  border-radius: 2px;
  flex-shrink: 0;
}

.heat-item:last-child .heat-chip {
  border: 1px solid var(--color-bg-hover);
}

.section-head h2 {
  font-size: 22px;
  font-weight: 700;
  color: var(--color-text-primary);
  letter-spacing: -0.015em;
}

.map-layout {
  display: grid;
  grid-template-columns: 360px 1fr;
  border: 1px solid var(--color-bg-border);
  border-radius: 12px;
  overflow: hidden;
}

.region-list {
  border-right: 1px solid var(--color-bg-border);
  overflow-y: auto;
  max-height: 720px;
  background: var(--color-bg-surface);
}

.pinned :deep(.region-item) {
  padding-right: 44px;
}

.pinned :deep(.pin-close) {
  color: var(--color-text-secondary);
}

.pinned :deep(.pin-close:hover),
.pinned :deep(.pin-close:focus-visible) {
  color: var(--color-text-primary);
  background: var(--color-bg-overlay);
}

.pinned :deep(.pin-close:focus-visible) {
  outline: 2px solid var(--color-green-mint);
  outline-offset: 2px;
}

:deep(.tip-close:focus-visible) {
  color: var(--color-text-primary);
  background: var(--color-bg-overlay);
  outline: 2px solid var(--color-green-mint);
  outline-offset: 2px;
}

@media not all and (hover: hover) and (pointer: fine) {
  .region-list::-webkit-scrollbar {
    width: 4px;
  }

  .region-list::-webkit-scrollbar-track {
    background: transparent;
  }

  .region-list::-webkit-scrollbar-thumb {
    background: var(--color-bg-border);
    border-radius: 2px;
  }
}

.map-container {
  background: var(--color-bg-surface);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
}

.mobile-map {
  position: relative;
}

.region-actions {
  position: absolute;
  top: 20px;
  left: 24px;
  z-index: 5;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
}

.rname {
  font-size: 13px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: 2px;
}

.btn-act {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--color-bg-elevated);
  color: var(--color-green-spring);
  border: 1px solid var(--color-green-forest);
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;
  text-decoration: none;
}

.btn-act:hover {
  background: var(--color-bg-overlay);
  border-color: var(--color-green-pure);
}

.ext {
  width: 0.85em;
  height: 0.85em;
}

a.point-tip-row {
  text-decoration: none;
}

a.point-tip-row:hover,
a.point-tip-row:focus-visible {
  background: var(--color-bg-overlay);
}

a.point-tip-row:focus-visible {
  outline: 2px solid var(--color-green-spring);
  outline-offset: -2px;
}

@media (max-width: 900px) {
  .region-section {
    padding: 40px 24px;
    background-size: calc(100% - 48px) 1px;
  }

  .region-actions {
    top: 12px;
    left: 14px;
  }
}
</style>
