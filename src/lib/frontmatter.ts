import type { LessonSection } from '@/types';

export interface ParsedMarkdown {
  frontmatter: Record<string, string>;
  body: string;
  title: string | null;
  sections: LessonSection[];
}

/**
 * Browser-safe YAML frontmatter parser for simple key/value Markdown notes.
 * Handles both LF and CRLF line endings as well as folded/indented multi-line values.
 */
export function parseMarkdownDocument(raw: string): ParsedMarkdown {
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  const frontmatter: Record<string, string> = {};
  let body = normalized;

  if (normalized.startsWith('---\n')) {
    const endIdx = normalized.indexOf('\n---', 4);
    if (endIdx !== -1) {
      const yamlBlock = normalized.slice(4, endIdx);
      body = normalized.slice(endIdx + 4).trim();

      let currentKey: string | null = null;
      for (const line of yamlBlock.split('\n')) {
        if (!line.trim()) continue;
        if (/^\s+/.test(line) && currentKey) {
          frontmatter[currentKey] = `${frontmatter[currentKey]} ${line.trim()}`.trim();
          continue;
        }
        const colonIdx = line.indexOf(':');
        if (colonIdx !== -1) {
          const key = line.slice(0, colonIdx).trim();
          const value = line.slice(colonIdx + 1).trim();
          frontmatter[key] = value.replace(/^['"]|['"]$/g, '');
          currentKey = key;
        }
      }
    }
  }

  let title: string | null = frontmatter.title ?? null;
  const sections: LessonSection[] = [];
  const lines = body.split('\n');

  let currentHeading: string | null = null;
  let currentBuffer: string[] = [];

  const flush = () => {
    if (currentHeading !== null) {
      sections.push({
        heading: currentHeading,
        body: currentBuffer.join('\n').trim(),
      });
    }
    currentBuffer = [];
  };

  for (const line of lines) {
    if (line.startsWith('# ') && !line.startsWith('## ')) {
      if (!title) {
        title = line.slice(2).trim();
      }
      continue;
    }

    if (line.startsWith('## ')) {
      flush();
      currentHeading = line.slice(3).trim();
      continue;
    }

    if (currentHeading !== null) {
      currentBuffer.push(line);
    }
  }

  flush();

  return {
    frontmatter,
    body,
    title,
    sections,
  };
}
