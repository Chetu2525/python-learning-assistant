export interface ParsedReviewSection {
  number: 1 | 2 | 3 | 4;
  title: string;
  content: string;
}

export interface ReviewResult {
  source: 'ollama' | 'offline';
  model?: string;
  rawText: string;
  sections: ParsedReviewSection[];
  bugCountHint?: number;
  fellBackOffline: boolean;
}

/**
 * Rule-based beginner Python reviewer used only when Ollama is unavailable.
 * Follows the exact 4-item numbered list contract from .github/skills/code-review/SKILL.md.
 */
export function runOfflineCodeReview(code: string): ReviewResult {
  const lines = code.split('\n');
  const bugs: string[] = [];
  let syntaxIssue: string | null = null;

  // Check balanced parentheses / brackets / braces (quick heuristic)
  const pairs: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
  const closing = new Set([')', ']', '}']);
  const stack: string[] = [];
  for (const ch of code) {
    if (pairs[ch]) {
      stack.push(pairs[ch]);
    } else if (closing.has(ch)) {
      if (stack.pop() !== ch) {
        syntaxIssue = 'Mismatched brackets or parentheses detected.';
        break;
      }
    }
  }
  if (!syntaxIssue && stack.length > 0) {
    syntaxIssue = `Unclosed delimiter detected (expected \`${stack[stack.length - 1]}\`).`;
  }

  lines.forEach((rawLine, index) => {
    const lineNum = index + 1;
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) return;

    // Missing colon on block header
    if (
      /^(def |class |if |elif |else$|for |while |try$|except|finally$)/.test(trimmed) &&
      !trimmed.endsWith(':')
    ) {
      syntaxIssue = `Line ${lineNum} appears to be missing a colon (\`:\`) at the end.`;
      bugs.push(`**Line ${lineNum} (Syntax):** Missing colon (\`:\`) at the end of \`${trimmed}\`.`);
    }

    // Mutable default arguments
    if (/^def\s+\w+\([^)]*=\s*(\[\]|\{\})/.test(trimmed)) {
      bugs.push(
        `**Line ${lineNum} (Mutable Default):** Default values like \`[]\` or \`{}\` are shared across function calls. Use \`None\` instead and create a new list/dict inside the function.`,
      );
    }

    // Unguarded division by len(...) or / 0
    if (/\/\s*len\s*\(/.test(trimmed)) {
      bugs.push(
        `**Line ${lineNum} (ZeroDivisionError):** Dividing by \`len(...)\` crashes if the collection is empty.`,
      );
    } else if (/\/\s*0(?:\D|$)/.test(trimmed)) {
      bugs.push(`**Line ${lineNum} (ZeroDivisionError):** Dividing directly by zero will crash at runtime.`);
    }

    // Bare except
    if (/^except\s*:/.test(trimmed)) {
      bugs.push(
        `**Line ${lineNum} (Broad Except):** Bare \`except:\` catches every error, making bugs harder to spot. Catch a specific exception type like \`ValueError\`.`,
      );
    }

    // Direct assignment inside if/elif/while
    if (/^(if|elif|while)\s+[^=]*[^=!<>]=[^=].*:/.test(trimmed)) {
      bugs.push(
        `**Line ${lineNum} (Comparison vs Assignment):** Found \`=\` inside a condition. Use \`==\` to compare values.`,
      );
    }
  });

  if (syntaxIssue && bugs.length === 0) {
    bugs.push(`**Syntax:** ${syntaxIssue}`);
  }

  // Build 1: Correctness check
  const hasDef = /\bdef\s+\w+\s*\(/.test(code);
  const correctness = syntaxIssue
    ? `No — this code likely will not run yet because of a syntax issue: ${syntaxIssue}`
    : bugs.length > 0
      ? `It may run for basic inputs, but it has ${bugs.length} potential bug${
          bugs.length === 1 ? '' : 's'
        } that can cause unexpected behavior or crashes on edge cases.`
      : `The code looks syntactically clean and straightforward based on quick offline checks. Run it in the **Code Playground** to verify its exact output.`;

  // Build 2: Possible bugs
  const possibleBugs =
    bugs.length > 0
      ? bugs.map((b) => `- ${b}`).join('\n')
      : 'No obvious beginner bug patterns (mutable defaults, unguarded division, missing colons, or bare `except:`) were detected offline.';

  // Build 3: Suggest ONE improvement
  let improvement = '';
  if (/\/\s*len\s*\(/.test(code)) {
    improvement = `Use Python's built-in \`sum()\` and guard against an empty sequence to make the code shorter and safer:

\`\`\`python
def average_score(scores):
    return sum(scores) / len(scores) if scores else 0.0
\`\`\``;
  } else if (/^def\s+\w+\([^)]*=\s*\[\]/m.test(code)) {
    improvement = `Replace the mutable default list with \`None\` so every call starts with its own list:

\`\`\`python
def add_student(name, roster=None):
    if roster is None:
        roster = []
    roster.append(name)
    return roster
\`\`\``;
  } else if (/\breturn\s+\w+\[\w+\]/.test(code)) {
    improvement = `Use \`dict.get(key, default)\` so missing keys return a safe default instead of raising \`KeyError\`:

\`\`\`python
def get_score(scores, student):
    return scores.get(student, 0)
\`\`\``;
  } else {
    improvement = hasDef
      ? 'Add a brief docstring or type hints to make the function inputs and return value clearer for readers.'
      : 'Wrap reusable logic in a small function with a clear name so it is easier to test and reuse.';
  }

  // Build 4: Tests needed
  const testSuggestion = hasDef
    ? `Yes — write a couple of small \`pytest\` or \`assert\` checks covering normal inputs and edge cases (such as empty collections or missing keys):

\`\`\`python
def test_basic_behavior():
    # Replace with your function name and expected result
    assert True
\`\`\``
    : 'For a short learning script, quick manual runs in the **Code Playground** are enough. Add `assert` checks once you turn it into reusable functions.';

  const sections: ParsedReviewSection[] = [
    { number: 1, title: 'Does It Work Correctly?', content: correctness },
    { number: 2, title: 'Possible Bugs', content: possibleBugs },
    { number: 3, title: 'Suggested Improvement', content: improvement },
    { number: 4, title: 'Tests Needed', content: testSuggestion },
  ];

  const rawText = [
    `1. **Correctness:** ${correctness}`,
    `2. **Possible Bugs:**\n${possibleBugs}`,
    `3. **One Improvement:** ${improvement}`,
    `4. **Tests Needed:** ${testSuggestion}`,
  ].join('\n\n');

  return {
    source: 'offline',
    rawText,
    sections,
    bugCountHint: bugs.length,
    fellBackOffline: true,
  };
}
