import { ArrowUpRight, Bookmark, Trash2 } from 'lucide-react';
import { getCategoryById } from '../finance/catalog';
import { SavedScenario } from '../finance/types';

interface SavedScenariosViewProps {
  scenarios: SavedScenario[];
  onLoadScenario: (scenario: SavedScenario) => void;
  onDeleteScenario: (id: string) => void;
  onBrowseCalculators: () => void;
}

export function SavedScenariosView({
  scenarios,
  onLoadScenario,
  onDeleteScenario,
  onBrowseCalculators,
}: SavedScenariosViewProps) {
  return (
    <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="space-y-1.5 max-w-2xl">
        <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
          Scenario Ledger · {scenarios.length} Saved
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Saved Scenarios & Comparison
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Compare saved loan quotes, mutual fund projections, tax regimes, and government scheme maturities side by side.
        </p>
      </div>

      {scenarios.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-6 py-14 text-center space-y-4">
          <div className="mx-auto h-11 w-11 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
            <Bookmark className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              No saved scenarios yet
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Configure any calculator and click Save Scenario in the top bar to bookmark projections for side-by-side comparison.
            </p>
          </div>
          <button
            type="button"
            onClick={onBrowseCalculators}
            className="inline-flex items-center justify-center rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2 text-xs font-medium text-white transition-colors cursor-pointer"
          >
            Browse Calculators
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {scenarios.map((scenario) => {
            const category = getCategoryById(scenario.categoryId);
            const savedDate = new Date(scenario.savedAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <article
                key={scenario.id}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 flex flex-col justify-between"
              >
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {category.shortName} · {scenario.currency} · {savedDate}
                      </p>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                        {scenario.name}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteScenario(scenario.id)}
                      aria-label={`Delete scenario ${scenario.name}`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {scenario.primaryLabel}
                    </p>
                    <p className="text-2xl font-bold font-mono tabular-nums text-teal-700 dark:text-teal-400 mt-0.5">
                      {scenario.primaryFormatted}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-slate-800">
                  {scenario.secondarySummary.slice(0, 2).map((item) => (
                    <div key={item.label} className="px-5 py-3 min-w-0">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.label}
                      </p>
                      <p className="text-xs sm:text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 truncate mt-0.5">
                        {item.formatted}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="px-5 py-3 flex items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-950/50 rounded-b-xl">
                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {scenario.calculatorName}
                  </span>
                  <button
                    type="button"
                    onClick={() => onLoadScenario(scenario)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open in Workbench
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
