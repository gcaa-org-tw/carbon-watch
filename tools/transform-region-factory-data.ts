import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { Logger } from './lib/logger.js';
import { createFactoryUBNResolver, normalizeCounty } from './lib/normalize.js';
import { assertFactoryTotalsMatchRegions } from './lib/region-checks.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const RAW_DATA_DIR = join(__dirname, '..', 'raw-data');
const ASSETS_DATA_DIR = join(__dirname, '..', 'app', 'assets', 'data');

const FACTORY_SOT_YEAR = '113';

interface RegionFactory {
  管制編號: string;
  廠名: string;
  事業統編: string;
  公司: string;
  縣市: string;
  範疇一: number;
  範疇二: number;
  總排放量: number;
  經度?: number;
  緯度?: number;
}

const COORDINATE_FILES = ['廠座標.csv', '燃煤工廠座標.csv'];

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function parseCSV(content: string): Record<string, string>[] {
  const lines = content.replace(/\r/g, '').split('\n').filter(l => l.trim());
  if (lines.length === 0) return [];
  const headers = parseCSVLine(lines[0]);
  const data: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === 0) continue;
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => { row[h] = values[idx] || ''; });
    data.push(row);
  }
  return data;
}

function parseAmount(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[,\s]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function loadCoordinates(logger: Logger): Map<string, { 經度: number; 緯度: number }> {
  const coordsById = new Map<string, { 經度: number; 緯度: number }>();
  for (const file of COORDINATE_FILES) {
    let added = 0;
    for (const row of parseCSV(readFileSync(join(RAW_DATA_DIR, file), 'utf-8').replace(/^\uFEFF/, ''))) {
      const id = (row['管制編號'] || '').trim().toUpperCase();
      const lon = parseFloat(row['wgs84經度'] || '');
      const lat = parseFloat(row['wgs84緯度'] || '');
      if (!id || coordsById.has(id) || isNaN(lon) || isNaN(lat) || lon === 0 || lat === 0) continue;
      coordsById.set(id, { 經度: lon, 緯度: lat });
      added++;
    }
    logger.info(`Loaded ${added} factory coordinates from ${file}`);
  }
  return coordsById;
}

async function transformRegionFactoryData() {
  const logger = new Logger();

  try {
    logger.info('Starting region factory data transformation');
    logger.info('='.repeat(60));

    const companies: Array<Record<string, unknown>> = JSON.parse(
      readFileSync(join(ASSETS_DATA_DIR, 'company-list.json'), 'utf-8')
    );
    const resolveUBN = createFactoryUBNResolver(companies);
    const shortNameByUBN = new Map(
      companies.map(c => [String(c['事業統編'] ?? '').trim(), String(c['公司'] ?? '').trim()])
    );

    const regions: Array<{ 縣市: string; 總排放量: number }> = JSON.parse(
      readFileSync(join(ASSETS_DATA_DIR, 'region-emission-list.json'), 'utf-8')
    );
    const countyOrder = new Map(regions.map((r, i) => [r.縣市, i]));

    const coordsById = loadCoordinates(logger);

    const csvPath = join(RAW_DATA_DIR, '工廠縣市排放_歷年.csv');
    logger.info(`Reading factory SOT from: ${csvPath}`);
    const rows = parseCSV(readFileSync(csvPath, 'utf-8'));

    const factories: RegionFactory[] = [];
    const unmapped: string[] = [];
    for (const row of rows) {
      if (row['年度'] !== FACTORY_SOT_YEAR) continue;
      const ubn = resolveUBN(row);
      if (!ubn) continue;
      const county = normalizeCounty((row['縣市別'] || '').trim());
      const amt = parseAmount(row['合計排放量(公噸CO2e)']);
      if (!county || amt <= 0) continue;

      const id = (row['管制編號'] || '').trim().toUpperCase();
      const name = (row['事業名稱'] || '').trim();
      const shortName = shortNameByUBN.get(ubn);
      if (!id || !shortName) {
        unmapped.push(`${id || '(no 管制編號)'} ${name} (${ubn})`);
        continue;
      }
      const coords = coordsById.get(id);
      factories.push({
        管制編號: id,
        廠名: name,
        事業統編: ubn,
        公司: shortName,
        縣市: county,
        範疇一: round2(parseAmount(row['直接排放量(公噸CO2e)'])),
        範疇二: round2(parseAmount(row['能源間接排放量(公噸CO2e)'])),
        總排放量: round2(amt),
        ...(coords ? { 經度: coords.經度, 緯度: coords.緯度 } : {}),
      });
    }

    if (unmapped.length > 0) {
      throw new Error(`Factories missing 管制編號 or a company-list 事業統編: ${unmapped.join('、')}`);
    }

    const idCounts = new Map<string, number>();
    for (const f of factories) idCounts.set(f.管制編號, (idCounts.get(f.管制編號) ?? 0) + 1);
    const duplicated = [...idCounts].filter(([, n]) => n > 1).map(([id]) => id);
    if (duplicated.length > 0) {
      throw new Error(`Duplicate 管制編號 in year ${FACTORY_SOT_YEAR}: ${duplicated.join(', ')}`);
    }

    const maxDiff = assertFactoryTotalsMatchRegions(factories, regions);

    factories.sort((a, b) =>
      (countyOrder.get(a.縣市)! - countyOrder.get(b.縣市)!)
      || (b.總排放量 - a.總排放量)
      || (a.管制編號 < b.管制編號 ? -1 : 1)
    );

    mkdirSync(ASSETS_DATA_DIR, { recursive: true });
    writeFileSync(
      join(ASSETS_DATA_DIR, 'region-factory-list.json'),
      JSON.stringify(factories, null, 2),
      'utf-8'
    );
    logger.success('Saved region factory list to: region-factory-list.json');

    logger.info('='.repeat(60));
    logger.info(`Factories: ${factories.length}`);
    logger.info(`Counties: ${new Set(factories.map(f => f.縣市)).size}`);
    logger.info(`Companies: ${new Set(factories.map(f => f.事業統編)).size}`);
    const located = factories.filter(f => f.經度 !== undefined);
    logger.info(`With coordinates: ${located.length} (${new Set(located.map(f => `${f.經度},${f.緯度}`)).size} distinct points); without: ${factories.length - located.length}`);
    logger.info(`Largest county total difference vs region-emission-list: ${maxDiff.toFixed(2)} tonnes`);
    logger.logDuration();
    logger.info('='.repeat(60));
  } catch (error) {
    logger.error('Fatal error during data transformation', error);
    process.exit(1);
  }
}

transformRegionFactoryData();
