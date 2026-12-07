import { useState } from 'react';
import { formatCurrency } from '../finance/format';
import { BreakdownSlice, CurrencyCode, SeriesPoint } from '../finance/types';

interface BreakdownDonutChartProps {
  title: string;
  slices: BreakdownSlice[];
  currency: CurrencyCode;
}

export function BreakdownDonutChart({ title, slices, currency }: BreakdownDonutChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const validSlices = slices.filter((s) => s.value > 0);
  const total = validSlices.reduce((acc, s) => acc + s.value, 0);

  if (total <= 0) {
    return null;
  }

  const size = 138;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;
  const segments = validSlices.map((slice, idx) => {
    const fraction = slice.value / total;
    const dashLength = fraction * circumference;
    const dashOffset = -cumulativeFraction * circumference;
    cumulativeFraction += fraction;
    return { ...slice, idx, fraction, dashLength, dashOffset };
  });

  const activeSlice =
    hoveredIdx !== null && hoveredIdx < segments.length ? segments[hoveredIdx] : null;

  return (
    <section className="flex flex-col justify-between gap-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          Total {formatCurrency(total, currency, { compact: true })}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg
            viewBox={`0 0 ${size} ${size}`}
            width={size}
            height={size}
            role="img"
            aria-label={`${title} breakdown chart`}
            className="-rotate-90"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              className="stroke-slate-100 dark:stroke-slate-800"
              strokeWidth={strokeWidth}
            />
            {segments.map((seg) => (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={hoveredIdx === seg.idx ? strokeWidth + 3 : strokeWidth}
                strokeDasharray={`${Math.max(0, seg.dashLength - 1.5)} ${circumference}`}
                strokeDashoffset={seg.dashOffset}
                className="transition-all duration-150 cursor-pointer"
                onMouseEnter={() => setHoveredIdx(seg.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[88px]">
              {activeSlice ? activeSlice.label : 'Total'}
            </span>
            <span className="text-xs font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
              {activeSlice
                ? `${(activeSlice.fraction * 100).toFixed(1)}%`
                : formatCurrency(total, currency, { compact: true })}
            </span>
          </div>
        </div>

        <ul className="w-full space-y-2">
          {segments.map((seg) => {
            const isHighlighted = hoveredIdx === seg.idx;
            return (
              <li
                key={seg.label}
                onMouseEnter={() => setHoveredIdx(seg.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`flex items-center justify-between gap-3 py-1 px-2 -mx-2 rounded-md transition-colors cursor-default ${
                  isHighlighted ? 'bg-slate-100 dark:bg-slate-800/80' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: seg.color }}
                    aria-hidden="true"
                  />
                  <span className="text-xs text-slate-700 dark:text-slate-300 truncate">
                    {seg.label}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 shrink-0 font-mono tabular-nums text-xs">
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {formatCurrency(seg.value, currency)}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 w-11 text-right">
                    {(seg.fraction * 100).toFixed(1)}%
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

interface TrajectoryChartProps {
  title: string;
  primaryLabel: string;
  secondaryLabel: string;
  totalLabel: string;
  series: SeriesPoint[];
  currency: CurrencyCode;
}

export function TrajectoryChart({
  title,
  primaryLabel,
  secondaryLabel,
  totalLabel,
  series,
  currency,
}: TrajectoryChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (!series || series.length === 0) return null;

  const maxVal = Math.max(
    1,
    ...series.map((p) => Math.max(0, p.primary) + Math.max(0, p.secondary))
  );

  // Clean SVG coordinate system
  const width = 620;
  const height = 200;
  const padLeft = 64;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const barSlot = plotW / series.length;
  const barWidth = Math.max(4, Math.min(28, barSlot * 0.66));

  const safeActiveIndex =
    activeIndex !== null && activeIndex < series.length ? activeIndex : null;
  const inspected =
    safeActiveIndex !== null ? series[safeActiveIndex] : series[series.length - 1];

  // Determine x-axis label stride to prevent overlap
  const maxLabels = 7;
  const labelStride = Math.max(1, Math.ceil(series.length / maxLabels));

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-teal-700 dark:bg-teal-500" aria-hidden="true" />
            {primaryLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-slate-400 dark:bg-slate-500" aria-hidden="true" />
            {secondaryLabel}
          </span>
        </div>
      </div>

      {/* Live readout strip — always visible, updates cleanly on hover */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 dark:border-slate-800 py-2 text-xs">
        <span className="font-medium text-slate-700 dark:text-slate-300">
          {safeActiveIndex !== null ? `Selected: ${inspected.label}` : `Final (${inspected.label})`}
        </span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums">
          <span className="text-slate-600 dark:text-slate-400">
            {primaryLabel}:{' '}
            <strong className="font-semibold text-teal-700 dark:text-teal-400">
              {formatCurrency(inspected.primary, currency)}
            </strong>
          </span>
          <span className="text-slate-600 dark:text-slate-400">
            {secondaryLabel}:{' '}
            <strong className="font-semibold text-slate-800 dark:text-slate-200">
              {formatCurrency(inspected.secondary, currency)}
            </strong>
          </span>
          <span className="text-slate-600 dark:text-slate-400">
            {totalLabel}:{' '}
            <strong className="font-semibold text-slate-900 dark:text-white">
              {formatCurrency(inspected.total, currency)}
            </strong>
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label={title}
          onMouseLeave={() => setActiveIndex(null)}
        >
          {/* Horizontal gridlines & Y-axis labels */}
          {yTicks.map((t) => {
            const val = maxVal * t;
            const y = padTop + plotH * (1 - t);
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeWidth="1"
                  strokeDasharray={t === 0 ? undefined : '2 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
                >
                  {formatCurrency(val, currency, { compact: true })}
                </text>
              </g>
            );
          })}

          {/* Stacked bars */}
          {series.map((point, i) => {
            const cx = padLeft + i * barSlot + barSlot / 2;
            const x = cx - barWidth / 2;
            const pH = (Math.max(0, point.primary) / maxVal) * plotH;
            const sH = (Math.max(0, point.secondary) / maxVal) * plotH;
            const yPrimary = padTop + plotH - pH;
            const ySecondary = yPrimary - sH;
            const isHovered = activeIndex === i;

            const showLabel =
              i === 0 || i === series.length - 1 || i % labelStride === 0;

            return (
              <g
                key={point.label}
                className="cursor-pointer"
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => setActiveIndex(i)}
              >
                {/* Invisible full-column hit target */}
                <rect
                  x={padLeft + i * barSlot}
                  y={padTop}
                  width={barSlot}
                  height={plotH}
                  fill={isHovered ? 'rgba(15, 118, 110, 0.08)' : 'transparent'}
                />
                {/* Primary bar */}
                <rect
                  x={x}
                  y={yPrimary}
                  width={barWidth}
                  height={Math.max(0, pH)}
                  rx={sH <= 0 ? 2 : 0}
                  className={
                    isHovered
                      ? 'fill-teal-600 dark:fill-teal-400'
                      : 'fill-teal-700 dark:fill-teal-500'
                  }
                />
                {/* Secondary stacked bar */}
                {sH > 0 && (
                  <rect
                    x={x}
                    y={ySecondary}
                    width={barWidth}
                    height={Math.max(0, sH)}
                    rx={2}
                    className={
                      isHovered
                        ? 'fill-slate-500 dark:fill-slate-400'
                        : 'fill-slate-400/85 dark:fill-slate-600'
                    }
                  />
                )}
                {/* X-axis tick label */}
                {showLabel && (
                  <text
                    x={cx}
                    y={height - 8}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
                  >
                    {point.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
