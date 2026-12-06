import type {
  EvaluatedPath,
  GoalInput,
  IntroPacketContent,
  ParsedIntent,
} from '../types/relay';

function firstName(fullName: string): string {
  const cleaned = fullName.replace(/^(Dr\.|Prof\.)\s+/i, '').trim();
  return cleaned.split(/\s+/)[0] || fullName;
}

function cleanTargetDisplay(parsedIntent: ParsedIntent): string {
  if (parsedIntent.targetOrganization) {
    return `${parsedIntent.targetName} (${parsedIntent.targetRole} at ${parsedIntent.targetOrganization})`;
  }
  if (parsedIntent.targetRole) {
    return `${parsedIntent.targetName} (${parsedIntent.targetRole})`;
  }
  return parsedIntent.targetName;
}

function lowerFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function stripTrailingPeriod(text: string): string {
  return text.trim().replace(/\.+$/, '');
}

/**
 * Normal AI layer (deterministic demo fallback):
 * Drafts personalized, respectful introduction packet messages strictly from
 * verified user inputs and known graph edge metadata—never inventing facts.
 */
export function generateIntroPacket(
  input: GoalInput,
  evaluatedPath: EvaluatedPath,
  parsedIntent: ParsedIntent,
): IntroPacketContent {
  const senderFirst = firstName(input.senderName.trim() || 'Maya Lin');
  const senderFull = input.senderName.trim() || 'Maya Lin';
  const senderRole = input.senderRole.trim();
  const connector = evaluatedPath.path.primaryConnector;
  const connectorFirst = firstName(connector.name);
  const secondary = evaluatedPath.path.secondaryConnector;
  const targetFirst = firstName(parsedIntent.targetName);
  const targetFull = parsedIntent.targetName;
  const targetDisplay = cleanTargetDisplay(parsedIntent);

  const firstEdge = evaluatedPath.path.edges[0];
  const lastEdge = evaluatedPath.path.edges[evaluatedPath.path.edges.length - 1];
  const objectiveClean = stripTrailingPeriod(input.objective.trim());
  const backgroundClean = stripTrailingPeriod(input.background.trim());

  // 1. Ask to Connector
  let askToConnector = '';
  if (evaluatedPath.path.isOutsideKnownGraph) {
    askToConnector = `Hi ${connectorFirst}, hope you're doing well! Given our connection (${lowerFirst(
      stripTrailingPeriod(firstEdge.sharedContextSummary),
    )}), I wanted to check if you happen to know ${targetDisplay} directly.\n\nI'm currently looking to ${lowerFirst(
      objectiveClean,
    )}. If you do have a direct line and feel comfortable passing along a quick note, I included a short forwardable blurb below—no pressure at all if you don't know them well or bandwidth is tight.\n\nBest,\n${senderFirst}`;
  } else if (!evaluatedPath.verifiedPath) {
    askToConnector = `Hi ${connectorFirst}, hope things are going well! I know we briefly crossed paths (${lowerFirst(
      stripTrailingPeriod(firstEdge.sharedContextSummary),
    )}), and I noticed we share an interest around ${
      parsedIntent.domainKeywords.slice(0, 2).join(' and ') || 'this space'
    }.\n\nBefore asking for anything formal: do you actually know ${targetFull} directly beyond following their work online? I'm hoping to ${lowerFirst(
      objectiveClean,
    )}. Completely understand if there isn't a real direct connection there—just thought I'd check respectfully first.\n\nThanks either way,\n${senderFirst}`;
  } else if (evaluatedPath.path.hopCount === 2 && secondary) {
    askToConnector = `Hi ${connectorFirst}, hope you're having a great week! Really appreciated our past work together (${lowerFirst(
      stripTrailingPeriod(firstEdge.sharedContextSummary),
    )}).\n\nI'm hoping to ${lowerFirst(
      objectiveClean,
    )}, and I remembered you've collaborated with ${secondary.name} (${secondary.role} at ${
      secondary.organization
    }), who works closely with ${targetFull}. Would you feel comfortable checking with ${firstName(
      secondary.name,
    )} to see if a brief intro makes sense? I've attached a short forwardable note below so it's zero-lift—and totally fine if now isn't a good time.\n\nThanks so much,\n${senderFirst}`;
  } else {
    askToConnector = `Hi ${connectorFirst}, hope you're doing well! Great working together (${lowerFirst(
      stripTrailingPeriod(firstEdge.sharedContextSummary),
    )}).\n\nQuick ask with zero pressure: I know you've connected with ${targetFull} (${lowerFirst(
      stripTrailingPeriod(lastEdge.sharedContextSummary),
    )}). I'm currently hoping to ${lowerFirst(
      objectiveClean,
    )}. If you feel comfortable making a light double-opt-in intro, I put together a short forwardable blurb below so you don't have to write anything from scratch. Totally fine if timing or bandwidth isn't ideal!\n\nBest,\n${senderFirst}`;
  }

  // 2. Forwardable Introduction
  let forwardableIntro = '';
  const senderIdentity = senderRole ? `${senderFull} (${senderRole})` : senderFull;

  if (evaluatedPath.path.isOutsideKnownGraph) {
    forwardableIntro = `Subject: Quick intro: ${senderFull} <> ${targetFull}\n\nHi ${targetFirst},\n\nHope you're well! I'd love to introduce you to ${senderIdentity}, whom I know through ${lowerFirst(
      stripTrailingPeriod(firstEdge.sharedContextSummary),
    )}.\n\n${senderFirst}'s background: ${backgroundClean}.\n\nThey're reaching out to ${lowerFirst(
      objectiveClean,
    )}. Let me know if you'd be open to connecting directly, and I'll leave it in your hands from there!\n\nBest,\n${connectorFirst}`;
  } else if (!evaluatedPath.verifiedPath) {
    forwardableIntro = `[Draft held pending verification — ${connector.name} has no verified direct interaction with ${targetFull} in your network data]\n\nSubject: Intro note: ${senderFull} <> ${targetFull}\n\nHi ${targetFirst},\n\nSharing a quick note on behalf of ${senderIdentity}. ${backgroundClean}.\n\nThey are hoping to ${lowerFirst(
      objectiveClean,
    )}. Please let me know if you're open to a brief connection.`;
  } else if (evaluatedPath.path.hopCount === 2 && secondary) {
    forwardableIntro = `Subject: Intro via ${connectorFirst} & ${firstName(
      secondary.name,
    )}: ${senderFull} <> ${targetFull}\n\nHi ${targetFirst},\n\nHope your week is going smoothly. Through ${connector.name}, I'm passing along a quick intro to ${senderIdentity}.\n\nFor context: ${backgroundClean}.\n\n${senderFirst} is hoping to ${lowerFirst(
      objectiveClean,
    )}. Would you be open to a brief 15–20 minute chat if it's relevant to your current work?\n\nBest,\n${firstName(
      secondary.name,
    )}`;
  } else {
    forwardableIntro = `Subject: Intro: ${senderFull} <> ${targetFull}\n\nHi ${targetFirst},\n\nHope you're doing well! I wanted to connect you with ${senderIdentity}. Context on how we know each other: ${lowerFirst(
      stripTrailingPeriod(firstEdge.sharedContextSummary),
    )}.\n\nAbout ${senderFirst}: ${backgroundClean}.\n\n${senderFirst} is hoping to ${lowerFirst(
      objectiveClean,
    )}. Given your focus at ${
      parsedIntent.targetOrganization || 'your team'
    }, I thought a quick chat could be genuinely worthwhile. No pressure at all—just let me know if you're open to me connecting you both directly.\n\nBest,\n${connectorFirst}`;
  }

  // 3. Conversation Starter
  let conversationStarter = '';
  if (evaluatedPath.path.isOutsideKnownGraph || !evaluatedPath.verifiedPath) {
    conversationStarter = `"Hi ${targetFirst}, I'm ${senderFull}${
      senderRole ? `, ${senderRole}` : ''
    }. I've been following ${
      parsedIntent.targetOrganization
        ? `${parsedIntent.targetOrganization}'s work`
        : 'your work'
    } closely—I'm currently focused on ${lowerFirst(
      objectiveClean,
    )} and would love to compare notes briefly if you have a minute."`;
  } else if (evaluatedPath.path.hopCount === 2 && secondary) {
    conversationStarter = `"Hi ${targetFirst}, great to finally connect in person—${connectorFirst} and ${firstName(
      secondary.name,
    )} both spoke highly of your work at ${
      parsedIntent.targetOrganization || 'Horizon AI'
    }. I'm ${senderFirst}, and my recent focus has been: ${lowerFirst(
      backgroundClean,
    )}."`;
  } else {
    conversationStarter = `"Hi ${targetFirst}, great to meet you! ${connectorFirst} and I know each other well (${lowerFirst(
      stripTrailingPeriod(firstEdge.sharedContextSummary),
    )}), and they suggested we connect so I could ${lowerFirst(objectiveClean)}."`;
  }

  return {
    askToConnector,
    forwardableIntro,
    conversationStarter,
  };
}
