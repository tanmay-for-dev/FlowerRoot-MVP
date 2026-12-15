import { FlowerRootLogo } from './Navbar';
import { ArrowLeft, FlaskConical, Settings2 } from 'lucide-react';
import type { RoutePath } from '../types/security';
export function DashboardShell({
  onNavigate,
  sidebar,
  children,
  demo = false,
}: {
  onNavigate: (path: RoutePath) => void;
  sidebar: React.ReactNode;
  children: React.ReactNode;
  demo?: boolean;
}) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white text-zinc-900">
      {/* Compact Left Sidebar */}
      <aside className="w-full lg:w-60 shrink-0 bg-zinc-50 border-b lg:border-b-0 lg:border-r border-zinc-200 flex flex-col justify-between lg:min-h-screen">
        <div className="p-4 flex flex-col gap-6">
          {/* Brand & Demo Session Badge */}
          <div className="flex items-center justify-between gap-2 px-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2.5 text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005D42] rounded-sm cursor-pointer"
            >
              <FlowerRootLogo size={22} />
              <span className="text-[18px] font-semibold tracking-tight text-zinc-900">
                FlowerRoot
              </span>
            </button>
            {demo && (
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white border border-zinc-200 text-zinc-600">
                demo
              </span>
            )}
          </div>

          {/* Primary Sidebar Navigation */}
          {sidebar}
        </div>

        {/* Bottom Sidebar Links */}
        <div className="flex flex-row lg:flex-col gap-1 flex-wrap p-4 border-t border-zinc-200">
          {!demo && (
            <button
              onClick={() => onNavigate('/workspace')}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded text-zinc-600 hover:bg-white text-[13px] font-medium"
            >
              <Settings2 size={18} />
              Agent workspace
            </button>
          )}{' '}
          <button
            type="button"
            onClick={() => onNavigate('/playground')}
            className="inline-flex items-center gap-2.5 px-2.5 py-1.5 rounded text-zinc-600 hover:text-zinc-900 hover:bg-white transition-colors text-[13px] font-medium cursor-pointer whitespace-nowrap"
          >
            <FlaskConical className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Playground</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2.5 px-2.5 py-1.5 rounded text-zinc-600 hover:text-zinc-900 hover:bg-white transition-colors text-[13px] font-medium cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Back to Website</span>
          </button>
        </div>
      </aside>

      {/* Main Dashboard Content */}
      <main className="flex-1 min-w-0 bg-white p-6 lg:p-8 flex flex-col gap-6">
        {children}
      </main>
    </div>
  );
}
