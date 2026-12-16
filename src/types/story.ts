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
  wordCount: number;
  nodes: StoryNode[];
  chapters: StoryChapter[];
}

export interface StoryFolder {
  id: string;
  name: string;
  description?: string;
}

export interface Story {
  id: string;
  ownerId: string;
  title: string;
  subtitle: string;
  genre: string;
  logline: string;
  coverImage?: string;
  folderId?: string;
  isFavorite: boolean;
  status: 'draft' | 'completed';
  chapters: StoryChapter[];
  nodes: StoryNode[];
  variables: StoryVariable[];
  worldId?: string;
  completedEndingIds: string[];
  revisions: StoryRevision[];
  createdAt: string;
  updatedAt: string;
}

export interface CharacterRelationship {
  id: string;
  targetCharacterId: string;
  type: string;
  description: string;
}

export interface CharacterProfile {
  id: string;
  name: string;
  role: string;
  archetype: string;
  appearance: string;
  motivation: string;
  developmentNotes: string;
  portraitUrl?: string;
  relationships: CharacterRelationship[];
}

export interface WorldLocation {
  id: string;
  name: string;
  region: string;
  atmosphere: string;
  description: string;
  notableFeatures: string;
}

export interface TimelineEvent {
  id: string;
  dateLabel: string;
  title: string;
  description: string;
  significance: string;
}

export interface Faction {
  id: string;
  name: string;
  ideology: string;
  leadership: string;
  territory: string;
  alliesAndRivals: string;
}

export interface Artifact {
  id: string;
  name: string;
  origin: string;
  properties: string;
  currentHolder: string;
  lore: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  category: string;
  definition: string;
}

export interface WorldProject {
  id: string;
  ownerId: string;
  name: string;
  genre: string;
  era: string;
  summary: string;
  characters: CharacterProfile[];
  locations: WorldLocation[];
  timeline: TimelineEvent[];
  factions: Faction[];
  artifacts: Artifact[];
  glossary: GlossaryTerm[];
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  penName: string;
  email: string;
  passwordHash: string;
  bio: string;
  preferredReaderTheme: 'midnight' | 'cream';
  createdAt: string;
}

export interface StudioBackup {
  id: string;
  ownerId: string;
  label: string;
  createdAt: string;
  storyCount: number;
  worldCount: number;
  stories: Story[];
  worlds: WorldProject[];
  folders: StoryFolder[];
}

export type StudioModule =
  | 'dashboard'
  | 'editor'
  | 'canvas'
  | 'world'
  | 'player'
  | 'export';
