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
            }`}
          >
            Text: {fontSize === 'normal' ? 'Standard' : 'Large'}
          </button>
          <button
            type="button"
            onClick={() => setReaderTheme((t) => (t === 'midnight' ? 'cream' : 'midnight'))}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              isCream
                ? 'border-[#CBBDA9] bg-[#1B1424] text-[#F3ECE1]'
                : 'border-[#352A4B] bg-[#F5EFE6] text-[#1B1424]'
            }`}
          >
            {isCream ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            {isCream ? 'Midnight Mode' : 'Cream Paper'}
          </button>
          <button
            type="button"
            onClick={() => setShowTracker((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              isCream
                ? 'border-[#CBBDA9] bg-[#F8F3EC] text-[#1B1424]'
                : 'border-[#352A4B] bg-[#1B1426] text-[#F3ECE1]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Path Log
          </button>
        </div>
      </div>

      {/* Player Layout */}
      <div className="mx-auto max-w-[1200px] px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Reading Surface */}
        <article className={`${showTracker ? 'lg:col-span-8' : 'lg:col-span-12'} mx-auto w-full max-w-[68ch]`}>
          {currentNode ? (
            <div className="space-y-8">
              <header className="space-y-2 pb-5 border-b border-current/15">
                <div className={`text-xs font-medium ${isCream ? 'text-[#8F2D49]' : 'text-[#E07A91]'}`}>
                  {story.title}
                  {activeChapter ? ` · ${activeChapter.title}` : ''}
                  {activeLocation ? ` · ${activeLocation.name}` : ''}
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
                  {currentNode.title}
                </h1>
              </header>

              <div
                className={`story-prose ${
                  fontSize === 'large' ? 'text-lg leading-relaxed' : 'text-base leading-relaxed'
                }`}
                dangerouslySetInnerHTML={{ __html: currentNode.content }}
              />

              {/* Choices or Ending Summary */}
              {currentNode.type === 'ending' ? (
                <div
                  className={`rounded-xl border p-6 space-y-4 ${
                    isCream
                      ? 'border-[#D1C4B2] bg-[#EBE1D2]'
                      : 'border-[#4D2A4A] bg-[#191224]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Award className={`w-4 h-4 ${isCream ? 'text-[#8F2D49]' : 'text-[#E07A91]'}`} />
                    <span className="capitalize">
                      {currentNode.endingTone || 'Story'} Ending Reached
                    </span>
                  </div>
                  <p className="text-xs opacity-80">
                    You have discovered {story.completedEndingIds.length} of {endingNodes.length}{' '}
                    endings in this chronicle.
                  </p>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#C94A67] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Play Again for Another Ending
                  </button>
                </div>
              ) : availableChoices.length > 0 ? (
                <div className="space-y-3 pt-4">
                  <p className="text-xs font-semibold opacity-70">Make your choice</p>
                  {availableChoices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => handleChoose(ch)}
                      className={`w-full flex items-center justify-between gap-4 rounded-xl border px-5 py-4 text-left text-sm font-medium transition-colors cursor-pointer ${
                        isCream
                          ? 'border-[#CFC1AE] bg-white/80 hover:border-[#B83B5E] hover:bg-white text-[#1B1424]'
                          : 'border-[#3B2E52] bg-[#161120] hover:border-[#D65A76] hover:bg-[#221A33] text-[#F3ECE1]'
                      }`}
                    >
                      <span>{ch.label}</span>
                      <ArrowRight className={`w-4 h-4 shrink-0 ${isCream ? 'text-[#B83B5E]' : 'text-[#E07A91]'}`} />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-[#7F2E3E] bg-[#26121A] p-5 text-xs text-[#FECDD3] space-y-3">
                  <p>
                    This scene has no valid outgoing choices yet. Open the Branching Canvas to link it to the next scene or an ending.
                  </p>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Return to Start
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-sm opacity-75">No Start node found in this story.</div>
          )}
        </article>

        {/* Live State, Path History & Endings Discovered Tracker */}
        {showTracker && currentStep && (
          <aside className="lg:col-span-4 space-y-5">
            <div
              className={`rounded-xl border p-5 space-y-4 ${
                isCream
                  ? 'border-[#DFD4C4] bg-[#ECE3D5]'
                  : 'border-[#2C233E] bg-[#161120]'
              }`}
            >
              <h2 className="text-xs font-semibold opacity-80">Story State Variables</h2>
              {story.variables.length === 0 ? (
                <p className="text-xs opacity-65">No state variables defined.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {story.variables.map((v) => (
                    <div key={v.id} className="flex items-center justify-between">
                      <span className="font-mono-tabular opacity-80">{v.name}</span>
                      <span className="font-mono-tabular font-semibold">
                        {String(currentStep.stateSnapshot[v.name])}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div
              className={`rounded-xl border p-5 space-y-3 ${
                isCream
                  ? 'border-[#DFD4C4] bg-[#ECE3D5]'
                  : 'border-[#2C233E] bg-[#161120]'
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold opacity-80">Completed Endings</h2>
                <span className="font-mono-tabular text-xs">
                  {story.completedEndingIds.length}/{endingNodes.length}
                </span>
              </div>
              <div className="space-y-2">
                {endingNodes.map((end) => {
                  const unlocked = story.completedEndingIds.includes(end.id);
                  return (
                    <div
                      key={end.id}
                      className={`text-xs flex items-center justify-between gap-2 ${
                        unlocked ? 'font-medium' : 'opacity-50'
                      }`}
                    >
                      <span className="truncate">{end.title}</span>
                      <span className="shrink-0">{unlocked ? 'Unlocked' : 'Locked'}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className={`rounded-xl border p-5 space-y-3 ${
                isCream
                  ? 'border-[#DFD4C4] bg-[#ECE3D5]'
                  : 'border-[#2C233E] bg-[#161120]'
              }`}
            >
              <h2 className="text-xs font-semibold opacity-80">
                Path Taken ({history.length} steps)
              </h2>
              <ol className="space-y-2 text-xs">
                {history.map((step, i) => {
                  const n = story.nodes.find((x) => x.id === step.nodeId);
                  return (
                    <li key={`${step.nodeId}-${i}`} className="space-y-0.5">
                      <div className="font-medium">
                        {i + 1}. {n?.title || 'Scene'}
                      </div>
                      {step.choiceTakenLabel && (
                        <div className="opacity-70 pl-3">↳ {step.choiceTakenLabel}</div>
                      )}
                      {step.conditionLog.map((cl, ci) => (
                        <div key={ci} className="opacity-70 pl-3 font-mono-tabular text-[11px]">
                          [{cl.nodeTitle}: {cl.outcome ? 'True' : 'False'}]
                        </div>
                      ))}
                    </li>
                  );
                })}
              </ol>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
