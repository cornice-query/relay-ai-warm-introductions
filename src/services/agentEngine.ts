import { SEED_CONTACTS, SEED_EDGES, USER_NODE, USER_NODE_ID } from '../data/seedNetwork';
import type {
  AgentRunResult,
  AgentStepId,
  ContactNode,
  EvaluatedPath,
  GoalInput,
  GraphPath,
  IntroPacketContent,
  ParsedIntent,
  PathRecommendationStatus,
  RelationshipEdge,
} from '../types/relay';
import { generateIntroPacket } from './messageGenerator';

const DOMAIN_DICTIONARY = [
  'audio',
  'hardware',
  'creator',
  'brand',
  'partnership',
  'partnerships',
  'northstar',
  'studio',
  'desk',
  'design',
  'investor',
  'venture',
  'seed',
  'fundraising',
  'meridian',
  'saas',
  'ai',
  'ml',
  'research',
  'mentor',
  'mentorship',
  'horizon',
  'multimodal',
  'acoustic',
  'workflow',
  'product',
  'startup',
  'founder',
  'gtm',
  'marketing',
  'growth',
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1);
}

/**
 * Step 1: parse_intent
 * Extracts target identity, role, organization, and domain keywords from user input,
 * and checks whether the target exists in the local relationship graph.
 */
export function parseIntent(
  input: GoalInput,
  contacts: ContactNode[] = SEED_CONTACTS,
): ParsedIntent {
  const rawTarget = input.targetNameAndRole.trim();
  const dashSplit = rawTarget.split(/\s*[—–-]\s*|\s*,\s*/);
  const targetName = dashSplit[0]?.trim() || rawTarget;
  const roleAndOrg = dashSplit.slice(1).join(' — ').trim();

  let targetRole = roleAndOrg;
  let targetOrganization = '';
  const atMatch = roleAndOrg.match(/^(.+?)\s+at\s+(.+)$/i);
  if (atMatch) {
    targetRole = atMatch[1].trim();
    targetOrganization = atMatch[2].trim();
  }

  const normalizedTarget = rawTarget.toLowerCase();
  const matchedContact =
    contacts.find((c) => normalizedTarget.includes(c.name.toLowerCase())) ||
    contacts.find(
      (c) =>
        targetOrganization &&
        c.organization.toLowerCase() === targetOrganization.toLowerCase(),
    ) ||
    null;

  const combinedText = [
    rawTarget,
    input.objective,
    input.background,
    input.existingContext,
  ].join(' ');
  const tokens = new Set(tokenize(combinedText));
  const domainKeywords = DOMAIN_DICTIONARY.filter((kw) => tokens.has(kw));

  const userContextHints = contacts
    .filter((c) => input.existingContext.toLowerCase().includes(c.name.toLowerCase()))
    .map((c) => c.name);

  return {
    targetName: matchedContact ? matchedContact.name : targetName,
    targetRole: matchedContact ? matchedContact.role : targetRole || 'Decision Maker',
    targetOrganization: matchedContact ? matchedContact.organization : targetOrganization,
    matchedTargetNodeId: matchedContact ? matchedContact.id : null,
    domainKeywords: domainKeywords.length > 0 ? domainKeywords : ['warm introduction'],
    objectiveSummary: input.objective.trim(),
    senderCredibilitySummary: input.background.trim(),
    userContextHints,
  };
}

interface AdjacencyEntry {
  neighborId: string;
  edge: RelationshipEdge;
}

function buildAdjacencyMap(edges: RelationshipEdge[]): Map<string, AdjacencyEntry[]> {
  const adj = new Map<string, AdjacencyEntry[]>();
  for (const edge of edges) {
    if (!adj.has(edge.from)) adj.set(edge.from, []);
    if (!adj.has(edge.to)) adj.set(edge.to, []);
    adj.get(edge.from)!.push({ neighborId: edge.to, edge });
    adj.get(edge.to)!.push({ neighborId: edge.from, edge });
  }
  return adj;
}

/**
 * Step 2: find_paths
 * Executes a bounded Breadth-First Search (BFS) over the local relationship graph
 * to discover 1-hop and 2-hop paths from the user to the target.
 */
export function findRelationshipPaths(
  parsedIntent: ParsedIntent,
  contacts: ContactNode[] = SEED_CONTACTS,
  edges: RelationshipEdge[] = SEED_EDGES,
): GraphPath[] {
  const contactMap = new Map<string, ContactNode>();
  contactMap.set(USER_NODE_ID, USER_NODE);
  for (const c of contacts) {
    contactMap.set(c.id, c);
  }

  const adj = buildAdjacencyMap(edges);

  // Known target inside the local graph: run BFS up to max depth 3 edges (2 intermediate hops)
  if (parsedIntent.matchedTargetNodeId) {
    const targetId = parsedIntent.matchedTargetNodeId;
    const targetNode = contactMap.get(targetId)!;
    const foundPaths: GraphPath[] = [];

    interface BfsState {
      nodeIds: string[];
      edges: RelationshipEdge[];
    }

    const queue: BfsState[] = [{ nodeIds: [USER_NODE_ID], edges: [] }];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const lastNodeId = current.nodeIds[current.nodeIds.length - 1];

      // Max 3 edges = user -> c1 -> c2 -> target (2 intermediate connectors)
      if (current.edges.length >= 3) {
        continue;
      }

      const neighbors = adj.get(lastNodeId) || [];
      for (const { neighborId, edge } of neighbors) {
        if (current.nodeIds.includes(neighborId)) continue;

        const nextNodeIds = [...current.nodeIds, neighborId];
        const nextEdges = [...current.edges, edge];

        if (neighborId === targetId) {
          // Require at least 1 intermediate connector (hopCount >= 1)
          if (nextEdges.length >= 2) {
            const primaryConnector = contactMap.get(nextNodeIds[1])!;
            const secondaryConnector =
              nextEdges.length === 3 ? contactMap.get(nextNodeIds[2]) : undefined;
            foundPaths.push({
              id: nextNodeIds.join('->'),
              hopCount: nextEdges.length - 1,
              nodeIds: nextNodeIds,
              edges: nextEdges,
              primaryConnector,
              secondaryConnector,
              targetNode,
            });
          }
          continue;
        }

        // Only expand through intermediate contacts (not directly through unrelated user node)
        if (nextEdges.length < 3) {
          queue.push({ nodeIds: nextNodeIds, edges: nextEdges });
        }
      }
    }

    return foundPaths;
  }

  // Custom target outside the seeded graph: evaluate direct 1-hop contacts as potential bridges
  // without fabricating any edges to the unknown target.
  const virtualTarget: ContactNode = {
    id: 'custom-target',
    name: parsedIntent.targetName,
    role: parsedIntent.targetRole,
    organization: parsedIntent.targetOrganization || 'External Organization',
    location: 'External',
    domains: parsedIntent.domainKeywords,
    bio: `Target specified in goal intake (${parsedIntent.targetName}).`,
  };

  const directNeighbors = adj.get(USER_NODE_ID) || [];
  return directNeighbors.map(({ neighborId, edge }) => {
    const connector = contactMap.get(neighborId)!;
    const bridgePlaceholderEdge: RelationshipEdge = {
      id: `virtual-${connector.id}-target`,
      from: connector.id,
      to: virtualTarget.id,
      relationshipType: 'Unverified Bridge (Target Outside Seed Graph)',
      verification: 'event_acquaintance',
      verifiedRelationship: false,
      strengthScore: 30,
      sharedContextTags: connector.domains,
      sharedContextSummary: `Target is outside the local seeded graph; ${connector.name}'s domains (${connector.domains
        .slice(0, 3)
        .join(', ')}) are evaluated for topical alignment only.`,
      recencyLabel: 'Target not in local dataset',
      recencyDays: null,
      interactionCount: 0,
      effortEstimate: 68,
    };

    return {
      id: `${USER_NODE_ID}->${connector.id}->custom-target`,
      hopCount: 1,
      nodeIds: [USER_NODE_ID, connector.id, virtualTarget.id],
      edges: [edge, bridgePlaceholderEdge],
      primaryConnector: connector,
      targetNode: virtualTarget,
      isOutsideKnownGraph: true,
    };
  });
}

function computeSharedContextScore(
  path: GraphPath,
  parsedIntent: ParsedIntent,
  input: GoalInput,
): number {
  const goalTokens = new Set([
    ...parsedIntent.domainKeywords,
    ...tokenize(input.objective),
    ...tokenize(input.background),
  ]);

  const connectorTokens = new Set([
    ...path.primaryConnector.domains.flatMap(tokenize),
    ...tokenize(path.primaryConnector.role),
    ...tokenize(path.primaryConnector.organization),
    ...(path.secondaryConnector
      ? [
          ...path.secondaryConnector.domains.flatMap(tokenize),
          ...tokenize(path.secondaryConnector.role),
        ]
      : []),
    ...path.edges.flatMap((e) => [
      ...e.sharedContextTags.flatMap(tokenize),
      ...tokenize(e.sharedContextSummary),
    ]),
  ]);

  let overlapCount = 0;
  for (const token of goalTokens) {
    if (connectorTokens.has(token)) {
      overlapCount += 1;
    }
  }

  const baseOverlap = Math.min(68, overlapCount * 9 + 18);
  const edgeContextBonus = path.edges.every((e) => e.verifiedRelationship) ? 20 : 0;
  const mentionedBonus = parsedIntent.userContextHints.includes(path.primaryConnector.name)
    ? 8
    : 0;
  const unverifiedPenalty = path.edges.some((e) => e.verification === 'social_follow_only')
    ? -25
    : 0;

  return Math.max(10, Math.min(96, baseOverlap + edgeContextBonus + mentionedBonus + unverifiedPenalty));
}

/**
 * Step 3: audit_social_capital
 * Evaluates trust/relationship strength, shared context, connector effort,
 * interaction recency, and relationship verification evidence.
 */
export function auditSocialCapital(
  paths: GraphPath[],
  parsedIntent: ParsedIntent,
  input: GoalInput,
): EvaluatedPath[] {
  return paths.map((path) => {
    const verifiedPath =
      !path.isOutsideKnownGraph && path.edges.every((edge) => edge.verifiedRelationship);
    const hasSocialFollowOnly = path.edges.some(
      (edge) => edge.verification === 'social_follow_only',
    );

    const strengths = path.edges.map((e) => e.strengthScore);
    const minStrength = Math.min(...strengths);
    const avgStrength = strengths.reduce((sum, s) => sum + s, 0) / strengths.length;
    const rawTrust = Math.round(0.65 * minStrength + 0.35 * avgStrength);
    const trustScore = hasSocialFollowOnly
      ? Math.min(28, rawTrust)
      : path.isOutsideKnownGraph
        ? Math.min(62, Math.round(path.edges[0].strengthScore * 0.7))
        : rawTrust;

    const sharedContextScore = computeSharedContextScore(path, parsedIntent, input);

    const efforts = path.edges.map((e) => e.effortEstimate);
    const avgEffort = efforts.reduce((sum, e) => sum + e, 0) / efforts.length;
    const hopEffortOverhead = path.hopCount > 1 ? 12 : 0;
    const connectorEffortScore = Math.min(
      95,
      Math.max(12, Math.round(avgEffort + hopEffortOverhead)),
    );

    const hopPenalty = path.hopCount > 1 ? 8 : 0;
    const unverifiedPenalty = !verifiedPath ? 28 : 0;

    const trustContribution = Math.round(0.4 * trustScore);
    const contextContribution = Math.round(0.35 * sharedContextScore);
    const easeContribution = Math.round(0.25 * (100 - connectorEffortScore));

    const compositeScore = Math.max(
      5,
      Math.min(
        98,
        trustContribution +
          contextContribution +
          easeContribution -
          hopPenalty -
          unverifiedPenalty,
      ),
    );

    const firstEdge = path.edges[0];
    const lastEdge = path.edges[path.edges.length - 1];
    const recencyDisplay = hasSocialFollowOnly
      ? `You ↔ ${path.primaryConnector.name}: ${firstEdge.recencyLabel} · Target link: No verified interaction`
      : path.isOutsideKnownGraph
        ? `You ↔ ${path.primaryConnector.name}: ${firstEdge.recencyLabel} · Target: Outside local graph`
        : path.hopCount === 2 && path.secondaryConnector
          ? `With ${path.primaryConnector.name}: ${firstEdge.recencyLabel} · ${path.secondaryConnector.name} ↔ Target: ${lastEdge.recencyLabel}`
          : `With ${path.primaryConnector.name}: ${firstEdge.recencyLabel} · Connector ↔ Target: ${lastEdge.recencyLabel}`;

    const evidenceBullets: string[] = [
      `You ↔ ${path.primaryConnector.name}: ${firstEdge.relationshipType} (${firstEdge.recencyLabel}) — ${firstEdge.sharedContextSummary}`,
    ];

    if (path.hopCount === 2 && path.secondaryConnector) {
      const midEdge = path.edges[1];
      evidenceBullets.push(
        `${path.primaryConnector.name} ↔ ${path.secondaryConnector.name}: ${midEdge.relationshipType} (${midEdge.recencyLabel}) — ${midEdge.sharedContextSummary}`,
      );
      evidenceBullets.push(
        `${path.secondaryConnector.name} ↔ ${path.targetNode.name}: ${lastEdge.relationshipType} (${lastEdge.recencyLabel}) — ${lastEdge.sharedContextSummary}`,
      );
    } else {
      evidenceBullets.push(
        `${path.primaryConnector.name} ↔ ${path.targetNode.name}: ${lastEdge.relationshipType} (${lastEdge.recencyLabel}) — ${lastEdge.sharedContextSummary}`,
      );
    }

    return {
      id: path.id,
      path,
      status: 'backup' as PathRecommendationStatus, // assigned in rankConnectors
      trustScore,
      sharedContextScore,
      connectorEffortScore,
      compositeScore,
      recencyDisplay,
      verifiedPath,
      explanation: '',
      evidenceBullets,
      scoringBreakdown: {
        trustContribution,
        contextContribution,
        easeContribution,
        hopPenalty,
        unverifiedPenalty,
      },
    };
  });
}

/**
 * Step 4: rank_connectors
 * Compares audited candidates, selects the top 3 distinct paths, assigns statuses
 * (recommended / backup / rejected), and produces evidence-based explanations.
 */
export function rankConnectors(auditedPaths: EvaluatedPath[]): EvaluatedPath[] {
  const sorted = [...auditedPaths].sort((a, b) => b.compositeScore - a.compositeScore);

  // Deduplicate by primary connector so user compares distinct connectors
  const uniqueByConnector: EvaluatedPath[] = [];
  const seenPrimary = new Set<string>();
  for (const item of sorted) {
    if (!seenPrimary.has(item.path.primaryConnector.id)) {
      seenPrimary.add(item.path.primaryConnector.id);
      uniqueByConnector.push(item);
    }
  }

  const topThree = uniqueByConnector.slice(0, 3);

  return topThree.map((item, idx) => {
    const firstEdge = item.path.edges[0];
    const lastEdge = item.path.edges[item.path.edges.length - 1];
    const hasSocialFollowOnly = item.path.edges.some(
      (e) => e.verification === 'social_follow_only',
    );

    let status: PathRecommendationStatus;
    let explanation = '';

    if (hasSocialFollowOnly) {
      status = 'rejected';
      explanation = `Rejected as an intro path: ${item.path.primaryConnector.name} only follows ${item.path.targetNode.name} online (${lastEdge.relationshipType}) with zero verified direct interaction. Relay never infers a real relationship from social following alone.`;
    } else if (item.path.isOutsideKnownGraph) {
      status = idx === 0 ? 'backup' : idx === 1 ? 'backup' : 'rejected';
      explanation =
        idx === 0
          ? `Best topical bridge in your local network (${item.path.primaryConnector.name}, ${firstEdge.recencyLabel}), though ${item.path.targetNode.name} is outside the seeded graph—confirm whether they know the target directly before asking.`
          : idx === 1
            ? `Secondary bridge candidate based on ${item.path.primaryConnector.organization} domain overlap (${firstEdge.recencyLabel}). Unverified link to external target.`
            : `Low-priority option: weaker recency (${firstEdge.recencyLabel}) and higher social effort (${item.connectorEffortScore}/100) without verified target access.`;
    } else if (idx === 0 && item.verifiedPath && item.compositeScore >= 58) {
      status = 'recommended';
      explanation = `Recommended path: ${item.path.primaryConnector.name} combines strong mutual trust (${item.trustScore}/100, last interacted ${firstEdge.recencyLabel}), direct shared context with ${item.path.targetNode.name} (${lastEdge.relationshipType}), and low connector effort (${item.connectorEffortScore}/100).`;
    } else if (idx <= 1 && item.verifiedPath && item.compositeScore >= 38) {
      status = 'backup';
      explanation =
        item.path.hopCount === 2 && item.path.secondaryConnector
          ? `Retained as backup (2-hop path): Reaches ${item.path.targetNode.name} via ${item.path.primaryConnector.name} → ${item.path.secondaryConnector.name}. Strong underlying trust, but requires coordinating two hops (+${item.scoringBreakdown.hopPenalty} hop coordination penalty).`
          : `Retained as backup: Verified relationship (${firstEdge.relationshipType}), but older interaction recency (${firstEdge.recencyLabel}) and moderate connector effort (${item.connectorEffortScore}/100) make it less ideal than the top path.`;
    } else {
      status = 'rejected';
      explanation = `Not recommended: Limited verified strength (${item.trustScore}/100), stale recency (${firstEdge.recencyLabel}), and high connector effort (${item.connectorEffortScore}/100) create unnecessary social friction.`;
    }

    return {
      ...item,
      status,
      explanation,
    };
  });
}

/**
 * Step 5: draft_packet
 * Calls the Normal AI message generator for the currently selected path.
 */
export function draftIntroPacket(
  input: GoalInput,
  selectedPath: EvaluatedPath,
  parsedIntent: ParsedIntent,
): IntroPacketContent {
  return generateIntroPacket(input, selectedPath, parsedIntent);
}

export interface WorkflowCallbacks {
  onStepStart: (stepId: AgentStepId) => void;
  onStepComplete: (stepId: AgentStepId, finding: string, durationMs: number) => void;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Executes the 5-step Agentic workflow sequentially over the local dataset.
 */
export async function executeAgentWorkflow(
  input: GoalInput,
  callbacks: WorkflowCallbacks,
  stepDelayMs = 340,
): Promise<AgentRunResult> {
  const stepFindings = {} as Record<AgentStepId, string>;

  // 1. parse_intent
  let t0 = performance.now();
  callbacks.onStepStart('parse_intent');
  const parsedIntent = parseIntent(input, SEED_CONTACTS);
  await sleep(stepDelayMs);
  const parseFinding = parsedIntent.matchedTargetNodeId
    ? `Matched target "${parsedIntent.targetName}" (${parsedIntent.targetOrganization}) in local graph; extracted ${parsedIntent.domainKeywords.length} context signals (${parsedIntent.domainKeywords.slice(0, 4).join(', ')}).`
    : `Parsed external target "${parsedIntent.targetName}" (${parsedIntent.targetRole}); extracted signals: ${parsedIntent.domainKeywords.slice(0, 4).join(', ')}.`;
  stepFindings.parse_intent = parseFinding;
  callbacks.onStepComplete('parse_intent', parseFinding, Math.round(performance.now() - t0));

  // 2. find_paths
  t0 = performance.now();
  callbacks.onStepStart('find_paths');
  const rawPaths = findRelationshipPaths(parsedIntent, SEED_CONTACTS, SEED_EDGES);
  await sleep(stepDelayMs);
  const oneHopCount = rawPaths.filter((p) => p.hopCount === 1).length;
  const twoHopCount = rawPaths.filter((p) => p.hopCount === 2).length;
  const pathsFinding = parsedIntent.matchedTargetNodeId
    ? `BFS traversed ${SEED_CONTACTS.length} contacts & ${SEED_EDGES.length} edges: discovered ${oneHopCount} one-hop and ${twoHopCount} two-hop path(s) to ${parsedIntent.targetName}.`
    : `Target not in local seed graph; evaluated ${rawPaths.length} direct network contacts as candidate domain bridges.`;
  stepFindings.find_paths = pathsFinding;
  callbacks.onStepComplete('find_paths', pathsFinding, Math.round(performance.now() - t0));

  // 3. audit_social_capital
  t0 = performance.now();
  callbacks.onStepStart('audit_social_capital');
  const auditedPaths = auditSocialCapital(rawPaths, parsedIntent, input);
  await sleep(stepDelayMs + 60);
  const verifiedCount = auditedPaths.filter((p) => p.verifiedPath).length;
  const unverifiedCount = auditedPaths.length - verifiedCount;
  const auditFinding = `Audited ${auditedPaths.length} candidate path(s): ${verifiedCount} verified direct path(s) and ${unverifiedCount} unverified/social-only or external path(s) flagged.`;
  stepFindings.audit_social_capital = auditFinding;
  callbacks.onStepComplete('audit_social_capital', auditFinding, Math.round(performance.now() - t0));

  // 4. rank_connectors
  t0 = performance.now();
  callbacks.onStepStart('rank_connectors');
  const rankedPaths = rankConnectors(auditedPaths);
  await sleep(stepDelayMs);
  const topCandidate = rankedPaths[0];
  const rankFinding = topCandidate
    ? `Top connector: ${topCandidate.path.primaryConnector.name} (Illustrative score ${topCandidate.compositeScore}/100 · ${topCandidate.status.toUpperCase()}); compared ${rankedPaths.length} paths.`
    : 'No candidate paths found.';
  stepFindings.rank_connectors = rankFinding;
  callbacks.onStepComplete('rank_connectors', rankFinding, Math.round(performance.now() - t0));

  // 5. draft_packet
  t0 = performance.now();
  callbacks.onStepStart('draft_packet');
  const selectedPath = rankedPaths[0];
  const packet = draftIntroPacket(input, selectedPath, parsedIntent);
  await sleep(stepDelayMs);
  const draftFinding = `Prepared 3 editable drafts (Connector Ask, Forwardable Intro, Conversation Starter) grounded in ${selectedPath.path.primaryConnector.name}'s verified context.`;
  stepFindings.draft_packet = draftFinding;
  callbacks.onStepComplete('draft_packet', draftFinding, Math.round(performance.now() - t0));

  return {
    parsedIntent,
    evaluatedPaths: rankedPaths,
    selectedPathId: selectedPath.id,
    packet,
    stepFindings,
  };
}
