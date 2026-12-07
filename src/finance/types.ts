export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  locale: string;
  label: string;
}

export type CategoryId =
  | 'loans'
  | 'mutual-funds'
  | 'govt-schemes'
  | 'fixed-income'
  | 'retirement'
  | 'tax-personal'
  | 'business-corporate';

export interface CategoryGroup {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
}

export type FieldUnit = 'currency' | 'percent' | 'years' | 'months' | 'number' | 'age';

export interface SelectOption {
  value: string;
  label: string;
}

export interface CalculatorField {
  id: string;
  label: string;
  type: 'number' | 'segmented';
  unit?: FieldUnit;
  min?: number;
  max?: number;
  step?: number;
  defaultValue: number | string;
  options?: SelectOption[];
  helperText?: string;
}

export interface CalculatorDefinition {
  id: string;
  categoryId: CategoryId;
  name: string;
  shortName: string;
  tagline: string;
  keywords: string[];
  fields: CalculatorField[];
  formulaSummary: string;
  methodologyNotes: string[];
  indianStatutory?: boolean;
}

export type InputValues = Record<string, number | string>;

export type MetricFormat = 'currency' | 'percent' | 'number' | 'years' | 'months' | 'text' | 'multiplier';

export interface ResultMetric {
  label: string;
  value: number | string;
  format: MetricFormat;
  sublabel?: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'negative';
}

export interface BreakdownSlice {
  label: string;
  value: number;
  color: string;
}

export interface SeriesPoint {
  label: string;
  primary: number; // e.g., Principal / Invested / Base
  secondary: number; // e.g., Interest / Returns / Tax
  total: number; // e.g., Balance / Maturity / Cumulative
}

export interface TableColumn {
  key: string;
  label: string;
  align: 'left' | 'right';
  format: MetricFormat;
}

export type TableRow = Record<string, number | string>;

export interface CalculationResult {
  primaryMetric: ResultMetric;
  secondaryMetrics: ResultMetric[];
  breakdown: BreakdownSlice[];
  breakdownTitle: string;
  series?: SeriesPoint[];
  seriesLabels?: {
    title: string;
    primary: string;
    secondary: string;
    total: string;
  };
  table?: {
    title: string;
    columns: TableColumn[];
    rows: TableRow[];
  };
  callout?: {
    label: string;
    text: string;
    tone: 'neutral' | 'positive' | 'warning' | 'negative';
  };
  errors: Record<string, string>;
}

export interface SavedScenario {
  id: string;
  name: string;
  calculatorId: string;
  calculatorName: string;
  categoryId: CategoryId;
  currency: CurrencyCode;
  inputs: InputValues;
  primaryLabel: string;
  primaryFormatted: string;
  secondarySummary: { label: string; formatted: string }[];
  savedAt: string;
}
