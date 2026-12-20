import type { LessonLevel, LessonRecord, RoadmapStage, SkillDefinition } from '@/types';
import { parseMarkdownDocument } from './frontmatter';

/**
 * Read-only Vite glob import of the preserved `knowledge/*.md` notes.
 * None of these original files are modified by the application.
 */
const KNOWLEDGE_MODULES = import.meta.glob('../../knowledge/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/**
 * Read-only Vite glob import of the preserved code-review skill definition.
 */
const SKILL_MODULES = import.meta.glob('../../.github/skills/code-review/SKILL.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

interface LessonMetadata {
  order: number;
  level: LessonLevel;
  estimatedMinutes: number;
  tags: string[];
}

const KNOWLEDGE_METADATA: Record<string, LessonMetadata> = {
  variables: {
    order: 1,
    level: 'beginner',
    estimatedMinutes: 8,
    tags: ['syntax', 'basics', 'assignment'],
  },
  'data-types': {
    order: 2,
    level: 'beginner',
    estimatedMinutes: 10,
    tags: ['int', 'float', 'str', 'bool'],
  },
  conditions: {
    order: 3,
    level: 'beginner',
    estimatedMinutes: 12,
    tags: ['if', 'else', 'control-flow'],
  },
  loops: {
    order: 4,
    level: 'beginner',
    estimatedMinutes: 14,
    tags: ['for', 'while', 'iteration'],
  },
  functions: {
    order: 5,
    level: 'beginner',
    estimatedMinutes: 15,
    tags: ['def', 'reusability', 'scope'],
  },
};

const PLANNED_LESSONS: LessonRecord[] = [
  {
    id: 'lists-tuples-dicts',
    slug: 'lists-tuples-dicts',
    title: 'Lists, Tuples & Dictionaries',
    description: 'Store and organize collections of data efficiently using core Python containers.',
    noteType: 'Planned Lesson',
    level: 'intermediate',
    order: 6,
    estimatedMinutes: 20,
    tags: ['collections', 'data-structures'],
    source: 'curriculum',
    sourcePath: 'content/lessons/intermediate/collections.md',
    availability: 'planned',
    rawMarkdown: '',
    sections: [],
  },
  {
    id: 'error-handling',
    slug: 'error-handling',
    title: 'Exceptions & Error Handling',
    description: 'Write resilient code with try, except, else, finally, and clear custom errors.',
    noteType: 'Planned Lesson',
    level: 'intermediate',
    order: 7,
    estimatedMinutes: 18,
    tags: ['try-except', 'debugging'],
    source: 'curriculum',
    sourcePath: 'content/lessons/intermediate/error-handling.md',
    availability: 'planned',
    rawMarkdown: '',
    sections: [],
  },
  {
    id: 'file-io-modules',
    slug: 'file-io-modules',
    title: 'File I/O & Standard Modules',
    description: 'Read and write files safely and structure multi-file Python programs.',
    noteType: 'Planned Lesson',
    level: 'intermediate',
    order: 8,
    estimatedMinutes: 20,
    tags: ['files', 'modules', 'stdlib'],
    source: 'curriculum',
    sourcePath: 'content/lessons/intermediate/file-io-modules.md',
    availability: 'planned',
    rawMarkdown: '',
    sections: [],
  },
  {
    id: 'oop-basics',
    slug: 'oop-basics',
    title: 'Object-Oriented Python',
    description: 'Model real-world entities using classes, objects, inheritance, and dataclasses.',
    noteType: 'Planned Lesson',
    level: 'intermediate',
    order: 9,
    estimatedMinutes: 25,
    tags: ['classes', 'oop', 'methods'],
    source: 'curriculum',
    sourcePath: 'content/lessons/intermediate/oop-basics.md',
    availability: 'planned',
    rawMarkdown: '',
    sections: [],
  },
  {
    id: 'comprehensions-generators',
    slug: 'comprehensions-generators',
    title: 'Comprehensions & Generators',
    description: 'Write concise, memory-efficient data transformations using Pythonic idioms.',
    noteType: 'Planned Lesson',
    level: 'advanced',
    order: 10,
    estimatedMinutes: 22,
    tags: ['generators', 'iterators', 'pythonic'],
    source: 'curriculum',
    sourcePath: 'content/lessons/advanced/comprehensions-generators.md',
    availability: 'planned',
    rawMarkdown: '',
    sections: [],
  },
  {
    id: 'decorators-typing',
    slug: 'decorators-typing',
    title: 'Decorators & Type Hints',
    description: 'Extend function behavior cleanly and improve readability with static typing.',
    noteType: 'Planned Lesson',
    level: 'advanced',
    order: 11,
    estimatedMinutes: 24,
    tags: ['decorators', 'typing', 'closures'],
    source: 'curriculum',
    sourcePath: 'content/lessons/advanced/decorators-typing.md',
    availability: 'planned',
    rawMarkdown: '',
    sections: [],
  },
  {
    id: 'testing-async',
    slug: 'testing-async',
    title: 'Testing & Async Foundations',
    description: 'Verify correctness with unit tests and understand asynchronous Python workflows.',
    noteType: 'Planned Lesson',
    level: 'advanced',
    order: 12,
    estimatedMinutes: 26,
    tags: ['testing', 'asyncio', 'quality'],
    source: 'curriculum',
    sourcePath: 'content/lessons/advanced/testing-async.md',
    availability: 'planned',
    rawMarkdown: '',
    sections: [],
  },
];

function extractSlug(filePath: string): string {
  const filename = filePath.split('/').pop() ?? filePath;
  return filename.replace(/\.md$/i, '');
}

/**
 * Loads all preserved `knowledge/*.md` files dynamically at build time.
 */
export function loadKnowledgeLessons(): LessonRecord[] {
  return Object.entries(KNOWLEDGE_MODULES)
    .map(([filePath, rawMarkdown]) => {
      const slug = extractSlug(filePath);
      const parsed = parseMarkdownDocument(rawMarkdown);
      const meta = KNOWLEDGE_METADATA[slug] ?? {
        order: 99,
        level: 'beginner' as LessonLevel,
        estimatedMinutes: 10,
        tags: ['notes'],
      };

      return {
        id: slug,
        slug,
        title: parsed.title ?? slug.replace(/-/g, ' '),
        description: parsed.frontmatter.description ?? 'Core Python learning note.',
        noteType: parsed.frontmatter.type ?? 'Notes',
        level: meta.level,
        order: meta.order,
        estimatedMinutes: meta.estimatedMinutes,
        tags: meta.tags,
        source: 'knowledge' as const,
        sourcePath: `knowledge/${slug}.md`,
        availability: 'available' as const,
        rawMarkdown,
        sections: parsed.sections,
      };
    })
    .sort((a, b) => a.order - b.order);
}

/**
 * Returns the full ordered curriculum: live `knowledge/*.md` notes first,
 * followed by planned intermediate and advanced modules for future phases.
 */
export function loadAllLessons(): LessonRecord[] {
  return [...loadKnowledgeLessons(), ...PLANNED_LESSONS].sort((a, b) => a.order - b.order);
}

/**
 * Loads the preserved `.github/skills/code-review/SKILL.md` read-only
 * so the Code Review preview reflects the repository's actual skill contract.
 */
export function loadCodeReviewSkill(): SkillDefinition | null {
  const entry = Object.entries(SKILL_MODULES)[0];
  if (!entry) return null;

  const [, rawContent] = entry;
  const parsed = parseMarkdownDocument(rawContent);
  const rules: string[] = [];
  let outputFormat = '';

  for (const line of parsed.body.split('\n')) {
    const trimmed = line.trim();
    const match = /^\d+\.\s+(.+)$/.exec(trimmed);
    if (match) {
      rules.push(match[1]);
    } else if (trimmed.toLowerCase().startsWith('answer as')) {
      outputFormat = trimmed;
    }
  }

  return {
    name: parsed.frontmatter.name ?? 'code-review',
    description: parsed.frontmatter.description ?? 'Reviews beginner Python code.',
    rules,
    outputFormat: outputFormat || 'Answer as a numbered list.',
    rawContent,
    sourcePath: '.github/skills/code-review/SKILL.md',
  };
}

export const ROADMAP_STAGES: RoadmapStage[] = [
  {
    id: 'beginner-foundations',
    title: 'Beginner Foundations',
    level: 'beginner',
    description: 'Master variables, core data types, conditionals, loops, and reusable functions.',
    phaseLabel: 'Live Now',
    topics: ['Variables', 'Data Types', 'Conditions', 'Loops', 'Functions'],
    lessonIds: ['variables', 'data-types', 'conditions', 'loops', 'functions'],
  },
  {
    id: 'intermediate-python',
    title: 'Intermediate Python',
    level: 'intermediate',
    description: 'Level up with collections, exception handling, file I/O, modules, and OOP.',
    phaseLabel: 'Phase 2',
    topics: ['Lists & Dicts', 'Try / Except', 'File I/O', 'Modules', 'Classes & OOP'],
    lessonIds: ['lists-tuples-dicts', 'error-handling', 'file-io-modules', 'oop-basics'],
  },
  {
    id: 'advanced-python',
    title: 'Advanced Python',
    level: 'advanced',
    description: 'Explore Pythonic idioms, decorators, type annotations, testing, and async.',
    phaseLabel: 'Phase 2–3',
    topics: ['Generators', 'Decorators', 'Type Hints', 'Unit Testing', 'Asyncio'],
    lessonIds: ['comprehensions-generators', 'decorators-typing', 'testing-async'],
  },
];
