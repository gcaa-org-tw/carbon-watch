export type RecordsTab = 'all' | 'env' | 'lab' | 'osh' | 'jud'

export type EnvType = '空氣污染' | '水污染' | '廢棄物' | '毒性及關注化學物質' | '土壤及地下水污染' | '噪音' | '環境影響評估'

export type EnvOption = '固定空污' | '移動空污' | Exclude<EnvType, '空氣污染'>

export type LabourAct = '勞基法' | '性平法' | '職災保險法'

export type OshCount = '職安法裁處' | '職場重大災害檢查' | '重大職災' | '承攬商事故'

export type JudCategory = '環境行政' | '環境刑事' | '勞動行政' | '勞動刑事' | '誠信法遵行政' | '誠信法遵刑事'

export interface EnvOptionInfo {
  key: EnvOption
  type: EnvType
  description: string
}

export interface CountAndFine {
  件數: number
  罰鍰: number
}

export interface JudCount {
  計入: number
  不計入: number
}

export interface YearRecordsSummary {
  環境裁罰?: Partial<Record<EnvOption, CountAndFine>>
  勞動裁罰?: Partial<Record<LabourAct, CountAndFine>>
  工安與職災?: Record<OshCount, number>
  司法案件?: Partial<Record<JudCategory, JudCount>>
}

export interface CompanyRecordsSummary {
  事業統編: string
  年度: Partial<Record<string, YearRecordsSummary>>
}
