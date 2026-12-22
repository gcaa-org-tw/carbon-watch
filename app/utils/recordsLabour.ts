import type { LabFilters, LabourRecord } from "~/types/records";

export const LAB_ARTICLE_DESCRIPTIONS: Partial<Record<string, string>> = {
  勞動基準法第9條:
    "勞動契約分定期與不定期；有繼續性的工作應為不定期契約，派遣事業單位與派遣勞工的契約應為不定期契約",
  勞動基準法第17條:
    "雇主依第 16 條（舊制資遣事由）終止勞動契約時，應按年資發給資遣費，並於終止契約 30 日內發給",
  "勞動基準法第17-1條":
    "要派單位不得在派遣勞工與派遣事業單位簽訂勞動契約前，面試或指定特定派遣勞工",
  勞動基準法第21條:
    "工資由勞雇雙方議定，但不得低於基本工資（《最低工資法》施行後實務依最低工資核定）",
  勞動基準法第22條:
    "工資應以法定通用貨幣全額直接給付勞工；但法令另有規定或勞雇雙方另有約定者不在此限",
  勞動基準法第23條:
    "工資每月至少定期發給二次並提供各項目計算明細；雇主應置備工資清冊並保存五年",
  勞動基準法第24條: "延長工作時間與休息日工作的加班費計算標準",
  勞動基準法第27條: "雇主不按期給付工資，主管機關得限期令其給付",
  勞動基準法第30條:
    "正常工時每日不超過 8 小時、每週不超過 40 小時（另有變形工時規定）；雇主應置備出勤紀錄並保存五年，勞工申請副本時不得拒絕",
  勞動基準法第32條:
    "延長工作時間須經工會或勞資會議同意；連同正常工時每日不超過 12 小時，每月不超過 46 小時（經同意得放寬至每月 54 小時、每三個月 138 小時，30 人以上須報備查）",
  勞動基準法第34條:
    "輪班制更換班次時至少應有連續 11 小時休息；公告例外情形經工會或勞資會議同意得變更為不少於連續 8 小時（30 人以上須報備查）",
  勞動基準法第35條:
    "勞工繼續工作 4 小時，至少應有 30 分鐘休息；輪班制或有連續性、緊急性工作者得另行調配",
  勞動基準法第36條:
    "勞工每七日應有二日之休息，其中一日為例假、一日為休息日（變形工時與特定指定行業另有調整規定）",
  勞動基準法第37條:
    "內政部所定應放假的紀念日、節日、勞動節及中央主管機關指定的應放假日，均應休假",
  勞動基準法第38條:
    "依年資給予特別休假；年度終結或契約終止未休的日數應發給工資",
  勞動基準法第39條: "例假、休息日、休假與特別休假工資照給；休假日工作工資加倍",
  勞動基準法第40條:
    "因天災、事變或突發事件有繼續工作必要時，雇主得停止勞工假期，但工資應加倍發給並於事後補假；停止假期應於事後 24 小時內詳述理由報請當地主管機關核備",
  勞動基準法第43條:
    "勞工得因婚、喪、疾病或其他正當事由請假；請假假期及事假以外期間工資給付最低標準，由中央主管機關訂定",
  勞動基準法第49條:
    "禁止妊娠或哺乳期間女工於晚上 10 時至翌晨 6 時工作（註：原第 1 項限制一般女性夜間工作已由司法院釋字第 807 號宣告違憲失其效力，但歷史裁處仍可能引用本條）",
  勞動基準法第50條:
    "女性勞工分娩前後應給予產假 8 星期，妊娠 3 個月以上流產者 4 星期；受僱滿 6 個月者產假期間工資照給，未滿 6 個月者減半",
  勞動基準法第55條: "勞工退休金的給與標準，雇主應於退休日起 30 日內給付",
  勞動基準法第56條:
    "雇主應按月提撥勞工退休準備金專戶存儲；年度終了前估算專戶餘額，不足支應次年度符合退休條件勞工的退休金時，應於次年 3 月底前補足差額",
  勞動基準法第59條:
    "勞工因職業災害死亡、失能、受傷或患病時，雇主應補償醫療費用、工資、失能或死亡補償（同一事故雇主已支付勞保等費用者得抵充）",
  勞動基準法第70條:
    "僱用勞工 30 人以上的雇主應訂立工作規則，報主管機關核備並公開揭示",
  勞動基準法第74條:
    "勞工發現事業單位違反勞工法令時得申訴；雇主不得因申訴而解僱、降調、減薪或為其他不利處分",
  勞工職業災害保險及保護法第12條:
    "投保單位應於勞工到職當日辦理投保、離職當日辦理退保",
  勞工職業災害保險及保護法第17條:
    "投保單位應依勞工月薪資總額申報月投保薪資；薪資於 2 至 7 月調整者應於 8 月底前、8 至次年 1 月調整者應於次年 2 月底前通知保險人",
  勞工職業災害保險及保護法第88條:
    "職業災害認定前勞工得先請普通傷病假，期滿申請留職停薪者雇主應同意；認定為職業災害後改以公傷病假處理",
  性別平等工作法第13條:
    "10 人以上雇主應設申訴管道，30 人以上應訂防治措施及申訴懲戒規範並公開揭示；知悉性騷擾（含接獲申訴與非因申訴）時應採立即有效之糾正及補救措施，接獲申訴及認定結果須通知地方主管機關",
  性別平等工作法第21條:
    "受僱者依法請求生理假、產假、育嬰留職停薪、家庭照顧假等（第 14 條至第 20 條）時，雇主不得拒絕，也不得視為缺勤而影響全勤獎金、考績或為其他不利處分",
  性別工作平等法第13條:
    "10 人以上雇主應設申訴管道，30 人以上應訂防治措施及申訴懲戒規範並公開揭示；知悉性騷擾時應採立即有效之糾正及補救措施，接獲申訴及認定結果須通知地方主管機關（本法 2023 年更名為性別平等工作法）",
  性別工作平等法第21條:
    "受僱者依法請求生理假、產假、育嬰留職停薪、家庭照顧假等（第 14 條至第 20 條）時，雇主不得拒絕，也不得視為缺勤而影響全勤獎金、考績或為其他不利處分（本法 2023 年更名為性別平等工作法）",
};

export const LAB_ARTICLE_LABELS: Partial<Record<string, string>> = {
  勞工職業災害保險及保護法第12條: "未於到職或離職當日辦理投保或退保",
  勞動基準法第9條第1項: "繼續性工作簽定期契約",
  勞動基準法第17條第2項: "未依規定給付資遣費",
  "勞動基準法第17-1條第1項": "要派單位事先面試或指定派遣勞工",
  勞動基準法第21條第1項: "工資低於基本工資",
  勞動基準法第22條: "工資未全額直接給付",
  勞動基準法第22條第2項: "工資未全額直接給付",
  勞動基準法第23條第1項: "未定期發薪或未提供工資明細",
  勞動基準法第23條第2項: "未置備工資清冊",
  勞動基準法第24條: "未依規定給加班費",
  勞動基準法第24條第1項: "未依規定給加班費",
  勞動基準法第24條第2項: "未依規定給休息日工資",
  勞動基準法第27條: "未依限期給付工資",
  勞動基準法第30條第2項: "二週變形工時違反規定",
  勞動基準法第30條第3項: "八週變形工時違反規定",
  勞動基準法第30條第5項: "未置備出勤紀錄",
  勞動基準法第30條第6項: "出勤紀錄未記載至分鐘",
  勞動基準法第32條: "加班違反規定",
  勞動基準法第32條第1項: "加班未經工會或勞資會議同意",
  勞動基準法第32條第2項: "加班超過時數上限",
  勞動基準法第32條第3項: "延長加班上限未報備查",
  勞動基準法第32條第4項: "天災事變加班未通知或未補休",
  勞動基準法第34條第2項: "輪班換班休息不足",
  勞動基準法第34條第3項: "變更換班休息時間未依規定",
  勞動基準法第35條: "連續工作四小時未給休息",
  勞動基準法第36條: "未給例假或休息日",
  勞動基準法第36條第1項: "未給例假或休息日",
  勞動基準法第36條第2項: "變形工時未給例假或休息日",
  勞動基準法第36條第5項: "例假調整未經同意或未報備查",
  勞動基準法第37條: "國定假日未放假",
  勞動基準法第38條: "未依規定給特別休假",
  勞動基準法第38條第1項: "未依規定給特別休假",
  勞動基準法第38條第2項: "特別休假未由勞工排定",
  勞動基準法第38條第4項: "未休特別休假未發工資",
  勞動基準法第39條: "假日工資未照給或出勤未加倍",
  勞動基準法第40條第1項: "停止假期未加倍給薪或未補假",
  勞動基準法第40條第2項: "停止假期未報核備",
  勞動基準法第43條: "未依規定給假或假期工資",
  勞動基準法第49條第1項: "使女工夜間工作違反規定",
  勞動基準法第49條第5項: "使妊娠或哺乳女工夜間工作",
  勞動基準法第50條: "未依規定給產假或產假工資",
  勞動基準法第55條: "未依規定給付退休金",
  勞動基準法第55條第1項: "未依標準給付退休金",
  勞動基準法第55條第3項: "未於期限內給付退休金",
  勞動基準法第56條第2項: "未足額提撥退休準備金",
  勞動基準法第59條: "未依規定給職災補償",
  勞動基準法第59條第1項: "未依規定給職災補償",
  勞動基準法第70條: "工作規則未報備或未公告",
  勞動基準法第70條第1項: "工作規則未報備或未公告",
  勞動基準法第74條第2項: "因勞工申訴而不利對待",
  勞工職業災害保險及保護法第17條: "投保薪資申報不實或未依限調整",
  勞工職業災害保險及保護法第88條: "未給職災勞工傷病假或留職停薪",
  性別工作平等法第13條第1項: "未依規定訂定或公開性騷擾防治措施",
  性別平等工作法第13條第1項: "未依規定訂定或公開性騷擾防治措施",
  性別工作平等法第13條第2項: "知悉性騷擾未立即糾正補救",
  性別平等工作法第13條第2項: "知悉性騷擾未立即糾正補救",
  性別工作平等法第21條第1項: "拒絕性工法所定假別的請求",
  性別工作平等法第21條第2項: "因請性工法假別而不利處分",
  性別平等工作法第21條: "拒絕性工法所定假別的請求或因而不利處分",
  性別平等工作法第21條第2項: "因請性工法假別而不利處分",
};

export const LAB_ACT_DESCRIPTIONS: Partial<Record<string, string>> = {
  勞基法: "勞動基準法，規範工資、工時、休假、退休與職災補償等最低勞動條件",
  職災保險法:
    "勞工職業災害保險及保護法，2022 年 5 月施行，規範職災保險的投保、給付與職災勞工保護",
  性工法:
    "性別平等工作法（2023 年以前稱性別工作平等法），規範性別歧視禁止、性騷擾防治與育嬰留職停薪等措施",
};

const LAB_LAW_PCODES: Partial<Record<string, string>> = {
  勞動基準法: "N0030001",
  性別平等工作法: "N0030014",
  性別工作平等法: "N0030014",
  勞工職業災害保險及保護法: "N0050031",
};

export const labArticleUrl = (article: string): string | null => {
  const m = article.replace(/\s/g, "").match(/^(.+?法)第(\d+(?:-\d+)?)條/);
  if (!m) return null;
  const law = m[1]!.replace("勞基法", "勞動基準法");
  const pcode = LAB_LAW_PCODES[law];
  return pcode
    ? `https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=${pcode}&flno=${m[2]}`
    : null;
};

const TYPE_ARTICLES: Record<string, string[]> = {};
for (const [article, label] of Object.entries(LAB_ARTICLE_LABELS)) {
  if (label) (TYPE_ARTICLES[label] ??= []).push(article);
}

const unique = <T>(list: T[]): T[] =>
  list.filter((x, i) => list.indexOf(x) === i);

const withoutClause = (article: string): string =>
  article.replace(/第\d+項$/, "");

export const labArticleAbbr = (article: string): string =>
  article
    .replace("勞動基準法", "勞基法")
    .replace("勞工職業災害保險及保護法", "職災保險法")
    .replace("性別平等工作法", "性工法")
    .replace("性別工作平等法", "性工法");

export const labTypes = (r: LabourRecord): string[] =>
  unique(
    r["違反條文"].map(
      (article) => LAB_ARTICLE_LABELS[article] || labArticleAbbr(article),
    ),
  );

const typeFull = (key: string): string => {
  const articles = TYPE_ARTICLES[key];
  if (!articles)
    return key
      .replace("勞基法", "勞動基準法")
      .replace("職災保險法", "勞工職業災害保險及保護法")
      .replace("性工法", "性別平等工作法");
  const abbrs = articles.map(labArticleAbbr);
  if (abbrs.some((x) => x !== abbrs[0])) return withoutClause(articles[0]!);
  return [
    ...articles.filter((a) => a.startsWith("性別平等工作法")),
    ...articles,
  ][0]!;
};

export const labTypeName = (key: string): string =>
  TYPE_ARTICLES[key] ? `${key}（${labArticleAbbr(typeFull(key))}）` : key;

export const labTypeTip = (key: string): string => {
  const full = typeFull(key);
  const text = LAB_ARTICLE_DESCRIPTIONS[withoutClause(full)];
  return text ? `<b>${escapeHtml(full)}</b>${escapeHtml(text)}` : "";
};

export const labTitle = (r: LabourRecord): string => {
  const labels = unique(
    r["違反條文"]
      .map((article) => LAB_ARTICLE_LABELS[article])
      .filter((x): x is string => Boolean(x)),
  );
  return labels.length ? labels.join("、") : r["違反法規內容"];
};

export interface LabLawGroup {
  law: string;
  clauses: { text: string; url: string | null }[];
}

export const labLawGroups = (s: string): LabLawGroup[] | null => {
  const groups: string[] = [];
  const clauses: Record<string, string[]> = {};
  const ok = s.split(/[;；]/).every((part) => {
    const p = part.replace(/\s/g, "");
    if (!p) return true;
    const m = p.match(/^(.+?法)(第\d+(?:-\d+)?條(?:第\d+項)?(?:第\d+款)?)$/);
    if (!m) return false;
    const law = m[1]!.replace("勞基法", "勞動基準法");
    if (!clauses[law]) {
      clauses[law] = [];
      groups.push(law);
    }
    if (!clauses[law].includes(m[2]!)) clauses[law].push(m[2]!);
    return true;
  });
  if (!ok || !groups.length) return null;
  return groups.map((law) => ({
    law,
    clauses: clauses[law]!.map((clause) => ({
      text: clause,
      url: labArticleUrl(`${law}${clause}`),
    })),
  }));
};

export const labSummaries = (
  r: LabourRecord,
): { article: string; text: string; url: string | null }[] =>
  unique(r["違反條文"]).flatMap((article) => {
    const text = LAB_ARTICLE_DESCRIPTIONS[withoutClause(article)];
    return text
      ? [
          {
            article: labArticleAbbr(article),
            text,
            url: labArticleUrl(article),
          },
        ]
      : [];
  });

export const labItems = (r: LabourRecord): { label?: string; abbr: string }[] =>
  unique(r["違反條文"]).map((article) => ({
    label: LAB_ARTICLE_LABELS[article],
    abbr: labArticleAbbr(article),
  }));

export type LabFilterField = "act" | "art" | "year";

export const LAB_FILTER_FIELDS: [LabFilterField, string][] = [
  ["act", "法規別"],
  ["art", "裁罰類型"],
  ["year", "年度"],
];

export const labPass =
  (f: LabFilters, except?: LabFilterField) =>
  (r: LabourRecord): boolean =>
    (except === "act" || inFilter(f.act, r["法規別"])) &&
    (except === "art" ||
      !f.art.length ||
      labTypes(r).some((t) => f.art.includes(t))) &&
    (except === "year" || inFilter(f.year, r["處分日期"].slice(0, 4))) &&
    recordsHit(
      [
        r["違反法規內容"],
        r["違法法規法條"],
        r["事業單位名稱或負責人"],
        r["處分字號"],
      ],
      f.q,
    );
