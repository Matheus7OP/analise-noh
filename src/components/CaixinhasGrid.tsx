import { Check, Pencil, X } from 'lucide-react';
import { useState } from 'react';
import type { CaixinhaMetric } from '../utils/analytics';
import { formatBRL } from '../utils/formatters';

interface CaixinhasGridProps {
  metrics: CaixinhaMetric[];
  selectedMonth: string;
  selectedCaixinhaId: string;
  onSelectCaixinha: (id: string) => void;
  onUpdateLimit: (id: string, newLimit: number) => void;
}

export function CaixinhasGrid({
  metrics,
  selectedMonth,
  selectedCaixinhaId,
  onSelectCaixinha,
  onUpdateLimit,
}: CaixinhasGridProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLimit, setDraftLimit] = useState<string>('');

  const isAllMonths = selectedMonth === 'ALL';

  const startEdit = (e: React.MouseEvent, id: string, currentLimit: number) => {
    e.stopPropagation();
    setEditingId(id);
    setDraftLimit(String(currentLimit));
  };

  const commitEdit = (e: React.MouseEvent | React.FormEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    const parsed = Number.parseFloat(draftLimit.replace(',', '.'));
    if (Number.isFinite(parsed) && parsed >= 0) {
      onUpdateLimit(id, parsed);
    }
    setEditingId(null);
  };

  const cancelEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
  };

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Caixinhas vs Metas Mensais
          </h2>
          <p className="text-xs text-slate-500">
            {isAllMonths
              ? 'Comparando a média mensal de cada caixinha com seu limite. Clique em uma caixinha para filtrar.'
              : 'Comparando o gasto do mês selecionado com o limite. Clique em uma caixinha para filtrar.'}
          </p>
        </div>
        {selectedCaixinhaId !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectCaixinha('ALL')}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Mostrar todas as caixinhas
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m) => {
          const isSelected = selectedCaixinhaId === m.caixinha.id;
          const isEditing = editingId === m.caixinha.id;
          const clampedPct = Math.min(m.percentUsed, 100);

          const barColor =
            m.status === 'over'
              ? 'bg-rose-500'
              : m.status === 'warning'
                ? 'bg-amber-500'
                : 'bg-emerald-500';

          const badgeClasses =
            m.status === 'over'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : m.status === 'warning'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200';

          return (
            <div
              key={m.caixinha.id}
              onClick={() =>
                onSelectCaixinha(isSelected ? 'ALL' : m.caixinha.id)
              }
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCaixinha(isSelected ? 'ALL' : m.caixinha.id);
                }
              }}
              className={`group cursor-pointer rounded-2xl border bg-white p-4 text-left transition-all ${
                isSelected
                  ? 'border-slate-900 ring-2 ring-slate-900/10 shadow-sm'
                  : 'border-slate-200/80 hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: m.caixinha.color }}
                  />
                  <h3 className="truncate font-semibold text-slate-900">
                    {m.caixinha.name}
                  </h3>
                  {m.txCount > 0 && (
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                      {m.txCount} {m.txCount === 1 ? 'item' : 'itens'}
                    </span>
                  )}
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={(e) => startEdit(e, m.caixinha.id, m.caixinha.limit)}
                    title="Editar limite da meta"
                    className="rounded-md p-1 text-slate-400 opacity-70 transition hover:bg-slate-100 hover:text-slate-700 group-hover:opacity-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Values & Inline Limit Editor */}
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <div>
                  <span className="font-mono-nums text-xl font-bold text-slate-900">
                    {formatBRL(m.referenceSpend)}
                  </span>
                  {isAllMonths && m.monthsWithData > 1 && (
                    <span className="ml-1.5 text-[11px] text-slate-400">
                      /mês ({m.monthsWithData}m)
                    </span>
                  )}
                </div>

                {isEditing ? (
                  <form
                    onSubmit={(e) => commitEdit(e, m.caixinha.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1"
                  >
                    <span className="text-xs text-slate-400">R$</span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      autoFocus
                      value={draftLimit}
                      onChange={(e) => setDraftLimit(e.target.value)}
                      className="w-20 rounded-md border border-slate-300 px-1.5 py-0.5 font-mono-nums text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded bg-emerald-600 p-1 text-white hover:bg-emerald-700"
                      title="Salvar"
                    >
                      <Check className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="rounded bg-slate-200 p-1 text-slate-600 hover:bg-slate-300"
                      title="Cancelar"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </form>
                ) : (
                  <span className="font-mono-nums text-xs font-medium text-slate-500">
                    Meta: {formatBRL(m.caixinha.limit)}
                  </span>
                )}
              </div>

              {/* Progress Bar */}
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${clampedPct}%` }}
                />
              </div>

              {/* Footer: Distance to Goal & Top Source */}
              <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                <span
                  className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-medium ${badgeClasses}`}
                >
                  {m.diffToLimit >= 0
                    ? `Resta ${formatBRL(m.diffToLimit)}`
                    : `Excedeu ${formatBRL(Math.abs(m.diffToLimit))}`}
                </span>
                <span className="font-mono-nums font-semibold text-slate-600">
                  {m.percentUsed.toFixed(0)}%
                </span>
              </div>

              <div className="mt-2 min-h-[16px] truncate text-[11px] text-slate-400">
                {m.topSource ? (
                  <>
                    Principal: <span className="text-slate-600">{m.topSource.name}</span> (
                    {formatBRL(m.topSource.total)})
                  </>
                ) : (
                  'Sem lançamentos importados'
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
