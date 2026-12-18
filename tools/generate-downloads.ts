import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ExcelJS from "exceljs";
import { strToU8, zipSync } from "fflate";
import type { CompanyData } from "../app/types/company";
import type { RecordsDates } from "../app/types/records";

type CellValue = string | number | null | undefined;

interface SheetSpec {
  name: string;
  headers: string[];
  rows: CellValue[][];
  notes?: Record<number, string>;
}

interface ExportTableJson {
  名稱: string;
  欄位: string[];
  列: CellValue[][];
}

interface TrendPoint {
  year: number;
  value: number;
}

interface TrendEntry {
  ghg?: TrendPoint[];
}

interface EmissionChange {
  年度: number;
}

interface FundPeriod {
  年度: number;
  季別: number;
}

interface FundListItem {
  基金代號: string;
  基金名稱: string;
  基金統編: string;
  總市值: number;
  排碳大戶家數: number;
  排碳大戶佔比: number;
  排碳大戶總碳排量: number;
  使用燃煤家數: number;
  是否ESG基金: boolean;
  fundKey: string;
}

interface FundDetailFile {
  meta: FundListItem;
  companies: CompanyData[];
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_DIR = resolve(__dirname, "..");
const PUBLIC_DIR = join(REPO_DIR, ".output", "public");
const OUT_DIR = join(PUBLIC_DIR, "downloads");
const SITE_DATA_DIR = join(REPO_DIR, "app", "assets", "data");

const ID_HEADERS = ["公司全名", "企業簡稱", "統一編號", "股票代號"];

const NOCODE = "公司角色為「僅提及」或「不確定」的案件沒有編碼，留空。";

const EXPECTED_HEADERS: Record<string, string[]> = {
  env: [
    ...ID_HEADERS,
    "管制事業編號",
    "事業名稱",
    "裁處機關",
    "裁處書字號",
    "違反時間",
    "違反法令",
    "裁處金額",
    "裁處時間",
    "是否訴願訴訟",
    "訴願訴訟結果",
    "陳述意見結果",
    "污染類別",
    "違規人名稱",
    "違反事實",
    "違反地址",
    "主旨",
    "裁處理由及法令",
    "限改日期",
    "改善完妥與否",
    "其他處罰方式",
  ],
  lab: [
    ...ID_HEADERS,
    "主管機關",
    "公告日期",
    "處分日期",
    "處分字號",
    "事業單位名稱或負責人",
    "違法法規法條",
    "違反法規內容",
    "罰鍰金額",
    "備註說明",
    "法規別",
  ],
  "osh-penalties": [
    ...ID_HEADERS,
    "主管機關",
    "公告日期",
    "處分日期",
    "處分字號",
    "事業單位名稱或負責人",
    "違法法規法條",
    "違反法規內容",
    "罰鍰金額",
    "職業災害之罹災人數",
    "職業災害之發生日期",
    "職業災害之發生地點",
    "備註說明",
  ],
  "osh-inspections": [
    ...ID_HEADERS,
    "處分日期",
    "處分字號",
    "災害發生日期",
    "災害發生地",
    "工程名稱",
    "災害類型",
    "縣市 / 單位別",
    "事業單位名稱(負責人) / 自然人姓名",
    "事業單位統一編號",
    "違反法規法條",
    "違法法規內容",
  ],
  "osh-accidents": [
    ...ID_HEADERS,
    "事業單位統一編號",
    "事業單位",
    "行業別",
    "災害類型",
    "罹災人數（數量）",
    "業主",
    "業主統一編號",
    "工程名稱",
    "場所（肇災處）",
    "縣市",
    "地址",
    "勞動檢查機構",
    "發生日期",
    "停工日期",
    "復工日期",
    "報告檔名",
    "報告連結",
    "本企業在事故中的身分",
  ],
  jud: [
    ...ID_HEADERS,
    "案件識別碼",
    "案件類別",
    "公司角色",
    "裁判案由",
    "最高審級法院",
    "起始裁判日",
    "最新裁判日",
    "裁判結果分類",
    "最新裁判結果",
    "裁判書數",
    "責任歸屬",
    "被害人身分",
    "原處分類型",
    "原處分金額",
    "法人罰金或法院維持的罰鍰",
    "個人刑度",
    "承攬商罰金",
    "案情摘要",
    "涉案行為摘要",
  ],
};

const RADAR_FIELDS = [
  "2030年溫室氣體絕對減量目標",
  "2030年再生能源使用率目標",
  "2030年能源效率進步目標",
  "2024年再生能源使用率",
  "2022-2024年能源效率進步率",
  "範疇三及減量策略",
] as const;

const PRO_EXTRA_FIELDS: Array<[string, keyof CompanyData]> = [
  ["有關鍵減量策略", "有具體減量策略"],
  ["範疇三揭露", "範疇三揭露"],
  ["範疇三減量規劃", "範疇三減量規劃"],
  ["近三年（2022–2024）能源密集度變化率", "近三年能效進步率"],
  ["節能目標設定", "節能目標設定"],
  ["節能目標年設定", "節能目標年設定"],
  ["2024 年再生能源使用率", "再生能源使用率"],
  ["2024 年再生能源設置容量（kW）", "再生能源設置容量"],
  ["用電大戶再生能源設置義務", "是否完成用電大戶再生能源設置義務"],
  ["中期再生能源目標設定", "中期再生能源目標設定"],
  ["再生能源目標年設定", "再生能源目標年設定"],
  ["RE100 承諾", "RE100 承諾"],
  ["2025 年燃煤使用量（公噸）", "燃煤使用量（公噸）"],
  ["年度變化（%）", "年度變化"],
  ["2025 年用煤佔全台製造業比例", "用煤佔全台製造業比例"],
  ["有永續報告書", "有永續報告書"],
];

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf-8")) as T;
}

function resolveRecordsDataDir(): string {
  const envDir = process.env.RECORDS_DATA_DIR;
  if (!envDir) return join(SITE_DATA_DIR, "records-placeholder");
  const resolved = resolve(envDir);
  const fromRepo = relative(REPO_DIR, resolved);
  if (!isAbsolute(fromRepo) && fromRepo.split(sep)[0] !== "..") {
    throw new Error(
      `RECORDS_DATA_DIR must point outside the repository: ${resolved}`,
    );
  }
  return resolved;
}

function padUbn(value: string | number | null | undefined): string {
  const s = String(value ?? "").trim();
  if (!s) return "";
  return /^\d+$/.test(s) ? s.padStart(8, "0") : s;
}

function dv(value: unknown): CellValue {
  if (value === null || value === undefined) return "";
  if (value === true || value === "\u2705") return "是";
  if (value === false || value === "\u274C") return "否";
  if (typeof value === "string" && /^-?[\d,]+(\.\d+)?$/.test(value)) {
    return Number(value.replace(/,/g, ""));
  }
  if (typeof value === "number" || typeof value === "string") return value;
  return String(value);
}

function companyIds(company: CompanyData): string[] {
  const code = (company["公司代號"] ?? "").trim();
  return [
    company["公司全名"] ?? "",
    company["公司"] ?? "",
    padUbn(company["事業統編"]),
    code === "非上市櫃" ? "" : code,
  ];
}

function emissionYearFor(
  company: CompanyData,
  trendMap: Record<string, TrendEntry>,
  defaultYear: number,
): number | "" {
  const ubn = padUbn(company["事業統編"]);
  const entry = ubn ? trendMap[ubn] : undefined;
  const years = (entry?.ghg ?? [])
    .filter((p) => p.value > 0)
    .map((p) => p.year);
  if (years.length > 0) return Math.max(...years);
  const emission = dv(company["溫室氣體排放量（公噸二氧化碳當量）"]);
  return typeof emission === "number" && emission > 0 ? defaultYear : "";
}

function buildClimateSheet(
  pro: boolean,
  companies: CompanyData[],
  trendMap: Record<string, TrendEntry>,
  defaultYear: number,
): SheetSpec {
  const headers = [
    ...ID_HEADERS,
    "產業分類",
    "代表縣市",
    "溫室氣體排放量（公噸二氧化碳當量）",
    "排放量年度",
    "淨零目標年",
    "2030 年減量目標設定",
    "SBTi 承諾",
    ...(pro ? PRO_EXTRA_FIELDS.map(([label]) => label) : []),
    ...RADAR_FIELDS.map((f) => `${f}評級`),
  ];

  const rows: CellValue[][] = companies.map((c) => {
    const base: CellValue[] = [
      ...companyIds(c),
      c["產業分類"] ?? "",
      c["代表縣市"] ?? "",
      dv(c["溫室氣體排放量（公噸二氧化碳當量）"]),
      emissionYearFor(c, trendMap, defaultYear),
      dv(c["淨零目標年"]),
      dv(c["2030 年減量目標設定"]),
      dv(c["SBTi 承諾"]),
    ];
    const extra: CellValue[] = pro
      ? PRO_EXTRA_FIELDS.map(([, key]) => dv(c[key]))
      : [];
    const radar: CellValue[] = RADAR_FIELDS.map((f) => dv(c[f]));
    return [...base, ...extra, ...radar];
  });

  return {
    name: pro ? "氣候績效資料（專業版）" : "氣候績效資料（簡易版）",
    headers,
    rows,
  };
}

function buildFundsSheet(
  companies: CompanyData[],
  trendMap: Record<string, TrendEntry>,
  defaultYear: number,
): SheetSpec {
  const fundList = readJson<FundListItem[]>(
    join(SITE_DATA_DIR, "fund-list.json"),
  );
  const fundPeriod = readJson<FundPeriod>(
    join(SITE_DATA_DIR, "fund-period.json"),
  );
  const byUbn = new Map<string, CompanyData>();
  for (const c of companies) {
    byUbn.set(padUbn(c["事業統編"]), c);
  }

  const year = fundPeriod["年度"] + 1911;
  const quarter = fundPeriod["季別"];

  const headers = [
    "證券代號",
    "基金統編",
    "基金名稱",
    "是否為 ESG 基金",
    "持股年度",
    "持股季別",
    "總市值（新台幣百萬元）",
    "排碳大戶家數",
    "排碳大戶家數佔比",
    "排碳大戶總碳排量（公噸二氧化碳當量）",
    "使用燃煤家數",
    ...ID_HEADERS,
    "產業分類",
    "持股比率",
    "溫室氣體排放量（公噸二氧化碳當量）",
    "排放量年度",
  ];

  const rows: CellValue[][] = [];
  for (const fund of fundList) {
    const detailPath = join(SITE_DATA_DIR, "funds", `${fund.fundKey}.json`);
    if (!existsSync(detailPath)) continue;
    const detail = readJson<FundDetailFile>(detailPath);
    for (const holding of detail.companies ?? []) {
      const c = byUbn.get(padUbn(holding["事業統編"])) ?? holding;
      rows.push([
        String(fund["基金代號"] ?? ""),
        padUbn(fund["基金統編"]),
        fund["基金名稱"] ?? "",
        fund["是否ESG基金"] ? "是" : "否",
        year,
        quarter,
        fund["總市值"],
        fund["排碳大戶家數"],
        `${fund["排碳大戶佔比"]}%`,
        fund["排碳大戶總碳排量"],
        fund["使用燃煤家數"],
        ...companyIds(c),
        c["產業分類"] ?? "",
        holding["持股比率"] ?? "",
        dv(c["溫室氣體排放量（公噸二氧化碳當量）"]),
        emissionYearFor(c, trendMap, defaultYear),
      ]);
    }
  }

  return {
    name: "基金持股對照",
    headers,
    rows,
    notes: {
      8: "排碳大戶家數佔基金持股企業數的比例。",
    },
  };
}

function buildRecordNotes(
  key: string,
  judNewest: string,
): Record<number, string> | undefined {
  if (key === "lab") {
    return {
      11: "勞工職業災害保險及保護法資料集的原始欄位名稱為「處分金額或滯納金」。",
      13: "本站加上的欄位。標示這筆紀錄來自勞動基準法、性別平等工作法或勞工職業災害保險及保護法的裁處資料集。",
    };
  }
  if (key === "osh-inspections") {
    return {
      5: "同一張處分可能同時列在「職安法裁處」分頁，可用處分字號對應。",
      12: "原始欄位名稱為「統一編號」，為了與企業的統一編號區別而改名。",
      13: "同一張處分違反多個條文時，以「；」併在同一列。",
    };
  }
  if (key === "osh-accidents") {
    return {
      20: "本站加上的欄位。本站存放的職災檢查報告 PDF 副本。",
      21: "本站加上的欄位。事業單位：事故的法定事業單位是本企業。業主：本企業是業主，事故的事業單位是承攬商。肇災場所：事業單位與業主皆非本企業，但場所（肇災處）載明為本企業廠區。為區分雇主與承攬責任，後兩種於本站歸類為「承攬商事故」，與企業本身重大職災分開列計、不重複併算。",
    };
  }
  if (key === "jud") {
    const newestPart = judNewest ? `（檢索至 ${judNewest}）` : "";
    return {
      4: "同一件訴訟的各審級與裁定併為一列，以其中最早的案號（法院代碼、年度、字別、號次）作為識別碼。同一件訴訟涉及多家公司時各列一筆，識別碼相同。",
      5: "環境刑事、勞動刑事、環境行政、勞動行政、誠信法遵刑事、誠信法遵行政。",
      6: "公司在這件訴訟中的身分，取各審級中最重的一個。刑事：公司為被告、公司員工或承攬商為被告、僅提及。行政：公司為當事人、公司內部人為當事人、僅提及。誠信法遵案件另有「公司為被害人」。",
      7: "司法院裁判書所載的案由，行政訴訟的案由多為所涉法規的名稱。各審級案由不同時以「；」並列。",
      8: "這件訴訟中審級最高的法院。",
      9: "檢索到的最早一份裁判書的裁判日。原審裁判書沒有寫公司全名的案件，紀錄從上訴審開始。",
      10: `檢索到的最後一份裁判書的裁判日${newestPart}，不代表案件已經定讞。`,
      11: `以公司這一方（公司法人、其人員、其承攬商）的最後一次實體裁判為準。刑事：有罪、無罪、部分有罪、不受理或免訴、程序裁定、發回更審。行政：公司勝訴（處分撤銷）、公司敗訴（駁回）、部分勝訴、程序裁定、發回更審、公司不是原告。他人提起的行政訴訟不分勝敗，記為「公司不是原告」。${NOCODE}`,
      12: "日期最晚的一份裁判書的結果，自由文字，個別案件會是附隨的裁定。統計請用「裁判結果分類」。",
      13: "這件訴訟中提到該公司的裁判書份數。",
      14: `這件訴訟被起訴或被判決的對象，可複選。公司為被害人的案件填加害的一方，行政訴訟填「無」。${NOCODE}`,
      15: `被害人的身分：本公司員工、承攬商員工、外部人員、移工、廠外民眾、環境、公司本身。${NOCODE}`,
      16: "行政訴訟案件才有值：罰鍰、非罰鍰處分、程序裁定。",
      17: "行政訴訟案件中，主管機關原處分的罰鍰金額。",
      18: "刑事案件是公司法人被判的罰金。行政訴訟案件是法院最後維持的罰鍰，全部撤銷記 0，許可、費用這類非罰鍰處分不記。與「原處分金額」的差別：原處分金額是主管機關原本裁處的罰鍰，本欄是訴訟後仍然成立的金額。",
      19: "公司這一方的個人被告中最重的刑度。",
      20: "公司承攬商的法人在同一案被判的罰金合計。",
      21: "整件訴訟的一行摘要，每一案都有。",
      22: `本案指涉的公司或其人員的行為。${NOCODE}`,
    };
  }
  return undefined;
}

function loadRecordSheet(
  recordsDataDir: string,
  key: string,
  judNewest: string,
): SheetSpec {
  const expected = EXPECTED_HEADERS[key];
  if (!expected) throw new Error(`Unknown record download key: ${key}`);
  const filePath = join(recordsDataDir, "downloads", `${key}.json`);
  const data = readJson<ExportTableJson>(filePath);
  const isPlaceholder = data["欄位"].length === 0 && data["列"].length === 0;
  if (!isPlaceholder) {
    if (
      data["欄位"].length !== expected.length ||
      data["欄位"].some((col, idx) => col !== expected[idx])
    ) {
      throw new Error(
        `Header mismatch in ${filePath}: got [${data["欄位"].join(", ")}], expected [${expected.join(", ")}]`,
      );
    }
  }
  return {
    name: data["名稱"],
    headers: expected,
    rows: data["列"],
    notes: buildRecordNotes(key, judNewest),
  };
}

function csvCell(value: CellValue): string {
  const s = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(sheet: SheetSpec): string {
  const lines = [
    sheet.headers.map(csvCell).join(","),
    ...sheet.rows.map((row) => row.map(csvCell).join(",")),
  ];
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

async function writeXlsx(outPath: string, sheets: SheetSpec[]): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "排碳大戶觀測站";
  for (const spec of sheets) {
    const ws = wb.addWorksheet(spec.name);
    const headerRow = ws.addRow(spec.headers);
    if (spec.notes) {
      for (const [colIdxStr, text] of Object.entries(spec.notes)) {
        const cell = headerRow.getCell(Number(colIdxStr) + 1);
        cell.note = text;
      }
    }
    for (const row of spec.rows) {
      const values = row.map((v) =>
        v === null || v === undefined || v === ""
          ? null
          : typeof v === "number"
            ? v
            : String(v),
      );
      const added = ws.addRow(values);
      values.forEach((v, idx) => {
        if (typeof v === "string") {
          added.getCell(idx + 1).numFmt = "@";
        }
      });
    }
  }
  await wb.xlsx.writeFile(outPath);
}

async function main() {
  if (process.env.RECORDS_ENABLED !== "true") return;

  if (!existsSync(PUBLIC_DIR)) {
    throw new Error(`Missing ${PUBLIC_DIR}. Run nuxt generate first.`);
  }

  const recordsDataDir = resolveRecordsDataDir();
  const dates = readJson<RecordsDates>(join(recordsDataDir, "dates.json"));
  const judNewest = dates["司法案件"]?.["檢索至"] ?? "";

  const companies = readJson<CompanyData[]>(
    join(SITE_DATA_DIR, "company-list.json"),
  );
  const trendMap = readJson<Record<string, TrendEntry>>(
    join(SITE_DATA_DIR, "trend-map.json"),
  );
  const emissionChange = readJson<EmissionChange>(
    join(SITE_DATA_DIR, "emission-change.json"),
  );
  const defaultYear = emissionChange["年度"];

  const easy = buildClimateSheet(false, companies, trendMap, defaultYear);
  const pro = buildClimateSheet(true, companies, trendMap, defaultYear);
  const env = loadRecordSheet(recordsDataDir, "env", judNewest);
  const lab = loadRecordSheet(recordsDataDir, "lab", judNewest);
  const oshPenalties = loadRecordSheet(
    recordsDataDir,
    "osh-penalties",
    judNewest,
  );
  const oshInspections = loadRecordSheet(
    recordsDataDir,
    "osh-inspections",
    judNewest,
  );
  const oshAccidents = loadRecordSheet(
    recordsDataDir,
    "osh-accidents",
    judNewest,
  );
  const jud = loadRecordSheet(recordsDataDir, "jud", judNewest);
  const funds = buildFundsSheet(companies, trendMap, defaultYear);

  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(OUT_DIR, { recursive: true });

  const singleTables: Array<[string, SheetSpec]> = [
    ["easy", easy],
    ["pro", pro],
    ["env", env],
    ["lab", lab],
    ["jud", jud],
    ["funds", funds],
  ];

  for (const [slug, sheet] of singleTables) {
    writeFileSync(join(OUT_DIR, `${slug}.csv`), toCsv(sheet), "utf-8");
    await writeXlsx(join(OUT_DIR, `${slug}.xlsx`), [sheet]);
  }

  const oshSheets = [oshPenalties, oshInspections, oshAccidents];
  const zipEntries: Record<string, Uint8Array> = {};
  for (const sheet of oshSheets) {
    zipEntries[`工安與職災紀錄_${sheet.name}.csv`] = strToU8(toCsv(sheet));
  }
  writeFileSync(join(OUT_DIR, "osh.zip"), zipSync(zipEntries, { level: 6 }));
  await writeXlsx(join(OUT_DIR, "osh.xlsx"), oshSheets);

  console.log(
    `Downloads written to ${OUT_DIR}: 14 files (` +
      `easy ${easy.rows.length}, pro ${pro.rows.length}, env ${env.rows.length}, ` +
      `lab ${lab.rows.length}, osh ${oshPenalties.rows.length}/${oshInspections.rows.length}/${oshAccidents.rows.length}, ` +
      `jud ${jud.rows.length}, funds ${funds.rows.length})`,
  );
}

main();
