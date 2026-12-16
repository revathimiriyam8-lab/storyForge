export type StoryNodeType = 'start' | 'scene' | 'choice' | 'condition' | 'ending';

export type ConditionOperator = 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte';

export interface BranchCondition {
  variable: string;
  operator: ConditionOperator;
  value: string | number | boolean;
}

export interface StateEffect {
  id: string;
  variable: string;
  operation: 'set' | 'increment' | 'decrement' | 'toggle';
  value?: string | number | boolean;
}

export interface StoryChoice {
  id: string;
  label: string;
  targetNodeId: string;
  condition?: BranchCondition;
  effects?: StateEffect[];
}

export interface ConditionNodeRule {
  variable: string;
  operator: ConditionOperator;
  value: string | number | boolean;
  trueTargetId: string;
  falseTargetId: string;
}

export type EndingTone = 'triumph' | 'tragedy' | 'mystery' | 'bittersweet';

export interface StoryNode {
  id: string;
  type: StoryNodeType;
  title: string;
  chapterId: string;
  content: string;
  sceneDescription: string;
  notes: string;
  characterIds: string[];
  locationId?: string;
  position: { x: number; y: number };
  choices: StoryChoice[];
  conditionRule?: ConditionNodeRule;
  endingTone?: EndingTone;
}

export interface StoryChapter {
  id: string;
  title: string;
  order: number;
  summary: string;
}

export interface StoryVariable {
  id: string;
  name: string;
  type: 'boolean' | 'number' | 'string';
  initialValue: string | number | boolean;
  description: string;
}

export interface StoryRevision {
  id: string;
  timestamp: string;
  summary: string;
