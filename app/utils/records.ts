import type {
  EnvFilters,
  EnvOptionInfo,
  EnvRecord,
  EnvType,
  JudCategory,
  LabourAct,
  RecordsDates,
  RecordsKind,
  RecordsPeriod,
  RecordsSort,
  RecordsTab,
} from "~/types/records";

export const RECORDS_DEFAULT_START = 2022;
export const RECORDS_YEARS = [
  2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026,
];
export const RECORDS_LAST_YEAR = RECORDS_YEARS[RECORDS_YEARS.length - 1]!;

export const RECORDS_TABS: { key: RecordsTab; slug: string; label: string }[] =
  [
    { key: "all", slug: "", label: "全部" },
    { key: "env", slug: "env", label: "環境裁罰" },
    { key: "lab", slug: "lab", label: "勞動裁罰" },
    { key: "osh", slug: "osh", label: "工安與職災" },
    { key: "jud", slug: "jud", label: "司法案件" },
  ];

export const RECORDS_NOTES: Record<RecordsTab, string> = {
  all: "環境裁罰收錄空氣污染、水污染、廢棄物、毒性及關注化學物質、土壤及地下水污染、噪音、環境影響評估的裁處；勞動裁罰收錄違反勞動基準法、性別平等工作法、勞工職業災害保險及保護法的裁處。",
  env: "環境類裁罰收錄環境部裁處資料的全部裁處，分為空氣污染、水污染、廢棄物、毒性及關注化學物質、土壤及地下水污染、噪音、環境影響評估七類；亦收錄未處罰鍰與註記「案件廢止」的處分。",
  lab: "勞動裁罰資料涵蓋與大型製造業日常勞動條件最直接相關的《勞動基準法》、《性別平等工作法》及《勞工職業災害保險及保護法》；其餘法規因公開資料多屬行政滯納金（如《勞工退休金條例》）或排碳大戶之裁罰件數極少，故暫不納入以維持指標鑑別度。違反《職業安全衛生法》紀錄另列於「工安與職災」統計。",
  osh: "本區並列「職安法裁處」與「重大職災」紀錄（重大職災發生後通常亦會產生職安法罰鍰，兩者分別統計）。為區分法定雇主與承攬關係責任，總表「重大職災」欄位列計「該企業本身」為事業單位之案件；承攬商於該企業廠區內發生之重大工安事故，則與企業本身案件分開列計、不重複併算，並單獨呈現於各企業工安與職災頁面之承攬商事故欄位與明細清單。",
  jud: "司法案件僅收錄「刑事」判決（不包含行政訴訟，行政裁罰結果請見各裁罰頁籤），依涉案法規分為三類：環境刑事（空污、水污、飲用水、廢清、毒管、土污、噪音、環評八部法律）、勞動刑事（勞動基準法、性別平等工作法、職業安全衛生法、勞工職業災害保險及保護法，以及經判讀屬職業災害的過失致死傷）與誠信法遵刑事（行賄、內線交易、財報不實、詐貸、逃漏稅等）。被告涵蓋企業本身或涉業務犯罪的員工、承攬商。同一件訴訟歷經各審級的判決與裁定，併為一案計算，「最新裁判日」為檢索到的最後一份裁判書日期，不代表案件已定讞。企業為被害人（如員工侵占、營業秘密遭竊）或僅在他人案件中被提及者，並非企業的違法紀錄，預設不計入。",
};

export const RECORDS_KINDS: RecordsKind[] = ["env", "lab", "osh", "jud"];

export const RECORDS_COMPANY_NOTES: Record<RecordsKind, string> = {
  env: RECORDS_NOTES.env,
  lab: RECORDS_NOTES.lab,
  osh: "本區並列「職安法裁處」與「重大職災」紀錄（重大職災發生後通常亦會產生職安法罰鍰，兩者分別統計）。標示「職場重大災害檢查」者，為重大災害發生後經勞動檢查並裁罰的職安法裁處，已含在職安法裁處次數內。為區分法定雇主與承攬關係責任，本企業為事業單位之「重大職災」與承攬商於本企業廠區內發生之「承攬商事故」分開列計、不重複併算，承攬商事故另於右側摘要欄位、時間軸與清單中呈現。若職安法裁處載有災害發生日期，清單、詳情與時間軸會與同日的重大職災紀錄建立對照連結；目前僅「職場重大災害檢查」處分與 2026 年 7 月起公告的裁處載有該日期，其餘裁處無法比對對應。",
  jud: RECORDS_NOTES.jud,
};

export const RECORDS_UNITS: Record<RecordsKind, string> = {
  env: "次",
  lab: "次",
  osh: "筆",
  jud: "件",
};

export const RECORDS_SINCE: Record<RecordsKind, string> = {
  env: "本站收錄 2016 年起的裁處",
  lab: "本站收錄 2016 年起的裁處；勞工職業災害保險及保護法自 2022 年 5 月施行；勞動基準法 2020 年 6 月以前、性別平等工作法 2024 年 3 月以前的裁處，勞動部公開資料未公開裁罰金額",
  osh: "本站收錄 2016 年起的紀錄；重大職災 2018 年起，職場重大災害檢查註記 2024 年起",
  jud: "本站收錄最新裁判日 2016 年起的案件",
};

export const COMPANY_RECORDS_TABS: Record<string, RecordsKind | undefined> = {
  "": "env",
  lab: "lab",
  osh: "osh",
  jud: "jud",
};

export const companyRecordsPath = (taxId: string, kind: RecordsKind): string =>
  `${companyPath(taxId)}/records/${kind === "env" ? "" : `${kind}/`}`;

export const inRecordsPeriod = (
  date: string,
  period: RecordsPeriod,
): boolean => {
  const year = Number(date.slice(0, 4));
  return year >= period.start && year <= period.end;
};

export const formatRecordsPeriod = (period: RecordsPeriod): string =>
  period.start === period.end
    ? `${period.start} 年`
    : `${period.start}–${period.end} 年`;

export const ENV_TYPE_DESCRIPTIONS: Record<EnvType, string> = {
  空氣污染: "工廠、鍋爐等固定污染源、營建工程與車輛等移動污染源排放的空氣污染",
  水污染: "廢水、污水的排放與處理，含飲用水",
  廢棄物:
    "事業廢棄物與一般廢棄物的貯存、清除、處理與再利用，含清除處理機構、源頭減量及資源回收與限制產品過度包裝",
  毒性及關注化學物質: "毒性及關注化學物質的運作與管理",
  土壤及地下水污染: "土壤與地下水污染的調查、控制與整治",
  噪音: "工廠、營建工程等噪音源的音量超過管制標準",
  環境影響評估: "違反環境影響評估法，開發單位應依審查結論與環評書件內容執行",
};

export const ENV_TYPES = Object.keys(ENV_TYPE_DESCRIPTIONS) as EnvType[];

export const ENV_OPTIONS: EnvOptionInfo[] = [
  {
    key: "固定空污",
    type: "空氣污染",
    description: "工廠、鍋爐等固定污染源與營建工程",
  },
  {
    key: "移動空污",
    type: "空氣污染",
    description: "車輛等移動污染源，多為違反空氣品質維護區管制措施",
  },
  ...ENV_TYPES.filter(
    (type): type is Exclude<EnvType, "空氣污染"> => type !== "空氣污染",
  ).map((type) => ({
    key: type,
    type,
    description: ENV_TYPE_DESCRIPTIONS[type],
  })),
];

export const LABOUR_ACTS: LabourAct[] = ["勞基法", "性工法", "職災保險法"];

export const JUD_CATEGORIES: JudCategory[] = [
  "環境刑事",
  "勞動刑事",
  "誠信法遵刑事",
];

const trimZeros = (s: string): string => s.replace(/\.?0+$/, "");

export const formatMoney = (v: number): string => {
  if (v >= 1e8) return `${trimZeros((v / 1e8).toFixed(2))} 億`;
  if (v >= 1e4)
    return `${(v / 1e4).toLocaleString("en-US", { maximumFractionDigits: 1 })} 萬`;
  return Math.round(v).toLocaleString("en-US");
};

export const formatCount = (n: number): string =>
  Math.round(n).toLocaleString("en-US");

export const formatWan = (v: number): string => {
  if (v >= 1e8) return `${(v / 1e8).toFixed(2)} 億`;
  if (v >= 1e4) return `${formatCount(v / 1e4)} 萬`;
  return formatCount(v);
};

const NICE_STEPS = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

export const niceCeil = (v: number): number => {
  const e = Math.pow(10, Math.floor(Math.log10(v)));
  return NICE_STEPS.find((f) => f * e >= v)! * e;
};

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

export const dictTip =
  (dict: Partial<Record<string, string>>) =>
  (key: string): string => {
    const text = dict[key];
    return text ? `<b>${escapeHtml(key)}</b>${escapeHtml(text)}` : "";
  };

export const recordsYearMonth = (date: string): string =>
  `${Number(date.slice(0, 4))} 年 ${Number(date.slice(5, 7))} 月`;

export const recordsYears = (period: RecordsPeriod): number[] =>
  RECORDS_YEARS.filter((year) => year >= period.start && year <= period.end);

export const countBy = <T>(
  rows: T[],
  key: (row: T) => string | string[],
): [string, number][] => {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    const keys = key(row);
    const list = Array.isArray(keys)
      ? keys.filter((k, i) => keys.indexOf(k) === i)
      : [keys];
    for (const k of list) {
      if (k) counts[k] = (counts[k] ?? 0) + 1;
    }
  }
  return Object.keys(counts)
    .map((k): [string, number] => [k, counts[k]!])
    .sort((a, b) => b[1] - a[1]);
};

export const pairsFor = (
  all: [string, number][],
  sub: [string, number][],
): [string, number][] => {
  const counts = Object.fromEntries(sub);
  return all.map(([k]) => [k, counts[k] ?? 0]);
};

export const inFilter = (selected: string[], value: string): boolean =>
  !selected.length || selected.includes(value);

export const toggleValue = (list: string[], value: string): string[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export const recordsHit = (fields: string[], q: string): boolean =>
  !q || fields.some((field) => field.includes(q));

export type RecordsSortKey = string | number | null | undefined;

const recordsCollator = new Intl.Collator("zh-Hant-TW-u-co-stroke", {
  numeric: true,
});

export const sortRecords = <T>(
  rows: T[],
  sort: RecordsSort,
  defaults: { sort: string; dir: number },
  key: (row: T, sort: string) => RecordsSortKey,
  collate = false,
  compare?: (a: T, b: T, sort: string, dir: number) => number | undefined,
): T[] => {
  const levels: [string, number][] = [[sort.sort, sort.dir]];
  if (sort.sort2 && sort.sort2 !== sort.sort)
    levels.push([sort.sort2, sort.dir2 ?? -1]);
  levels.push([defaults.sort, defaults.dir]);
  return [...rows].sort((a, b) => {
    for (const [s, dir] of levels) {
      const custom = compare?.(a, b, s, dir);
      if (custom !== undefined) {
        if (custom) return custom;
        continue;
      }
      const ka = key(a, s);
      const kb = key(b, s);
      if (ka === kb) continue;
      if (ka === null || ka === undefined || (collate && ka === "")) return 1;
      if (kb === null || kb === undefined || (collate && kb === "")) return -1;
      if (collate && typeof ka === "string" && typeof kb === "string") {
        const order = recordsCollator.compare(ka, kb);
        if (order) return order * dir;
        continue;
      }
      return (ka < kb ? -1 : 1) * dir;
    }
    return 0;
  });
};

export const toggleRecordsSort = (sort: RecordsSort, key: string) => {
  if (sort.sort === key) {
    sort.dir = -sort.dir;
    return;
  }
  sort.sort2 = sort.sort;
  sort.dir2 = sort.dir;
  sort.sort = key;
  sort.dir = -1;
};

export const focusRecordsControl = (
  root: Element | null,
  selector: string,
  index: number,
): boolean => {
  const el =
    index < 0
      ? undefined
      : root?.querySelectorAll<HTMLElement | SVGElement>(selector)[index];
  el?.focus();
  return Boolean(el);
};

export interface RecordsFilterItem<F extends string = string> {
  field: F;
  value: string;
  label: string;
}

export const recordsFilterItems = <F extends string>(
  filters: Record<F, string[]>,
  fields: [F, string][],
  name: (field: F, value: string) => string = (_field, value) => value,
): RecordsFilterItem<F>[] =>
  fields.flatMap(([field, label]) =>
    filters[field].map((value) => ({
      field,
      value,
      label: `${label}：${name(field, value)}`,
    })),
  );

export const recordsSource = (kind: RecordsKind, d: RecordsDates): string => {
  if (kind === "env")
    return `資料來源：環境部列管事業污染源裁處資料，資料更新至 ${d["資料同步至"] || d["環境裁處"]["擷取日期"]}，裁處時間至 ${d["環境裁處"]["最新裁處日期"]}`;
  if (kind === "lab") {
    const latest =
      d["資料同步至"] ||
      [d["勞基法裁處"], d["性工法裁處"], d["職災保險法裁處"]]
        .map((x) => x["擷取日期"])
        .sort()
        .at(-1);
    return `資料來源：勞動部開放資料集（勞動基準法、性別平等工作法、勞工職業災害保險及保護法裁處），資料更新至 ${latest}`;
  }
  if (kind === "osh") {
    const pacsLatest =
      [d["重大職災"]["擷取日期"], d["重大職災網頁"]["擷取日期"]]
        .filter(Boolean)
        .sort()
        .at(-1) || "";
    return `資料來源：勞動部開放資料集職安法裁處（資料更新至 ${d["資料同步至"] || d["職安法裁處"]["擷取日期"]}）、職安署重大職業災害公開網（${pacsLatest}）、職場重大災害檢查訊息（${d["職場重大災害檢查"]["擷取日期"]}）`;
  }
  return `資料來源：司法院裁判書，檢索至 ${d["司法案件"]["檢索至"]}`;
};

export const ENV_LAW_DESCRIPTIONS: Partial<Record<string, string>> = {
  空氣污染防制法:
    "規範工廠等固定污染源、車輛等移動污染源與營建工程的空氣污染物排放",
  廢棄物清理法: "規範一般廢棄物與事業廢棄物的貯存、清除、處理與再利用",
  水污染防治法: "規範事業廢水與污水的排放，排放須取得許可並符合放流水標準",
  毒性及關注化學物質管理法:
    "規範毒性及關注化學物質的運作、標示、申報與事故應變",
  土壤及地下水污染整治法:
    "規範土壤及地下水污染的調查、管制與整治，以及污染行為人與場址關係人的責任",
  環境影響評估法:
    "開發行為須先經環境影響評估，開發單位應依審查結論與環評書件內容執行",
  噪音管制法: "規範工廠、營建工程等噪音源的音量",
  臺北市公廁環境衛生管理自治條例: "臺北市對公共廁所清潔與管理的規定",
  高雄市環境維護管理自治條例: "高雄市對環境清潔與維護的規定",
  毒性化學物質管理法:
    "規範毒性化學物質的運作與管理（本法 2019 年更名為毒性及關注化學物質管理法）",
  水污染防治措施及檢測申報管理辦法:
    "規範事業的水污染防治措施、廢水檢測與定期申報",
  飲用水管理條例: "規範飲用水水源保護、飲用水設備與水質",
  事業廢棄物貯存清除處理方法及設施標準:
    "事業廢棄物貯存、清除、處理的方法與設施標準",
  事業自行清除處理事業廢棄物許可管理辦法:
    "事業自行清除、處理事業廢棄物須取得許可",
  經濟部事業廢棄物再利用管理辦法: "經濟部主管事業的事業廢棄物再利用規定",
  固定污染源空氣污染物連續自動監測設施管理辦法:
    "規範固定污染源設置空氣污染物連續自動監測設施，以及監測資料的傳輸與申報",
  營建工程空氣污染防制設施管理辦法: "規範營建工程應採取的空氣污染防制設施",
  煉鋼及鑄造電爐粒狀污染物管制及排放標準:
    "煉鋼與鑄造電爐粒狀污染物的管制規定與排放標準",
  廢棄物清理法施行細則: "依廢棄物清理法第76條訂定，補充該法的執行規定",
  放流水標準:
    "依水污染防治法訂定，規定事業、污水下水道系統與建築物污水處理設施放流水的水質項目與限值",
  水污染防治措施計畫及許可申請審查管理辦法:
    "依水污染防治法訂定，規範水污染防治措施計畫與廢（污）水排放、貯留、稀釋許可的申請與審查",
  資源回收再利用法:
    "促進資源節約、回收與再利用，減少廢棄物產生，含限制產品過度包裝的規定（2026 年 6 月更名為資源循環推動法）",
  高雄市空地空屋管理自治條例: "高雄市對空地、空屋管理維護的規定",
};

export type EnvFilterField = "law" | "type" | "fac" | "year";

export const ENV_FILTER_FIELDS: [EnvFilterField, string][] = [
  ["law", "違反法條"],
  ["type", "裁罰類型"],
  ["fac", "裁罰對象"],
  ["year", "年度"],
];

export const isDailyPenalty = (r: EnvRecord): boolean =>
  /按日連續處罰/.test(r["其他處罰方式"]);

const envSearchFields = (r: EnvRecord): string[] => [
  r["違反事實"],
  r["主旨"],
  r["違反法令"],
  r["裁罰對象"],
  r["裁罰類型"],
  `${r["裁處機關"]} ${r["裁處書字號"]}`,
  r["裁處理由及法令"],
  r["違規人名稱"],
  r["違反地址"],
  r["違規人管制編號"],
  r["管制事業編號"],
];

export const envPass =
  (f: EnvFilters, except?: EnvFilterField) =>
  (r: EnvRecord): boolean =>
    (except === "law" || inFilter(f.law, r["法規名稱"])) &&
    (except === "type" || inFilter(f.type, r["裁罰類型"])) &&
    (except === "fac" || inFilter(f.fac, r["裁罰對象"])) &&
    (except === "year" || inFilter(f.year, r["裁處時間"].slice(0, 4))) &&
    recordsHit(envSearchFields(r), f.q);

export const recordsFineRadius = (fine: number): number =>
  fine <= 5000 ? 2 : Math.min(11, 2 + 2.25 * Math.log10(fine / 5000));

export const RECORDS_CHART = {
  bar: "var(--color-green-300)",
  bar2: "var(--color-text-secondary)",
  axis: "#D9D7CA",
  label: "#C4BE9A",
  muted: "var(--color-text-muted)",
  hatch: "var(--color-bg-overlay)",
};
