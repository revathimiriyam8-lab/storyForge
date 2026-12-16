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
