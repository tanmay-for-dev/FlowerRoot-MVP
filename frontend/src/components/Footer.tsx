import React from 'react';
import { FlowerRootLogo } from './Navbar';
import { RoutePath } from '../types/security';
import { OFFICIAL_GITHUB_REPO_URL } from '../config/projectResources';

interface FooterProps {
  onNavigate: (route: RoutePath, hash?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <>
      <footer className="border-t border-zinc-200 bg-white py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <FlowerRootLogo size={20} />
            <span className="text-[13px] text-zinc-600">
              FlowerRoot · AI workflow security
            </span>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6"
          >
            <button
              type="button"
              onClick={() => onNavigate('/how-it-works')}
              className="text-[13px] text-zinc-600 hover:text-zinc-900 transition-colors duration-150 cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/playground')}
              className="text-[13px] text-zinc-600 hover:text-zinc-900 transition-colors duration-150 cursor-pointer"
            >
              Playground
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/docs')}
              className="text-[13px] text-zinc-600 hover:text-zinc-900 transition-colors duration-150 cursor-pointer"
            >
              Documentation
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/why-flowerroot')}
              className="text-[13px] text-zinc-600 hover:text-zinc-900 transition-colors duration-150 cursor-pointer"
            >
              Why FlowerRoot?
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/about')}
              className="text-[13px] text-zinc-600 hover:text-zinc-900 transition-colors duration-150 cursor-pointer"
            >
              About
            </button>
            <a
              href={OFFICIAL_GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[13px] text-zinc-600 hover:text-zinc-900 transition-colors duration-150 cursor-pointer"
            >
              GitHub
            </a>
          </nav>
        </div>
      </footer>
    </>
  );
};
