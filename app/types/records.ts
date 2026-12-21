export type RecordsTab = 'all' | 'env' | 'lab' | 'osh' | 'jud'

export type EnvType = '空氣污染' | '水污染' | '廢棄物' | '毒性及關注化學物質' | '土壤及地下水污染' | '噪音' | '環境影響評估'

export type EnvOption = '固定空污' | '移動空污' | Exclude<EnvType, '空氣污染'>

export type LabourAct = '勞基法' | '性工法' | '職災保險法'

export type OshCount = '職安法裁處' | '職場重大災害檢查' | '重大職災' | '承攬商事故'

export type JudCategory = '環境刑事' | '勞動刑事' | '誠信法遵刑事'

export interface EnvOptionInfo {
  key: EnvOption
  type: EnvType
  description: string
}

export interface CountAndFine {
  件數: number
  罰鍰: number
  缺金額件數?: number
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

export type RecordsKind = Exclude<RecordsTab, 'all'>

export type JudRoleGroup = '公司為被告' | '員工承攬商被告' | '公司為被害人' | '僅提及' | '角色不確定'

export interface EnvRecord {
  編號: string
  裁罰對象: string
  首項條文: string
  裁處時間: string
  違反時間: string
  事業名稱: string
  裁處機關: string
  裁處書字號: string
  違反法令: string
  法規名稱: string
  裁處金額: number
  案件廢止: string
  陳述意見結果: string
  裁罰類型: EnvType
  污染類別: string
  主旨: string
  裁處理由及法令: string
  違反事實: string
  違規人名稱: string
  其他處罰方式: string
  是否訴願訴訟: string
  訴願訴訟結果: string
  改善完妥與否: string
  限改日期: string
  管制事業編號: string
  違規人管制編號: string
  違反地址: string
}

export interface LabourRecord {
  編號: string
  處分日期: string
  公告日期: string
  主管機關: string
  處分字號: string
  法規別: LabourAct
  違法法規法條: string
  違反條文: string[]
  違反法規內容: string
  罰鍰金額: number | null
  備註說明: string
  事業單位名稱或負責人: string
}

export interface OshPenaltyRecord {
  編號: string
  紀錄類型: '職安法裁處'
  資料來源: '職安法裁處資料集' | '職場重大災害檢查訊息'
  日期: string
  公告日期?: string
  主管機關: string
  處分字號: string
  違法法規法條: string
  違反法規內容: string
  罰鍰金額: number | null
  事業單位名稱或負責人: string
  列於職場重大災害檢查?: boolean
  災害發生日期?: string
  災害發生地?: string
  工程名稱?: string
  災害類型?: string
  相關紀錄?: string[]
}

export interface OshAccidentRecord {
  編號: string
  紀錄類型: '重大職災'
  日期: string
  事業單位: string
  事業單位統一編號: string
  業主: string
  業主統一編號: string
  承攬商事故: boolean
  肇災場所: boolean
  災害類型: string
  '罹災人數（數量）': number
  工程名稱: string
  '場所（肇災處）': string
  縣市: string
  地址: string
  勞動檢查機構: string
  行業別: string
  停工日期: string
  復工日期: string
  相關紀錄?: string[]
}

export type OshRecord = OshPenaltyRecord | OshAccidentRecord

export interface JudgmentDocument {
  裁判日: string
  法院: string
  裁判書代號: string
  裁判結果: string
  案情摘要: string
}

export interface JudRecord {
  編號: string
  案件識別碼: string
  案件類別: JudCategory
  公司角色: string
  角色分組: JudRoleGroup
  計入統計: boolean
  裁判案由: string
  最高審級法院: string
  起始裁判日: string
  最新裁判日: string
  最新裁判結果: string
  裁判書數: number
  裁判結果分類: string
  案情摘要: string
  責任歸屬: string
  被害人身分: string
  法人罰金或法院維持的罰鍰: string
  個人刑度: string
  承攬商罰金: string
  裁判書: JudgmentDocument[]
}

export interface RecordsBefore2016 {
  勞動裁罰: number
  工安與職災: number
  司法案件: number
}

export interface CompanyRecords {
  事業統編: string
  環境裁罰: EnvRecord[]
  勞動裁罰: LabourRecord[]
  工安與職災: OshRecord[]
  司法案件: JudRecord[]
  '2016年以前筆數': RecordsBefore2016
}

export interface FetchedDate {
  擷取日期: string
}

export interface EnvFetchedDate extends FetchedDate {
  最新裁處日期: string
}

export interface RecordsDates {
  資料同步至?: string
  環境裁處: EnvFetchedDate
  勞基法裁處: FetchedDate
  性工法裁處: FetchedDate
  職災保險法裁處: FetchedDate
  職安法裁處: FetchedDate
  重大職災: FetchedDate
  重大職災網頁: FetchedDate
  職場重大災害檢查: FetchedDate
  司法案件: { 檢索至: string }
}

export interface InspectionReport {
  報告檔名: string
  頁數: number
  報告連結: string
}

export interface RecordsReports {
  [編號: string]: InspectionReport | undefined
}

export interface CompanyRecordRows {
  env: EnvRecord[]
  lab: LabourRecord[]
  osh: OshRecord[]
  jud: JudRecord[]
}

export interface RecordsSort {
  sort: string
  dir: number
  sort2: string | null
  dir2: number | null
}

export interface EnvFilters extends RecordsSort {
  q: string
  law: string[]
  type: string[]
  fac: string[]
  year: string[]
}

export interface LabFilters extends RecordsSort {
  q: string
  act: string[]
  art: string[]
  year: string[]
}

export interface OshFilters extends RecordsSort {
  q: string
  kind: string[]
  type: string[]
  law: string[]
  year: string[]
}

export interface JudFilters extends RecordsSort {
  q: string
  cat: string[]
  rg: string[]
  code: string[]
  year: string[]
  showAll: boolean
}

export interface CompanyRecordsFilters {
  env: EnvFilters
  lab: LabFilters
  osh: OshFilters
  jud: JudFilters
}

export interface CompanyRecordsState {
  company: string
  filters: CompanyRecordsFilters
  detail: string | null
  focus: string | null
}

export interface RecordsPeriod {
  start: number
  end: number
}

export interface TimelineLane {
  key: string
  label: string
  color: string
}

export interface TimelinePoint {
  id: string
  date: string
  size: number | null
  dim?: boolean
  marks: { lane: string, tip: string }[]
}

export interface TimelineLink {
  from: string
  to: string
}
