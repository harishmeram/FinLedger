import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Info,
  RotateCcw,
} from 'lucide-react';
import { CALCULATORS } from '../finance/catalog';
import {
  CURRENCIES,
  formatMetricValue,
  generateScheduleCsv,
} from '../finance/format';
import {
  CalculationResult,
  CalculatorDefinition,
  CalculatorField,
  CategoryGroup,
  CategoryId,
  CurrencyCode,
  InputValues,
} from '../finance/types';
import { BreakdownDonutChart, TrajectoryChart } from './Charts';

interface CalculatorWorkbenchProps {
  calculator: CalculatorDefinition;
  category: CategoryGroup;
  inputs: InputValues;
  result: CalculationResult;
  currency: CurrencyCode;
  onChangeInput: (fieldId: string, value: number | string) => void;
  onResetInputs: () => void;
  onSelectCalculator: (id: string) => void;
  onOpenGlossary: (categoryId: CategoryId) => void;
}

function getUnitPrefixSuffix(
  field: CalculatorField,
  currencySymbol: string
): { prefix?: string; suffix?: string } {
  switch (field.unit) {
    case 'currency':
      return { prefix: currencySymbol };
    case 'percent':
      return { suffix: '%' };
    case 'years':
      return { suffix: 'yrs' };
    case 'months':
      return { suffix: 'mos' };
    case 'age':
      return { suffix: 'yrs' };
    default:
      return {};
  }
}

export function CalculatorWorkbench({
  calculator,
  category,
  inputs,
  result,
  currency,
  onChangeInput,
  onResetInputs,
  onSelectCalculator,
  onOpenGlossary,
}: CalculatorWorkbenchProps) {
  const [showFormula, setShowFormula] = useState(false);
  const [expandAllRows, setExpandAllRows] = useState(false);

  const currencySymbol = CURRENCIES[currency].symbol;
  const hasErrors = Object.keys(result.errors).length > 0;

  const peerCalculators = useMemo(
    () => CALCULATORS.filter((c) => c.categoryId === category.id),
    [category.id]
  );

  const handleExportCsv = () => {
    if (!result.table) return;
    const csv = generateScheduleCsv(result.table.columns, result.table.rows, currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finledger-${calculator.id}-schedule.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const visibleRows = useMemo(() => {
    if (!result.table) return [];
    if (expandAllRows || result.table.rows.length <= 12) return result.table.rows;
    return result.table.rows.slice(0, 12);
  }, [result.table, expandAllRows]);

  const primaryToneClass =
    result.primaryMetric.tone === 'positive'
      ? 'text-teal-700 dark:text-teal-400'
      : result.primaryMetric.tone === 'warning'
      ? 'text-amber-700 dark:text-amber-400'
      : result.primaryMetric.tone === 'negative'
      ? 'text-rose-700 dark:text-rose-400'
      : 'text-slate-900 dark:text-white';

  return (
    <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header & Peer Calculator Switcher */}
      <div className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-teal-700 dark:text-teal-400">
              {category.name}
            </span>
            {calculator.indianStatutory && (
              <>
                <span aria-hidden="true">·</span>
                <span>Indian Statutory Rules</span>
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {calculator.name}
          </h1>
          <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
            {calculator.tagline}
          </p>
        </div>

        {/* Peer tools in the same group (functional segmented tabs) */}
        <div
          role="tablist"
          aria-label={`Calculators in ${category.name}`}
          className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800"
        >
          {peerCalculators.map((peer) => {
            const isActive = peer.id === calculator.id;
            return (
              <button
                key={peer.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setExpandAllRows(false);
                  onSelectCalculator(peer.id);
                }}
                className={`px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 -mb-[5px] transition-colors cursor-pointer ${
                  isActive
                    ? 'border-teal-700 dark:border-teal-400 text-teal-800 dark:text-teal-300'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {peer.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Workbench Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Inputs & Controls */}
        <section
          aria-label="Calculator parameters"
          className="xl:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
        >
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Parameters
            </h2>
            <button
              type="button"
              onClick={onResetInputs}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset defaults
            </button>
          </div>

          <div className="p-5 space-y-5">
            {calculator.fields.map((field) => {
              const rawVal = inputs[field.id];
              const fieldError = result.errors[field.id];

              if (field.type === 'segmented' && field.options) {
                return (
                  <div key={field.id} className="space-y-2">
                    <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                      {field.label}
                    </span>
                    <div
                      role="group"
                      aria-label={field.label}
                      className="grid gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80"
                      style={{
                        gridTemplateColumns: `repeat(${field.options.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {field.options.map((opt) => {
                        const selected = String(rawVal) === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => onChangeInput(field.id, opt.value)}
                            className={`px-2.5 py-2 text-xs font-medium rounded-md transition-colors truncate cursor-pointer ${
                              selected
                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    {field.helperText && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {field.helperText}
                      </p>
                    )}
                  </div>
                );
              }

              const { prefix, suffix } = getUnitPrefixSuffix(field, currencySymbol);
              const numericVal =
                typeof rawVal === 'number'
                  ? rawVal
                  : rawVal === ''
                  ? NaN
                  : Number(rawVal);
              const min = field.min ?? 0;
              const max = field.max ?? 100;
              const step = field.step ?? 1;
              const clampedForSlider = Number.isFinite(numericVal)
                ? Math.min(max, Math.max(min, numericVal))
                : min;
              const fillPct = max > min ? ((clampedForSlider - min) / (max - min)) * 100 : 0;

              const inputId = `field-${calculator.id}-${field.id}`;
              const errorId = `${inputId}-error`;

              return (
                <div key={field.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor={inputId}
                      className="text-sm font-medium text-slate-800 dark:text-slate-200"
                    >
                      {field.label}
                    </label>

                    <div
                      className={`flex items-center rounded-md border bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 transition-colors w-36 sm:w-40 shrink-0 ${
                        fieldError
                          ? 'border-rose-500 dark:border-rose-500'
                          : 'border-slate-200 dark:border-slate-700 focus-within:border-teal-700 dark:focus-within:border-teal-400'
                      }`}
                    >
                      {prefix && (
                        <span
                          className="text-xs font-mono text-slate-500 dark:text-slate-400 mr-1 select-none"
                          aria-hidden="true"
                        >
                          {prefix}
                        </span>
                      )}
                      <input
                        id={inputId}
                        type="number"
                        inputMode="decimal"
                        step={step}
                        value={rawVal === undefined ? '' : rawVal}
                        aria-invalid={Boolean(fieldError)}
                        aria-describedby={fieldError ? errorId : undefined}
                        onChange={(e) => {
                          const v = e.target.value;
                          onChangeInput(field.id, v === '' ? '' : Number(v));
                        }}
                        className="w-full bg-transparent text-right text-sm font-mono font-medium tabular-nums text-slate-900 dark:text-white focus:outline-none"
                      />
                      {suffix && (
                        <span
                          className="text-xs font-mono text-slate-500 dark:text-slate-400 ml-1 select-none"
                          aria-hidden="true"
                        >
                          {suffix}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Synchronized Range Slider */}
                  <div className="relative flex items-center py-1">
                    <input
                      type="range"
                      aria-label={`${field.label} slider`}
                      min={min}
                      max={max}
                      step={step}
                      value={clampedForSlider}
                      onChange={(e) => onChangeInput(field.id, Number(e.target.value))}
                      className="fin-slider"
                      style={{
                        background: `linear-gradient(to right, #0f766e 0%, #0f766e ${fillPct}%, rgba(148,163,184,0.28) ${fillPct}%, rgba(148,163,184,0.28) 100%)`,
                      }}
                    />
                  </div>

                  {fieldError ? (
                    <p
                      id={errorId}
                      role="alert"
                      className="text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1.5"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {fieldError}
                    </p>
                  ) : field.helperText ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                      {field.helperText}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Formula & Methodology Disclosure */}
          <div className="border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              aria-expanded={showFormula}
              onClick={() => setShowFormula((v) => !v)}
              className="w-full flex items-center justify-between gap-2 px-5 py-3.5 text-left text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Info className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Formula & Calculation Methodology
              </span>
              {showFormula ? (
                <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </button>

            {showFormula && (
              <div className="px-5 pb-5 space-y-3 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/60 pt-3.5">
                <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-slate-800 dark:text-slate-200">
                  {calculator.formulaSummary}
                </div>
                <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                  {calculator.methodologyNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenGlossary(category.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 hover:underline transition-colors cursor-pointer"
                  >
                    View {category.shortName} terms in Finance Glossary
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: Primary Metric, KPI Strip & Charts */}
        <section aria-label="Calculation results" className="xl:col-span-7 space-y-5">
          {hasErrors ? (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 p-6 space-y-2">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 font-semibold text-sm">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Invalid input parameters
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Adjust the highlighted fields in the Parameters panel to compute updated projections.
              </p>
            </div>
          ) : (
            <>
              {/* Hero Metric + 4-Cell KPI Strip (Single Flat Surface, Zero Nested Cards) */}
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
                {/* Dominant Primary Output */}
                <div className="p-5 space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {result.primaryMetric.label}
                  </p>
                  <p
                    data-testid="primary-result-value"
                    className={`text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight ${primaryToneClass}`}
                  >
                    {formatMetricValue(
                      result.primaryMetric.value,
                      result.primaryMetric.format,
                      currency
                    )}
                  </p>
                  {result.primaryMetric.sublabel && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 pt-0.5">
                      {result.primaryMetric.sublabel}
                    </p>
                  )}
                </div>

                {/* Secondary KPI Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-slate-200 dark:divide-slate-800">
                  {result.secondaryMetrics.map((metric) => {
                    const toneClass =
                      metric.tone === 'positive'
                        ? 'text-teal-700 dark:text-teal-400'
                        : metric.tone === 'warning'
                        ? 'text-amber-700 dark:text-amber-400'
                        : metric.tone === 'negative'
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-slate-900 dark:text-slate-100';

                    return (
                      <div key={metric.label} className="px-3.5 py-3.5 space-y-1 min-w-0">
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-snug">
                          {metric.label}
                        </p>
                        <p
                          className={`text-sm font-semibold font-mono tabular-nums break-words ${toneClass}`}
                        >
                          {formatMetricValue(metric.value, metric.format, currency)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Optional Advisory Callout (explicit icon + label, no border-l-4) */}
                {result.callout && (
                  <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-950/60 flex items-start gap-3">
                    {result.callout.tone === 'positive' ? (
                      <CheckCircle2
                        className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertTriangle
                        className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      <span className="font-semibold text-slate-900 dark:text-white mr-1.5">
                        {result.callout.label}:
                      </span>
                      {result.callout.text}
                    </div>
                  </div>
                )}
              </div>

              {/* Visualizations Surface */}
              {(result.breakdown.length > 0 || (result.series && result.series.length > 0)) && (
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
                  {result.breakdown.length > 0 && (
                    <div className="p-4 sm:p-5">
                      <BreakdownDonutChart
                        title={result.breakdownTitle}
                        slices={result.breakdown}
                        currency={currency}
                      />
                    </div>
                  )}

                  {result.series && result.series.length > 0 && result.seriesLabels && (
                    <div className="p-4 sm:p-5">
                      <TrajectoryChart
                        title={result.seriesLabels.title}
                        primaryLabel={result.seriesLabels.primary}
                        secondaryLabel={result.seriesLabels.secondary}
                        totalLabel={result.seriesLabels.total}
                        series={result.series}
                        currency={currency}
                      />
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Full-Width Schedule / Comparison Ledger */}
      {!hasErrors && result.table && result.table.rows.length > 0 && (
        <section
          aria-label={result.table.title}
          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {result.table.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Showing {visibleRows.length} of {result.table.rows.length} rows
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>

          <div className="overflow-x-auto fin-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60">
                  {result.table.columns.map((col) => (
                    <th
                      key={col.key}
                      scope="col"
                      className={`px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-[13px]">
                {visibleRows.map((row, idx) => (
                  <tr
                    key={idx}
                    className="hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {result.table!.columns.map((col) => {
                      const cellValue = row[col.key];
                      const isNumeric = col.format !== 'text';
                      return (
                        <td
                          key={col.key}
                          className={`px-4 py-2.5 whitespace-nowrap ${
                            col.align === 'right' ? 'text-right' : 'text-left'
                          } ${
                            isNumeric
                              ? 'font-mono tabular-nums text-slate-900 dark:text-slate-100'
                              : 'font-medium text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {formatMetricValue(cellValue, col.format, currency)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {result.table.rows.length > 12 && (
            <div className="border-t border-slate-200 dark:border-slate-800 px-5 py-3 bg-slate-50/50 dark:bg-slate-950/40 flex justify-center">
              <button
                type="button"
                onClick={() => setExpandAllRows((prev) => !prev)}
                className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer"
              >
                {expandAllRows
                  ? 'Show first 12 rows'
                  : `Show all ${result.table.rows.length} rows`}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
