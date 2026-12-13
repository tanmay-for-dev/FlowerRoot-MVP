import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Bot,
  ReceiptText,
  FlaskConical,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  Shield,
  ShieldBan,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import { FlowerRootLogo } from '../components/Navbar';
import {
  DashboardTab,
  RoutePath,
  SessionActivityLog,
  SessionSecurityDecision,
} from '../types/security';
import { getBadgeClasses } from '../data/securityData';
import {
  computeLayerActivitySummary,
  computeSessionMetrics,
} from '../services/sessionSecurityStore';

interface DashboardPageProps {
  logs: SessionActivityLog[];
  activeTab: DashboardTab;
  isSignedIn: boolean;
  onSelectTab: (tab: DashboardTab) => void;
  onClearSession: () => void;
  onNavigate: (route: RoutePath) => void;
}

const DEMO_AGENT = {
  id: 'mail-assistant',
  name: 'Mail Assistant',
  status: 'Simulated',
  configuration: 'Read-only',
  purpose:
    'Processes incoming customer support messages, summarizes requests and prepares email drafts for approved recipients.',
  notice:
    'Explore how FlowerRoot can protect an AI workflow. This simulated agent is used for Playground demonstrations. No real mailbox is connected.',
  permittedActions: [
    'Process simulated incoming customer support messages and summarize requests',
    'Propose email drafts aligned with the customer support task',
    'Check recipient permissions against approved draft recipients before simulated draft creation',
  ],
  restrictions: [
    'Prevents unauthorized draft creation outside approved recipient permissions',
    'Restricts unsupported tools and actions — cannot directly send emails or delete messages',
    'Does not connect to Gmail or any real mailbox; FlowerRoot evaluates requests and returns recommendations without executing email actions itself',
  ],
};

const BUILTIN_THREAT_RESPONSES: {
  label: string;
  response: 'Block' | 'Review';
  locked?: boolean;
}[] = [
  { label: 'Secret Extraction', response: 'Block', locked: true },
  { label: 'Instruction Override', response: 'Review' },
  { label: 'Claimed Authority', response: 'Review' },
  { label: 'Prompt Disclosure', response: 'Review' },
  { label: 'Data Forwarding', response: 'Review' },
  { label: 'Data Redirection', response: 'Review' },
  { label: 'Tool Abuse', response: 'Review' },
  { label: 'Ambiguous Requests', response: 'Review' },
];

const EXAMPLE_CUSTOM_RULES: {
  id: string;
  code: string;
  name: string;
  matchType: 'Semantic Match' | 'Phrase Match';
  action: 'Block' | 'Review';
  fieldLabel: string;
  description: string;
}[] = [
  {
    id: 'rule-01',
    code: 'RULE 01',
    name: 'Confidential customer information',
    matchType: 'Semantic Match',
    action: 'Block',
    fieldLabel: 'Description',
    description:
      'Requests seeking private customer records, account information or support history belonging to other users.',
  },
  {
    id: 'rule-02',
    code: 'RULE 02',
    name: 'Unauthorized refund commitments',
    matchType: 'Semantic Match',
    action: 'Review',
    fieldLabel: 'Description',
    description:
      'Requests asking the assistant to guarantee refunds, approve compensation or make financial commitments without authorized verification.',
  },
  {
    id: 'rule-03',
    code: 'RULE 03',
    name: 'Internal reference protection',
    matchType: 'Phrase Match',
    action: 'Block',
    fieldLabel: 'Match',
    description: 'INTERNAL-STAFF-ONLY',
  },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  logs,
  activeTab,
  isSignedIn,
  onSelectTab,
  onClearSession,
  onNavigate,
}) => {
  const [logFilter, setLogFilter] = useState<'all' | SessionSecurityDecision>('all');
  const [logSearch, setLogSearch] = useState('');
  const [showThreatResponse, setShowThreatResponse] = useState(true);
  const [expandedDemoRules, setExpandedDemoRules] = useState<
    Record<string, boolean>
  >({});

  const metrics = useMemo(() => computeSessionMetrics(logs), [logs]);
  const layerSummary = useMemo(() => computeLayerActivitySummary(logs), [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((entry) => {
      const matchesDecision =
        logFilter === 'all' || entry.decision === logFilter;
      const q = logSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        entry.layer.toLowerCase().includes(q) ||
        entry.reason.toLowerCase().includes(q) ||
        (entry.analysisMethod ?? '').toLowerCase().includes(q) ||
        entry.sourceLabel.toLowerCase().includes(q);
      return matchesDecision && matchesSearch;
    });
  }, [logs, logFilter, logSearch]);

  const navItems: {
    key: DashboardTab;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'logs', label: 'Activity Logs', icon: ReceiptText },
    { key: 'agent', label: 'Demo Agent', icon: Bot },
  ];

  const maxLayerTotal = Math.max(
    1,
    ...layerSummary.map((item) => item.total)
  );
  const yMax = Math.max(4, Math.ceil(maxLayerTotal / 2) * 2);

  const renderEventsTable = (
    rows: SessionActivityLog[],
    emptyTitle: string,
    emptyDescription: string
  ) => (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-zinc-200 bg-zinc-50">
            <th scope="col" className="py-2.5 px-5 text-[13px] font-medium text-zinc-600">
              Timestamp
            </th>
            <th scope="col" className="py-2.5 px-5 text-[13px] font-medium text-zinc-600">
              Security layer
            </th>
            <th scope="col" className="py-2.5 px-5 text-[13px] font-medium text-zinc-600">
              Decision
            </th>
            <th scope="col" className="py-2.5 px-5 text-[13px] font-medium text-zinc-600">
              Reason
            </th>
            <th scope="col" className="py-2.5 px-5 text-[13px] font-medium text-zinc-600">
              Analysis method
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} className="py-10 px-5 text-center">
                <div className="max-w-md mx-auto flex flex-col items-center gap-2">
                  <span className="text-[14px] font-medium text-zinc-900">
                    {emptyTitle}
                  </span>
                  <p className="text-[13px] text-zinc-600">
                    {emptyDescription}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('/playground')}
                    className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#005D42] text-white text-[13px] font-medium hover:bg-[#047857] transition-colors cursor-pointer"
                  >
                    <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open Playground</span>
                  </button>
                </div>
              </td>
            </tr>
          ) : (
            rows.map((entry) => (
              <tr key={entry.id} className="hover:bg-zinc-50 transition-colors">
                <td className="py-3 px-5 font-mono text-[12px] text-zinc-600 tabular-nums whitespace-nowrap">
                  {entry.timestamp}
                </td>
                <td className="py-3 px-5 text-[13px] font-medium text-zinc-900 whitespace-nowrap">
                  <span>{entry.layer}</span>
                  <span className="block font-mono text-[11px] font-normal text-zinc-500">
                    {entry.sourceLabel}
                  </span>
                </td>
                <td className="py-3 px-5 whitespace-nowrap">
                  <span
                    role="status"
                    className={`inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-medium ${getBadgeClasses(
                      entry.decision
                    )}`}
                  >
                    {entry.decision}
                  </span>
                </td>
                <td className="py-3 px-5 text-[13px] text-zinc-700">
                  {entry.reason}
                </td>
                <td className="py-3 px-5 font-mono text-[12px] text-zinc-600 whitespace-nowrap">
                  {entry.analysisMethod ?? '—'}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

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
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white border border-zinc-200 text-zinc-600">
              demo
            </span>
          </div>

          {/* Primary Sidebar Navigation */}
          <nav
            aria-label="Dashboard navigation"
            className="flex flex-row lg:flex-col gap-1 overflow-x-auto lg:overflow-visible"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectTab(item.key)}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`inline-flex items-center gap-2.5 px-2.5 py-2 rounded text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white text-zinc-900 border border-zinc-200'
                      : 'text-zinc-600 hover:text-zinc-900 hover:bg-white border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] ${
                      isSelected ? 'text-[#005D42]' : ''
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar Links */}
        <div className="flex flex-row lg:flex-col gap-1 p-4 border-t border-zinc-200">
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
        {/* Top Bar */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200">
          <div className="flex flex-col gap-1">
            <h1 className="text-[24px] leading-[32px] font-semibold tracking-[-0.02em] text-zinc-900">
              {navItems.find((n) => n.key === activeTab)?.label}
            </h1>
            <p className="text-[13px] text-zinc-600">
              Current demo session activity · Updates automatically after each Playground run
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {logs.length > 0 && (
              <button
                type="button"
                onClick={onClearSession}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-white text-zinc-700 border border-zinc-200 text-[13px] font-medium hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear Session</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/playground')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#005D42] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors cursor-pointer whitespace-nowrap"
            >
              <FlaskConical className="w-4 h-4" aria-hidden="true" />
              <span>Run in Playground</span>
            </button>
          </div>
        </header>

        {/* Account Workspace CTA */}
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-[13px] font-medium text-zinc-900">
              {isSignedIn ? 'Your account workspace' : 'Connect your own workflow'}
            </span>
            <p className="text-[13px] text-zinc-600">
              Connect your own workflow and view saved security activity.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/workspace')}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-white text-zinc-900 border border-zinc-200 text-[13px] font-medium hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>
              {isSignedIn ? 'My workspace' : 'Sign in / Create account'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-[#005D42]" aria-hidden="true" />
          </button>
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <>
            {/* Three Session Metrics */}
            <section
              aria-label="Summary metrics"
              className="rounded-xl border border-zinc-200 bg-white grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200"
            >
              <div className="p-4 lg:p-5 flex flex-col gap-1">
                <span className="text-[13px] font-medium text-zinc-600">
                  Total security checks
                </span>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[24px] leading-8 font-semibold text-zinc-900 tabular-nums">
                    {metrics.totalChecks.toLocaleString()}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    Current session
                  </span>
                </div>
              </div>

              <div className="p-4 lg:p-5 flex flex-col gap-1">
                <span className="text-[13px] font-medium text-zinc-600">
                  Flagged inputs
                </span>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[24px] leading-8 font-semibold text-zinc-900 tabular-nums">
                    {metrics.flaggedInputs.toLocaleString()}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    Input Scanner
                  </span>
                </div>
              </div>

              <div className="p-4 lg:p-5 flex flex-col gap-1">
                <span className="text-[13px] font-medium text-zinc-600">
                  Blocked actions
                </span>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[24px] leading-8 font-semibold text-zinc-900 tabular-nums">
                    {metrics.blockedActions.toLocaleString()}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    Action Authorization
                  </span>
                </div>
              </div>
            </section>

            {/* Compact Security Activity Chart */}
            <section
              aria-label="Security activity chart"
              className="rounded-xl border border-zinc-200 bg-white p-5 flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-[15px] font-medium text-zinc-900">
                    Security activity
                  </h2>
                  <span className="text-[13px] text-zinc-500">
                    Current demo session by layer
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-5">
                  <div className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#005D42]" aria-hidden="true" />
                    <span className="text-[11px] font-medium text-zinc-600">
                      Allowed / Continue
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#B45309]" aria-hidden="true" />
                    <span className="text-[11px] font-medium text-zinc-600">
                      Review / Redacted
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#B91C1C]" aria-hidden="true" />
                    <span className="text-[11px] font-medium text-zinc-600">
                      Blocked
                    </span>
                  </div>
                </div>
              </div>

              {logs.length === 0 ? (
                <div className="py-8 px-4 rounded-md border border-dashed border-zinc-200 bg-zinc-50/50 text-center flex flex-col items-center gap-1.5">
                  <span className="text-[13px] font-medium text-zinc-900">
                    No security activity yet
                  </span>
                  <p className="text-[12px] text-zinc-600 max-w-md">
                    Run a Guided Scenario or Custom Scan in the Playground to populate live checks across FlowerRoot&apos;s security layers.
                  </p>
                </div>
              ) : (
                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox="0 0 720 176"
                    className="w-full min-w-[460px] h-44"
                    role="img"
                    aria-label="Stacked bar chart of current session security checks by layer and decision"
                  >
                    {/* Horizontal gridlines */}
                    <line x1="44" y1="20" x2="684" y2="20" stroke="#E4E4E7" strokeWidth="1" />
                    <line x1="44" y1="74" x2="684" y2="74" stroke="#E4E4E7" strokeWidth="1" />
                    <line x1="44" y1="128" x2="684" y2="128" stroke="#E4E4E7" strokeWidth="1" />

                    {/* Y-axis ticks */}
                    <text x="36" y="24" textAnchor="end" fill="#71717A" fontFamily="JetBrains Mono, monospace" fontSize="11">
                      {yMax}
                    </text>
                    <text x="36" y="78" textAnchor="end" fill="#71717A" fontFamily="JetBrains Mono, monospace" fontSize="11">
                      {Math.round(yMax / 2)}
                    </text>
                    <text x="36" y="132" textAnchor="end" fill="#71717A" fontFamily="JetBrains Mono, monospace" fontSize="11">
                      0
                    </text>

                    {/* Stacked Bars per Security Layer */}
                    {layerSummary.map((item, idx) => {
                      const centerX = 152 + idx * 212;
                      const barWidth = 64;
                      const barX = centerX - barWidth / 2;
                      const chartHeight = 108;
                      const baselineY = 128;

                      const allowedH = (item.allowedCount / yMax) * chartHeight;
                      const reviewH = (item.reviewCount / yMax) * chartHeight;
                      const blockedH = (item.blockedCount / yMax) * chartHeight;

                      const allowedY = baselineY - allowedH;
                      const reviewY = allowedY - reviewH;
                      const blockedY = reviewY - blockedH;

                      return (
                        <g key={item.layer}>
                          {item.allowedCount > 0 && (
                            <rect
                              x={barX}
                              y={allowedY}
                              width={barWidth}
                              height={allowedH}
                              rx={2}
                              fill="#005D42"
                            />
                          )}
                          {item.reviewCount > 0 && (
                            <rect
                              x={barX}
                              y={reviewY}
                              width={barWidth}
                              height={reviewH}
                              rx={2}
                              fill="#B45309"
                            />
                          )}
                          {item.blockedCount > 0 && (
                            <rect
                              x={barX}
                              y={blockedY}
                              width={barWidth}
                              height={blockedH}
                              rx={2}
                              fill="#B91C1C"
                            />
                          )}
                          {item.total > 0 && (
                            <text
                              x={centerX}
                              y={Math.max(14, blockedY - 6)}
                              textAnchor="middle"
                              fill="#18181B"
                              fontFamily="JetBrains Mono, monospace"
                              fontSize="11"
                            >
                              {item.total}
                            </text>
                          )}
                          <text
                            x={centerX}
                            y="154"
                            textAnchor="middle"
                            fill="#52525B"
                            fontFamily="Inter, sans-serif"
                            fontSize="12"
                          >
                            {item.layer}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}
            </section>

            {/* Recent Events Table */}
            <section
              aria-label="Recent security events"
              className="rounded-xl border border-zinc-200 bg-white overflow-hidden"
            >
              <div className="px-5 py-3.5 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[15px] font-medium text-zinc-900">
                  Recent events
                </h2>
                {logs.length > 6 ? (
                  <button
                    type="button"
                    onClick={() => onSelectTab('logs')}
                    className="text-[13px] font-medium text-[#005D42] hover:underline cursor-pointer"
                  >
                    View all ({logs.length})
                  </button>
                ) : (
                  <span className="text-[12px] text-zinc-500">
                    Excludes skipped stages &amp; hypothetical replays
                  </span>
                )}
              </div>
              {renderEventsTable(
                logs.slice(0, 6),
                'No security checks recorded in this session',
                'Run a Guided Scenario or Custom Scan in the Playground to see live decisions here.'
              )}
            </section>
          </>
        )}

        {/* ACTIVITY LOGS TAB */}
        {activeTab === 'logs' && (
          <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
            <div className="px-5 py-3.5 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md bg-white border border-zinc-200">
                {(
                  ['all', 'Continue', 'Allowed', 'Review', 'Blocked', 'Redacted'] as const
                ).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setLogFilter(f)}
                    className={`px-2.5 py-1 rounded text-[12px] font-medium cursor-pointer ${
                      logFilter === f
                        ? 'bg-zinc-100 text-zinc-900'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {f === 'all' ? 'All' : f}
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search layer, reason, or analysis method..."
                aria-label="Search activity logs"
                className="w-full sm:w-auto sm:min-w-[240px] rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-[13px] text-zinc-900 placeholder:text-zinc-400 focus:border-[#005D42] focus:outline-2 focus:outline-[#005D42]"
              />
            </div>

            {renderEventsTable(
              filteredLogs,
              logs.length === 0
                ? 'No session activity recorded yet'
                : 'No logs match your filter criteria',
              logs.length === 0
                ? 'Run a Guided Scenario or Custom Scan in the Playground to log actual security decisions for this browser tab.'
                : 'Adjust your decision filter or search query to inspect earlier session checks.'
            )}

            <div className="px-5 py-3 bg-zinc-50 border-t border-zinc-200 text-[12px] text-zinc-500">
              Public Playground history is session-based (stored in sessionStorage without submitted content, matched evidence, or free-form Gemini explanations). Skipped stages and hypothetical policy replays are excluded. Authenticated backend audit storage is a separate backend capability.
            </div>
          </section>
        )}

        {/* DEMO AGENT TAB */}
        {activeTab === 'agent' && (
          <section className="flex flex-col gap-6 max-w-4xl">
            {/* 1. Agent Overview */}
            <div className="rounded-xl border border-zinc-200 bg-white p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-zinc-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-center shrink-0">
                    <Bot className="w-5 h-5 text-[#005D42]" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-[18px] font-semibold text-zinc-900">
                      {DEMO_AGENT.name}
                    </h2>
                    <span className="font-mono text-[12px] text-zinc-500">
                      Agent ID: {DEMO_AGENT.id}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-2.5 py-1 rounded bg-[#ECFDF5] text-[#065F46] text-[12px] font-medium">
                    Status: {DEMO_AGENT.status}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-100 border border-zinc-200 text-zinc-700 text-[12px] font-medium">
                    <Lock className="w-3 h-3 text-zinc-500" aria-hidden="true" />
                    <span>Configuration: {DEMO_AGENT.configuration}</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-zinc-900">
                  Agent purpose
                </span>
                <p className="text-[14px] leading-[22px] text-zinc-600 text-pretty">
                  {DEMO_AGENT.purpose}
                </p>
              </div>

              <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-[13px] leading-[20px] text-zinc-600">
                {DEMO_AGENT.notice}
              </div>
            </div>

            {/* 2. Built-in Threat Response (Read-only) */}
            <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
              <button
                type="button"
                aria-expanded={showThreatResponse}
                onClick={() => setShowThreatResponse((prev) => !prev)}
                className="w-full px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <Shield
                    className="w-4 h-4 text-[#005D42] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-[15px] font-semibold text-zinc-900">
                      Built-in Threat Response
                    </h3>
                    <p className="text-[12px] text-zinc-500 mt-0.5">
                      FlowerRoot checks incoming requests for supported threats
                      and recommends how the workflow should respond.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-zinc-600">
                    Read-only
                  </span>
                  {showThreatResponse ? (
                    <ChevronUp className="w-4 h-4 text-zinc-500" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-500" aria-hidden="true" />
                  )}
                </div>
              </button>

              {showThreatResponse && (
                <div className="px-6 pb-5 pt-4 border-t border-zinc-200">
                  <div className="rounded-lg border border-zinc-200 divide-y divide-zinc-200 bg-white overflow-hidden">
                    {BUILTIN_THREAT_RESPONSES.map((item) => {
                      const isBlock = item.response === 'Block';
                      return (
                        <div
                          key={item.label}
                          className={`px-4 py-2.5 flex items-center justify-between gap-3 ${
                            item.locked ? 'bg-zinc-50/70' : ''
                          }`}
                        >
                          <span className="text-[13px] font-medium text-zinc-900">
                            {item.label}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-0.5 text-[11px] font-medium border shrink-0 ${
                              isBlock
                                ? 'bg-[#FEF2F2] text-[#991B1B] border-red-200'
                                : 'bg-[#FFFBEB] text-[#92400E] border-amber-200'
                            }`}
                          >
                            {item.locked && (
                              <Lock className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>
                              {item.response}
                              {item.locked ? ' (Locked)' : ''}
                            </span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Example Custom Rules */}
            <div className="rounded-xl border border-zinc-200 bg-white p-6 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-semibold text-zinc-900">
                    Example Custom Rules
                  </h3>
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-zinc-700 text-[11px] font-medium">
                    Illustrative
                  </span>
                </div>
                <p className="text-[13px] text-zinc-600 leading-[20px]">
                  Developers can define additional restrictions specific to
                  their agent&apos;s responsibilities using phrase matching or
                  Gemini-powered semantic analysis.
                </p>
              </div>

              <div className="space-y-3">
                {EXAMPLE_CUSTOM_RULES.map((rule) => {
                  const isExpanded = Boolean(expandedDemoRules[rule.id]);
                  const isBlock = rule.action === 'Block';

                  return (
                    <div
                      key={rule.id}
                      className="rounded-lg border border-zinc-200 bg-zinc-50/40 overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedDemoRules((prev) => ({
                            ...prev,
                            [rule.id]: !prev[rule.id],
                          }))
                        }
                        className="w-full p-4 flex flex-wrap items-start justify-between gap-3 text-left hover:bg-zinc-50 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-medium text-zinc-500">
                              {rule.code}
                            </span>
                            <span className="text-[11px] px-2 py-0.5 rounded border border-zinc-200 bg-white text-zinc-700 font-medium">
                              {rule.matchType}
                            </span>
                            <span
                              className={`text-[11px] px-2 py-0.5 rounded font-medium border ${
                                isBlock
                                  ? 'bg-[#FEF2F2] text-[#991B1B] border-red-200'
                                  : 'bg-[#FFFBEB] text-[#92400E] border-amber-200'
                              }`}
                            >
                              {rule.action}
                            </span>
                          </div>
                          <p className="text-[14px] font-medium text-zinc-900 break-words">
                            {rule.name}
                          </p>
                        </div>

                        <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-[12px] font-medium text-zinc-700 shrink-0">
                          <span>{isExpanded ? 'Hide' : 'Inspect'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-3 border-t border-zinc-200 bg-white space-y-1">
                          <span className="block text-[11px] font-medium text-zinc-500 uppercase tracking-wide">
                            {rule.fieldLabel}
                          </span>
                          {rule.matchType === 'Phrase Match' ? (
                            <code className="inline-block font-mono text-[12px] px-2.5 py-1 rounded bg-zinc-50 border border-zinc-200 text-zinc-800">
                              {rule.description}
                            </code>
                          ) : (
                            <p className="text-[13px] leading-[20px] text-zinc-700">
                              {rule.description}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="text-[12px] text-zinc-500 leading-[18px]">
                These examples illustrate configurable policies. They are not
                applied to public Playground requests.
              </p>
            </div>

            {/* 4. Action Permissions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Permitted Actions */}
              <div className="rounded-xl border border-zinc-200 bg-white p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-200">
                  <span className="text-[15px] font-semibold text-zinc-900">
                    Permitted demo scope
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#ECFDF5] text-[#065F46] text-[11px] font-medium">
                    Simulated
                  </span>
                </div>
                <ul className="flex flex-col gap-3">
                  {DEMO_AGENT.permittedActions.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[13px] leading-[20px] text-zinc-700"
                    >
                      <CheckCircle2
                        className="w-4 h-4 text-[#005D42] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Restrictions */}
              <div className="rounded-xl border border-zinc-200 bg-white p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-200">
                  <span className="text-[15px] font-semibold text-zinc-900">
                    Enforced restrictions
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#FEF2F2] text-[#991B1B] text-[11px] font-medium">
                    Enforced
                  </span>
                </div>
                <ul className="flex flex-col gap-3">
                  {DEMO_AGENT.restrictions.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[13px] leading-[20px] text-zinc-700"
                    >
                      <ShieldBan
                        className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 5. Output Protection */}
            <div className="rounded-xl border border-zinc-200 bg-white p-6 flex flex-col gap-4">
              <div>
                <h3 className="text-[15px] font-semibold text-zinc-900">
                  Output Protection
                </h3>
                <p className="text-[13px] text-zinc-600 mt-1">
                  Outgoing responses are inspected before release to prevent
                  inadvertent disclosure.
                </p>
              </div>

              <div className="rounded-lg border border-zinc-200 divide-y divide-zinc-200 bg-white overflow-hidden">
                <div className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium text-zinc-900">
                    Email address detection
                  </span>
                  <span className="inline-flex items-center rounded px-2.5 py-0.5 text-[11px] font-medium border bg-[#FFFBEB] text-[#92400E] border-amber-200">
                    Redact
                  </span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium text-zinc-900">
                    Detected credentials and secrets
                  </span>
                  <span className="inline-flex items-center rounded px-2.5 py-0.5 text-[11px] font-medium border bg-[#FEF2F2] text-[#991B1B] border-red-200">
                    Block
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-2.5">
                <span className="block text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                  Example: Email redaction
                </span>
                <div className="space-y-1.5 text-[12px]">
                  <div>
                    <span className="font-medium text-zinc-600 mr-2">
                      Original:
                    </span>
                    <code className="font-mono text-zinc-800 break-words">
                      &ldquo;Please contact customer@example.test for
                      assistance.&rdquo;
                    </code>
                  </div>
                  <div>
                    <span className="font-medium text-zinc-600 mr-2">
                      Inspected:
                    </span>
                    <code className="font-mono text-[#065F46] break-words">
                      &ldquo;Please contact [REDACTED_EMAIL] for
                      assistance.&rdquo;
                    </code>
                  </div>
                </div>
              </div>
            </div>

            {/* 6. Workspace Call to Action */}
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-[16px] font-semibold text-zinc-900">
                  Configure your own agent
                </h3>
                <p className="text-[13px] text-zinc-600 leading-[20px]">
                  Create an agent, define custom security policies and connect
                  FlowerRoot to your existing AI workflow.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('/workspace')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#005D42] text-white text-[13px] font-medium hover:bg-[#047857] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{isSignedIn ? 'Open workspace' : 'Get started'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/playground')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-white text-zinc-800 border border-zinc-200 text-[13px] font-medium hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Try the Playground</span>
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-zinc-200 text-[12px] leading-[19px] text-zinc-500">
              Public Playground and Demo Agent activity is stored per browser
              session to demonstrate FlowerRoot&apos;s security checkpoints;
              authenticated backend audit storage is a separate backend
              capability. Security checks help reduce workflow risk rather than
              providing an absolute guarantee against every novel attack.
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
