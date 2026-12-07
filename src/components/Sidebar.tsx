import { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Search,
  X,
} from 'lucide-react';
import { CALCULATORS, CATEGORY_GROUPS } from '../finance/catalog';
import { GLOSSARY_ENTRIES } from '../finance/glossary';
import { CategoryId } from '../finance/types';

export type ActiveView = 'calculator' | 'directory' | 'saved' | 'glossary';

interface SidebarProps {
  activeView: ActiveView;
  activeCalculatorId: string;
  savedCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectCalculator: (id: string) => void;
  onSelectView: (view: ActiveView) => void;
}

export function Sidebar({
  activeView,
  activeCalculatorId,
  savedCount,
  mobileOpen,
  onCloseMobile,
  onSelectCalculator,
  onSelectView,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<CategoryId, boolean>>({
    loans: true,
    'mutual-funds': true,
    'govt-schemes': true,
    'fixed-income': false,
    retirement: false,
    'tax-personal': false,
    'business-corporate': false,
  });

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const groupedCalculators = useMemo(() => {
    return CATEGORY_GROUPS.map((group) => {
      const items = CALCULATORS.filter((calc) => {
        if (calc.categoryId !== group.id) return false;
        if (!normalizedQuery) return true;
        return (
          calc.name.toLowerCase().includes(normalizedQuery) ||
          calc.shortName.toLowerCase().includes(normalizedQuery) ||
          calc.tagline.toLowerCase().includes(normalizedQuery) ||
          group.name.toLowerCase().includes(normalizedQuery) ||
          calc.keywords.some((k) => k.toLowerCase().includes(normalizedQuery))
        );
      });
      return { group, items };
    }).filter((entry) => entry.items.length > 0);
  }, [normalizedQuery]);

  const toggleGroup = (id: CategoryId) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCalculatorClick = (id: string, categoryId: CategoryId) => {
    setExpandedGroups((prev) => ({ ...prev, [categoryId]: true }));
    onSelectCalculator(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectView('directory');
            onCloseMobile();
          }}
          className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-700 rounded-sm"
        >
          FinLedger
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 -mr-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-md"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Live Search */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <label htmlFor="calculator-search" className="sr-only">
          Search calculators
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="calculator-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search EMI, SIP, SSY, Tax…"
            className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-7 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-700 dark:focus:border-teal-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear calculator search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Top-level workbench views */}
      <div className="px-2.5 py-2.5 border-b border-slate-200 dark:border-slate-800 space-y-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectView('directory');
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
            activeView === 'directory'
              ? 'bg-slate-900 text-white dark:bg-teal-600 dark:text-white'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0 truncate">
            <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
            All Calculators
          </span>
          <span
            className={`text-xs font-mono tabular-nums ${
              activeView === 'directory'
                ? 'text-slate-300 dark:text-teal-100'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {CALCULATORS.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectView('saved');
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeView === 'saved'
              ? 'bg-slate-900 text-white dark:bg-teal-600 dark:text-white'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0 truncate">
            <Bookmark className="h-4 w-4 shrink-0" aria-hidden="true" />
            Saved Scenarios
          </span>
          <span
            className={`text-xs font-mono tabular-nums ${
              activeView === 'saved'
                ? 'text-slate-300 dark:text-teal-100'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {savedCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectView('glossary');
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeView === 'glossary'
              ? 'bg-slate-900 text-white dark:bg-teal-600 dark:text-white'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0 truncate">
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            Finance Glossary
          </span>
          <span
            className={`text-xs font-mono tabular-nums ${
              activeView === 'glossary'
                ? 'text-slate-300 dark:text-teal-100'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {GLOSSARY_ENTRIES.length}
          </span>
        </button>
      </div>

      {/* 7 Segregated Category Groups */}
      <nav
        aria-label="Finance calculator groups"
        className="flex-1 overflow-y-auto fin-scroll px-2.5 py-3 space-y-1.5"
      >
        {groupedCalculators.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No calculators match “{searchQuery}”.
          </div>
        ) : (
          groupedCalculators.map(({ group, items }) => {
            const isExpanded = normalizedQuery.length > 0 || expandedGroups[group.id];
            const hasActiveCalc =
              activeView === 'calculator' &&
              items.some((c) => c.id === activeCalculatorId);

            return (
              <div key={group.id} className="pb-1">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => toggleGroup(group.id)}
                  className={`w-full flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
                    hasActiveCalc && !isExpanded
                      ? 'text-teal-700 dark:text-teal-400 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    )}
                    <span className="text-xs font-semibold truncate">{group.name}</span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                    {items.length}
                  </span>
                </button>

                {isExpanded && (
                  <ul className="mt-0.5 space-y-0.5 pl-4">
                    {items.map((calc) => {
                      const isActive =
                        activeView === 'calculator' && activeCalculatorId === calc.id;
                      return (
                        <li key={calc.id}>
                          <button
                            type="button"
                            onClick={() => handleCalculatorClick(calc.id, group.id)}
                            aria-current={isActive ? 'page' : undefined}
                            className={`w-full text-left rounded-md px-2.5 py-1.5 text-[13px] transition-colors truncate whitespace-nowrap ${
                              isActive
                                ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-semibold'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                            }`}
                          >
                            {calc.shortName}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })
        )}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[272px] shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Calculator navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[288px] max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
