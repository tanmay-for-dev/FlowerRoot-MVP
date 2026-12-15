interface Props {
  total: number;
  hasKey: boolean;
  onSetup: () => void;
}

export function AgentOverview({ total, hasKey, onSetup }: Props) {
  if (!total) {
    return (
      <section className="mb-6 flex flex-col items-start gap-4 rounded-xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">
            {hasKey ? 'Send your first request' : 'Connect your agent'}
          </h2>
          <p className="mt-1 text-sm leading-6 text-zinc-600">
            {hasKey
              ? 'Run a sample scan to see the first decision here.'
              : 'Create an API key to connect this agent to your workflow.'}
          </p>
        </div>
        <button
          className="shrink-0 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-[#005d42] hover:bg-emerald-50"
          onClick={onSetup}
        >
          {hasKey ? 'View sample request' : 'Set up API access'}
        </button>
      </section>
    );
  }

  return null;
}
