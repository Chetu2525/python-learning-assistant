import { Check, Copy, FileText, Lightbulb } from 'lucide-react';
import { useState } from 'react';
import type { LessonSection } from '@/types';

interface MarkdownNoteViewProps {
  sections: LessonSection[];
  sourcePath: string;
}

/**
 * Formats plain-text `Example:` blocks found in the preserved `knowledge/*.md` files
 * into Stitch-styled Python snippet containers at render time without modifying the
 * original Markdown files.
 */
function renderSectionBody(
  body: string,
  filenameLabel: string,
  onCopy: (snippet: string) => void,
  copiedSnippet: string | null,
) {
  const exampleMatch = /^([\s\S]*?)(?:^|\n)Example:\s*\n([\s\S]+)$/i.exec(body);

  if (!exampleMatch) {
    return (
      <div className="space-y-2 font-body text-sm leading-[21px] text-on-surface-variant text-pretty">
        {body.split('\n').map((line, idx) =>
          line.trim() ? <p key={idx}>{line}</p> : null,
        )}
      </div>
    );
  }

  const intro = exampleMatch[1].trim();
  const code = exampleMatch[2].trim();
  const isCopied = copiedSnippet === code;

  return (
    <div className="space-y-3">
      {intro && (
        <div className="space-y-2 font-body text-sm leading-[21px] text-on-surface-variant text-pretty">
          {intro.split('\n').map((line, idx) =>
            line.trim() ? <p key={idx}>{line}</p> : null,
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-md border border-outline-variant/40 bg-surface-container-lowest">
        <div className="flex items-center justify-between border-b border-outline-variant/30 bg-surface-container px-4 py-2">
          <span className="font-code text-xs leading-[18px] text-on-surface-variant">
            {filenameLabel}
          </span>
          <button
            type="button"
            onClick={() => onCopy(code)}
            className="inline-flex cursor-pointer items-center gap-1 font-label text-xs leading-3.5 font-medium text-secondary transition-colors hover:text-on-surface"
          >
            {isCopied ? (
              <>
                <Check className="h-4 w-4 text-success" aria-hidden="true" />
                <span className="text-success">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
        <pre className="overflow-x-auto p-4 font-code text-[13px] leading-relaxed text-on-surface">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}

export function MarkdownNoteView({ sections, sourcePath }: MarkdownNoteViewProps) {
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

  const baseName = sourcePath.split('/').pop()?.replace(/\.md$/i, '') ?? 'example';
  const snippetLabel = `${baseName}_example.py`;

  const handleCopy = async (snippet: string) => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedSnippet(snippet);
      window.setTimeout(() => setCopiedSnippet(null), 1600);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-2">
          <h3 className="font-title text-sm leading-5 font-semibold text-on-surface">
            {section.heading}
          </h3>
          {renderSectionBody(section.body, snippetLabel, handleCopy, copiedSnippet)}
        </section>
      ))}

      {/* Stitch-styled source provenance note (truthful — no fabricated tips) */}
      <div className="flex items-start gap-2.5 rounded-md border border-primary/30 bg-primary-container/10 p-4">
        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-title text-sm leading-5 font-semibold text-on-surface">
            Original Study Note
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 font-body text-xs leading-[18px] text-on-surface-variant">
            <FileText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Loaded read-only from</span>
            <code className="rounded bg-surface-container-lowest px-1.5 py-0.5 font-code text-[11px] text-primary">
              {sourcePath}
            </code>
          </p>
        </div>
      </div>
    </div>
  );
}
