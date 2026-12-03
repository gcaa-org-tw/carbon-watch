/**
 * Company Data Transformer
 * 
 * This script implements Phase 1 (item 3) of the data source roadmap:
 * - Reads raw CSV files from raw-data/
 * - Transforms data into unified JSON schema for UI layer
 * - Outputs to app/assets/data/ directory
 * 
 * ## Usage
 * 
 * ```bash
 * npm run transform-company-data
 * ```
 * 
 * ## Input
 * 
 * - **Source 1**: `raw-data/I. 總表（易讀版）.csv` - Basic company data
 * - **Source 2**: `raw-data/I. 總表（進階版）.csv` - Advanced company data
 * - **Source 3**: `raw-data/I. 總表各欄數值分級.csv` - Grade mapping for numeric fields
 * 
 * ## Output
 * 
 * ### Company List (`app/assets/data/company-list.json`)
 * 
 * Merged data from basic and advanced company tables.
 * 
 * ### Company Grade Map (`app/assets/data/company-grade-map.json`)
 * 
 * Grade mapping for numeric fields:
 * 
 * ```typescript
 * interface GradeMap {
 *   [欄位名稱: string]: Array<{
 *     max?: number;
 *     min?: number;
 *     label: string;
 *   }>;
 * }
 * ```
 * 
 * ### Region List (`app/assets/data/region-list.json`)
 *
 * Array of counties where at least one of the 287 排碳大戶 operates a factory
 * (year 113), ordered north-to-south. Sourced from each company's
 * factoryCounties so the /companies?region=XX dropdown matches the home page
 * map's 排碳縣市分佈 — clicking the map and selecting from the dropdown both
 * include the same set of companies (any UBN with a factory in that county,
 * not just UBNs whose HQ 代表縣市 matches).
 * 
 * ### Industry List (`app/assets/data/industry-list.json`)
 * 
 * Array of 產業分類 with counts, ordered by count descending:
 * 
 * ```typescript
 * Array<{ industry: string; count: number }>
 * ```
 * 
 * ## Implementation Notes
 * 
 * - Uses CSV parser that handles quoted fields and special characters
 * - Merges basic and advanced data by company name (公司)
 * - Logs all operations for transparency and traceability
 * - Follows the data source roadmap (Phase 1, item 3)
 * - missing abbr: 國巨, 彩晶, 穩懋, 永豐實, 唐榮公司, 中碳, 中環, 精金, 台燿, 晶碩, 台達化, 台耀, 環泰, 台鹽, 台半
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { Logger } from './lib/logger.js';
import { createFactoryUBNResolver, normalizeCounty } from './lib/normalize.js';
import { loadCoalByUBN, padUBN, type YearTonnes } from './lib/coal-source.js';
import { assertCompanyTaxIds } from './lib/company-checks.js';

// Get directory path for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Paths
const RAW_DATA_DIR = join(__dirname, '..', 'raw-data');
const OUTPUT_DIR = join(__dirname, '..', 'app', 'assets', 'data');

/**
 * Parse CSV string to array of objects
 */
function parseCSV(csvContent: string): Record<string, string>[] {
  const lines = csvContent.split('\n').filter(line => line.trim());
  
  if (lines.length === 0) {
    return [];
  }

  // Parse header
  const headers = parseCSVLine(lines[0]);
  
  // Parse data rows
  const data: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === 0) continue;
    
    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });
    data.push(row);
  }
  
  return data;
}

/**
 * Parse a single CSV line, handling quoted fields
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];
    
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Escaped quote
        current += '"';
        i++; // Skip next quote
      } else {
        // Toggle quote mode
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      // End of field
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  
  // Add last field
  result.push(current);
  
  return result;
}

/**
 * Parse a number string from CSV (handles commas and whitespace)
 */
function parseNumber(value: string): number | undefined {
  if (!value || value === '') return undefined;
  // Remove commas and whitespace
  const cleaned = value.replace(/[,\s]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? undefined : num;
}

/**
 * Grade definition interface
 */
interface GradeDefinition {
  max?: number;
  min?: number;
  label: string;
}

/**
 * Grade map interface
 */
type GradeMap = Record<string, GradeDefinition[]>;

/**
 * Transform grade map data
 */
function transformGradeMap(rawData: Record<string, string>[]): GradeMap {
  const gradeMap: GradeMap = {};
  
  for (const row of rawData) {
    const 欄位名稱 = row['欄位名稱'];
    const 分級名稱 = row['分級名稱'];
    
    if (!欄位名稱 || !分級名稱) {
      continue;
    }
    
    if (!gradeMap[欄位名稱]) {
      gradeMap[欄位名稱] = [];
    }
    
    const grade: GradeDefinition = {
      label: 分級名稱,
    };
    
    const minValue = parseNumber(row['最小值']);
    const maxValue = parseNumber(row['最大值']);
    
    if (minValue !== undefined) {
      grade.min = minValue;
    }
    if (maxValue !== undefined) {
      grade.max = maxValue;
    }
    
    gradeMap[欄位名稱].push(grade);
  }
  
  return gradeMap;
}

/**
 * Merge company data from basic and advanced tables
 */
function mergeCompanyData(
  basicData: Record<string, string>[],
  advancedData: Record<string, string>[]
): Record<string, string>[] {
  // Create a map for quick lookup of advanced data by company name
  const advancedMap = new Map<string, Record<string, string>>();
  for (const row of advancedData) {
    const companyName = row['公司'];
    if (companyName) {
      advancedMap.set(companyName, row);
    }
  }
  
  // Merge basic and advanced data
  const mergedData: Record<string, string>[] = [];
  
  for (const basicRow of basicData) {
    const companyName = basicRow['公司'];
    const advancedRow = advancedMap.get(companyName);
    
    // Merge basic row with advanced row (advanced data takes precedence for duplicate keys)
    const mergedRow: Record<string, string> = {
      ...basicRow,
      ...(advancedRow || {}),
    };
    
    mergedData.push(mergedRow);
  }
  
  return mergedData;
}

const HUB_PASSTHROUGH_FIELDS = ['公司代號', '節能目標年設定', '再生能源目標年設定', '曾用名稱', '產業小類'] as const;

/**
 * Add 代表縣市, 事業統編, 公司全名 to each company.
 *
 * Source: hub 排碳大戶表_Data. 代表縣市 is its 最大廠所處縣市 column, which
 * reads the roster's max-emission county.
 */
function addRepresentativeCity(
  companyList: Record<string, string>[],
  hubData: Record<string, string>[],
  logger: Logger
): Record<string, string>[] {
  logger.info('Step 3: Adding 代表縣市, 事業統編, and 公司全名 data');

  // Hub: 公司簡稱 -> { 統一編號, 公司全稱 }.
  const hubByAbbr = new Map<string, { taxCode: string; fullName: string; row: Record<string, string> }>();
  for (const row of hubData) {
    const abbr = row['公司簡稱']?.trim();
    const taxCode = row['統一編號']?.trim();
    const fullName = row['公司全稱']?.trim() ?? '';
    if (abbr && taxCode) {
      hubByAbbr.set(abbr, { taxCode, fullName, row });
    }
  }
  logger.info(`Loaded ${hubByAbbr.size} 公司簡稱 mappings from 排碳大戶表_Data.csv`);

  let successCount = 0;
  const failedCompanies: string[] = [];

  for (const company of companyList) {
    const companyName = company['公司'];
    const hubMatch = hubByAbbr.get(companyName);

    if (!hubMatch) {
      failedCompanies.push(companyName);
      logger.info(`Cannot find tax_code for company: ${companyName}`);
      continue;
    }

    const { taxCode, fullName } = hubMatch;
    const city = hubMatch.row['最大廠所處縣市']?.trim() ?? '';

    for (const field of HUB_PASSTHROUGH_FIELDS) {
      const value = hubMatch.row[field]?.trim();
      if (value && value !== 'NA') company[field] = value;
    }

    if (!city) {
      failedCompanies.push(companyName);
      logger.info(`Cannot find 代表縣市 for company: ${companyName} (tax_code: ${taxCode})`);
      company['事業統編'] = taxCode;
      if (fullName) company['公司全名'] = fullName;
      continue;
    }

    company['代表縣市'] = city;
    company['事業統編'] = taxCode;
    if (fullName) company['公司全名'] = fullName;
    successCount++;
  }

  logger.success(`Successfully added 代表縣市 for ${successCount}/${companyList.length} companies`);
  if (failedCompanies.length > 0) {
    logger.info(`Failed to map ${failedCompanies.length} companies:`);
    failedCompanies.forEach(name => logger.info(`  - ${name}`));
  }

  return companyList;
}

const EMISSION_YEARS = [2025, 2024, 2023, 2022] as const;

/**
 * Override the 年碳排 (latest emission) and 年度變化 (YoY) on each company using
 * the SOT 溫室氣體排放 tab in raw-data/溫室氣體排放.csv (the same SOT that powers
 * the trend charts). Falls back to leaving the 易讀版 value in place for the
 * handful of companies whose 公司全名 doesn't appear in the SOT tab.
 *
 * Why: 易讀版 carries a 排放量 snapshot from an older year (台塑化's
 * 24,467,047 was the 2022 number), and the hub 總碳排放量_2024 column was also
 * stale, so CompanyHeader was displaying outdated numbers and an incorrect
 * 較去年 delta. The SOT tab keeps 2022-2025 總排放 fields in lockstep.
 */
function applyLatestEmissionFromTrend(
  companyList: Record<string, string>[],
  trendCsvData: Record<string, string>[],
  logger: Logger
): Record<string, string>[] {
  const parseNum = (raw: string | undefined): number | null => {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!trimmed || trimmed === 'NA' || trimmed === 'N/A' || trimmed.startsWith('#')) {
      return null;
    }
    const n = parseFloat(trimmed.replace(/,/g, ''));
    return isNaN(n) ? null : n;
  };

  // Build 事業統編 (8-digit, zero-padded) → {year → 總排放} map. UBN is more
  // reliable than 公司全名 — name matching misses 臺/台 variants (台泥, 台紙,
  // 台鹽, 台群, 湯淺電池) and corporate renames (中華凸版電子 → 中華科盛德光罩,
  // same UBN).
  const padUbn = (raw: string | undefined): string =>
    (raw || '').trim().padStart(8, '0');

  const byUbn = new Map<string, Map<number, number | null>>();
  for (const row of trendCsvData) {
    const ubn = padUbn(row['事業統編']);
    if (!ubn) continue;
    byUbn.set(ubn, new Map(EMISSION_YEARS.map(year => [year, parseNum(row[`${year}總排放`])])));
  }
  logger.info(`Loaded latest-year emissions for ${byUbn.size} companies from 溫室氣體排放.csv`);

  // Pick the most recent year that has a non-zero report. Trend SOT
  // occasionally has 0 for the latest year when the company hasn't published
  // its sustainability report yet; "0 噸" displayed on the website would
  // misrepresent that as actual zero emission.
  const positive = (v: number | null | undefined): v is number => v !== null && v !== undefined && v > 0;
  const pickLatest = (e: Map<number, number | null>): { value: number; year: number } | null => {
    for (const year of EMISSION_YEARS) {
      const value = e.get(year);
      if (positive(value)) return { value, year };
    }
    return null;
  };

  let updatedEmission = 0;
  let updatedDelta = 0;
  const latestYearCounts = new Map<number, number>();
  let missingMatch = 0;

  for (const company of companyList) {
    const ubn = padUbn(company['事業統編']);
    const entry = ubn ? byUbn.get(ubn) : undefined;

    if (!entry) {
      // Keep existing 易讀版 value; null out 年度變化 unless already computed elsewhere.
      if ((company as Record<string, unknown>)['年度變化'] === undefined) {
        (company as Record<string, unknown>)['年度變化'] = null;
      }
      missingMatch++;
      continue;
    }

    const latest = pickLatest(entry);
    if (latest) {
      company['溫室氣體排放量（公噸二氧化碳當量）'] = Math.round(latest.value).toLocaleString('en-US');
      updatedEmission++;
      latestYearCounts.set(latest.year, (latestYearCounts.get(latest.year) ?? 0) + 1);
    }

    // 年度變化 compares the latest reported year with the year before it,
    // and only when both are positive.
    const previous = latest ? entry.get(latest.year - 1) : null;
    if (latest && positive(previous)) {
      const delta = ((latest.value - previous) / previous) * 100;
      (company as Record<string, unknown>)['年度變化'] = Math.round(delta * 10) / 10;
      updatedDelta++;
    } else {
      (company as Record<string, unknown>)['年度變化'] = null;
    }
  }

  logger.success(
    `Overrode 年碳排 from SOT 溫室氣體排放: ${updatedEmission}/${companyList.length} (latest year: ` +
      EMISSION_YEARS.map(year => `${year}=${latestYearCounts.get(year) ?? 0}`).join(', ') + ')'
  );
  logger.success(
    `Computed 年度變化 (latest year vs the year before): ${updatedDelta}/${companyList.length}`
  );
  if (missingMatch > 0) {
    logger.info(`  ${missingMatch} companies fell through (事業統編 not in SOT tab)`);
  }

  return companyList;
}

/**
 * Year-on-year change for the home hero, on the newest year in 溫室氣體排放.csv
 * against the year before. 排放變化率 sums 總排放 over every row of the tab
 * except companies with a 電力供應業 factory in 工廠縣市排放_歷年.csv (blank = 0);
 * this reproduces the curated 2024 vs 2023 figure of -1.38%. 上升家數 counts
 * site companies whose emission rose between the same two years.
 */
function computeEmissionChange(
  companyList: Record<string, string>[],
  trendCsvData: Record<string, string>[],
  factoryRows: Record<string, string>[],
  logger: Logger
): { 年度: number; 比較年度: number; 排放變化率: number; 上升家數: number } {
  const value = (row: Record<string, string>, year: number) => parseNumber(row[`${year}總排放`]) ?? 0;
  const 年度 = EMISSION_YEARS.find(year => trendCsvData.some(row => value(row, year) > 0)) ?? EMISSION_YEARS[0];
  const 比較年度 = 年度 - 1;

  const powerUbns = new Set(
    factoryRows.filter(row => row['行業分類']?.trim() === '電力供應業').map(row => padUBN(row['事業統編']))
  );
  const counted = trendCsvData.filter(row => !powerUbns.has(padUBN(row['事業統編'])));
  const total = (year: number) => counted.reduce((sum, row) => sum + value(row, year), 0);
  const 排放變化率 = Math.round(((total(年度) - total(比較年度)) / total(比較年度)) * 10000) / 100;

  const siteUbns = new Set(companyList.map(company => padUBN(company['事業統編'])));
  const 上升家數 = trendCsvData.filter(row => {
    if (!siteUbns.has(padUBN(row['事業統編']))) return false;
    const before = value(row, 比較年度);
    return before > 0 && value(row, 年度) > before;
  }).length;

  logger.success(
    `排放變化 ${年度} vs ${比較年度}: ${排放變化率}% over ${counted.length} rows (${powerUbns.size} 電力供應業 companies excluded); ${上升家數} site companies rose`
  );
  return { 年度, 比較年度, 排放變化率, 上升家數 };
}

/**
 * Add per-company top-3 縣市 emission distribution from the upstream SOT
 * 工廠縣市排放_歷年.csv (factory-level rows with 年度 / 事業統編 / 縣市別 /
 * 合計排放量). Filtered to ROC year 113 (= 2024). Bridged to companyList via
 * 事業統編 — more reliable than 公司全名 string matching.
 *
 * 縣市佔比 = company emission in county / sum of all 排碳大戶 emissions in
 *           that county × 100  (advocacy framing: company's domination of
 *           the county's emission footprint).
 *
 * Year-2024 coverage: ~282/287 companies match; the handful that don't were
 * registered as 排碳大戶 in earlier years but fall under the 25,000 tCO2e/廠
 * threshold for 2024 and so are not in this SOT — they keep no regionEmissions
 * and the county cards hide for them.
 */
function addRegionEmissionsFromFactorySOT(
  companyList: Record<string, string>[],
  factoryRows: Record<string, string>[],
  logger: Logger,
  yearFilter: string = '113'
): Record<string, string>[] {
  const parseAmount = (raw: string | undefined): number => {
    if (!raw) return 0;
    const n = parseFloat(raw.replace(/,/g, ''));
    return isNaN(n) ? 0 : n;
  };

  // Whitelist of UBNs in our 287-company list — scopes county totals and
  // 企業數 to "排碳大戶 in this site's dataset", which naturally excludes
  // 電力供應業 (台電 et al. are not in our list) and avoids double-counting
  // consumer Scope 2 against producer Scope 1.
  const resolveUBN = createFactoryUBNResolver(companyList);

  // Aggregate (UBN, county) → emission for the chosen year + per-county totals
  const byUBN = new Map<string, Map<string, number>>();
  const countyTotals: Record<string, number> = {};
  let yearRowCount = 0;
  const earlierByUBN = new Map<string, { year: number; counties: Map<string, number> }>();

  for (const row of factoryRows) {
    const isTargetYear = row['年度'] === yearFilter;
    if (isTargetYear) yearRowCount++;
    const ubn = resolveUBN(row);
    if (!ubn) continue;
    const county = normalizeCounty((row['縣市別'] || '').trim());
    const amt = parseAmount(row['合計排放量(公噸CO2e)']);
    if (!county || amt <= 0) continue;

    if (!isTargetYear) {
      const year = Number(row['年度']);
      if (!(year < Number(yearFilter))) continue;
      const earlier = earlierByUBN.get(ubn);
      if (!earlier || year > earlier.year) {
        earlierByUBN.set(ubn, { year, counties: new Map([[county, amt]]) });
      } else if (year === earlier.year) {
        earlier.counties.set(county, (earlier.counties.get(county) || 0) + amt);
      }
      continue;
    }

    if (!byUBN.has(ubn)) byUBN.set(ubn, new Map());
    const ubnMap = byUBN.get(ubn)!;
    ubnMap.set(county, (ubnMap.get(county) || 0) + amt);
    countyTotals[county] = (countyTotals[county] || 0) + amt;
  }
  logger.info(
    `Factory SOT year ${yearFilter}: ${yearRowCount} rows total, ${byUBN.size} 事業統編 within our list, ${Object.keys(countyTotals).length} 縣市`
  );

  let attached = 0;
  let noUBN = 0;
  let noMatch = 0;

  for (const company of companyList) {
    const ubn = (company['事業統編'] || '').trim();
    if (!ubn) { noUBN++; continue; }

    const ubnMap = byUBN.get(ubn);
    if (!ubnMap) {
      const earlier = earlierByUBN.get(ubn);
      if (!earlier) { noMatch++; continue; }
      (company as Record<string, unknown>)['factoryCounties'] = Array.from(earlier.counties.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([county]) => county);
      (company as Record<string, unknown>)['factoryCountiesYear'] = earlier.year + 1911;
      logger.info(`  ${company['公司']}: no ${yearFilter} factories, factoryCounties from ${earlier.year}`);
      continue;
    }

    const sortedEntries = Array.from(ubnMap.entries())
      .map(([county, amt]) => {
        const total = countyTotals[county] || 0;
        const share = total > 0 ? Math.round((amt / total) * 1000) / 10 : 0;
        return { 縣市: county, 排放量: Math.round(amt), 縣市佔比: share };
      })
      .sort((a, b) => b.排放量 - a.排放量);

    const items = sortedEntries.slice(0, 3);

    // factoryCounties is the FULL set of counties this UBN operates factories
    // in (year 113) — no top-3 slice. The county filter on /companies must
    // match the map's 企業數 aggregation in region-emission-list.json, which
    // counts a UBN in every county it has a factory in.
    const factoryCounties = sortedEntries.map(e => e.縣市);

    if (items.length > 0) {
      (company as Record<string, unknown>)['regionEmissions'] = items;
      (company as Record<string, unknown>)['factoryCounties'] = factoryCounties;
      attached++;
    }
  }

  logger.success(
    `regionEmissions (factory SOT, ${yearFilter}): ${attached}/${companyList.length}`
  );
  if (noUBN > 0) logger.info(`  ${noUBN} skipped (no 事業統編)`);
  if (noMatch > 0) logger.info(`  ${noMatch} 事業統編 not in SOT 工廠縣市排放_歷年`);

  return companyList;
}

const RADAR_SCORE_FIELDS = [
  '2030年溫室氣體絕對減量目標',
  '2030年再生能源使用率目標',
  '2030年能源效率進步目標',
  '2024年再生能源使用率',
  '2022-2024年能源效率進步率',
  '範疇三及減量策略',
];

/**
 * Override the 6 radar score columns on each company with values from
 * 雷達圖_Data.csv (the canonical source). The hub CSV (排碳大戶表_Data.csv)
 * provides the 公司簡稱 → 統一編號 mapping for all 287 companies.
 */
function applyRadarScoresFromSource(
  companyList: Record<string, string>[],
  hubData: Record<string, string>[],
  radarData: Record<string, string>[],
  logger: Logger
): Record<string, string>[] {
  const nameToUbn = new Map<string, string>();
  for (const row of hubData) {
    const abbr = row['公司簡稱']?.trim();
    const ubn = row['統一編號']?.trim();
    if (abbr && ubn) nameToUbn.set(abbr, ubn);
  }

  const ubnToScores = new Map<string, Record<string, string>>();
  for (const row of radarData) {
    const ubn = row['統一編號']?.trim();
    if (!ubn) continue;
    const scores: Record<string, string> = {};
    for (const field of RADAR_SCORE_FIELDS) scores[field] = row[field] ?? '';
    ubnToScores.set(ubn, scores);
  }

  let matched = 0;
  const unmatched: string[] = [];
  for (const company of companyList) {
    const name = company['公司']?.trim();
    const ubn = name ? nameToUbn.get(name) : undefined;
    const scores = ubn ? ubnToScores.get(ubn) : undefined;
    if (!scores) {
      unmatched.push(`${name ?? '<no name>'} (ubn=${ubn ?? 'unknown'})`);
      continue;
    }
    for (const field of RADAR_SCORE_FIELDS) company[field] = scores[field];
    matched++;
  }

  logger.success(
    `Radar scores joined from 雷達圖_Data: ${matched}/${companyList.length} companies`
  );
  if (unmatched.length > 0) {
    logger.info(`Unmatched (${unmatched.length}):`);
    unmatched.slice(0, 10).forEach(name => logger.info(`  - ${name}`));
  }

  return companyList;
}

/**
 * Resolve 「2030 年減量目標設定」 for the website.
 *
 * Two paths depending on the company's mid-term target year (hub K):
 *   - K = 2030: trust volunteer's raw % (hub L), no derivation, no tooltip.
 *   - K ≠ 2030: linearly derive a 2030-equivalent reading from the company's
 *     own trajectory (baseline year/emission → mid-term target year/%),
 *     attach a per-company tooltip explaining the derivation:
 *       「無明確 2030 減量目標，自基準年 {M} 之排放量以及中期目標年 {K} 減量設定 {L}% 線性推估」
 *
 * Formula:
 *   implied_2030_pct = (2030 - 基準年) / (中期目標年 - 基準年) × 中期目標 %
 *
 * Inputs from hub `排碳大戶表_Data.csv`:
 *   K = 中期減量目標年設定
 *   L = 中期溫室氣體絕對減量目標值（百分比）  ('28%' or '0.28')
 *   M = 中期減量基準年設定
 *
 * Edge cases:
 *   - Any of K / L / M missing or out of range → blank (no value, no tooltip)
 *   - 中期目標年 == 基準年 → blank (division by zero)
 *   - 中期目標年 < 2030 → linearly extrapolate (no cap)
 *   - L outside [0, 1] (after %-stripping) → blank
 *
 * The volunteer-set radar score for the 2030 axis is left unchanged.
 */
function applyDerivedMidTermTarget(
  companyList: Record<string, string>[],
  hubData: Record<string, string>[],
  logger: Logger
): Record<string, string>[] {
  const TARGET_YEAR_COL = '中期減量目標年設定';
  const TARGET_PCT_COL = '中期溫室氣體絕對減量目標值（百分比）';
  const BASELINE_YEAR_COL = '中期減量基準年設定';
  const OUTPUT_FIELD = '2030 年減量目標設定';
  const TOOLTIP_FIELD = '2030 年減量目標設定_推估說明';

  const padUbn = (raw: string | undefined): string =>
    (raw || '').trim().padStart(8, '0');

  const hubByUbn = new Map<string, Record<string, string>>();
  for (const row of hubData) {
    const ubn = padUbn(row['統一編號']);
    if (ubn) hubByUbn.set(ubn, row);
  }

  const isValidYear = (n: number): boolean =>
    Number.isFinite(n) && n >= 2000 && n <= 2100;

  // CSV cells may carry the value as '28%' (string with %) or '0.28' (decimal).
  // Both forms collapse to the same decimal in [0, 1].
  const parsePct = (raw: string | undefined): number | null => {
    const trimmed = (raw || '').trim();
    if (!trimmed) return null;
    if (trimmed.endsWith('%')) {
      const n = parseFloat(trimmed.slice(0, -1));
      return Number.isFinite(n) && n >= 0 && n <= 100 ? n / 100 : null;
    }
    const n = parseFloat(trimmed);
    if (!Number.isFinite(n) || n < 0) return null;
    if (n > 1 && n <= 100) return n / 100;
    if (n <= 1) return n;
    return null;
  };

  let kept = 0;
  let derived = 0;
  let blanked = 0;
  let extrapolated = 0;

  for (const company of companyList) {
    const ubn = padUbn(company['事業統編']);
    const hub = hubByUbn.get(ubn);

    // Always clear stale tooltip; will set if derivation runs.
    // Reflect.deleteProperty is the lint-clean form for a dynamic key
    // (semantically identical to ``delete obj[KEY]``).
    Reflect.deleteProperty(company, TOOLTIP_FIELD);

    if (!hub) {
      company[OUTPUT_FIELD] = '';
      blanked++;
      continue;
    }

    const targetYear = parseInt((hub[TARGET_YEAR_COL] || '').trim(), 10);
    const targetPct = parsePct(hub[TARGET_PCT_COL]);
    const baselineYear = parseInt((hub[BASELINE_YEAR_COL] || '').trim(), 10);

    // K = 2030: trust volunteer's raw %, no derivation needed.
    if (targetYear === 2030 && targetPct !== null) {
      company[OUTPUT_FIELD] = `${(targetPct * 100).toFixed(1)}%`;
      kept++;
      continue;
    }

    // K ≠ 2030: need K, L, M all valid to derive.
    if (
      !isValidYear(targetYear) ||
      !isValidYear(baselineYear) ||
      targetPct === null ||
      targetYear === baselineYear
    ) {
      company[OUTPUT_FIELD] = '';
      blanked++;
      continue;
    }

    const implied = ((2030 - baselineYear) / (targetYear - baselineYear)) * targetPct;
    company[OUTPUT_FIELD] = `${(implied * 100).toFixed(1)}%`;
    (company as Record<string, unknown>)[TOOLTIP_FIELD] =
      `無明確 2030 減量目標，自基準年 ${baselineYear} 之排放量以及中期目標年 ${targetYear} 減量設定 ${(targetPct * 100).toFixed(0)}% 線性推估`;
    derived++;
    if (targetYear < 2030) extrapolated++;
  }

  logger.success(
    `2030 mid-term target: ${kept} kept (K=2030), ${derived} derived (${extrapolated} extrapolated from sub-2030 K), ${blanked} blanked`
  );
  return companyList;
}

/**
 * Add 用煤佔全台製造業比例 to each company: the company's 燃煤使用量（公噸）
 * as a share of the summed coal of all companies in this 287-company list.
 * Electricity industry is excluded automatically — it is not in the list.
 * Companies with no coal get '' (the metrics table renders that as "-").
 */
function applyCoalShare(
  companyList: Record<string, string>[],
  logger: Logger
): Record<string, string>[] {
  const coalOf = (c: Record<string, string>): number =>
    parseNumber(c['燃煤使用量（公噸）']) ?? 0;

  const total = companyList.reduce((sum, c) => sum + coalOf(c), 0);

  let assigned = 0;
  for (const company of companyList) {
    const coal = coalOf(company);
    if (total > 0 && coal > 0) {
      company['用煤佔全台製造業比例'] = `${Math.round((coal / total) * 1000) / 10}%`;
      assigned++;
    } else {
      company['用煤佔全台製造業比例'] = '';
    }
  }

  logger.success(
    `用煤佔全台製造業比例: ${assigned}/${companyList.length} companies ` +
      `(total coal ${Math.round(total).toLocaleString('en-US')} 公噸)`
  );
  return companyList;
}

function applySustainabilityReportFlag(
  companyList: Record<string, string>[],
  hubData: Record<string, string>[],
  logger: Logger
): Record<string, string>[] {
  const disclosedByUbn = new Map<string, boolean>();
  for (const row of hubData) {
    const ubn = padUBN(row['統一編號']);
    if (!ubn) continue;
    disclosedByUbn.set(ubn, (row['是否揭露近三年溫室氣體排放資料'] ?? '').trim() !== '');
  }

  let withReport = 0;
  for (const company of companyList) {
    const hasReport = disclosedByUbn.get(padUBN(company['事業統編'])) ?? false;
    (company as Record<string, unknown>)['有永續報告書'] = hasReport;
    if (hasReport) withReport++;
  }

  logger.success(
    `有永續報告書: ${withReport} true / ${companyList.length - withReport} false of ${companyList.length} companies`
  );
  return companyList;
}

const CARBON_FEE_FIELDS = ['碳費_一般費率（元）', '碳費_優惠費率（元）'] as const;

function applyCarbonFee(
  companyList: Record<string, string>[],
  feeData: Record<string, string>[],
  logger: Logger
): Record<string, string>[] {
  const feeByUbn = new Map<string, Record<string, string>>();
  for (const row of feeData) {
    const ubn = padUBN(row['統一編號']);
    if (ubn) feeByUbn.set(ubn, row);
  }

  let withFee = 0;
  let notOnSheet = 0;
  const unmatched: string[] = [];
  for (const company of companyList) {
    const row = feeByUbn.get(padUBN(company['事業統編']));
    if (!row) unmatched.push(company['公司']);
    for (const field of CARBON_FEE_FIELDS) {
      (company as Record<string, unknown>)[field] = row ? parseNumber(row[field]) ?? null : null;
    }
    if (row && parseNumber(row['碳費_一般費率（元）']) !== undefined) withFee++;
    else if (row) notOnSheet++;
  }

  logger.success(
    `碳費: ${withFee}/${companyList.length} companies with a fee, ${notOnSheet} not on the fee sheet, ${unmatched.length} missing from 碳費.csv`
  );
  unmatched.forEach(name => logger.info(`  - ${name}`));
  return companyList;
}

function applyCoalUsageFromHistory(
  companyList: Record<string, string>[],
  coalByCompany: Map<string, YearTonnes>,
  logger: Logger
): Record<string, string>[] {
  let matched = 0;
  let withCoal = 0;
  for (const company of companyList) {
    const years = coalByCompany.get(padUBN(company['事業統編']));
    if (!years) continue;
    const coal = years.get(2025) ?? 0;
    company['燃煤使用量（公噸）'] = coal > 0 ? String(coal) : '';
    matched++;
    if (coal > 0) withCoal++;
  }

  logger.success(
    `燃煤使用量改採 2025 年資料：${matched}/${companyList.length} 家有統編可對應，${withCoal} 家數值大於零`
  );
  return companyList;
}

interface IndustryAggregate {
  scoredCount: number;
  totals: number[];
}

/**
 * Build per-industry aggregates from 雷達圖_Data rows.
 *
 * Scoring is binary at the row level: every row either has all 6 axes filled
 * (integers 0-3) or all 6 axes blank. We exclude blank rows entirely from the
 * average, so `scoredCount` is a single per-industry number (not per-axis).
 * Partial rows (some axes filled, some blank) are skipped with a warning.
 */
function computeIndustryAverages(
  radarData: Record<string, string>[],
  logger: Logger
): Map<string, { scoredCount: number; avgScores: number[] }> {
  const agg = new Map<string, IndustryAggregate>();

  for (const row of radarData) {
    const industry = row['產業類別']?.trim();
    if (!industry) continue;

    const entry = agg.get(industry) ?? { scoredCount: 0, totals: [0, 0, 0, 0, 0, 0] };

    const filledCount = RADAR_SCORE_FIELDS.filter(f => {
      const v = row[f];
      return v !== undefined && v !== '' && v !== null;
    }).length;

    if (filledCount === RADAR_SCORE_FIELDS.length) {
      entry.scoredCount += 1;
      RADAR_SCORE_FIELDS.forEach((field, i) => {
        const v = Number(row[field]);
        entry.totals[i] += Number.isFinite(v) ? v : 0;
      });
    } else if (filledCount > 0) {
      logger.info(`Partial radar row skipped: industry=${industry} filled=${filledCount}/6`);
    }

    agg.set(industry, entry);
  }

  const out = new Map<string, { scoredCount: number; avgScores: number[] }>();
  for (const [industry, e] of agg) {
    const avgScores = e.scoredCount > 0
      ? e.totals.map(t => Math.round((t / e.scoredCount) * 100) / 100)
      : [0, 0, 0, 0, 0, 0];
    out.set(industry, { scoredCount: e.scoredCount, avgScores });
  }
  return out;
}

/**
 * Main transformation function
 */
async function transformCompanyData() {
  const logger = new Logger();

  try {
    logger.info('Starting company data transformation');

    // 1. Load and merge basic and advanced company data
    logger.info('Step 1: Loading company data');
    
    const basicCsvPath = join(RAW_DATA_DIR, 'I. 總表（易讀版）.csv');
    logger.info(`Reading basic data from: ${basicCsvPath}`);
    const basicCsvContent = readFileSync(basicCsvPath, 'utf-8');
    const basicData = parseCSV(basicCsvContent);
    logger.info(`Parsed ${basicData.length} records from basic table`);

    const advancedCsvPath = join(RAW_DATA_DIR, 'I. 總表（進階版）.csv');
    logger.info(`Reading advanced data from: ${advancedCsvPath}`);
    const advancedCsvContent = readFileSync(advancedCsvPath, 'utf-8');
    const advancedData = parseCSV(advancedCsvContent);
    logger.info(`Parsed ${advancedData.length} records from advanced table`);

    // Merge data
    let companyList = mergeCompanyData(basicData, advancedData);
    logger.success(`Merged company data: ${companyList.length} companies`);

    // 2. Load and transform grade map
    logger.info('Step 2: Loading grade map');
    
    const gradeMapCsvPath = join(RAW_DATA_DIR, 'I. 總表各欄數值分級.csv');
    logger.info(`Reading grade map from: ${gradeMapCsvPath}`);
    const gradeMapCsvContent = readFileSync(gradeMapCsvPath, 'utf-8');
    const gradeMapData = parseCSV(gradeMapCsvContent);
    logger.info(`Parsed ${gradeMapData.length} grade definitions`);

    const gradeMap = transformGradeMap(gradeMapData);
    const gradeMapFields = Object.keys(gradeMap);
    logger.success(`Transformed grade map: ${gradeMapFields.length} fields`);
    logger.info(`Grade map fields: ${gradeMapFields.join(', ')}`);

    // 3. Load hub (統編 / 公司全稱 / 代表縣市 lookup).
    const hubCsvPath = join(RAW_DATA_DIR, '排碳大戶表_Data.csv');
    logger.info(`Reading hub data from: ${hubCsvPath}`);
    const hubData = parseCSV(readFileSync(hubCsvPath, 'utf-8'));
    logger.info(`Parsed ${hubData.length} records from 排碳大戶表_Data.csv`);

    companyList = addRepresentativeCity(companyList, hubData, logger);
    assertCompanyTaxIds(companyList);

    // Override 年碳排 (latest of 2025-2022) + 年度變化 (latest vs the year before) from SOT 溫室氣體排放 tab.
    // 易讀版 carries a stale snapshot (台塑化 24,467,047 is the 2022 value), and hub
    // 總碳排放量_2024 is also stale; the SOT trend tab is the canonical source.
    const trendCsvPath = join(RAW_DATA_DIR, '溫室氣體排放.csv');
    logger.info(`Reading SOT 溫室氣體排放 from: ${trendCsvPath}`);
    const trendCsvData = parseCSV(readFileSync(trendCsvPath, 'utf-8'));
    logger.info(`Parsed ${trendCsvData.length} records from 溫室氣體排放.csv`);
    companyList = applyLatestEmissionFromTrend(companyList, trendCsvData, logger);

    const { byUBN: coalByCompany, offRoster: coalOffRoster } = loadCoalByUBN(RAW_DATA_DIR);
    logger.info(`Loaded coal usage of ${coalByCompany.size} roster companies from 用煤者_公司.csv and 鋼鐵業用煤_歷年.csv (${coalOffRoster.length} source companies not on the roster)`);
    companyList = applyCoalUsageFromHistory(companyList, coalByCompany, logger);

    // Add per-company top-3 縣市 emission distribution from factory-level SOT
    // (year 113 / 2024). Bridged via 事業統編. Replaces the older Sheet B IV. csv
    // snapshot, which was 2023 data.
    const factorySotPath = join(RAW_DATA_DIR, '工廠縣市排放_歷年.csv');
    logger.info(`Reading factory-level emission SOT from: ${factorySotPath}`);
    const factoryRows = parseCSV(readFileSync(factorySotPath, 'utf-8'));
    logger.info(`Parsed ${factoryRows.length} factory rows`);
    companyList = addRegionEmissionsFromFactorySOT(companyList, factoryRows, logger);

    // 4. Override radar score columns from 雷達圖_Data (single source of truth).
    // 易讀版 carries duplicate score columns that go stale if its snapshot is not
    // refreshed in lockstep with 雷達圖_Data. Joining via the hub (排碳大戶表_Data)
    // bridges 公司簡稱 → 統一編號 for all 287 companies.

    const radarCsvPath = join(RAW_DATA_DIR, '雷達圖_Data.csv');
    logger.info(`Reading radar source from: ${radarCsvPath}`);
    const radarRaw = readFileSync(radarCsvPath, 'utf-8');
    // First row is a section-label band ("Demo,,,目標設定,..."); real header is row 2.
    const radarTrimmed = radarRaw.slice(radarRaw.indexOf('\n') + 1);
    const radarData = parseCSV(radarTrimmed);
    logger.info(`Parsed ${radarData.length} records from 雷達圖_Data.csv`);

    companyList = applyRadarScoresFromSource(companyList, hubData, radarData, logger);

    // Override 「2030 年減量目標設定」 with linear-derived value from hub K/L/M.
    // The raw 進階版 value is volunteer's mid-term % (may be 2040 etc); we project
    // along the company's own trajectory to give a 2030-comparable reading.
    companyList = applyDerivedMidTermTarget(companyList, hubData, logger);

    // Add 用煤佔全台製造業比例 — each company's 燃煤使用量 over the 287-company total.
    companyList = applyCoalShare(companyList, logger);

    companyList = applySustainabilityReportFlag(companyList, hubData, logger);

    const feeCsvPath = join(RAW_DATA_DIR, '碳費.csv');
    logger.info(`Reading carbon fee data from: ${feeCsvPath}`);
    const feeData = parseCSV(readFileSync(feeCsvPath, 'utf-8'));
    logger.info(`Parsed ${feeData.length} records from 碳費.csv`);
    companyList = applyCarbonFee(companyList, feeData, logger);

    const industryAverages = computeIndustryAverages(radarData, logger);
    logger.info(`Computed averages for ${industryAverages.size} industries`);

    // Create output directory if it doesn't exist
    mkdirSync(OUTPUT_DIR, { recursive: true });
    logger.info(`Output directory: ${OUTPUT_DIR}`);

    // Write company list JSON
    const companyListPath = join(OUTPUT_DIR, 'company-list.json');
    writeFileSync(
      companyListPath,
      JSON.stringify(companyList, null, 2),
      'utf-8'
    );
    logger.success(`Saved company list to: company-list.json`);

    writeFileSync(
      join(OUTPUT_DIR, 'emission-change.json'),
      JSON.stringify(computeEmissionChange(companyList, trendCsvData, factoryRows, logger), null, 2),
      'utf-8'
    );
    logger.success(`Saved emission change to: emission-change.json`);

    // Write grade map JSON
    const gradeMapPath = join(OUTPUT_DIR, 'company-grade-map.json');
    writeFileSync(
      gradeMapPath,
      JSON.stringify(gradeMap, null, 2),
      'utf-8'
    );
    logger.success(`Saved grade map to: company-grade-map.json`);

    // Generate region list (ordered by geographic location: north to south, west to east)
    // Source: union of factoryCounties across all 287 companies. This matches
    // the home page map's 17-county set in region-emission-list.json, so the
    // dropdown contains every county a user can click on the map.
    logger.info('Step 4: Generating region list');
    const regionSet = new Set<string>();
    companyList.forEach(company => {
      const factoryCounties = (company as Record<string, unknown>)['factoryCounties'] as string[] | undefined;
      if (factoryCounties) {
        factoryCounties.forEach(c => {
          if (c && c.trim()) regionSet.add(c.trim());
        });
      }
    });

    // Manual ordering: north to south, west to east. Use 台 form (not 臺) to
    // match the factory SOT after normalizeCounty — see
    // addRegionEmissionsFromFactorySOT and transform-region-map-data.ts.
    const taiwanRegionOrder = [
      '基隆市',
      '台北市',
      '新北市',
      '桃園市',
      '新竹市',
      '新竹縣',
      '苗栗縣',
      '台中市',
      '彰化縣',
      '雲林縣',
      '嘉義市',
      '嘉義縣',
      '台南市',
      '高雄市',
      '屏東縣',
      '南投縣',
      '宜蘭縣',
      '花蓮縣',
      '台東縣',
      '澎湖縣',
      '金門縣',
      '連江縣',
    ];

    const regionList = taiwanRegionOrder.filter(region => regionSet.has(region));
    // Surface any factory counties not in the manual order so the dropdown
    // never silently drops a clickable map county.
    regionSet.forEach(region => {
      if (!taiwanRegionOrder.includes(region)) {
        logger.info(`Region not in manual order, appending: ${region}`);
        regionList.push(region);
      }
    });
    logger.info(`Found ${regionList.length} unique regions`);
    
    const regionListPath = join(OUTPUT_DIR, 'region-list.json');
    writeFileSync(
      regionListPath,
      JSON.stringify(regionList, null, 2),
      'utf-8'
    );
    logger.success(`Saved region list to: region-list.json`);

    // Generate industry list (ordered by count desc)
    logger.info('Step 5: Generating industry list');
    const industryCount = new Map<string, number>();
    companyList.forEach(company => {
      const industry = company['產業分類'];
      if (industry && industry.trim()) {
        const trimmedIndustry = industry.trim();
        industryCount.set(trimmedIndustry, (industryCount.get(trimmedIndustry) || 0) + 1);
      }
    });
    
    const industryList = Array.from(industryCount.entries())
      .sort((a, b) => b[1] - a[1]) // Sort by count descending
      .map(([industry, count]) => {
        const agg = industryAverages.get(industry);
        if (!agg) {
          logger.info(`No radar aggregate for industry: ${industry} (falling back to zeros)`);
        }
        return {
          industry,
          count,
          scoredCount: agg?.scoredCount ?? 0,
          avgScores: agg?.avgScores ?? [0, 0, 0, 0, 0, 0],
        };
      });
    
    logger.info(`Found ${industryList.length} unique industries`);

    // Cross-check: warn if any industry exists in one source but not the other.
    const radarIndustries = new Set(industryAverages.keys());
    const companyIndustries = new Set(industryCount.keys());
    for (const ind of radarIndustries) {
      if (!companyIndustries.has(ind)) {
        logger.info(`Industry in radar CSV but not company list: ${ind}`);
      }
    }
    for (const ind of companyIndustries) {
      if (!radarIndustries.has(ind)) {
        logger.info(`Industry in company list but not radar CSV: ${ind}`);
      }
    }

    const industryListPath = join(OUTPUT_DIR, 'industry-list.json');
    writeFileSync(
      industryListPath,
      JSON.stringify(industryList, null, 2),
      'utf-8'
    );
    logger.success(`Saved industry list to: industry-list.json`);

    // Generate top 10 companies by 溫室氣體排放量
    logger.info('Step 6: Generating top 10 companies by emissions');
    const companiesWithEmissions = companyList
      .map(company => {
        const emissions = parseNumber(company['溫室氣體排放量（公噸二氧化碳當量）']);
        return {
          ...company,
          emissionsValue: emissions || 0
        };
      })
      .filter(company => company.emissionsValue > 0)
      .sort((a, b) => b.emissionsValue - a.emissionsValue)
      .slice(0, 10);
    
    const top10Companies = companiesWithEmissions.map(({ emissionsValue, ...company }) => company); // Remove the temporary emissionsValue field
    
    logger.info(`Top 10 companies by emissions:`);
    companiesWithEmissions.forEach((item, index) => {
      const company = item as Record<string, string> & { emissionsValue: number };
      logger.info(`  ${index + 1}. ${company['公司']} - ${company['溫室氣體排放量（公噸二氧化碳當量）']}`);
    });
    
    const top10Path = join(OUTPUT_DIR, 'top-10-companies.json');
    writeFileSync(
      top10Path,
      JSON.stringify(top10Companies, null, 2),
      'utf-8'
    );
    logger.success(`Saved top 10 companies to: top-10-companies.json`);

    // Log sample of transformed data
    logger.info('Sample of company data (first 2 records):');
    console.log(JSON.stringify(companyList.slice(0, 2), null, 2));
    
    logger.info('Sample of grade map:');
    const sampleField = gradeMapFields[0];
    if (sampleField) {
      console.log(`Field: ${sampleField}`);
      console.log(JSON.stringify(gradeMap[sampleField], null, 2));
    }

    // Summary
    logger.info('='.repeat(60));
    logger.success('Data transformation completed successfully');
    logger.info(`Total companies processed: ${companyList.length}`);
    logger.info(`Total grade fields: ${gradeMapFields.length}`);
    logger.info(`Total regions: ${regionList.length}`);
    logger.info(`Total industries: ${industryList.length}`);
    logger.info(`Top 10 companies exported: ${top10Companies.length}`);
    logger.logDuration();
    logger.info('='.repeat(60));

  } catch (error) {
    logger.error('Fatal error during data transformation', error);
    process.exit(1);
  }
}

// Run the script
transformCompanyData();
