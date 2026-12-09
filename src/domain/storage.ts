import { createDefaultState } from './defaultState';
import type { AppState } from './types';

const STORAGE_KEY = 'kwanza_wealth_os_state_v1';

function isValidState(candidate: unknown): candidate is AppState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  return (
    typeof obj.version === 'number' &&
    typeof obj.config === 'object' &&
    obj.config !== null &&
    Array.isArray(obj.businesses) &&
    Array.isArray(obj.bodiva) &&
    Array.isArray(obj.usdHoldings) &&
    Array.isArray(obj.ledger)
  );
}

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidState(parsed)) return createDefaultState();
    return parsed;
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportStateAsJson(state: AppState): void {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kwanza-wealth-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportedStateJson(text: string): AppState {
  const parsed: unknown = JSON.parse(text);
  if (!isValidState(parsed)) {
    throw new Error('Ficheiro JSON inválido ou incompatível com o Kwanza Wealth OS.');
  }
  return parsed;
}
