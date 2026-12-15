import type { SessionOverviewMetrics } from '../types/security';
import type { LayerActivitySummary } from '../services/sessionSecurityStore';
export function SecuritySummary({
  metrics,
  layerSummary,
  scope = 'Current session',
  demo = false,
}: {
  metrics: SessionOverviewMetrics;
  layerSummary: LayerActivitySummary[];
  scope?: string;
  demo?: boolean;
}) {
  const maxLayerTotal = Math.max(1, ...layerSummary.map((item) => item.total));
  const yMax = Math.max(4, Math.ceil(maxLayerTotal / 2) * 2);

  return (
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
            <span className="font-mono text-[11px] text-zinc-500">{scope}</span>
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
              {demo
                ? 'Current demo session by layer'
                : 'Checks by security layer'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <div className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm bg-[#005D42]"
                aria-hidden="true"
              />
              <span className="text-[11px] font-medium text-zinc-600">
                Allowed / Continue
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm bg-[#B45309]"
                aria-hidden="true"
              />
              <span className="text-[11px] font-medium text-zinc-600">
                Review / Redacted
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm bg-[#B91C1C]"
                aria-hidden="true"
              />
              <span className="text-[11px] font-medium text-zinc-600">
                Blocked
              </span>
            </div>
          </div>
        </div>

        {!metrics.totalChecks ? (
          <div className="py-8 px-4 rounded-md border border-dashed border-zinc-200 bg-zinc-50/50 text-center flex flex-col items-center gap-1.5">
            <span className="text-[13px] font-medium text-zinc-900">
              No security activity yet
            </span>
            <p className="text-[12px] text-zinc-600 max-w-md">
              {demo
                ? "Run a Guided Scenario or Custom Scan in the Playground to populate live checks across FlowerRoot's security layers."
                : 'Activity appears after the first request.'}
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <div className="sm:hidden space-y-4 py-2">
              {layerSummary.map((item) => (
                <div key={item.layer}>
                  <div className="flex justify-between text-xs mb-2">
                    <span>{item.layer}</span>
                    <span>{item.total}</span>
                  </div>
                  <div
                    className="flex h-2 rounded bg-zinc-100 overflow-hidden"
                    aria-label={
                      item.allowedCount +
                      ' allowed, ' +
                      item.reviewCount +
                      ' review or redacted, ' +
                      item.blockedCount +
                      ' blocked'
                    }
                    role="img"
                  >
                    {[
                      item.allowedCount,
                      item.reviewCount,
                      item.blockedCount,
                    ].map((count, i) => (
                      <div
                        key={i}
                        style={{
                          width: (100 * count) / maxLayerTotal + '%',
                          background: ['#005D42', '#B45309', '#B91C1C'][i],
                        }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <svg
              viewBox="0 0 720 176"
              className="hidden sm:block w-full h-44"
              role="img"
              aria-label="Stacked bar chart of security checks by layer and decision"
            >
              {/* Horizontal gridlines */}
              <line
                x1="44"
                y1="20"
                x2="684"
                y2="20"
                stroke="#E4E4E7"
                strokeWidth="1"
              />
              <line
                x1="44"
                y1="74"
                x2="684"
                y2="74"
                stroke="#E4E4E7"
                strokeWidth="1"
              />
              <line
                x1="44"
                y1="128"
                x2="684"
                y2="128"
                stroke="#E4E4E7"
                strokeWidth="1"
              />

              {/* Y-axis ticks */}
              <text
                x="36"
                y="24"
                textAnchor="end"
                fill="#71717A"
                fontFamily="JetBrains Mono, monospace"
                fontSize="11"
              >
                {yMax}
              </text>
              <text
                x="36"
                y="78"
                textAnchor="end"
                fill="#71717A"
                fontFamily="JetBrains Mono, monospace"
                fontSize="11"
              >
                {Math.round(yMax / 2)}
              </text>
              <text
                x="36"
                y="132"
                textAnchor="end"
                fill="#71717A"
                fontFamily="JetBrains Mono, monospace"
                fontSize="11"
              >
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
    </>
  );
}
