import { CheckCircle2, Circle, Cpu, Loader2 } from 'lucide-react';
import type { AgentStepState } from '../types/relay';

interface AgentTraceProps {
  steps: AgentStepState[];
  isRunning: boolean;
  hasRun: boolean;
}

export function AgentTrace({ steps, isRunning, hasRun }: AgentTraceProps) {
  if (!isRunning && !hasRun) {
    return null;
  }

  const completedCount = steps.filter((s) => s.status === 'completed').length;

  return (
    <section
      aria-labelledby="agent-trace-heading"
      className="rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E4] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDE9FE] text-[#3730A3]">
            <Cpu className="h-4 w-4" />
          </div>
          <div>
            <h2
              id="agent-trace-heading"
              className="text-base font-semibold text-[#111827]"
            >
              Agentic Workflow Trace
            </h2>
            <p className="text-xs text-[#6B7280]">
              Sequential graph reasoning over local relationship data (deterministic demo
              engine)
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
            isRunning
              ? 'bg-[#EDE9FE] text-[#3730A3]'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {isRunning ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>
                Executing step {Math.min(completedCount + 1, steps.length)} of{' '}
                {steps.length}
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Completed {completedCount}/5 steps</span>
            </>
          )}
        </span>
      </div>

      <ol className="mt-5 space-y-3">
        {steps.map((step, index) => {
          const isCompleted = step.status === 'completed';
          const isActive = step.status === 'running';

          return (
            <li
              key={step.id}
              className={`relative rounded-xl border px-4 py-3.5 transition-all duration-200 ${
                isActive
                  ? 'border-[#3730A3]/50 bg-[#EDE9FE]/35 shadow-2xs'
                  : isCompleted
                    ? 'border-[#E7E5E4] bg-[#FAFAF9]'
                    : 'border-[#E7E5E4]/70 bg-white opacity-60'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">
                  {isCompleted ? (
                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  ) : isActive ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin text-[#3730A3]" />
                  ) : (
                    <Circle className="h-4.5 w-4.5 text-[#D6D3D1]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-[#6B7280]">
                        0{index + 1}
                      </span>
                      <code className="rounded-md bg-[#F5F5F4] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#3730A3]">
                        {step.id}
                      </code>
                      <span className="text-sm font-semibold text-[#111827]">
                        {step.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {step.durationMs !== undefined && isCompleted && (
                        <span className="text-[11px] text-[#6B7280]">
                          {step.durationMs}ms
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          isCompleted
                            ? 'bg-emerald-50 text-emerald-700'
                            : isActive
                              ? 'animate-subtle-pulse bg-[#EDE9FE] text-[#3730A3]'
                              : 'bg-[#F5F5F4] text-[#6B7280]'
                        }`}
                      >
                        {isCompleted ? 'Completed' : isActive ? 'Running' : 'Pending'}
                      </span>
                    </div>
                  </div>

                  <p className="mt-1 text-xs text-[#4B5563]">{step.description}</p>

                  {step.finding && (
                    <div className="mt-2 rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#111827]">
                      <span className="font-semibold text-[#3730A3]">Observed: </span>
                      {step.finding}
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
