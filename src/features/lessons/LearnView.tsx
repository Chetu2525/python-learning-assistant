import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  Play,
  Search,
} from 'lucide-react';
import type { LessonLevel, LessonRecord, NavSection } from '@/types';
import { MarkdownNoteView } from '@/components/lessons/MarkdownNoteView';

interface LearnViewProps {
  lessons: LessonRecord[];
  selectedLessonId: string | null;
  completedLessonIds: string[];
  recentLessonIds: string[];
  onSelectLesson: (lessonId: string | null) => void;
  onToggleComplete: (lessonId: string) => void;
  onNavigate: (section: NavSection) => void;
}

type TrackFilter = 'all' | LessonLevel;

const TRACK_TABS: { id: TrackFilter; label: string }[] = [
  { id: 'all', label: 'All Tracks' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
];

function getLevelBadgeClasses(level: LessonLevel): string {
  switch (level) {
    case 'intermediate':
      return 'bg-secondary-container/30 text-secondary border border-secondary/30';
    case 'advanced':
      return 'bg-primary-container/30 text-primary border border-primary/30';
    case 'beginner':
    default:
      return 'bg-surface-container-high text-on-surface-variant border border-transparent';
  }
}

export function LearnView({
  lessons,
  selectedLessonId,
  completedLessonIds,
  recentLessonIds,
  onSelectLesson,
  onToggleComplete,
  onNavigate,
}: LearnViewProps) {
  const [trackFilter, setTrackFilter] = useState<TrackFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewLessonId, setPreviewLessonId] = useState<string | null>(null);
  const readerRef = useRef<HTMLElement | null>(null);

  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);
  const recentSet = useMemo(() => new Set(recentLessonIds), [recentLessonIds]);

  const liveLessons = useMemo(
    () => lessons.filter((lesson) => lesson.availability === 'available'),
    [lessons],
  );

  const filteredLessons = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return lessons.filter((lesson) => {
      const matchesTrack = trackFilter === 'all' || lesson.level === trackFilter;
      if (!matchesTrack) return false;
      if (!query) return true;
      return (
        lesson.title.toLowerCase().includes(query) ||
        lesson.description.toLowerCase().includes(query) ||
        lesson.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    });
  }, [lessons, trackFilter, searchQuery]);

  // Determine the lesson shown in the right-hand reader panel:
  // 1) Explicit URL selection (selectedLessonId) when present
  // 2) Local preview selection when user clicked a planned card (or filtered)
  // 3) First lesson in the current filtered list (visual preview only — does NOT write to localStorage)
  const activeReaderLesson = useMemo(() => {
    if (previewLessonId) {
      const preview = filteredLessons.find((l) => l.id === previewLessonId);
      if (preview) return preview;
    }
    if (selectedLessonId) {
      const selected = lessons.find((l) => l.id === selectedLessonId);
      if (selected) return selected;
    }
    return filteredLessons[0] ?? liveLessons[0] ?? null;
  }, [previewLessonId, selectedLessonId, filteredLessons, lessons, liveLessons]);

  // Clear local planned preview if the URL route explicitly changes to a live lesson
  useEffect(() => {
    if (selectedLessonId) {
      setPreviewLessonId(null);
    }
  }, [selectedLessonId]);

  const handleCardClick = (lesson: LessonRecord) => {
    if (lesson.availability === 'available') {
      setPreviewLessonId(null);
      onSelectLesson(lesson.id);
    } else {
      setPreviewLessonId(lesson.id);
    }

    // On narrower single-column screens, gently scroll the reader panel into view
    if (window.innerWidth < 1280) {
      window.setTimeout(() => {
        readerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const handleTrackChange = (track: TrackFilter) => {
    setTrackFilter(track);
    setPreviewLessonId(null);
  };

  const activeLiveIdx = activeReaderLesson
    ? liveLessons.findIndex((l) => l.id === activeReaderLesson.id)
    : -1;
  const prevLiveLesson = activeLiveIdx > 0 ? liveLessons[activeLiveIdx - 1] : null;
  const nextLiveLesson =
    activeLiveIdx !== -1 && activeLiveIdx < liveLessons.length - 1
      ? liveLessons[activeLiveIdx + 1]
      : null;

  const isActiveCompleted =
    activeReaderLesson !== null && completedSet.has(activeReaderLesson.id);

  return (
    <div className="flex flex-col gap-6">
      {/* Header matching Stitch */}
      <header className="flex flex-col gap-1">
        <h1 className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface">
          Python Learning
        </h1>
        <p className="font-body text-sm leading-[21px] text-on-surface-variant">
          {liveLessons.length} core beginner notes loaded from your knowledge folder, plus{' '}
          {lessons.length - liveLessons.length} planned intermediate and advanced topics.
        </p>
      </header>

      {/* Search & Category Filter Bar matching Stitch */}
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div
          role="tablist"
          aria-label="Difficulty categories"
          className="inline-flex flex-wrap items-center gap-1 rounded-md border border-outline-variant/40 bg-surface-container-lowest p-1"
        >
          {TRACK_TABS.map((tab) => {
            const isSelected = trackFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleTrackChange(tab.id)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 font-label text-sm leading-5 font-medium transition-colors duration-120 ease-out ${
                  isSelected
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <label className="relative flex w-full items-center md:w-72">
          <Search
            className="pointer-events-none absolute left-3 h-[18px] w-[18px] text-outline"
            aria-hidden="true"
          />
          <input
            id="topic-search"
            type="search"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setPreviewLessonId(null);
            }}
            placeholder="Search lessons..."
            className="w-full rounded-lg border border-outline-variant/60 bg-surface-container-lowest py-2 pr-4 pl-10 font-body text-sm leading-[21px] text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
          />
        </label>
      </section>

      {/* Topic Cards + Lesson Reader Split matching Stitch */}
      <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Topic Cards Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-6">
          {filteredLessons.length === 0 ? (
            <div className="rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-8 text-center sm:col-span-2">
              <p className="font-title text-sm font-semibold text-on-surface">
                No lessons match your filter
              </p>
              <p className="mt-1 font-body text-xs text-on-surface-variant">
                Try another track or clear your search term.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setTrackFilter('all');
                }}
                className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-lg border border-outline-variant/40 bg-surface-container-high px-3.5 py-2 font-label text-xs font-medium text-on-surface transition-colors hover:bg-surface-container-highest"
              >
                Reset filters
              </button>
            </div>
          ) : (
            filteredLessons.map((lesson) => {
              const isAvailable = lesson.availability === 'available';
              const isCompleted = completedSet.has(lesson.id);
              const isInProgress = isAvailable && !isCompleted && recentSet.has(lesson.id);
              const isActive = activeReaderLesson?.id === lesson.id;

              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => handleCardClick(lesson)}
                  aria-pressed={isActive}
                  className={`flex h-full cursor-pointer flex-col justify-between gap-3 rounded-lg border p-4 text-left backdrop-blur-md transition-colors duration-120 ease-out ${
                    isActive
                      ? 'border-primary bg-surface-container'
                      : 'border-outline-variant/40 bg-surface-container-low/80 hover:border-primary/50 hover:bg-surface-container'
                  } ${!isAvailable && !isActive ? 'opacity-80' : ''}`}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 font-label text-xs leading-3.5 font-medium capitalize ${getLevelBadgeClasses(
                          lesson.level,
                        )}`}
                      >
                        {lesson.level}
                      </span>

                      {!isAvailable ? (
                        <span className="inline-flex items-center gap-1 font-label text-xs leading-3.5 font-medium text-outline">
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          Planned
                        </span>
                      ) : isCompleted ? (
                        <span className="inline-flex items-center gap-1 font-label text-xs leading-3.5 font-medium text-success">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Done
                        </span>
                      ) : isInProgress ? (
                        <span className="inline-flex items-center gap-1 font-label text-xs leading-3.5 font-medium text-warning">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Opened
                        </span>
                      ) : (
                        <span className="font-label text-xs leading-3.5 font-medium text-outline">
                          Not started
                        </span>
                      )}
                    </div>

                    <h2 className="font-title text-base leading-6 font-semibold text-on-surface">
                      {lesson.title}
                    </h2>
                    <p className="font-body text-xs leading-[18px] text-on-surface-variant">
                      {lesson.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-outline-variant/30 pt-2.5">
                    <span className="font-label text-xs leading-3.5 font-medium text-on-surface-variant tabular-nums">
                      {lesson.estimatedMinutes} min read
                    </span>
                    <span
                      className={`font-label text-xs leading-3.5 font-medium ${
                        isActive ? 'text-primary' : isAvailable ? 'text-secondary' : 'text-outline'
                      }`}
                    >
                      {isActive
                        ? isAvailable
                          ? 'Reading now'
                          : 'Previewing'
                        : isAvailable
                          ? 'Read lesson'
                          : 'View syllabus'}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Individual Lesson Reading Interface matching Stitch */}
        <article
          ref={readerRef}
          aria-live="polite"
          className="flex flex-col gap-4 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md xl:sticky xl:top-6 xl:col-span-6"
        >
          {activeReaderLesson ? (
            <>
              <header className="flex flex-col gap-2 border-b border-outline-variant/30 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-label text-xs leading-3.5 font-medium capitalize ${getLevelBadgeClasses(
                        activeReaderLesson.level,
                      )}`}
                    >
                      {activeReaderLesson.level}
                    </span>
                    <span className="font-label text-xs leading-3.5 font-medium text-on-surface-variant tabular-nums">
                      Lesson {activeReaderLesson.order}
                    </span>
                  </div>
                  <span className="font-label text-xs leading-3.5 font-medium text-on-surface-variant tabular-nums">
                    {activeReaderLesson.estimatedMinutes} min read
                  </span>
                </div>

                <h2 className="font-headline text-[22px] leading-7 font-semibold tracking-[-0.15px] text-on-surface">
                  {activeReaderLesson.title}
                </h2>
                <p className="font-body text-sm leading-[21px] text-on-surface-variant">
                  {activeReaderLesson.description}
                </p>
              </header>

              {activeReaderLesson.availability === 'available' ? (
                <>
                  <MarkdownNoteView
                    sections={activeReaderLesson.sections}
                    sourcePath={activeReaderLesson.sourcePath}
                  />

                  {/* Previous / Next Live Lesson Navigation */}
                  {(prevLiveLesson || nextLiveLesson) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/30 pt-3">
                      {prevLiveLesson ? (
                        <button
                          type="button"
                          onClick={() => handleCardClick(prevLiveLesson)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 font-label text-xs font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          <span>Previous: {prevLiveLesson.title}</span>
                        </button>
                      ) : (
                        <span />
                      )}

                      {nextLiveLesson && (
                        <button
                          type="button"
                          onClick={() => handleCardClick(nextLiveLesson)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 font-label text-xs font-medium text-secondary transition-colors hover:bg-surface-container-high hover:text-on-surface"
                        >
                          <span>Next: {nextLiveLesson.title}</span>
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Footer Actions matching Stitch */}
                  <footer className="flex flex-wrap items-center justify-between gap-2.5 border-t border-outline-variant/30 pt-4">
                    <button
                      type="button"
                      onClick={() => onNavigate('playground')}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-high px-4 py-2 font-label text-sm leading-5 font-medium text-on-surface transition-colors duration-120 ease-out hover:bg-surface-container-highest"
                    >
                      <Play className="h-[18px] w-[18px]" aria-hidden="true" />
                      <span>Try in Playground</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleComplete(activeReaderLesson.id)}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 font-label text-sm leading-5 font-medium transition-colors duration-120 ease-out ${
                        isActiveCompleted
                          ? 'bg-success-container text-on-success-container hover:bg-success-container/80'
                          : 'bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary'
                      }`}
                    >
                      {isActiveCompleted ? (
                        <>
                          <CheckCircle2 className="h-[18px] w-[18px]" aria-hidden="true" />
                          <span>Completed</span>
                        </>
                      ) : (
                        <>
                          <Check className="h-[18px] w-[18px]" aria-hidden="true" />
                          <span>Mark as Completed</span>
                        </>
                      )}
                    </button>
                  </footer>
                </>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="flex items-start gap-3 rounded-md border border-outline-variant/40 bg-surface-container-lowest p-4">
                    <Lock
                      className="mt-0.5 h-5 w-5 shrink-0 text-outline"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <p className="font-title text-sm font-semibold text-on-surface">
                        Planned Curriculum Topic
                      </p>
                      <p className="font-body text-xs leading-[18px] text-on-surface-variant">
                        This lesson is on the roadmap and does not have written Markdown notes
                        yet. No placeholder lesson content has been invented.
                      </p>
                    </div>
                  </div>

                  {activeReaderLesson.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {activeReaderLesson.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-outline-variant/30 bg-surface-container px-2.5 py-1 font-code text-xs text-on-surface-variant"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <footer className="flex flex-wrap items-center justify-between gap-2.5 border-t border-outline-variant/30 pt-4">
                    <span className="font-body text-xs text-outline">
                      Target path: <code className="font-code">{activeReaderLesson.sourcePath}</code>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleTrackChange('beginner')}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary-container px-4 py-2 font-label text-sm leading-5 font-medium text-on-primary-container transition-colors hover:bg-primary hover:text-on-primary"
                    >
                      View Live Beginner Notes
                    </button>
                  </footer>
                </div>
              )}
            </>
          ) : (
            <div className="py-10 text-center">
              <p className="font-title text-sm font-semibold text-on-surface">
                Select a lesson to begin reading
              </p>
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
