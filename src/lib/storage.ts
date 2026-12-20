import type { ProgressState, QuizAttempt } from '@/types';

const STORAGE_KEY = 'pypilot:progress:v1';

/** Learners must score at least 60% to mark a practice set as completed. */
export const QUIZ_PASS_THRESHOLD_PCT = 60;

export const DEFAULT_PROGRESS: ProgressState = {
  completedLessonIds: [],
  recentLessons: [],
  quizAttempts: [],
  streakDays: 0,
  lastActiveDate: null,
};

export interface QuizStats {
  totalAttempts: number;
  averagePct: number | null;
  completedTopicIds: Set<string>;
  bestPctByTopic: Record<string, number>;
  attemptCountByTopic: Record<string, number>;
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDayDifference(fromIsoDate: string, toIsoDate: string): number {
  const from = new Date(`${fromIsoDate}T00:00:00Z`).getTime();
  const to = new Date(`${toIsoDate}T00:00:00Z`).getTime();
  return Math.round((to - from) / 86_400_000);
}

function isValidQuizAttempt(entry: unknown): entry is QuizAttempt {
  if (!entry || typeof entry !== 'object') return false;
  const candidate = entry as Partial<QuizAttempt>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.topicId === 'string' &&
    typeof candidate.score === 'number' &&
    typeof candidate.total === 'number' &&
    typeof candidate.percentage === 'number' &&
    typeof candidate.passed === 'boolean' &&
    typeof candidate.completedAt === 'string'
  );
}

export function loadProgress(): ProgressState {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_PROGRESS };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };

    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      completedLessonIds: Array.isArray(parsed.completedLessonIds)
        ? parsed.completedLessonIds.filter((id): id is string => typeof id === 'string')
        : [],
      recentLessons: Array.isArray(parsed.recentLessons)
        ? parsed.recentLessons.filter(
            (entry): entry is { lessonId: string; accessedAt: string } =>
              typeof entry?.lessonId === 'string' && typeof entry?.accessedAt === 'string',
          )
        : [],
      quizAttempts: Array.isArray(parsed.quizAttempts)
        ? parsed.quizAttempts.filter(isValidQuizAttempt)
        : [],
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 0,
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: ProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
}

function applyActivityStreak(
  prev: ProgressState,
): Pick<ProgressState, 'streakDays' | 'lastActiveDate'> {
  const today = getTodayIsoDate();
  if (!prev.lastActiveDate) {
    return { streakDays: 1, lastActiveDate: today };
  }

  const diff = getDayDifference(prev.lastActiveDate, today);
  if (diff <= 0) {
    return { streakDays: Math.max(prev.streakDays, 1), lastActiveDate: prev.lastActiveDate };
  }
  if (diff === 1) {
    return { streakDays: prev.streakDays + 1, lastActiveDate: today };
  }
  return { streakDays: 1, lastActiveDate: today };
}

export function recordLessonAccess(prev: ProgressState, lessonId: string): ProgressState {
  const now = new Date().toISOString();
  const filtered = prev.recentLessons.filter((entry) => entry.lessonId !== lessonId);
  const next: ProgressState = {
    ...prev,
    ...applyActivityStreak(prev),
    recentLessons: [{ lessonId, accessedAt: now }, ...filtered].slice(0, 6),
  };
  saveProgress(next);
  return next;
}

export function toggleLessonCompletion(prev: ProgressState, lessonId: string): ProgressState {
  const isCompleted = prev.completedLessonIds.includes(lessonId);
  const completedLessonIds = isCompleted
    ? prev.completedLessonIds.filter((id) => id !== lessonId)
    : [...prev.completedLessonIds, lessonId];

  const next: ProgressState = {
    ...prev,
    ...(!isCompleted ? applyActivityStreak(prev) : {}),
    completedLessonIds,
  };
  saveProgress(next);
  return next;
}

export function recordQuizAttempt(
  prev: ProgressState,
  topicId: string,
  score: number,
  total: number,
): { next: ProgressState; attempt: QuizAttempt } {
  const safeTotal = Math.max(1, total);
  const percentage = Math.round((score / safeTotal) * 100);
  const existingAttempts = Array.isArray(prev.quizAttempts) ? prev.quizAttempts : [];
  const attempt: QuizAttempt = {
    id: `${topicId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    topicId,
    score,
    total: safeTotal,
    percentage,
    passed: percentage >= QUIZ_PASS_THRESHOLD_PCT,
    completedAt: new Date().toISOString(),
  };

  const next: ProgressState = {
    ...prev,
    ...applyActivityStreak(prev),
    quizAttempts: [attempt, ...existingAttempts],
  };
  saveProgress(next);
  return { next, attempt };
}

export function getQuizStats(progress: ProgressState): QuizStats {
  const attempts = Array.isArray(progress?.quizAttempts) ? progress.quizAttempts : [];
  const completedTopicIds = new Set<string>();
  const bestPctByTopic: Record<string, number> = {};
  const attemptCountByTopic: Record<string, number> = {};

  let totalPct = 0;

  for (const attempt of attempts) {
    totalPct += attempt.percentage;
    attemptCountByTopic[attempt.topicId] = (attemptCountByTopic[attempt.topicId] ?? 0) + 1;

    const currentBest = bestPctByTopic[attempt.topicId];
    if (currentBest === undefined || attempt.percentage > currentBest) {
      bestPctByTopic[attempt.topicId] = attempt.percentage;
    }

    if (attempt.passed || attempt.percentage >= QUIZ_PASS_THRESHOLD_PCT) {
      completedTopicIds.add(attempt.topicId);
    }
  }

  return {
    totalAttempts: attempts.length,
    averagePct: attempts.length > 0 ? Math.round(totalPct / attempts.length) : null,
    completedTopicIds,
    bestPctByTopic,
    attemptCountByTopic,
  };
}

export function resetProgress(): ProgressState {
  const fresh: ProgressState = { ...DEFAULT_PROGRESS };
  saveProgress(fresh);
  return fresh;
}
