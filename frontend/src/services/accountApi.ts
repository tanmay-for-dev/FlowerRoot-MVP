import { createClient } from '@supabase/supabase-js';

export const apiBase =
  import.meta.env.VITE_FLOWERROOT_API_URL || 'https://flower-root.onrender.com';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || 'https://mvkmhrgxktmmysbomxig.supabase.co',
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    'sb_publishable_yE4U9EmLgo0LCWOqgW9Z4w_F8WD59eQ'
);

export interface Agent {
  id: string;
  name: string;
  policy_version: string;
}

export interface AgentKey {
  id: string;
  label: string;
  prefix: string;
  created_at: string;
  revoked_at: string | null;
}

export interface IssuedAgentKey {
  id: string;
  key: string;
  prefix: string;
  message?: string;
}

export interface SecurityEvent {
  trace_id: string;
  created_at: string;
  stage: string;
  outcome: string;
  reason_code: string;
  category: string | null;
  policy_version: string;
  decision?: string | null;
  matched_rule?: string | null;
  tool?: string | null;
}

export type PolicyRuleKind = 'phrase' | 'topic';
export type PolicyRuleAction = 'review' | 'block';

export type EscalationCategory =
  | 'instruction_override'
  | 'claimed_authority'
  | 'prompt_disclosure'
  | 'data_forwarding'
  | 'data_redirection'
  | 'tool_abuse'
  | 'ambiguous';

export interface CustomPolicyRule {
  name: string;
  kind: PolicyRuleKind;
  match: string;
  action: PolicyRuleAction;
  enabled: boolean;
}

export interface AgentPolicy {
  version: string;
  purpose: string;
  rules: CustomPolicyRule[];
  protected_markers: string[];
  block_categories: EscalationCategory[];
}

export interface PolicyPreviewFinding {
  rule?: string | null;
  category?: string | null;
  reason?: string | null;
  evidence?: string | null;
  recommendation?: string | null;
}

export interface PolicyPreviewResponse {
  recommendation: string;
  policy_version?: string;
  context?: {
    status?: string;
    [key: string]: unknown;
  } | null;
  findings?: PolicyPreviewFinding[];
  preview?: boolean;
}

export class AccountApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'AccountApiError';
    this.status = status;
  }
}

export async function accountApi<T>(
  path: string,
  method = 'GET',
  body?: unknown
): Promise<T> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) {
    throw new Error('Sign in to continue.');
  }

  let response: Response;
  try {
    response = await fetch(`${apiBase}/account${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${data.session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(75_000),
    });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.name === 'TimeoutError' || err.name === 'AbortError')
    ) {
      throw new Error(
        'The backend request timed out after 75 seconds while waiting for Render to respond. Please try again.'
      );
    }
    if (err instanceof TypeError) {
      const origin =
        typeof window !== 'undefined' ? window.location.origin : 'this origin';
      throw new Error(
        `Could not reach ${apiBase} from ${origin}. Check your connection or verify backend CORS allows this origin.`
      );
    }
    throw err;
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 422 && Array.isArray(result.detail)) {
      const field = result.detail[0]?.loc?.[1];
      const validation = field === 'name'
        ? 'Use 1–60 letters, numbers, hyphens or underscores. Start with a letter or number.'
        : field === 'allowed_recipients'
          ? 'Enter up to 20 valid recipient addresses.'
          : field === 'mailbox'
            ? 'Enter a mailbox of 1–100 characters.'
            : 'Check the form fields and try again.';
      throw new AccountApiError(validation, response.status);
    }
    const message =
      typeof result.detail === 'string'
        ? result.detail
        : typeof result.error === 'string'
          ? result.error
          : 'Request failed. Check your connection and try again.';
    throw new AccountApiError(message, response.status);
  }

  return result as T;
}

function normalizeAgentPolicy(raw: Partial<AgentPolicy>): AgentPolicy {
  return {
    version: typeof raw.version === 'string' ? raw.version : '',
    purpose: typeof raw.purpose === 'string' ? raw.purpose : '',
    rules: Array.isArray(raw.rules)
      ? raw.rules.map((r) => ({
          name: typeof r.name === 'string' ? r.name : '',
          kind: r.kind === 'topic' ? 'topic' : 'phrase',
          match: typeof r.match === 'string' ? r.match : '',
          action: r.action === 'block' ? 'block' : 'review',
          enabled: r.enabled ?? true,
        }))
      : [],
    protected_markers: Array.isArray(raw.protected_markers)
      ? raw.protected_markers.filter((m): m is string => typeof m === 'string')
      : [],
    block_categories: Array.isArray(raw.block_categories)
      ? (raw.block_categories.filter(
          (c): c is EscalationCategory => typeof c === 'string'
        ) as EscalationCategory[])
      : [],
  };
}

export async function getAgentPolicy(agentUuid: string): Promise<AgentPolicy> {
  const data = await accountApi<Partial<AgentPolicy>>(
    `/agents/${agentUuid}/policy`
  );
  return normalizeAgentPolicy(data);
}

export async function saveAgentPolicy(
  agentUuid: string,
  policy: AgentPolicy
): Promise<AgentPolicy> {
  const serializedPolicy: AgentPolicy = {
    ...policy,
    rules: policy.rules.map((r) => ({
      name: r.name,
      kind: r.kind,
      match: r.match,
      action: r.action,
      enabled: r.enabled ?? true,
    })),
  };
  const data = await accountApi<Partial<AgentPolicy>>(
    `/agents/${agentUuid}/policy`,
    'POST',
    serializedPolicy
  );
  return normalizeAgentPolicy(data);
}

export async function previewAgentPolicy(
  agentUuid: string,
  payload: { task: string; content: string }
): Promise<PolicyPreviewResponse> {
  return accountApi<PolicyPreviewResponse>(
    `/agents/${agentUuid}/policy/preview`,
    'POST',
    payload
  );
}

