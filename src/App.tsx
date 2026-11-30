import {
  Calendar,
  Download,
  Filter,
  RotateCcw,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Upload,
  User,
  WalletCards,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CaixinhasGrid } from './components/CaixinhasGrid';
import { ChartsSection } from './components/ChartsSection';
import { CustomPeriodPopover } from './components/CustomPeriodPopover';
import { ImportModal } from './components/ImportModal';
import { KpiCards } from './components/KpiCards';
import { LimitsModal } from './components/LimitsModal';
import { TransactionsTable } from './components/TransactionsTable';
import { SAMPLE_MERCADO_CSV } from './constants/defaultCaixinhas';
import type { AppSettings, Caixinha, ImportFilePreview, Transaction } from './types';
import { computeDashboardAnalytics } from './utils/analytics';
import { buildTransactionsFromRows, parseNohCsv } from './utils/csvParser';
import { formatMonthFull } from './utils/formatters';
import {
  loadCaixinhas,
  loadSettings,
  loadTransactions,
  saveAllTransactions,
  saveCaixinhas,
  saveSettings,
} from './utils/storage';

export function App() {
  const [caixinhas, setCaixinhas] = useState<Caixinha[]>(() => loadCaixinhas());
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [isLoaded, setIsLoaded] = useState(false);

  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [customYear, setCustomYear] = useState<string>(() => String(new Date().getFullYear()));
  const [customMonths, setCustomMonths] = useState<string[]>([]);
  const [isCustomPopoverOpen, setIsCustomPopoverOpen] = useState(false);

  const [selectedCaixinhaId, setSelectedCaixinhaId] = useState<string>('ALL');
  const [selectedInitiator, setSelectedInitiator] = useState<string>('ALL');

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isLimitsOpen, setIsLimitsOpen] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  useEffect(() => {
    void loadTransactions().then((loaded) => {
      setTransactions(loaded);
      if (loaded.length > 0) {
        const latestMonth = Array.from(new Set(loaded.map((t) => t.monthKey)))
          .sort()
          .pop();
        if (latestMonth) setSelectedMonth(latestMonth);
      }
      setIsLoaded(true);
    });
  }, []);

  const analytics = useMemo(
    () =>
      computeDashboardAnalytics({
        transactions,
        caixinhas,
        selectedMonth,
        customMonths,
        selectedCaixinhaId,
        selectedInitiator,
        includeInternalTransfers: settings.includeInternalTransfers,
      }),
    [
      transactions,
      caixinhas,
      selectedMonth,
      customMonths,
      selectedCaixinhaId,
      selectedInitiator,
      settings.includeInternalTransfers,
    ]
  );

  const showToast = (msg: string) => {
    setBannerMessage(msg);
    setTimeout(() => {
      setBannerMessage((curr) => (curr === msg ? null : curr));
    }, 5000);
  };

  const handleConfirmImport = async (previews: ImportFilePreview[]) => {
    const existingFingerprints = new Set(transactions.map((t) => t.fingerprint));
    let totalAdded = 0;
    let totalSkipped = 0;
    const newTransactions: Transaction[] = [];

    for (const preview of previews) {
      const { added, skippedDuplicates } = buildTransactionsFromRows(
        preview.rows,
        preview.selectedCaixinhaId,
        preview.fileName,
        existingFingerprints
      );
      newTransactions.push(...added);
      totalAdded += added.length;
      totalSkipped += skippedDuplicates;
    }

    if (newTransactions.length > 0) {
      const updated = [...transactions, ...newTransactions];
      setTransactions(updated);
      await saveAllTransactions(updated);

      // Select latest imported month if currently on ALL and only 1 month exists, or keep current
      const latestMonth = Array.from(new Set(newTransactions.map((t) => t.monthKey)))
        .sort()
        .pop();
      if (latestMonth && transactions.length === 0) {
        setSelectedMonth(latestMonth);
      }
    }

    showToast(
      `Importação concluída: ${totalAdded} lançamentos adicionados${
        totalSkipped > 0 ? ` (${totalSkipped} duplicados ignorados)` : ''
      }.`
    );
  };

  const handleQuickLoadSample = async () => {
    const { rows } = parseNohCsv(SAMPLE_MERCADO_CSV);
    const mercadoId = caixinhas.find((c) => c.id === 'mercado')?.id ?? caixinhas[0].id;
    const existingFingerprints = new Set(transactions.map((t) => t.fingerprint));
    const { added } = buildTransactionsFromRows(
      rows,
      mercadoId,
      'Noh_extrato_01112026_30112026.csv',
      existingFingerprints
    );
    const updated = [...transactions, ...added];
    setTransactions(updated);
    await saveAllTransactions(updated);
    setSelectedMonth('2026-11');
    showToast(`CSV de exemplo carregado na caixinha Mercado (${added.length} linhas).`);
  };

  const handleUpdateLimit = (id: string, newLimit: number) => {
    const next = caixinhas.map((c) => (c.id === id ? { ...c, limit: newLimit } : c));
    setCaixinhas(next);
    saveCaixinhas(next);
  };

  const handleSaveCaixinhas = (next: Caixinha[]) => {
    setCaixinhas(next);
    saveCaixinhas(next);
    showToast('Metas das caixinhas atualizadas.');
  };

  const handleDeleteTransaction = async (id: string) => {
    const next = transactions.filter((t) => t.id !== id);
    setTransactions(next);
    await saveAllTransactions(next);
  };

  const handleToggleInternal = () => {
    const next = {
      ...settings,
      includeInternalTransfers: !settings.includeInternalTransfers,
    };
    setSettings(next);
    saveSettings(next);
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      caixinhas,
      transactions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noh-analytics-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearAllData = async () => {
    if (!window.confirm('Deseja apagar todos os lançamentos importados? Suas metas serão mantidas.')) {
      return;
    }
    setTransactions([]);
    await saveAllTransactions([]);
    setSelectedMonth('ALL');
    setSelectedCaixinhaId('ALL');
    setSelectedInitiator('ALL');
    showToast('Todos os lançamentos foram removidos.');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
              <WalletCards className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                Noh Analytics
              </h1>
              <p className="text-xs text-slate-500">
                Controle de caixinhas, metas mensais e fontes de gasto
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {transactions.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  title="Exportar backup JSON"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Backup</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearAllData}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                  title="Limpar lançamentos"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Limpar</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsLimitsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Metas
            </button>

            <button
              type="button"
              onClick={() => setIsImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              Importar CSV
            </button>
          </div>
        </div>
      </header>

      {/* Toast Banner */}
      {bannerMessage && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            {bannerMessage}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {!isLoaded ? (
          <div className="py-20 text-center text-sm text-slate-400">
            Carregando dados locais...
          </div>
        ) : transactions.length === 0 ? (
          /* Empty State */
          <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-xs sm:p-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Upload className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">
              Importe seus extratos do Noh para começar
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Suas 9 caixinhas e metas já estão configuradas (total de{' '}
              <strong className="text-slate-700">R$ 6.235,00/mês</strong>). Envie os arquivos
              CSV exportados do app Noh para visualizar médias mensais, distância das metas e
              itens discriminados.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsImportOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <Upload className="h-4 w-4" />
                Selecionar CSVs
              </button>
              <button
                type="button"
                onClick={handleQuickLoadSample}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <Sparkles className="h-4 w-4" />
                Carregar exemplo (Mercado Nov/2026)
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Período:</span>
                </div>
                <div className="relative flex items-center gap-1.5">
                  <select
                    value={selectedMonth}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedMonth(val);
                      if (val === 'CUSTOM') {
                        const targetYear =
                          analytics.availableYears[0] ?? String(new Date().getFullYear());
                        setCustomYear(targetYear);
                        if (customMonths.length === 0) {
                          setCustomMonths(
                            analytics.availableMonths.filter((m) =>
                              m.startsWith(`${targetYear}-`)
                            )
                          );
                        }
                        setIsCustomPopoverOpen(true);
                      } else {
                        setIsCustomPopoverOpen(false);
                      }
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
                  >
                    <option value="ALL">Todo o histórico (Média Mensal)</option>
                    {analytics.availableYears.length > 0 && (
                      <optgroup label="Por Ano (Média Mensal)">
                        {analytics.availableYears.map((yr) => (
                          <option key={`YEAR:${yr}`} value={`YEAR:${yr}`}>
                            Ano {yr} (Média Mensal)
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {analytics.availableMonths.length > 0 && (
                      <optgroup label="Por Mês">
                        {analytics.availableMonths.map((mk) => (
                          <option key={mk} value={mk}>
                            {formatMonthFull(mk)}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <option value="CUSTOM">Personalizado...</option>
                  </select>

                  {selectedMonth === 'CUSTOM' && (
                    <button
                      type="button"
                      onClick={() => setIsCustomPopoverOpen((o) => !o)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Sliders className="h-3 w-3" />
                      <span>
                        {customYear} ({customMonths.length}{' '}
                        {customMonths.length === 1 ? 'mês' : 'meses'})
                      </span>
                    </button>
                  )}

                  <CustomPeriodPopover
                    isOpen={selectedMonth === 'CUSTOM' && isCustomPopoverOpen}
                    onClose={() => setIsCustomPopoverOpen(false)}
                    availableYears={analytics.availableYears}
                    availableMonths={analytics.availableMonths}
                    customYear={customYear}
                    customMonths={customMonths}
                    onChangeYear={(yr) => {
                      setCustomYear(yr);
                      setCustomMonths(
                        analytics.availableMonths.filter((m) => m.startsWith(`${yr}-`))
                      );
                    }}
                    onChangeMonths={setCustomMonths}
                  />
                </div>

                <div className="ml-1 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Filter className="h-3.5 w-3.5" />
                  <span>Caixinha:</span>
                </div>
                <select
                  value={selectedCaixinhaId}
                  onChange={(e) => setSelectedCaixinhaId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
                >
                  <option value="ALL">Todas as caixinhas</option>
                  {caixinhas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <div className="ml-1 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <User className="h-3.5 w-3.5" />
                  <span>Iniciador:</span>
                </div>
                <select
                  value={selectedInitiator}
                  onChange={(e) => setSelectedInitiator(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
                >
                  <option value="ALL">Todos</option>
                  {analytics.availableInitiators.map((init) => (
                    <option key={init} value={init}>
                      {init}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 select-none">
                <input
                  type="checkbox"
                  checked={settings.includeInternalTransfers}
                  onChange={handleToggleInternal}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                Incluir movimentações Noh (Saldo movido)
              </label>
            </div>

            <KpiCards
              analytics={analytics}
              selectedMonth={selectedMonth}
              includeInternalTransfers={settings.includeInternalTransfers}
            />

            <CaixinhasGrid
              metrics={analytics.caixinhaMetrics}
              isMultiMonth={analytics.isMultiMonth}
              selectedCaixinhaId={selectedCaixinhaId}
              onSelectCaixinha={setSelectedCaixinhaId}
              onUpdateLimit={handleUpdateLimit}
            />

            <ChartsSection
              analytics={analytics}
              caixinhas={caixinhas}
              selectedMonth={selectedMonth}
            />

            <TransactionsTable
              transactions={analytics.filteredExpenses}
              caixinhas={caixinhas}
              onDeleteTransaction={handleDeleteTransaction}
            />
          </>
        )}
      </main>

      <ImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        caixinhas={caixinhas}
        onConfirmImport={handleConfirmImport}
      />

      {isLimitsOpen && (
        <LimitsModal
          isOpen={isLimitsOpen}
          onClose={() => setIsLimitsOpen(false)}
          caixinhas={caixinhas}
          onSaveCaixinhas={handleSaveCaixinhas}
        />
      )}
    </div>
  );
}

export default App;
