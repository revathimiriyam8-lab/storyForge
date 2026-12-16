import {
  BranchCondition,
  ConditionOperator,
  StateEffect,
  Story,
  StoryNode,
} from '../types/story';

export type RuntimeState = Record<string, string | number | boolean>;

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning';
  message: string;
  nodeId?: string;
}

export interface GraphValidationResult {
  isValid: boolean;
  issues: ValidationIssue[];
  startNodeIds: string[];
  endingNodeIds: string[];
  unreachableNodeIds: string[];
  deadEndNodeIds: string[];
  reachableEndingIds: string[];
  unreachableEndingIds: string[];
  brokenConnections: { sourceId: string; targetId: string; label: string }[];
  hasCycle: boolean;
  totalPathsEstimate: number;
}

export interface StoryStats {
  totalWords: number;
  readingTimeMinutes: number;
  nodeCount: number;
  chapterCount: number;
  endingCount: number;
  choiceCount: number;
  wordsByChapter: Record<string, number>;
}

export function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|h1|h2|h3|h4|li|blockquote)>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function countWords(htmlOrText: string): number {
  const clean = stripHtml(htmlOrText);
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

export function computeStoryStats(story: Story): StoryStats {
  const wordsByChapter: Record<string, number> = {};
  for (const ch of story.chapters) {
    wordsByChapter[ch.id] = 0;
  }

  let totalWords = 0;
  let endingCount = 0;
  let choiceCount = 0;

  for (const node of story.nodes) {
    const wc = countWords(node.content) + countWords(node.title);
    totalWords += wc;
    if (node.chapterId) {
      wordsByChapter[node.chapterId] = (wordsByChapter[node.chapterId] || 0) + wc;
    }
    if (node.type === 'ending') endingCount += 1;
    choiceCount += node.choices.length;
  }

  const readingTimeMinutes = Math.max(1, Math.ceil(totalWords / 210));

  return {
    totalWords,
    readingTimeMinutes,
    nodeCount: story.nodes.length,
    chapterCount: story.chapters.length,
    endingCount,
    choiceCount,
    wordsByChapter,
  };
}

export function getOutgoingTargetIds(node: StoryNode): { targetId: string; label: string }[] {
  const targets: { targetId: string; label: string }[] = [];
  if (node.type === 'ending') return targets;

  if (node.type === 'condition' && node.conditionRule) {
    if (node.conditionRule.trueTargetId) {
      targets.push({ targetId: node.conditionRule.trueTargetId, label: 'If True' });
    }
    if (node.conditionRule.falseTargetId) {
      targets.push({ targetId: node.conditionRule.falseTargetId, label: 'If False' });
    }
  } else {
    for (const ch of node.choices) {
      if (ch.targetNodeId) {
        targets.push({ targetId: ch.targetNodeId, label: ch.label || 'Choice' });
      }
    }
  }
  return targets;
}

export function validateStoryGraph(story: Story): GraphValidationResult {
  const issues: ValidationIssue[] = [];
  const nodeMap = new Map<string, StoryNode>();
  story.nodes.forEach((n) => nodeMap.set(n.id, n));

  const startNodes = story.nodes.filter((n) => n.type === 'start');
  const endingNodes = story.nodes.filter((n) => n.type === 'ending');

  if (startNodes.length === 0) {
    issues.push({
      id: 'missing-start',
      severity: 'error',
      message: 'Story requires a Start node as the entry point.',
    });
  } else if (startNodes.length > 1) {
    startNodes.slice(1).forEach((extra) => {
      issues.push({
        id: `extra-start-${extra.id}`,
        severity: 'error',
        message: `Duplicate Start node "${extra.title}". Only one Start node is allowed.`,
        nodeId: extra.id,
      });
    });
  }

  if (endingNodes.length === 0) {
    issues.push({
      id: 'missing-ending',
      severity: 'error',
      message: 'Story needs at least one Ending node.',
    });
  }

  const brokenConnections: { sourceId: string; targetId: string; label: string }[] = [];
  const deadEndNodeIds: string[] = [];

  for (const node of story.nodes) {
    if (node.type === 'ending') continue;

    if (node.type === 'condition') {
      const rule = node.conditionRule;
      if (!rule || !rule.variable) {
        issues.push({
          id: `cond-config-${node.id}`,
          severity: 'error',
          message: `Condition node "${node.title}" is missing a variable rule.`,
          nodeId: node.id,
        });
      }
      if (!rule?.trueTargetId || !rule?.falseTargetId) {
        deadEndNodeIds.push(node.id);
        issues.push({
          id: `cond-branches-${node.id}`,
          severity: 'error',
          message: `Condition node "${node.title}" must connect both True and False branches.`,
          nodeId: node.id,
        });
      }
    } else {
      const validChoices = node.choices.filter((c) => c.targetNodeId && nodeMap.has(c.targetNodeId));
      if (node.choices.length === 0 || validChoices.length === 0) {
        deadEndNodeIds.push(node.id);
        issues.push({
          id: `dead-end-${node.id}`,
          severity: 'error',
          message: `Node "${node.title}" has no outgoing connection to another scene or ending.`,
          nodeId: node.id,
        });
      }
    }

    const outgoing = getOutgoingTargetIds(node);
    for (const out of outgoing) {
      if (!nodeMap.has(out.targetId)) {
        brokenConnections.push({ sourceId: node.id, targetId: out.targetId, label: out.label });
        issues.push({
          id: `broken-${node.id}-${out.targetId}`,
          severity: 'error',
          message: `Node "${node.title}" points to a missing target node.`,
          nodeId: node.id,
        });
      }
    }
  }

  // BFS reachability from primary start node
  const visited = new Set<string>();
  const primaryStart = startNodes[0];
  if (primaryStart) {
    const queue: string[] = [primaryStart.id];
    visited.add(primaryStart.id);
    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const currentNode = nodeMap.get(currentId);
      if (!currentNode) continue;
      for (const out of getOutgoingTargetIds(currentNode)) {
        if (nodeMap.has(out.targetId) && !visited.has(out.targetId)) {
          visited.add(out.targetId);
          queue.push(out.targetId);
        }
      }
    }
  }

  const unreachableNodeIds = story.nodes
    .filter((n) => !visited.has(n.id))
    .map((n) => n.id);

  for (const nodeId of unreachableNodeIds) {
    const node = nodeMap.get(nodeId);
    if (node) {
      issues.push({
        id: `unreachable-${node.id}`,
        severity: 'warning',
        message: `Node "${node.title}" is unreachable from the Start node.`,
        nodeId: node.id,
      });
    }
  }

  const reachableEndingIds = endingNodes.filter((n) => visited.has(n.id)).map((n) => n.id);
  const unreachableEndingIds = endingNodes.filter((n) => !visited.has(n.id)).map((n) => n.id);

  // Cycle detection & path estimate via bounded DFS
  let hasCycle = false;
  let totalPathsEstimate = 0;
  if (primaryStart) {
    const onStack = new Set<string>();
    const dfs = (nodeId: string, depth: number) => {
      if (depth > 40) return;
      const node = nodeMap.get(nodeId);
      if (!node) return;
      if (node.type === 'ending') {
        totalPathsEstimate += 1;
        return;
      }
      onStack.add(nodeId);
      for (const out of getOutgoingTargetIds(node)) {
        if (!nodeMap.has(out.targetId)) continue;
        if (onStack.has(out.targetId)) {
          hasCycle = true;
        } else {
          dfs(out.targetId, depth + 1);
        }
      }
      onStack.delete(nodeId);
    };
    dfs(primaryStart.id, 0);
  }

  const hasErrors = issues.some((i) => i.severity === 'error');

  return {
    isValid: !hasErrors && unreachableNodeIds.length === 0,
    issues,
    startNodeIds: startNodes.map((n) => n.id),
    endingNodeIds: endingNodes.map((n) => n.id),
    unreachableNodeIds,
    deadEndNodeIds,
    reachableEndingIds,
    unreachableEndingIds,
    brokenConnections,
    hasCycle,
    totalPathsEstimate,
  };
}

export function createInitialRuntimeState(story: Story): RuntimeState {
  const state: RuntimeState = {};
  for (const v of story.variables) {
    state[v.name] = v.initialValue;
  }
  return state;
}

function coerceCompare(a: string | number | boolean | undefined, b: string | number | boolean): [string | number | boolean, string | number | boolean] {
  if (typeof a === 'boolean' || typeof b === 'boolean') {
    const boolA = a === true || a === 'true';
    const boolB = b === true || b === 'true';
    return [boolA, boolB];
  }
  if (typeof a === 'number' || (!isNaN(Number(a)) && !isNaN(Number(b)) && a !== '' && b !== '')) {
    return [Number(a ?? 0), Number(b)];
  }
  return [String(a ?? ''), String(b)];
}

export function evaluateCondition(
  condition: BranchCondition | { variable: string; operator: ConditionOperator; value: string | number | boolean },
  state: RuntimeState
): boolean {
  const rawLeft = state[condition.variable];
  const [left, right] = coerceCompare(rawLeft, condition.value);

  switch (condition.operator) {
    case 'eq':
      return left === right;
    case 'neq':
      return left !== right;
    case 'gt':
      return Number(left) > Number(right);
    case 'lt':
      return Number(left) < Number(right);
    case 'gte':
      return Number(left) >= Number(right);
    case 'lte':
      return Number(left) <= Number(right);
    default:
      return false;
  }
}

export function applyEffects(effects: StateEffect[] | undefined, state: RuntimeState): RuntimeState {
  if (!effects || effects.length === 0) return state;
  const next: RuntimeState = { ...state };
  for (const eff of effects) {
    if (!eff.variable) continue;
    const current = next[eff.variable];
    if (eff.operation === 'set') {
      next[eff.variable] = eff.value ?? '';
    } else if (eff.operation === 'increment') {
      const amount = Number(eff.value ?? 1);
      next[eff.variable] = Number(current ?? 0) + amount;
    } else if (eff.operation === 'decrement') {
      const amount = Number(eff.value ?? 1);
      next[eff.variable] = Number(current ?? 0) - amount;
    } else if (eff.operation === 'toggle') {
      next[eff.variable] = !(current === true || current === 'true');
    }
  }
  return next;
}

export function resolveConditionChain(
  story: Story,
  startTargetId: string,
  state: RuntimeState
): { resolvedNode: StoryNode | null; traversedConditions: { nodeTitle: string; outcome: boolean }[] } {
  const nodeMap = new Map(story.nodes.map((n) => [n.id, n]));
  let currentId = startTargetId;
  const traversedConditions: { nodeTitle: string; outcome: boolean }[] = [];
  const guard = new Set<string>();

  while (currentId && !guard.has(currentId)) {
    guard.add(currentId);
    const node = nodeMap.get(currentId);
    if (!node) return { resolvedNode: null, traversedConditions };
    if (node.type !== 'condition') {
      return { resolvedNode: node, traversedConditions };
    }
    if (!node.conditionRule) {
      return { resolvedNode: node, traversedConditions };
    }
    const outcome = evaluateCondition(node.conditionRule, state);
    traversedConditions.push({ nodeTitle: node.title, outcome });
    currentId = outcome ? node.conditionRule.trueTargetId : node.conditionRule.falseTargetId;
  }

  return { resolvedNode: null, traversedConditions };
}
