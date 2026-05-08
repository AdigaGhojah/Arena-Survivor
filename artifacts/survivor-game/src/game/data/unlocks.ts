import type { CharacterKey } from '../types';
import { CHARACTERS, CHARACTER_ORDER } from './characters';

const STORAGE_KEY = 'auto-survivor-unlocks';

export function getUnlockedCharacters(): Set<CharacterKey> {
  const unlocked = new Set<CharacterKey>();

  CHARACTER_ORDER.forEach((key) => {
    if (CHARACTERS[key].unlockCondition === null) {
      unlocked.add(key);
    }
  });

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: CharacterKey[] = JSON.parse(raw);
      parsed.forEach((k) => {
        if (CHARACTER_ORDER.includes(k)) unlocked.add(k);
      });
    }
  } catch {
  }

  return unlocked;
}

export function saveUnlockedCharacters(unlocked: Set<CharacterKey>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...unlocked]));
  } catch {
  }
}

export function checkAndGrantUnlocks(elapsed: number, level: number): CharacterKey[] {
  const unlocked = getUnlockedCharacters();
  const newlyUnlocked: CharacterKey[] = [];

  CHARACTER_ORDER.forEach((key) => {
    const def = CHARACTERS[key];
    if (!unlocked.has(key) && def.unlockCondition?.check(elapsed, level)) {
      unlocked.add(key);
      newlyUnlocked.push(key);
    }
  });

  if (newlyUnlocked.length > 0) {
    saveUnlockedCharacters(unlocked);
  }

  return newlyUnlocked;
}

export function isCharacterUnlocked(key: CharacterKey): boolean {
  return getUnlockedCharacters().has(key);
}
