/// <reference lib="webworker" />

const PYODIDE_VERSION = 'v0.27.5';
const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/`;

interface PyodideLike {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (options: { batched: (line: string) => void }) => void;
  setStderr: (options: { batched: (line: string) => void }) => void;
  globals: {
    get: (key: string) => unknown;
    set: (key: string, value: unknown) => void;
    delete: (key: string) => void;
  };
}

interface PyodideModule {
  loadPyodide: (config: { indexURL: string }) => Promise<PyodideLike>;
}

type WorkerRequest =
  | { type: 'init' }
  | { type: 'run'; id: number; code: string };

type WorkerResponse =
  | { type: 'loading' }
  | { type: 'ready'; pythonVersion: string }
  | { type: 'init-error'; error: string }
  | {
      type: 'result';
      id: number;
      stdout: string;
      stderr: string;
      error: string | null;
      durationMs: number;
    };

let pyodideInstance: PyodideLike | null = null;
let initPromise: Promise<PyodideLike> | null = null;
let stdoutBuffer: string[] = [];
let stderrBuffer: string[] = [];

const RUNNER_BOOTSTRAP = `
import builtins
import sys
import traceback

def _pylearn_disabled_input(prompt=""):
    raise RuntimeError(
        "input() is not supported in this browser playground yet. "
        "Assign a test value directly to your variable instead."
    )

def _pylearn_exec(user_code):
    env = {
        "__name__": "__main__",
        "__builtins__": {**vars(builtins), "input": _pylearn_disabled_input},
    }
    try:
        compiled = compile(user_code, "main.py", "exec")
        exec(compiled, env, env)
        return None
    except BaseException as exc:
        if isinstance(exc, SyntaxError):
            lines = traceback.format_exception_only(type(exc), exc)
            return "".join(lines).strip()

        tb = traceback.extract_tb(exc.__traceback__)
        user_frames = [frame for frame in tb if frame.filename == "main.py"]
        parts = ["Traceback (most recent call last):"]
        for frame in user_frames:
            parts.append(f'  File "{frame.filename}", line {frame.lineno}, in {frame.name}')
            if frame.line:
                parts.append(f"    {frame.line.strip()}")
        exc_lines = traceback.format_exception_only(type(exc), exc)
        parts.append("".join(exc_lines).strip())
        return "\\n".join(parts)
`;

function post(message: WorkerResponse): void {
  self.postMessage(message);
}

async function ensurePyodide(): Promise<PyodideLike> {
  if (pyodideInstance) return pyodideInstance;
  if (initPromise) return initPromise;

  post({ type: 'loading' });

  initPromise = (async () => {
    const mod = (await import(
      /* @vite-ignore */ `${PYODIDE_INDEX_URL}pyodide.mjs`
    )) as PyodideModule;

    const instance = await mod.loadPyodide({ indexURL: PYODIDE_INDEX_URL });

    instance.setStdout({
      batched: (line: string) => {
        stdoutBuffer.push(line);
      },
    });

    instance.setStderr({
      batched: (line: string) => {
        stderrBuffer.push(line);
      },
    });

    await instance.runPythonAsync(RUNNER_BOOTSTRAP);

    const rawVersion = await instance.runPythonAsync(
      'import sys; f"{sys.version_info.major}.{sys.version_info.minor}"',
    );
    const pythonVersion = typeof rawVersion === 'string' ? rawVersion : '3.12';

    pyodideInstance = instance;
    post({ type: 'ready', pythonVersion });
    return instance;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const payload = event.data;

  if (payload.type === 'init') {
    try {
      await ensurePyodide();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to load the Pyodide Python runtime.';
      post({ type: 'init-error', error: message });
    }
    return;
  }

  if (payload.type === 'run') {
    stdoutBuffer = [];
    stderrBuffer = [];
    const started = performance.now();

    try {
      const pyodide = await ensurePyodide();
      pyodide.globals.set('_pylearn_user_code', payload.code);
      const errResult = await pyodide.runPythonAsync(
        '_pylearn_exec(_pylearn_user_code)',
      );
      pyodide.globals.delete('_pylearn_user_code');

      const durationMs = Math.max(1, Math.round(performance.now() - started));
      post({
        type: 'result',
        id: payload.id,
        stdout: stdoutBuffer.join('\n'),
        stderr: stderrBuffer.join('\n'),
        error: typeof errResult === 'string' && errResult.length > 0 ? errResult : null,
        durationMs,
      });
    } catch (err) {
      const durationMs = Math.max(1, Math.round(performance.now() - started));
      const message =
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while running Python code.';
      post({
        type: 'result',
        id: payload.id,
        stdout: stdoutBuffer.join('\n'),
        stderr: stderrBuffer.join('\n'),
        error: message,
        durationMs,
      });
    }
  }
};
