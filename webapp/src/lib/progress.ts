/*
 * A test that is in progress is saved in this browser so a refresh or a visit
 * to another page does not lose it. Replace with server-side storage later.
 */
export type Progress = {
  testId: string;
  answers: Record<string, string>;
  review: string[];
  index: number;
  endsAt: number;
  /** question ids in the order shown (changes when the student leaves fullscreen) */
  order?: string[];
  /** how many times fullscreen was left during this attempt */
  violations?: number;
};

const key = (userId: string) => `boardprep.progress.${userId}`;

export function loadProgress(userId: string): Progress | null {
  try {
    const raw = localStorage.getItem(key(userId));
    return raw ? (JSON.parse(raw) as Progress) : null;
  } catch {
    return null;
  }
}

export function saveProgress(userId: string, progress: Progress) {
  try {
    localStorage.setItem(key(userId), JSON.stringify(progress));
  } catch {
    /* storage unavailable: the test still works, it just cannot be resumed */
  }
}

export function clearProgress(userId: string) {
  try {
    localStorage.removeItem(key(userId));
  } catch {
    /* nothing to clear */
  }
}