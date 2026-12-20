import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HelpCircle,
  Play,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import type { ProgressState, QuizAttempt, QuizDifficulty, QuizTopic } from '@/types';
import { QUIZ_PASS_THRESHOLD_PCT, getQuizStats } from '@/lib/storage';
import { QUIZ_TOPICS, TOTAL_QUIZ_QUESTIONS } from './quizData';

interface PracticeViewProps {
  progress: ProgressState;
  onSaveQuizAttempt: (topicId: string, score: number, total: number) => QuizAttempt;
}

type DifficultyFilter = 'all' | QuizDifficulty;

const DIFFICULTY_TABS: { id: DifficultyFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function getDifficultyBadgeClasses(difficulty: QuizDifficulty): string {
  switch (difficulty) {
    case 'intermediate':
      return 'bg-secondary-container/30 text-secondary border border-secondary/30';
    case 'advanced':
      return 'bg-primary-container/30 text-primary border border-primary/30';
    case 'beginner':
    default:
      return 'bg-surface-container-high text-on-surface-variant border border-transparent';
  }
}

export function PracticeView({ progress, onSaveQuizAttempt }: PracticeViewProps) {
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedAttempt, setSubmittedAttempt] = useState<QuizAttempt | null>(null);

  const quizStats = useMemo(() => getQuizStats(progress), [progress]);

  const activeTopic: QuizTopic | null = useMemo(
    () => QUIZ_TOPICS.find((topic) => topic.id === activeTopicId) ?? null,
    [activeTopicId],
  );

  const filteredTopics = useMemo(
    () =>
      difficultyFilter === 'all'
        ? QUIZ_TOPICS
        : QUIZ_TOPICS.filter((topic) => topic.difficulty === difficultyFilter),
    [difficultyFilter],
  );

  const startTopic = (topicId: string) => {
    setActiveTopicId(topicId);
    setCurrentIndex(0);
    setAnswers({});
    setSubmittedAttempt(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const backToDashboard = () => {
    setActiveTopicId(null);
    setCurrentIndex(0);
    setAnswers({});
    setSubmittedAttempt(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const retryActiveQuiz = () => {
    setCurrentIndex(0);
    setAnswers({});
    setSubmittedAttempt(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- Results Screen ---
  if (activeTopic && submittedAttempt) {
    const passed = submittedAttempt.passed;

    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={backToDashboard}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-high px-3.5 py-2 font-label text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-highest"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Practice Topics</span>
          </button>

          <button
            type="button"
            onClick={retryActiveQuiz}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary-container px-4 py-2 font-label text-sm font-medium text-on-primary-container transition-colors hover:bg-primary hover:text-on-primary"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Retry Quiz</span>
          </button>
        </div>

        {/* Summary Card */}
        <section
          className={`flex flex-col justify-between gap-6 rounded-lg border p-6 backdrop-blur-md md:flex-row md:items-center ${
            passed
              ? 'border-success/40 bg-success-container/15'
              : 'border-warning/40 bg-warning-container/15'
          }`}
        >
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 font-label text-xs font-medium capitalize ${getDifficultyBadgeClasses(
                  activeTopic.difficulty,
                )}`}
              >
                {activeTopic.difficulty}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-label text-xs font-medium ${
                  passed
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-warning-container text-on-warning-container'
                }`}
              >
                {passed ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Passed • Practice Set Completed
                  </>
                ) : (
                  <>
                    <Target className="h-3.5 w-3.5" aria-hidden="true" />
                    Needs Retry ({QUIZ_PASS_THRESHOLD_PCT}% required)
                  </>
                )}
              </span>
            </div>

            <h1 className="font-headline text-2xl font-bold text-on-surface">
              {activeTopic.title} — Quiz Results
            </h1>
            <p className="font-body text-sm text-on-surface-variant">
              {passed
                ? 'Great job! Your score has been saved and this practice set is now marked completed.'
                : 'Your attempt has been saved so you can track progress. Review the explanations below and try again anytime.'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-4">
            <div className="rounded-lg border border-outline-variant/40 bg-surface-container-low px-5 py-4 text-center">
              <p className="font-label text-xs text-on-surface-variant">Score</p>
              <p className="mt-0.5 font-headline text-2xl font-bold text-on-surface tabular-nums">
                {submittedAttempt.score} / {submittedAttempt.total}
              </p>
            </div>
            <div className="rounded-lg border border-outline-variant/40 bg-surface-container-low px-5 py-4 text-center">
              <p className="font-label text-xs text-on-surface-variant">Percentage</p>
              <p
                className={`mt-0.5 font-headline text-2xl font-bold tabular-nums ${
                  passed ? 'text-success' : 'text-warning'
                }`}
              >
                {submittedAttempt.percentage}%
              </p>
            </div>
          </div>
        </section>

        {/* Question-by-question Review */}
        <section className="flex flex-col gap-4">
          <h2 className="font-headline text-lg font-semibold text-on-surface">
            Answer Review
          </h2>

          <div className="flex flex-col gap-3">
            {activeTopic.questions.map((question, idx) => {
              const selectedIdx = answers[question.id];
              const isCorrect = selectedIdx === question.correctIndex;

              return (
                <article
                  key={question.id}
                  className="flex flex-col gap-3 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-title text-sm font-semibold text-on-surface">
                      {idx + 1}. {question.question}
                    </p>
                    {isCorrect ? (
                      <span className="inline-flex shrink-0 items-center gap-1 font-label text-xs font-medium text-success">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Correct
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 font-label text-xs font-medium text-error">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Incorrect
                      </span>
                    )}
                  </div>

                  {question.code && (
                    <pre className="overflow-x-auto rounded-md border border-outline-variant/40 bg-surface-container-lowest p-3 font-code text-xs leading-relaxed text-on-surface">
                      <code>{question.code}</code>
                    </pre>
                  )}

                  <div className="flex flex-col gap-1 font-body text-xs text-on-surface-variant">
                    <p>
                      Your answer:{' '}
                      <span
                        className={`font-code font-medium ${
                          isCorrect ? 'text-success' : 'text-error'
                        }`}
                      >
                        {OPTION_LETTERS[selectedIdx]}) {question.options[selectedIdx]}
                      </span>
                    </p>
                    {!isCorrect && (
                      <p>
                        Correct answer:{' '}
                        <span className="font-code font-medium text-success">
                          {OPTION_LETTERS[question.correctIndex]}){' '}
                          {question.options[question.correctIndex]}
                        </span>
                      </p>
                    )}
                    <p className="mt-1 text-on-surface-variant">{question.explanation}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // --- Active Quiz Runner (matches Stitch Interactive MCQ layout) ---
  if (activeTopic) {
    const question = activeTopic.questions[currentIndex];
    const totalQuestions = activeTopic.questions.length;
    const selectedOption = answers[question.id];
    const isAnswered = selectedOption !== undefined;
    const isCorrect = isAnswered && selectedOption === question.correctIndex;

    const answeredCount = activeTopic.questions.filter(
      (q) => answers[q.id] !== undefined,
    ).length;
    const correctSoFar = activeTopic.questions.filter(
      (q) => answers[q.id] === q.correctIndex,
    ).length;
    const accuracySoFar =
      answeredCount > 0 ? Math.round((correctSoFar / answeredCount) * 100) : null;
    const allAnswered = answeredCount === totalQuestions;

    const handleSelectOption = (optionIndex: number) => {
      if (isAnswered) return; // Lock answer to show honest instant feedback
      setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }));
    };

    const handleSubmitQuiz = () => {
      if (!allAnswered) return;
      const attempt = onSaveQuizAttempt(activeTopic.id, correctSoFar, totalQuestions);
      setSubmittedAttempt(attempt);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
      <div className="flex flex-col gap-6">
        <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <button
              type="button"
              onClick={backToDashboard}
              className="mb-2 inline-flex cursor-pointer items-center gap-1.5 font-label text-xs font-medium text-secondary hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Practice Topics
            </button>
            <h1 className="font-headline text-2xl font-bold text-on-surface">
              {activeTopic.title}
            </h1>
          </div>

          <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-outline-variant/40 bg-surface-container-low px-3 py-1.5 font-label text-xs font-medium text-on-surface-variant tabular-nums">
            <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            ~{activeTopic.estimatedMinutes} min • {QUIZ_PASS_THRESHOLD_PCT}% to pass
          </span>
        </header>

        <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Question Card (lg:col-span-8) */}
          <article className="flex flex-col gap-4 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md lg:col-span-8">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 font-label text-xs font-medium capitalize ${getDifficultyBadgeClasses(
                  activeTopic.difficulty,
                )}`}
              >
                {activeTopic.difficulty} • Question {currentIndex + 1} of {totalQuestions}
              </span>
              <span className="font-label text-xs font-medium text-on-surface-variant tabular-nums">
                Score:{' '}
                <strong className="text-on-surface">
                  {correctSoFar} / {answeredCount}
                </strong>
              </span>
            </header>

            <h2 className="font-headline text-lg leading-6 font-semibold text-on-surface">
              {question.question}
            </h2>

            {question.code && (
              <pre className="overflow-x-auto rounded-md border border-outline-variant/40 bg-surface-container-lowest p-4 font-code text-[13px] leading-relaxed text-on-surface">
                <code>{question.code}</code>
              </pre>
            )}

            {/* 4 Options */}
            <div className="flex flex-col gap-2">
              {question.options.map((option, optIdx) => {
                const isSelected = selectedOption === optIdx;
                const isRightOption = optIdx === question.correctIndex;

                let optionClasses =
                  'border-outline-variant/40 bg-surface-container hover:border-primary/50 text-on-surface';

                if (isAnswered) {
                  if (isRightOption) {
                    optionClasses = 'border-success bg-success-container/40 text-on-surface';
                  } else if (isSelected && !isRightOption) {
                    optionClasses = 'border-error bg-error-container/40 text-on-surface';
                  } else {
                    optionClasses =
                      'border-outline-variant/30 bg-surface-container/60 text-on-surface-variant';
                  }
                }

                return (
                  <button
                    key={optIdx}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelectOption(optIdx)}
                    className={`flex w-full items-center justify-between gap-3 rounded-md border p-4 text-left font-code text-[13px] leading-5 transition-colors duration-120 ease-out ${
                      isAnswered ? 'cursor-default' : 'cursor-pointer'
                    } ${optionClasses}`}
                  >
                    <span>
                      {OPTION_LETTERS[optIdx]}) {option}
                    </span>
                    {isAnswered && isRightOption && (
                      <CheckCircle2
                        className="h-4.5 w-4.5 shrink-0 text-success"
                        aria-hidden="true"
                      />
                    )}
                    {isAnswered && isSelected && !isRightOption && (
                      <XCircle className="h-4.5 w-4.5 shrink-0 text-error" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Feedback Box matching Stitch */}
            {isAnswered && (
              <div
                role="status"
                className={`flex items-start gap-2.5 rounded-md border p-4 ${
                  isCorrect
                    ? 'border-success/40 bg-success-container/20'
                    : 'border-error/40 bg-error-container/20'
                }`}
              >
                {isCorrect ? (
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-success"
                    aria-hidden="true"
                  />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-error" aria-hidden="true" />
                )}
                <div>
                  <p
                    className={`font-title text-sm font-semibold ${
                      isCorrect ? 'text-success' : 'text-error'
                    }`}
                  >
                    {isCorrect
                      ? `Correct! ${OPTION_LETTERS[question.correctIndex]}) ${question.options[question.correctIndex]}`
                      : `Not quite — correct answer is ${OPTION_LETTERS[question.correctIndex]}) ${question.options[question.correctIndex]}`}
                  </p>
                  <p className="mt-1 font-body text-xs leading-[18px] text-on-surface-variant">
                    {question.explanation}
                  </p>
                </div>
              </div>
            )}

            {/* Navigation Footer */}
            <footer className="flex flex-wrap items-center justify-between gap-2.5 border-t border-outline-variant/30 pt-4">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-high px-4 py-2 font-label text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-highest disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {currentIndex < totalQuestions - 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIndex((prev) => Math.min(totalQuestions - 1, prev + 1))
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-high px-4 py-2 font-label text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-highest"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}

                {(currentIndex === totalQuestions - 1 || allAnswered) && (
                  <button
                    type="button"
                    disabled={!allAnswered}
                    onClick={handleSubmitQuiz}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary-container px-4 py-2 font-label text-sm font-medium text-on-primary-container transition-colors hover:bg-primary hover:text-on-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {allAnswered
                        ? 'Submit Quiz'
                        : `Submit Quiz (${answeredCount}/${totalQuestions})`}
                    </span>
                  </button>
                )}
              </div>
            </footer>
          </article>

          {/* Session Performance Sidebar matching Stitch */}
          <aside className="flex flex-col gap-4 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md lg:col-span-4">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Session Performance
            </h2>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-md border border-outline-variant/30 bg-surface-container p-3">
                <p className="font-label text-xs text-on-surface-variant">Accuracy</p>
                <p className="mt-0.5 font-headline text-[22px] font-semibold text-success tabular-nums">
                  {accuracySoFar !== null ? `${accuracySoFar}%` : '—'}
                </p>
              </div>
              <div className="rounded-md border border-outline-variant/30 bg-surface-container p-3">
                <p className="font-label text-xs text-on-surface-variant">Answered</p>
                <p className="mt-0.5 font-headline text-[22px] font-semibold text-primary tabular-nums">
                  {answeredCount} / {totalQuestions}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 font-label text-xs font-medium text-on-surface-variant">
                Questions
              </p>
              <div className="flex flex-wrap gap-2">
                {activeTopic.questions.map((q, idx) => {
                  const ans = answers[q.id];
                  const isCurrent = idx === currentIndex;
                  let pillClass =
                    'border-outline-variant/40 bg-surface-container text-on-surface-variant hover:border-primary/50';
                  if (ans !== undefined) {
                    pillClass =
                      ans === q.correctIndex
                        ? 'border-success/50 bg-success-container/40 text-success'
                        : 'border-error/50 bg-error-container/40 text-error';
                  }
                  if (isCurrent) {
                    pillClass += ' ring-2 ring-primary';
                  }

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border font-label text-xs font-semibold tabular-nums transition ${pillClass}`}
                      aria-label={`Go to question ${idx + 1}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="font-body text-xs leading-[18px] text-on-surface-variant">
              Answer all {totalQuestions} questions and submit to save this attempt. Score at least{' '}
              <strong className="text-on-surface">{QUIZ_PASS_THRESHOLD_PCT}%</strong> to mark this
              practice set as completed.
            </p>
          </aside>
        </section>
      </div>
    );
  }

  // --- Practice Dashboard (Default View) ---
  return (
    <div className="flex flex-col gap-6">
      {/* Header matching Stitch */}
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface">
            Practice &amp; Quizzes
          </h1>
          <p className="font-body text-sm leading-[21px] text-on-surface-variant">
            Test your Python understanding with beginner-friendly MCQs and instant explanations.
          </p>
        </div>

        {/* Difficulty Filters matching Stitch */}
        <div
          role="tablist"
          aria-label="Difficulty filter"
          className="inline-flex w-fit flex-wrap items-center gap-1 rounded-md border border-outline-variant/40 bg-surface-container-lowest p-1"
        >
          {DIFFICULTY_TABS.map((tab) => {
            const isSelected = difficultyFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setDifficultyFilter(tab.id)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 font-label text-xs leading-4 font-medium transition-colors duration-120 ease-out ${
                  isSelected
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Real Practice Statistics Row */}
      <section
        aria-label="Practice statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <article className="flex flex-col justify-between gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="font-title text-sm font-semibold text-on-surface-variant">
              Available Questions
            </span>
            <HelpCircle className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>
          <p className="font-headline text-2xl font-bold text-on-surface tabular-nums">
            {TOTAL_QUIZ_QUESTIONS}
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            Across {QUIZ_TOPICS.length} Python topics
          </p>
        </article>

        <article className="flex flex-col justify-between gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="font-title text-sm font-semibold text-on-surface-variant">
              Completed Sets
            </span>
            <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
          </div>
          <p className="font-headline text-2xl font-bold text-on-surface tabular-nums">
            {quizStats.completedTopicIds.size} / {QUIZ_TOPICS.length}
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            Requires {QUIZ_PASS_THRESHOLD_PCT}% or higher
          </p>
        </article>

        <article className="flex flex-col justify-between gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="font-title text-sm font-semibold text-on-surface-variant">
              Quiz Attempts
            </span>
            <ClipboardCheck className="h-5 w-5 text-secondary" aria-hidden="true" />
          </div>
          <p className="font-headline text-2xl font-bold text-on-surface tabular-nums">
            {quizStats.totalAttempts}
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            Saved locally in browser
          </p>
        </article>

        <article className="flex flex-col justify-between gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="font-title text-sm font-semibold text-on-surface-variant">
              Average Score
            </span>
            <Award className="h-5 w-5 text-warning" aria-hidden="true" />
          </div>
          <p className="font-headline text-2xl font-bold text-on-surface tabular-nums">
            {quizStats.averagePct !== null ? `${quizStats.averagePct}%` : '—'}
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            {quizStats.totalAttempts > 0
              ? 'Across all saved attempts'
              : 'Complete a quiz to see score'}
          </p>
        </article>
      </section>

      {/* Topic Practice Cards Grid matching Stitch card aesthetic */}
      <section className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredTopics.map((topic) => {
          const isCompleted = quizStats.completedTopicIds.has(topic.id);
          const bestPct = quizStats.bestPctByTopic[topic.id];
          const attemptCount = quizStats.attemptCountByTopic[topic.id] ?? 0;

          const statusLabel = isCompleted
            ? 'Completed'
            : attemptCount > 0
              ? 'Needs Retry'
              : 'Not started';
          const statusClass = isCompleted
            ? 'text-success'
            : attemptCount > 0
              ? 'text-warning'
              : 'text-outline';

          return (
            <article
              key={topic.id}
              className="flex h-full flex-col justify-between gap-4 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6 backdrop-blur-md transition-colors duration-120 ease-out hover:border-primary/50 hover:bg-surface-container"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-label text-xs font-medium capitalize ${getDifficultyBadgeClasses(
                      topic.difficulty,
                    )}`}
                  >
                    {topic.difficulty}
                  </span>
                  <span className={`font-label text-xs font-medium ${statusClass}`}>
                    {statusLabel}
                  </span>
                </div>

                <h2 className="mt-1 font-title text-base leading-6 font-semibold text-on-surface">
                  {topic.title}
                </h2>
                <p className="font-body text-xs leading-[18px] text-on-surface-variant">
                  {topic.description}
                </p>
              </div>

              <div className="flex flex-col gap-3 border-t border-outline-variant/30 pt-3">
                <div className="flex items-center justify-between gap-2 font-label text-xs text-on-surface-variant tabular-nums">
                  <span>
                    {topic.questions.length} questions • ~{topic.estimatedMinutes} min
                  </span>
                  {bestPct !== undefined && (
                    <span className={isCompleted ? 'text-success' : 'text-warning'}>
                      Best: {bestPct}%
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => startTopic(topic.id)}
                  className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 font-label text-sm font-medium transition-colors duration-120 ease-out ${
                    isCompleted
                      ? 'border border-outline-variant/40 bg-surface-container-high text-on-surface hover:bg-surface-container-highest'
                      : 'bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary'
                  }`}
                >
                  {attemptCount > 0 ? (
                    <>
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>Retry Quiz</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      <span>Start Quiz</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
