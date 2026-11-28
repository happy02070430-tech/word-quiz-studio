const HIGH_SCORE_STORAGE_KEY = 'word_quiz_studio_high_score';

function parseSafeScore(rawValue: string | null): number {
  if (rawValue === null || rawValue.trim() === '') {
    return 0;
  }

  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || Number.isNaN(parsed) || parsed < 0) {
    return 0;
  }

  return Math.floor(parsed);
}

export function loadHighScore(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return 0;
    }
    const stored = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
    return parseSafeScore(stored);
  } catch {
    return 0;
  }
}

export function saveHighScore(score: number): void {
  const safeScore = Number.isFinite(score) && score >= 0 ? Math.floor(score) : 0;
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(safeScore));
  } catch {
    // Ignore storage errors so quiz remains functional when storage is blocked
  }
}

export function resetStoredHighScore(): void {
  saveHighScore(0);
}
