import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { TOKEN_CLASS_MAP, tokenizePython } from '@/features/playground/pythonHighlight';

interface MessageContentProps {
  content: string;
  isUser?: boolean;
}

type Block =
  | { type: 'text'; value: string }
  | { type: 'code'; language: string; value: string };

function splitCodeBlocks(content: string): Block[] {
  const blocks: Block[] = [];
  const regex = /```([A-Za-z0-9_+-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      const text = content.slice(lastIndex, match.index).trim();
      if (text) blocks.push({ type: 'text', value: text });
    }
    blocks.push({
      type: 'code',
      language: (match[1] || 'python').toLowerCase(),
      value: match[2].replace(/\n$/, ''),
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < content.length) {
    const rest = content.slice(lastIndex).trim();
    if (rest) blocks.push({ type: 'text', value: rest });
  }

  return blocks.length > 0 ? blocks : [{ type: 'text', value: content }];
}

function renderInlineFormatting(line: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const inlineRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = inlineRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(line.slice(lastIndex, match.index));
    }

    const segment = match[0];
    if (segment.startsWith('`') && segment.endsWith('`')) {
      tokens.push(
        <code
          key={keyIdx++}
          className="rounded bg-surface-container-lowest px-1.5 py-0.5 font-code text-xs text-secondary"
        >
          {segment.slice(1, -1)}
        </code>,
      );
    } else if (segment.startsWith('**') && segment.endsWith('**')) {
      tokens.push(
        <strong key={keyIdx++} className="font-semibold text-on-surface">
          {segment.slice(2, -2)}
        </strong>,
      );
    } else if (segment.startsWith('*') && segment.endsWith('*')) {
      tokens.push(
        <em key={keyIdx++} className="text-on-surface-variant italic">
          {segment.slice(1, -1)}
        </em>,
      );
    }

    lastIndex = inlineRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push(line.slice(lastIndex));
  }

  return tokens;
}

function CodeBlock({ language, value }: { language: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  const isPython = language === 'python' || language === 'py' || language === '';
  const tokens = isPython ? tokenizePython(value) : null;

  return (
    <div className="overflow-hidden rounded-md border border-outline-variant/40 bg-surface-container-lowest">
      <div className="flex items-center justify-between border-b border-outline-variant/30 bg-surface-container-low px-3 py-1.5">
        <span className="font-code text-[11px] text-on-surface-variant">
          {language || 'python'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex cursor-pointer items-center gap-1 font-label text-xs font-medium text-secondary transition-colors hover:text-on-surface"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
              <span className="text-success">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-code text-xs leading-[19px] text-on-surface">
        <code>
          {tokens
            ? tokens.map((token, idx) => (
                <span key={idx} className={TOKEN_CLASS_MAP[token.kind]}>
                  {token.value}
                </span>
              ))
            : value}
        </code>
      </pre>
    </div>
  );
}

function TextBlock({ value }: { value: string }) {
  const lines = value.split('\n');
  const elements: ReactNode[] = [];
  let listItems: string[] = [];
  let keyIdx = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    elements.push(
      <ul key={keyIdx++} className="list-disc space-y-1 pl-5 font-body text-sm leading-[21px] text-on-surface">
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineFormatting(item)}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      listItems.push(trimmed.replace(/^[-*]\s+/, ''));
      continue;
    }

    flushList();
    elements.push(
      <p key={keyIdx++} className="font-body text-sm leading-[21px] text-on-surface">
        {renderInlineFormatting(trimmed)}
      </p>,
    );
  }

  flushList();

  return <div className="flex flex-col gap-2">{elements}</div>;
}

export function MessageContent({ content, isUser = false }: MessageContentProps) {
  if (isUser) {
    return (
      <pre className="whitespace-pre-wrap break-words font-body text-sm leading-[21px] text-on-primary-container">
        {content}
      </pre>
    );
  }

  const blocks = splitCodeBlocks(content);
  return (
    <div className="flex flex-col gap-2.5">
      {blocks.map((block, idx) =>
        block.type === 'code' ? (
          <CodeBlock key={idx} language={block.language} value={block.value} />
        ) : (
          <TextBlock key={idx} value={block.value} />
        ),
      )}
    </div>
  );
}
