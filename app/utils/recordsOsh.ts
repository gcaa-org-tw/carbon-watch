import type { OshFilters, OshPenaltyRecord, OshRecord } from '~/types/records'

export const OSH_LAW_DESCRIPTIONS: Partial<Record<string, string>> = {
  職安法第6條: '雇主應有防止機械、爆炸、電、墜落、化學品等危害的必要安全衛生設備及措施，並預防過勞、肌肉骨骼疾病與職場不法侵害',
  職安法第12條: '作業場所的危害暴露須低於容許暴露標準；指定的作業場所應實施作業環境監測並公開結果',
  職安法第15條: '石油裂解石化工業，或危害性化學品達一定數量的工作場所，應定期實施製程安全評估',
  職安法第16條: '危險性機械或設備須經檢查合格才能使用，超過使用期限須再檢查',
  職安法第20條: '雇主應對新僱勞工實施體格檢查，對在職勞工實施一般與特殊健康檢查',
  職安法第22條: '勞工 50 人以上的事業單位應設置勞工健康服務人員或委託專業機構',
  職安法第23條: '雇主應設置安全衛生組織與人員、訂定職業安全衛生管理計畫並實施自動檢查；達一定規模應建置管理系統',
  職安法第24條: '危險性機械設備等特定機械的操作人員，須由受訓合格或技能檢定合格者擔任',
  職安法第26條: '事業單位交付承攬前，應評估風險並告知承攬人工作環境、危害因素與應採取的安全衛生措施',
  職安法第27條: '與承攬人共同作業時，原事業單位應設協議組織、巡視工作場所、管制機械與人員進場等，防止職業災害',
  職安法第32條: '雇主應對勞工實施從事工作與預防災變所必要的安全衛生教育訓練',
  職安法第37條: '發生職業災害應急救並調查；死亡、3 人以上罹災或 1 人以上需住院的災害，應於 8 小時內通報勞動檢查機構',
  職安法第49條: '發生重大職災、職業病或特定違法情形時，應公布事業單位名稱、負責人與罰鍰處分',
}

export const OSH_LAW_PREFIXES: [string, string][] = [
  ['職業安全衛生設施規則', '規定各類作業場所應有的安全衛生設施，例如防墜、通道、電氣、機械防護'],
  ['起重升降機具安全規則', '規定起重機、升降機等機具的安全管理與操作'],
  ['固定式起重機安全檢查構造標準', '固定式起重機的構造與安全檢查標準'],
  ['職業安全衛生法', '原始資料的條號寫法不一，完整法條見詳情'],
]

export const OSH_ACCIDENT_TYPES: Partial<Record<string, string>> = {
  '墜落、滾落': '人從高處墜落，或從階梯、斜面滾落',
  '跌倒': '在同一平面絆倒或滑倒',
  '物體倒塌、崩塌': '堆積物、施工架、土石等倒塌或崩落',
  '物體飛落': '物體從高處掉落或飛來擊中人',
  '被夾、被捲': '被機械或物體夾住、捲入',
  '被撞': '被移動中的物體或車輛撞擊',
  '爆炸': '氣體、粉塵或化學物質爆炸',
  '溺斃': '落水溺斃',
  '感電': '接觸帶電體或因放電受傷',
  '與高溫、低溫之接觸': '接觸高溫或低溫的物體、環境，造成燙傷、凍傷或中暑等',
  '與有害物等之接觸': '接觸或吸入有害物、缺氧空氣等，造成中毒或窒息',
  '其他交通事故': '公路、鐵路、船舶與航空器以外的交通事故，例如廠區內道路的車輛事故',
}

export const OSH_KIND_LABELS: Partial<Record<string, string>> = {
  accd: '重大職災',
  contractor: '承攬商事故',
  osh: '職安法裁處',
  toshms: '職場重大災害檢查',
  own: '重大職災：本公司',
  ctr: '重大職災：承攬商',
}

const OSH_KIND_DESCRIPTIONS: Partial<Record<string, string>> = {
  osh: '勞動部職安法裁處資料集，部分紀錄未公開裁罰金額',
  toshms: '職安署職場重大災害檢查訊息：重大職災發生後檢查開出的職安法裁處，已包含在職安法裁處的次數內',
  own: '重大職業災害公開網中，由本公司擔任法定事業單位之重大職災事故（與承攬商事故分開列計）',
  ctr: '重大職業災害公開網中，承攬商於本公司廠區或承攬工程發生之重大職災事故（與本公司事故分開列計、不重複併算）',
  accd: '重大職業災害公開網中，由本公司擔任法定事業單位之事故（有人死亡或受傷）；承攬商事故另欄分開列計',
  contractor: '承攬商於本公司廠區或承攬工程發生之重大職災事故（業主或肇災場所為本公司），與本公司重大職災分開列計、不重複併算',
}

export const oshKindTip = (key: string): string => {
  const text = OSH_KIND_DESCRIPTIONS[key]
  return text ? `<b>${escapeHtml(OSH_KIND_LABELS[key] ?? '')}</b>${escapeHtml(text)}` : ''
}

export const oshLawTip = (key: string): string => {
  const text = OSH_LAW_DESCRIPTIONS[key] ?? OSH_LAW_PREFIXES.find(([prefix]) => key.startsWith(prefix))?.[1]
  return text ? `<b>${escapeHtml(key)}</b>${escapeHtml(text)}` : ''
}

export const oshInjured = (n: number): string => `罹災 ${n} 人`

export const oshLaw = (r: OshPenaltyRecord): string => {
  const law = r['違法法規法條']
  const m = /職業安全衛生法\s*第0*(\d+)條/.exec(law)
  return m ? `職安法第${m[1]}條` : law.split(/暨|，/)[0]!.slice(0, 16)
}

export const oshRecText = (r: OshRecord): string =>
  r['紀錄類型'] === '重大職災' ? `${r['災害類型']}，${oshInjured(r['罹災人數（數量）'])}` : r['違法法規法條'].slice(0, 30)

const oshKind = (r: OshRecord, kind: string): boolean => {
  if (kind === 'accd' || kind === 'own') return r['紀錄類型'] === '重大職災' && !r['承攬商事故']
  if (kind === 'contractor' || kind === 'ctr') return r['紀錄類型'] === '重大職災' && r['承攬商事故']
  return r['紀錄類型'] === '職安法裁處' && (kind === 'osh' || Boolean(r['列於職場重大災害檢查']))
}

const oshSearchText = (r: OshRecord): string =>
  r['紀錄類型'] === '重大職災'
    ? r['災害類型'] + r['事業單位'] + r['業主'] + r['場所（肇災處）'] + r['工程名稱'] + r['縣市']
    : r['違法法規法條'] + r['違反法規內容'] + r['事業單位名稱或負責人'] + (r['災害類型'] ?? '')

export type OshFilterField = 'kind' | 'type' | 'law' | 'year'

export const OSH_FILTER_FIELDS: [OshFilterField, string][] = [['kind', '類型'], ['type', '災害類型'], ['law', '條文'], ['year', '年度']]

export const oshPass = (f: OshFilters, except?: OshFilterField) => (r: OshRecord): boolean =>
  (except === 'kind' || !f.kind.length || f.kind.some(kind => oshKind(r, kind)))
  && (except === 'type' || !f.type.length || (r['紀錄類型'] === '重大職災' && f.type.includes(r['災害類型'])))
  && (except === 'law' || !f.law.length || (r['紀錄類型'] === '職安法裁處' && f.law.includes(oshLaw(r))))
  && (except === 'year' || inFilter(f.year, r['日期'].slice(0, 4)))
  && (!f.q || oshSearchText(r).includes(f.q))
