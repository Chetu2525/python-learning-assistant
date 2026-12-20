import { useMemo, useRef, type KeyboardEvent, type UIEvent } from 'react';
import { TOKEN_CLASS_MAP, tokenizePython } from './pythonHighlight';

interface PythonCodeEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  onRunShortcut: () => void;
}

export function PythonCodeEditor({
  value,
  onChange,
  onRunShortcut,
}: PythonCodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const tokens = useMemo(() => tokenizePython(value), [value]);
  const lineCount = useMemo(() => Math.max(12, value.split('\n').length), [value]);
  const lineNumbers = useMemo(
    () => Array.from({ length: lineCount }, (_, index) => index + 1),
    [lineCount],
  );

  const handleScroll = (event: UIEvent<HTMLTextAreaElement>) => {
    const target = event.currentTarget;
    if (preRef.current) {
      preRef.current.scrollTop = target.scrollTop;
      preRef.current.scrollLeft = target.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = target.scrollTop;
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl+Enter / Cmd+Enter executes Python immediately
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      onRunShortcut();
      return;
    }

    // Tab inserts 4 spaces; Shift+Tab removes up to 4 leading spaces
    if (event.key === 'Tab') {
      event.preventDefault();
      const el = event.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;

      if (event.shiftKey) {
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        const prefix = value.slice(lineStart, lineStart + 4);
        const spacesToRemove = prefix.match(/^ {1,4}/)?.[0].length ?? 0;
        if (spacesToRemove > 0) {
          const updated =
            value.slice(0, lineStart) + value.slice(lineStart + spacesToRemove);
          onChange(updated);
          window.requestAnimationFrame(() => {
            el.selectionStart = Math.max(lineStart, start - spacesToRemove);
            el.selectionEnd = Math.max(lineStart, end - spacesToRemove);
          });
        }
        return;
      }

      const updated = `${value.slice(0, start)}    ${value.slice(end)}`;
      onChange(updated);
      window.requestAnimationFrame(() => {
        el.selectionStart = start + 4;
        el.selectionEnd = start + 4;
      });
    }
  };

  return (
    <div className="relative flex min-h-[340px] flex-1 overflow-hidden bg-surface-container-lowest sm:min-h-[390px]">
      {/* Line Numbers Gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="w-12 shrink-0 select-none overflow-hidden border-r border-outline-variant/20 bg-surface-container-lowest px-2.5 py-4 text-right font-code text-[13px] leading-[22px] text-outline tabular-nums"
      >
        {lineNumbers.map((num) => (
          <div key={num}>{num}</div>
        ))}
      </div>

      {/* Synchronized Highlight Layer + Editable Textarea */}
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <pre
          ref={preRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre p-4 font-code text-[13px] leading-[22px] text-on-surface"
          style={{ tabSize: 4 }}
        >
          <code>
            {tokens.map((token, index) => (
              <span key={index} className={TOKEN_CLASS_MAP[token.kind]}>
                {token.value}
              </span>
            ))}
            {value.endsWith('\n') ? '\n' : null}
          </code>
        </pre>

        <label className="sr-only" htmlFor="playground-code-input">
          Edit Python code
        </label>
        <textarea
          ref={textareaRef}
          id="playground-code-input"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          placeholder="# Write your Python code here..."
          className="absolute inset-0 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent p-4 font-code text-[13px] leading-[22px] text-transparent caret-primary outline-none selection:bg-primary-container/40 placeholder:text-outline/60"
          style={{ tabSize: 4 }}
        />
      </div>
    </div>
  );
}
