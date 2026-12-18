import type { JudCategory, JudFilters, JudRecord, JudRoleGroup } from '~/types/records'

export const JUD_CATEGORY_COLORS: Record<JudCategory, string> = {
  環境刑事: 'var(--color-green-400)',
  勞動刑事: 'var(--color-heat-3)',
  誠信法遵刑事: 'var(--color-heat-5)',
}

export const JUD_CATEGORY_DESCRIPTIONS: Record<JudCategory, string> = {
  環境刑事: '空污、水污、廢清、土污、環評、毒管、噪音、飲用水八部法律的刑事案件',
  勞動刑事: '勞動法令的刑事案件，含讀全文判定屬職業災害的過失致死、過失傷害',
  誠信法遵刑事: '行賄收賄、內線交易、財報不實、詐貸、逃漏稅等刑事案件',
}

export const JUD_ROLE_GROUPS: JudRoleGroup[] = ['公司為被告', '員工承攬商被告', '公司為被害人', '僅提及', '角色不確定']

export const JUD_ROLE_COLORS: Record<JudRoleGroup, string> = {
  公司為被告: 'var(--color-heat-4)',
  員工承攬商被告: 'var(--color-heat-3)',
  公司為被害人: 'var(--color-heat-6)',
  僅提及: 'var(--color-text-secondary)',
  角色不確定: 'var(--color-text-muted)',
}

export const JUD_ROLE_DESCRIPTIONS: Record<JudRoleGroup, string> = {
  公司為被告: '刑事案件中公司法人是被告，多依兩罰規定被起訴',
  員工承攬商被告: '被告是公司的員工、負責人，或承攬公司工程的業者及其工人，且案件涉及公司業務或廠場',
  公司為被害人: '公司是受害的一方，例如員工侵占、主管收回扣、營業秘密遭竊',
  僅提及: '公司不是當事人，只出現在他人的案件中',
  角色不確定: '無法判斷公司在案件中的角色，例如裁判書全文無法取得',
}

export const JUD_OUTCOMES = ['有罪', '部分有罪', '無罪', '不受理或免訴', '發回更審', '程序裁定']

export const JUD_OUTCOME_DESCRIPTIONS: Partial<Record<string, string>> = {
  有罪: '公司這一方的被告被判有罪',
  部分有罪: '部分被告或部分罪名有罪',
  無罪: '公司這一方的被告無罪',
  不受理或免訴: '以程序判決結束，法院未判斷是否有罪',
  發回更審: '上級法院廢棄原判決，發回下級法院重新審理',
  程序裁定: '以程序裁定結束，未進入實體判斷',
}

export const JUD_RESULT_TIP = '整個案件對公司這一方（公司、公司人員與承攬商）的結果，以最後一次實體裁判為準，分為有罪、部分有罪、無罪、不受理或免訴，另有發回更審與程序裁定。'

export const JUD_LIABILITY_TIP = '本案被起訴或被判決的對象，可能不只一方：公司法人、高階主管、廠級主管、基層員工、承攬商法人、承攬商人員、外部第三人。公司為被害人的案件，指加害的一方。'

export const JUD_LATEST_DATE_TIP = '檢索到的最後一份裁判書的裁判日，不代表案件已經定讞。'

export const judCourtTier = (court: string): number => {
  if (court.includes('最高法院')) return 3
  if (court.includes('高等法院') || court.includes('智慧財產')) return 2
  if (court.includes('地方法院')) return 1
  return 0
}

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
