export type WCAGLevel = 'A' | 'AA' | 'AAA';

export type ScanMode = 'single' | 'crawl';

export interface ScanOptions {
  url: string;
  level: WCAGLevel;
  mode: ScanMode;
  maxPages?: number;
  outputDir?: string;
}

export interface AccessibilityIssue {
  id: string;
  impact: 'minor' | 'moderate' | 'serious' | 'critical';
  description: string;
  help: string;
  helpUrl: string;
  wcagTags: string[];
  nodes: IssueNode[];
}

export interface IssueNode {
  html: string;
  target: string[];
  failureSummary: string;
  suggestedFix?: string;
}

export interface PageResult {
  url: string;
  timestamp: string;
  level: WCAGLevel;
  screenshotPath?: string;
  issues: AccessibilityIssue[];
  passes: number;
  violations: number;
  incomplete: number;
}

export interface ScanReport {
  startTime: string;
  endTime: string;
  options: ScanOptions;
  pages: PageResult[];
  summary: {
    totalPages: number;
    totalViolations: number;
    criticalCount: number;
    seriousCount: number;
    moderateCount: number;
    minorCount: number;
  };
}
