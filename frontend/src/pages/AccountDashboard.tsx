import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  ArrowLeft,
  Copy,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react';
import { FlowerRootLogo } from '../components/Navbar';
import { SecurityPoliciesSection } from '../components/workspace/SecurityPoliciesSection';
import {
  accountApi,
  Agent,
  AgentKey,
  apiBase,
  IssuedAgentKey,
  SecurityEvent,
  supabase,
} from '../services/accountApi';

const inputClass =
  'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-2 focus:outline-[#005D42]';
const primaryClass =
  'rounded-lg bg-[#005D42] text-white px-4 py-2.5 text-sm font-medium hover:bg-[#047857] disabled:opacity-50 disabled:cursor-wait inline-flex items-center justify-center gap-2 transition-colors cursor-pointer';
const secondaryClass =
  'rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer';

interface AccountDashboardProps {
  onHome: () => void;
  onDemo: () => void;
  isRecovery?: boolean;
  onRecoveryComplete?: () => void;
  initialError?: string;
}

function getAuthRedirectUrl(): string {
  if (
    typeof window !== 'undefined' &&
    window.location.hostname === 'localhost'
  ) {
    return `${window.location.origin}/dashboard`;
  }
  return 'https://flowerroot.ai.studio/dashboard';
}

function formatActivityOutcome(rawOutcome: string): {
  label: string;
  classes: string;
} {
  const normalized = rawOutcome.trim().toLowerCase();
  if (normalized === 'continue') {
    return { label: 'Continue', classes: 'bg-[#ECFDF5] text-[#065F46]' };
  }
  if (normalized === 'allow' || normalized === 'allowed') {
    return { label: 'Allow', classes: 'bg-[#ECFDF5] text-[#065F46]' };
  }
  if (normalized === 'review') {
    return { label: 'Review', classes: 'bg-[#FFFBEB] text-[#92400E]' };
  }
  if (normalized === 'redact' || normalized === 'redacted') {
    return { label: 'Redact', classes: 'bg-[#FFFBEB] text-[#92400E]' };
  }
  if (normalized === 'block' || normalized === 'blocked') {
    return { label: 'Block', classes: 'bg-[#FEF2F2] text-[#991B1B]' };
  }
  if (!normalized || normalized === 'unknown') {
    return { label: 'Unknown', classes: 'bg-zinc-100 text-zinc-700' };
  }
  return {
    label: rawOutcome.charAt(0).toUpperCase() + rawOutcome.slice(1),
    classes: 'bg-zinc-100 text-zinc-700',
  };
}

interface PendingConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export function AccountDashboard({
  onHome,
  onDemo,
  isRecovery = false,
  onRecoveryComplete,
  initialError = '',
}: AccountDashboardProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset' | 'recovery'>(
    isRecovery ? 'recovery' : 'signin'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);

  const [agents, setAgents] = useState<Agent[]>([]);
  const [selected, setSelected] = useState('');
  const [keys, setKeys] = useState<AgentKey[]>([]);
  const [events, setEvents] = useState<SecurityEvent[]>([]);

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [showAuthExample, setShowAuthExample] = useState(false);
  const [enableDraftAuth, setEnableDraftAuth] = useState(false);
  const [mailbox, setMailbox] = useState('');
  const [recipients, setRecipients] = useState('');

  const [keyLabel, setKeyLabel] = useState('n8n workflow');
  const [newKey, setNewKey] = useState('');
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<'overview' | 'policies'>(
    'overview'
  );
  const [policyDirty, setPolicyDirty] = useState(false);
  const [policySaving, setPolicySaving] = useState(false);
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmState | null>(null);

  const epoch = useRef(0);
  const selectedRef = useRef(selected);
  const lastUserIdRef = useRef<string | null>(null);
  selectedRef.current = selected;

  useEffect(() => {
    if (isRecovery) {
      setMode('recovery');
    }
  }, [isRecovery]);

  useEffect(() => {
    if (initialError) {
      setError(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      lastUserIdRef.current = data.session?.user.id ?? null;
      setSession(data.session);
      setReady(true);
      if (sessionError) {
        setError(sessionError.message);
      }
    });

    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (!active) return;
      const nextUserId = next?.user.id ?? null;
      const userChanged = nextUserId !== lastUserIdRef.current;
      lastUserIdRef.current = nextUserId;

      epoch.current += 1;
      setSession(next);
      setReady(true);

      if (event === 'PASSWORD_RECOVERY') {
        setMode('recovery');
      }

      if (!next || userChanged) {
        setNewKey('');
        setConfirmRevokeId(null);
        setShowCreate(false);
        setShowAuthExample(false);
        setEnableDraftAuth(false);
        setName('');
        setMailbox('');
        setRecipients('');
        setAgents([]);
        setSelected('');
        setKeys([]);
        setEvents([]);
        setWorkspaceTab('overview');
        setPolicyDirty(false);
        setPolicySaving(false);
        setPendingConfirm(null);
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  async function loadAgents() {
    const requestEpoch = epoch.current;
    const data = await accountApi<{ agents: Agent[] }>('/agents');
    if (requestEpoch !== epoch.current) return;
    setAgents(data.agents);
    setSelected((old) =>
      data.agents.some((a) => a.id === old) ? old : data.agents[0]?.id || ''
    );
  }

  async function loadDetails(id: string) {
    const requestEpoch = epoch.current;
    const [keyData, eventData] = await Promise.all([
      accountApi<{ keys: AgentKey[] }>(`/agents/${id}/keys`),
      accountApi<{ events: SecurityEvent[] }>(`/agents/${id}/events?limit=100`),
    ]);
    if (requestEpoch !== epoch.current || selectedRef.current !== id) return;
    setKeys(keyData.keys);
    setEvents(eventData.events);
  }

  useEffect(() => {
    if (!session) return;
    let active = true;
    setLoading(true);
    setError('');
    loadAgents()
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load agents.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [session?.user.id]);

  useEffect(() => {
    setNewKey('');
    setConfirmRevokeId(null);
    setKeys([]);
    setEvents([]);
    if (!selected) return;

    let active = true;
    setLoading(true);
    loadDetails(selected)
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load agent details.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selected]);

  const agent = agents.find((a) => a.id === selected);
  const activeKeyCount = keys.filter((k) => !k.revoked_at).length;

  const handlePolicyVersionUpdated = useCallback(
    (agentId: string, version: string) => {
      setAgents((prev) =>
        prev.map((a) =>
          a.id === agentId && a.policy_version !== version
            ? { ...a, policy_version: version }
            : a
        )
      );
    },
    []
  );

  useEffect(() => {
    if (!session || !agent || !policyDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [session, agent, policyDirty]);

  const confirmNavigationIfDirty = useCallback(
    (action: () => void, title = 'Discard unsaved policy changes?') => {
      if (policySaving) return;
      if (session && agent && policyDirty) {
        setPendingConfirm({
          title,
          message: `You have unsaved Security Policy edits for ${agent.name}. Leaving now will discard those edits.`,
          confirmLabel: 'Leave & discard',
          onConfirm: action,
        });
        return;
      }
      action();
    },
    [agent, policyDirty, policySaving, session]
  );

  const snippet = [
    `curl -X POST '${apiBase}/v1/scan' \\`,
    `  -H 'Authorization: Bearer YOUR_AGENT_API_KEY' \\`,
    `  -H 'Content-Type: application/json' \\`,
    `  -d '${JSON.stringify({
      agent_id: agent?.name || 'your-agent',
      task: 'Summarize this email',
      source: 'email',
      content: 'Please confirm our meeting tomorrow.',
    })}'`,
  ].join('\n');

  async function authenticate(e: React.FormEvent) {
    e.preventDefault();
    await run(async () => {
      const redirectTo = getAuthRedirectUrl();
      if (mode === 'reset') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          email,
          { redirectTo }
        );
        if (resetError) throw resetError;
        setMessage(
          'If this account exists, a password-reset link has been sent.'
        );
      } else if (mode === 'recovery') {
        const { error: updateError } = await supabase.auth.updateUser({
          password,
        });
        if (updateError) throw updateError;
        setPassword('');
        setMode('signin');
        onRecoveryComplete?.();
        setMessage('Password updated.');
      } else if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (signUpError) throw signUpError;
        setPassword('');
        if (!data.session) {
          setMessage(
            'Check your email to confirm your account, then sign in.'
          );
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
        setPassword('');
      }
    });
  }

  return (
    <div className="min-h-screen bg-[#FAFBFA] text-zinc-900">
      <header className="border-b border-zinc-200 bg-white px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          disabled={policySaving}
          onClick={() => confirmNavigationIfDirty(onHome)}
          className="inline-flex items-center gap-2.5 text-zinc-900 font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005D42] rounded-sm"
        >
          <FlowerRootLogo size={22} />
          <span className="text-[18px] tracking-tight">FlowerRoot</span>
          <span className="font-mono text-[11px] font-normal px-1.5 py-0.5 rounded bg-zinc-50 border border-zinc-200 text-zinc-600 ml-1">
            Workspace
          </span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            className={secondaryClass}
            disabled={policySaving}
            onClick={() => confirmNavigationIfDirty(onDemo)}
          >
            View demo dashboard
          </button>
          {session && (
            <button
              type="button"
              className={secondaryClass}
              disabled={busy || policySaving}
              onClick={() =>
                confirmNavigationIfDirty(
                  () =>
                    void run(async () => {
                      const { error: signOutError } =
                        await supabase.auth.signOut();
                      if (signOutError) throw signOutError;
                    }),
                  'Sign out with unsaved policy changes?'
                )
              }
            >
              <LogOut size={16} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-10">
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
          </div>
        )}
        {message && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
          >
            {message}
          </div>
        )}

        {!ready ? (
          <p role="status" className="text-sm text-zinc-500">
            Loading your session…
          </p>
        ) : !session || mode === 'recovery' ? (
          <section className="max-w-md mx-auto mt-8 rounded-2xl border border-zinc-200 bg-white p-7 shadow-sm">
            <ShieldCheck
              className="text-[#005D42] mb-5"
              size={32}
              aria-hidden="true"
            />
            <h1 className="text-2xl font-semibold text-zinc-900">
              {mode === 'signup'
                ? 'Create your workspace'
                : mode === 'reset'
                  ? 'Reset your password'
                  : mode === 'recovery'
                    ? 'Choose a new password'
                    : 'Welcome to FlowerRoot'}
            </h1>
            <p className="text-sm text-zinc-500 mt-3 mb-6">
              Connect your workflows and see their security decisions in one
              place.
            </p>

            <form onSubmit={authenticate} className="space-y-4">
              {mode !== 'recovery' && (
                <label className="block text-sm font-medium text-zinc-800">
                  Email
                  <input
                    className={`${inputClass} mt-1 font-normal`}
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
              )}
              {mode !== 'reset' && (
                <label className="block text-sm font-medium text-zinc-800">
                  Password
                  <input
                    className={`${inputClass} mt-1 font-normal`}
                    type="password"
                    autoComplete={
                      mode === 'signin' ? 'current-password' : 'new-password'
                    }
                    minLength={8}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>
              )}
              <button
                type="submit"
                className={`${primaryClass} w-full`}
                disabled={busy}
              >
                {busy
                  ? 'Please wait…'
                  : mode === 'signup'
                    ? 'Create account'
                    : mode === 'reset'
                      ? 'Send reset link'
                      : mode === 'recovery'
                        ? 'Save password'
                        : 'Sign in'}
              </button>
            </form>

            {mode === 'signup' && (
              <p className="mt-4 text-xs leading-relaxed text-zinc-500">
                Email confirmation is enabled. While using Supabase&apos;s
                built-in email service, confirmation delivery is restricted to
                project-team addresses.
              </p>
            )}

            <div className="flex justify-between mt-5 gap-3 text-sm text-[#005D42]">
              <button
                type="button"
                className="hover:underline cursor-pointer"
                onClick={() => {
                  setMode(mode === 'signup' ? 'signin' : 'signup');
                  setError('');
                  setMessage('');
                }}
              >
                {mode === 'signup'
                  ? 'Already have an account?'
                  : 'Create an account'}
              </button>
              <button
                type="button"
                className="hover:underline cursor-pointer"
                onClick={() => {
                  setMode(mode === 'reset' ? 'signin' : 'reset');
                  setError('');
                  setMessage('');
                }}
              >
                {mode === 'reset' ? 'Back to sign in' : 'Forgot password?'}
              </button>
            </div>
          </section>
        ) : (
          <>
            <div className="flex flex-wrap justify-between gap-4 items-end mb-8">
              <div>
                <p className="text-sm text-zinc-500 mb-2">
                  {session.user.email}
                </p>
                <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
                  Your security workspace
                </h1>
                <p className="text-zinc-500 mt-2">
                  Manage agents, connect a workflow, and review saved decisions.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-zinc-500">
                  {agents.length} / 5 agents
                </span>
                <button
                  type="button"
                  className={primaryClass}
                  disabled={busy || policySaving || agents.length >= 5}
                  onClick={() => setShowCreate((v) => !v)}
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>Create agent</span>
                </button>
              </div>
            </div>

            {showCreate && (
              <form
                className="rounded-xl border border-zinc-200 bg-white p-6 mb-6 space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (policySaving) return;
                  const trimmedMailbox = mailbox.trim();
                  if (enableDraftAuth && !trimmedMailbox) {
                    setError(
                      'Enter an allowed mailbox when email-draft authorization is enabled, or uncheck the toggle to skip.'
                    );
                    setShowAuthExample(true);
                    return;
                  }
                  const parsedRecipients = enableDraftAuth
                    ? recipients
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                    : [];

                  const createAndSelectAgent = () =>
                    void run(async () => {
                      const created = await accountApi<Agent>(
                        '/agents',
                        'POST',
                        {
                          name,
                          mailbox: enableDraftAuth ? trimmedMailbox : 'support',
                          allowed_recipients: parsedRecipients,
                        }
                      );
                      await loadAgents();
                      setSelected(created.id);
                      setShowCreate(false);
                      setName('');
                      setShowAuthExample(false);
                      setEnableDraftAuth(false);
                      setMailbox('');
                      setRecipients('');
                    });

                  if (agent && policyDirty) {
                    setPendingConfirm({
                      title: 'Discard unsaved policy changes?',
                      message: `Creating and selecting a new agent will discard your unsaved Security Policy edits for ${agent.name}.`,
                      confirmLabel: 'Create agent & discard',
                      onConfirm: createAndSelectAgent,
                    });
                    return;
                  }

                  createAndSelectAgent();
                }}
              >
                <h2 className="font-semibold text-zinc-900">New agent</h2>

                <label className="block text-sm font-medium text-zinc-800">
                  Agent name
                  <input
                    required
                    pattern="[a-zA-Z0-9][a-zA-Z0-9_-]*"
                    maxLength={60}
                    placeholder="support-assistant"
                    className={`${inputClass} mt-1 font-normal`}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>

                <div className="rounded-lg border border-zinc-200 bg-zinc-50/70">
                  <button
                    type="button"
                    aria-expanded={showAuthExample}
                    onClick={() => setShowAuthExample((prev) => !prev)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-zinc-50 rounded-lg transition-colors"
                  >
                    <span className="text-sm font-medium text-zinc-900">
                      Optional: Configure demo authorization
                    </span>
                    <span className="text-xs text-zinc-500 whitespace-nowrap">
                      {enableDraftAuth
                        ? 'Enabled'
                        : showAuthExample
                          ? 'Hide'
                          : 'Skipped by default'}
                    </span>
                  </button>

                  {showAuthExample && (
                    <div className="px-4 pb-4 pt-1 border-t border-zinc-200 space-y-4">
                      <p className="text-xs leading-relaxed text-zinc-600">
                        This example lets you configure where an agent may
                        create email drafts. It currently supports one mailbox
                        and an exact list of approved recipients.
                      </p>

                      <label className="flex items-start gap-2.5 text-sm font-medium text-zinc-800 cursor-pointer">
                        <input
                          type="checkbox"
                          className="mt-0.5 h-4 w-4 rounded border-zinc-300 accent-[#005D42] cursor-pointer"
                          checked={enableDraftAuth}
                          onChange={(e) => setEnableDraftAuth(e.target.checked)}
                        />
                        <span>Enable email-draft authorization example</span>
                      </label>

                      {enableDraftAuth ? (
                        <div className="space-y-4 pl-6">
                          <div>
                            <label className="block text-sm font-medium text-zinc-800">
                              Allowed mailbox
                              <input
                                required={enableDraftAuth}
                                maxLength={100}
                                placeholder="support"
                                className={`${inputClass} mt-1 font-normal`}
                                value={mailbox}
                                onChange={(e) => setMailbox(e.target.value)}
                              />
                            </label>
                            <p className="text-xs text-zinc-500 mt-1">
                              Identifies the mailbox value sent in your
                              workflow&apos;s tool arguments; entering it does not
                              connect an email account.
                            </p>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-zinc-800">
                              Approved draft recipients
                              <input
                                className={`${inputClass} mt-1 font-normal`}
                                placeholder="support@company.com, team@company.com"
                                value={recipients}
                                onChange={(e) => setRecipients(e.target.value)}
                              />
                            </label>
                            {recipients
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean).length === 0 && (
                              <p className="text-xs text-zinc-500 mt-1">
                                Leaving approved recipients empty keeps all draft
                                actions blocked.
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-zinc-500 pl-6">
                          When skipped, draft authorization stays denied by
                          default while API keys, input scanning, and output
                          inspection remain available.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-zinc-500">
                  Current MVP: authorization supports the{' '}
                  <code className="font-mono text-zinc-700">create_draft</code>{' '}
                  example only. Other tools remain blocked. Broader policy
                  configuration is planned.
                </p>

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className={primaryClass}
                    disabled={busy || policySaving}
                  >
                    Save agent
                  </button>
                  <button
                    type="button"
                    className={secondaryClass}
                    onClick={() => setShowCreate(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {loading && (
              <p role="status" className="text-sm text-zinc-500 mb-4">
                Loading workspace… The backend may take up to 75 seconds to wake
                up.
              </p>
            )}

            {!agents.length && !loading && (
              <section className="border border-dashed border-zinc-300 bg-white rounded-xl p-12 text-center">
                <ShieldCheck
                  className="mx-auto text-[#005D42] mb-4"
                  size={32}
                  aria-hidden="true"
                />
                <h2 className="text-xl font-medium text-zinc-900">
                  Start with your first agent
                </h2>
                <p className="text-zinc-500 mt-2">
                  Give your workflow a name, then generate its private API key.
                </p>
                <button
                  type="button"
                  className={`${primaryClass} mt-6`}
                  onClick={() => setShowCreate(true)}
                >
                  Create an agent
                </button>
              </section>
            )}

            {agent && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="text-sm font-medium text-zinc-800 flex items-center gap-3">
                      <span>Agent</span>
                      <select
                        aria-label="Selected agent"
                        disabled={busy || policySaving}
                        className={`${inputClass} w-auto min-w-[200px] font-normal disabled:bg-zinc-50 disabled:text-zinc-500 disabled:cursor-not-allowed`}
                        value={selected}
                        onChange={(e) => {
                          const nextAgentId = e.target.value;
                          if (nextAgentId === selected || policySaving) return;
                          if (policyDirty) {
                            setPendingConfirm({
                              title: 'Discard unsaved policy changes?',
                              message: `You have unsaved Security Policy edits for ${agent.name}. Switching to another agent will discard those edits.`,
                              confirmLabel: 'Switch agent & discard',
                              onConfirm: () => setSelected(nextAgentId),
                            });
                            return;
                          }
                          setSelected(nextAgentId);
                        }}
                      >
                        {agents.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() => setWorkspaceTab('policies')}
                      className="font-mono text-xs px-2 py-1 rounded bg-white border border-zinc-200 text-zinc-600 hover:border-[#005D42] hover:text-[#005D42] transition-colors cursor-pointer"
                      title="Open Security Policies"
                    >
                      policy: {agent.policy_version}
                    </button>
                  </div>

                  {workspaceTab === 'overview' && (
                    <button
                      type="button"
                      className={secondaryClass}
                      disabled={busy || loading}
                      onClick={() => run(() => loadDetails(selected))}
                    >
                      <RefreshCw size={15} aria-hidden="true" />
                      <span>Refresh activity</span>
                    </button>
                  )}
                </div>

                {/* Workspace Section Switcher */}
                <div
                  role="tablist"
                  aria-label="Agent workspace sections"
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 mb-6"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workspaceTab === 'overview'}
                    onClick={() => setWorkspaceTab('overview')}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                      workspaceTab === 'overview'
                        ? 'bg-[#005D42] text-white'
                        : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
                    }`}
                  >
                    <KeyRound size={15} aria-hidden="true" />
                    <span>Keys &amp; Activity</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workspaceTab === 'policies'}
                    onClick={() => setWorkspaceTab('policies')}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                      workspaceTab === 'policies'
                        ? 'bg-[#005D42] text-white'
                        : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
                    }`}
                  >
                    <Shield size={15} aria-hidden="true" />
                    <span>Security Policies</span>
                    {policyDirty && (
                      <span
                        className={`text-[11px] px-1.5 py-0.5 rounded font-medium ${
                          workspaceTab === 'policies'
                            ? 'bg-white/20 text-white'
                            : 'bg-[#FFFBEB] text-[#92400E] border border-amber-200'
                        }`}
                      >
                        Unsaved
                      </span>
                    )}
                  </button>
                </div>

                <div className={workspaceTab === 'policies' ? 'mb-6' : 'hidden'}>
                  <SecurityPoliciesSection
                    agent={agent}
                    onPolicyVersionUpdated={handlePolicyVersionUpdated}
                    onDirtyStateChange={setPolicyDirty}
                    onSavingStateChange={setPolicySaving}
                  />
                </div>

                <div className={workspaceTab === 'overview' ? '' : 'hidden'}>
                  {/* API Keys */}
                  <section className="rounded-xl border border-zinc-200 bg-white p-6 mb-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold text-zinc-900 flex items-center gap-2">
                      <KeyRound size={18} aria-hidden="true" />
                      <span>API keys</span>
                    </h2>
                    <span className="font-mono text-xs text-zinc-500">
                      {activeKeyCount} / 5 active keys
                    </span>
                  </div>
                  <p className="text-sm text-zinc-500 mt-2">
                    Store keys in your workflow&apos;s credentials. Each secret
                    is shown only once and is never saved in browser storage.
                  </p>

                  {newKey && (
                    <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                      <p className="font-medium text-sm text-emerald-950 mb-2">
                        Copy your new key before closing this message.
                      </p>
                      <code className="block font-mono text-sm text-emerald-950 break-all select-all bg-white/70 border border-emerald-200 rounded px-3 py-2">
                        {newKey}
                      </code>
                      <div className="flex flex-wrap gap-3 mt-3">
                        <button
                          type="button"
                          className={secondaryClass}
                          onClick={() =>
                            run(async () => {
                              await navigator.clipboard.writeText(newKey);
                              setMessage(
                                'Key copied. Store it in your workflow credentials.'
                              );
                            })
                          }
                        >
                          <Copy size={14} aria-hidden="true" />
                          <span>Copy key</span>
                        </button>
                        <button
                          type="button"
                          className={secondaryClass}
                          onClick={() => setNewKey('')}
                        >
                          <X size={14} aria-hidden="true" />
                          <span>I&apos;ve saved it</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <form
                    className="flex flex-wrap gap-3 my-5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      run(async () => {
                        const issued = await accountApi<IssuedAgentKey>(
                          `/agents/${selected}/keys`,
                          'POST',
                          { label: keyLabel }
                        );
                        setNewKey(issued.key);
                        await loadDetails(selected);
                      });
                    }}
                  >
                    <input
                      aria-label="Key label"
                      className={`${inputClass} max-w-xs`}
                      required
                      maxLength={60}
                      value={keyLabel}
                      onChange={(e) => setKeyLabel(e.target.value)}
                    />
                    <button
                      type="submit"
                      className={primaryClass}
                      disabled={busy || !!newKey || activeKeyCount >= 5}
                    >
                      Generate API key
                    </button>
                  </form>

                  <div className="divide-y divide-zinc-200">
                    {keys.map((k) => (
                      <div
                        key={k.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-zinc-900">
                            {k.label}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 mt-0.5">
                            <code className="font-mono text-xs text-zinc-500">
                              {k.prefix}…
                            </code>
                            <span
                              className={`text-xs font-medium ${
                                k.revoked_at
                                  ? 'text-zinc-500'
                                  : 'text-[#005D42]'
                              }`}
                            >
                              {k.revoked_at ? 'Revoked' : 'Active'}
                            </span>
                            <span className="text-xs text-zinc-400">
                              Created{' '}
                              {new Date(k.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        {!k.revoked_at &&
                          (confirmRevokeId === k.id ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                                disabled={busy}
                                onClick={() =>
                                  run(async () => {
                                    await accountApi(
                                      `/agents/${selected}/keys/${k.id}`,
                                      'DELETE'
                                    );
                                    setConfirmRevokeId(null);
                                    setNewKey('');
                                    await loadDetails(selected);
                                  })
                                }
                              >
                                Confirm revoke
                              </button>
                              <button
                                type="button"
                                className={secondaryClass}
                                disabled={busy}
                                onClick={() => setConfirmRevokeId(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className={`${secondaryClass} text-red-700`}
                              disabled={busy}
                              onClick={() => setConfirmRevokeId(k.id)}
                            >
                              Revoke
                            </button>
                          ))}
                      </div>
                    ))}
                    {!keys.length && (
                      <p className="text-sm text-zinc-500 pt-2">
                        No keys yet. Generate one to connect your workflow.
                      </p>
                    )}
                  </div>
                </section>

                {/* Connect your workflow */}
                <section className="rounded-xl border border-zinc-200 bg-white p-6 mb-6">
                  <h2 className="font-semibold text-zinc-900">
                    Connect your workflow
                  </h2>
                  <p className="text-sm text-zinc-500 mt-2">
                    Use <code className="font-mono text-zinc-900">agent_id</code>{' '}
                    set to{' '}
                    <code className="font-mono text-zinc-900">
                      {agent.name}
                    </code>{' '}
                    and your generated API key in a backend or HTTP request
                    node. Only proceed on an explicit{' '}
                    <code className="font-mono text-zinc-900">continue</code>{' '}
                    decision.
                  </p>
                  <pre className="bg-zinc-950 text-zinc-100 rounded-lg p-4 mt-4 font-mono text-xs overflow-x-auto">
                    {snippet}
                  </pre>
                  <p className="text-xs text-zinc-500 mt-3">
                    Engine requests (<code className="font-mono">/v1/*</code>)
                    use your agent&apos;s name; its internal UUID is only used
                    by account management endpoints. The public Playground
                    remains a separate demo and does not populate this history.
                  </p>
                </section>

                {/* Saved activity */}
                <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
                  <div className="p-6 border-b border-zinc-200">
                    <h2 className="font-semibold text-zinc-900">
                      Saved activity
                    </h2>
                    <p className="text-sm text-zinc-500 mt-2">
                      Latest {events.length} events, up to 100. Decisions
                      persist across sessions. Raw prompts and output text are
                      not stored. Use Refresh activity to fetch new events.
                    </p>
                  </div>

                  {!events.length ? (
                    <p className="p-8 text-zinc-500 text-sm">
                      No events yet. Make your first authenticated engine
                      request, then refresh activity.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead className="bg-zinc-50 text-zinc-500 border-b border-zinc-200">
                          <tr>
                            {['Time', 'Engine', 'Decision', 'Reason', 'Trace'].map(
                              (heading) => (
                                <th
                                  className="px-5 py-3 text-xs font-medium"
                                  key={heading}
                                >
                                  {heading}
                                </th>
                              )
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200">
                          {events.map((ev) => {
                            const decisionText =
                              ev.outcome || ev.decision || 'unknown';
                            const outcomeBadge =
                              formatActivityOutcome(decisionText);
                            const detailMeta = [
                              ev.matched_rule,
                              ev.category,
                              ev.tool,
                            ]
                              .filter(Boolean)
                              .join(' · ');

                            return (
                              <tr key={`${ev.trace_id}-${ev.stage}`}>
                                <td className="px-5 py-4 whitespace-nowrap font-mono text-xs text-zinc-600">
                                  {new Date(ev.created_at).toLocaleString()}
                                </td>
                                <td className="px-5 py-4 text-zinc-900 whitespace-nowrap">
                                  <span>{ev.stage}</span>
                                  {ev.tool && (
                                    <span className="block font-mono text-[11px] text-zinc-500">
                                      {ev.tool}
                                    </span>
                                  )}
                                </td>
                                <td className="px-5 py-4 whitespace-nowrap">
                                  <span
                                    className={`inline-flex items-center rounded px-2.5 py-0.5 text-xs font-medium ${outcomeBadge.classes}`}
                                  >
                                    {outcomeBadge.label}
                                  </span>
                                </td>
                                <td className="px-5 py-4 text-xs text-zinc-700">
                                  <span className="font-mono text-zinc-900">
                                    {ev.reason_code}
                                  </span>
                                  {detailMeta && (
                                    <span className="block text-[11px] text-zinc-500 mt-0.5">
                                      {detailMeta}
                                    </span>
                                  )}
                                </td>
                                <td
                                  className="px-5 py-4 font-mono text-xs text-zinc-600 whitespace-nowrap"
                                  title={ev.trace_id}
                                >
                                  {ev.trace_id.slice(0, 8)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
                </div>
              </>
            )}
          </>
        )}

        <button
          type="button"
          disabled={policySaving}
          className="mt-8 text-sm text-zinc-500 hover:text-zinc-900 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer transition-colors"
          onClick={() => confirmNavigationIfDirty(onHome)}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to website</span>
        </button>

        {pendingConfirm && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="workspace-unsaved-confirm-title"
            className="fixed inset-0 z-50 bg-zinc-900/40 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-lg space-y-4">
              <h2
                id="workspace-unsaved-confirm-title"
                className="text-base font-semibold text-zinc-900"
              >
                {pendingConfirm.title}
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                {pendingConfirm.message}
              </p>
              <div className="flex flex-wrap justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  className={secondaryClass}
                  onClick={() => setPendingConfirm(null)}
                >
                  Keep editing
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-red-200 bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 cursor-pointer transition-colors"
                  onClick={() => {
                    const action = pendingConfirm.onConfirm;
                    setPendingConfirm(null);
                    action();
                  }}
                >
                  {pendingConfirm.confirmLabel}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
