export interface Caixinha {
  id: string;
  name: string;
  limit: number;
  color: string;
}

export type TransactionType = 'Saída' | 'Entrada';

export interface Transaction {
  id: string;
  fingerprint: string;
  caixinhaId: string;
  /** ISO date YYYY-MM-DD */
  date: string;
  /** YYYY-MM */
  monthKey: string;
  day: number;
  initiator: string;
  method: string;
  description: string;
  /** Signed value (negative for Saída, positive for Entrada) */
  amount: number;
  /** Positive magnitude */
  absAmount: number;
  type: TransactionType;
  /** True when Método is "Noh" (e.g. Saldo movido / Saldo adicionado) */
  isInternalTransfer: boolean;
  sourceFile?: string;
}

export interface ParsedCsvRow {
  date: string;
  monthKey: string;
  day: number;
  initiator: string;
  method: string;
  description: string;
  amount: number;
  absAmount: number;
  type: TransactionType;
  isInternalTransfer: boolean;
}

export interface ImportFilePreview {
  id: string;
  fileName: string;
  selectedCaixinhaId: string;
  rows: ParsedCsvRow[];
  monthKeys: string[];
  realExpenseTotal: number;
  realExpenseCount: number;
  internalTransferCount: number;
  entradaCount: number;
  error?: string;
}

export interface AppSettings {
  includeInternalTransfers: boolean;
}
