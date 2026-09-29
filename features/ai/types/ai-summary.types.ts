export interface ExecutiveSummaryDTO {
  scope: "PLATFORM" | "NGO";
  organizationName?: string;
  timeframe: string;
  overview: string;
  highlights: string[];
  operationalBottlenecks: string[];
  recommendedActions: string[];
  limitations: string[];
  generatedAt: string;
  isFallback?: boolean;
}

export interface ExecutiveSummaryRequestPayload {
  scope: "PLATFORM" | "NGO";
  ngoId?: string;
  windowDays?: number;
}

export interface ExecutiveSummaryResponsePayload {
  summary: ExecutiveSummaryDTO;
  cached: boolean;
  generatedAt: string;
}
