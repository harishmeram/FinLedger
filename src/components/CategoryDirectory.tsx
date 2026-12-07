import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CALCULATORS, CATEGORY_GROUPS } from '../finance/catalog';
import { CategoryId } from '../finance/types';

interface CategoryDirectoryProps {
  activeCalculatorId: string;
  onSelectCalculator: (id: string) => void;
}

export function CategoryDirectory({
  activeCalculatorId,
  onSelectCalculator,
}: CategoryDirectoryProps) {
  const [selectedGroup, setSelectedGroup] = useState<'all' | CategoryId>('all');

  const visibleGroups =
    selectedGroup === 'all'
      ? CATEGORY_GROUPS
      : CATEGORY_GROUPS.filter((g) => g.id === selectedGroup);

  return (
    <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Header */}
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
          {CATEGORY_GROUPS.length} Industry Groups · {CALCULATORS.length} Financial Calculators
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Financial Calculator Directory
        </h1>
        <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
          Every calculator used across retail lending, mutual fund investing, sovereign tax-saving schemes, fixed income, retirement planning, personal taxation, and corporate finance — segregated by discipline.
        </p>
      </div>

      {/* Interactive Group Filter Bar */}
      <div
        role="tablist"
        aria-label="Filter calculators by finance group"
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedGroup === 'all'}
          onClick={() => setSelectedGroup('all')}
          className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            selectedGroup === 'all'
              ? 'bg-slate-900 text-white dark:bg-teal-600 dark:text-white'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          All Groups ({CALCULATORS.length})
        </button>

        {CATEGORY_GROUPS.map((group) => {
          const count = CALCULATORS.filter((c) => c.categoryId === group.id).length;
          const isActive = selectedGroup === group.id;
          return (
            <button
              key={group.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedGroup(group.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white dark:bg-teal-600 dark:text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {group.shortName} ({count})
            </button>
          );
        })}
      </div>

      {/* Segregated Category Sections */}
      <div className="space-y-10">
        {visibleGroups.map((group) => {
          const groupIndex =
            CATEGORY_GROUPS.findIndex((g) => g.id === group.id) + 1;
          const items = CALCULATORS.filter((c) => c.categoryId === group.id);

          return (
            <section
              key={group.id}
              aria-labelledby={`group-heading-${group.id}`}
              className="space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <h2
                    id={`group-heading-${group.id}`}
                    className="text-lg font-semibold text-slate-900 dark:text-white"
                  >
                    {String(groupIndex).padStart(2, '0')}. {group.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    {group.description}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                  {items.length} calculators
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {items.map((calc) => {
                  const isCurrent = calc.id === activeCalculatorId;
                  return (
                    <button
                      key={calc.id}
                      type="button"
                      onClick={() => onSelectCalculator(calc.id)}
                      className={`group text-left rounded-xl bg-white dark:bg-slate-900 border p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer ${
                        isCurrent
                          ? 'border-teal-600 dark:border-teal-500'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                            {calc.name}
                          </h3>
                          <ArrowRight
                            className="h-4 w-4 text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {calc.tagline}
                        </p>
                      </div>

                      <div className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                        <span>{calc.fields.length} inputs</span>
                        {calc.indianStatutory && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Statutory rules</span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
