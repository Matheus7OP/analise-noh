import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Caixinha } from '../types';
import type { DashboardAnalytics } from '../utils/analytics';
import { formatBRL, formatBRLCompact } from '../utils/formatters';

interface ChartsSectionProps {
  analytics: DashboardAnalytics;
  caixinhas: Caixinha[];
  selectedMonth: string;
}

export function ChartsSection({
  analytics,
  caixinhas,
  selectedMonth,
}: ChartsSectionProps) {
  const [trendTab, setTrendTab] = useState<'monthly' | 'daily'>(
    selectedMonth === 'ALL' ? 'monthly' : 'daily'
  );

  // Sync tab sensibly when month switches
  const showDailyOption = selectedMonth !== 'ALL' && analytics.dailyPace.length > 0;
  const activeTrendTab = trendTab === 'daily' && !showDailyOption ? 'monthly' : trendTab;

  const comparisonData = analytics.caixinhaMetrics.map((m) => ({
    name: m.caixinha.name,
    Gasto: Number(m.referenceSpend.toFixed(2)),
    Meta: m.caixinha.limit,
    color: m.caixinha.color,
    status: m.status,
  }));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Chart 1: Gasto vs Meta por Caixinha */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-7">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {selectedMonth === 'ALL'
                ? 'Média Mensal vs Meta por Caixinha'
                : 'Gasto vs Meta por Caixinha'}
            </h3>
            <p className="text-xs text-slate-500">
              Comparativo direto entre o realizado e o limite planejado
            </p>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={comparisonData}
              margin={{ top: 8, right: 12, left: 0, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#475569' }}
                angle={-25}
                textAnchor="end"
                height={52}
                interval={0}
              />
              <YAxis
                tickFormatter={(v) => formatBRLCompact(Number(v))}
                tick={{ fontSize: 11, fill: '#64748b' }}
                width={65}
              />
              <Tooltip
                formatter={(value: unknown, name: unknown) => [
                  formatBRL(Number(value ?? 0)),
                  String(name ?? ''),
                ]}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '4px' }} />
              <Bar dataKey="Meta" fill="#cbd5e1" radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Bar dataKey="Gasto" radius={[4, 4, 0, 0]} maxBarSize={24}>
                {comparisonData.map((entry, idx) => (
                  <Cell
                    key={`cell-${idx}`}
                    fill={
                      entry.status === 'over'
                        ? '#f43f5e'
                        : entry.status === 'warning'
                          ? '#f59e0b'
                          : '#10b981'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Evolução Mensal OR Ritmo Diário */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {activeTrendTab === 'monthly'
                ? 'Evolução Mensal (Todas Caixinhas)'
                : 'Ritmo Diário vs Meta Ideal'}
            </h3>
            <p className="text-xs text-slate-500">
              {activeTrendTab === 'monthly'
                ? 'Gasto mensal total comparado à meta global'
                : 'Gasto acumulado no mês vs linha linear da meta'}
            </p>
          </div>

          {showDailyOption && (
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setTrendTab('daily')}
                className={`rounded-md px-2.5 py-1 transition ${
                  activeTrendTab === 'daily'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Ritmo Diário
              </button>
              <button
                type="button"
                onClick={() => setTrendTab('monthly')}
                className={`rounded-md px-2.5 py-1 transition ${
                  activeTrendTab === 'monthly'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Meses
              </button>
            </div>
          )}
        </div>

        <div className="h-72 w-full">
          {activeTrendTab === 'monthly' ? (
            analytics.monthlyEvolution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.monthlyEvolution}
                  margin={{ top: 10, right: 10, left: 0, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis
                    tickFormatter={(v) => formatBRLCompact(Number(v))}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    width={65}
                  />
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => [
                      formatBRL(Number(value ?? 0)),
                      caixinhas.find((c) => c.id === name)?.name ?? String(name ?? ''),
                    ]}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine
                    y={analytics.totalBudget}
                    stroke="#0f172a"
                    strokeDasharray="4 4"
                    label={{
                      value: `Meta ${formatBRLCompact(analytics.totalBudget)}`,
                      position: 'insideTopRight',
                      fontSize: 10,
                      fill: '#0f172a',
                    }}
                  />
                  {caixinhas.map((c) => (
                    <Bar
                      key={c.id}
                      dataKey={c.id}
                      stackId="a"
                      fill={c.color}
                      maxBarSize={42}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Importe CSVs para visualizar a evolução mensal.
              </div>
            )
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={analytics.dailyPace}
                margin={{ top: 10, right: 10, left: 0, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="paceGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} interval={2} />
                <YAxis
                  tickFormatter={(v) => formatBRLCompact(Number(v))}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  width={65}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatBRL(Number(value ?? 0)),
                    name === 'cumulative' ? 'Acumulado Real' : 'Ritmo Ideal',
                  ]}
                  labelFormatter={(l) => `Dia ${l}`}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="idealPace"
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  fill="none"
                  strokeWidth={1.5}
                />
                <Area
                  type="monotone"
                  dataKey="cumulative"
                  stroke="#10b981"
                  fill="url(#paceGrad)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Chart 3: Top Fontes de Gasto + Por Iniciador */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-7">
        <div className="mb-3">
          <h3 className="text-sm font-bold text-slate-900">
            Principais Fontes de Gasto (Agrupado)
          </h3>
          <p className="text-xs text-slate-500">
            Soma estabelecimentos/descrições repetidas no período selecionado
          </p>
        </div>

        {analytics.topSources.length > 0 ? (
          <div className="space-y-2.5">
            {analytics.topSources.slice(0, 7).map((s, idx) => (
              <div key={s.name + idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-nums text-[11px] font-semibold text-slate-400">
                      #{idx + 1}
                    </span>
                    <span className="truncate font-medium text-slate-800">
                      {s.name}
                    </span>
                    <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                      {s.count}x
                    </span>
                    <span className="hidden truncate text-[10px] text-slate-400 sm:inline">
                      {s.caixinhaNames.join(', ')}
                    </span>
                  </div>
                  <div className="shrink-0 font-mono-nums font-semibold text-slate-900">
                    {formatBRL(s.total)}{' '}
                    <span className="text-[11px] font-normal text-slate-400">
                      ({s.percent.toFixed(1)}%)
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-800"
                    style={{ width: `${Math.min(s.percent, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center text-xs text-slate-400">
            Nenhum gasto encontrado para os filtros selecionados.
          </div>
        )}
      </div>

      {/* Initiator Breakdown */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5">
        <div className="mb-3">
          <h3 className="text-sm font-bold text-slate-900">
            Divisão por Iniciador
          </h3>
          <p className="text-xs text-slate-500">
            Quem realizou os pagamentos no período
          </p>
        </div>

        {analytics.initiatorBreakdown.length > 0 ? (
          <div className="space-y-4">
            {analytics.initiatorBreakdown.map((item, idx) => {
              const colors = ['bg-emerald-500', 'bg-indigo-500', 'bg-amber-500', 'bg-rose-500'];
              const barColor = colors[idx % colors.length];
              return (
                <div key={item.initiator} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800">
                        {item.initiator}
                      </span>
                      <span className="text-xs text-slate-400">
                        {item.count} {item.count === 1 ? 'lançamento' : 'lançamentos'}
                      </span>
                    </div>
                    <div className="font-mono-nums font-bold text-slate-900">
                      {formatBRL(item.total)}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        ({item.percent.toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${Math.min(item.percent, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-10 text-center text-xs text-slate-400">
            Sem dados de iniciador no período.
          </div>
        )}
      </div>
    </div>
  );
}
