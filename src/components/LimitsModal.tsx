import { Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_CAIXINHAS, PALETTE_COLORS } from '../constants/defaultCaixinhas';
import type { Caixinha } from '../types';
import { formatBRL } from '../utils/formatters';

interface LimitsModalProps {
  isOpen: boolean;
  onClose: () => void;
  caixinhas: Caixinha[];
  onSaveCaixinhas: (next: Caixinha[]) => void;
}

export function LimitsModal({
  isOpen,
  onClose,
  caixinhas,
  onSaveCaixinhas,
}: LimitsModalProps) {
  const [draft, setDraft] = useState<Caixinha[]>(caixinhas);
  const [newName, setNewName] = useState('');
  const [newLimit, setNewLimit] = useState('300');

  if (!isOpen) return null;

  const totalBudget = draft.reduce((acc, c) => acc + (Number(c.limit) || 0), 0);

  const updateField = (id: string, patch: Partial<Caixinha>) => {
    setDraft((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const limitVal = Math.max(0, Number.parseFloat(newLimit.replace(',', '.')) || 0);
    const id = `${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomUUID().slice(0, 4)}`;
    const color = PALETTE_COLORS[draft.length % PALETTE_COLORS.length];
    setDraft((prev) => [...prev, { id, name: trimmed, limit: limitVal, color }]);
    setNewName('');
    setNewLimit('300');
  };

  const handleDelete = (id: string) => {
    setDraft((prev) => prev.filter((c) => c.id !== id));
  };

  const handleReset = () => {
    setDraft(DEFAULT_CAIXINHAS);
  };

  const handleSave = () => {
    onSaveCaixinhas(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Configurar Caixinhas e Metas
            </h2>
            <p className="text-xs text-slate-500">
              Orçamento mensal total:{' '}
              <strong className="font-mono-nums text-slate-900">
                {formatBRL(totalBudget)}
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {draft.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/40 p-2.5"
            >
              <input
                type="color"
                value={c.color}
                onChange={(e) => updateField(c.id, { color: e.target.value })}
                className="h-7 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                title="Cor da caixinha"
              />
              <input
                type="text"
                value={c.name}
                onChange={(e) => updateField(c.id, { name: e.target.value })}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
              />
              <div className="flex items-center gap-1">
                <span className="text-xs text-slate-400">R$</span>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={c.limit}
                  onChange={(e) =>
                    updateField(c.id, {
                      limit: Math.max(0, Number.parseFloat(e.target.value) || 0),
                    })
                  }
                  className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono-nums text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => handleDelete(c.id)}
                disabled={draft.length <= 1}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                title="Remover caixinha"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}

          {/* Add new caixinha */}
          <form
            onSubmit={handleAdd}
            className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-slate-300 p-3"
          >
            <input
              type="text"
              placeholder="Nova caixinha (ex: Lazer)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="min-w-[160px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
            <div className="flex items-center gap-1">
              <span className="text-xs text-slate-400">Meta R$</span>
              <input
                type="number"
                min="0"
                step="10"
                value={newLimit}
                onChange={(e) => setNewLimit(e.target.value)}
                className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono-nums text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar
            </button>
          </form>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar padrão
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Salvar Alterações
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
