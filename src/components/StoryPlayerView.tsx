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
      },
    ]);
  };

  const handleStepBack = () => {
    if (history.length <= 1) return;
    setHistory((prev) => prev.slice(0, -1));
  };

  const handleChoose = (choice: StoryChoice) => {
    if (!currentStep || !choice.targetNodeId) return;
    const nextState = applyEffects(choice.effects, currentStep.stateSnapshot);
    const { resolvedNode, traversedConditions } = resolveConditionChain(
      story,
      choice.targetNodeId,
      nextState
    );
    if (!resolvedNode) return;

    setHistory((prev) => [
      ...prev,
      {
        nodeId: resolvedNode.id,
        stateSnapshot: nextState,
        choiceTakenLabel: choice.label,
        conditionLog: traversedConditions,
      },
    ]);
  };

  const availableChoices = useMemo(() => {
    if (!currentNode || !currentStep) return [];
    return currentNode.choices.filter((ch) => {
      if (!ch.targetNodeId) return false;
      if (ch.condition && ch.condition.variable) {
        return evaluateCondition(ch.condition, currentStep.stateSnapshot);
      }
      return true;
    });
  }, [currentNode, currentStep]);

  const activeChapter = story.chapters.find((c) => c.id === currentNode?.chapterId);
  const activeLocation = world?.locations.find((l) => l.id === currentNode?.locationId);

  const isCream = readerTheme === 'cream';

  return (
    <div
      className={`min-h-full transition-colors ${
        isCream ? 'bg-[#F5EFE6] text-[#1B1424]' : 'bg-[#0E0B14] text-[#F3ECE1]'
      }`}
    >
      {/* Reader Mode Top Controls */}
      <div
        className={`border-b px-6 py-3 flex flex-wrap items-center justify-between gap-4 ${
          isCream ? 'border-[#DFD4C4] bg-[#ECE3D5]' : 'border-[#2C233E] bg-[#130F1C]'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitToEditor}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              isCream
                ? 'border-[#CBBDA9] bg-[#F8F3EC] text-[#1B1424] hover:bg-white'
                : 'border-[#352A4B] bg-[#1B1426] text-[#F3ECE1] hover:border-[#D65A76]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Back to Editor
          </button>

          <button
            type="button"
            onClick={handleStepBack}
            disabled={history.length <= 1}
            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-40 cursor-pointer ${
              isCream
                ? 'border-[#CBBDA9] bg-[#F8F3EC] text-[#1B1424]'
                : 'border-[#352A4B] bg-[#1B1426] text-[#F3ECE1]'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Undo Choice
          </button>

          <button
            type="button"
            onClick={handleRestart}
            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              isCream
                ? 'border-[#CBBDA9] bg-[#F8F3EC] text-[#1B1424]'
                : 'border-[#352A4B] bg-[#1B1426] text-[#F3ECE1]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFontSize((f) => (f === 'normal' ? 'large' : 'normal'))}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              isCream
                ? 'border-[#CBBDA9] bg-[#F8F3EC] text-[#1B1424]'
                : 'border-[#352A4B] bg-[#1B1426] text-[#F3ECE1]'
