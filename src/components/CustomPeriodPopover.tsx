import { Check, Sliders, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

const MONTHS = [
  { num: '01', label: 'Jan' },
  { num: '02', label: 'Fev' },
  { num: '03', label: 'Mar' },
  { num: '04', label: 'Abr' },
  { num: '05', label: 'Mai' },
  { num: '06', label: 'Jun' },
  { num: '07', label: 'Jul' },
  { num: '08', label: 'Ago' },
  { num: '09', label: 'Set' },
  { num: '10', label: 'Out' },
  { num: '11', label: 'Nov' },
  { num: '12', label: 'Dez' },
];

interface CustomPeriodPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  availableYears: string[];
  availableMonths: string[];
  customYear: string;
  customMonths: string[];
  onChangeYear: (year: string) => void;
  onChangeMonths: (months: string[]) => void;
}

export function CustomPeriodPopover({
  isOpen,
  onClose,
  availableYears,
  availableMonths,
  customYear,
  customMonths,
  onChangeYear,
  onChangeMonths,
}: CustomPeriodPopoverProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const availableSet = new Set(availableMonths);
  const selectedSet = new Set(customMonths);
  const yearOptions = availableYears.length > 0 ? availableYears : [customYear];

  const toggleMonth = (monthNum: string) => {
    const key = `${customYear}-${monthNum}`;
    if (selectedSet.has(key)) {
      onChangeMonths(customMonths.filter((m) => m !== key));
    } else {
      onChangeMonths([...customMonths, key].sort());
    }
  };

  const selectAllInYear = () => {
    onChangeMonths(MONTHS.map((m) => `${customYear}-${m.num}`));
  };

  const selectWithDataInYear = () => {
    const withData = MONTHS.map((m) => `${customYear}-${m.num}`).filter((k) =>
      availableSet.has(k)
    );
    onChangeMonths(withData);
  };

  const clearYear = () => {
    onChangeMonths([]);
  };

  return (
    <div
      ref={containerRef}
      className="absolute top-full left-0 z-40 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
          <Sliders className="h-3.5 w-3.5 text-slate-600" />
          Período Personalizado
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Year selector */}
      <div className="mt-3">
        <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          Ano
        </span>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {yearOptions.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => onChangeYear(yr)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                yr === customYear
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {yr}
            </button>
          ))}
        </div>
      </div>

      {/* Months grid */}
      <div className="mt-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            Meses inclusos
          </span>
          <div className="flex items-center gap-2 text-[11px] font-medium">
            <button
              type="button"
              onClick={selectWithDataInYear}
              className="text-emerald-600 hover:underline"
            >
              Com dados
            </button>
            <button
              type="button"
              onClick={selectAllInYear}
              className="text-slate-600 hover:underline"
            >
              Todos
            </button>
            <button
              type="button"
              onClick={clearYear}
              className="text-slate-400 hover:text-slate-600 hover:underline"
            >
              Limpar
            </button>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {MONTHS.map((m) => {
            const key = `${customYear}-${m.num}`;
            const isSelected = selectedSet.has(key);
            const hasData = availableSet.has(key);
            return (
              <button
                key={m.num}
                type="button"
                onClick={() => toggleMonth(m.num)}
                title={
                  hasData
                    ? `${m.label}/${customYear} (possui lançamentos)`
                    : `${m.label}/${customYear} (sem lançamentos)`
                }
                className={`relative flex items-center justify-center rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : hasData
                      ? 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      : 'border-slate-100 bg-slate-50/70 text-slate-400 hover:border-slate-200'
                }`}
              >
                {m.label}
                {hasData && (
                  <span
                    className={`ml-1 h-1.5 w-1.5 rounded-full ${
                      isSelected ? 'bg-emerald-400' : 'bg-emerald-500'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[10px] text-slate-400">
          Ponto verde indica meses com lançamentos importados.
        </p>
      </div>

      <div className="mt-3 flex justify-end border-t border-slate-100 pt-2.5">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Check className="h-3.5 w-3.5" />
          Concluir
        </button>
      </div>
    </div>
  );
}
