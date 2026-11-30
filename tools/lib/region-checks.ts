export function assertFactoryTotalsMatchRegions(
  factories: Array<{ 縣市: string; 總排放量: number }>,
  regions: Array<{ 縣市: string; 總排放量: number }>
) {
  const factoryTotals = new Map<string, number>();
  for (const f of factories) {
    factoryTotals.set(f.縣市, (factoryTotals.get(f.縣市) ?? 0) + f.總排放量);
  }
  const regionTotals = new Map(regions.map(r => [r.縣市, r.總排放量]));
  const onlyInFactories = [...factoryTotals.keys()].filter(c => !regionTotals.has(c));
  const onlyInRegions = [...regionTotals.keys()].filter(c => !factoryTotals.has(c));
  const mismatched = [...factoryTotals]
    .filter(([county, sum]) => regionTotals.has(county) && Math.abs(sum - regionTotals.get(county)!) > 1)
    .map(([county, sum]) => `${county} ${sum.toFixed(2)} vs ${regionTotals.get(county)}`);
  if (onlyInFactories.length > 0 || onlyInRegions.length > 0 || mismatched.length > 0) {
    throw new Error(
      `factory vs region-emission-list check failed ` +
        `(counties only in factories: ${onlyInFactories.join(', ') || 'none'}; ` +
        `only in regions: ${onlyInRegions.join(', ') || 'none'}; ` +
        `totals off by more than 1 tonne: ${mismatched.join('; ') || 'none'})`
    );
  }
  return Math.max(
    0,
    ...[...factoryTotals].map(([county, sum]) => Math.abs(sum - regionTotals.get(county)!))
  );
}
