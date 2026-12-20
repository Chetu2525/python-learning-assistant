import {
  CheckCircle2,
  ClipboardCheck,
  Code2,
  FileCode2,
  Flame,
  RotateCcw,
  Sparkles,
  Terminal,
  TrendingUp,
} from 'lucide-react';
import type { LessonRecord, NavSection, ProgressState, SkillDefinition } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';

interface ModulePreviewViewProps {
  section: Exclude<NavSection, 'dashboard' | 'learn'>;
  liveLessons: LessonRecord[];
  progress: ProgressState;
  codeReviewSkill: SkillDefinition | null;
  onResetProgress: () => void;
  onOpenLesson: (lessonId: string) => void;
}

interface PreviewConfig {
  title: string;
  phase: string;
  description: string;
  icon: typeof Terminal;
  highlights: string[];
}

const PREVIEW_CONFIGS: Record<
  Exclude<NavSection, 'dashboard' | 'learn' | 'progress'>,
  PreviewConfig
> = {
  playground: {
    title: 'Interactive Python Playground',
    phase: 'Planned for Phase 2',
    description:
      'Execute real Python 3 right inside your browser using Pyodide (WebAssembly) — safe, sandboxed, and requiring zero local Python installation.',
    icon: Terminal,
    highlights: [
      'Syntax-highlighted Python code editor with sample snippets',
      'Browser-based execution via Pyodide Web Worker',
      'Captured stdout, stderr, and friendly error formatting',
      'One-click "Load Lesson Example" integration',
    ],
  },
  practice: {
    title: 'Practice Exercises & MCQ Quizzes',
    phase: 'Planned for Phase 3',
    description:
      'Reinforce every Python topic with bite-sized coding challenges validated in Pyodide and interactive multiple-choice quizzes with clear explanations.',
    icon: ClipboardCheck,
    highlights: [
      'Topic-mapped beginner-to-advanced MCQ quiz banks',
      'Hands-on coding exercises with starter code and hints',
      'Automated test assertions running safely in-browser',
      'Instant score tracking synced to localStorage',
    ],
  },
  tutor: {
    title: 'AI-Powered Python Tutor',
    phase: 'Planned for Phase 4',
    description:
      'Ask questions in plain English and receive step-by-step explanations powered by the Gemini API through a secure backend proxy.',
    icon: Sparkles,
    highlights: [
      'Lesson-aware tutoring anchored to your current topic',
      'Secure server-side Gemini API proxy (no keys in frontend)',
      'Simple beginner explanations with runnable examples',
      'Graceful setup prompt when no API key is configured',
    ],
  },
  'code-review': {
    title: 'AI Code Review & Error Explainer',
    phase: 'Planned for Phase 4',
    description:
      'Review beginner Python snippets and tracebacks automatically using your preserved repository skill contract.',
    icon: Code2,
    highlights: [
      'Reads .github/skills/code-review/SKILL.md directly',
      'Strict 4-point numbered-list feedback format',
      'Beginner-friendly bug detection and traceback explanations',
      'Clear test suggestions for every reviewed snippet',
    ],
  },
};

export function ModulePreviewView({
  section,
  liveLessons,
  progress,
  codeReviewSkill,
  onResetProgress,
  onOpenLesson,
}: ModulePreviewViewProps) {
  if (section === 'progress') {
    const completedSet = new Set(progress.completedLessonIds);
    const completedCount = liveLessons.filter((l) => completedSet.has(l.id)).length;
    const pct = liveLessons.length > 0 ? Math.round((completedCount / liveLessons.length) * 100) : 0;

    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Notes Completed</span>
              <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {completedCount} / {liveLessons.length}
            </p>
            <ProgressBar value={pct} className="mt-3" />
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Current Streak</span>
              <Flame className="h-4.5 w-4.5 text-amber-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {progress.streakDays} {progress.streakDays === 1 ? 'day' : 'days'}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {progress.lastActiveDate
                ? `Last active: ${progress.lastActiveDate}`
                : 'No activity recorded yet'}
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Storage Mode</span>
              <TrendingUp className="h-4.5 w-4.5 text-violet-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">localStorage</p>
            <p className="mt-2 text-xs text-slate-500">Persists locally in your browser</p>
          </Card>
        </div>

        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Core Beginner Checklist</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Quiz scores and exercise analytics will appear here in Phase 3.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={onResetProgress}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Local Progress
            </Button>
          </div>

          <div className="mt-4 divide-y divide-slate-800/70">
            {liveLessons.map((lesson) => {
              const done = completedSet.has(lesson.id);
              return (
                <div
                  key={lesson.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2
                      className={`h-4.5 w-4.5 ${
                        done ? 'text-emerald-400' : 'text-slate-600'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-100">{lesson.title}</p>
                      <p className="text-xs text-slate-500">{lesson.sourcePath}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={done ? 'emerald' : 'slate'}>
                      {done ? 'Completed' : 'Pending'}
                    </Badge>
                    <Button variant="ghost" size="sm" onClick={() => onOpenLesson(lesson.id)}>
                      Open
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    );
  }

  const config = PREVIEW_CONFIGS[section];
  const Icon = config.icon;

  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden border-violet-500/20 p-6 sm:p-8">
        <div
          className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-violet-600/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-500/20 to-blue-500/20 text-violet-200">
            <Icon className="h-6 w-6" />
          </span>

          <div className="space-y-3">
            <Badge variant="blue">{config.phase}</Badge>
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {config.title}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              {config.description}
            </p>
          </div>
        </div>

        <div className="relative mt-6 grid gap-3 sm:grid-cols-2">
          {config.highlights.map((item) => (
            <div
              key={item}
              className="flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-slate-900/50 p-3.5 text-sm text-slate-300"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </Card>

      {section === 'code-review' && codeReviewSkill && (
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
            <div className="flex items-center gap-2.5">
              <FileCode2 className="h-4.5 w-4.5 text-violet-300" />
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Preserved Skill Definition: <code>{codeReviewSkill.name}</code>
                </h3>
                <p className="text-xs text-slate-400">{codeReviewSkill.description}</p>
              </div>
            </div>
            <Badge variant="emerald">Read-Only Preview</Badge>
          </div>

          <ol className="mt-4 space-y-2.5">
            {codeReviewSkill.rules.map((rule, idx) => (
              <li
                key={rule}
                className="flex items-start gap-3 rounded-xl border border-slate-800/70 bg-slate-900/40 px-4 py-3 text-sm text-slate-200"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-xs font-semibold text-violet-300">
                  {idx + 1}
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ol>

          <p className="mt-4 text-xs text-slate-400">
            Format instruction:{' '}
            <span className="font-medium text-blue-300">{codeReviewSkill.outputFormat}</span> ·
            Source:{' '}
            <code className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[11px] text-slate-300">
              {codeReviewSkill.sourcePath}
            </code>
          </p>
        </Card>
      )}
    </div>
  );
}
