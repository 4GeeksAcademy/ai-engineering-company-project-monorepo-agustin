/** Mirrors the Pydantic CategoryBreakdownItem schema. */
export interface CategoryBreakdownItem {
  count: number;
  percentage: number;
}

/** Mirrors the Pydantic StatusBreakdownItem schema. */
export interface StatusBreakdownItem {
  count: number;
  percentage: number;
}

/** Mirrors the Pydantic SatisfactionData schema. */
export interface SatisfactionData {
  scored_cases: string; // e.g. "50 of 50"
  average_score: number | null;
  distribution: Record<string, number>; // {"1": 4, "2": 6, ...}
}

/** Mirrors the Pydantic AnalysisResponse schema. */
export interface AnalysisResponse {
  filename: string;
  total_records: number;
  valid_records: number;
  invalid_records: number;
  invalid_breakdown: Record<string, number>;
  category_breakdown: Record<string, CategoryBreakdownItem>;
  status_breakdown: Record<string, StatusBreakdownItem>;
  satisfaction: SatisfactionData;
}

/** State for the file upload and analysis lifecycle. */
export type AnalysisState =
  | { status: "idle" }
  | { status: "uploading" }
  | { status: "success"; data: AnalysisResponse }
  | { status: "error"; message: string };
