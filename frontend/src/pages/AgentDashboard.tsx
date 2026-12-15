import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Bot,
  BrainCircuit,
  Plus,
  Ellipsis,
  RefreshCw,
  LayoutDashboard,
  ReceiptText,
} from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { GroupEditor, readGroups, type Group } from '../components/AgentGroups';
import { GroupActivity } from '../components/SavedActivity';
import { accountApi, type Agent } from '../services/accountApi';
import type { RoutePath } from '../types/security';

export default function AgentDashboard({
  user,
  onNavigate,
  initialAgent,
  onWorkspace,
  logs,
  onLogs,
}: {
  user: User;
  initialAgent: string;
  onWorkspace: (id: string) => void;
  onNavigate: (path: RoutePath) => void;
  logs: boolean;
  onLogs: (show: boolean) => void;
}) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [status, setStatus] = useState('loading');
  const [retry, setRetry] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [selected, select] = useState(initialAgent);
  const [expanded, expand] = useState<string[]>([]);
  const [editing, edit] = useState<Group | null | undefined>();
  useEffect(() => {
    let active = true;
    setStatus('loading');
    accountApi<{ agents: Agent[] }>('/agents')
      .then(({ agents }) => {
        if (!active) return;
        setAgents(agents);
        const parent = readGroups(
          user.user_metadata?.flowerroot_groups,
          agents,
        ).find((g) => g.ids.includes(initialAgent));
        if (parent) expand([parent.name]);
        setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('failed');
      });
    return () => {
      active = false;
    };
  }, [retry]);
  const groups = readGroups(user.user_metadata?.flowerroot_groups, agents);
  const loose = agents.filter((a) => !groups.some((g) => g.ids.includes(a.id)));
  const group =
    groups.find((g) => 'group:' + g.name === selected) ||
    (!selected ? groups[0] : undefined);
  const agent = agents.find((a) => a.id === selected) || loose[0] || agents[0];
  const members = group
    ? agents.filter((a) => group.ids.includes(a.id))
    : agent
      ? [agent]
      : [];
  const row = (active: boolean) =>
    'flex items-center gap-2 text-[13px] rounded-md border font-medium min-w-0 ' +
    (active
      ? 'border-zinc-200 bg-white text-[#005d42]'
      : 'border-transparent text-zinc-600 hover:bg-white');
  const agentRow = (a: Agent) => (
    <button
      key={a.id}
      className={row(!group && agent?.id === a.id) + ' w-full py-2 px-2.5'}
      onClick={() => select(a.id)}
    >
      <Bot size={17} className="shrink-0" />
      <span title={a.name} className="truncate">
        {a.name}
      </span>
    </button>
  );
  const sidebar = (
    <nav aria-label="Agents" className="flex flex-col gap-1">
      <div className="flex items-center justify-between mb-1 px-2 text-[13px] font-semibold text-zinc-700">
        Agents
        {!!agents.length && (
          <button
            aria-label="Create group"
            title="Create group"
            className="p-1 rounded hover:bg-white"
            onClick={() => edit(null)}
          >
            <Plus size={17} />
          </button>
        )}
      </div>
      {groups.map((g) => {
        const open = expanded.includes(g.name);
        const toggle = () =>
          expand(
            open ? expanded.filter((v) => v !== g.name) : [...expanded, g.name],
          );
        return (
          <div key={g.name}>
            <div className={row(group === g) + ' pr-1'}>
              <button
                className="flex items-center gap-2 flex-1 min-w-0 py-2 pl-2.5"
                aria-expanded={open}
                onClick={() => {
                  select('group:' + g.name);
                  toggle();
                }}
              >
                <BrainCircuit className="shrink-0" size={17} />
                <span className="truncate" title={g.name}>
                  {g.name}
                </span>
              </button>
              <button
                className="p-1"
                aria-label={'Edit ' + g.name}
                onClick={() => edit(g)}
              >
                <Ellipsis size={16} />
              </button>
            </div>
            {open && (
              <div className="my-1 rounded-md bg-zinc-100/70">
                {agents.filter((a) => g.ids.includes(a.id)).map(agentRow)}
                {g.ids.length < agents.length && (
                  <button
                    onClick={() => edit(g)}
                    className="flex items-center gap-1 text-xs font-medium text-[#005d42] hover:bg-emerald-50 rounded-md px-2.5 py-2"
                  >
                    <Plus size={14} />
                    Add agent
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
      {loose.map(agentRow)}
    </nav>
  );
  return (
    <DashboardShell
      sidebar={sidebar}
      onNavigate={(path) =>
        path === '/workspace'
          ? onWorkspace(members[0]?.id || '')
          : onNavigate(path)
      }
    >
      {editing !== undefined && (
        <GroupEditor
          agents={agents}
          groups={groups}
          current={editing || undefined}
          close={() => edit(undefined)}
          saved={(name) => {
            edit(undefined);
            select(name ? 'group:' + name : '');
            expand((prev) => [
              ...prev.filter((v) => v !== editing?.name && v !== name),
              ...(name ? [name] : []),
            ]);
          }}
        />
      )}
      {status === 'loading' ? (
        <p role="status">Loading agents…</p>
      ) : status === 'failed' ? (
        <p role="alert">
          Could not load agents.{' '}
          <button onClick={() => setRetry(retry + 1)}>Retry</button>
        </p>
      ) : !agent ? (
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="mt-4 text-sm text-zinc-600">
            Create an agent in your workspace to start tracking activity.
          </p>
          <button
            className="mt-4 text-sm font-semibold text-[#005d42]"
            onClick={() => onNavigate('/workspace')}
          >
            Open Agent workspace
          </button>
        </div>
      ) : (
        <>
          <header className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-200">
            <div className="min-w-0">
              <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] break-words">
                {group?.name || agent.name}
              </h1>
              <p className="text-[13px] text-zinc-600 mt-1">
                {group
                  ? members.length +
                    (members.length === 1 ? ' agent' : ' agents')
                  : 'Agent dashboard'}
              </p>
            </div>
            <button
              className="flex items-center gap-2 rounded-md border border-zinc-200 px-3 py-2 text-[13px] font-medium hover:bg-zinc-50"
              onClick={() => setRefresh(refresh + 1)}
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          </header>
          <nav
            aria-label="Dashboard views"
            className="flex gap-1 bg-zinc-50 border border-zinc-200 p-1 rounded-lg self-start"
          >
            {[false, true].map((v) => {
              const Icon = v ? ReceiptText : LayoutDashboard;
              return (
                <button
                  key={String(v)}
                  aria-pressed={logs === v}
                  onClick={() => {
                    if (v !== logs) onLogs(v);
                  }}
                  className={row(logs === v) + ' px-3 py-1.5'}
                >
                  <Icon size={15} />
                  {v ? 'Activity Logs' : 'Overview'}
                </button>
              );
            })}
          </nav>
          <GroupActivity
            key={group ? 'g:' + group.name : agent.id}
            members={members}
            refresh={refresh}
            group={!!group}
            all={logs}
            onLogs={onLogs}
          />
        </>
      )}
    </DashboardShell>
  );
}
