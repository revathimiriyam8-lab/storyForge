import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Moon,
} from 'lucide-react';
import { Story, StoryChoice, StoryNode, WorldProject } from '../types/story';
import {
  applyEffects,
  createInitialRuntimeState,
  evaluateCondition,
  resolveConditionChain,
  RuntimeState,
} from '../engine/branchingEngine';

interface StoryPlayerViewProps {
  story: Story;
  world: WorldProject | null;
  defaultTheme: 'midnight' | 'cream';
  onUpdateStory: (story: Story) => void;
  onExitToEditor: () => void;
}

interface PlayStep {
  nodeId: string;
  stateSnapshot: RuntimeState;
  choiceTakenLabel?: string;
  conditionLog: { nodeTitle: string; outcome: boolean }[];
}

export const StoryPlayerView: React.FC<StoryPlayerViewProps> = ({
  story,
  world,
  defaultTheme,
  onUpdateStory,
  onExitToEditor,
}) => {
  const startNode = useMemo(
    () => story.nodes.find((n) => n.type === 'start') || story.nodes[0] || null,
    [story.nodes]
  );

  const [readerTheme, setReaderTheme] = useState<'midnight' | 'cream'>(defaultTheme);
  const [fontSize, setFontSize] = useState<'normal' | 'large'>('normal');
  const [showTracker, setShowTracker] = useState(true);
  const [history, setHistory] = useState<PlayStep[]>(() =>
    startNode
      ? [
          {
            nodeId: startNode.id,
            stateSnapshot: createInitialRuntimeState(story),
            conditionLog: [],
          },
        ]
      : []
  );

  // Reset player if switching to a different story
  useEffect(() => {
    if (!startNode) {
      setHistory([]);
      return;
    }
    setHistory([
      {
        nodeId: startNode.id,
        stateSnapshot: createInitialRuntimeState(story),
        conditionLog: [],
      },
    ]);
  }, [story.id, startNode?.id]);

  const currentStep = history[history.length - 1] || null;
  const currentNode: StoryNode | null = useMemo(() => {
    if (!currentStep) return null;
    return story.nodes.find((n) => n.id === currentStep.nodeId) || null;
  }, [story.nodes, currentStep]);

  const endingNodes = useMemo(
    () => story.nodes.filter((n) => n.type === 'ending'),
    [story.nodes]
  );

  // Record ending completion automatically
  useEffect(() => {
    if (
      currentNode &&
      currentNode.type === 'ending' &&
      !story.completedEndingIds.includes(currentNode.id)
    ) {
      onUpdateStory({
        ...story,
        completedEndingIds: [...story.completedEndingIds, currentNode.id],
      });
    }
  }, [currentNode, story, onUpdateStory]);

  const handleRestart = () => {
    if (!startNode) return;
    setHistory([
      {
        nodeId: startNode.id,
        stateSnapshot: createInitialRuntimeState(story),
        conditionLog: [],
