import { useEffect, useMemo, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { LearnView } from '@/features/lessons/LearnView';
import { PlaygroundView } from '@/features/playground/PlaygroundView';
import { PracticeView } from '@/features/practice/PracticeView';
import { TutorView } from '@/features/tutor/TutorView';
import { CodeReviewerView } from '@/features/codeReview/CodeReviewerView';
import { ProgressView } from '@/features/progress/ProgressView';
import {
  ROADMAP_STAGES,
  loadAllLessons,
  loadCodeReviewSkill,
} from '@/lib/contentLoader';
import {
  loadProgress,
  recordLessonAccess,
  recordQuizAttempt,
  resetProgress,
  toggleLessonCompletion,
} from '@/lib/storage';
import type { NavSection, ProgressState } from '@/types';

const VALID_SECTIONS: NavSection[] = [
  'dashboard',
  'learn',
  'playground',
  'practice',
  'tutor',
  'code-review',
  'progress',
];

function parseHashRoute(): { section: NavSection; lessonId: string | null } {
  if (typeof window === 'undefined') {
    return { section: 'dashboard', lessonId: null };
  }

  const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
  if (!rawHash) return { section: 'dashboard', lessonId: null };

  const [sectionPart, lessonPart] = rawHash.split('/');
  const section = VALID_SECTIONS.includes(sectionPart as NavSection)
    ? (sectionPart as NavSection)
    : 'dashboard';

  return {
    section,
    lessonId: section === 'learn' && lessonPart ? decodeURIComponent(lessonPart) : null,
  };
}

function writeHashRoute(section: NavSection, lessonId: string | null) {
  if (typeof window === 'undefined') return;
  const target =
    section === 'learn' && lessonId ? `#/learn/${encodeURIComponent(lessonId)}` : `#/${section}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export function App() {
  const allLessons = useMemo(() => loadAllLessons(), []);
  const liveLessons = useMemo(
    () => allLessons.filter((lesson) => lesson.availability === 'available'),
    [allLessons],
  );
  const codeReviewSkill = useMemo(() => loadCodeReviewSkill(), []);

  const initialRoute = useMemo(() => parseHashRoute(), []);
  const [activeSection, setActiveSection] = useState<NavSection>(initialRoute.section);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(initialRoute.lessonId);
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      setActiveSection(next.section);
      setSelectedLessonId(next.lessonId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = (section: NavSection) => {
    setActiveSection(section);
    if (section !== 'learn') {
      setSelectedLessonId(null);
      writeHashRoute(section, null);
    } else {
      writeHashRoute('learn', null);
      setSelectedLessonId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenLesson = (lessonId: string | null) => {
    if (!lessonId) {
      setSelectedLessonId(null);
      setActiveSection('learn');
      writeHashRoute('learn', null);
      return;
    }

    const existsLive = liveLessons.some((lesson) => lesson.id === lessonId);
    if (!existsLive) return;

    setSelectedLessonId(lessonId);
    setActiveSection('learn');
    writeHashRoute('learn', lessonId);
    setProgress((prev) => recordLessonAccess(prev, lessonId));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleComplete = (lessonId: string) => {
    setProgress((prev) => toggleLessonCompletion(prev, lessonId));
  };

  const handleSaveQuizAttempt = (topicId: string, score: number, total: number) => {
    const { next, attempt } = recordQuizAttempt(progress, topicId, score, total);
    setProgress(next);
    return attempt;
  };

  const handleResetProgress = () => {
    setProgress(resetProgress());
  };

  const completedLiveCount = liveLessons.filter((lesson) =>
    progress.completedLessonIds.includes(lesson.id),
  ).length;

  return (
    <AppShell
      activeSection={activeSection}
      onSelectSection={navigateTo}
      completedCount={completedLiveCount}
      totalLiveLessons={liveLessons.length}
      streakDays={progress.streakDays}
    >
      {activeSection === 'dashboard' && (
        <DashboardView
          lessons={allLessons}
          liveLessons={liveLessons}
          roadmapStages={ROADMAP_STAGES}
          progress={progress}
          onNavigate={navigateTo}
          onOpenLesson={handleOpenLesson}
        />
      )}

      {activeSection === 'learn' && (
        <LearnView
          lessons={allLessons}
          selectedLessonId={selectedLessonId}
          completedLessonIds={progress.completedLessonIds}
          recentLessonIds={progress.recentLessons.map((entry) => entry.lessonId)}
          onSelectLesson={handleOpenLesson}
          onToggleComplete={handleToggleComplete}
          onNavigate={navigateTo}
        />
      )}

      {activeSection === 'playground' && <PlaygroundView />}

      {activeSection === 'practice' && (
        <PracticeView
          progress={progress}
          onSaveQuizAttempt={handleSaveQuizAttempt}
        />
      )}

      {activeSection === 'tutor' && <TutorView />}

      {activeSection === 'code-review' && (
        <CodeReviewerView codeReviewSkill={codeReviewSkill} />
      )}

      {activeSection === 'progress' && (
        <ProgressView
          liveLessons={liveLessons}
          progress={progress}
          onResetProgress={handleResetProgress}
          onOpenLesson={handleOpenLesson}
          onNavigate={navigateTo}
        />
      )}
    </AppShell>
  );
}

export default App;
