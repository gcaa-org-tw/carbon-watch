export type InsightsTab = "awards" | "roster" | "procurement";

export interface CompanyAwards {
  事業統編: string;
  TCSA: number;
  遠見: number;
  天下: number;
  國家永續: number;
  四獎合計: number;
  最新四獎年: number | null;
  領航企業年度: number[];
  國家職安獎年度: number[];
}

export interface AwardsData {
  meta: {
    更新日期: string;
    涵蓋企業數: number;
    四大永續獎獲獎家數: number;
    領航企業家數: number;
    國家職安獎家數: number;
    任一獲獎家數: number;
  };
  companies: CompanyAwards[];
}

export interface RosterYearlyEntry {
  民國年: number;
  西元年: number;
  企業數: number;
  新增家數: number;
  移出家數: number;
  制度說明?: string;
}

export interface RosterExitedEntry {
  事業統編: string;
  代表事業名稱: string;
  在榜起迄: string;
  在榜年數: number;
  峰值排放: number;
  末年排放: number;
  退榜原因大類: string;
  細項判讀: string;
  用煤交叉: string;
  備註: string;
}

export interface CoalZeroEntry {
  公司名稱: string;
  特定集團: string;
  產業別: string;
  最後用煤年: number;
  峰值用煤量: number;
  歷年用煤: Record<string, number>;
}

export interface RosterHistoryData {
  meta: {
    更新日期: string;
    累計唯一統編數: number;
    現行名單家數: number;
    退榜家數: number;
    用煤歸零家數: number;
    實質用煤母體家數: number;
    退榜原因統計: Record<string, number>;
  };
  yearly: RosterYearlyEntry[];
  exited: RosterExitedEntry[];
  coalZero: CoalZeroEntry[];
}

export interface TenderSummary {
  日期: string;
  機關: string;
  案名: string;
  金額: number | null;
  連結: string;
}

export interface CompanyProcurement {
  事業統編: string;
  得標件數: number;
  得標總金額: number;
  缺金額件數: number;
  主要機關: string[];
  年度件數: Record<string, number>;
  代表標案: TenderSummary[];
}

export interface ProcurementData {
  meta: {
    更新日期: string;
    期間: string;
    有得標家數: number;
    總件數: number;
    總金額: number;
  };
  companies: CompanyProcurement[];
}
