<script setup lang="ts">
import { ref, computed, watch, nextTick, type ComponentPublicInstance } from 'vue'
import { COAL_YEARS, coalValueOf, type CoalMapData, type CoalMapFactory } from '~/types/coalMap'

interface Props {
  data: CoalMapData
}

const props = defineProps<Props>()

const meta = props.data.meta
const factories = props.data.factories

const selectedYear = ref<number>(COAL_YEARS[COAL_YEARS.length - 1]!)

const yearTab = computed({
  get: () => String(selectedYear.value),
  set: (value: string) => {
    selectedYear.value = Number(value)
  },
})

const yearItems = COAL_YEARS.map(y => ({ label: `${y} 年`, value: String(y) }))

const yearTabsUi = {
  list: 'bg-bg-elevated ring ring-inset ring-bg-border',
  indicator: 'bg-green-forest shadow-none',
  trigger: 'data-[state=inactive]:text-text-muted hover:data-[state=inactive]:not-disabled:text-text-secondary data-[state=active]:text-text-primary',
}

// Categorical palette validated against the site surface #1A2C1A
// (dataviz six-checks: lightness band, chroma floor, CVD ΔE 23.7, contrast ≥ 3:1).
// Assigned to industries in meta.業別排序 fixed order — never re-derived on filter.
const PALETTE = ['#3987e5', '#199e70', '#c98500', '#9085e9', '#e66767', '#d55181', '#d95926']
const colorByIndustry: Record<string, string> = Object.fromEntries(
  meta.業別排序.map((industry, i) => [industry, PALETTE[i % PALETTE.length] ?? '#898781'])
)

// Pills highlight: empty selection = everything shown at full strength;
// clicking a pill highlights that industry (others dim on the map and drop
// out of the lists); clicking again un-highlights it.
const selectedIndustries = ref<Set<string>>(new Set())

const toggleIndustry = (industry: string) => {
  const next = new Set(selectedIndustries.value)
  if (next.has(industry)) {
    next.delete(industry)
  } else {
    next.add(industry)
  }
  selectedIndustries.value = next
}

const resetIndustries = () => {
  selectedIndustries.value = new Set()
}

const isHighlighted = (industry: string) =>
  selectedIndustries.value.size === 0 || selectedIndustries.value.has(industry)

const activeInYear = computed(() =>
  factories.filter(f => coalValueOf(f, selectedYear.value) > 0)
)

const industryCounts = computed<Record<string, number>>(() => {
  const counts: Record<string, number> = {}
  for (const f of activeInYear.value) {
    counts[f.業別] = (counts[f.業別] ?? 0) + 1
  }
  return counts
})

const companyCount = computed(() => new Set(activeInYear.value.map(f => f.事業統編)).size)

const totalTonnes = computed(() =>
  activeInYear.value.reduce((sum, f) => sum + coalValueOf(f, selectedYear.value), 0)
)

// Bubble scale anchors on the max across all selectable years so sizes stay
// comparable between years and filtering never resizes survivors
const maxValue = Math.max(
  ...factories.flatMap(f => COAL_YEARS.map(y => coalValueOf(f, y)))
)

// Map dots: >0 in the selected year only. All dots stay on the map —
// highlight dimming happens inside CoalFactoryMap.
const dotFactories = activeInYear

const top10 = computed(() =>
  activeInYear.value
    .filter(f => isHighlighted(f.業別))
    .sort((a, b) => coalValueOf(b, selectedYear.value) - coalValueOf(a, selectedYear.value))
    .slice(0, 10)
)

type TextSortKey = '廠名' | '公司簡稱' | '業別' | '縣市'
type TableSortKey = TextSortKey | number

const TEXT_COLUMNS: Array<{ key: TextSortKey, label: string }> = [
  { key: '廠名', label: '廠名' },
  { key: '公司簡稱', label: '所屬企業' },
  { key: '業別', label: '業別' },
  { key: '縣市', label: '縣市' },
]

const sortKey = ref<TableSortKey | null>(null)
const sortDir = ref<'asc' | 'desc'>('desc')
const activeSortKey = computed<TableSortKey>(() => sortKey.value ?? selectedYear.value)

const setSort = (key: TableSortKey) => {
  if (activeSortKey.value === key) {
    sortDir.value = sortDir.value === 'desc' ? 'asc' : 'desc'
  } else {
    sortDir.value = typeof key === 'number' ? 'desc' : 'asc'
  }
  sortKey.value = key
}

const sortArrow = (key: TableSortKey): string =>
  activeSortKey.value === key ? (sortDir.value === 'desc' ? '↓' : '↑') : ''

const tableRows = computed(() => {
  const key = activeSortKey.value
  const dir = sortDir.value === 'asc' ? 1 : -1
  const rows = factories.filter(f => isHighlighted(f.業別) && COAL_YEARS.some(y => coalValueOf(f, y) > 0))
  if (typeof key !== 'number') {
    return rows.sort((a, b) =>
      zhCollator.compare(a[key], b[key]) * dir
      || coalValueOf(b, selectedYear.value) - coalValueOf(a, selectedYear.value)
    )
  }
  const tieBreakYears = [...COAL_YEARS].reverse().filter(y => y !== key)
  return rows.sort((a, b) => {
    const av = coalValueOf(a, key)
    const bv = coalValueOf(b, key)
    if ((av > 0) !== (bv > 0)) return av > 0 ? -1 : 1
    if (av !== bv) return (av - bv) * dir
    for (const y of tieBreakYears) {
      const diff = coalValueOf(b, y) - coalValueOf(a, y)
      if (diff !== 0) return diff
    }
    return 0
  })
})

const selected = ref<CoalMapFactory | null>(null)
const top10ItemRefs = ref<Record<string, HTMLLIElement | null>>({})

const setTop10ItemRef = (cno: string, el: Element | ComponentPublicInstance | null) => {
  top10ItemRefs.value[cno] = el instanceof HTMLLIElement ? el : null
}

const isSelectedInTop10 = computed(() =>
  Boolean(selected.value && top10.value.some(f => f.管制編號 === selected.value?.管制編號)),
)

watch(selectedIndustries, () => {
  if (selected.value && !isHighlighted(selected.value.業別)) selected.value = null
})

const selectedIndustriesText = computed(() =>
  meta.業別排序.filter(industry => selectedIndustries.value.has(industry)).join('、')
)

const tableTitle = computed(() =>
  selectedIndustriesText.value ? `${selectedIndustriesText.value}用煤工廠` : '全部用煤工廠'
)

const handleSelect = async (factory: CoalMapFactory) => {
  const next = selected.value?.管制編號 === factory.管制編號 ? null : factory
  selected.value = next
  if (next && top10.value.some(f => f.管制編號 === next.管制編號)) {
    await nextTick()
    top10ItemRefs.value[next.管制編號]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
}

// Hover tooltip
const TOOLTIP_MAX_WIDTH = 300
const TOOLTIP_FLIP_HEIGHT = 120
const hovered = ref<CoalMapFactory | null>(null)
const mousePos = ref<{ x: number, y: number }>({ x: 0, y: 0 })

const handleHover = (factory: CoalMapFactory, clientX: number, clientY: number) => {
  hovered.value = factory
  mousePos.value = { x: clientX, y: clientY }
}

const handleLeave = () => {
  hovered.value = null
}

watch(selectedYear, () => {
  hovered.value = null
})

const isStreetLevel = (f: CoalMapFactory) => f.座標來源.startsWith('OSM')
</script>

<template>
  <div class="py-4">
    <!-- Header -->
    <div class="mb-8">
      <h1 class="text-2xl leading-normal tracking-[-0.015em] font-bold text-text-primary mb-4">
        依用煤查詢
      </h1>
      <p class="text-[13px] text-earth-brown max-w-3xl leading-relaxed">
        {{ selectedYear }} 年，{{ companyCount }} 家排碳大戶共 {{ activeInYear.length }} 座工廠申報用煤，合計{{ formatApprox(totalTonnes) }}公噸。點大小代表該廠 {{ selectedYear }} 年的用煤量，顏色代表產業別。
      </p>
      <p class="text-[13px] text-earth-brown mt-3 max-w-3xl">
        範疇說明：本地圖僅涵蓋排碳大戶（本站追蹤的製造業排碳大戶）的用煤工廠，不含電力業；全台工業用煤另有約百家非排碳大戶的小型用煤工廠，合計約佔工業用煤總量 1%。
      </p>
    </div>

    <!-- Year switch -->
    <div class="flex items-center gap-3 mb-6">
      <span class="text-sm text-earth-brown/80 shrink-0">年度</span>
      <UTabs
        v-model="yearTab"
        :items="yearItems"
        :content="false"
        size="sm"
        :ui="yearTabsUi"
        class="w-full max-w-xs"
      />
    </div>

    <!-- Stat strip -->
    <div class="flex gap-6 sm:grid sm:grid-cols-3 sm:gap-4 mb-8 max-w-2xl">
      <div>
        <div class="text-2xl sm:text-3xl font-bold text-green-mint">{{ companyCount }}</div>
        <div class="text-sm text-earth-brown/80 mt-1">用煤企業</div>
      </div>
      <div>
        <div class="text-2xl sm:text-3xl font-bold text-green-mint">{{ activeInYear.length }}</div>
        <div class="text-sm text-earth-brown/80 mt-1">用煤工廠</div>
      </div>
      <div>
        <div class="text-2xl sm:text-3xl font-bold text-green-mint whitespace-nowrap">{{ formatApprox(totalTonnes) }}<span class="text-xs sm:text-lg font-normal ml-0.5 sm:ml-1">公噸</span></div>
        <div class="text-sm text-earth-brown/80 mt-1">{{ selectedYear }} 年用煤量</div>
      </div>
    </div>

    <!-- Industry legend / filter -->
    <div class="flex flex-wrap items-center gap-2 mb-6">
      <button
        v-for="industry in meta.業別排序"
        :key="industry"
        type="button"
        class="flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm transition-opacity"
        :class="selectedIndustries.has(industry)
          ? 'border-green-mint/70 text-green-mint bg-surface-warm ring-1 ring-green-mint/40'
          : isHighlighted(industry)
            ? 'border-earth-brown/40 text-earth-brown bg-surface-warm'
            : 'border-earth-brown/20 text-text-muted'"
        @click="toggleIndustry(industry)"
      >
        <span
          class="inline-block w-3 h-3 rounded-full"
          :style="{ backgroundColor: colorByIndustry[industry], opacity: isHighlighted(industry) ? 1 : 0.35 }"
        />
        {{ industry }}
        <span class="text-xs" :class="isHighlighted(industry) ? 'opacity-70' : ''">{{ industryCounts[industry] ?? 0 }}</span>
      </button>
      <button
        v-if="selectedIndustries.size > 0"
        type="button"
        class="px-3 py-1.5 rounded-full text-sm text-green-mint border border-green-mint/40 hover:bg-surface-warm"
        @click="resetIndustries"
      >
        顯示全部
      </button>
    </div>

    <!-- Desktop: map + side panel -->
    <div class="hidden lg:grid gap-8 mb-12" style="grid-template-columns: 3fr 2fr;">
      <div class="h-[620px] relative">
        <CoalFactoryMap
          :factories="dotFactories"
          :color-by-industry="colorByIndustry"
          :selected-cno="selected?.管制編號 ?? null"
          :year="selectedYear"
          :max-value="maxValue"
          :highlight-industries="[...selectedIndustries]"
          @factory-hover="handleHover"
          @factory-leave="handleLeave"
          @factory-select="handleSelect"
        />
      </div>

      <div class="flex flex-col gap-4 h-[620px]">
        <!-- Detail card (for map selections outside Top 10) -->
        <div v-if="selected && !isSelectedInTop10" class="bg-surface-warm rounded-lg p-5 shrink-0">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="flex items-center gap-2 mb-1">
                <span
                  class="inline-block w-3 h-3 rounded-full shrink-0"
                  :style="{ backgroundColor: colorByIndustry[selected.業別] }"
                />
                <span class="text-sm text-earth-brown/80">{{ selected.業別 }} · {{ selected.縣市 }}</span>
              </div>
              <h3 class="text-xl font-bold text-green-mint">{{ selected.廠名 }}</h3>
              <div v-if="selected.公司全名 !== selected.廠名" class="text-sm text-earth-brown/80 mt-0.5">{{ selected.公司全名 }}</div>
            </div>
            <button
              type="button"
              class="text-text-muted hover:text-earth-brown text-sm shrink-0"
              @click="selected = null"
            >
              關閉
            </button>
          </div>

          <div class="mt-4">
            <div class="text-sm text-earth-brown/70">{{ selectedYear }} 年用煤量</div>
            <div class="text-2xl font-bold text-earth-brown mt-0.5">
              {{ coalValueOf(selected, selectedYear) > 0 ? formatApproxWithUnit(coalValueOf(selected, selectedYear), '公噸') : '無申報數值' }}<CoalTrend
                :current="coalValueOf(selected, selectedYear)"
                :previous="coalValueOf(selected, selectedYear - 1)"
              />
            </div>
          </div>

          <CoalYearBreakdown :factory="selected" :year="selectedYear" class="mt-4" />

          <div v-if="isStreetLevel(selected)" class="text-xs text-text-muted mt-3">
            此廠位置為登記地址街道級定位，非精確廠址座標。
          </div>

          <UButton
            :to="companyPath(selected.事業統編)"
            color="primary"
            size="sm"
            class="mt-4"
            trailing-icon="i-heroicons-arrow-right-20-solid"
          >
            查看{{ selected.公司簡稱 }}的氣候績效
          </UButton>
        </div>

        <!-- Top 10 list -->
        <div class="wide-scrollbar-mouse bg-surface-warm rounded-lg p-5 flex-1 min-h-0 overflow-y-auto">
          <h3 class="text-lg font-bold text-green-mint mb-3">
            前十大{{ selectedIndustriesText }}用煤工廠（{{ selectedYear }}）
          </h3>
          <ol class="flex flex-col gap-1">
            <li
              v-for="(f, i) in top10"
              :key="f.管制編號"
              :ref="el => setTop10ItemRef(f.管制編號, el)"
              :class="selected?.管制編號 === f.管制編號 ? 'rounded-lg bg-bg-surface/80 ring-1 ring-bg-border' : ''"
            >
              <button
                type="button"
                class="w-full flex items-center gap-3 px-2 py-1.5 rounded text-left hover:bg-white/5 transition-colors"
                :aria-expanded="selected?.管制編號 === f.管制編號"
                @click="handleSelect(f)"
              >
                <span class="text-text-secondary text-sm w-5 text-right shrink-0 tabular-nums">{{ i + 1 }}</span>
                <span
                  class="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                  :style="{ backgroundColor: colorByIndustry[f.業別] }"
                />
                <span class="flex-1 min-w-0">
                  <span class="block text-sm text-earth-brown truncate">{{ f.廠名 }}</span>
                  <span class="block text-xs text-text-secondary">{{ f.縣市 }}</span>
                </span>
                <span class="text-sm text-earth-brown tabular-nums shrink-0">{{ formatApproxWithUnit(coalValueOf(f, selectedYear), '公噸') }}<CoalTrend
                  :current="coalValueOf(f, selectedYear)"
                  :previous="coalValueOf(f, selectedYear - 1)"
                /></span>
                <UIcon
                  :name="selected?.管制編號 === f.管制編號 ? 'i-heroicons-chevron-up-20-solid' : 'i-heroicons-chevron-down-20-solid'"
                  class="w-4 h-4 text-text-muted shrink-0"
                />
              </button>
              <div
                v-if="selected?.管制編號 === f.管制編號"
                class="px-3 pb-3 pt-2.5 border-t border-bg-border/80 flex flex-col gap-3"
              >
                <div>
                  <div class="text-xs text-earth-brown/80">{{ f.業別 }} · {{ f.縣市 }}</div>
                  <div v-if="f.公司全名 !== f.廠名" class="text-xs text-text-muted mt-0.5">{{ f.公司全名 }}</div>
                </div>
                <CoalYearBreakdown :factory="f" :year="selectedYear" />
                <div v-if="isStreetLevel(f)" class="text-xs text-text-muted">
                  此廠位置為登記地址街道級定位，非精確廠址座標。
                </div>
                <div class="flex items-center justify-between gap-2">
                  <UButton
                    :to="companyPath(f.事業統編)"
                    color="primary"
                    size="xs"
                    trailing-icon="i-heroicons-arrow-right-20-solid"
                  >
                    查看{{ f.公司簡稱 }}的氣候績效
                  </UButton>
                  <button
                    type="button"
                    class="text-xs text-text-muted hover:text-earth-brown"
                    @click="selected = null"
                  >
                    收合
                  </button>
                </div>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </div>

    <!-- Mobile: map + detail + carousel -->
    <div class="lg:hidden flex flex-col gap-4 mb-12">
      <div class="h-[380px] relative">
        <CoalFactoryMap
          :factories="dotFactories"
          :color-by-industry="colorByIndustry"
          :selected-cno="selected?.管制編號 ?? null"
          :year="selectedYear"
          :max-value="maxValue"
          :highlight-industries="[...selectedIndustries]"
          @factory-hover="handleHover"
          @factory-leave="handleLeave"
          @factory-select="handleSelect"
        />
      </div>

      <div class="wide-scrollbar-mouse relative flex gap-3 overflow-x-auto pb-3 snap-x snap-mandatory">
        <button
          v-for="f in top10"
          :key="f.管制編號"
          type="button"
          class="flex-none snap-start w-[180px] bg-surface-warm rounded-lg p-3 text-left"
          :class="selected?.管制編號 === f.管制編號 ? 'ring-1 ring-green-mint' : ''"
          @click="handleSelect(f)"
        >
          <div class="flex items-center gap-1.5 mb-1">
            <span
              class="inline-block w-2.5 h-2.5 rounded-full shrink-0"
              :style="{ backgroundColor: colorByIndustry[f.業別] }"
            />
            <span class="text-xs text-earth-brown/70">{{ f.縣市 }}</span>
          </div>
          <div class="text-sm text-earth-brown font-medium leading-snug line-clamp-2">{{ f.廠名 }}</div>
          <div class="text-xs text-earth-brown/80 mt-1 tabular-nums">{{ formatApproxWithUnit(coalValueOf(f, selectedYear), '公噸') }}<CoalTrend
            :current="coalValueOf(f, selectedYear)"
            :previous="coalValueOf(f, selectedYear - 1)"
          /></div>
        </button>
      </div>

      <div v-if="selected" class="bg-surface-warm rounded-lg p-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <div class="flex items-center gap-2 mb-1">
              <span
                class="inline-block w-3 h-3 rounded-full shrink-0"
                :style="{ backgroundColor: colorByIndustry[selected.業別] }"
              />
              <span class="text-xs text-earth-brown/80">{{ selected.業別 }} · {{ selected.縣市 }}</span>
            </div>
            <h3 class="text-lg font-bold text-green-mint">{{ selected.廠名 }}</h3>
            <div v-if="selected.公司全名 !== selected.廠名" class="text-sm text-earth-brown/80 mt-0.5">{{ selected.公司全名 }}</div>
          </div>
          <button
            type="button"
            class="text-text-muted hover:text-earth-brown text-xs shrink-0"
            @click="selected = null"
          >
            關閉
          </button>
        </div>
        <div class="text-sm text-earth-brown mt-1">
          {{ selectedYear }} 年 {{ coalValueOf(selected, selectedYear) > 0 ? formatApproxWithUnit(coalValueOf(selected, selectedYear), '公噸') : '無申報數值' }}<CoalTrend
            :current="coalValueOf(selected, selectedYear)"
            :previous="coalValueOf(selected, selectedYear - 1)"
          />
        </div>
        <CoalYearBreakdown :factory="selected" :year="selectedYear" class="mt-3" />
        <div v-if="isStreetLevel(selected)" class="text-xs text-text-muted mt-2">
          此廠位置為登記地址街道級定位，非精確廠址座標。
        </div>
        <UButton
          :to="companyPath(selected.事業統編)"
          color="primary"
          size="xs"
          class="mt-3"
          trailing-icon="i-heroicons-arrow-right-20-solid"
        >
          查看{{ selected.公司簡稱 }}的氣候績效
        </UButton>
      </div>
    </div>

    <!-- Full table -->
    <div class="mb-12">
      <h2 class="text-2xl font-bold text-green-mint mb-4">
        {{ tableTitle }}（{{ tableRows.length }} 座）
      </h2>
      <div class="table-wrap wide-scrollbar relative overflow-auto max-h-[1044px]">
        <table class="tbl w-full text-sm">
          <thead class="sticky top-0 z-10">
            <tr class="bg-bg-border text-text-primary text-left">
              <th rowspan="2" class="px-3 py-2 font-normal w-10 text-right">#</th>
              <th
                v-for="col in TEXT_COLUMNS"
                :key="col.key"
                rowspan="2"
                class="relative px-3 py-2 font-normal whitespace-nowrap cursor-pointer select-none"
                :class="activeSortKey === col.key ? 'text-green-mint' : ''"
                :aria-sort="activeSortKey === col.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined"
              >
                <button type="button" class="sort-btn" @click="setSort(col.key)">
                  {{ col.label }}<span class="ml-0.5 text-xs">{{ sortArrow(col.key) }}</span>
                </button>
              </th>
              <th colspan="3" class="px-3 pt-2 pb-1 font-normal text-center whitespace-nowrap">用煤量（公噸）</th>
            </tr>
            <tr class="bg-bg-border text-text-primary text-left">
              <th
                v-for="y in COAL_YEARS"
                :key="y"
                class="relative px-3 pb-2 font-normal text-right whitespace-nowrap cursor-pointer select-none"
                :class="[y === selectedYear ? 'font-semibold' : '', activeSortKey === y || y === selectedYear ? 'text-green-mint' : '']"
                :aria-sort="activeSortKey === y ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined"
              >
                <button type="button" class="sort-btn" @click="setSort(y)">
                  {{ y }}年<span class="ml-0.5 text-xs">{{ sortArrow(y) }}</span>
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(f, i) in tableRows"
              :key="f.管制編號"
              class="border-t border-earth-brown/10"
            >
              <td class="px-3 py-2 text-right text-text-primary tabular-nums whitespace-nowrap">{{ i + 1 }}</td>
              <td class="px-3 py-2 text-text-primary whitespace-nowrap">
                {{ f.廠名 }}<span v-if="isStreetLevel(f)" class="td-dim text-text-muted">＊</span>
              </td>
              <td class="px-3 py-2 whitespace-nowrap">
                <NuxtLink
                  :to="companyPath(f.事業統編)"
                  class="text-green-mint hover:underline"
                >
                  {{ f.公司簡稱 }}
                </NuxtLink>
              </td>
              <td class="px-3 py-2">
                <span class="inline-flex items-center gap-1.5 text-text-primary whitespace-nowrap">
                  <span
                    class="inline-block w-2.5 h-2.5 rounded-full"
                    :style="{ backgroundColor: colorByIndustry[f.業別] }"
                  />
                  {{ f.業別 }}
                </span>
              </td>
              <td class="px-3 py-2 text-text-primary whitespace-nowrap">{{ f.縣市 }}</td>
              <td
                v-for="y in COAL_YEARS"
                :key="y"
                class="px-3 py-2 text-right text-text-primary tabular-nums whitespace-nowrap"
                :class="y === selectedYear ? 'font-semibold' : ''"
              >
                {{ coalValueOf(f, y) > 0 ? formatApprox(coalValueOf(f, y)) : '—' }}<CoalTrend
                  :current="coalValueOf(f, y)"
                  :previous="coalValueOf(f, y - 1)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Notes -->
    <div class="max-w-3xl text-sm text-earth-brown/70 leading-relaxed flex flex-col gap-2 mb-8">
      <h2 class="text-lg font-bold text-green-mint">資料說明</h2>
      <p>
        用煤量來自環境部「燃料季用量申報資料」（綠色公民行動聯盟彙整）。地圖僅呈現所選年度有申報數值的工廠；表格中「—」表示該廠當年無申報數值，可能為停用或未申報，本站不逕行判定為已停用。
      </p>
      <p>
        廠區位置以環境部「環境保護許可管理系統(暨解除列管)對象基本資料」（依管制編號）之座標為準；標示「＊」之工廠該資料集無座標，改以 OpenStreetMap 依登記地址進行街道級定位，非精確廠址。
      </p>
      <p>
        關心所在縣市的氣候治理？前往<a
          href="https://localnetzero.gcaa.org.tw/"
          target="_blank"
          rel="noopener"
          class="text-green-mint hover:underline"
        >地方淨零觀測站</a>檢視地方政府的實際政策作為。
      </p>
    </div>

    <!-- Hover tooltip -->
    <MapTooltip
      v-if="hovered"
      :x="mousePos.x"
      :y="mousePos.y"
      :max-width="TOOLTIP_MAX_WIDTH"
      :flip-height="TOOLTIP_FLIP_HEIGHT"
      class="bg-surface-mint px-3 py-2"
    >
      <div class="font-semibold text-green-mint text-sm whitespace-nowrap">
        {{ hovered.廠名 }}
      </div>
      <div class="text-xs text-earth-brown mt-0.5 whitespace-nowrap">
        {{ hovered.業別 }} · {{ hovered.縣市 }} · {{ formatApproxWithUnit(coalValueOf(hovered, selectedYear), '公噸') }}
      </div>
    </MapTooltip>
  </div>
</template>

<style scoped>
.table-wrap {
  border: 1px solid var(--color-bg-border);
  border-radius: 12px;
}

.tbl tbody tr:hover td {
  background: var(--color-bg-hover);
}

.tbl tbody tr:hover td:first-child {
  box-shadow: inset 3px 0 0 var(--color-green-300);
}

.tbl tbody tr:hover .td-dim {
  color: var(--color-text-primary);
}

.tbl tbody tr:hover a {
  color: var(--color-link-hover);
}
</style>
