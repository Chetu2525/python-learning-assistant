import { useCallback, useEffect, useRef, useState } from 'react';

export type RuntimeStatus = 'idle' | 'loading' | 'ready' | 'running' | 'error';

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  error: string | null;
  durationMs: number;
  hasRun: boolean;
}

const EXECUTION_TIMEOUT_MS = 10_000;

interface WorkerMessage {
  type: 'loading' | 'ready' | 'init-error' | 'result';
  id?: number;
  pythonVersion?: string;
  stdout?: string;
  stderr?: string;
  error?: string | null;
  durationMs?: number;
}

const EMPTY_RESULT: ExecutionResult = {
  stdout: '',
  stderr: '',
  error: null,
  durationMs: 0,
  hasRun: false,
};

export function usePyodideRunner() {
  const [status, setStatus] = useState<RuntimeStatus>('idle');
  const [pythonVersion, setPythonVersion] = useState<string | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const [result, setResult] = useState<ExecutionResult>(EMPTY_RESULT);

  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const activeRunIdRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const disposeWorker = useCallback(() => {
    clearTimer();
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    activeRunIdRef.current = null;
  }, [clearTimer]);

  const spawnWorker = useCallback((): Worker => {
    if (workerRef.current) return workerRef.current;

    const worker = new Worker(
      new URL('../../lib/pyodideWorker.ts', import.meta.url),
      { type: 'module' },
    );

    worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
      const msg = event.data;

      if (msg.type === 'loading') {
        setInitError(null);
        setStatus((prev) => (prev === 'running' ? 'running' : 'loading'));
        return;
      }

      if (msg.type === 'ready') {
        setPythonVersion(msg.pythonVersion ?? '3.12');
        setInitError(null);
        setStatus((prev) => (prev === 'running' ? 'running' : 'ready'));
        return;
      }

      if (msg.type === 'init-error') {
        clearTimer();
        activeRunIdRef.current = null;
        setInitError(
          msg.error ??
            'Could not load Pyodide. Check your internet connection and try again.',
        );
        setStatus('error');
        return;
      }

      if (msg.type === 'result' && msg.id === activeRunIdRef.current) {
        clearTimer();
        activeRunIdRef.current = null;
        setResult({
          stdout: msg.stdout ?? '',
          stderr: msg.stderr ?? '',
          error: msg.error ?? null,
          durationMs: msg.durationMs ?? 0,
          hasRun: true,
        });
        setStatus('ready');
      }
    };

    worker.onerror = (event) => {
      clearTimer();
      activeRunIdRef.current = null;
      const message =
        event.message || 'The Python runtime worker encountered an unexpected error.';
      setInitError(message);
      setResult({
        stdout: '',
        stderr: '',
        error: message,
        durationMs: 0,
        hasRun: true,
      });
      setStatus('error');
      worker.terminate();
      workerRef.current = null;
    };

    workerRef.current = worker;
    return worker;
  }, [clearTimer]);

  // Pre-warm Pyodide when Playground mounts so the first Run is responsive.
  useEffect(() => {
    const worker = spawnWorker();
    worker.postMessage({ type: 'init' });

    return () => {
      disposeWorker();
    };
  }, [spawnWorker, disposeWorker]);

  const runCode = useCallback(
    (code: string) => {
      if (!code.trim()) {
        setResult({
          stdout: '',
          stderr: '',
          error: 'Editor is empty. Enter Python code or load an example before running.',
          durationMs: 0,
          hasRun: true,
        });
        return;
      }

      const worker = spawnWorker();
      const nextId = requestIdRef.current + 1;
      requestIdRef.current = nextId;
      activeRunIdRef.current = nextId;
      setInitError(null);
      setStatus('running');

      clearTimer();
      timeoutRef.current = window.setTimeout(() => {
        if (activeRunIdRef.current !== nextId) return;
        disposeWorker();
        setResult({
          stdout: '',
          stderr: '',
          error:
            'Execution timed out after 10 seconds. Check for an infinite loop (like while True without a break).',
          durationMs: EXECUTION_TIMEOUT_MS,
          hasRun: true,
        });
        setStatus('ready');
        // Respawn a fresh worker for the next run
        const fresh = spawnWorker();
        fresh.postMessage({ type: 'init' });
      }, EXECUTION_TIMEOUT_MS);

      worker.postMessage({ type: 'run', id: nextId, code });
    },
    [spawnWorker, clearTimer, disposeWorker],
  );

  const stopExecution = useCallback(() => {
    disposeWorker();
    setResult({
      stdout: '',
      stderr: '',
      error: 'Execution stopped by user.',
      durationMs: 0,
      hasRun: true,
    });
    setStatus('loading');
    const fresh = spawnWorker();
    fresh.postMessage({ type: 'init' });
  }, [disposeWorker, spawnWorker]);

  const clearOutput = useCallback(() => {
    setResult(EMPTY_RESULT);
  }, []);

  return {
    status,
    pythonVersion,
    initError,
    result,
    runCode,
    stopExecution,
    clearOutput,
  };
}
