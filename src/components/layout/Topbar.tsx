import { Menu, Terminal } from 'lucide-react';
import { NAV_LOOKUP } from '@/config/navigation';
import type { NavSection } from '@/types';

interface TopbarProps {
  activeSection: NavSection;
  onOpenMobileMenu: () => void;
}

/**
 * Matches Stitch layout:
 * - On mobile & tablet (`lg:hidden`): sticky top bar with PyLearn AI brand + drawer toggle.
 * - On desktop (`lg:flex`): shown only for non-Dashboard sub-views so the Dashboard matches
 *   Stitch's clean, frameless welcome header.
 */
export function Topbar({ activeSection, onOpenMobileMenu }: TopbarProps) {
  const current = NAV_LOOKUP[activeSection];

  return (
    <>
      {/* Mobile & Tablet Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-outline-variant/30 bg-surface-container-lowest px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
            <Terminal className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <span className="font-headline text-base font-semibold text-on-surface">
            PyLearn AI
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Toggle navigation"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-outline-variant/40 bg-surface-container-high text-on-surface transition-colors hover:bg-surface-container-highest"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {/* Desktop Sub-view Header (hidden for all Stitch screens using inline headers) */}
      {activeSection !== 'dashboard' &&
        activeSection !== 'learn' &&
        activeSection !== 'playground' &&
        activeSection !== 'practice' &&
        activeSection !== 'tutor' &&
        activeSection !== 'code-review' &&
        activeSection !== 'progress' && (
        <header className="hidden items-center justify-between border-b border-outline-variant/30 bg-surface-container-lowest/60 px-8 py-4 backdrop-blur-md lg:flex">
          <div>
            <h1 className="font-headline text-lg font-semibold text-on-surface">
              {current.label}
            </h1>
            <p className="font-body text-xs text-on-surface-variant">{current.description}</p>
          </div>
        </header>
      )}
    </>
  );
}
