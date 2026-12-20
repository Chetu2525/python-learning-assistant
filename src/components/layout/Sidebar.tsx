import { Terminal, X } from 'lucide-react';
import { NAV_ITEMS } from '@/config/navigation';
import type { NavSection } from '@/types';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  completedCount: number;
  totalLiveLessons: number;
  streakDays: number;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  completedCount,
  totalLiveLessons,
  streakDays,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const trackLabel =
    totalLiveLessons > 0 && completedCount >= totalLiveLessons
      ? 'Core Complete'
      : 'Beginner';

  const statusMeta =
    streakDays > 0
      ? `${trackLabel} • ${streakDays}d streak`
      : `${trackLabel} • ${completedCount}/${totalLiveLessons} notes`;

  return (
    <>
      {/* Mobile Navigation Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-scrim/70 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col justify-between border-r border-outline-variant/30 bg-surface-container-lowest p-4 transition-transform duration-200 ease-out lg:static lg:min-h-screen lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Main navigation"
      >
        <div>
          {/* Brand header matching Stitch */}
          <div className="flex items-center justify-between px-2 py-2">
            <button
              type="button"
              onClick={() => handleSelect('dashboard')}
              className="flex cursor-pointer items-center gap-2.5 text-left focus:outline-none"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
                <Terminal className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col">
                <span className="font-headline text-base leading-6 font-semibold text-on-surface">
                  PyLearn AI
                </span>
                <span className="font-body text-xs leading-4.5 text-on-surface-variant">
                  Python Assistant
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded text-on-surface-variant transition-colors hover:text-on-surface lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation links */}
          <nav className="mt-6 flex flex-col gap-1" aria-label="Workspace navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left font-label text-sm leading-5 font-medium transition-colors duration-120 ease-out ${
                    isActive
                      ? 'border-primary/30 bg-primary-container/20 text-primary'
                      : 'border-transparent text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.9} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Truthful local learner card (replaces Stitch's Maya Lin placeholder) */}
        <button
          type="button"
          onClick={() => handleSelect('progress')}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-md border border-outline-variant/30 bg-surface-container-low p-3 text-left transition-colors duration-120 hover:border-primary/40 hover:bg-surface-container"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-xs font-semibold text-on-secondary-container">
            PY
          </div>
          <div className="min-w-0">
            <p className="truncate font-title text-sm leading-5 font-semibold text-on-surface">
              Local Learner
            </p>
            <p className="truncate font-body text-xs leading-4.5 text-on-surface-variant tabular-nums">
              {statusMeta}
            </p>
          </div>
        </button>
      </aside>
    </>
  );
}
