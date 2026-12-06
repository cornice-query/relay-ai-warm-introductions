import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { EvaluatedPath, ParsedIntent } from '../types/relay';

interface PathComparisonProps {
  paths: EvaluatedPath[];
  selectedPathId: string;
  senderName: string;
  parsedIntent: ParsedIntent;
  onSelectPath: (pathId: string) => void;
}

function StatusBadge({ status }: { status: EvaluatedPath['status'] }) {
  if (status === 'recommended') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
        <CheckCircle2 className="h-3 w-3" />
        Recommended
      </span>
    );
  }
  if (status === 'backup') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#DDD6FE] bg-[#EDE9FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#3730A3]">
        <Info className="h-3 w-3" />
        Backup Path
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
      <AlertTriangle className="h-3 w-3" />
      Not Recommended
    </span>
  );
}

function NetworkPathSvg({
  paths,
  selectedPathId,
  senderName,
  targetName,
  onSelectPath,
}: {
  paths: EvaluatedPath[];
  selectedPathId: string;
  senderName: string;
  targetName: string;
  onSelectPath: (pathId: string) => void;
}) {
  const rowY = [46, 114, 182];
  const userX = 76;
  const targetX = 644;

  return (
    <div className="overflow-x-auto rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#111827]">
          Relationship Path Graph
        </span>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#6B7280]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-[#3730A3]" />
            Selected Path
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-[#D6D3D1]" />
            Verified Alternative
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-500" />
            Unverified / Social Only
          </span>
        </div>
      </div>

      <svg
        viewBox="0 0 720 228"
        className="h-auto w-full min-w-[540px]"
        role="img"
        aria-label="Relationship graph comparing candidate connector paths from you to the target"
      >
        {/* Edges */}
        {paths.map((evaluated, idx) => {
          const y = rowY[idx] ?? 114;
          const isSelected = evaluated.id === selectedPathId;
          const isTwoHop =
            evaluated.path.hopCount === 2 && evaluated.path.secondaryConnector;
          const mid1X = isTwoHop ? 270 : 360;
          const mid2X = 460;
          const isUnverified = !evaluated.verifiedPath;

          const strokeColor = isSelected
            ? isUnverified
              ? '#D97706'
              : '#3730A3'
            : isUnverified
              ? '#F59E0B'
              : '#D6D3D1';

          const strokeWidth = isSelected ? 2.6 : 1.5;
          const strokeOpacity = isSelected ? 1 : 0.7;

          return (
            <g
              key={evaluated.id}
              onClick={() => onSelectPath(evaluated.id)}
              className="cursor-pointer"
            >
              {/* User -> Connector 1 */}
              <path
                d={`M ${userX + 46} 114 C ${userX + 115} 114, ${mid1X - 90} ${y}, ${mid1X - 66} ${y}`}
                fill="none"
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                strokeOpacity={strokeOpacity}
              />

              {isTwoHop ? (
                <>
                  {/* Connector 1 -> Connector 2 */}
                  <line
                    x1={mid1X + 66}
                    y1={y}
                    x2={mid2X - 66}
                    y2={y}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeOpacity={strokeOpacity}
                  />
                  {/* Connector 2 -> Target */}
                  <path
                    d={`M ${mid2X + 66} ${y} C ${mid2X + 110} ${y}, ${targetX - 95} 114, ${targetX - 52} 114`}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeOpacity={strokeOpacity}
                    strokeDasharray={isUnverified ? '5 4' : undefined}
                  />
                </>
              ) : (
                /* Connector 1 -> Target */
                <path
                  d={`M ${mid1X + 66} ${y} C ${mid1X + 145} ${y}, ${targetX - 115} 114, ${targetX - 52} 114`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeOpacity={strokeOpacity}
                  strokeDasharray={isUnverified ? '5 4' : undefined}
                />
              )}

              {/* Connector 1 Node */}
              <g transform={`translate(${mid1X}, ${y})`}>
                <rect
                  x={-68}
                  y={-21}
                  width={136}
                  height={42}
                  rx={10}
                  fill={isSelected ? '#EDE9FE' : '#FFFFFF'}
                  stroke={isSelected ? '#3730A3' : '#E7E5E4'}
                  strokeWidth={isSelected ? 1.8 : 1.1}
                />
                <text
                  x={0}
                  y={-3}
                  textAnchor="middle"
                  className="fill-[#111827] text-[11px] font-semibold"
                >
                  {evaluated.path.primaryConnector.name}
                </text>
                <text
                  x={0}
                  y={12}
                  textAnchor="middle"
                  className="fill-[#6B7280] text-[9.5px]"
                >
                  {evaluated.verifiedPath
                    ? `Score ${evaluated.compositeScore}`
                    : 'Unverified link'}
                </text>
              </g>

              {/* Optional Connector 2 Node for 2-hop */}
              {isTwoHop && evaluated.path.secondaryConnector && (
                <g transform={`translate(${mid2X}, ${y})`}>
                  <rect
                    x={-66}
                    y={-21}
                    width={132}
                    height={42}
                    rx={10}
                    fill={isSelected ? '#EDE9FE' : '#FFFFFF'}
                    stroke={isSelected ? '#3730A3' : '#E7E5E4'}
                    strokeWidth={isSelected ? 1.8 : 1.1}
                  />
                  <text
                    x={0}
                    y={-3}
                    textAnchor="middle"
                    className="fill-[#111827] text-[11px] font-semibold"
                  >
                    {evaluated.path.secondaryConnector.name}
                  </text>
                  <text
                    x={0}
                    y={12}
                    textAnchor="middle"
                    className="fill-[#6B7280] text-[9.5px]"
                  >
                    2nd-hop bridge
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* User Node */}
        <g transform={`translate(${userX}, 114)`}>
          <rect
            x={-48}
            y={-24}
            width={96}
            height={48}
            rx={12}
            fill="#3730A3"
          />
          <text
            x={0}
            y={-4}
            textAnchor="middle"
            className="fill-white text-[11px] font-semibold"
          >
            You
          </text>
          <text
            x={0}
            y={11}
            textAnchor="middle"
            className="fill-[#E0E7FF] text-[9.5px]"
          >
            {senderName.split(' ')[0] || 'Sender'}
          </text>
        </g>

        {/* Target Node */}
        <g transform={`translate(${targetX}, 114)`}>
          <rect
            x={-54}
            y={-24}
            width={108}
            height={48}
            rx={12}
            fill="#FFFFFF"
            stroke="#3730A3"
            strokeWidth={1.8}
          />
          <text
            x={0}
            y={-4}
            textAnchor="middle"
            className="fill-[#111827] text-[11px] font-semibold"
          >
            {targetName.length > 16 ? `${targetName.slice(0, 15)}…` : targetName}
          </text>
          <text
            x={0}
            y={11}
            textAnchor="middle"
            className="fill-[#3730A3] text-[9.5px] font-medium"
          >
            Target
          </text>
        </g>
      </svg>
    </div>
  );
}

export function PathComparison({
  paths,
  selectedPathId,
  senderName,
  parsedIntent,
  onSelectPath,
}: PathComparisonProps) {
  const selectedPath = paths.find((p) => p.id === selectedPathId) ?? paths[0];

  if (!selectedPath) {
    return null;
  }

  return (
    <section
      aria-labelledby="path-comparison-heading"
      className="rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E7E5E4] pb-4">
        <div>
          <h2
            id="path-comparison-heading"
            className="text-base font-semibold text-[#111827]"
          >
            Relationship Path Comparison
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Select any candidate path below to inspect its evidence and update the
            introduction packet.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-1 text-[11px] font-medium text-[#4B5563]">
          <Info className="h-3.5 w-3.5 text-[#3730A3]" />
          Illustrative demo scores (not real-world probabilities)
        </span>
      </div>

      {/* Compact SVG Graph */}
      <div className="mt-5">
        <NetworkPathSvg
          paths={paths}
          selectedPathId={selectedPath.id}
          senderName={senderName}
          targetName={parsedIntent.targetName}
          onSelectPath={onSelectPath}
        />
      </div>

      {/* Candidate Cards */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {paths.map((item) => {
          const isSelected = item.id === selectedPath.id;
          const connector = item.path.primaryConnector;
          const hopChain = [
            'You',
            connector.name,
            ...(item.path.secondaryConnector ? [item.path.secondaryConnector.name] : []),
            item.path.targetNode.name,
          ];

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPath(item.id)}
              aria-pressed={isSelected}
              className={`flex h-full flex-col justify-between rounded-xl border p-4 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3] ${
                isSelected
                  ? 'border-[#3730A3] bg-[#EDE9FE]/30 ring-1 ring-[#3730A3]/25 shadow-xs'
                  : 'border-[#E7E5E4] bg-white hover:border-[#C7D2FE] hover:bg-[#FAFAF9]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#111827]">
                      {connector.name}
                    </h3>
                    <p className="text-xs text-[#4B5563]">
                      {connector.role} · {connector.organization}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </div>

                {/* Hop path */}
                <div className="mt-3 flex flex-wrap items-center gap-1 rounded-lg bg-[#FAFAF9] px-2.5 py-1.5 text-[11px] text-[#4B5563] border border-[#E7E5E4]">
                  {hopChain.map((node, idx) => (
                    <span key={`${node}-${idx}`} className="inline-flex items-center gap-1">
                      <span
                        className={
                          idx === 1 ? 'font-semibold text-[#3730A3]' : 'font-medium'
                        }
                      >
                        {node}
                      </span>
                      {idx < hopChain.length - 1 && (
                        <ArrowRight className="h-3 w-3 text-[#9CA3AF]" />
                      )}
                    </span>
                  ))}
                </div>

                {/* Verification tag */}
                <div className="mt-2.5 flex items-center gap-1.5 text-[11px]">
                  {item.verifiedPath ? (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified direct relationship data
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Unverified target link (no inferred tie)
                    </span>
                  )}
                </div>

                {/* Scores Grid */}
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-[#E7E5E4] bg-white p-2.5">
                  <div>
                    <div className="text-[10px] font-medium text-[#6B7280]">
                      Trust
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-[#111827]">
                      {item.trustScore}
                      <span className="text-[10px] font-normal text-[#9CA3AF]">/100</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-[#6B7280]">
                      Context
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-[#111827]">
                      {item.sharedContextScore}
                      <span className="text-[10px] font-normal text-[#9CA3AF]">/100</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-[#6B7280]">
                      Effort
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-[#111827]">
                      {item.connectorEffortScore}
                      <span className="text-[10px] font-normal text-[#9CA3AF]">/100</span>
                    </div>
                  </div>
                </div>

                {/* Recency */}
                <div className="mt-2.5 flex items-start gap-1.5 text-[11px] text-[#4B5563]">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                  <span>{item.recencyDisplay}</span>
                </div>

                {/* Explanation */}
                <p className="mt-3 text-xs leading-relaxed text-[#374151]">
                  {item.explanation}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E7E5E4] pt-2.5 text-[11px]">
                <span className="text-[#6B7280]">
                  Composite Demo Score:{' '}
                  <strong className="text-[#111827]">{item.compositeScore}/100</strong>
                </span>
                <span
                  className={`font-semibold ${
                    isSelected ? 'text-[#3730A3]' : 'text-[#6B7280]'
                  }`}
                >
                  {isSelected ? 'Selected' : 'Select path →'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected path evidence & scoring transparency */}
      <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] p-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            Evidence for Selected Path ({selectedPath.path.primaryConnector.name})
          </h3>
          <ul className="mt-2 space-y-1.5">
            {selectedPath.evidenceBullets.map((bullet, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-[#374151]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3730A3]" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-[#E7E5E4] pt-3 lg:border-t-0 lg:border-l lg:pl-4 lg:pt-0">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            Transparent Demo Scoring
          </h3>
          <p className="mt-1.5 text-[11px] leading-relaxed text-[#4B5563]">
            Formula: <code>0.40×Trust + 0.35×Context + 0.25×(100−Effort)</code> minus
            hop/unverified penalties. Effort is lower when the ask is easy.
          </p>
          <p className="mt-1.5 text-[11px] text-[#6B7280]">
            Current breakdown: +{selectedPath.scoringBreakdown.trustContribution} trust, +
            {selectedPath.scoringBreakdown.contextContribution} context, +
            {selectedPath.scoringBreakdown.easeContribution} ease
            {selectedPath.scoringBreakdown.hopPenalty > 0
              ? `, −${selectedPath.scoringBreakdown.hopPenalty} hop`
              : ''}
            {selectedPath.scoringBreakdown.unverifiedPenalty > 0
              ? `, −${selectedPath.scoringBreakdown.unverifiedPenalty} unverified`
              : ''}
            .
          </p>
        </div>
      </div>
    </section>
  );
}
