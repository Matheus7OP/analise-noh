import { ArrowUpDown, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Caixinha, Transaction } from '../types';
import { formatBRL, formatDateBR, normalizeText } from '../utils/formatters';

interface TransactionsTableProps {
  transactions: Transaction[];
  caixinhas: Caixinha[];
  onDeleteTransaction: (id: string) => void;
}

type SortField = 'date' | 'amount';
type SortDir = 'asc' | 'desc';

export function TransactionsTable({
  transactions,
  caixinhas,
  onDeleteTransaction,
}: TransactionsTableProps) {
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const caixinhaMap = useMemo(
    () => new Map(caixinhas.map((c) => [c.id, c])),
    [caixinhas]
  );

  const filtered = useMemo(() => {
    const q = normalizeText(search);
    const list = q
      ? transactions.filter(
          (t) =>
            normalizeText(t.description).includes(q) ||
            normalizeText(t.initiator).includes(q) ||
            normalizeText(t.method).includes(q) ||
            normalizeText(caixinhaMap.get(t.caixinhaId)?.name ?? '').includes(q)
        )
      : transactions;

    return [...list].sort((a, b) => {
      if (sortField === 'date') {
        const cmp = a.date.localeCompare(b.date);
        return sortDir === 'asc' ? cmp : -cmp;
      }
      const cmp = a.absAmount - b.absAmount;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [transactions, search, sortField, sortDir, caixinhaMap]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const totalFiltered = filtered.reduce((acc, t) => acc + t.absAmount, 0);

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Itens Discriminados do Período
          </h2>
          <p className="text-xs text-slate-500">
            {filtered.length} {filtered.length === 1 ? 'lançamento' : 'lançamentos'} · Total:{' '}
            <strong className="font-mono-nums text-slate-800">
              {formatBRL(totalFiltered)}
            </strong>
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar descrição, iniciador, método..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            <tr>
              <th className="px-5 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('date')}
                  className="inline-flex items-center gap-1 hover:text-slate-800"
                >
                  Data
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3">Caixinha</th>
              <th className="px-4 py-3">Descrição</th>
              <th className="px-4 py-3">Iniciador</th>
              <th className="px-4 py-3">Método</th>
              <th className="px-5 py-3 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('amount')}
                  className="inline-flex items-center gap-1 hover:text-slate-800"
                >
                  Valor
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="w-10 px-3 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-xs text-slate-400">
                  Nenhum item encontrado para os filtros atuais.
                </td>
              </tr>
            ) : (
              filtered.map((t) => {
                const caixinha = caixinhaMap.get(t.caixinhaId);
                return (
                  <tr key={t.id} className="group hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-5 py-3 font-mono-nums text-xs text-slate-600">
                      {formatDateBR(t.date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: caixinha?.color ?? '#64748b' }}
                        />
                        {caixinha?.name ?? t.caixinhaId}
                      </span>
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-xs font-medium text-slate-900">
                      {t.description}
                      {t.isInternalTransfer && (
                        <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                          Noh interno
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                      {t.initiator}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                      {t.method}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-mono-nums text-xs font-semibold text-rose-600">
                      -{formatBRL(t.absAmount)}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteTransaction(t.id)}
                        title="Excluir lançamento"
                        className="rounded p-1 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
