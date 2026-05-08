export interface GameState {
  score: number;
  elapsed: number;
  level: number;
  xp: number;
  xpToNextLevel: number;
  paused: boolean;
  gameOver: boolean;
}

const BASE_XP = 20;
const XP_SCALE = 1.4;

export function xpForLevel(level: number): number {
  return Math.round(BASE_XP * Math.pow(XP_SCALE, level - 1));
}

export class GameStateManager {
  public state: GameState;
  private upgradesChosen: Map<string, number> = new Map();

  constructor() {
    this.state = {
      score: 0,
      elapsed: 0,
      level: 1,
      xp: 0,
      xpToNextLevel: xpForLevel(1),
      paused: false,
      gameOver: false,
    };
  }

  update(delta: number) {
    if (this.state.paused || this.state.gameOver) return;
    this.state.elapsed += delta / 1000;
  }

  addScore(amount: number) {
    this.state.score += amount;
  }

  addXP(amount: number): boolean {
    this.state.xp += amount;
    if (this.state.xp >= this.state.xpToNextLevel) {
      this.state.xp -= this.state.xpToNextLevel;
      this.state.level += 1;
      this.state.xpToNextLevel = xpForLevel(this.state.level);
      return true; // leveled up
    }
    return false;
  }

  recordUpgrade(id: string) {
    this.upgradesChosen.set(id, (this.upgradesChosen.get(id) ?? 0) + 1);
  }

  getUpgradeCount(id: string): number {
    return this.upgradesChosen.get(id) ?? 0;
  }

  setPaused(v: boolean) {
    this.state.paused = v;
  }

  setGameOver() {
    this.state.gameOver = true;
  }
}
