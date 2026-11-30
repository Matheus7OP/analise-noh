import type { Caixinha, ParsedCsvRow, Transaction, TransactionType } from '../types';
import { normalizeText } from './formatters';

/**
 * Parses a single CSV line handling RFC 4180 quotes.
 */
function parseCsvLine(line: string, delimiter = ','): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

/**
 * Parses Brazilian currency strings such as "-R$ 112,00", "-R$\u00A01.000,00", "R$ 61,00".
 */
export function parseBRLAmount(raw: string): number {
  const cleaned = raw
    .replace(/[\u00A0\s]/g, '')
    .replace(/R\$/gi, '')
    .replace(/\./g, '')
    .replace(',', '.');

  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) ? value : NaN;
}

/**
 * Parses DD/MM/YYYY into { date: 'YYYY-MM-DD', monthKey: 'YYYY-MM', day: number }.
 */
export function parseBRDate(raw: string): { date: string; monthKey: string; day: number } | null {
  const match = raw.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  const day = Number.parseInt(dd, 10);
  const month = Number.parseInt(mm, 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return {
    date: `${yyyy}-${mm}-${dd}`,
    monthKey: `${yyyy}-${mm}`,
    day,
  };
}

export function parseNohCsv(content: string): { rows: ParsedCsvRow[]; error?: string } {
  const stripped = content.replace(/^\uFEFF/, '');
  const lines = stripped
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return { rows: [], error: 'Arquivo vazio ou sem linhas de transações.' };
  }

  // Support comma or semicolon delimiter
  const headerLine = lines[0];
  const delimiter = headerLine.includes(';') && !headerLine.includes(',') ? ';' : ',';
  const headers = parseCsvLine(headerLine, delimiter).map((h) => normalizeText(h));

  const idxData = headers.findIndex((h) => h === 'data');
  const idxIniciador = headers.findIndex((h) => h === 'iniciador');
  const idxMetodo = headers.findIndex((h) => h === 'metodo');
  const idxDescricao = headers.findIndex((h) => h === 'descricao');
  const idxValor = headers.findIndex((h) => h === 'valor');
  const idxTipo = headers.findIndex((h) => h === 'tipo');

  if (idxData === -1 || idxValor === -1 || idxDescricao === -1) {
    return {
      rows: [],
      error: 'Cabeçalho inválido. Esperado: Data, Iniciador, Método, Descrição, Valor, Tipo.',
    };
  }

  const rows: ParsedCsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i], delimiter);
    if (cols.length < 4) continue;

    const parsedDate = parseBRDate(cols[idxData] ?? '');
    if (!parsedDate) continue;

    const amount = parseBRLAmount(cols[idxValor] ?? '');
    if (Number.isNaN(amount)) continue;

    const method = (idxMetodo >= 0 ? cols[idxMetodo] : '') ?? '';
    const rawType = (idxTipo >= 0 ? cols[idxTipo] : '') ?? '';
    const type: TransactionType =
      normalizeText(rawType) === 'entrada' || amount > 0 ? 'Entrada' : 'Saída';

    const normalizedAmount = type === 'Saída' ? -Math.abs(amount) : Math.abs(amount);
    const isInternalTransfer = normalizeText(method) === 'noh';

    rows.push({
      date: parsedDate.date,
      monthKey: parsedDate.monthKey,
      day: parsedDate.day,
      initiator: ((idxIniciador >= 0 ? cols[idxIniciador] : '') ?? '').trim() || 'Não informado',
      method: method.trim() || 'Outro',
      description: (cols[idxDescricao] ?? '').trim() || '(Sem descrição)',
      amount: normalizedAmount,
      absAmount: Math.abs(normalizedAmount),
      type,
      isInternalTransfer,
    });
  }

  if (rows.length === 0) {
    return { rows: [], error: 'Nenhuma transação válida encontrada no CSV.' };
  }

  return { rows };
}

/**
 * Attempts to guess the caixinha from the uploaded filename.
 */
export function detectCaixinhaFromFilename(
  fileName: string,
  caixinhas: Caixinha[]
): string | null {
  const norm = normalizeText(fileName).replace(/[_-]+/g, ' ');

  // Prefer longer / more specific names first (e.g. "terapia clau" before "clau")
  const sorted = [...caixinhas].sort((a, b) => b.name.length - a.name.length);
  for (const c of sorted) {
    const target = normalizeText(c.name);
    if (norm.includes(target)) {
      return c.id;
    }
  }
  return null;
}

/**
 * Builds transactions with deduplication fingerprints.
 * Uses an occurrence counter per base key within a single import batch so
 * identical legitimate purchases on the same day in one CSV are preserved,
 * while re-importing the same CSV won't duplicate them.
 */
export function buildTransactionsFromRows(
  rows: ParsedCsvRow[],
  caixinhaId: string,
  sourceFile: string,
  existingFingerprints: Set<string>
): { added: Transaction[]; skippedDuplicates: number } {
  const occurrenceCounter = new Map<string, number>();
  const added: Transaction[] = [];
  let skippedDuplicates = 0;

  for (const row of rows) {
    const baseKey = [
      caixinhaId,
      row.date,
      normalizeText(row.initiator),
      normalizeText(row.method),
      normalizeText(row.description),
      row.amount.toFixed(2),
      row.type,
    ].join('|');

    const count = (occurrenceCounter.get(baseKey) ?? 0) + 1;
    occurrenceCounter.set(baseKey, count);

    const fingerprint = `${baseKey}#${count}`;
    if (existingFingerprints.has(fingerprint)) {
      skippedDuplicates++;
      continue;
    }

    existingFingerprints.add(fingerprint);
    added.push({
      ...row,
      id: `${caixinhaId}-${row.date}-${crypto.randomUUID().slice(0, 8)}`,
      fingerprint,
      caixinhaId,
      sourceFile,
    });
  }

  return { added, skippedDuplicates };
}
