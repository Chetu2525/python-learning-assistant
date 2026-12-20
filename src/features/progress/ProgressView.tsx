import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import type { LessonRecord, NavSection, ProgressState } from '@/types';
import { QUIZ_PASS_THRESHOLD_PCT, getQuizStats } from '@/lib/storage';
import { QUIZ_TOPICS } from '@/features/practice/quizData';

interface ProgressViewProps {
  liveLessons: LessonRecord[];
  progress: ProgressState;
  onResetProgress: () => void;
  onOpenLesson: (lessonId: string) => void;
  onNavigate: (section: NavSection) => void;
}

const SHORT_TOPIC_LABELS: Record<string, string> = {
  'variables-and-data-types': 'Vars',
  operators: 'Ops',
  'conditional-statements': 'Cond',
  loops: 'Loops',
  functions: 'Func',
  'lists-and-tuples': 'Lists',
  'dictionaries-and-sets': 'Dicts',
};

interface ActivityItem {
  id: string;
  kind: 'lesson-done' | 'lesson-opened' | 'quiz-pass' | 'quiz-retry';
  title: string;
  subtitle: string;
  timestamp: string;
}

function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}

export function ProgressView({
  liveLessons,
  progress,
  onResetProgress,
  onOpenLesson,
  onNavigate,
}: ProgressViewProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  const completedSet = useMemo(
    () => new Set(progress.completedLessonIds),
    [progress.completedLessonIds],
  );
  const quizStats = useMemo(() => getQuizStats(progress), [progress]);

  const completedLessonsCount = liveLessons.filter((l) => completedSet.has(l.id)).length;
  const totalLessonsCount = liveLessons.length;
  const lessonCompletionPct =
    totalLessonsCount > 0 ? Math.round((completedLessonsCount / totalLessonsCount) * 100) : 0;

  const beginnerQuizTopics = useMemo(
    () => QUIZ_TOPICS.filter((t) => t.difficulty === 'beginner'),
    [],
  );
  const advancedQuizTopics = useMemo(
    () => QUIZ_TOPICS.filter((t) => t.difficulty !== 'beginner'),
    [],
  );

  const beginnerQuizzesPassed = beginnerQuizTopics.filter((t) =>
    quizStats.completedTopicIds.has(t.id),
  ).length;
  const advancedQuizzesPassed = advancedQuizTopics.filter((t) =>
    quizStats.completedTopicIds.has(t.id),
  ).length;

  const beginnerQuizzesPct =
    beginnerQuizTopics.length > 0
      ? Math.round((beginnerQuizzesPassed / beginnerQuizTopics.length) * 100)
      : 0;
  const advancedQuizzesPct =
    advancedQuizTopics.length > 0
      ? Math.round((advancedQuizzesPassed / advancedQuizTopics.length) * 100)
      : 0;

  const activityItems = useMemo<ActivityItem[]>(() => {
    const lessonById = new Map(liveLessons.map((lesson) => [lesson.id, lesson]));
    const topicById = new Map(QUIZ_TOPICS.map((topic) => [topic.id, topic]));

    const items: ActivityItem[] = [];

    const attempts = Array.isArray(progress.quizAttempts) ? progress.quizAttempts : [];
    for (const attempt of attempts) {
      const topic = topicById.get(attempt.topicId);
      const topicTitle = topic?.title ?? attempt.topicId;
      items.push({
        id: `quiz-${attempt.id}`,
        kind: attempt.passed ? 'quiz-pass' : 'quiz-retry',
        title: `Scored ${attempt.percentage}% on ${topicTitle} Quiz`,
        subtitle: `Practice & Quizzes • ${attempt.score} / ${attempt.total} correct • ${
          attempt.passed ? 'Passed' : 'Needs Retry'
        }`,
        timestamp: attempt.completedAt,
      });
    }

    const recents = Array.isArray(progress.recentLessons) ? progress.recentLessons : [];
    for (const entry of recents) {
      const lesson = lessonById.get(entry.lessonId);
      if (!lesson) continue;
      const done = completedSet.has(lesson.id);
      items.push({
        id: `lesson-${entry.lessonId}-${entry.accessedAt}`,
        kind: done ? 'lesson-done' : 'lesson-opened',
        title: `${done ? 'Completed' : 'Opened'} "${lesson.title}"`,
        subtitle: `Python Learning • ${lesson.sourcePath}`,
        timestamp: entry.accessedAt,
      });
    }

    return items
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 12);
  }, [liveLessons, progress.quizAttempts, progress.recentLessons, completedSet]);

  const masteryBars = [
    {
      label: 'Beginner Notes',
      detail: `${completedLessonsCount}/${totalLessonsCount}`,
      pct: lessonCompletionPct,
      barClass: 'bg-success',
      textClass: completedLessonsCount > 0 ? 'text-success' : 'text-on-surface-variant',
    },
    {
      label: 'Beginner Quizzes',
      detail: `${beginnerQuizzesPassed}/${beginnerQuizTopics.length}`,
      pct: beginnerQuizzesPct,
      barClass: 'bg-primary-container',
      textClass: beginnerQuizzesPassed > 0 ? 'text-primary' : 'text-on-surface-variant',
    },
    {
      label: 'Intermediate & Advanced Quizzes',
      detail: `${advancedQuizzesPassed}/${advancedQuizTopics.length}`,
      pct: advancedQuizzesPct,
      barClass: 'bg-secondary',
      textClass: advancedQuizzesPassed > 0 ? 'text-secondary' : 'text-on-surface-variant',
    },
  ];

  const handleConfirmReset = () => {
    onResetProgress();
    setConfirmingReset(false);
  };

  const hasAnyProgress =
    completedLessonsCount > 0 ||
    quizStats.totalAttempts > 0 ||
    progress.recentLessons.length > 0 ||
    progress.streakDays > 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Header matching Stitch My Progress */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface">
            My Progress
          </h1>
          <p className="font-body text-sm leading-[21px] text-on-surface-variant">
            Real analytics across completed notes, quiz performance, track mastery, and local activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmingReset ? (
            <>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-error-container px-3.5 py-2 font-label text-xs font-medium text-on-error-container transition-colors hover:bg-error hover:text-on-error"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="inline-flex cursor-pointer items-center rounded-lg border border-outline-variant/40 bg-surface-container-high px-3.5 py-2 font-label text-xs font-medium text-on-surface transition-colors hover:bg-surface-container-highest"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={!hasAnyProgress}
              onClick={() => setConfirmingReset(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-high px-3.5 py-2 font-label text-xs font-medium text-on-surface transition-colors hover:bg-surface-container-highest disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Local Progress</span>
            </button>
          )}
        </div>
      </header>

      {/* Summary Row (3 cards matching Stitch) */}
      <section className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-3">
        <article className="flex flex-col gap-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="font-title text-sm font-semibold text-on-surface-variant">
              Completed Lessons
            </span>
            <BookOpen className="h-4.5 w-4.5 text-success" aria-hidden="true" />
          </div>
          <p className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface tabular-nums">
            {completedLessonsCount}{' '}
            <span className="font-body text-sm font-normal text-on-surface-variant">
              / {totalLessonsCount}
            </span>
          </p>
          <span
            className={`font-body text-xs tabular-nums ${
              completedLessonsCount > 0 ? 'text-success' : 'text-on-surface-variant'
            }`}
          >
            {lessonCompletionPct}% of beginner core
          </span>
        </article>

        <article className="flex flex-col gap-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="font-title text-sm font-semibold text-on-surface-variant">
              Quiz Performance
            </span>
            <ClipboardCheck className="h-4.5 w-4.5 text-secondary" aria-hidden="true" />
          </div>
          <p className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface tabular-nums">
            {quizStats.averagePct !== null ? `${quizStats.averagePct}%` : '—'}
          </p>
          <span className="font-body text-xs text-secondary tabular-nums">
            {quizStats.completedTopicIds.size} / {QUIZ_TOPICS.length} sets passed •{' '}
            {quizStats.totalAttempts}{' '}
            {quizStats.totalAttempts === 1 ? 'attempt' : 'attempts'}
          </span>
        </article>

        <article className="flex flex-col gap-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="font-title text-sm font-semibold text-on-surface-variant">
              Study Streak
            </span>
            <Flame className="h-4.5 w-4.5 text-warning" aria-hidden="true" />
          </div>
          <p className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface tabular-nums">
            {progress.streakDays} {progress.streakDays === 1 ? 'Day' : 'Days'}
          </p>
          <span className="font-body text-xs text-primary tabular-nums">
            {progress.lastActiveDate
              ? `Last active: ${progress.lastActiveDate}`
              : 'Open a lesson or quiz to start'}
          </span>
        </article>
      </section>

      {/* Charts Row matching Stitch */}
      <section className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        {/* Best Quiz Score by Topic (7-column pure CSS bar chart) */}
        <article className="flex flex-col justify-between gap-4 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md lg:col-span-7">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-lg leading-6 font-semibold text-on-surface">
                Best Quiz Score by Topic
              </h2>
              <p className="mt-0.5 font-body text-xs text-on-surface-variant">
                Green bars meet the {QUIZ_PASS_THRESHOLD_PCT}% completion threshold.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('practice')}
              className="cursor-pointer font-label text-xs font-medium text-secondary hover:underline"
            >
              Go to quizzes
            </button>
          </header>

          <div
            className="grid h-44 grid-cols-7 items-end gap-2 pt-4 sm:gap-3"
            role="img"
            aria-label="Best quiz score percentage across 7 Python topics"
          >
            {QUIZ_TOPICS.map((topic) => {
              const bestPct = quizStats.bestPctByTopic[topic.id];
              const hasScore = bestPct !== undefined;
              const passed = hasScore && bestPct >= QUIZ_PASS_THRESHOLD_PCT;
              const shortLabel = SHORT_TOPIC_LABELS[topic.id] ?? topic.title.slice(0, 5);

              return (
                <div
                  key={topic.id}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                  title={`${topic.title}: ${hasScore ? `${bestPct}% best score` : 'Not attempted yet'}`}
                >
                  <span className="font-code text-[11px] text-on-surface-variant tabular-nums">
                    {hasScore ? `${bestPct}%` : '—'}
                  </span>
                  <div className="flex h-full w-full items-end overflow-hidden rounded-t bg-surface-container-highest/50">
                    {hasScore && bestPct > 0 && (
                      <div
                        className={`w-full rounded-t transition-all duration-500 ease-out ${
                          passed ? 'bg-success/85' : 'bg-warning/85'
                        }`}
                        style={{ height: `${Math.min(100, bestPct)}%` }}
                      />
                    )}
                  </div>
                  <span className="truncate font-label text-[11px] text-on-surface-variant">
                    {shortLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        {/* Track Mastery Breakdown matching Stitch */}
        <article className="flex flex-col justify-between gap-4 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md lg:col-span-5">
          <div>
            <h2 className="font-headline text-lg leading-6 font-semibold text-on-surface">
              Track Mastery
            </h2>
            <p className="mt-0.5 font-body text-xs text-on-surface-variant">
              Calculated from completed notes and passed practice sets.
            </p>
          </div>

          <div className="flex flex-col gap-5">
            {masteryBars.map((bar) => (
              <div key={bar.label} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 font-label text-xs">
                  <span className="text-on-surface">{bar.label}</span>
                  <span className={`tabular-nums ${bar.textClass}`}>
                    {bar.detail} ({bar.pct}%)
                  </span>
                </div>
                <div
                  className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container-highest"
                  role="progressbar"
                  aria-valuenow={bar.pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={bar.label}
                >
                  {bar.pct > 0 && (
                    <div
                      className={`h-full rounded-full transition-all duration-500 ease-out ${bar.barClass}`}
                      style={{ width: `${bar.pct}%` }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Learning Activity History matching Stitch */}
      <section className="overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container-low/80 backdrop-blur-md">
        <header className="flex items-center justify-between gap-2 border-b border-outline-variant/30 px-6 py-4">
          <h2 className="font-headline text-lg leading-6 font-semibold text-on-surface">
            Learning Activity History
          </h2>
          <span className="font-label text-xs text-on-surface-variant tabular-nums">
            {activityItems.length} {activityItems.length === 1 ? 'event' : 'events'}
          </span>
        </header>

        {activityItems.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <p className="font-title text-sm font-semibold text-on-surface">
              No activity recorded yet
            </p>
            <p className="mt-1 font-body text-xs text-on-surface-variant">
              Open a Python note or complete a practice quiz to populate your history.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/20">
            {activityItems.map((item) => {
              const Icon =
                item.kind === 'lesson-done'
                  ? CheckCircle2
                  : item.kind === 'lesson-opened'
                    ? BookOpen
                    : item.kind === 'quiz-pass'
                      ? Target
                      : XCircle;
              const iconColor =
                item.kind === 'lesson-done' || item.kind === 'quiz-pass'
                  ? 'text-success'
                  : item.kind === 'quiz-retry'
                    ? 'text-warning'
                    : 'text-primary';

              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Icon className={`h-5 w-5 shrink-0 ${iconColor}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate font-title text-sm font-semibold text-on-surface">
                        {item.title}
                      </p>
                      <p className="truncate font-body text-xs text-on-surface-variant">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-body text-xs text-on-surface-variant tabular-nums">
                    {formatRelativeTime(item.timestamp)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Preserved Core Beginner Checklist with direct Open links */}
      <section className="overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container-low/80 backdrop-blur-md">
        <header className="flex items-center justify-between gap-2 border-b border-outline-variant/30 px-6 py-4">
          <h2 className="font-headline text-lg leading-6 font-semibold text-on-surface">
            Core Beginner Checklist
          </h2>
          <span className="font-label text-xs text-on-surface-variant tabular-nums">
            {completedLessonsCount} / {totalLessonsCount} completed
          </span>
        </header>

        <div className="divide-y divide-outline-variant/20">
          {liveLessons.map((lesson) => {
            const done = completedSet.has(lesson.id);
            return (
              <div
                key={lesson.id}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <CheckCircle2
                    className={`h-4.5 w-4.5 shrink-0 ${done ? 'text-success' : 'text-outline'}`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-title text-sm font-semibold text-on-surface">
                      {lesson.title}
                    </p>
                    <p className="font-code text-[11px] text-on-surface-variant">
                      {lesson.sourcePath}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-label text-xs font-medium ${
                      done
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-surface-container-high text-on-surface-variant'
                    }`}
                  >
                    {done ? 'Completed' : 'Pending'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className="cursor-pointer rounded-lg px-2.5 py-1 font-label text-xs font-medium text-secondary transition-colors hover:bg-surface-container-high hover:text-on-surface"
                  >
                    Open
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
