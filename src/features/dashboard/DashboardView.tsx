import type { ReactNode } from 'react';
import {
  BadgeCheck,
  BookOpen,
  Bot,
  CheckCircle2,
  CircleDot,
  Clock,
  Code2,
  Flame,
  Lock,
  Play,
} from 'lucide-react';
import type { LessonRecord, NavSection, ProgressState, RoadmapStage } from '@/types';
import { getQuizStats } from '@/lib/storage';

interface DashboardViewProps {
  lessons: LessonRecord[];
  liveLessons: LessonRecord[];
  roadmapStages: RoadmapStage[];
  progress: ProgressState;
  onNavigate: (section: NavSection) => void;
  onOpenLesson: (lessonId: string) => void;
}

function formatRelativeAccess(isoString: string): string {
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

/**
 * Renders a concise syntax-highlighted Python preview for the Continue Learning card
 * using Stitch token colors (`text-primary`, `text-secondary`, `text-tertiary`).
 * Keeps original `knowledge/*.md` files untouched.
 */
function renderCodePreview(lessonId: string): ReactNode {
  switch (lessonId) {
    case 'variables':
      return (
        <>
          <div>
            <span className="text-primary">name</span> ={' '}
            <span className="text-success">&quot;Chetana&quot;</span>
          </div>
          <div>
            <span className="text-primary">age</span> ={' '}
            <span className="text-tertiary">20</span>
          </div>
        </>
      );
    case 'data-types':
      return (
        <>
          <div>
            <span className="text-primary">count</span> ={' '}
            <span className="text-tertiary">10</span>{' '}
            <span className="text-outline"># int</span>
          </div>
          <div>
            <span className="text-primary">price</span> ={' '}
            <span className="text-tertiary">19.99</span>{' '}
            <span className="text-outline"># float</span>
          </div>
          <div>
            <span className="text-primary">is_ready</span> ={' '}
            <span className="text-secondary">True</span>{' '}
            <span className="text-outline"># bool</span>
          </div>
        </>
      );
    case 'conditions':
      return (
        <>
          <div>
            <span className="text-secondary">if</span>{' '}
            <span className="text-primary">score</span> &gt;={' '}
            <span className="text-tertiary">60</span>:
          </div>
          <div>
            {'    '}
            <span className="text-primary">print</span>(
            <span className="text-success">&quot;Passed&quot;</span>)
          </div>
          <div>
            <span className="text-secondary">else</span>:
          </div>
          <div>
            {'    '}
            <span className="text-primary">print</span>(
            <span className="text-success">&quot;Try again&quot;</span>)
          </div>
        </>
      );
    case 'loops':
      return (
        <>
          <div>
            <span className="text-secondary">for</span>{' '}
            <span className="text-primary">num</span>{' '}
            <span className="text-secondary">in</span>{' '}
            <span className="text-primary">range</span>(
            <span className="text-tertiary">3</span>):
          </div>
          <div>
            {'    '}
            <span className="text-primary">print</span>(
            <span className="text-primary">num</span>)
          </div>
        </>
      );
    case 'functions':
    default:
      return (
        <>
          <div>
            <span className="text-secondary">def</span>{' '}
            <span className="text-primary">greet</span>():
          </div>
          <div>
            {'    '}
            <span className="text-primary">print</span>(
            <span className="text-success">&quot;Hello&quot;</span>)
          </div>
        </>
      );
  }
}

export function DashboardView({
  lessons,
  liveLessons,
  roadmapStages,
  progress,
  onNavigate,
  onOpenLesson,
}: DashboardViewProps) {
  const completedSet = new Set(progress.completedLessonIds);
  const completedLiveCount = liveLessons.filter((lesson) => completedSet.has(lesson.id)).length;
  const totalLiveCount = liveLessons.length;
  const liveCompletionPct =
    totalLiveCount > 0 ? Math.round((completedLiveCount / totalLiveCount) * 100) : 0;
  const quizStats = getQuizStats(progress);

  const lessonById = new Map(lessons.map((l) => [l.id, l]));

  // Featured lesson for the Continue Learning card:
  // 1) Most recently accessed incomplete live lesson, else
  // 2) First incomplete live lesson, else
  // 3) First live lesson for review.
  const recentIncomplete = progress.recentLessons
    .map((entry) => lessonById.get(entry.lessonId))
    .find(
      (lesson): lesson is LessonRecord =>
        lesson !== undefined &&
        lesson.availability === 'available' &&
        !completedSet.has(lesson.id),
    );

  const featuredLesson =
    recentIncomplete ??
    liveLessons.find((lesson) => !completedSet.has(lesson.id)) ??
    liveLessons[0];

  const isFeaturedCompleted = featuredLesson ? completedSet.has(featuredLesson.id) : false;

  // Recently Accessed Lessons (up to 3 cards matching Stitch)
  const recentCards = progress.recentLessons
    .map((entry) => {
      const lesson = lessonById.get(entry.lessonId);
      return lesson ? { lesson, accessedAt: entry.accessedAt } : null;
    })
    .filter((item): item is { lesson: LessonRecord; accessedAt: string } => item !== null)
    .slice(0, 3);

  const hasRecentHistory = recentCards.length > 0;
  const displayedRecentCards = hasRecentHistory
    ? recentCards
    : liveLessons.slice(0, 3).map((lesson) => ({ lesson, accessedAt: null as string | null }));

  const welcomeSubtitle =
    completedLiveCount === 0
      ? `Start the Beginner Foundations track with ${totalLiveCount} core Python notes loaded from your knowledge folder.`
      : completedLiveCount >= totalLiveCount
        ? `You completed all ${totalLiveCount} Beginner Foundations notes. Review any topic or preview upcoming phases.`
        : `You are ${liveCompletionPct}% through the Beginner Foundations track. Keep your momentum going today.`;

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome Section (matches Stitch header row) */}
      <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface text-balance">
            {completedLiveCount > 0 ? 'Welcome back' : 'Welcome to PyLearn AI'}
          </h1>
          <p className="font-body text-sm leading-[21px] text-on-surface-variant text-pretty">
            {welcomeSubtitle}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('playground')}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-high px-4 py-2.5 font-label text-sm leading-5 font-medium text-on-surface transition-colors duration-120 ease-out hover:bg-surface-container-highest"
          >
            <Code2 className="h-[18px] w-[18px]" aria-hidden="true" />
            <span>Open Playground</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('tutor')}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary-container px-4 py-2.5 font-label text-sm leading-5 font-medium text-on-primary-container transition-colors duration-120 ease-out hover:bg-primary hover:text-on-primary"
          >
            <Bot className="h-[18px] w-[18px]" aria-hidden="true" />
            <span>Ask AI Tutor</span>
          </button>
        </div>
      </section>

      {/* KPI Overview Row (4 cards matching Stitch layout, 100% real localStorage data) */}
      <section
        aria-label="Learning progress overview"
        className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {/* Lessons Completed */}
        <article className="flex h-full flex-col justify-between gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-title text-sm leading-5 font-semibold text-on-surface-variant">
              Lessons Completed
            </h2>
            <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface tabular-nums">
              {completedLiveCount} / {totalLiveCount}
            </p>
            <p
              className={`mt-1 font-body text-xs leading-[18px] tabular-nums ${
                completedLiveCount > 0 ? 'text-success' : 'text-on-surface-variant'
              }`}
            >
              {lessons.length} total in roadmap
            </p>
          </div>
        </article>

        {/* Current Learning Streak */}
        <article className="flex h-full flex-col justify-between gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-title text-sm leading-5 font-semibold text-on-surface-variant">
              Current Streak
            </h2>
            <Flame className="h-5 w-5 text-warning" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface tabular-nums">
              {progress.streakDays} {progress.streakDays === 1 ? 'Day' : 'Days'}
            </p>
            <p className="mt-1 font-body text-xs leading-[18px] text-on-surface-variant tabular-nums">
              {progress.lastActiveDate
                ? `Last active: ${progress.lastActiveDate}`
                : 'Open a lesson to start'}
            </p>
          </div>
        </article>

        {/* Quiz Average (connected to real localStorage quiz attempts) */}
        <article className="flex h-full flex-col justify-between gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-title text-sm leading-5 font-semibold text-on-surface-variant">
              Quiz Average
            </h2>
            <BadgeCheck className="h-5 w-5 text-secondary" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface tabular-nums">
              {quizStats.averagePct !== null ? `${quizStats.averagePct}%` : '—'}
            </p>
            <p
              className={`mt-1 font-body text-xs leading-[18px] tabular-nums ${
                quizStats.averagePct !== null && quizStats.averagePct >= 60
                  ? 'text-success'
                  : 'text-on-surface-variant'
              }`}
            >
              {quizStats.totalAttempts > 0
                ? `${quizStats.totalAttempts} ${
                    quizStats.totalAttempts === 1 ? 'attempt' : 'attempts'
                  } • ${quizStats.completedTopicIds.size} ${
                    quizStats.completedTopicIds.size === 1 ? 'set' : 'sets'
                  } passed`
                : 'Take a quiz to track score'}
            </p>
          </div>
        </article>

        {/* Core Track Progress (replaces fabricated Daily Goal minutes with real percentage) */}
        <article className="flex h-full flex-col justify-between gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-title text-sm leading-5 font-semibold text-on-surface-variant">
              Track Mastery
            </h2>
            <Clock className="h-5 w-5 text-success" aria-hidden="true" />
          </header>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface tabular-nums">
                {completedLiveCount} / {totalLiveCount}
              </p>
              <span className="font-label text-xs leading-4 font-medium text-secondary tabular-nums">
                {liveCompletionPct}%
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-surface-container-highest"
              role="progressbar"
              aria-valuenow={liveCompletionPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Beginner track mastery"
            >
              {liveCompletionPct > 0 && (
                <div
                  className="h-full rounded-full bg-secondary transition-all duration-500 ease-out"
                  style={{ width: `${liveCompletionPct}%` }}
                />
              )}
            </div>
          </div>
        </article>
      </section>

      {/* Continue Learning + Learning Roadmap */}
      <section className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        {/* Continue Learning Card */}
        {featuredLesson && (
          <article className="flex flex-col justify-between gap-4 rounded-lg border border-primary/30 bg-surface-container-low/80 p-6 backdrop-blur-md lg:col-span-7">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  role="status"
                  className="inline-flex items-center gap-1 rounded-full border border-secondary/30 bg-secondary-container/30 px-2.5 py-0.5 font-label text-xs leading-4 font-medium text-secondary"
                >
                  Beginner Track
                </span>
                <span className="font-label text-xs leading-4 font-medium text-on-surface-variant tabular-nums">
                  Lesson {featuredLesson.order} • ~{featuredLesson.estimatedMinutes} min
                </span>
              </div>

              <h2 className="font-headline text-[22px] leading-7 font-semibold tracking-[-0.15px] text-on-surface text-balance">
                {featuredLesson.title}
              </h2>

              <p className="max-w-prose font-body text-sm leading-[21px] text-on-surface-variant text-pretty">
                {featuredLesson.description}
              </p>

              <div className="overflow-x-auto rounded-md border border-outline-variant/40 bg-surface-container-lowest p-3.5 font-code text-xs leading-[19px] text-on-surface">
                <pre>
                  <code>{renderCodePreview(featuredLesson.id)}</code>
                </pre>
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/30 pt-3.5">
              <div className="flex min-w-48 flex-1 items-center gap-2.5">
                <div
                  className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-surface-container-highest"
                  role="progressbar"
                  aria-valuenow={liveCompletionPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Core curriculum progress"
                >
                  {liveCompletionPct > 0 && (
                    <div
                      className="h-full rounded-full bg-primary-container transition-all duration-500 ease-out"
                      style={{ width: `${liveCompletionPct}%` }}
                    />
                  )}
                </div>
                <span className="font-label text-xs leading-4 font-medium text-primary tabular-nums">
                  {liveCompletionPct}%
                </span>
              </div>

              <button
                type="button"
                onClick={() => onOpenLesson(featuredLesson.id)}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary-container px-4 py-2.5 font-label text-sm leading-5 font-medium text-on-primary-container transition-colors duration-120 ease-out hover:bg-primary hover:text-on-primary"
              >
                <Play className="h-[18px] w-[18px]" aria-hidden="true" />
                <span>
                  {isFeaturedCompleted
                    ? 'Review Lesson'
                    : completedLiveCount === 0
                      ? 'Start Lesson'
                      : 'Continue Lesson'}
                </span>
              </button>
            </footer>
          </article>
        )}

        {/* Learning Roadmap */}
        <article className="flex flex-col gap-4 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md lg:col-span-5">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-lg leading-6 font-semibold text-on-surface">
              Learning Roadmap
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="cursor-pointer font-label text-xs leading-4 font-medium text-secondary hover:underline"
            >
              Full syllabus
            </button>
          </header>

          <ol className="flex flex-col gap-5">
            {roadmapStages.map((stage) => {
              const stageCompleted = stage.lessonIds.filter((id) =>
                completedSet.has(id),
              ).length;
              const stageTotal = stage.lessonIds.length;
              const isComplete = stageTotal > 0 && stageCompleted >= stageTotal;
              const isLive = stage.phaseLabel === 'Live Now';

              return (
                <li key={stage.id} className="flex items-start gap-3">
                  {isComplete ? (
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-success"
                      aria-hidden="true"
                    />
                  ) : isLive ? (
                    <CircleDot
                      className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                  ) : (
                    <Lock
                      className="mt-0.5 h-5 w-5 shrink-0 text-outline"
                      aria-hidden="true"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`font-title text-sm leading-5 font-semibold ${
                          isLive || isComplete ? 'text-on-surface' : 'text-on-surface-variant'
                        }`}
                      >
                        {stage.title}
                      </p>
                      <span
                        className={`font-label text-xs leading-4 font-medium tabular-nums ${
                          isComplete
                            ? 'text-success'
                            : isLive
                              ? 'text-primary'
                              : 'text-outline'
                        }`}
                      >
                        {stageCompleted}/{stageTotal}
                      </span>
                    </div>
                    <p
                      className={`mt-0.5 font-body text-xs leading-[18px] ${
                        isLive || isComplete ? 'text-on-surface-variant' : 'text-outline'
                      }`}
                    >
                      {stage.topics.join(', ')}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </article>
      </section>

      {/* Recently Accessed Lessons (3-column Stitch card row) */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-lg leading-6 font-semibold text-on-surface">
            {hasRecentHistory ? 'Recently Accessed Lessons' : 'Core Python Lessons'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('learn')}
            className="cursor-pointer font-label text-xs leading-4 font-medium text-secondary hover:underline"
          >
            Browse all topics
          </button>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3">
          {displayedRecentCards.map(({ lesson, accessedAt }) => {
            const isCompleted = completedSet.has(lesson.id);
            const statusLabel = isCompleted
              ? 'Completed'
              : accessedAt
                ? 'In Progress'
                : 'Not Started';
            const statusColor = isCompleted
              ? 'text-success'
              : accessedAt
                ? 'text-warning'
                : 'text-on-surface-variant';
            const ctaLabel = isCompleted
              ? 'Review lesson'
              : accessedAt
                ? 'Resume lesson'
                : 'Start lesson';
            const ctaColor = isCompleted ? 'text-secondary' : 'text-primary';

            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onOpenLesson(lesson.id)}
                className="flex h-full cursor-pointer flex-col justify-between gap-3 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 text-left backdrop-blur-md transition-colors duration-120 ease-out hover:border-primary/50 hover:bg-surface-container"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-label text-xs leading-4 font-medium ${statusColor}`}>
                      {statusLabel}
                    </span>
                    <span className="font-body text-xs leading-[18px] text-on-surface-variant tabular-nums">
                      {accessedAt ? formatRelativeAccess(accessedAt) : `~${lesson.estimatedMinutes} min`}
                    </span>
                  </div>
                  <h3 className="font-title text-base leading-6 font-semibold text-on-surface">
                    {lesson.title}
                  </h3>
                  <p className="font-body text-xs leading-[18px] text-on-surface-variant">
                    {lesson.description}
                  </p>
                </div>

                <span className={`font-label text-xs leading-4 font-medium ${ctaColor}`}>
                  {ctaLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
