import { CurrencyCode, CurrencyConfig, MetricFormat, TableColumn, TableRow } from './types';

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'USD ($)' },
  EUR: { code: 'EUR', symbol: '€', locale: 'de-DE', label: 'EUR (€)' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
};

export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  options?: { decimals?: number; compact?: boolean }
): string {
  const cfg = CURRENCIES[currency];
  if (!Number.isFinite(amount)) return `${cfg.symbol}0`;

  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);

  if (options?.compact) {
    if (currency === 'INR') {
      if (abs >= 1e7) return `${sign}${cfg.symbol}${(abs / 1e7).toFixed(abs >= 1e8 ? 1 : 2)} Cr`;
      if (abs >= 1e5) return `${sign}${cfg.symbol}${(abs / 1e5).toFixed(abs >= 1e6 ? 1 : 2)} L`;
      if (abs >= 1e3) return `${sign}${cfg.symbol}${(abs / 1e3).toFixed(0)}k`;
      return `${sign}${cfg.symbol}${Math.round(abs)}`;
    } else {
      if (abs >= 1e9) return `${sign}${cfg.symbol}${(abs / 1e9).toFixed(2)}B`;
      if (abs >= 1e6) return `${sign}${cfg.symbol}${(abs / 1e6).toFixed(2)}M`;
      if (abs >= 1e3) return `${sign}${cfg.symbol}${(abs / 1e3).toFixed(0)}k`;
      return `${sign}${cfg.symbol}${Math.round(abs)}`;
    }
  }

  const decimals = options?.decimals ?? (abs < 100 && abs % 1 !== 0 ? 2 : 0);
  const formatted = new Intl.NumberFormat(cfg.locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs);

  return `${sign}${cfg.symbol}${formatted}`;
}

export function formatMetricValue(
  value: number | string,
  format: MetricFormat,
  currency: CurrencyCode
): string {
  if (typeof value === 'string') return value;
  if (!Number.isFinite(value)) return '—';

  switch (format) {
    case 'currency':
      return formatCurrency(value, currency);
    case 'percent':
      return `${value.toFixed(2)}%`;
    case 'multiplier':
      return `${value.toFixed(2)}×`;
    case 'years':
      return `${Number.isInteger(value) ? value : value.toFixed(1)} ${value === 1 ? 'yr' : 'yrs'}`;
    case 'months':
      return `${Math.round(value)} ${Math.round(value) === 1 ? 'mo' : 'mos'}`;
    case 'number':
      return new Intl.NumberFormat(CURRENCIES[currency].locale, {
        maximumFractionDigits: 2,
      }).format(value);
    case 'text':
    default:
      return String(value);
  }
}

export function generateScheduleCsv(
  columns: TableColumn[],
  rows: TableRow[],
  currency: CurrencyCode
): string {
  const escapeCell = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const header = columns.map((c) => escapeCell(c.label)).join(',');
  const body = rows.map((row) =>
    columns
      .map((col) => {
        const raw = row[col.key];
        if (raw === undefined || raw === null) return '';
        if (col.format === 'currency' && typeof raw === 'number') {
          return escapeCell(formatCurrency(raw, currency, { decimals: 2 }));
        }
        return escapeCell(formatMetricValue(raw, col.format, currency));
      })
      .join(',')
  );

  return [header, ...body].join('\n');
}
