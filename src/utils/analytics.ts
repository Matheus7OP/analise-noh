import type { Caixinha, Transaction } from '../types';
import { formatMonthShort, normalizeText } from './formatters';

export interface CaixinhaMetric {
  caixinha: Caixinha;
  periodTotal: number;
  monthlyAverage: number;
  monthsWithData: number;
  referenceSpend: number;
  diffToLimit: number;
  percentUsed: number;
  status: 'ok' | 'warning' | 'over';
  txCount: number;
  topSource: { name: string; total: number } | null;
}

export interface MonthlyEvolutionPoint {
  monthKey: string;
  label: string;
  total: number;
  budget: number;
  [caixinhaId: string]: string | number;
}

export interface SourceSummary {
  name: string;
  total: number;
  count: number;
  percent: number;
  caixinhaNames: string[];
}

export interface InitiatorSummary {
  initiator: string;
  total: number;
  count: number;
  percent: number;
}

export interface DailyPacePoint {
  day: number;
  label: string;
  cumulative: number;
  idealPace: number;
}

export interface DashboardAnalytics {
  availableMonths: string[];
  availableYears: string[];
  availableInitiators: string[];
  isMultiMonth: boolean;
  filteredExpenses: Transaction[];
  filteredEntradas: Transaction[];
  internalTransfersInPeriod: Transaction[];
  totalPeriodSpend: number;
  totalEntradas: number;
  totalBudget: number;
  activeMonthsCount: number;
  monthlyAverageSpend: number;
  caixinhaMetrics: CaixinhaMetric[];
  monthlyEvolution: MonthlyEvolutionPoint[];
  topSources: SourceSummary[];
  initiatorBreakdown: InitiatorSummary[];
  dailyPace: DailyPacePoint[];
  largestExpense: Transaction | null;
}

export function isMultiMonthPeriod(period: string, customMonths: string[] = []): boolean {
  if (period === 'ALL' || period.startsWith('YEAR:')) return true;
  if (period === 'CUSTOM') return customMonths.length !== 1;
  return false;
}

export function matchesPeriod(
  monthKey: string,
  period: string,
  customMonths: string[] = []
): boolean {
  if (period === 'ALL') return true;
  if (period.startsWith('YEAR:')) {
    const year = period.slice(5);
    return monthKey.startsWith(`${year}-`);
  }
  if (period === 'CUSTOM') {
    return customMonths.includes(monthKey);
  }
  return monthKey === period;
}

export function computeDashboardAnalytics(params: {
  transactions: Transaction[];
  caixinhas: Caixinha[];
  selectedMonth: string; // 'ALL' | 'YEAR:YYYY' | 'YYYY-MM' | 'CUSTOM'
  customMonths?: string[];
  selectedCaixinhaId: string; // 'ALL' or caixinha.id
  selectedInitiator: string; // 'ALL' or initiator
  includeInternalTransfers: boolean;
}): DashboardAnalytics {
  const {
    transactions,
    caixinhas,
    selectedMonth,
    customMonths = [],
    selectedCaixinhaId,
    selectedInitiator,
    includeInternalTransfers,
  } = params;

  const isMultiMonth = isMultiMonthPeriod(selectedMonth, customMonths);
  const caixinhaMap = new Map(caixinhas.map((c) => [c.id, c]));

  const availableMonths = Array.from(new Set(transactions.map((t) => t.monthKey))).sort((a, b) =>
    b.localeCompare(a)
  );
  const availableYears = Array.from(
    new Set(availableMonths.map((mk) => mk.slice(0, 4)))
  ).sort((a, b) => b.localeCompare(a));
  const availableInitiators = Array.from(new Set(transactions.map((t) => t.initiator))).sort();

  const matchesScope = (t: Transaction, ignoreCaixinha = false, ignoreMonth = false) => {
    if (!ignoreMonth && !matchesPeriod(t.monthKey, selectedMonth, customMonths)) return false;
    if (!ignoreCaixinha && selectedCaixinhaId !== 'ALL' && t.caixinhaId !== selectedCaixinhaId)
      return false;
    if (selectedInitiator !== 'ALL' && t.initiator !== selectedInitiator) return false;
    return true;
  };

  const scopedAll = transactions.filter((t) => matchesScope(t));
  const internalTransfersInPeriod = scopedAll.filter((t) => t.isInternalTransfer);

  const isCountableExpense = (t: Transaction) =>
    t.type === 'Saída' && (includeInternalTransfers || !t.isInternalTransfer);

  const filteredExpenses = scopedAll.filter(isCountableExpense);
  const filteredEntradas = scopedAll.filter(
    (t) => t.type === 'Entrada' && (includeInternalTransfers || !t.isInternalTransfer)
  );

  const totalPeriodSpend = filteredExpenses.reduce((acc, t) => acc + t.absAmount, 0);
  const totalEntradas = filteredEntradas.reduce((acc, t) => acc + t.absAmount, 0);

  const activeMonthsSet = new Set(filteredExpenses.map((t) => t.monthKey));
  const activeMonthsCount = isMultiMonth ? Math.max(activeMonthsSet.size, 1) : 1;
  const monthlyAverageSpend = totalPeriodSpend / activeMonthsCount;

  const relevantCaixinhas =
    selectedCaixinhaId === 'ALL'
      ? caixinhas
      : caixinhas.filter((c) => c.id === selectedCaixinhaId);

  const totalBudget = relevantCaixinhas.reduce((acc, c) => acc + c.limit, 0);

  // Per-caixinha metrics (filtered by selectedMonth & selectedInitiator, across all caixinhas)
  const expensesForCaixinhaCards = transactions.filter(
    (t) => matchesScope(t, true, false) && isCountableExpense(t)
  );

  const caixinhaMetrics: CaixinhaMetric[] = caixinhas.map((caixinha) => {
    const txs = expensesForCaixinhaCards.filter((t) => t.caixinhaId === caixinha.id);
    const periodTotal = txs.reduce((acc, t) => acc + t.absAmount, 0);
    const monthsWithData = new Set(txs.map((t) => t.monthKey)).size;
    const divisor = isMultiMonth ? Math.max(monthsWithData, 1) : 1;
    const monthlyAverage = periodTotal / divisor;
    const referenceSpend = isMultiMonth ? monthlyAverage : periodTotal;
    const diffToLimit = caixinha.limit - referenceSpend;
    const percentUsed = caixinha.limit > 0 ? (referenceSpend / caixinha.limit) * 100 : 0;

    let status: 'ok' | 'warning' | 'over' = 'ok';
    if (percentUsed > 100) status = 'over';
    else if (percentUsed >= 80) status = 'warning';

    // Top source inside this caixinha
    const sourceMap = new Map<string, { name: string; total: number }>();
    for (const t of txs) {
      const key = normalizeText(t.description);
      const prev = sourceMap.get(key);
      if (prev) {
        prev.total += t.absAmount;
      } else {
        sourceMap.set(key, { name: t.description, total: t.absAmount });
      }
    }
    const topSource =
      Array.from(sourceMap.values()).sort((a, b) => b.total - a.total)[0] ?? null;

    return {
      caixinha,
      periodTotal,
      monthlyAverage,
      monthsWithData,
      referenceSpend,
      diffToLimit,
      percentUsed,
      status,
      txCount: txs.length,
      topSource,
    };
  });

  // Monthly evolution (if a specific year or custom months are selected, filter evolution to match)
  const allMonthKeysAsc = [...availableMonths]
    .filter(
      (mk) =>
        (!selectedMonth.startsWith('YEAR:') && selectedMonth !== 'CUSTOM') ||
        matchesPeriod(mk, selectedMonth, customMonths)
    )
    .sort((a, b) => a.localeCompare(b));
  const expensesForEvolution = transactions.filter(
    (t) => matchesScope(t, false, true) && isCountableExpense(t)
  );
  const monthlyEvolution: MonthlyEvolutionPoint[] = allMonthKeysAsc.map((mk) => {
    const monthTxs = expensesForEvolution.filter((t) => t.monthKey === mk);
    const point: MonthlyEvolutionPoint = {
      monthKey: mk,
      label: formatMonthShort(mk),
      total: monthTxs.reduce((acc, t) => acc + t.absAmount, 0),
      budget: totalBudget,
    };
    for (const c of caixinhas) {
      point[c.id] = monthTxs
        .filter((t) => t.caixinhaId === c.id)
        .reduce((acc, t) => acc + t.absAmount, 0);
    }
    return point;
  });

  // Top spending sources (grouped by normalized description)
  const sourcesAgg = new Map<
    string,
    { name: string; total: number; count: number; caixinhaIds: Set<string> }
  >();
  for (const t of filteredExpenses) {
    const key = normalizeText(t.description);
    const existing = sourcesAgg.get(key);
    if (existing) {
      existing.total += t.absAmount;
      existing.count += 1;
      existing.caixinhaIds.add(t.caixinhaId);
    } else {
      sourcesAgg.set(key, {
        name: t.description,
        total: t.absAmount,
        count: 1,
        caixinhaIds: new Set([t.caixinhaId]),
      });
    }
  }
  const topSources: SourceSummary[] = Array.from(sourcesAgg.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 12)
    .map((s) => ({
      name: s.name,
      total: s.total,
      count: s.count,
      percent: totalPeriodSpend > 0 ? (s.total / totalPeriodSpend) * 100 : 0,
      caixinhaNames: Array.from(s.caixinhaIds).map(
        (id) => caixinhaMap.get(id)?.name ?? id
      ),
    }));

  // Initiator breakdown
  const initAgg = new Map<string, { total: number; count: number }>();
  for (const t of filteredExpenses) {
    const prev = initAgg.get(t.initiator) ?? { total: 0, count: 0 };
    prev.total += t.absAmount;
    prev.count += 1;
    initAgg.set(t.initiator, prev);
  }
  const initiatorBreakdown: InitiatorSummary[] = Array.from(initAgg.entries())
    .map(([initiator, data]) => ({
      initiator,
      total: data.total,
      count: data.count,
      percent: totalPeriodSpend > 0 ? (data.total / totalPeriodSpend) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);

  // Daily cumulative pace (meaningful when a single month is selected)
  const dailyPace: DailyPacePoint[] = [];
  if (!isMultiMonth) {
    const [yr, mo] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(yr, mo, 0).getDate();
    const byDay = new Map<number, number>();
    for (const t of filteredExpenses) {
      byDay.set(t.day, (byDay.get(t.day) ?? 0) + t.absAmount);
    }
    let running = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      running += byDay.get(d) ?? 0;
      dailyPace.push({
        day: d,
        label: String(d).padStart(2, '0'),
        cumulative: Math.round(running * 100) / 100,
        idealPace: Math.round(((totalBudget * d) / daysInMonth) * 100) / 100,
      });
    }
  }

  const largestExpense =
    [...filteredExpenses].sort((a, b) => b.absAmount - a.absAmount)[0] ?? null;

  return {
    availableMonths,
    availableYears,
    availableInitiators,
    isMultiMonth,
    filteredExpenses,
    filteredEntradas,
    internalTransfersInPeriod,
    totalPeriodSpend,
    totalEntradas,
    totalBudget,
    activeMonthsCount,
    monthlyAverageSpend,
    caixinhaMetrics,
    monthlyEvolution,
    topSources,
    initiatorBreakdown,
    dailyPace,
    largestExpense,
  };
}
