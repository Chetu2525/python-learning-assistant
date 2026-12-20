export type TokenKind = 'plain' | 'keyword' | 'builtin' | 'string' | 'number' | 'comment';

export interface HighlightToken {
  kind: TokenKind;
  value: string;
}

const KEYWORDS = new Set([
  'False',
  'None',
  'True',
  'and',
  'as',
  'assert',
  'async',
  'await',
  'break',
  'class',
  'continue',
  'def',
  'del',
  'elif',
  'else',
  'except',
  'finally',
  'for',
  'from',
  'global',
  'if',
  'import',
  'in',
  'is',
  'lambda',
  'nonlocal',
  'not',
  'or',
  'pass',
  'raise',
  'return',
  'try',
  'while',
  'with',
  'yield',
]);

const BUILTINS = new Set([
  'abs',
  'all',
  'any',
  'bool',
  'dict',
  'enumerate',
  'filter',
  'float',
  'frozenset',
  'input',
  'int',
  'isinstance',
  'len',
  'list',
  'map',
  'max',
  'min',
  'print',
  'range',
  'reversed',
  'round',
  'set',
  'sorted',
  'str',
  'sum',
  'tuple',
  'type',
  'zip',
]);

/**
 * Single-pass Python regex tokenizer for lightweight zero-dependency syntax highlighting.
 * Uses Stitch palette colors inside `PythonCodeEditor`.
 */
const PYTHON_TOKEN_REGEX =
  /(#[^\n]*)|((?:[rRbBuUfF]{0,2})(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(\b\d+(?:_\d+)*(?:\.\d+(?:_\d+)*)?(?:[eE][+-]?\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

export function tokenizePython(code: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let lastIndex = 0;
  let prevSignificantWord: string | null = null;

  PYTHON_TOKEN_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = PYTHON_TOKEN_REGEX.exec(code)) !== null) {
    if (match.index > lastIndex) {
      const gap = code.slice(lastIndex, match.index);
      tokens.push({ kind: 'plain', value: gap });
      if (gap.trim().length > 0) {
        prevSignificantWord = null;
      }
    }

    const [full, comment, str, num, ident] = match;

    if (comment !== undefined) {
      tokens.push({ kind: 'comment', value: full });
      prevSignificantWord = null;
    } else if (str !== undefined) {
      tokens.push({ kind: 'string', value: full });
      prevSignificantWord = null;
    } else if (num !== undefined) {
      tokens.push({ kind: 'number', value: full });
      prevSignificantWord = null;
    } else if (ident !== undefined) {
      if (KEYWORDS.has(ident)) {
        tokens.push({ kind: 'keyword', value: full });
        prevSignificantWord = ident;
      } else if (
        BUILTINS.has(ident) ||
        prevSignificantWord === 'def' ||
        prevSignificantWord === 'class'
      ) {
        tokens.push({ kind: 'builtin', value: full });
        prevSignificantWord = null;
      } else {
        tokens.push({ kind: 'plain', value: full });
        prevSignificantWord = null;
      }
    }

    lastIndex = PYTHON_TOKEN_REGEX.lastIndex;
  }

  if (lastIndex < code.length) {
    tokens.push({ kind: 'plain', value: code.slice(lastIndex) });
  }

  return tokens;
}

export const TOKEN_CLASS_MAP: Record<TokenKind, string> = {
  plain: 'text-on-surface',
  keyword: 'text-primary',
  builtin: 'text-secondary',
  string: 'text-success',
  number: 'text-tertiary',
  comment: 'text-outline italic',
};
