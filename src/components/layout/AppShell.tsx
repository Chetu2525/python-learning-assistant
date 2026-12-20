import { useState, type ReactNode } from 'react';
import type { NavSection } from '@/types';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface AppShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  completedCount: number;
  totalLiveLessons: number;
  streakDays: number;
  children: ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  completedCount,
  totalLiveLessons,
  streakDays,
  children,
}: AppShellProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-surface font-body text-on-surface lg:flex-row">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        completedCount={completedCount}
        totalLiveLessons={totalLiveLessons}
        streakDays={streakDays}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          activeSection={activeSection}
          onOpenMobileMenu={() => setIsMobileOpen(true)}
        />

        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
