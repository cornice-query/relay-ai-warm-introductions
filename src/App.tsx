import { useCallback, useRef, useState } from 'react';
import { AgentTrace } from './components/AgentTrace';
import { GoalIntake } from './components/GoalIntake';
import { IntroPacket } from './components/IntroPacket';
import { Navbar } from './components/Navbar';
import { NetworkInspector } from './components/NetworkInspector';
import { PathComparison } from './components/PathComparison';
import { SCENARIO_PRESETS, SEED_CONTACTS } from './data/seedNetwork';
import { draftIntroPacket, executeAgentWorkflow } from './services/agentEngine';
import type {
  AgentRunResult,
  AgentStepId,
  AgentStepState,
  GoalInput,
  IntroPacketContent,
  ScenarioId,
} from './types/relay';

const INITIAL_STEPS: AgentStepState[] = [
  {
    id: 'parse_intent',
    label: 'parse_intent',
    title: 'Parse Target & Goal Context',
    description:
      'Extract target person, organization, domain signals, and user credibility.',
    status: 'pending',
  },
  {
    id: 'find_paths',
    label: 'find_paths',
    title: 'Traverse Relationship Graph',
    description:
      'Run Breadth-First Search across the local dataset to find 1-hop and 2-hop intro paths.',
    status: 'pending',
  },
  {
    id: 'audit_social_capital',
    label: 'audit_social_capital',
    title: 'Audit Social Capital & Verification',
    description:
      'Evaluate relationship strength, recency, shared context, connector effort, and verify real interaction history.',
    status: 'pending',
  },
  {
    id: 'rank_connectors',
    label: 'rank_connectors',
    title: 'Rank Candidate Connectors',
    description:
      'Compare paths using transparent weighted scoring and produce evidence-based recommendations.',
    status: 'pending',
  },
  {
    id: 'draft_packet',
    label: 'draft_packet',
    title: 'Draft Introduction Packet',
    description:
      'Generate a low-pressure connector ask, forwardable blurb, and meeting conversation starter.',
    status: 'pending',
  },
];

function createFreshSteps(): AgentStepState[] {
  return INITIAL_STEPS.map((s) => ({ ...s, status: 'pending', finding: undefined, durationMs: undefined }));
}

export function App() {
  const defaultPreset = SCENARIO_PRESETS[0];

  const [goalInput, setGoalInput] = useState<GoalInput>({ ...defaultPreset.input });
  const [activeScenarioId, setActiveScenarioId] = useState<ScenarioId | 'custom'>(
    defaultPreset.id,
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [steps, setSteps] = useState<AgentStepState[]>(createFreshSteps);
  const [runResult, setRunResult] = useState<AgentRunResult | null>(null);
  const [selectedPathId, setSelectedPathId] = useState<string>('');
  const [packet, setPacket] = useState<IntroPacketContent | null>(null);
  const [isApproved, setIsApproved] = useState(false);
  const [isNetworkOpen, setIsNetworkOpen] = useState(false);

  const runCounterRef = useRef(0);

  const handleSelectScenario = useCallback((scenarioId: ScenarioId) => {
    const preset = SCENARIO_PRESETS.find((p) => p.id === scenarioId);
    if (!preset) return;
    runCounterRef.current += 1;
    setActiveScenarioId(scenarioId);
    setGoalInput({ ...preset.input });
    setValidationError(null);
    setRunResult(null);
    setPacket(null);
    setSelectedPathId('');
    setIsApproved(false);
    setSteps(createFreshSteps());
  }, []);

  const handleGoalChange = useCallback((updated: GoalInput) => {
    setGoalInput(updated);
    setActiveScenarioId(updated.scenarioId ?? 'custom');
    setValidationError(null);
  }, []);

  const handleResetDemo = useCallback(() => {
    runCounterRef.current += 1;
    setIsRunning(false);
    setActiveScenarioId(defaultPreset.id);
    setGoalInput({ ...defaultPreset.input });
    setValidationError(null);
    setRunResult(null);
    setPacket(null);
    setSelectedPathId('');
    setIsApproved(false);
    setSteps(createFreshSteps());
    setIsNetworkOpen(false);
  }, [defaultPreset]);

  const handleRunAgent = useCallback(async () => {
    if (!goalInput.targetNameAndRole.trim()) {
      setValidationError(
        'Please enter a target person and role (or click one of the three example scenarios above).',
      );
      return;
    }
    if (!goalInput.objective.trim()) {
      setValidationError(
        'Please describe your objective so Relay can evaluate shared context and draft a relevant introduction.',
      );
      return;
    }
    if (!goalInput.background.trim()) {
      setValidationError(
        'Please include a brief line on your background or credibility so the connector has accurate context to share.',
      );
      return;
    }

    const currentRunId = ++runCounterRef.current;
    setValidationError(null);
    setIsRunning(true);
    setRunResult(null);
    setPacket(null);
    setSelectedPathId('');
    setIsApproved(false);
    setSteps(createFreshSteps());

    const result = await executeAgentWorkflow(goalInput, {
      onStepStart: (stepId: AgentStepId) => {
        if (runCounterRef.current !== currentRunId) return;
        setSteps((prev) =>
          prev.map((step) =>
            step.id === stepId ? { ...step, status: 'running' } : step,
          ),
        );
      },
      onStepComplete: (stepId: AgentStepId, finding: string, durationMs: number) => {
        if (runCounterRef.current !== currentRunId) return;
        setSteps((prev) =>
          prev.map((step) =>
            step.id === stepId
              ? { ...step, status: 'completed', finding, durationMs }
              : step,
          ),
        );
      },
    });

    if (runCounterRef.current !== currentRunId) return;

    setRunResult(result);
    setSelectedPathId(result.selectedPathId);
    setPacket(result.packet);
    setIsRunning(false);
  }, [goalInput]);

  const handleSelectPath = useCallback(
    (pathId: string) => {
      if (!runResult) return;
      const chosen = runResult.evaluatedPaths.find((p) => p.id === pathId);
      if (!chosen) return;

      setSelectedPathId(pathId);
      const updatedPacket = draftIntroPacket(
        goalInput,
        chosen,
        runResult.parsedIntent,
      );
      setPacket(updatedPacket);
      setIsApproved(false);
    },
    [goalInput, runResult],
  );

  const selectedEvaluatedPath = runResult?.evaluatedPaths.find(
    (p) => p.id === selectedPathId,
  );

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#111827]">
      <Navbar
        onOpenNetwork={() => setIsNetworkOpen(true)}
        onResetDemo={handleResetDemo}
        contactCount={SEED_CONTACTS.length}
        isRunning={isRunning}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <GoalIntake
          value={goalInput}
          activeScenarioId={activeScenarioId}
          validationError={validationError}
          isRunning={isRunning}
          onSelectScenario={handleSelectScenario}
          onChange={handleGoalChange}
          onSubmit={handleRunAgent}
        />

        <AgentTrace
          steps={steps}
          isRunning={isRunning}
          hasRun={runResult !== null}
        />

        {runResult && selectedEvaluatedPath && packet && (
          <>
            <PathComparison
              paths={runResult.evaluatedPaths}
              selectedPathId={selectedEvaluatedPath.id}
              senderName={goalInput.senderName}
              parsedIntent={runResult.parsedIntent}
              onSelectPath={handleSelectPath}
            />

            <IntroPacket
              packet={packet}
              selectedPath={selectedEvaluatedPath}
              isApproved={isApproved}
              onChangePacket={setPacket}
              onApprove={() => setIsApproved(true)}
              onResetApproval={() => setIsApproved(false)}
            />
          </>
        )}
      </main>

      <footer className="mx-auto max-w-6xl border-t border-[#E7E5E4] px-4 py-6 text-xs text-[#6B7280] sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            Relay MVP · Local deterministic demo engine over {SEED_CONTACTS.length}{' '}
            seeded fictional contacts.
          </span>
          <span>
            All numerical scores are illustrative demo ratings, not measured real-world
            probabilities.
          </span>
        </div>
      </footer>

      <NetworkInspector
        isOpen={isNetworkOpen}
        onClose={() => setIsNetworkOpen(false)}
      />
    </div>
  );
}

export default App;
