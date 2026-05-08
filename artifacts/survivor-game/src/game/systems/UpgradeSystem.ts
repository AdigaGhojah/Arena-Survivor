import { ALL_UPGRADES, getRandomUpgrades } from '../data/upgrades';
import type { UpgradeDef, PlayerStats } from '../types';

export interface UpgradeHistoryEntry {
  id: string;
  label: string;
  count: number;
}

/**
 * UpgradeSystem owns all upgrade logic:
 *  - tracking how many times each upgrade has been applied
 *  - enforcing maxLevel per upgrade
 *  - generating a valid random pool of choices
 *  - applying the chosen upgrade to PlayerStats
 */
export class UpgradeSystem {
  private appliedCounts: Map<string, number> = new Map();
  private pendingChoices: UpgradeDef[] = [];

  /** Return how many times a given upgrade has been applied */
  getCount(id: string): number {
    return this.appliedCounts.get(id) ?? 0;
  }

  /** IDs that have reached their maxLevel and should not appear in future pools */
  private exhaustedIds(): Set<string> {
    const out = new Set<string>();
    for (const u of ALL_UPGRADES) {
      if (u.maxLevel !== undefined && this.getCount(u.id) >= u.maxLevel) {
        out.add(u.id);
      }
    }
    return out;
  }

  /**
   * Generate `count` random eligible upgrade choices.
   * Stores them as the pending choices so `applyChoice` can look them up.
   * Pass `stats` so weapon-gated upgrades only appear after their weapon is unlocked.
   */
  generateChoices(count: number, stats?: import('../types').PlayerStats): UpgradeDef[] {
    const excluded = this.exhaustedIds();
    const choices = getRandomUpgrades(count, excluded, stats);
    this.pendingChoices = choices;
    return choices;
  }

  /** Clear pending choices (e.g. if a level-up is cancelled or scene torn down) */
  clearPending(): void {
    this.pendingChoices = [];
  }

  /**
   * Returns the list of upgrades taken during this run, in the order they
   * were first picked, each with its label and stacked count.
   */
  getHistory(): UpgradeHistoryEntry[] {
    const labelMap = new Map<string, string>(ALL_UPGRADES.map(u => [u.id, u.label]));
    const result: UpgradeHistoryEntry[] = [];
    for (const [id, count] of this.appliedCounts) {
      result.push({ id, label: labelMap.get(id) ?? id, count });
    }
    return result;
  }

  /**
   * Apply the upgrade with the given `id` to `stats`.
   * Only applies if the upgrade was part of the current pending choices,
   * preventing arbitrary upgrades from being applied out of band.
   * Returns true if the upgrade was found and applied.
   */
  applyChoice(id: string, stats: PlayerStats): boolean {
    const def = this.pendingChoices.find(u => u.id === id);
    if (!def) return false;

    def.apply(stats);
    this.appliedCounts.set(id, this.getCount(id) + 1);
    this.pendingChoices = [];
    return true;
  }
}
