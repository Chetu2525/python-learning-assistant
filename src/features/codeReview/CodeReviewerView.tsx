import { useEffect, useState } from 'react';
import {
  Bug,
  CheckCircle2,
  ClipboardCheck,
  Eraser,
  FileCode2,
  FlaskConical,
  Loader2,
  RefreshCw,
  Sparkles,
  Wand2,
  WifiOff,
} from 'lucide-react';
import type { SkillDefinition } from '@/types';
import { PythonCodeEditor } from '@/features/playground/PythonCodeEditor';
import { MessageContent } from '@/features/tutor/MessageContent';
import { checkTutorHealth } from '@/features/tutor/tutorClient';
import type { TutorHealthStatus } from '@/features/tutor/types';
import { submitCodeReview } from './reviewClient';
import type { ReviewResult } from './offlineReviewer';
import {
  DEFAULT_REVIEW_SAMPLE_ID,
  REVIEW_SAMPLES,
  getReviewSampleById,
} from './reviewSamples';

interface CodeReviewerViewProps {
  codeReviewSkill: SkillDefinition | null;
}

const SECTION_STYLE: Record<
  1 | 2 | 3 | 4,
  {
    icon: typeof CheckCircle2;
    iconClass: string;
    badgeLabel: string;
    badgeClass: string;
    borderClass: string;
  }
> = {
  1: {
    icon: CheckCircle2,
    iconClass: 'text-primary',
    badgeLabel: 'Correctness',
    badgeClass: 'bg-primary-container/30 text-primary',
    borderClass: 'border-outline-variant/40',
  },
  2: {
    icon: Bug,
    iconClass: 'text-error',
    badgeLabel: 'Bug Check',
    badgeClass: 'bg-error-container text-on-error-container',
    borderClass: 'border-error/40',
  },
  3: {
    icon: Wand2,
    iconClass: 'text-secondary',
    badgeLabel: 'Readability',
    badgeClass: 'bg-secondary-container/30 text-secondary',
    borderClass: 'border-outline-variant/40',
  },
  4: {
    icon: FlaskConical,
    iconClass: 'text-success',
    badgeLabel: 'pytest',
    badgeClass: 'bg-success-container text-on-success-container',
    borderClass: 'border-outline-variant/40',
  },
};

export function CodeReviewerView({ codeReviewSkill }: CodeReviewerViewProps) {
  const [selectedSampleId, setSelectedSampleId] = useState(DEFAULT_REVIEW_SAMPLE_ID);
  const [code, setCode] = useState(() => getReviewSampleById(DEFAULT_REVIEW_SAMPLE_ID).code);
  const [isReviewing, setIsReviewing] = useState(false);
  const [review, setReview] = useState<ReviewResult | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [health, setHealth] = useState<TutorHealthStatus>({
    mode: 'checking',
    model: 'qwen2.5-coder:3b',
    message: 'Checking local Ollama connection...',
    ollamaReachable: false,
    modelInstalled: false,
  });

  const refreshHealth = async () => {
    setHealth((prev) => ({ ...prev, mode: 'checking' }));
    const next = await checkTutorHealth();
    setHealth(next);
  };

  useEffect(() => {
    void refreshHealth();
  }, []);

  const handleSampleChange = (nextId: string) => {
    setSelectedSampleId(nextId);
    setCode(getReviewSampleById(nextId).code);
    setReview(null);
    setValidationError(null);
  };

  const handleClear = () => {
    setCode('');
    setReview(null);
    setValidationError(null);
  };

  const handleRunReview = async () => {
    if (isReviewing) return;
    if (!code.trim()) {
      setValidationError('Paste some Python code or load a sample before requesting a review.');
      return;
    }

    setValidationError(null);
    setIsReviewing(true);

    const nextReview = await submitCodeReview(code);
    setReview(nextReview);

    if (nextReview.fellBackOffline && health.mode === 'ollama') {
      setHealth((prev) => ({
        ...prev,
        mode: 'offline',
        ollamaReachable: false,
        modelInstalled: false,
        message: 'Lost connection to local Ollama. Using Offline Helper Mode.',
      }));
    }

    setIsReviewing(false);
  };

  const lineCount = code ? code.split('\n').length : 0;

  const statusLabel =
    health.mode === 'ollama'
      ? `Ollama Local • ${health.model}`
      : health.mode === 'checking'
        ? 'Checking Ollama...'
        : 'Offline Helper Mode';

  const statusColor =
    health.mode === 'ollama'
      ? 'text-success'
      : health.mode === 'checking'
        ? 'text-secondary'
        : 'text-warning';

  return (
    <div className="flex flex-col gap-6">
      {/* Header matching Stitch Code Reviewer */}
      <header className="flex flex-col gap-4">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface">
              Code Reviewer
            </h1>
            <p className="font-body text-sm leading-[21px] text-on-surface-variant">
              Paste beginner Python code for a 4-point review: correctness, bugs, one improvement, and tests.
            </p>
          </div>

          <button
            type="button"
            disabled={isReviewing}
            onClick={() => void handleRunReview()}
            className="inline-flex w-fit shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary-container px-4 py-2.5 font-label text-sm leading-5 font-medium text-on-primary-container transition-colors duration-120 ease-out hover:bg-primary hover:text-on-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isReviewing ? (
              <>
                <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
                <span>Reviewing...</span>
              </>
            ) : (
              <>
                <ClipboardCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                <span>Review My Code</span>
              </>
            )}
          </button>
        </div>

        {/* Utility Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="review-sample-select">
              Sample code selector
            </label>
            <select
              id="review-sample-select"
              value={selectedSampleId}
              onChange={(event) => handleSampleChange(event.target.value)}
              className="max-w-full cursor-pointer rounded-lg border border-outline-variant/60 bg-surface-container-low px-3 py-2 font-label text-xs leading-4 font-medium text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            >
              {REVIEW_SAMPLES.map((sample) => (
                <option key={sample.id} value={sample.id}>
                  Sample: {sample.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleClear}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-high px-3 py-2 font-label text-xs leading-4 font-medium text-on-surface transition-colors hover:bg-surface-container-highest"
            >
              <Eraser className="h-4 w-4" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-outline-variant/30 bg-surface-container-low/80 px-3 py-1.5">
            <span className={`inline-flex items-center gap-1.5 font-label text-xs font-medium ${statusColor}`}>
              {health.mode === 'offline' && <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{statusLabel}</span>
            </span>
            <button
              type="button"
              onClick={() => void refreshHealth()}
              className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-label text-[11px] text-secondary hover:bg-surface-container-high"
              title="Re-check local Ollama connection"
            >
              <RefreshCw
                className={`h-3 w-3 ${health.mode === 'checking' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Check</span>
            </button>
          </div>
        </div>
      </header>

      {/* Side-by-side Split Layout matching Stitch */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Code Input Editor */}
        <div className="flex flex-col overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container-lowest lg:col-span-6">
          <div className="flex items-center justify-between border-b border-outline-variant/30 bg-surface-container-low px-4 py-2.5">
            <span className="inline-flex items-center gap-2 font-code text-xs leading-[18px] text-on-surface">
              <FileCode2 className="h-4 w-4 text-secondary" aria-hidden="true" />
              submission.py
            </span>
            <span className="font-label text-xs text-on-surface-variant">Editable</span>
          </div>

          <PythonCodeEditor
            value={code}
            onChange={(nextValue) => {
              setCode(nextValue);
              if (validationError) setValidationError(null);
            }}
            onRunShortcut={() => void handleRunReview()}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/30 bg-surface-container-low/60 px-4 py-2 font-code text-[11px] text-outline">
            <span>Ctrl+Enter to review • Tab inserts 4 spaces</span>
            <span className="tabular-nums">
              {lineCount} {lineCount === 1 ? 'line' : 'lines'}
            </span>
          </div>
        </div>

        {/* Structured 4-Point Feedback Area */}
        <div className="flex flex-col gap-4 lg:col-span-6">
          {validationError && (
            <div className="rounded-lg border border-error/40 bg-error-container/20 px-4 py-3 font-body text-sm text-error">
              {validationError}
            </div>
          )}

          {isReviewing ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-10 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-primary" aria-hidden="true" />
              <p className="font-title text-sm font-semibold text-on-surface">
                {health.mode === 'ollama'
                  ? `Reviewing with Ollama (${health.model})...`
                  : 'Analyzing your Python code...'}
              </p>
              <p className="font-body text-xs text-on-surface-variant">
                Following the 4-point checklist from{' '}
                <code className="font-code text-primary">.github/skills/code-review/SKILL.md</code>
              </p>
            </div>
          ) : !review ? (
            <div className="flex flex-1 flex-col justify-center gap-4 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container/20 text-primary">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-title text-base font-semibold text-on-surface">
                    Ready to Review
                  </h2>
                  <p className="font-body text-xs text-on-surface-variant">
                    Click <strong className="text-on-surface">Review My Code</strong> or press{' '}
                    <code className="font-code text-primary">Ctrl+Enter</code>.
                  </p>
                </div>
              </div>

              {codeReviewSkill && (
                <div className="rounded-md border border-outline-variant/30 bg-surface-container-lowest/70 p-4">
                  <p className="mb-2 font-label text-xs font-medium text-on-surface-variant">
                    Review rubric loaded from{' '}
                    <code className="font-code text-secondary">{codeReviewSkill.sourcePath}</code>
                  </p>
                  <ol className="space-y-1.5 font-body text-xs text-on-surface-variant">
                    {codeReviewSkill.rules.map((rule, idx) => (
                      <li key={rule} className="flex items-center gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-primary-container/20 font-label text-[11px] font-semibold text-primary">
                          {idx + 1}
                        </span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Source Badge Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                <span className="font-label text-xs font-medium text-on-surface-variant">
                  4-Point Review Result
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-label text-[11px] font-medium ${
                    review.source === 'ollama'
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-warning-container text-on-warning-container'
                  }`}
                >
                  {review.source === 'ollama'
                    ? `Ollama Local • ${review.model ?? health.model}`
                    : 'Offline Helper Mode'}
                </span>
              </div>

              {review.sections.map((section) => {
                const style = SECTION_STYLE[section.number];
                const Icon = style.icon;

                const bugBadgeText =
                  section.number === 2 && review.bugCountHint !== undefined
                    ? review.bugCountHint === 0
                      ? 'No Obvious Bugs'
                      : `${review.bugCountHint} ${
                          review.bugCountHint === 1 ? 'Issue Found' : 'Issues Found'
                        }`
                    : style.badgeLabel;

                const isZeroBugs = section.number === 2 && review.bugCountHint === 0;

                return (
                  <article
                    key={section.number}
                    className={`flex flex-col gap-2.5 rounded-lg border bg-surface-container-low/80 p-4 backdrop-blur-md ${
                      isZeroBugs ? 'border-outline-variant/40' : style.borderClass
                    }`}
                  >
                    <header className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Icon
                          className={`h-5 w-5 shrink-0 ${
                            isZeroBugs ? 'text-success' : style.iconClass
                          }`}
                          aria-hidden="true"
                        />
                        <h2 className="font-title text-sm leading-5 font-semibold text-on-surface">
                          {section.number}. {section.title}
                        </h2>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-label text-[11px] font-medium ${
                          isZeroBugs
                            ? 'bg-success-container text-on-success-container'
                            : style.badgeClass
                        }`}
                      >
                        {bugBadgeText}
                      </span>
                    </header>

                    <div className="text-sm text-on-surface-variant">
                      <MessageContent content={section.content} />
                    </div>
                  </article>
                );
              })}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
