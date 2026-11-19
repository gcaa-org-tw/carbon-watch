import type { CompanyRecordRows, CompanyRecords, CompanyRecordsFilters, CompanyRecordsState } from '~/types/records'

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

export const useCompanyRecordRows = (records: Ref<CompanyRecords>) => {
  const period = useRecordsPeriod()

  const periodRows = computed<CompanyRecordRows>(() => ({
    env: records.value['環境裁罰'].filter(r => inRecordsPeriod(r['裁處時間'], period.value)),
    lab: records.value['勞動裁罰'].filter(r => inRecordsPeriod(r['處分日期'], period.value)),
    osh: records.value['工安與職災'].filter(r => inRecordsPeriod(r['日期'], period.value)),
    jud: records.value['司法案件'].filter(r => inRecordsPeriod(r['最新裁判日'], period.value)),
  }))

  const envRows = computed(() => periodRows.value.env)
  const labRows = computed(() => periodRows.value.lab)
  const oshRows = computed(() => periodRows.value.osh)
  const judRows = computed(() => periodRows.value.jud)

  const rows = computed<CompanyRecordRows>(() => ({
    env: envRows.value,
    lab: labRows.value,
    osh: oshRows.value,
    jud: judRows.value,
  }))

  return { periodRows, envRows, labRows, oshRows, judRows, rows }
}
