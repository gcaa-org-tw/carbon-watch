import type { CompanyRecordRows, CompanyRecords, CompanyRecordsFilters, CompanyRecordsState, RecordsKind } from '~/types/records'
import type { RecordsFilterItem } from '~/utils/records'

const freshFilters = (): CompanyRecordsFilters => ({
  env: { q: '', law: [], type: [], fac: [], year: [], sort: 'date', dir: -1, sort2: null, dir2: null },
  lab: { q: '', act: [], art: [], year: [], sort: 'date', dir: -1, sort2: null, dir2: null },
  osh: { q: '', kind: [], type: [], law: [], year: [], sort: 'date', dir: -1, sort2: null, dir2: null },
  jud: { q: '', cat: [], rg: [], code: [], year: [], sort: 'end', dir: -1, sort2: null, dir2: null, showAll: false },
})

const freshState = (company: string): CompanyRecordsState => ({ company, filters: freshFilters(), detail: null, focus: null })

export const useCompanyRecordsState = () => useState('records-company', () => freshState(''))

export const enterCompanyRecords = (company: string) => {
  const state = useCompanyRecordsState()
  if (state.value.company !== company) state.value = freshState(company)
}

export const recordsDefaultSort = (kind: RecordsKind) => {
  const { sort, dir } = freshFilters()[kind]
  return { sort, dir }
}

export const isDefaultRecordsSort = (filters: CompanyRecordsFilters, kind: RecordsKind): boolean => {
  const f = filters[kind]
  const d = recordsDefaultSort(kind)
  return f.sort === d.sort && f.dir === d.dir && !f.sort2
}

export const resetRecordsSort = (filters: CompanyRecordsFilters, kind: RecordsKind) => {
  Object.assign(filters[kind], { ...recordsDefaultSort(kind), sort2: null, dir2: null })
}

export const clearRecordsFilters = (filters: CompanyRecordsFilters, kind: RecordsKind) => {
  const old = filters[kind]
  Object.assign(filters[kind], freshFilters()[kind], {
    sort: old.sort,
    dir: old.dir,
    sort2: old.sort2,
    dir2: old.dir2,
    ...(kind === 'jud' && { showAll: filters.jud.showAll }),
  })
}

export const useRecordsFilterFocus = (
  search: Ref<{ focus: () => void } | null>,
  controls: Record<string, (key: string) => boolean | undefined>,
) => ({
  removed: (item: RecordsFilterItem) => nextTick(() => {
    if (!controls[item.field]?.(item.value)) search.value?.focus()
  }),
  clearedQ: () => search.value?.focus(),
})

let highlightSeq = 0

export const useRecordsHighlight = () => {
  const state = useCompanyRecordsState()
  return (id: string, keep = false) => {
    const seq = ++highlightSeq
    state.value.detail = null
    state.value.focus = id
    setTimeout(() => {
      const row = document.querySelector<HTMLElement>(`tr[data-rid="${CSS.escape(id)}"]`)
      row?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      if (keep) {
        row?.focus({ preventScroll: true })
        return
      }
      setTimeout(() => {
        if (state.value.focus === id && seq === highlightSeq) state.value.focus = null
      }, 3000)
    }, 60)
  }
}

export const useRecordsFocus = () => {
  const state = useCompanyRecordsState()
  const period = useRecordsPeriod()
  const highlight = useRecordsHighlight()
  return (kind: RecordsKind, target: { id: string, date: string, counted?: boolean }, passes: () => boolean, open: boolean, keep = false) => {
    if (kind === 'jud' && !target.counted) state.value.filters.jud.showAll = true
    const year = Number(target.date.slice(0, 4))
    const { start, end } = period.value
    if (year < start || year > end) period.value = { start: Math.min(start, year), end: Math.max(end, year) }
    if (!passes()) clearRecordsFilters(state.value.filters, kind)
    highlight(target.id, keep)
    if (open) state.value.detail = target.id
  }
}

const newestFirst = <T>(rows: T[], date: (row: T) => string): T[] =>
  [...rows].sort((a, b) => (date(b) < date(a) ? -1 : date(b) > date(a) ? 1 : 0))

export const useCompanyRecordRows = (records: Ref<CompanyRecords>) => {
  const period = useRecordsPeriod()
  const state = useCompanyRecordsState()

  const ordered = computed<CompanyRecordRows>(() => ({
    env: newestFirst(records.value['環境裁罰'], r => r['裁處時間']),
    lab: newestFirst(records.value['勞動裁罰'], r => r['處分日期']),
    osh: newestFirst(records.value['工安與職災'], r => r['日期']),
    jud: newestFirst(records.value['司法案件'], r => r['最新裁判日']),
  }))

  const periodRows = computed<CompanyRecordRows>(() => ({
    env: ordered.value.env.filter(r => inRecordsPeriod(r['裁處時間'], period.value)),
    lab: ordered.value.lab.filter(r => inRecordsPeriod(r['處分日期'], period.value)),
    osh: ordered.value.osh.filter(r => inRecordsPeriod(r['日期'], period.value)),
    jud: ordered.value.jud.filter(r => inRecordsPeriod(r['最新裁判日'], period.value)),
  }))

  const envRows = computed(() => periodRows.value.env.filter(envPass(state.value.filters.env)))
  const labRows = computed(() => periodRows.value.lab.filter(labPass(state.value.filters.lab)))
  const oshRows = computed(() => periodRows.value.osh.filter(oshPass(state.value.filters.osh)))
  const judRows = computed(() => periodRows.value.jud.filter(judPass(state.value.filters.jud)))

  const rows = computed<CompanyRecordRows>(() => ({
    env: envRows.value,
    lab: labRows.value,
    osh: oshRows.value,
    jud: judRows.value,
  }))

  return { periodRows, envRows, labRows, oshRows, judRows, rows }
}
