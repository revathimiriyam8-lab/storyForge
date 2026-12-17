import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Connection,
  Controls,
  Edge,
  Handle,
  MarkerType,
  MiniMap,
  Node,
  NodeProps,
  OnNodeDrag,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  GitBranch,
  Plus,
  Redo2,
  Trash2,
  Undo2,
  Variable,
} from 'lucide-react';
import {
  ConditionOperator,
  EndingTone,
  StateEffect,
  Story,
  StoryChoice,
  StoryNode,
  StoryNodeType,
  StoryVariable,
} from '../types/story';
import { validateStoryGraph } from '../engine/branchingEngine';

interface BranchingCanvasViewProps {
  story: Story;
  selectedNodeId: string | null;
  onSelectNodeId: (id: string | null) => void;
  onUpdateStory: (story: Story) => void;
  onOpenInEditor: (nodeId: string) => void;
}

interface FlowNodeData extends Record<string, unknown> {
  storyNode: StoryNode;
  isUnreachable: boolean;
  isDeadEnd: boolean;
  isSelected: boolean;
}

const NODE_TYPE_LABELS: Record<StoryNodeType, string> = {
  start: 'Start',
  scene: 'Scene',
  choice: 'Decision',
  condition: 'Condition',
  ending: 'Ending',
};

const StoryFlowNode: React.FC<NodeProps<Node<FlowNodeData>>> = ({ data }) => {
  const { storyNode, isUnreachable, isDeadEnd, isSelected } = data;

  const borderStyle = isSelected
    ? 'border-[#E16F89] shadow-[0_0_0_2px_rgba(214,90,118,0.35)]'
    : isUnreachable
    ? 'border-[#D97706]'
    : isDeadEnd
    ? 'border-[#DC2626]'
    : storyNode.type === 'start'
    ? 'border-[#8D4B7D]'
    : storyNode.type === 'ending'
    ? 'border-[#A24965]'
    : 'border-[#3B2E52]';

  const headerTone =
    storyNode.type === 'start'
      ? 'bg-[#3B204A] text-[#F3ECE1]'
      : storyNode.type === 'ending'
      ? 'bg-[#461E31] text-[#F3ECE1]'
      : storyNode.type === 'condition'
      ? 'bg-[#2C2047] text-[#E8DDF2]'
      : 'bg-[#1F172E] text-[#D6C9DF]';

  return (
    <div
      className={`w-[240px] rounded-xl border bg-[#161120] text-[#F3ECE1] transition-colors ${borderStyle}`}
    >
      {storyNode.type !== 'start' && (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-3 !w-3 !border-2 !border-[#0E0B14] !bg-[#E07A91]"
        />
      )}

      <div className={`flex items-center justify-between px-3.5 py-2 rounded-t-[11px] border-b border-[#2C233E] ${headerTone}`}>
        <span className="text-[11px] font-semibold tracking-wide">
          {NODE_TYPE_LABELS[storyNode.type]}
        </span>
        {isUnreachable && (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#FBBF24]">
            <AlertTriangle className="w-3 h-3" />
            Unreachable
          </span>
        )}
        {!isUnreachable && isDeadEnd && (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#FCA5A5]">
            <AlertCircle className="w-3 h-3" />
            Dead End
          </span>
        )}
      </div>

      <div className="p-3.5 space-y-2">
        <div className="font-display text-sm font-semibold text-[#F3ECE1] leading-snug line-clamp-2">
          {storyNode.title}
        </div>

        {storyNode.type === 'condition' && storyNode.conditionRule ? (
          <div className="rounded-md bg-[#0E0B14] border border-[#2C233E] px-2.5 py-1.5 font-mono-tabular text-[11px] text-[#D6C9DF]">
            if {storyNode.conditionRule.variable || '?'} {storyNode.conditionRule.operator}{' '}
            {String(storyNode.conditionRule.value)}
          </div>
        ) : storyNode.type === 'ending' ? (
          <div className="text-[11px] text-[#B8AEBF] capitalize">
            Tone: {storyNode.endingTone || 'mystery'}
          </div>
        ) : (
          <div className="text-[11px] text-[#A89BB5]">
            {storyNode.choices.length === 0
              ? 'No outgoing choices'
              : `${storyNode.choices.length} outgoing ${storyNode.choices.length === 1 ? 'path' : 'paths'}`}
          </div>
        )}
      </div>

      {storyNode.type === 'condition' ? (
        <>
          <Handle
            id="true"
            type="source"
            position={Position.Right}
            style={{ top: '38%' }}
            className="!h-3 !w-3 !border-2 !border-[#0E0B14] !bg-[#4ADE80]"
          />
          <Handle
            id="false"
            type="source"
            position={Position.Right}
            style={{ top: '72%' }}
            className="!h-3 !w-3 !border-2 !border-[#0E0B14] !bg-[#F87171]"
          />
        </>
      ) : (
        storyNode.type !== 'ending' && (
          <Handle
            type="source"
            position={Position.Right}
            className="!h-3 !w-3 !border-2 !border-[#0E0B14] !bg-[#E07A91]"
          />
        )
      )}
    </div>
  );
};

const nodeTypes = {
  storyNode: StoryFlowNode,
};

interface HistorySnapshot {
  nodes: StoryNode[];
  variables: StoryVariable[];
}

const CanvasInner: React.FC<BranchingCanvasViewProps> = ({
  story,
  selectedNodeId,
  onSelectNodeId,
  onUpdateStory,
  onOpenInEditor,
}) => {
  const { setCenter, fitView } = useReactFlow();
  const [rightTab, setRightTab] = useState<'inspector' | 'validation' | 'variables'>('inspector');
  const [undoStack, setUndoStack] = useState<HistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);

  // Reset undo/redo when switching stories
  const prevStoryIdRef = useRef(story.id);
  useEffect(() => {
    if (prevStoryIdRef.current !== story.id) {
      prevStoryIdRef.current = story.id;
      setUndoStack([]);
      setRedoStack([]);
    }
  }, [story.id]);

  const commitMutation = useCallback(
    (nextNodes: StoryNode[], nextVariables: StoryVariable[] = story.variables) => {
      const snap: HistorySnapshot = {
        nodes: JSON.parse(JSON.stringify(story.nodes)),
        variables: JSON.parse(JSON.stringify(story.variables)),
      };
      setUndoStack((prev) => [...prev.slice(-24), snap]);
      setRedoStack([]);
      onUpdateStory({
        ...story,
        nodes: nextNodes,
        variables: nextVariables,
      });
    },
    [story, onUpdateStory]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    const currentSnap: HistorySnapshot = {
      nodes: JSON.parse(JSON.stringify(story.nodes)),
      variables: JSON.parse(JSON.stringify(story.variables)),
    };
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, currentSnap]);
    onUpdateStory({
      ...story,
      nodes: prev.nodes,
      variables: prev.variables,
    });
  }, [undoStack, story, onUpdateStory]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    const currentSnap: HistorySnapshot = {
      nodes: JSON.parse(JSON.stringify(story.nodes)),
      variables: JSON.parse(JSON.stringify(story.variables)),
    };
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, currentSnap]);
    onUpdateStory({
      ...story,
      nodes: next.nodes,
      variables: next.variables,
    });
  }, [redoStack, story, onUpdateStory]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const validation = useMemo(() => validateStoryGraph(story), [story]);
  const unreachableSet = useMemo(
    () => new Set(validation.unreachableNodeIds),
    [validation.unreachableNodeIds]
  );
  const deadEndSet = useMemo(
    () => new Set(validation.deadEndNodeIds),
    [validation.deadEndNodeIds]
  );

  const flowNodes: Node<FlowNodeData>[] = useMemo(() => {
    return story.nodes.map((n) => ({
      id: n.id,
      type: 'storyNode',
      position: n.position || { x: 100, y: 100 },
      data: {
        storyNode: n,
        isUnreachable: unreachableSet.has(n.id),
        isDeadEnd: deadEndSet.has(n.id),
        isSelected: n.id === selectedNodeId,
      },
    }));
  }, [story.nodes, unreachableSet, deadEndSet, selectedNodeId]);

  const flowEdges: Edge[] = useMemo(() => {
    const edges: Edge[] = [];
    for (const node of story.nodes) {
      if (node.type === 'condition' && node.conditionRule) {
        if (node.conditionRule.trueTargetId) {
          edges.push({
            id: `e_${node.id}_true_${node.conditionRule.trueTargetId}`,
            source: node.id,
            sourceHandle: 'true',
            target: node.conditionRule.trueTargetId,
            label: 'True',
            selectable: true,
            focusable: true,
            style: { stroke: '#4ADE80' },
            labelStyle: { fill: '#D1FAE5', fontSize: 11 },
            labelBgStyle: { fill: '#161120', fillOpacity: 0.9 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#4ADE80' },
            data: { branch: 'true' },
          });
        }
        if (node.conditionRule.falseTargetId) {
          edges.push({
            id: `e_${node.id}_false_${node.conditionRule.falseTargetId}`,
            source: node.id,
            sourceHandle: 'false',
            target: node.conditionRule.falseTargetId,
            label: 'False',
            selectable: true,
            focusable: true,
            style: { stroke: '#F87171' },
            labelStyle: { fill: '#FEE2E2', fontSize: 11 },
            labelBgStyle: { fill: '#161120', fillOpacity: 0.9 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#F87171' },
            data: { branch: 'false' },
          });
        }
      } else if (node.type !== 'ending') {
        node.choices.forEach((ch, idx) => {
          if (!ch.targetNodeId) return;
          edges.push({
            id: `e_${node.id}_${ch.id}_${idx}`,
            source: node.id,
            target: ch.targetNodeId,
            label: ch.label.length > 26 ? `${ch.label.slice(0, 26)}…` : ch.label,
            selectable: true,
            focusable: true,
            style: { stroke: ch.condition ? '#E07A91' : '#9B72B0' },
            labelStyle: { fill: '#F3ECE1', fontSize: 11 },
            labelBgStyle: { fill: '#161120', fillOpacity: 0.92 },
            markerEnd: { type: MarkerType.ArrowClosed, color: ch.condition ? '#E07A91' : '#9B72B0' },
            data: { choiceId: ch.id },
          });
        });
      }
    }
    return edges;
  }, [story.nodes]);

  const handleNodeDragStop: OnNodeDrag<Node<FlowNodeData>> = useCallback(
    (_event, draggedNode) => {
      const nextNodes = story.nodes.map((n) =>
        n.id === draggedNode.id
          ? { ...n, position: { x: Math.round(draggedNode.position.x), y: Math.round(draggedNode.position.y) } }
          : n
      );
      commitMutation(nextNodes);
    },
    [story.nodes, commitMutation]
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) return;
      const sourceNode = story.nodes.find((n) => n.id === connection.source);
      if (!sourceNode || sourceNode.type === 'ending') return;

      const nextNodes = story.nodes.map((n) => {
        if (n.id !== sourceNode.id) return n;
        if (n.type === 'condition') {
          const rule = n.conditionRule || {
            variable: story.variables[0]?.name || '',
            operator: 'eq' as ConditionOperator,
            value: true,
            trueTargetId: '',
            falseTargetId: '',
          };
          if (connection.sourceHandle === 'false') {
            return { ...n, conditionRule: { ...rule, falseTargetId: connection.target! } };
          }
          return { ...n, conditionRule: { ...rule, trueTargetId: connection.target! } };
        }
        // Check if there is an unlinked choice first
        const unlinkedIdx = n.choices.findIndex((c) => !c.targetNodeId);
        if (unlinkedIdx >= 0) {
          const updatedChoices = n.choices.map((c, idx) =>
            idx === unlinkedIdx ? { ...c, targetNodeId: connection.target! } : c
          );
          return { ...n, choices: updatedChoices };
        }
        const targetTitle = story.nodes.find((t) => t.id === connection.target)?.title || 'Next Scene';
        const newChoice: StoryChoice = {
          id: `choice_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          label: `Continue to ${targetTitle}`,
          targetNodeId: connection.target!,
        };
        return { ...n, choices: [...n.choices, newChoice] };
      });

      commitMutation(nextNodes);
    },
    [story.nodes, story.variables, commitMutation]
  );

  const handleEdgeClick = useCallback(
    (_event: React.MouseEvent, edge: Edge) => {
      onSelectNodeId(edge.source);
      setRightTab('inspector');
    },
    [onSelectNodeId]
  );

  const handleEdgesDelete = useCallback(
    (deletedEdges: Edge[]) => {
      if (deletedEdges.length === 0) return;
