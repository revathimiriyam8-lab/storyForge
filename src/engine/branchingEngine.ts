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

