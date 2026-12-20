import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Eraser,
  FileCode2,
  Loader2,
  Play,
  RotateCcw,
  Square,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_EXAMPLE_ID,
  PLAYGROUND_EXAMPLES,
  getExampleById,
} from './examples';
import { PythonCodeEditor } from './PythonCodeEditor';
import { usePyodideRunner } from './usePyodideRunner';

/**
 * Provides a short beginner-friendly tip for common Python exception names.
 */
function getFriendlyErrorHint(errorText: string): string | null {
  if (errorText.includes('ZeroDivisionError')) {
    return 'Tip: You tried dividing by zero. Check your denominator before using / or //.';
  }
  if (errorText.includes('IndentationError')) {
    return 'Tip: Python uses indentation to group code blocks. Check spaces after :, if, for, or def.';
  }
  if (errorText.includes('SyntaxError')) {
    return 'Tip: Check for missing quotes, colons (:), or unmatched parentheses on the indicated line.';
  }
  if (errorText.includes('NameError')) {
    return 'Tip: A variable or function name was used before being defined, or it may have a typo.';
  }
  if (errorText.includes('TypeError')) {
    return 'Tip: Check the data types you are combining or the arguments passed to a function.';
  }
  if (errorText.includes('IndexError')) {
    return 'Tip: List indices start at 0 and stop at len(items) - 1.';
  }
  if (errorText.includes('KeyError')) {
    return 'Tip: That dictionary key does not exist. Try dict.get(key) for a safe lookup.';
  }
  if (errorText.includes('ValueError')) {
    return 'Tip: The type is right, but the value itself is invalid (e.g. int("abc")).';
  }
  return null;
}

export function PlaygroundView() {
  const [selectedExampleId, setSelectedExampleId] = useState(DEFAULT_EXAMPLE_ID);
  const [code, setCode] = useState(() => getExampleById(DEFAULT_EXAMPLE_ID).code);
  const [copied, setCopied] = useState(false);

  const {
    status,
    pythonVersion,
    initError,
    result,
    runCode,
    stopExecution,
    clearOutput,
  } = usePyodideRunner();

  const isRunning = status === 'running';
  const isLoadingRuntime = status === 'loading';
  const lineCount = code ? code.split('\n').length : 0;

  const handleSelectExample = (nextId: string) => {
    setSelectedExampleId(nextId);
    setCode(getExampleById(nextId).code);
    clearOutput();
  };

  const handleReset = () => {
    setCode(getExampleById(selectedExampleId).code);
    clearOutput();
  };

  const handleClearEditor = () => {
    setCode('');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  const handleRun = () => {
    if (isRunning) return;
    runCode(code);
  };

  const activeError = result.error ?? initError;
  const errorHint = activeError ? getFriendlyErrorHint(activeError) : null;

  const runtimeLabel =
    status === 'loading'
      ? 'Loading Pyodide...'
      : status === 'running'
        ? 'Running...'
        : status === 'error'
          ? 'Runtime Error'
          : pythonVersion
            ? `Python ${pythonVersion} • Ready`
            : 'Pyodide (In-Browser)';

  return (
    <div className="flex flex-col gap-6">
      {/* Top Toolbar matching Stitch Code Playground */}
      <header className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface">
            Code Playground
          </h1>
          <p className="font-body text-sm leading-[21px] text-on-surface-variant">
            Interactive browser-based Python sandbox powered by Pyodide with live output and diagnostics.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="example-select">
              Example code selector
            </label>
            <select
              id="example-select"
              value={selectedExampleId}
              onChange={(event) => handleSelectExample(event.target.value)}
              className="max-w-full cursor-pointer rounded-lg border border-outline-variant/60 bg-surface-container-low px-3 py-2 font-label text-xs leading-4 font-medium text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            >
              {PLAYGROUND_EXAMPLES.map((example) => (
                <option key={example.id} value={example.id}>
                  Example: {example.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleClearEditor}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-high px-3 py-2 font-label text-sm leading-5 font-medium text-on-surface transition-colors duration-120 ease-out hover:bg-surface-container-highest"
              title="Clear code editor"
            >
              <Eraser className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Clear</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-high px-3 py-2 font-label text-sm leading-5 font-medium text-on-surface transition-colors duration-120 ease-out hover:bg-surface-container-highest"
              title="Reset to selected example"
            >
              <RotateCcw className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-high px-3 py-2 font-label text-sm leading-5 font-medium text-on-surface transition-colors duration-120 ease-out hover:bg-surface-container-highest"
            >
              {copied ? (
                <>
                  <Check className="h-[18px] w-[18px] text-success" aria-hidden="true" />
                  <span className="text-success">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-[18px] w-[18px]" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>

            {isRunning ? (
              <button
                type="button"
                onClick={stopExecution}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-error-container px-4 py-2 font-label text-sm leading-5 font-medium text-on-error-container transition-colors duration-120 ease-out hover:bg-error hover:text-on-error"
              >
                <Square className="h-4 w-4" aria-hidden="true" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRun}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-secondary-container px-4 py-2 font-label text-sm leading-5 font-medium text-on-secondary-container transition-colors duration-120 ease-out hover:bg-secondary hover:text-on-secondary"
              >
                {isLoadingRuntime ? (
                  <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
                ) : (
                  <Play className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
                <span>Run Code</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Editor + Output Split matching Stitch */}
      <section className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        {/* Python Code Editor */}
        <div className="flex flex-col overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container-lowest lg:col-span-7">
          <div className="flex items-center justify-between border-b border-outline-variant/30 bg-surface-container-low px-4 py-2.5">
            <div className="flex items-center gap-2">
              <FileCode2 className="h-[18px] w-[18px] text-secondary" aria-hidden="true" />
              <span className="font-code text-xs leading-[18px] text-on-surface">main.py</span>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 font-label text-xs leading-3.5 font-medium ${
                status === 'error'
                  ? 'text-error'
                  : status === 'ready'
                    ? 'text-success'
                    : 'text-on-surface-variant'
              }`}
            >
              {(status === 'loading' || status === 'running') && (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              )}
              <span>{runtimeLabel}</span>
            </span>
          </div>

          <PythonCodeEditor
            value={code}
            onChange={setCode}
            onRunShortcut={handleRun}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/30 bg-surface-container-low/60 px-4 py-2 font-code text-[11px] text-outline">
            <span>Ctrl+Enter to run · Tab inserts 4 spaces</span>
            <span className="tabular-nums">
              {lineCount} {lineCount === 1 ? 'line' : 'lines'} · {code.length} chars
            </span>
          </div>
        </div>

        {/* Output Console & Diagnostics Stack */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Output Console */}
          <section className="flex min-h-[240px] flex-1 flex-col overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container-lowest">
            <header className="flex items-center justify-between gap-2 border-b border-outline-variant/30 bg-surface-container-low px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Terminal className="h-[18px] w-[18px] text-success" aria-hidden="true" />
                <h2 className="font-title text-sm leading-5 font-semibold text-on-surface">
                  Output Console
                </h2>
              </div>

              <div className="flex items-center gap-2.5">
                {result.hasRun && (
                  <span className="font-code text-xs leading-[18px] text-on-surface-variant tabular-nums">
                    {result.durationMs} ms
                  </span>
                )}
                <button
                  type="button"
                  onClick={clearOutput}
                  className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 font-label text-xs leading-3.5 font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
                  title="Clear output console"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-auto p-4 font-code text-[13px] leading-relaxed">
              {isRunning ? (
                <div className="flex items-center gap-2 text-secondary">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>
                    {pythonVersion
                      ? 'Executing Python code...'
                      : 'Initializing Pyodide runtime and executing code...'}
                  </span>
                </div>
              ) : !result.hasRun ? (
                <p className="font-body text-sm text-outline">
                  No output yet. Click <span className="text-on-surface">Run Code</span> or press{' '}
                  <code className="rounded bg-surface-container px-1.5 py-0.5 font-code text-xs text-primary">
                    Ctrl+Enter
                  </code>{' '}
                  to run your Python program in the browser.
                </p>
              ) : (
                <pre className="whitespace-pre-wrap break-words text-on-surface">
                  {result.stdout ? (
                    result.stdout
                  ) : (
                    <span className="text-outline">(No standard output)</span>
                  )}
                  {result.stderr ? (
                    <span className="mt-2 block text-warning">{result.stderr}</span>
                  ) : null}
                  <span
                    className={`mt-4 block text-xs ${
                      result.error ? 'text-error' : 'text-outline'
                    }`}
                  >
                    {result.error
                      ? 'Process finished with errors'
                      : 'Process finished with exit code 0'}
                  </span>
                </pre>
              )}
            </div>
          </section>

          {/* Diagnostics & Errors */}
          <section className="flex flex-col overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container-low/80 backdrop-blur-md">
            <header className="flex items-center justify-between gap-2 border-b border-outline-variant/30 px-4 py-2.5">
              <div className="flex items-center gap-2">
                {activeError ? (
                  <AlertCircle className="h-[18px] w-[18px] text-error" aria-hidden="true" />
                ) : (
                  <CheckCircle2
                    className={`h-[18px] w-[18px] ${
                      result.hasRun ? 'text-success' : 'text-outline'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <h2 className="font-title text-sm leading-5 font-semibold text-on-surface">
                  Diagnostics &amp; Errors
                </h2>
              </div>

              {activeError ? (
                <span className="rounded-full bg-error-container px-2 py-0.5 font-label text-xs leading-3.5 font-medium text-on-error-container">
                  Exception
                </span>
              ) : result.hasRun ? (
                <span className="rounded-full bg-success-container px-2 py-0.5 font-label text-xs leading-3.5 font-medium text-on-success-container">
                  No Errors
                </span>
              ) : (
                <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-label text-xs leading-3.5 font-medium text-on-surface-variant">
                  Ready
                </span>
              )}
            </header>

            {activeError ? (
              <div className="flex flex-col gap-2.5 bg-error-container/20 p-4 font-code text-xs leading-[18px] text-error">
                <pre className="overflow-x-auto whitespace-pre-wrap break-words">
                  {activeError}
                </pre>
                {errorHint && (
                  <p className="rounded-md border border-error/25 bg-surface-container-lowest/70 px-3 py-2 font-body text-xs text-on-surface-variant">
                    {errorHint}
                  </p>
                )}
              </div>
            ) : result.hasRun ? (
              <div className="p-4 font-code text-xs leading-[18px] text-on-surface-variant">
                Syntax check passed. No runtime exceptions detected.
              </div>
            ) : (
              <div className="p-4 font-body text-xs leading-[18px] text-outline">
                Runtime errors and Python tracebacks will appear here after execution.
              </div>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
