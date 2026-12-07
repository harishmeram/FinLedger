import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Search, X } from 'lucide-react';
import {
  CATEGORY_GROUPS,
  getCalculatorById,
  getCategoryById,
} from '../finance/catalog';
import {
  filterGlossaryTerms,
  GLOSSARY_ENTRIES,
} from '../finance/glossary';
import { CategoryId } from '../finance/types';

interface GlossaryViewProps {
  initialCategory?: 'all' | CategoryId;
  onSelectCalculator: (id: string) => void;
}

export function GlossaryView({
  initialCategory = 'all',
  onSelectCalculator,
}: GlossaryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>(
    initialCategory
  );

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  const filteredEntries = useMemo(
    () => filterGlossaryTerms(searchQuery, selectedCategory),
    [searchQuery, selectedCategory]
  );

  const groupedEntries = useMemo(() => {
    return CATEGORY_GROUPS.map((group, idx) => ({
      group,
      groupNumber: idx + 1,
      entries: filteredEntries.filter((e) => e.categoryId === group.id),
    })).filter((section) => section.entries.length > 0);
  }, [filteredEntries]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedCategory !== 'all';

  return (
    <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
          {GLOSSARY_ENTRIES.length} Financial Terms · {CATEGORY_GROUPS.length} Industry Groups
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Finance Glossary
        </h1>
        <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
          Plain-language explanations and practical examples for every acronym, statutory rule, and financial metric used across FinLedger.
        </p>
      </div>

      {/* Search & Group Filter Controls */}
      <div className="space-y-3">
        <div className="max-w-md relative">
          <label htmlFor="glossary-search" className="sr-only">
            Search financial terms
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="glossary-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search jargon (e.g. FOIR, SSY, YTM, 87A, WACC)…"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-8 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-700 dark:focus:border-teal-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear glossary search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Filter glossary by finance group"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-slate-900 text-white dark:bg-teal-600 dark:text-white'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            All Terms ({GLOSSARY_ENTRIES.length})
          </button>

          {CATEGORY_GROUPS.map((group) => {
            const count = GLOSSARY_ENTRIES.filter(
              (e) => e.categoryId === group.id
            ).length;
            const isActive = selectedCategory === group.id;
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(group.id)}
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
      </div>

      {/* Results or Empty State */}
      {groupedEntries.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-6 py-14 text-center space-y-4">
          <div className="mx-auto h-11 w-11 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              No matching financial terms
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No glossary entries matched “{searchQuery}”
              {selectedCategory !== 'all'
                ? ` in ${getCategoryById(selectedCategory).name}`
                : ''}
              .
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="inline-flex items-center justify-center rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2 text-xs font-medium text-white transition-colors cursor-pointer"
            >
              Clear search & filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-10">
          {groupedEntries.map(({ group, groupNumber, entries }) => (
            <section
              key={group.id}
              aria-labelledby={`glossary-group-${group.id}`}
              className="space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <h2
                    id={`glossary-group-${group.id}`}
                    className="text-lg font-semibold text-slate-900 dark:text-white"
                  >
                    {String(groupNumber).padStart(2, '0')}. {group.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    {group.description}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                  {entries.length} {entries.length === 1 ? 'term' : 'terms'}
                </span>
              </div>

              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
                {entries.map((entry) => (
                  <article
                    key={entry.id}
                    className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8"
                  >
                    {/* Term Column */}
                    <div className="lg:col-span-4 space-y-1.5">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                        {entry.term}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {group.shortName}
                        {entry.acronym ? ` · ${entry.acronym}` : ''}
                      </p>
                    </div>

                    {/* Explanation, Example & Calculator Links */}
                    <div className="lg:col-span-8 space-y-3">
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {entry.definition}
                      </p>

                      <p className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 mr-1.5">
                          Example:
                        </span>
                        <span className="tabular-nums">{entry.example}</span>
                      </p>

                      {entry.relatedCalculatorIds.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5">
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            Used in:
                          </span>
                          {entry.relatedCalculatorIds.map((calcId) => {
                            const calc = getCalculatorById(calcId);
                            return (
                              <button
                                key={calcId}
                                type="button"
                                onClick={() => onSelectCalculator(calcId)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 hover:underline transition-colors cursor-pointer"
                              >
                                {calc.shortName}
                                <ArrowUpRight
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
