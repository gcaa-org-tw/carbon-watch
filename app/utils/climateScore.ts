import type { CompanyData } from "~/types/company";
import companyGradeMap from "~/assets/data/company-grade-map.json";

export type ScoreGrade = "great" | "ok" | "warn" | "bad";

export const RADAR_FIELDS = [
  "2030年溫室氣體絕對減量目標",
  "2022-2024年能源效率進步率",
  "2030年能源效率進步目標",
  "2030年再生能源使用率目標",
  "2024年再生能源使用率",
  "範疇三及減量策略",
] as const;

export type RadarField = (typeof RADAR_FIELDS)[number];

export const GRADE_TO_DOT: Record<string, ScoreGrade> = {
  超乎期待: "great",
  合乎標準: "ok",
  有待加強: "warn",
  遠低於期望: "bad",
};

interface RadarRange {
  label: string;
  min: number;
  max?: number;
}

const radarRanges = companyGradeMap["雷達圖"] as RadarRange[];

export const radarGrade = (raw: unknown): ScoreGrade | null => {
  const n = Number.parseFloat(String(raw ?? ""));
  if (Number.isNaN(n)) return null;
  const grade = radarRanges.find((g) =>
    g.max !== undefined ? n >= g.min && n <= g.max : n >= g.min,
  );
  return grade ? (GRADE_TO_DOT[grade.label] ?? null) : null;
};

const isBlankField = (raw: unknown): boolean => {
  const s = String(raw ?? "").trim();
  return s === "" || s === "NA";
};

export const isUnrated = (company: CompanyData): boolean =>
  RADAR_FIELDS.slice(0, 5).every((field) => isBlankField(company[field]));

export interface LegendItem {
  grade: ScoreGrade;
  label: string;
}

export const LEGEND_ITEMS: readonly LegendItem[] = [
  { grade: "great", label: "超乎期待" },
  { grade: "ok", label: "合乎標準" },
  { grade: "warn", label: "有待加強" },
  { grade: "bad", label: "遠低於期望" },
];
