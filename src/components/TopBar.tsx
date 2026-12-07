import { BookmarkPlus, Check, Menu, Moon, Sun } from 'lucide-react';
import { CURRENCIES } from '../finance/format';
import { CalculatorDefinition, CategoryGroup, CurrencyCode } from '../finance/types';
import { ActiveView } from './Sidebar';

interface TopBarProps {
  activeView: ActiveView;
  activeCategory: CategoryGroup;
  activeCalculator: CalculatorDefinition;
  currency: CurrencyCode;
  darkMode: boolean;
  justSaved: boolean;
  canSave: boolean;
  onOpenMobileMenu: () => void;
  onNavigateDirectory: () => void;
  onCurrencyChange: (code: CurrencyCode) => void;
  onToggleDarkMode: () => void;
  onSaveScenario: () => void;
}

export function TopBar({
  activeView,
  activeCategory,
  activeCalculator,
  currency,
  darkMode,
  justSaved,
  canSave,
  onOpenMobileMenu,
  onNavigateDirectory,
  onCurrencyChange,
  onToggleDarkMode,
  onSaveScenario,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile menu + Breadcrumb trail */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open calculator menu"
          className="lg:hidden -ml-1.5 p-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Mobile concise title — prevents mid-word clipping on 390px screens */}
        <span className="sm:hidden text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
          {activeView === 'directory'
            ? 'All Calculators'
            : activeView === 'saved'
            ? 'Saved Scenarios'
            : activeView === 'glossary'
            ? 'Finance Glossary'
            : activeCalculator.shortName}
        </span>

        {/* Desktop & Tablet Breadcrumb */}
        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-2 text-sm min-w-0 truncate">
          <button
            type="button"
            onClick={onNavigateDirectory}
            className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            All Calculators
          </button>

          {activeView === 'calculator' && (
            <>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap truncate">
                {activeCategory.shortName}
              </span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeCalculator.shortName}
              </span>
            </>
          )}

          {activeView === 'saved' && (
            <>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Saved Scenarios
              </span>
            </>
          )}

          {activeView === 'glossary' && (
            <>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Finance Glossary
              </span>
            </>
          )}
        </nav>
      </div>

      {/* Right: Currency, Theme, and 1 Primary Action */}
      <div className="flex items-center gap-2.5 shrink-0">
        <label htmlFor="currency-select" className="sr-only">
          Display Currency
        </label>
        <select
          id="currency-select"
          value={currency}
          onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
          className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 text-xs font-medium font-mono text-slate-800 dark:text-slate-200 focus:border-teal-700 dark:focus:border-teal-500 focus:outline-none cursor-pointer"
        >
          {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
            <option key={code} value={code}>
              {CURRENCIES[code].label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {activeView === 'calculator' && (
          <button
            type="button"
            disabled={!canSave}
            onClick={onSaveScenario}
            className="h-9 inline-flex items-center gap-1.5 rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-50 px-3.5 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {justSaved ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Saved
              </>
            ) : (
              <>
                <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Save Scenario</span>
                <span className="sm:hidden">Save</span>
              </>
            )}
          </button>
        )}
      </div>
    </header>
  );
}
