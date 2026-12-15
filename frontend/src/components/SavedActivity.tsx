import { getBadgeClasses } from '../data/securityData';
import { useEffect, useState } from 'react';
import {
  accountApi,
  type Agent,
  type SecurityEvent,
} from '../services/accountApi';
import {
  computeSessionMetrics,
  computeLayerActivitySummary,
} from '../services/sessionSecurityStore';
import type {
  SessionSecurityDecision,
  SessionSecurityLayer,
} from '../types/security';
import { SecuritySummary } from './SecuritySummary';
const layers: Record<string, SessionSecurityLayer> = {
  scan: 'Input Scanner',
  authorize: 'Action Authorization',
  output: 'Output Inspector',
};
const outcomes: Record<string, SessionSecurityDecision> = {
  continue: 'Continue',
  allow: 'Allowed',
  allowed: 'Allowed',
  review: 'Review',
  block: 'Blocked',
  blocked: 'Blocked',
  redact: 'Redacted',
  redacted: 'Redacted',
};
type Row = SecurityEvent & { agentName?: string };
export function GroupActivity({
  members,
  all,
  onLogs,
  group,
  refresh,
}: {
  members: Agent[];
  all: boolean;
  onLogs: (v: boolean) => void;
  group: boolean;
  refresh: number;
}) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const ids = JSON.stringify(members.map((a) => a.id));
  useEffect(() => {
    let active = true;
    setRows(null);
    setFailed(false);
    Promise.all(
      members.map(async (a) => {
        const { events } = await accountApi<{ events: SecurityEvent[] }>(
          '/agents/' + a.id + '/events?limit=100',
        );
        return events.map((e) => ({ ...e, agentName: a.name }));
      }),
    )
      .then((results) => {
        if (active)
          setRows(
            results
              .flat()
              .sort(
                (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
              ),
          );
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [ids, refresh]);
  if (failed)
    return <p role="alert">Could not load activity. Refresh to retry.</p>;
  if (!rows) return <p role="status">Loading group activity…</p>;
  return (
    <SavedActivity events={rows} group={group} all={all} onLogs={onLogs} />
  );
}
export function SavedActivity({
  events,
  group = false,
  workspace = false,
  all = false,
  onLogs,
}: {
  events: Row[];
  group?: boolean;
  workspace?: boolean;
  all?: boolean;
  onLogs?: (v: boolean) => void;
}) {
  const [stage, setStage] = useState(''),
    [filter, setFilter] = useState(''),
    [search, setSearch] = useState('');
  const rows = events.map((e) => ({
    ...e,
    layer: layers[e.stage],
    verdict: outcomes[(e.outcome || e.decision || '').toLowerCase()],
  }));
  const logs = rows
    .filter((e) => e.layer && e.verdict)
    .map((e) => ({ layer: e.layer, decision: e.verdict }));
  const filtered = rows.filter(
    (e) =>
      (!stage || stage === e.stage) &&
      (!filter || filter === e.verdict) &&
      [
        e.agentName,
        e.layer,
        e.reason_code,
        e.category,
        e.matched_rule,
        e.tool,
        e.trace_id,
      ]
        .join(' ')
        .replaceAll('_', ' ')
        .toLowerCase()
        .includes(search.trim().replaceAll('_', ' ').toLowerCase()),
  );
  const visible = all || workspace ? filtered : rows.slice(0, 6);
  const control =
    'text-sm border border-zinc-200 bg-white rounded-md px-3 py-2 max-w-full';
  return (
    <div className="flex flex-col gap-5">
      {workspace && (
        <section>
          <h2 className="text-lg font-semibold tracking-tight mb-3">
            Recent decisions
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-5 rounded-xl border border-zinc-200 bg-white py-5">
            {['Events', 'Review', 'Blocked', 'Redacted'].map((label, i) => (
              <div
                key={label}
                className="px-5 even:border-l sm:[&:not(:first-child)]:border-l border-zinc-200"
              >
                <div className="text-sm text-zinc-600">{label}</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-[#112f28]">
                  {i
                    ? filtered.filter((e) => e.verdict === label).length
                    : filtered.length}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      {!all && !workspace && (
        <SecuritySummary
          metrics={computeSessionMetrics(logs)}
          layerSummary={computeLayerActivitySummary(logs)}
          scope={group ? 'Up to 100 per agent' : 'Latest 100'}
        />
      )}
      {logs.length !== rows.length && (
        <p role="status">
          Unrecognized decisions appear only in the event log.
        </p>
      )}
      <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <h2 className="text-[15px] font-medium">
            {workspace
              ? 'Saved activity'
              : all
                ? 'Activity logs'
                : 'Recent events'}
          </h2>
          {!workspace && !all && rows.length > 6 && (
            <button
              className="text-sm font-medium text-[#005d42]"
              onClick={() => onLogs?.(true)}
            >
              {all ? 'Back to overview' : 'View all (' + rows.length + ')'}
            </button>
          )}
        </div>
        {(all || workspace) && (
          <div className="flex flex-wrap gap-2 px-5 pb-4">
            <select
              aria-label="Stage"
              className={control}
              value={stage}
              onChange={(e) => setStage(e.target.value)}
            >
              <option value="">All stages</option>
              {Object.entries(layers).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select
              aria-label="Decision"
              className={control}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">All decisions</option>
              {Array.from(new Set(Object.values(outcomes))).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <input
              type="search"
              aria-label="Search activity"
              className={control + ' grow'}
              placeholder="Search activity"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
        <div className="sm:hidden divide-y divide-zinc-200">
          {visible.map((e, i) => (
            <details
              key={e.trace_id + ':' + i}
              className="p-4 text-sm border-t border-zinc-100"
            >
              <summary className="cursor-pointer list-none">
                <span className="flex justify-between gap-2">
                  <span>{e.layer || e.stage}</span>
                  <span className="font-medium">{e.verdict || 'Unknown'}</span>
                </span>
                <span className="text-zinc-500 text-xs">
                  {group && e.agentName + ' · '}
                  {new Date(e.created_at).toLocaleString()}
                </span>
              </summary>
              <p className="mt-2 text-xs break-words">
                {[e.reason_code, e.matched_rule, e.category, e.tool]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <p className="mt-1 text-xs text-zinc-500 break-all">
                {e.trace_id}
              </p>
            </details>
          ))}
        </div>
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-zinc-50 text-zinc-600">
              <tr>
                {[
                  'Timestamp',
                  ...(group ? ['Agent'] : []),
                  'Security layer',
                  'Decision',
                  'Reason',
                  'Trace ID',
                ].map((h) => (
                  <th key={h} className="px-5 py-2.5 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {visible.map((e, i) => (
                <tr className="hover:bg-zinc-50 transition-colors" key={i}>
                  <td className="px-5 py-3 whitespace-nowrap text-zinc-600 font-mono text-xs tabular-nums">
                    {new Date(e.created_at).toLocaleString()}
                  </td>
                  {group && <td className="px-5 py-3">{e.agentName}</td>}
                  <td className="px-5 py-3 whitespace-nowrap font-medium">
                    {e.layer || e.stage}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={
                        'inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-medium ' +
                        (e.verdict ? getBadgeClasses(e.verdict) : 'bg-zinc-100')
                      }
                    >
                      {e.verdict || 'Unknown'}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="capitalize">
                      {e.reason_code?.replaceAll('_', ' ').toLowerCase()}
                    </span>
                    <div className="text-xs text-zinc-500">
                      {[e.matched_rule, e.category, e.tool]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </td>
                  <td
                    className="px-5 py-3 font-mono text-xs"
                    title={e.trace_id}
                  >
                    {e.trace_id.slice(0, 8)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && (
          <p className="p-5 text-sm text-zinc-500">
            {rows.length ? 'No matching events' : 'No events yet'}
          </p>
        )}
      </section>
    </div>
  );
}
