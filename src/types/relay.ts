export type ScenarioId = 'creator-brand' | 'founder-investor' | 'student-mentor';

export interface GoalInput {
  scenarioId?: ScenarioId | 'custom';
  senderName: string;
  senderRole: string;
  targetNameAndRole: string;
  objective: string;
  background: string;
  existingContext: string;
}

export interface ScenarioPreset {
  id: ScenarioId;
  label: string;
  shortLabel: string;
  badge: string;
  input: GoalInput;
}

export type RelationshipVerification =
  | 'direct_collaboration'
  | 'shared_cohort'
  | 'portfolio_relationship'
  | 'academic_advising'
  | 'event_acquaintance'
  | 'social_follow_only';

export interface ContactNode {
  id: string;
  name: string;
  role: string;
  organization: string;
  location: string;
  domains: string[];
  bio: string;
  isUser?: boolean;
}

export interface RelationshipEdge {
  id: string;
  from: string;
  to: string;
  relationshipType: string;
  verification: RelationshipVerification;
  verifiedRelationship: boolean;
  strengthScore: number; // 0-100 illustrative relationship strength
  sharedContextTags: string[];
  sharedContextSummary: string;
  recencyLabel: string;
  recencyDays: number | null; // null when no verified direct interaction exists
  interactionCount: number;
  effortEstimate: number; // 0-100 where lower means easier ask for connector
}

export interface ParsedIntent {
  targetName: string;
  targetRole: string;
  targetOrganization: string;
  matchedTargetNodeId: string | null;
  domainKeywords: string[];
  objectiveSummary: string;
  senderCredibilitySummary: string;
  userContextHints: string[];
}

export interface GraphPath {
  id: string;
  hopCount: number; // 1 = user -> connector -> target, 2 = user -> c1 -> c2 -> target
  nodeIds: string[];
  edges: RelationshipEdge[];
  primaryConnector: ContactNode;
  secondaryConnector?: ContactNode;
  targetNode: ContactNode;
  isOutsideKnownGraph?: boolean;
}

export type PathRecommendationStatus = 'recommended' | 'backup' | 'rejected';

export interface EvaluatedPath {
  id: string;
  path: GraphPath;
  status: PathRecommendationStatus;
  trustScore: number; // 0-100 illustrative score
  sharedContextScore: number; // 0-100 illustrative score
  connectorEffortScore: number; // 0-100 illustrative score (lower = easier for connector)
  compositeScore: number; // 0-100 illustrative weighted score
  recencyDisplay: string;
  verifiedPath: boolean;
  explanation: string;
  evidenceBullets: string[];
  scoringBreakdown: {
    trustContribution: number;
    contextContribution: number;
    easeContribution: number;
    hopPenalty: number;
    unverifiedPenalty: number;
  };
}

export interface IntroPacketContent {
  askToConnector: string;
  forwardableIntro: string;
  conversationStarter: string;
}

export type AgentStepId =
  | 'parse_intent'
  | 'find_paths'
  | 'audit_social_capital'
  | 'rank_connectors'
  | 'draft_packet';

export type AgentStepStatus = 'pending' | 'running' | 'completed';

export interface AgentStepState {
  id: AgentStepId;
  label: string;
  title: string;
  description: string;
  status: AgentStepStatus;
  finding?: string;
  durationMs?: number;
}

export interface AgentRunResult {
  parsedIntent: ParsedIntent;
  evaluatedPaths: EvaluatedPath[];
  selectedPathId: string;
  packet: IntroPacketContent;
  stepFindings: Record<AgentStepId, string>;
}
