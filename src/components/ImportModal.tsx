import { AlertCircle, CheckCircle2, FileSpreadsheet, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { SAMPLE_MERCADO_CSV } from '../constants/defaultCaixinhas';
import type { Caixinha, ImportFilePreview } from '../types';
import { detectCaixinhaFromFilename, parseNohCsv } from '../utils/csvParser';
import { formatBRL, formatMonthShort } from '../utils/formatters';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  caixinhas: Caixinha[];
  onConfirmImport: (previews: ImportFilePreview[]) => void;
}

export function ImportModal({
  isOpen,
  onClose,
  caixinhas,
  onConfirmImport,
}: ImportModalProps) {
  const [previews, setPreviews] = useState<ImportFilePreview[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const buildPreview = (fileName: string, content: string, forcedCaixinhaId?: string): ImportFilePreview => {
    const { rows, error } = parseNohCsv(content);
    const detected =
      forcedCaixinhaId ??
      detectCaixinhaFromFilename(fileName, caixinhas) ??
      caixinhas[0]?.id ??
      '';

    const realExpenses = rows.filter((r) => r.type === 'Saída' && !r.isInternalTransfer);
    const internalTransfers = rows.filter((r) => r.isInternalTransfer);
    const entradas = rows.filter((r) => r.type === 'Entrada' && !r.isInternalTransfer);
    const monthKeys = Array.from(new Set(rows.map((r) => r.monthKey))).sort();

    return {
      id: `${fileName}-${crypto.randomUUID().slice(0, 6)}`,
      fileName,
      selectedCaixinhaId: detected,
      rows,
      monthKeys,
      realExpenseTotal: realExpenses.reduce((acc, r) => acc + r.absAmount, 0),
      realExpenseCount: realExpenses.length,
      internalTransferCount: internalTransfers.length,
      entradaCount: entradas.length,
      error,
    };
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const next: ImportFilePreview[] = [];
    for (const file of Array.from(fileList)) {
      const content = await file.text();
      next.push(buildPreview(file.name, content));
    }
    setPreviews((prev) => [...prev, ...next]);
  };

  const handleLoadSample = () => {
    const mercadoId =
      caixinhas.find((c) => c.id === 'mercado')?.id ?? caixinhas[0]?.id ?? '';
    const samplePreview = buildPreview(
      'Noh_extrato_01112026_30112026.csv',
      SAMPLE_MERCADO_CSV,
      mercadoId
    );
    setPreviews((prev) => [...prev, samplePreview]);
  };

  const updateCaixinha = (previewId: string, caixinhaId: string) => {
    setPreviews((prev) =>
      prev.map((p) => (p.id === previewId ? { ...p, selectedCaixinhaId: caixinhaId } : p))
    );
  };

  const removePreview = (previewId: string) => {
    setPreviews((prev) => prev.filter((p) => p.id !== previewId));
  };

  const validPreviews = previews.filter((p) => !p.error && p.rows.length > 0 && p.selectedCaixinhaId);

  const handleConfirm = () => {
    if (validPreviews.length === 0) return;
    onConfirmImport(validPreviews);
    setPreviews([]);
    onClose();
  };

  const handleClose = () => {
    setPreviews([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Importar Extratos CSV do Noh
            </h2>
            <p className="text-xs text-slate-500">
              Arraste um ou mais CSVs e associe cada arquivo à sua caixinha. Duplicatas são ignoradas automaticamente.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void handleFiles(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${
              isDragging
                ? 'border-emerald-500 bg-emerald-50/60'
                : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-xs">
              <Upload className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-800">
              Clique para selecionar ou arraste os arquivos CSV aqui
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Dica: se o arquivo tiver o nome da caixinha (ex: <code className="rounded bg-slate-200/70 px-1">mercado_nov.csv</code>), ela é selecionada automaticamente.
            </p>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Testar com CSV de exemplo (Mercado - Nov/2026)
            </button>
          </div>

          {/* Previews */}
          {previews.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Arquivos prontos para importar ({previews.length})
              </h3>
              {previews.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileSpreadsheet className="h-5 w-5 shrink-0 text-emerald-600" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {p.fileName}
                        </p>
                        {p.error ? (
                          <p className="flex items-center gap-1 text-xs text-rose-600">
                            <AlertCircle className="h-3.5 w-3.5" />
                            {p.error}
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500">
                            {p.monthKeys.map(formatMonthShort).join(', ')} ·{' '}
                            <strong className="text-slate-700">
                              {p.realExpenseCount} gastos ({formatBRL(p.realExpenseTotal)})
                            </strong>
                            {p.internalTransferCount > 0 &&
                              ` · ${p.internalTransferCount} mov. Noh`}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {!p.error && (
                        <select
                          value={p.selectedCaixinhaId}
                          onChange={(e) => updateCaixinha(p.id, e.target.value)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
                        >
                          {caixinhas.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={() => removePreview(p.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Remover arquivo"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          <span className="text-xs text-slate-500">
            Dados salvos 100% localmente no seu navegador
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={validPreviews.length === 0}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCircle2 className="h-4 w-4" />
              Importar {validPreviews.length > 0 ? `(${validPreviews.length})` : ''}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
