import { DEFAULT_CAIXINHAS } from '../constants/defaultCaixinhas';
import type { AppSettings, Caixinha, Transaction } from '../types';

const CAIXINHAS_KEY = 'noh_analytics_caixinhas_v1';
const SETTINGS_KEY = 'noh_analytics_settings_v1';
const FALLBACK_TX_KEY = 'noh_analytics_transactions_fallback_v1';

const DB_NAME = 'noh-analytics-db';
const DB_VERSION = 1;
const TX_STORE = 'transactions';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(TX_STORE)) {
        db.createObjectStore(TX_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadTransactions(): Promise<Transaction[]> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(TX_STORE, 'readonly');
      const store = tx.objectStore(TX_STORE);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as Transaction[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_TX_KEY);
      return raw ? (JSON.parse(raw) as Transaction[]) : [];
    } catch {
      return [];
    }
  }
}

export async function saveAllTransactions(transactions: Transaction[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(TX_STORE, 'readwrite');
      const store = tx.objectStore(TX_STORE);
      store.clear();
      for (const item of transactions) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.setItem(FALLBACK_TX_KEY, JSON.stringify(transactions));
  }
}

export function loadCaixinhas(): Caixinha[] {
  try {
    const raw = localStorage.getItem(CAIXINHAS_KEY);
    if (!raw) return DEFAULT_CAIXINHAS;
    const parsed = JSON.parse(raw) as Caixinha[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CAIXINHAS;
  } catch {
    return DEFAULT_CAIXINHAS;
  }
}

export function saveCaixinhas(caixinhas: Caixinha[]): void {
  localStorage.setItem(CAIXINHAS_KEY, JSON.stringify(caixinhas));
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { includeInternalTransfers: false };
    return {
      includeInternalTransfers: false,
      ...(JSON.parse(raw) as Partial<AppSettings>),
    };
  } catch {
    return { includeInternalTransfers: false };
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
