import { runOfflineCodeReview, type ParsedReviewSection, type ReviewResult } from './offlineReviewer';

const DEFAULT_MODEL = 'qwen2.5-coder:3b';
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ?? '';
const REVIEW_TIMEOUT_MS = 45_000;

const DEFAULT_SECTION_TITLES: Record<1 | 2 | 3 | 4, string> = {
  1: 'Does It Work Correctly?',
  2: 'Possible Bugs',
  3: 'Suggested Improvement',
  4: 'Tests Needed',
};

/**
 * Splits a numbered 1.–4. model response matching `.github/skills/code-review/SKILL.md`
 * into the 4 structured cards rendered in CodeReviewerView.
 */
function parseNumberedReview(rawText: string): ParsedReviewSection[] {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();

  // Match top-level `1. `, `2. `, `3. `, `4. ` outside fenced code blocks
  const lines = normalized.split('\n');
  const buckets = new Map<number, string[]>();
  let currentNumber: number | null = null;
  let inCodeFence = false;

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCodeFence = !inCodeFence;
    }

    if (!inCodeFence) {
      const match = /^([1-4])\.\s+(.*)$/.exec(line.trim());
      if (match) {
        currentNumber = Number(match[1]);
        const rest = match[2].replace(/^\*\*[^*]+:?\*\*:?\s*/, '').trim();
        buckets.set(currentNumber, rest ? [rest] : []);
        continue;
      }
    }

    if (currentNumber !== null) {
      buckets.get(currentNumber)?.push(line);
    }
  }

  const parsed: ParsedReviewSection[] = [];
  for (const num of [1, 2, 3, 4] as const) {
    const bucket = buckets.get(num);
    if (bucket && bucket.join('\n').trim().length > 0) {
      parsed.push({
        number: num,
        title: DEFAULT_SECTION_TITLES[num],
        content: bucket.join('\n').trim(),
      });
    }
  }

  // Fallback if model replied without strict 1.–4. numbering: show full answer cleanly in card 1
  if (parsed.length < 2) {
    return [
      {
        number: 1,
        title: 'Code Review Summary',
        content: normalized,
      },
    ];
  }

  return parsed;
}

export async function submitCodeReview(code: string): Promise<ReviewResult> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REVIEW_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}/api/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ code }),
    });

    if (response.ok) {
      const data = (await response.json()) as {
        review?: string;
        model?: string;
      };

      if (typeof data.review === 'string' && data.review.trim().length > 0) {
        const rawText = data.review.trim();
        return {
          source: 'ollama',
          model: data.model ?? DEFAULT_MODEL,
          rawText,
          sections: parseNumberedReview(rawText),
          fellBackOffline: false,
        };
      }
    }
  } catch {
    // Gracefully fall back to Offline Helper Mode below.
  } finally {
    window.clearTimeout(timer);
  }

  return runOfflineCodeReview(code);
}
