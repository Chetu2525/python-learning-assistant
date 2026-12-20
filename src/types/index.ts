export type NavSection =
  | 'dashboard'
  | 'learn'
  | 'playground'
  | 'practice'
  | 'tutor'
  | 'code-review'
  | 'progress';

export type LessonLevel = 'beginner' | 'intermediate' | 'advanced';

export type LessonAvailability = 'available' | 'planned';

export interface LessonSection {
  heading: string;
  body: string;
}

export interface LessonRecord {
  id: string;
  slug: string;
  title: string;
  description: string;
  noteType: string;
  level: LessonLevel;
  order: number;
  estimatedMinutes: number;
  tags: string[];
  source: 'knowledge' | 'curriculum';
  sourcePath: string;
  availability: LessonAvailability;
  rawMarkdown: string;
  sections: LessonSection[];
}

export interface RoadmapStage {
  id: string;
  title: string;
  level: LessonLevel;
  description: string;
  phaseLabel: string;
  topics: string[];
  lessonIds: string[];
}

export interface RecentLessonEntry {
  lessonId: string;
  accessedAt: string;
}

export type QuizDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface QuizQuestion {
  id: string;
  question: string;
  code?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface QuizTopic {
  id: string;
  title: string;
  description: string;
  difficulty: QuizDifficulty;
  estimatedMinutes: number;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  topicId: string;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  completedAt: string;
}

export interface ProgressState {
  completedLessonIds: string[];
  recentLessons: RecentLessonEntry[];
  quizAttempts: QuizAttempt[];
  streakDays: number;
  lastActiveDate: string | null;
}

export interface SkillDefinition {
  name: string;
  description: string;
  rules: string[];
  outputFormat: string;
  rawContent: string;
  sourcePath: string;
}
