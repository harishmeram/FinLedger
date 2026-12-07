import { useEffect, useMemo, useState } from 'react';
import { CalculatorWorkbench } from './components/CalculatorWorkbench';
import { CategoryDirectory } from './components/CategoryDirectory';
import { GlossaryView } from './components/GlossaryView';
import { SavedScenariosView } from './components/SavedScenariosView';
import { ActiveView, Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { runCalculation } from './finance/calculations';
import {
  CALCULATORS,
  getCalculatorById,
  getCategoryById,
  getDefaultInputs,
} from './finance/catalog';
import { formatMetricValue } from './finance/format';
import {
  CategoryId,
  CurrencyCode,
  InputValues,
  SavedScenario,
} from './finance/types';

const STORAGE_SCENARIOS = 'finledger_saved_scenarios_v1';
const STORAGE_CURRENCY = 'finledger_currency_v1';
const STORAGE_THEME = 'finledger_theme_v1';

function loadSavedScenarios(): SavedScenario[] {
  try {
    const raw = localStorage.getItem(STORAGE_SCENARIOS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialCurrency(): CurrencyCode {
  try {
    const raw = localStorage.getItem(STORAGE_CURRENCY);
    if (raw === 'INR' || raw === 'USD' || raw === 'EUR' || raw === 'GBP') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'INR';
}

function loadInitialDarkMode(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_THEME);
    if (raw === 'dark') return true;
    if (raw === 'light') return false;
  } catch {
    // ignore storage errors
  }
  return false;
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('calculator');
  const [activeCalculatorId, setActiveCalculatorId] = useState<string>('personal-loan');
  const [glossaryCategory, setGlossaryCategory] = useState<'all' | CategoryId>('all');
  const [currency, setCurrency] = useState<CurrencyCode>(loadInitialCurrency);
  const [darkMode, setDarkMode] = useState<boolean>(loadInitialDarkMode);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // Store per-calculator inputs so switching between tools remembers your edits
  const [inputsByCalculator, setInputsByCalculator] = useState<Record<string, InputValues>>(() => {
    const initial: Record<string, InputValues> = {};
    for (const calc of CALCULATORS) {
      initial[calc.id] = getDefaultInputs(calc);
    }
    return initial;
  });

  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>(loadSavedScenarios);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CURRENCY, currency);
    } catch {
      // ignore
    }
  }, [currency]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SCENARIOS, JSON.stringify(savedScenarios));
    } catch {
      // ignore
    }
  }, [savedScenarios]);

  const activeCalculator = useMemo(
    () => getCalculatorById(activeCalculatorId),
    [activeCalculatorId]
  );
  const activeCategory = useMemo(
    () => getCategoryById(activeCalculator.categoryId),
    [activeCalculator.categoryId]
  );

  const activeInputs = useMemo(
    () => inputsByCalculator[activeCalculator.id] ?? getDefaultInputs(activeCalculator),
    [inputsByCalculator, activeCalculator]
  );

  const activeResult = useMemo(
    () => runCalculation(activeCalculator.id, activeInputs, currency),
    [activeCalculator.id, activeInputs, currency]
  );

  const handleSelectCalculator = (id: string) => {
    setActiveCalculatorId(id);
    setActiveView('calculator');
    setJustSaved(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleChangeInput = (fieldId: string, value: number | string) => {
    setJustSaved(false);
    setInputsByCalculator((prev) => ({
      ...prev,
      [activeCalculator.id]: {
        ...(prev[activeCalculator.id] ?? getDefaultInputs(activeCalculator)),
        [fieldId]: value,
      },
    }));
  };

  const handleResetInputs = () => {
    setJustSaved(false);
    setInputsByCalculator((prev) => ({
      ...prev,
      [activeCalculator.id]: getDefaultInputs(activeCalculator),
    }));
  };

  const handleSaveScenario = () => {
    if (Object.keys(activeResult.errors).length > 0) return;

    const existingCountForCalc = savedScenarios.filter(
      (s) => s.calculatorId === activeCalculator.id
    ).length;

    const primaryFormatted = formatMetricValue(
      activeResult.primaryMetric.value,
      activeResult.primaryMetric.format,
      currency
    );

    const newScenario: SavedScenario = {
      id: `${activeCalculator.id}-${Date.now()}`,
      name: `${activeCalculator.shortName} #${existingCountForCalc + 1}`,
      calculatorId: activeCalculator.id,
      calculatorName: activeCalculator.name,
      categoryId: activeCalculator.categoryId,
      currency,
      inputs: { ...activeInputs },
      primaryLabel: activeResult.primaryMetric.label,
      primaryFormatted,
      secondarySummary: activeResult.secondaryMetrics.slice(0, 2).map((m) => ({
        label: m.label,
        formatted: formatMetricValue(m.value, m.format, currency),
      })),
      savedAt: new Date().toISOString(),
    };

    setSavedScenarios((prev) => [newScenario, ...prev]);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  };

  const handleLoadScenario = (scenario: SavedScenario) => {
    setCurrency(scenario.currency);
    setInputsByCalculator((prev) => ({
      ...prev,
      [scenario.calculatorId]: { ...scenario.inputs },
    }));
    setActiveCalculatorId(scenario.calculatorId);
    setActiveView('calculator');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleDeleteScenario = (id: string) => {
    setSavedScenarios((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeView={activeView}
        activeCalculatorId={activeCalculator.id}
        savedCount={savedScenarios.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectCalculator={handleSelectCalculator}
        onSelectView={(v) => {
          if (v === 'glossary') setGlossaryCategory('all');
          setActiveView(v);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeView={activeView}
          activeCategory={activeCategory}
          activeCalculator={activeCalculator}
          currency={currency}
          darkMode={darkMode}
          justSaved={justSaved}
          canSave={Object.keys(activeResult.errors).length === 0}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigateDirectory={() => setActiveView('directory')}
          onCurrencyChange={setCurrency}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onSaveScenario={handleSaveScenario}
        />

        <main className="flex-1">
          {activeView === 'directory' && (
            <CategoryDirectory
              activeCalculatorId={activeCalculator.id}
              onSelectCalculator={handleSelectCalculator}
            />
          )}

          {activeView === 'saved' && (
            <SavedScenariosView
              scenarios={savedScenarios}
              onLoadScenario={handleLoadScenario}
              onDeleteScenario={handleDeleteScenario}
              onBrowseCalculators={() => setActiveView('directory')}
            />
          )}

          {activeView === 'glossary' && (
            <GlossaryView
              initialCategory={glossaryCategory}
              onSelectCalculator={handleSelectCalculator}
            />
          )}

          {activeView === 'calculator' && (
            <CalculatorWorkbench
              calculator={activeCalculator}
              category={activeCategory}
              inputs={activeInputs}
              result={activeResult}
              currency={currency}
              onChangeInput={handleChangeInput}
              onResetInputs={handleResetInputs}
              onSelectCalculator={handleSelectCalculator}
              onOpenGlossary={(catId) => {
                setGlossaryCategory(catId);
                setActiveView('glossary');
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
