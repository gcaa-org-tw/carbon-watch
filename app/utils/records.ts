import type { EnvOptionInfo, EnvType, JudCategory, LabourAct, RecordsTab } from '~/types/records'

export const RECORDS_DEFAULT_START = 2022
export const RECORDS_YEARS = [
  2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026,
]
export const RECORDS_LAST_YEAR = RECORDS_YEARS[RECORDS_YEARS.length - 1]!

export const RECORDS_TABS: { key: RecordsTab, slug: string, label: string }[] = [
  { key: 'all', slug: '', label: '全部' },
  { key: 'env', slug: 'env', label: '環境裁罰' },
  { key: 'lab', slug: 'lab', label: '勞動裁罰' },
  { key: 'osh', slug: 'osh', label: '工安與職災' },
  { key: 'jud', slug: 'jud', label: '司法案件' },
]

export const RECORDS_NOTES: Record<RecordsTab, string> = {
  all: '環境裁罰收錄空氣污染、水污染、廢棄物、毒性及關注化學物質、土壤及地下水污染、噪音、環境影響評估的裁處；勞動裁罰收錄違反勞動基準法、性別平等工作法、勞工職業災害保險及保護法的裁處。',
  env: '環境類裁罰收錄環境部裁處資料的全部裁處，分為空氣污染、水污染、廢棄物、毒性及關注化學物質、土壤及地下水污染、噪音、環境影響評估七類；亦收錄未處罰鍰與註記「案件廢止」的處分。',
  lab: '勞動裁罰資料涵蓋與大型製造業日常勞動條件最直接相關的《勞基法》、《性平法》及《職災保險法》；其餘法規因公開資料多屬行政滯納金（如《勞退條例》）或排碳大戶之裁罰件數極少，故暫不納入以維持指標鑑別度。違反《職安法》紀錄另列於「工安與職災」統計。',
  osh: '本區並列「職安法裁處」與「重大職災」紀錄（重大職災發生後通常亦會產生職安法罰鍰，兩者分別統計）。總表之重大職災僅計「該企業本身」為受檢事業單位之案件；涉及「承攬商」之重大工安事故，則另列於各企業工安詳細頁面。',
  jud: '司法案件收錄「行政」與「刑事」判決，依涉案法規分為三類：環境類（空污、水污、飲用水、廢清、毒管、土污、噪音、環評八部法律，涵蓋環境裁罰的七個類型）、勞動類（勞基法、性平法、職安法、職災保險法之案件，及經判讀屬職業災害的過失致死傷）及誠信法遵類（公平法、證交法、採購法之行政訴訟，及行賄、內線交易、財報不實、詐貸、逃漏稅等刑事案）。行政類多為企業不服裁罰提起之訴訟；刑事類被告涵蓋企業或涉業務犯罪之員工、承攬商。同一件訴訟歷經各審級的判決與裁定，併為一案計算。企業為被害人（如員工侵占、營業秘密遭竊）或僅在他人案件中被提及者，並非企業的違法紀錄，預設不計入。',
}

export const ENV_TYPE_DESCRIPTIONS: Record<EnvType, string> = {
  空氣污染: '工廠、鍋爐等固定污染源、營建工程與車輛等移動污染源排放的空氣污染',
  水污染: '廢水、污水的排放與處理，含飲用水',
  廢棄物: '事業廢棄物與一般廢棄物的貯存、清除、處理與再利用，含清除處理機構、源頭減量及資源回收與限制產品過度包裝',
  毒性及關注化學物質: '毒性及關注化學物質的運作與管理',
  土壤及地下水污染: '土壤與地下水污染的調查、控制與整治',
  噪音: '工廠、營建工程等噪音源的音量超過管制標準',
  環境影響評估: '違反環境影響評估法，開發單位應依審查結論與環評書件內容執行',
}

export const ENV_TYPES = Object.keys(ENV_TYPE_DESCRIPTIONS) as EnvType[]

export const ENV_OPTIONS: EnvOptionInfo[] = [
  { key: '固定空污', type: '空氣污染', description: '工廠、鍋爐等固定污染源與營建工程' },
  { key: '移動空污', type: '空氣污染', description: '車輛等移動污染源，多為違反空氣品質維護區管制措施' },
  ...ENV_TYPES
    .filter((type): type is Exclude<EnvType, '空氣污染'> => type !== '空氣污染')
    .map(type => ({ key: type, type, description: ENV_TYPE_DESCRIPTIONS[type] })),
]

export const LABOUR_ACTS: LabourAct[] = ['勞基法', '性平法', '職災保險法']

export const JUD_CATEGORIES: JudCategory[] = ['環境行政', '環境刑事', '勞動行政', '勞動刑事', '誠信法遵行政', '誠信法遵刑事']

const trimZeros = (s: string): string => s.replace(/\.?0+$/, '')

export const formatMoney = (v: number): string => {
  if (v >= 1e8) return `${trimZeros((v / 1e8).toFixed(2))} 億`
  if (v >= 1e4) return `${(v / 1e4).toLocaleString('en-US', { maximumFractionDigits: 1 })} 萬`
  return Math.round(v).toLocaleString('en-US')
}
