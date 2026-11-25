import type { JudCategory, JudFilters, JudRecord, JudRoleGroup } from '~/types/records'

export const JUD_CATEGORY_COLORS: Record<JudCategory, string> = {
  環境行政: 'var(--color-green-200)',
  環境刑事: 'var(--color-green-400)',
  勞動行政: 'var(--color-heat-2)',
  勞動刑事: 'var(--color-heat-3)',
  誠信法遵行政: 'var(--color-heat-6)',
  誠信法遵刑事: 'var(--color-heat-5)',
}

export const JUD_CATEGORY_DESCRIPTIONS: Record<JudCategory, string> = {
  環境行政: '空污、水污、廢清、土污、環評、毒管、噪音、飲用水八部法律的行政訴訟，多為公司不服裁罰而起訴',
  環境刑事: '空污、水污、廢清、土污、環評、毒管、噪音、飲用水八部法律的刑事案件',
  勞動行政: '勞動基準法、性別平等工作法與職業安全衛生法一系的行政訴訟',
  勞動刑事: '勞動法令的刑事案件，含讀全文判定屬職業災害的過失致死、過失傷害',
  誠信法遵行政: '公平交易法、證券交易法、政府採購法等十部法規的行政訴訟，例如聯合行為、資訊揭露裁罰',
  誠信法遵刑事: '行賄收賄、內線交易、財報不實、詐貸、逃漏稅等刑事案件',
}

export const JUD_ROLE_GROUPS: JudRoleGroup[] = ['公司為被告', '公司為當事人', '員工承攬商被告', '公司為被害人', '僅提及', '角色不確定']

export const JUD_ROLE_COLORS: Record<JudRoleGroup, string> = {
  公司為被告: 'var(--color-heat-4)',
  公司為當事人: 'var(--color-green-300)',
  員工承攬商被告: 'var(--color-heat-3)',
  公司為被害人: 'var(--color-heat-6)',
  僅提及: 'var(--color-text-secondary)',
  角色不確定: 'var(--color-text-muted)',
}

export const JUD_ROLE_DESCRIPTIONS: Record<JudRoleGroup, string> = {
  公司為被告: '刑事案件中公司法人是被告，多依兩罰規定被起訴',
  公司為當事人: '行政訴訟中公司為當事人，多為不服處分的原告',
  員工承攬商被告: '被告是公司的員工、負責人，或承攬公司工程的業者及其工人，且案件涉及公司業務或廠場',
  公司為被害人: '公司是受害的一方，例如員工侵占、主管收回扣、營業秘密遭竊',
  僅提及: '公司不是當事人，只出現在他人的案件中',
  角色不確定: '無法判斷公司在案件中的角色，例如裁判書全文無法取得',
}

export const JUD_OUTCOMES = ['有罪', '部分有罪', '無罪', '公司敗訴（駁回）', '公司勝訴（處分撤銷）', '部分勝訴', '發回更審', '程序裁定', '不受理或免訴', '公司不是原告']

export const JUD_OUTCOME_DESCRIPTIONS: Partial<Record<string, string>> = {
  有罪: '刑事案件，公司這一方的被告被判有罪',
  部分有罪: '刑事案件，部分被告或部分罪名有罪',
  無罪: '刑事案件，公司這一方的被告無罪',
  不受理或免訴: '刑事案件以程序判決結束，法院未判斷是否有罪',
  '公司敗訴（駁回）': '行政訴訟中公司的請求被駁回，原處分維持',
  '公司勝訴（處分撤銷）': '行政訴訟中原處分被法院撤銷',
  部分勝訴: '行政訴訟中原處分部分撤銷',
  發回更審: '上級法院廢棄原判決，發回下級法院重新審理',
  程序裁定: '以程序裁定結束，未進入實體判斷',
  公司不是原告: '行政訴訟由他人提起，公司以參加人、招標機關等身分列為當事人；這類案件不分公司勝敗',
}

export const JUD_RESULT_TIP = '整個案件對公司這一方（公司、公司人員與承攬商）的結果，以最後一次實體裁判為準。刑事分為有罪、部分有罪、無罪、不受理或免訴；行政分為公司勝訴（處分撤銷）、部分勝訴、公司敗訴（駁回）、公司不是原告。另有發回更審與程序裁定。他人提起的行政訴訟不分勝敗，記為「公司不是原告」。'

export const JUD_LIABILITY_TIP = '本案被起訴或被判決的對象，可能不只一方：公司法人、高階主管、廠級主管、基層員工、承攬商法人、承攬商人員、外部第三人。公司為被害人的案件，指加害的一方。行政訴訟不標示。'

export const JUD_NATURE_TIP = '行政訴訟所爭執的原處分是罰鍰，還是罰鍰以外的處分。'

export const judRoleTip = (groups: JudRoleGroup[]): string =>
  groups.map(g => `<b>${g}</b>${escapeHtml(JUD_ROLE_DESCRIPTIONS[g])}`).join('')

export const JUD_ROLE_HEAD_TIP = `公司在案件中的身分。${judRoleTip(JUD_ROLE_GROUPS)}`

export const JUD_SHOW_ALL_TIP = `以下三種案件公司不是當事人。${judRoleTip(['公司為被害人', '僅提及', '角色不確定'])}`

export const judJudgmentUrl = (id: string): string =>
  `https://judgment.judicial.gov.tw/FJUD/data.aspx?ty=JD&id=${encodeURIComponent(id)}`

export type JudFilterField = 'cat' | 'rg' | 'code' | 'year'

export const JUD_FILTER_FIELDS: [JudFilterField, string][] = [['cat', '案件類別'], ['rg', '公司角色'], ['code', '裁判結果分類'], ['year', '年度']]

export const judPass = (f: JudFilters, except?: JudFilterField) => (r: JudRecord): boolean =>
  (except === 'cat' || inFilter(f.cat, r['案件類別']))
  && (except === 'rg' || inFilter(f.rg, r['角色分組']))
  && (except === 'code' || inFilter(f.code, r['裁判結果分類']))
  && (except === 'year' || inFilter(f.year, r['最新裁判日'].slice(0, 4)))
  && recordsHit([r['裁判案由'], r['案情摘要'], r['最新裁判結果'], r['最高審級法院'], r['編號']], f.q)
