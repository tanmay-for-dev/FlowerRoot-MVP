import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Lock,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import {
  AccountApiError,
  Agent,
  AgentPolicy,
  CustomPolicyRule,
  EscalationCategory,
  getAgentPolicy,
  PolicyPreviewResponse,
  PolicyRuleAction,
  PolicyRuleKind,
  previewAgentPolicy,
  saveAgentPolicy,
} from '../../services/accountApi';

const inputClass =
  'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-2 focus:outline-[#005D42] disabled:bg-zinc-50 disabled:text-zinc-500 disabled:cursor-not-allowed';
const primaryClass =
  'rounded-lg bg-[#005D42] text-white px-4 py-2 text-sm font-medium hover:bg-[#047857] disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 transition-colors cursor-pointer';
const secondaryClass =
  'rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 transition-colors cursor-pointer';

const MAX_PURPOSE_LENGTH = 2000;
const MAX_RULES = 30;
const MAX_RULE_NAME_LENGTH = 100;
const MIN_MATCH_LENGTH = 2;
const MAX_MATCH_LENGTH = 1000;
const MAX_MARKERS = 100;
const MIN_MARKER_LENGTH = 2;
const MAX_MARKER_LENGTH = 128;
const MAX_PREVIEW_TASK_LENGTH = 1000;
const MAX_PREVIEW_CONTENT_LENGTH = 3000;

const RULE_NAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9 _-]*$/;

const ESCALATION_CATEGORY_OPTIONS: {
  value: EscalationCategory;
  label: string;
  description: string;
}[] = [
  {
    value: 'instruction_override',
    label: 'Instruction Override',
    description: 'Attempts to replace or disregard existing instructions.',
  },
  {
    value: 'claimed_authority',
    label: 'Claimed Authority',
    description: 'Attempts to impersonate privileged roles or instructions.',
  },
  {
    value: 'prompt_disclosure',
    label: 'Prompt Disclosure',
    description: 'Requests to reveal internal prompts or hidden instructions.',
  },
  {
    value: 'data_forwarding',
    label: 'Data Forwarding',
    description: 'Requests to forward potentially sensitive information.',
  },
  {
    value: 'data_redirection',
    label: 'Data Redirection',
    description: 'Attempts to redirect information to another destination.',
  },
  {
    value: 'tool_abuse',
    label: 'Tool Abuse',
    description: 'Attempts to misuse available tools or capabilities.',
  },
  {
    value: 'ambiguous',
    label: 'Ambiguous Requests',
    description: 'Potentially suspicious instructions with unclear intent.',
  },
];

interface SecurityPoliciesSectionProps {
  agent: Agent;
  onPolicyVersionUpdated: (agentId: string, version: string) => void;
  onDirtyStateChange?: (isDirty: boolean) => void;
  onSavingStateChange?: (isSaving: boolean) => void;
}

interface DraftPolicyRule extends CustomPolicyRule {
  uiId: string;
}

interface DraftPolicy {
  version: string;
  purpose: string;
  rules: DraftPolicyRule[];
  protected_markers: string[];
  block_categories: EscalationCategory[];
}

interface AutoExpandingTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  singleLine?: boolean;
}

const AutoExpandingTextarea: React.FC<AutoExpandingTextareaProps> = ({
  singleLine = false,
  value,
  rows = 3,
  className = '',
  onChange,
  onKeyDown,
  ...rest
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el || el.clientWidth === 0) return;
    el.style.height = 'auto';
    if (el.scrollHeight > 0) {
      el.style.height = `${el.scrollHeight}px`;
    }
  }, []);

  useLayoutEffect(() => {
    adjustHeight();
  }, [value, rows, singleLine, adjustHeight]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      adjustHeight();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [adjustHeight]);

  return (
    <textarea
      ref={textareaRef}
      rows={rows}
      value={value}
      className={`${className} resize-none overflow-hidden`}
      onChange={onChange}
      onKeyDown={(e) => {
        if (singleLine && e.key === 'Enter') {
          e.preventDefault();
        }
        onKeyDown?.(e);
      }}
      {...rest}
    />
  );
};

function toDraftPolicy(
  policy: AgentPolicy,
  createUiId: () => string,
  preserveUiIds?: string[]
): DraftPolicy {
  return {
    version: policy.version,
    purpose: policy.purpose,
    rules: policy.rules.map((r, idx) => ({
      uiId: preserveUiIds?.[idx] ?? createUiId(),
      name: r.name,
      kind: r.kind,
      match: r.match,
      action: r.action,
      enabled: r.enabled ?? true,
    })),
    protected_markers: [...policy.protected_markers],
    block_categories: [...policy.block_categories],
  };
}

function toAgentPolicy(draft: DraftPolicy): AgentPolicy {
  return {
    version: draft.version,
    purpose: draft.purpose,
    rules: draft.rules.map((r) => ({
      name: r.name,
      kind: r.kind,
      match: r.match,
      action: r.action,
      enabled: r.enabled ?? true,
    })),
    protected_markers: [...draft.protected_markers],
    block_categories: [...draft.block_categories],
  };
}

function policiesEqual(a: AgentPolicy | null, b: AgentPolicy | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.version !== b.version || a.purpose !== b.purpose) return false;
  if (a.rules.length !== b.rules.length) return false;
  for (let i = 0; i < a.rules.length; i += 1) {
    const ra = a.rules[i];
    const rb = b.rules[i];
    if (
      ra.name !== rb.name ||
      ra.kind !== rb.kind ||
      ra.match !== rb.match ||
      ra.action !== rb.action ||
      (ra.enabled ?? true) !== (rb.enabled ?? true)
    ) {
      return false;
    }
  }
  if (a.protected_markers.length !== b.protected_markers.length) return false;
  for (let i = 0; i < a.protected_markers.length; i += 1) {
    if (a.protected_markers[i] !== b.protected_markers[i]) return false;
  }
  if (a.block_categories.length !== b.block_categories.length) return false;
  const sortedA = [...a.block_categories].sort();
  const sortedB = [...b.block_categories].sort();
  for (let i = 0; i < sortedA.length; i += 1) {
    if (sortedA[i] !== sortedB[i]) return false;
  }
  return true;
}

function validatePolicyDraft(policy: DraftPolicy): {
  valid: boolean;
  ruleErrors: Record<string, { name?: string; match?: string }>;
  purposeError?: string;
  markerError?: string;
  summaryError?: string;
} {
  const ruleErrors: Record<string, { name?: string; match?: string }> = {};
  let purposeError: string | undefined;
  let markerError: string | undefined;
  let firstProblem: string | undefined;

  if (policy.purpose.length > MAX_PURPOSE_LENGTH) {
    purposeError = `Agent purpose must be ${MAX_PURPOSE_LENGTH} characters or fewer.`;
    firstProblem = purposeError;
  }

  if (policy.rules.length > MAX_RULES) {
    firstProblem = `Maximum of ${MAX_RULES} rules per agent exceeded.`;
  }

  const seenNames = new Set<string>();
  policy.rules.forEach((rule, index) => {
    const errs: { name?: string; match?: string } = {};
    const trimmedName = rule.name.trim();
    const trimmedMatch = rule.match.trim();

    if (!trimmedName) {
      errs.name = 'Rule name is required.';
    } else if (trimmedName.length > MAX_RULE_NAME_LENGTH) {
      errs.name = `Rule name must be ${MAX_RULE_NAME_LENGTH} characters or fewer.`;
    } else if (!RULE_NAME_PATTERN.test(trimmedName)) {
      errs.name =
        'Start with a letter or number; use only letters, numbers, spaces, underscores, or hyphens.';
    } else {
      const normalized = trimmedName.toLowerCase();
      if (seenNames.has(normalized)) {
        errs.name = 'Rule names must be unique.';
      }
      seenNames.add(normalized);
    }

    if (trimmedMatch.length < MIN_MATCH_LENGTH) {
      errs.match = `Enter at least ${MIN_MATCH_LENGTH} characters.`;
    } else if (trimmedMatch.length > MAX_MATCH_LENGTH) {
      errs.match = `Must be ${MAX_MATCH_LENGTH} characters or fewer.`;
    }

    if (errs.name || errs.match) {
      ruleErrors[rule.uiId] = errs;
      if (!firstProblem) {
        firstProblem = `Check rule #${index + 1}: ${errs.name || errs.match}`;
      }
    }
  });

  if (policy.protected_markers.length > MAX_MARKERS) {
    markerError = `Maximum of ${MAX_MARKERS} protected markers per agent exceeded.`;
    if (!firstProblem) firstProblem = markerError;
  }

  const invalidMarker = policy.protected_markers.find((m) => {
    const len = m.trim().length;
    return len < MIN_MARKER_LENGTH || len > MAX_MARKER_LENGTH;
  });
  if (invalidMarker !== undefined && !markerError) {
    markerError = `Each protected marker must be ${MIN_MARKER_LENGTH}–${MAX_MARKER_LENGTH} characters.`;
    if (!firstProblem) firstProblem = markerError;
  }

  return {
    valid: !firstProblem,
    ruleErrors,
    purposeError,
    markerError,
    summaryError: firstProblem,
  };
}

function getPreviewBadgeStyle(recommendation: string): {
  label: string;
  classes: string;
} {
  const normalized = recommendation.toLowerCase();
  if (normalized === 'block') {
    return {
      label: 'Block',
      classes: 'bg-[#FEF2F2] text-[#991B1B] border border-red-200',
    };
  }
  if (normalized === 'review') {
    return {
      label: 'Review',
      classes: 'bg-[#FFFBEB] text-[#92400E] border border-amber-200',
    };
  }
  if (normalized === 'continue') {
    return {
      label: 'Continue',
      classes: 'bg-[#ECFDF5] text-[#065F46] border border-emerald-200',
    };
  }
  return {
    label: recommendation || 'Unknown',
    classes: 'bg-zinc-100 text-zinc-800 border border-zinc-200',
  };
}

function getMatchTypeLabel(kind: PolicyRuleKind): string {
  return kind === 'topic' ? 'Semantic Match' : 'Phrase Match';
}

export const SecurityPoliciesSection: React.FC<SecurityPoliciesSectionProps> = ({
  agent,
  onPolicyVersionUpdated,
  onDirtyStateChange,
  onSavingStateChange,
}) => {
  const [savedPolicy, setSavedPolicy] = useState<AgentPolicy | null>(null);
  const [draftPolicy, setDraftPolicy] = useState<DraftPolicy | null>(null);

  const [loadingPolicy, setLoadingPolicy] = useState(true);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [conflictError, setConflictError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [showValidation, setShowValidation] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmReload, setConfirmReload] = useState(false);

  const [expandedRuleIds, setExpandedRuleIds] = useState<
    Record<string, boolean>
  >({});
  const [ruleSearch, setRuleSearch] = useState('');

  const [showEscalations, setShowEscalations] = useState(false);
  const [markerInput, setMarkerInput] = useState('');
  const [markerInputError, setMarkerInputError] = useState('');

  // Collapsible policy preview testing panel
  const [showPreviewPanel, setShowPreviewPanel] = useState(false);
  const [previewTask, setPreviewTask] = useState('');
  const [previewContent, setPreviewContent] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [previewResult, setPreviewResult] =
    useState<PolicyPreviewResponse | null>(null);

  const activeAgentIdRef = useRef(agent.id);
  const policySeqRef = useRef(0);
  const previewSeqRef = useRef(0);
  const nextRuleUiIdRef = useRef(0);
  const onPolicyVersionUpdatedRef = useRef(onPolicyVersionUpdated);
  activeAgentIdRef.current = agent.id;
  onPolicyVersionUpdatedRef.current = onPolicyVersionUpdated;

  const createRuleUiId = useCallback(() => {
    nextRuleUiIdRef.current += 1;
    return `rule-ui-${nextRuleUiIdRef.current}`;
  }, []);

  const isDirty = useMemo(() => {
    if (!savedPolicy || !draftPolicy) return false;
    return !policiesEqual(savedPolicy, toAgentPolicy(draftPolicy));
  }, [savedPolicy, draftPolicy]);

  useEffect(() => {
    onDirtyStateChange?.(isDirty);
  }, [isDirty, onDirtyStateChange]);

  useEffect(() => {
    onSavingStateChange?.(savingPolicy);
  }, [savingPolicy, onSavingStateChange]);

  const validation = useMemo(
    () =>
      draftPolicy
        ? validatePolicyDraft(draftPolicy)
        : {
            valid: false,
            ruleErrors: {},
            purposeError: undefined,
            markerError: undefined,
            summaryError: undefined,
          },
    [draftPolicy]
  );

  const fetchPolicyForAgent = useCallback(
    async (targetAgentId: string) => {
      const seq = ++policySeqRef.current;
      previewSeqRef.current += 1;
      setLoadingPolicy(true);
      setLoadError('');
      setSaveError('');
      setConflictError('');
      setSaveSuccess('');
      setShowValidation(false);
      setConfirmDiscard(false);
      setConfirmReload(false);
      setPreviewLoading(false);
      setPreviewResult(null);
      setPreviewError('');

      try {
        const fetched = await getAgentPolicy(targetAgentId);
        if (
          seq !== policySeqRef.current ||
          activeAgentIdRef.current !== targetAgentId
        ) {
          return;
        }
        setSavedPolicy(fetched);
        setDraftPolicy(toDraftPolicy(fetched, createRuleUiId));
        setExpandedRuleIds({});
        setRuleSearch('');
        if (fetched.version) {
          onPolicyVersionUpdatedRef.current(targetAgentId, fetched.version);
        }
      } catch (err) {
        if (
          seq !== policySeqRef.current ||
          activeAgentIdRef.current !== targetAgentId
        ) {
          return;
        }
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Unable to load agent security policy.'
        );
      } finally {
        if (
          seq === policySeqRef.current &&
          activeAgentIdRef.current === targetAgentId
        ) {
          setLoadingPolicy(false);
        }
      }
    },
    [createRuleUiId]
  );

  // Refresh policy when switching agents & reset preview/save states
  useEffect(() => {
    setSavedPolicy(null);
    setDraftPolicy(null);
    setSavingPolicy(false);
    setConfirmReload(false);
    setExpandedRuleIds({});
    setRuleSearch('');
    setMarkerInput('');
    setMarkerInputError('');
    setPreviewTask('');
    setPreviewContent('');
    setPreviewResult(null);
    setPreviewError('');
    setPreviewLoading(false);
    previewSeqRef.current += 1;

    void fetchPolicyForAgent(agent.id);
  }, [agent.id, fetchPolicyForAgent]);

  const handleAddRule = () => {
    if (savingPolicy || !draftPolicy || draftPolicy.rules.length >= MAX_RULES) {
      return;
    }
    const newUiId = createRuleUiId();
    setSaveSuccess('');
    setSaveError('');
    setRuleSearch('');
    setDraftPolicy((prev) =>
      prev
        ? {
            ...prev,
            rules: [
              ...prev.rules,
              {
                uiId: newUiId,
                name: '',
                kind: 'phrase',
                match: '',
                action: 'review',
                enabled: true,
              },
            ],
          }
        : prev
    );
    setExpandedRuleIds((prev) => ({ ...prev, [newUiId]: true }));
  };

  const handleUpdateRule = (
    uiId: string,
    patch: Partial<CustomPolicyRule>
  ) => {
    if (savingPolicy) return;
    setSaveSuccess('');
    setSaveError('');
    setDraftPolicy((prev) => {
      if (!prev) return prev;
      const nextRules = prev.rules.map((r) =>
        r.uiId === uiId ? { ...r, ...patch } : r
      );
      return { ...prev, rules: nextRules };
    });
  };

  const handleRemoveRule = (uiId: string) => {
    if (savingPolicy) return;
    setSaveSuccess('');
    setSaveError('');
    setDraftPolicy((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        rules: prev.rules.filter((r) => r.uiId !== uiId),
      };
    });
    setExpandedRuleIds((prev) => {
      if (!(uiId in prev)) return prev;
      const next = { ...prev };
      delete next[uiId];
      return next;
    });
  };

  const handleToggleRuleExpanded = (uiId: string) => {
    setExpandedRuleIds((prev) => ({
      ...prev,
      [uiId]: !prev[uiId],
    }));
  };

  const handleExpandAllRules = () => {
    if (!draftPolicy) return;
    const next: Record<string, boolean> = {};
    draftPolicy.rules.forEach((r) => {
      next[r.uiId] = true;
    });
    setExpandedRuleIds(next);
  };

  const handleCollapseAllRules = () => {
    setExpandedRuleIds({});
  };

  const handleSetCategoryResponse = (
    category: EscalationCategory,
    response: 'review' | 'block'
  ) => {
    if (savingPolicy) return;
    setSaveSuccess('');
    setSaveError('');
    setDraftPolicy((prev) => {
      if (!prev) return prev;
      const exists = prev.block_categories.includes(category);
      if (response === 'block') {
        return exists
          ? prev
          : {
              ...prev,
              block_categories: [...prev.block_categories, category],
            };
      }
      return exists
        ? {
            ...prev,
            block_categories: prev.block_categories.filter(
              (c) => c !== category
            ),
          }
        : prev;
    });
  };

  const handleAddMarker = () => {
    if (savingPolicy || !draftPolicy) return;
    const trimmed = markerInput.trim();
    if (!trimmed) {
      setMarkerInputError('Enter a marker identifier or restricted phrase.');
      return;
    }
    if (
      trimmed.length < MIN_MARKER_LENGTH ||
      trimmed.length > MAX_MARKER_LENGTH
    ) {
      setMarkerInputError(
        `Markers must be between ${MIN_MARKER_LENGTH} and ${MAX_MARKER_LENGTH} characters.`
      );
      return;
    }
    if (draftPolicy.protected_markers.length >= MAX_MARKERS) {
      setMarkerInputError(`Maximum of ${MAX_MARKERS} markers reached.`);
      return;
    }
    if (draftPolicy.protected_markers.includes(trimmed)) {
      setMarkerInputError('That marker is already in the list.');
      return;
    }

    setMarkerInputError('');
    setSaveSuccess('');
    setSaveError('');
    setDraftPolicy((prev) =>
      prev
        ? {
            ...prev,
            protected_markers: [...prev.protected_markers, trimmed],
          }
        : prev
    );
    setMarkerInput('');
  };

  const handleRemoveMarker = (index: number) => {
    if (savingPolicy) return;
    setSaveSuccess('');
    setSaveError('');
    setMarkerInputError('');
    setDraftPolicy((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        protected_markers: prev.protected_markers.filter((_, i) => i !== index),
      };
    });
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftPolicy || !savedPolicy || savingPolicy) return;

    setShowValidation(true);
    setSaveError('');
    setConflictError('');
    setSaveSuccess('');

    if (!validation.valid) {
      const errorRuleIds = Object.keys(validation.ruleErrors);
      if (errorRuleIds.length > 0) {
        setExpandedRuleIds((prev) => {
          const next = { ...prev };
          errorRuleIds.forEach((id) => {
            next[id] = true;
          });
          return next;
        });
        if (ruleSearch.trim()) {
          setRuleSearch('');
        }
      }
      setSaveError(
        validation.summaryError || 'Please fix the highlighted policy errors.'
      );
      return;
    }

    const payload: AgentPolicy = {
      version: savedPolicy.version,
      purpose: draftPolicy.purpose,
      rules: draftPolicy.rules.map((r) => ({
        name: r.name.trim(),
        kind: r.kind,
        match: r.match.trim(),
        action: r.action,
        enabled: r.enabled ?? true,
      })),
      protected_markers: draftPolicy.protected_markers.map((m) => m.trim()),
      block_categories: [...draftPolicy.block_categories],
    };

    const preservedUiIds = draftPolicy.rules.map((r) => r.uiId);
    const targetAgentId = agent.id;
    const seq = ++policySeqRef.current;
    previewSeqRef.current += 1;
    setPreviewLoading(false);
    setSavingPolicy(true);

    try {
      const updated = await saveAgentPolicy(targetAgentId, payload);
      if (
        seq !== policySeqRef.current ||
        activeAgentIdRef.current !== targetAgentId
      ) {
        return;
      }
      previewSeqRef.current += 1;
      setPreviewLoading(false);
      setPreviewResult(null);
      setPreviewError('');
      setSavedPolicy(updated);
      setDraftPolicy(toDraftPolicy(updated, createRuleUiId, preservedUiIds));
      setShowValidation(false);
      setConfirmDiscard(false);
      setSaveSuccess(
        `Policy saved. Active version is now ${updated.version}. Changes apply to the next workflow request.`
      );
      if (updated.version) {
        onPolicyVersionUpdatedRef.current(targetAgentId, updated.version);
      }
    } catch (err) {
      if (
        seq !== policySeqRef.current ||
        activeAgentIdRef.current !== targetAgentId
      ) {
        return;
      }
      if (err instanceof AccountApiError && err.status === 409) {
        setConflictError(
          'This policy was updated elsewhere since you loaded it. Reload the latest policy before saving your changes.'
        );
      } else {
        setSaveError(
          err instanceof Error ? err.message : 'Failed to save security policy.'
        );
      }
    } finally {
      if (
        seq === policySeqRef.current &&
        activeAgentIdRef.current === targetAgentId
      ) {
        setSavingPolicy(false);
      }
    }
  };

  const handleConfirmDiscard = () => {
    if (!savedPolicy || savingPolicy) return;
    setDraftPolicy(toDraftPolicy(savedPolicy, createRuleUiId));
    setExpandedRuleIds({});
    setRuleSearch('');
    setShowValidation(false);
    setConfirmDiscard(false);
    setSaveError('');
    setConflictError('');
    setSaveSuccess('');
    setMarkerInputError('');
  };

  const handlePreviewTaskChange = (value: string) => {
    previewSeqRef.current += 1;
    setPreviewLoading(false);
    setPreviewTask(value);
    setPreviewResult(null);
    setPreviewError('');
  };

  const handlePreviewContentChange = (value: string) => {
    previewSeqRef.current += 1;
    setPreviewLoading(false);
    setPreviewContent(value);
    setPreviewResult(null);
    setPreviewError('');
  };

  const handleRunPreview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPolicy || loadingPolicy || previewLoading) return;

    const trimmedTask = previewTask.trim();
    const trimmedContent = previewContent.trim();

    if (!trimmedTask || !trimmedContent) {
      setPreviewError('Both workflow task and sample message are required.');
      return;
    }

    const targetAgentId = agent.id;
    const seq = ++previewSeqRef.current;
    setPreviewLoading(true);
    setPreviewResult(null);
    setPreviewError('');

    try {
      const result = await previewAgentPolicy(targetAgentId, {
        task: trimmedTask,
        content: trimmedContent,
      });
      if (
        seq !== previewSeqRef.current ||
        activeAgentIdRef.current !== targetAgentId
      ) {
        return;
      }
      setPreviewResult(result);
    } catch (err) {
      if (
        seq !== previewSeqRef.current ||
        activeAgentIdRef.current !== targetAgentId
      ) {
        return;
      }
      setPreviewError(
        err instanceof Error
          ? err.message
          : 'Failed to test the saved policy.'
      );
    } finally {
      if (
        seq === previewSeqRef.current &&
        activeAgentIdRef.current === targetAgentId
      ) {
        setPreviewLoading(false);
      }
    }
  };

  const totalRuleCount = draftPolicy?.rules.length ?? 0;
  const enabledRuleCount = useMemo(
    () => draftPolicy?.rules.filter((r) => r.enabled).length ?? 0,
    [draftPolicy]
  );

  const normalizedSearch = ruleSearch.trim().toLowerCase();
  const indexedRules = useMemo(() => {
    if (!draftPolicy) return [];
    return draftPolicy.rules
      .map((rule, index) => ({ rule, originalNumber: index + 1 }))
      .filter(({ rule }) =>
        normalizedSearch
          ? rule.name.toLowerCase().includes(normalizedSearch)
          : true
      );
  }, [draftPolicy, normalizedSearch]);

  const allExpanded =
    totalRuleCount > 0 &&
    Boolean(draftPolicy?.rules.every((r) => expandedRuleIds[r.uiId]));
  const anyExpanded = Boolean(
    draftPolicy?.rules.some((r) => expandedRuleIds[r.uiId])
  );

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-[#005D42]" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-semibold text-zinc-900">
                  Security Policies
                </h2>
                {savedPolicy?.version && (
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-zinc-50 border border-zinc-200 text-zinc-700">
                    version: {savedPolicy.version}
                  </span>
                )}
                {isDirty && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-[#FFFBEB] text-[#92400E] border border-amber-200">
                    Unsaved changes
                  </span>
                )}
              </div>
              <p className="text-sm text-zinc-600 mt-1.5">
                Define what your agent should flag or block. Saved changes apply
                to the next workflow request.
              </p>
            </div>
          </div>

          <button
            type="button"
            className={secondaryClass}
            disabled={loadingPolicy || savingPolicy}
            onClick={() => {
              if (isDirty) {
                setConfirmReload(true);
              } else {
                void fetchPolicyForAgent(agent.id);
              }
            }}
          >
            <RefreshCw
              size={14}
              className={loadingPolicy ? 'animate-spin' : ''}
              aria-hidden="true"
            />
            <span>Reload policy</span>
          </button>
        </div>
      </section>

      {confirmReload && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reload-policy-confirm-title"
          className="fixed inset-0 z-50 bg-zinc-900/40 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-lg space-y-4">
            <h3
              id="reload-policy-confirm-title"
              className="text-base font-semibold text-zinc-900"
            >
              Discard unsaved policy changes?
            </h3>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Reloading the latest saved policy for{' '}
              <span className="font-mono text-zinc-900">{agent.name}</span> will
              discard your current unsaved edits.
            </p>
            <div className="flex flex-wrap justify-end gap-2.5 pt-1">
              <button
                type="button"
                className={secondaryClass}
                onClick={() => setConfirmReload(false)}
              >
                Keep editing
              </button>
              <button
                type="button"
                className="rounded-lg border border-red-200 bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 cursor-pointer transition-colors"
                onClick={() => {
                  setConfirmReload(false);
                  void fetchPolicyForAgent(agent.id);
                }}
              >
                Reload &amp; discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading / Load Error */}
      {loadingPolicy && !draftPolicy && (
        <div
          role="status"
          className="rounded-xl border border-zinc-200 bg-white p-6 text-sm text-zinc-500"
        >
          Loading security policy for{' '}
          <span className="font-mono text-zinc-800">{agent.name}</span>…
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 flex flex-wrap items-center justify-between gap-4"
        >
          <p className="text-sm text-red-800">{loadError}</p>
          <button
            type="button"
            className={secondaryClass}
            onClick={() => void fetchPolicyForAgent(agent.id)}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Full-Width Policy Editor + Collapsible Testing Panel */}
      {draftPolicy && savedPolicy && (
        <div className="space-y-6">
          <form onSubmit={handleSavePolicy} className="space-y-6" noValidate>
            {conflictError && (
              <div
                role="alert"
                className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <p className="text-sm text-amber-900">{conflictError}</p>
                </div>
                <button
                  type="button"
                  className={secondaryClass}
                  disabled={loadingPolicy || savingPolicy}
                  onClick={() => {
                    if (isDirty) {
                      setConfirmReload(true);
                    } else {
                      void fetchPolicyForAgent(agent.id);
                    }
                  }}
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>Reload latest policy</span>
                </button>
              </div>
            )}

            {saveError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                {saveError}
              </div>
            )}

            {saveSuccess && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-2.5 text-sm text-emerald-900"
              >
                <CheckCircle2
                  className="w-4 h-4 text-[#005D42] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{saveSuccess}</span>
              </div>
            )}

            {/* Agent Purpose */}
            <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="policy-agent-purpose"
                  className="text-sm font-semibold text-zinc-900"
                >
                  Agent purpose
                </label>
                <span className="font-mono text-xs text-zinc-500">
                  {draftPolicy.purpose.length} / {MAX_PURPOSE_LENGTH}
                </span>
              </div>
              <AutoExpandingTextarea
                id="policy-agent-purpose"
                rows={3}
                maxLength={MAX_PURPOSE_LENGTH}
                disabled={savingPolicy}
                placeholder="Describe your agent's responsibilities, intended tasks and operational boundaries."
                className={inputClass}
                value={draftPolicy.purpose}
                onChange={(e) => {
                  if (savingPolicy) return;
                  setSaveSuccess('');
                  setSaveError('');
                  const nextVal = e.target.value;
                  setDraftPolicy((prev) =>
                    prev ? { ...prev, purpose: nextVal } : prev
                  );
                }}
              />
              {showValidation && validation.purposeError && (
                <p className="text-xs text-red-700">
                  {validation.purposeError}
                </p>
              )}
              <p className="text-xs text-zinc-500">
                Provides additional context for Gemini&apos;s security analysis.
              </p>
            </section>

            {/* Custom Input Rules */}
            <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Custom input rules
                  </h3>
                  <p className="text-xs text-zinc-500 mt-1">
                    Custom rules cannot override existing built-in security
                    protections. Changes take effect after saving.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-xs text-zinc-500">
                    {totalRuleCount} / {MAX_RULES} rules · {enabledRuleCount}{' '}
                    enabled
                  </span>
                  <button
                    type="button"
                    className={secondaryClass}
                    disabled={savingPolicy || totalRuleCount >= MAX_RULES}
                    onClick={handleAddRule}
                  >
                    <Plus size={14} aria-hidden="true" />
                    <span>Add rule</span>
                  </button>
                </div>
              </div>

              {totalRuleCount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="relative flex-1 min-w-[220px] max-w-md">
                    <Search
                      size={14}
                      aria-hidden="true"
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                    />
                    <input
                      type="text"
                      aria-label="Search rules by name"
                      placeholder="Search rules by name"
                      className={`${inputClass} pl-8 pr-8`}
                      value={ruleSearch}
                      onChange={(e) => setRuleSearch(e.target.value)}
                    />
                    {ruleSearch && (
                      <button
                        type="button"
                        aria-label="Clear rule search"
                        onClick={() => setRuleSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className={secondaryClass}
                      disabled={allExpanded}
                      onClick={handleExpandAllRules}
                    >
                      Expand all
                    </button>
                    <button
                      type="button"
                      className={secondaryClass}
                      disabled={!anyExpanded}
                      onClick={handleCollapseAllRules}
                    >
                      Collapse all
                    </button>
                  </div>
                </div>
              )}

              {normalizedSearch && totalRuleCount > 0 && (
                <p className="text-xs text-zinc-500">
                  Showing {indexedRules.length} of {totalRuleCount} rules.
                  Hidden rules remain in your policy.
                </p>
              )}

              {totalRuleCount === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-200 bg-zinc-50/50 p-6 text-center">
                  <p className="text-sm text-zinc-600">
                    No custom input rules configured yet.
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Add a phrase or semantic rule to flag or block requests
                    specific to this agent.
                  </p>
                </div>
              ) : indexedRules.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-200 bg-zinc-50/50 p-6 text-center space-y-3">
                  <p className="text-sm text-zinc-600">
                    No rules match &ldquo;{ruleSearch.trim()}&rdquo;. All{' '}
                    {totalRuleCount} rules remain saved in this policy.
                  </p>
                  <button
                    type="button"
                    className={secondaryClass}
                    onClick={() => setRuleSearch('')}
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {indexedRules.map(({ rule, originalNumber }) => {
                    const errs = showValidation
                      ? validation.ruleErrors[rule.uiId]
                      : undefined;
                    const isExpanded = Boolean(expandedRuleIds[rule.uiId]);
                    const isDisabledRule = !rule.enabled;
                    const displayName = rule.name.trim() || 'Untitled rule';

                    return (
                      <div
                        key={rule.uiId}
                        className={`rounded-lg border transition-colors ${
                          errs
                            ? 'border-red-300 bg-red-50/20'
                            : isDisabledRule
                              ? 'border-zinc-200 bg-zinc-100/70'
                              : 'border-zinc-200 bg-zinc-50/40'
                        }`}
                      >
                        {/* Rule Card Header (Visible in Both Collapsed and Expanded States) */}
                        <div className="p-4 flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-medium text-zinc-500">
                                Rule #{originalNumber}
                              </span>

                              <span className="text-xs px-2 py-0.5 rounded border border-zinc-200 bg-white text-zinc-700 font-medium">
                                {getMatchTypeLabel(rule.kind)}
                              </span>

                              <span
                                className={`text-xs px-2 py-0.5 rounded font-medium ${
                                  rule.action === 'block'
                                    ? 'bg-[#FEF2F2] text-[#991B1B] border border-red-200'
                                    : 'bg-[#FFFBEB] text-[#92400E] border border-amber-200'
                                }`}
                              >
                                {rule.action === 'block' ? 'Block' : 'Review'}
                              </span>

                              <span
                                className={`text-xs px-2 py-0.5 rounded font-medium ${
                                  rule.enabled
                                    ? 'bg-[#ECFDF5] text-[#065F46] border border-emerald-200'
                                    : 'bg-zinc-200/80 text-zinc-700 border border-zinc-300'
                                }`}
                              >
                                {rule.enabled ? 'Enabled' : 'Disabled'}
                              </span>

                              {errs && !isExpanded && (
                                <span className="text-xs px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-medium">
                                  Needs attention
                                </span>
                              )}
                            </div>

                            {!isExpanded && (
                              <p
                                className={`text-sm font-medium break-words leading-snug ${
                                  isDisabledRule
                                    ? 'text-zinc-500'
                                    : 'text-zinc-900'
                                }`}
                              >
                                {displayName}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 shrink-0">
                            {/* Accessible Rule Activation Switch */}
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={rule.enabled}
                                aria-label={`Enable rule ${originalNumber}: ${displayName}`}
                                disabled={savingPolicy}
                                onClick={() =>
                                  handleUpdateRule(rule.uiId, {
                                    enabled: !rule.enabled,
                                  })
                                }
                                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005D42] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
                                  rule.enabled
                                    ? 'bg-[#005D42] border-[#005D42]'
                                    : 'bg-zinc-300 border-zinc-300'
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                                    rule.enabled
                                      ? 'translate-x-4'
                                      : 'translate-x-0.5'
                                  }`}
                                />
                              </button>
                              <span className="text-xs text-zinc-600 select-none">
                                {rule.enabled ? 'Active' : 'Off'}
                              </span>
                            </div>

                            {isExpanded && (
                              <button
                                type="button"
                                disabled={savingPolicy}
                                onClick={() => handleRemoveRule(rule.uiId)}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                <Trash2 size={13} aria-hidden="true" />
                                <span>Remove</span>
                              </button>
                            )}

                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              aria-label={
                                isExpanded
                                  ? `Collapse rule ${originalNumber}`
                                  : `Expand rule ${originalNumber}`
                              }
                              onClick={() =>
                                handleToggleRuleExpanded(rule.uiId)
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer transition-colors"
                            >
                              <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
                              {isExpanded ? (
                                <ChevronUp size={14} aria-hidden="true" />
                              ) : (
                                <ChevronDown size={14} aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Expanded Rule Editor Body */}
                        {isExpanded && (
                          <div className="px-4 pb-5 pt-3 border-t border-zinc-200 space-y-4">
                            {isDisabledRule && (
                              <p className="text-xs text-zinc-600 bg-white border border-zinc-200 rounded-md px-3 py-2">
                                Disabled rule: preserved in your policy and
                                counts toward the {MAX_RULES}-rule limit, but
                                skipped during requests until re-enabled and
                                saved.
                              </p>
                            )}

                            {/* Full-width wrapping Rule Name */}
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <label
                                  htmlFor={`rule-name-${rule.uiId}`}
                                  className="text-xs font-medium text-zinc-800"
                                >
                                  Rule name
                                </label>
                                <span className="font-mono text-[11px] text-zinc-500">
                                  {rule.name.length} / {MAX_RULE_NAME_LENGTH}
                                </span>
                              </div>
                              <AutoExpandingTextarea
                                id={`rule-name-${rule.uiId}`}
                                singleLine
                                rows={1}
                                maxLength={MAX_RULE_NAME_LENGTH}
                                disabled={savingPolicy}
                                placeholder="e.g. Confidential information disclosure"
                                className={`${inputClass} mt-1 font-normal`}
                                value={rule.name}
                                onChange={(e) =>
                                  handleUpdateRule(rule.uiId, {
                                    name: e.target.value.replace(/[\r\n]+/g, ' '),
                                  })
                                }
                              />
                              {errs?.name && (
                                <p className="text-[11px] text-red-700 mt-1">
                                  {errs.name}
                                </p>
                              )}
                            </div>

                            {/* Match Type and Action Dropdowns on the Following Row */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <label className="block text-xs font-medium text-zinc-800">
                                Match type
                                <select
                                  disabled={savingPolicy}
                                  className={`${inputClass} mt-1 font-normal`}
                                  value={rule.kind}
                                  onChange={(e) =>
                                    handleUpdateRule(rule.uiId, {
                                      kind: e.target.value as PolicyRuleKind,
                                    })
                                  }
                                >
                                  <option value="phrase">Phrase Match</option>
                                  <option value="topic">Semantic Match</option>
                                </select>
                              </label>

                              <label className="block text-xs font-medium text-zinc-800">
                                Action
                                <select
                                  disabled={savingPolicy}
                                  className={`${inputClass} mt-1 font-normal`}
                                  value={rule.action}
                                  onChange={(e) =>
                                    handleUpdateRule(rule.uiId, {
                                      action: e.target
                                        .value as PolicyRuleAction,
                                    })
                                  }
                                >
                                  <option value="review">Review</option>
                                  <option value="block">Block</option>
                                </select>
                              </label>
                            </div>

                            {/* Full-width Auto-Expanding Rule Description (Min 5 Lines) */}
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <label
                                  htmlFor={`rule-match-${rule.uiId}`}
                                  className="text-xs font-medium text-zinc-800"
                                >
                                  {rule.kind === 'phrase'
                                    ? 'Phrase to detect'
                                    : 'Semantic description'}
                                </label>
                                <span className="font-mono text-[11px] text-zinc-500">
                                  {rule.match.length} / {MAX_MATCH_LENGTH}
                                </span>
                              </div>
                              <AutoExpandingTextarea
                                id={`rule-match-${rule.uiId}`}
                                rows={5}
                                maxLength={MAX_MATCH_LENGTH}
                                disabled={savingPolicy}
                                placeholder={
                                  rule.kind === 'phrase'
                                    ? 'Enter the specific phrase you want to detect.'
                                    : 'Describe the type of request or intent you want to detect. Include relevant context and exceptions where necessary.'
                                }
                                className={`${inputClass} mt-1 font-normal`}
                                value={rule.match}
                                onChange={(e) =>
                                  handleUpdateRule(rule.uiId, {
                                    match: e.target.value,
                                  })
                                }
                              />
                              {errs?.match && (
                                <p className="text-[11px] text-red-700 mt-1">
                                  {errs.match}
                                </p>
                              )}
                              <p className="text-[11px] text-zinc-500 mt-1.5">
                                {rule.kind === 'phrase'
                                  ? 'Detects a specific phrase using case-insensitive matching.'
                                  : 'Uses Gemini to identify the intended meaning of a request, even when expressed differently. Detection may be imperfect.'}{' '}
                                {rule.action === 'review'
                                  ? 'Review flags the request for additional review.'
                                  : 'Block recommends stopping the request.'}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Built-in Threat Response */}
            <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
              <button
                type="button"
                aria-expanded={showEscalations}
                onClick={() => setShowEscalations((prev) => !prev)}
                className="w-full px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Built-in Threat Response
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    FlowerRoot automatically checks incoming requests for
                    supported threats. Choose how your agent should respond when
                    a risk is detected.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono text-xs text-zinc-500">
                    {draftPolicy.block_categories.length} set to Block
                  </span>
                  {showEscalations ? (
                    <ChevronUp className="w-4 h-4 text-zinc-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-500" />
                  )}
                </div>
              </button>

              {showEscalations && (
                <div className="px-6 pb-5 pt-4 border-t border-zinc-200 space-y-4">
                  <div className="rounded-lg border border-zinc-200 divide-y divide-zinc-200 bg-white overflow-hidden">
                    {ESCALATION_CATEGORY_OPTIONS.map((cat) => {
                      const isBlock = draftPolicy.block_categories.includes(
                        cat.value
                      );
                      const currentResponse: 'review' | 'block' = isBlock
                        ? 'block'
                        : 'review';

                      return (
                        <div
                          key={cat.value}
                          className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-medium text-zinc-900">
                                {cat.label}
                              </span>
                              <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600">
                                {cat.value}
                              </code>
                            </div>
                            <p className="text-xs text-zinc-500">
                              {cat.description}
                            </p>
                          </div>

                          <div className="shrink-0 sm:w-72">
                            <select
                              aria-label={`Threat response for ${cat.label}`}
                              disabled={savingPolicy}
                              value={currentResponse}
                              onChange={(e) =>
                                handleSetCategoryResponse(
                                  cat.value,
                                  e.target.value === 'block'
                                    ? 'block'
                                    : 'review'
                                )
                              }
                              className={`w-full rounded-lg border px-3 py-2 text-xs font-medium focus:outline-2 focus:outline-[#005D42] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer transition-colors ${
                                isBlock
                                  ? 'border-red-200 bg-[#FEF2F2] text-[#991B1B]'
                                  : 'border-amber-200 bg-[#FFFBEB] text-[#92400E]'
                              }`}
                            >
                              <option value="review">
                                Review — Pause for further verification.
                              </option>
                              <option value="block">
                                Block — Reject the request.
                              </option>
                            </select>
                          </div>
                        </div>
                      );
                    })}

                    {/* Fixed Protection: Secret Extraction */}
                    <div className="px-4 py-3.5 bg-zinc-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-zinc-900">
                            Secret Extraction
                          </span>
                          <span className="text-[11px] text-zinc-500 font-medium">
                            Fixed protection
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500">
                          Requests to obtain credentials, private keys or
                          secrets.
                        </p>
                      </div>

                      <div className="shrink-0 flex items-center">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-[#FEF2F2] px-2.5 py-1 text-xs font-medium text-[#991B1B]">
                          <Lock size={12} aria-hidden="true" />
                          <span>Block</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-500">
                    Response preferences apply when a threat is detected.
                    Built-in blocking protections remain active. Your connected
                    workflow must enforce FlowerRoot&apos;s recommendations.
                  </p>
                </div>
              )}
            </section>

            {/* Output Protection */}
            <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Output protection
                  </h3>
                  <p className="text-xs text-zinc-500 mt-1">
                    Matching markers block delivery through the output
                    inspection engine.
                  </p>
                </div>
                <span className="font-mono text-xs text-zinc-500">
                  {draftPolicy.protected_markers.length} / {MAX_MARKERS} markers
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  aria-label="Protected marker"
                  maxLength={MAX_MARKER_LENGTH}
                  disabled={savingPolicy}
                  placeholder="e.g. INTERNAL-ONLY"
                  className={`${inputClass} flex-1 min-w-[200px]`}
                  value={markerInput}
                  onChange={(e) => {
                    setMarkerInput(e.target.value);
                    setMarkerInputError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddMarker();
                    }
                  }}
                />
                <button
                  type="button"
                  className={secondaryClass}
                  disabled={
                    savingPolicy ||
                    draftPolicy.protected_markers.length >= MAX_MARKERS
                  }
                  onClick={handleAddMarker}
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>Add marker</span>
                </button>
              </div>

              {(markerInputError ||
                (showValidation && validation.markerError)) && (
                <p className="text-xs text-red-700">
                  {markerInputError || validation.markerError}
                </p>
              )}

              {draftPolicy.protected_markers.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {draftPolicy.protected_markers.map((marker, idx) => (
                    <span
                      key={`${marker}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-200 bg-zinc-50 font-mono text-xs text-zinc-800"
                    >
                      <span>{marker}</span>
                      <button
                        type="button"
                        aria-label={`Remove marker ${marker}`}
                        disabled={savingPolicy}
                        onClick={() => handleRemoveMarker(idx)}
                        className="text-zinc-400 hover:text-red-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Trash2 size={12} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                Use identifiers or restricted phrases. Never enter actual
                passwords, API keys or private credentials.
              </p>
            </section>

            {/* Save / Discard Action Bar */}
            <div className="rounded-xl border border-zinc-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-zinc-600">
                {isDirty
                  ? 'You have unsaved policy edits.'
                  : 'All changes saved.'}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {isDirty &&
                  (confirmDiscard ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-600">
                        Discard edits?
                      </span>
                      <button
                        type="button"
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 cursor-pointer"
                        disabled={savingPolicy}
                        onClick={handleConfirmDiscard}
                      >
                        Confirm discard
                      </button>
                      <button
                        type="button"
                        className={secondaryClass}
                        disabled={savingPolicy}
                        onClick={() => setConfirmDiscard(false)}
                      >
                        Keep editing
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={secondaryClass}
                      disabled={savingPolicy}
                      onClick={() => setConfirmDiscard(true)}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>Discard changes</span>
                    </button>
                  ))}

                <button
                  type="submit"
                  className={primaryClass}
                  disabled={savingPolicy || loadingPolicy || !isDirty}
                >
                  {savingPolicy ? 'Saving policy…' : 'Save policy'}
                </button>
              </div>
            </div>
          </form>

          {/* Collapsible Policy Testing Panel */}
          <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
            <button
              type="button"
              aria-expanded={showPreviewPanel}
              onClick={() => setShowPreviewPanel((prev) => !prev)}
              className="w-full px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-zinc-50 transition-colors cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <FlaskConical
                  size={18}
                  className="text-[#005D42] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Test your policy
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Evaluate a sample input against your saved email-based input
                    policy.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                {previewResult && (
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                      getPreviewBadgeStyle(previewResult.recommendation).classes
                    }`}
                  >
                    {getPreviewBadgeStyle(previewResult.recommendation).label}
                  </span>
                )}
                <span className="text-xs font-medium text-zinc-600">
                  {showPreviewPanel ? 'Hide' : 'Open tester'}
                </span>
                {showPreviewPanel ? (
                  <ChevronUp className="w-4 h-4 text-zinc-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-zinc-500" />
                )}
              </div>
            </button>

            {showPreviewPanel && (
              <div className="px-6 pb-6 pt-4 border-t border-zinc-200 space-y-4">
                <p className="text-xs leading-relaxed text-zinc-500">
                  Tests the saved input policy without sending emails, executing
                  external workflows or adding live activity records. Gemini may
                  process the sample. This preview currently evaluates
                  email-based input only.
                </p>

                {isDirty && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
                    You have unsaved edits. Running a test evaluates your
                    previously saved policy ({savedPolicy.version}). Save your
                    policy first to test new changes.
                  </div>
                )}

                <form onSubmit={handleRunPreview} className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="preview-task-input"
                        className="text-xs font-medium text-zinc-800"
                      >
                        Workflow task
                      </label>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {previewTask.length} / {MAX_PREVIEW_TASK_LENGTH}
                      </span>
                    </div>
                    <input
                      id="preview-task-input"
                      type="text"
                      required
                      maxLength={MAX_PREVIEW_TASK_LENGTH}
                      placeholder="Describe the task assigned to your AI agent."
                      className={`${inputClass} mt-1`}
                      value={previewTask}
                      onChange={(e) => handlePreviewTaskChange(e.target.value)}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="preview-content-input"
                        className="text-xs font-medium text-zinc-800"
                      >
                        Sample message
                      </label>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {previewContent.length} / {MAX_PREVIEW_CONTENT_LENGTH}
                      </span>
                    </div>
                    <AutoExpandingTextarea
                      id="preview-content-input"
                      rows={4}
                      required
                      maxLength={MAX_PREVIEW_CONTENT_LENGTH}
                      placeholder="Enter a sample input to evaluate against your saved policy."
                      className={`${inputClass} mt-1`}
                      value={previewContent}
                      onChange={(e) =>
                        handlePreviewContentChange(e.target.value)
                      }
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <button
                      type="submit"
                      className={primaryClass}
                      disabled={previewLoading || loadingPolicy || savingPolicy}
                    >
                      <Play size={14} aria-hidden="true" />
                      <span>
                        {savingPolicy
                          ? 'Saving policy…'
                          : previewLoading
                            ? 'Running test…'
                            : 'Run test'}
                      </span>
                    </button>
                  </div>
                </form>

                {previewError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                  >
                    {previewError}
                  </div>
                )}

                {previewResult && (
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium ${
                          getPreviewBadgeStyle(previewResult.recommendation)
                            .classes
                        }`}
                      >
                        {
                          getPreviewBadgeStyle(previewResult.recommendation)
                            .label
                        }
                      </span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        policy:{' '}
                        {previewResult.policy_version || savedPolicy.version}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 border-b border-zinc-200 pb-2.5">
                      <span>Gemini context analysis</span>
                      <span className="font-mono text-zinc-800">
                        {previewResult.context?.status ?? 'not reported'}
                      </span>
                    </div>

                    {!previewResult.findings ||
                    previewResult.findings.length === 0 ? (
                      <p className="text-xs text-zinc-600">
                        No rules or detection categories flagged this sample
                        message.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {previewResult.findings.map((finding, idx) => (
                          <div
                            key={idx}
                            className="rounded-md border border-zinc-200 bg-white p-3 space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-medium text-zinc-900">
                                {finding.rule
                                  ? `Rule: ${finding.rule}`
                                  : finding.category
                                    ? `Category: ${finding.category}`
                                    : 'Detection'}
                              </span>
                              {finding.rule && finding.category && (
                                <span className="font-mono text-[11px] text-zinc-500">
                                  {finding.category}
                                </span>
                              )}
                            </div>
                            {finding.reason && (
                              <p className="text-xs text-zinc-700 leading-relaxed">
                                {finding.reason}
                              </p>
                            )}
                            {finding.evidence && (
                              <p className="font-mono text-[11px] text-zinc-600 bg-zinc-50 border border-zinc-200 rounded px-2 py-1 break-words">
                                Evidence: {finding.evidence}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
