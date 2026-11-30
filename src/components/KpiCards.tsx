import {
  AlertTriangle,
  ArrowDownRight,
  CheckCircle2,
  Repeat,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { DashboardAnalytics } from '../utils/analytics';
import { formatBRL } from '../utils/formatters';

interface KpiCardsProps {
  analytics: DashboardAnalytics;
  selectedMonth: string;
  includeInternalTransfers: boolean;
}

export function KpiCards({
  analytics,
  selectedMonth,
  includeInternalTransfers,
}: KpiCardsProps) {
  const isAllMonths = selectedMonth === 'ALL';
  const referenceSpend = isAllMonths ? analytics.monthlyAverageSpend : analytics.totalPeriodSpend;
  const budget = analytics.totalBudget;
  const diff = budget - referenceSpend;
  const pct = budget > 0 ? (referenceSpend / budget) * 100 : 0;
  const isOver = diff < 0;

  const activeCaixinhasWithSpend = analytics.caixinhaMetrics.filter((m) => m.txCount > 0);
  const overLimitCount = analytics.caixinhaMetrics.filter((m) => m.status === 'over').length;
  const warningCount = analytics.caixinhaMetrics.filter((m) => m.status === 'warning').length;

  const topSource = analytics.topSources[0] ?? null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* Card 1: Total / Monthly Avg vs Meta */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            {isAllMonths ? 'Média Mensal Total' : 'Gasto Total no Mês'}
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Wallet className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="font-mono-nums text-2xl font-bold text-slate-900">
            {formatBRL(referenceSpend)}
          </span>
          <span className="text-xs font-medium text-slate-400">
            / {formatBRL(budget)}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
              isOver
                ? 'bg-rose-50 text-rose-700'
                : pct >= 80
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {isOver ? (
              <>Excedeu {formatBRL(Math.abs(diff))}</>
            ) : (
              <>Disponível {formatBRL(diff)}</>
            )}
          </span>
          <span className="font-mono-nums font-medium text-slate-500">
            {pct.toFixed(1)}% da meta
          </span>
        </div>

        {isAllMonths && analytics.activeMonthsCount > 1 && (
          <p className="mt-2 text-[11px] text-slate-400">
            Total acumulado: {formatBRL(analytics.totalPeriodSpend)} em{' '}
            {analytics.activeMonthsCount} meses
          </p>
        )}
      </div>

      {/* Card 2: Saúde das Caixinhas */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Saúde das Caixinhas
          </span>
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              overLimitCount > 0
                ? 'bg-rose-50 text-rose-600'
                : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            {overLimitCount > 0 ? (
              <AlertTriangle className="h-4 w-4" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
          </div>
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="font-mono-nums text-2xl font-bold text-slate-900">
            {overLimitCount === 0 ? 'Tudo no verde' : `${overLimitCount} acima`}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
            {activeCaixinhasWithSpend.length} com lançamentos
          </span>
          {warningCount > 0 && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
              {warningCount} em alerta (≥80%)
            </span>
          )}
        </div>
        <p className="mt-2 text-[11px] text-slate-400">
          {analytics.filteredExpenses.length} transações contabilizadas
        </p>
      </div>

      {/* Card 3: Principal Fonte de Gasto */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Maior Fonte de Gasto
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>

        {topSource ? (
          <>
            <div className="mt-3 truncate text-lg font-bold text-slate-900" title={topSource.name}>
              {topSource.name}
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono-nums text-lg font-semibold text-indigo-600">
                {formatBRL(topSource.total)}
              </span>
              <span className="text-xs text-slate-500">
                ({topSource.count}x · {topSource.percent.toFixed(1)}%)
              </span>
            </div>
            {analytics.largestExpense && (
              <p className="mt-2 truncate text-[11px] text-slate-400">
                Maior item único: {analytics.largestExpense.description} (
                {formatBRL(analytics.largestExpense.absAmount)})
              </p>
            )}
          </>
        ) : (
          <p className="mt-4 text-sm text-slate-400">Sem gastos no período</p>
        )}
      </div>

      {/* Card 4: Movimentações Noh & Entradas */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Movimentações Noh
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <Repeat className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="font-mono-nums text-2xl font-bold text-slate-900">
            {analytics.internalTransfersInPeriod.length}
          </span>
          <span className="text-xs font-medium text-slate-500">
            {includeInternalTransfers ? 'incluídas' : 'ignoradas'}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
          <ArrowDownRight className="h-3.5 w-3.5 text-emerald-500" />
          <span>
            Entradas no período:{' '}
            <strong className="font-mono-nums text-slate-800">
              {formatBRL(analytics.totalEntradas)}
            </strong>
          </span>
        </div>
        <p className="mt-2 text-[11px] text-slate-400">
          {includeInternalTransfers
            ? 'Saldo movido está somado nos gastos'
            : 'Saldo movido/adicionado excluído por padrão'}
        </p>
      </div>
    </div>
  );
}
