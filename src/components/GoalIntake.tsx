import { AlertCircle, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import type { FormEvent } from 'react';
import { SCENARIO_PRESETS } from '../data/seedNetwork';
import type { GoalInput, ScenarioId } from '../types/relay';

interface GoalIntakeProps {
  value: GoalInput;
  activeScenarioId: ScenarioId | 'custom';
  validationError: string | null;
  isRunning: boolean;
  onSelectScenario: (scenarioId: ScenarioId) => void;
  onChange: (updated: GoalInput) => void;
  onSubmit: () => void;
}

export function GoalIntake({
  value,
  activeScenarioId,
  validationError,
  isRunning,
  onSelectScenario,
  onChange,
  onSubmit,
}: GoalIntakeProps) {
  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <section
      aria-labelledby="goal-intake-heading"
      className="rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-8"
    >
      <div className="max-w-3xl">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#DDD6FE] bg-[#EDE9FE]/70 px-3 py-1 text-xs font-medium text-[#3730A3]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Warm Introduction Agent</span>
        </div>
        <h1
          id="goal-intake-heading"
          className="text-2xl font-semibold tracking-tight text-[#111827] sm:text-3xl"
        >
          Reach the right people through the people who already know you.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
          Describe who you want to reach and why. Relay traverses your relationship graph,
          audits trust and shared context, ranks the lowest-friction connector, and drafts an
          introduction packet for your approval.
        </p>
      </div>

      {/* Scenario presets */}
      <div className="mt-6">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-[#6B7280]">
            Example Scenarios
          </span>
          {activeScenarioId === 'custom' && (
            <span className="rounded-md bg-[#F5F5F4] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
              Custom Input Active
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {SCENARIO_PRESETS.map((preset) => {
            const isSelected = activeScenarioId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isRunning}
                onClick={() => onSelectScenario(preset.id)}
                className={`group flex flex-col items-start rounded-xl border px-4 py-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3] disabled:cursor-not-allowed disabled:opacity-60 ${
                  isSelected
                    ? 'border-[#3730A3] bg-[#EDE9FE]/55 shadow-2xs'
                    : 'border-[#E7E5E4] bg-[#FAFAF9] hover:border-[#C7D2FE] hover:bg-white'
                }`}
              >
                <span
                  className={`text-[11px] font-medium ${
                    isSelected ? 'text-[#3730A3]' : 'text-[#6B7280]'
                  }`}
                >
                  {preset.badge}
                </span>
                <span className="mt-0.5 text-sm font-semibold text-[#111827]">
                  {preset.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Intake form */}
      <form onSubmit={handleFormSubmit} className="mt-6 space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="target-input"
              className="block text-xs font-semibold text-[#111827]"
            >
              Target person and role <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="target-input"
              type="text"
              value={value.targetNameAndRole}
              disabled={isRunning}
              onChange={(e) =>
                onChange({ ...value, scenarioId: 'custom', targetNameAndRole: e.target.value })
              }
              placeholder="e.g., David Chen — Creator Partnerships Lead at Northstar Audio"
              className="mt-1.5 w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] transition focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="sender-input"
              className="block text-xs font-semibold text-[#111827]"
            >
              Your name &amp; role
            </label>
            <input
              id="sender-input"
              type="text"
              value={`${value.senderName}${value.senderRole ? ` — ${value.senderRole}` : ''}`}
              disabled={isRunning}
              onChange={(e) => {
                const raw = e.target.value;
                const parts = raw.split(/\s*[—–-]\s*/);
                onChange({
                  ...value,
                  scenarioId: 'custom',
                  senderName: parts[0] ?? '',
                  senderRole: parts.slice(1).join(' — '),
                });
              }}
              placeholder="e.g., Maya Lin — Creator & Product Founder"
              className="mt-1.5 w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] transition focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15 disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="objective-input"
            className="block text-xs font-semibold text-[#111827]"
          >
            Your objective <span className="text-[#DC2626]">*</span>
          </label>
          <textarea
            id="objective-input"
            rows={2}
            value={value.objective}
            disabled={isRunning}
            onChange={(e) =>
              onChange({ ...value, scenarioId: 'custom', objective: e.target.value })
            }
            placeholder="What specific outcome or conversation are you hoping to have?"
            className="mt-1.5 w-full resize-y rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] transition focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15 disabled:opacity-60"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="background-input"
              className="block text-xs font-semibold text-[#111827]"
            >
              Relevant personal background or credibility{' '}
              <span className="text-[#DC2626]">*</span>
            </label>
            <textarea
              id="background-input"
              rows={3}
              value={value.background}
              disabled={isRunning}
              onChange={(e) =>
                onChange({ ...value, scenarioId: 'custom', background: e.target.value })
              }
              placeholder="Concise proof points the connector can cite when introducing you."
              className="mt-1.5 w-full resize-y rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] transition focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="context-input"
              className="block text-xs font-semibold text-[#111827]"
            >
              Context about existing contacts{' '}
              <span className="font-normal text-[#6B7280]">(optional)</span>
            </label>
            <textarea
              id="context-input"
              rows={3}
              value={value.existingContext}
              disabled={isRunning}
              onChange={(e) =>
                onChange({ ...value, scenarioId: 'custom', existingContext: e.target.value })
              }
              placeholder="Any mutuals or recent collaborations Relay should weigh."
              className="mt-1.5 w-full resize-y rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] transition focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15 disabled:opacity-60"
            />
          </div>
        </div>

        {validationError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{validationError}</span>
          </div>
        )}

        <div className="flex flex-col items-start justify-between gap-3 border-t border-[#E7E5E4] pt-4 sm:flex-row sm:items-center">
          <p className="text-xs text-[#6B7280]">
            Runs locally against the seeded 10-contact relationship graph. No external APIs
            or automatic messaging.
          </p>
          <button
            type="submit"
            disabled={isRunning}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#3730A3] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#312E81] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Running Intro Agent...</span>
              </>
            ) : (
              <>
                <span>Run Intro Agent</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
