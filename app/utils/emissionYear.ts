import type { CompanyData } from '~/types/company'
import emissionChange from '~/assets/data/emission-change.json'

export const DATA_YEAR = 2024
export const COMPANY_EMISSION_YEAR = emissionChange.年度

export const fallbackEmissionYear = (company: CompanyData): number | null => {
  const years = (findTrendEntry(company).ghg ?? []).filter(p => p.value > 0).map(p => p.year)
  if (years.length === 0) return null
  const latest = Math.max(...years)
  return latest === COMPANY_EMISSION_YEAR ? null : latest
}
