import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { RoutePath } from '../types/security';

interface NavbarProps {
  isSignedIn: boolean;
  activeRoute: RoutePath;
  onNavigate: (route: RoutePath, hash?: string) => void;
}

export function FlowerRootLogo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="12" cy="5.5" r="2.75" stroke="#18181B" strokeWidth="1.5" />
      <circle cx="18.18" cy="10" r="2.75" stroke="#18181B" strokeWidth="1.5" />
      <circle
        cx="15.82"
        cy="17.25"
        r="2.75"
        stroke="#18181B"
        strokeWidth="1.5"
      />
      <circle
        cx="8.18"
        cy="17.25"
        r="2.75"
        stroke="#18181B"
        strokeWidth="1.5"
      />
      <circle cx="5.82" cy="10" r="2.75" stroke="#18181B" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="2.25" fill="#005D42" />
    </svg>
  );
}

export const Navbar: React.FC<NavbarProps> = ({
  isSignedIn,
  activeRoute,
  onNavigate,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const go = (route: RoutePath, hash?: string) => {
    setMobileMenuOpen(false);
    onNavigate(route, hash);
  };

  const links: [RoutePath, string][] = [
    ['/playground', 'Playground'],
    ['/how-it-works', 'How it works'],
    ['/examples', 'Examples'],
    ['/docs', 'Docs'],
    ['/about', 'About'],
    ['/why-flowerroot', 'Why FlowerRoot?'],
  ];
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-17 flex items-center justify-between gap-3">
        <button
          onClick={() => go('/')}
          className="flex items-center gap-2 font-semibold tracking-tight text-lg"
        >
          <FlowerRootLogo />
          FlowerRoot
        </button>
        <nav
          id="primary"
          aria-label="Main"
          className={
            (mobileMenuOpen ? 'flex' : 'hidden') +
            ' absolute left-0 right-0 top-full flex-col bg-white p-5 border-b gap-4 xl:gap-6 lg:flex lg:flex-row lg:static lg:p-0 lg:border-0 text-sm'
          }
        >
          {links.map(([path, label]) => (
            <a
              key={path}
              href={path}
              aria-current={activeRoute === path ? 'page' : undefined}
              className="text-zinc-600 hover:text-emerald-800 aria-[current=page]:underline underline-offset-8"
              onClick={(ev) => {
                if (!ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
                  ev.preventDefault();
                  go(path);
                }
              }}
            >
              {label}
            </a>
          ))}
          <button className="text-left" onClick={() => go('/dashboard')}>
            {isSignedIn ? 'Dashboard' : 'Demo dashboard'}
          </button>
        </nav>
        <div className="flex items-center gap-3">
          <button
            className="rounded-lg bg-[#103c32] px-3 py-2 text-white text-xs sm:text-sm"
            onClick={() => go('/workspace')}
          >
            Workspace
          </button>
          <button
            className="lg:hidden"
            aria-label="Toggle navigation"
            aria-expanded={mobileMenuOpen}
            aria-controls="primary"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
};
