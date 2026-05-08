import type { CharacterKey } from '../types';
import { CHARACTER_ORDER } from './characters';

const STORAGE_KEY = 'auto-survivor-highscores';

export interface PersonalBest {
  bestScore: number;
  bestElapsed: number;
}

type HighScoreStore = Partial<Record<CharacterKey, PersonalBest>>;

function loadStore(): HighScoreStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as HighScoreStore;
  } catch {
  }
  return {};
}

function saveStore(store: HighScoreStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
  }
}

export function getPersonalBest(key: CharacterKey): PersonalBest | null {
  const store = loadStore();
  return store[key] ?? null;
}

export function saveRunResult(key: CharacterKey, score: number, elapsed: number): { newBestScore: boolean; newBestTime: boolean } {
  const result = { newBestScore: false, newBestTime: false };
  if (!CHARACTER_ORDER.includes(key)) return result;

  const store = loadStore();
  const existing = store[key];

  const newBestScore = !existing || score > existing.bestScore;
  const newBestTime = !existing || elapsed > existing.bestElapsed;

  if (newBestScore || newBestTime) {
    store[key] = {
      bestScore: newBestScore ? score : existing!.bestScore,
      bestElapsed: newBestTime ? elapsed : existing!.bestElapsed,
    };
    saveStore(store);
  }

  result.newBestScore = newBestScore;
  result.newBestTime = newBestTime;
  return result;
}
