import {
  BookOpen,
  Bot,
  ClipboardCheck,
  Code2,
  HelpCircle,
  LayoutDashboard,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import type { NavSection } from '@/types';

export interface NavItemConfig {
  id: NavSection;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Overview of your Python learning progress',
    icon: LayoutDashboard,
  },
  {
    id: 'learn',
    label: 'Python Learning',
    description: 'Core notes and beginner-to-advanced curriculum',
    icon: BookOpen,
  },
  {
    id: 'playground',
    label: 'Code Playground',
    description: 'Interactive Python runner powered by Pyodide',
    icon: Code2,
  },
  {
    id: 'practice',
    label: 'Practice & Quizzes',
    description: 'Hands-on exercises and MCQ quizzes',
    icon: HelpCircle,
  },
  {
    id: 'tutor',
    label: 'AI Python Tutor',
    description: 'Gemini-powered beginner-friendly Python mentor',
    icon: Bot,
  },
  {
    id: 'code-review',
    label: 'Code Reviewer',
    description: 'Automated feedback using your SKILL.md rubric',
    icon: ClipboardCheck,
  },
  {
    id: 'progress',
    label: 'My Progress',
    description: 'Track completed topics, streaks, and milestones',
    icon: TrendingUp,
  },
];

export const NAV_LOOKUP: Record<NavSection, NavItemConfig> = NAV_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<NavSection, NavItemConfig>,
);
