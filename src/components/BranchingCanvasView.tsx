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
      const nextNodes = story.nodes.map((node) => {
        const matching = deletedEdges.filter((e) => e.source === node.id);
        if (matching.length === 0) return node;

        if (node.type === 'condition' && node.conditionRule) {
          let updatedRule = { ...node.conditionRule };
          for (const edge of matching) {
            if (edge.sourceHandle === 'true' || edge.data?.branch === 'true') {
              updatedRule = { ...updatedRule, trueTargetId: '' };
            }
            if (edge.sourceHandle === 'false' || edge.data?.branch === 'false') {
              updatedRule = { ...updatedRule, falseTargetId: '' };
            }
          }
          return { ...node, conditionRule: updatedRule };
        }

        const deletedChoiceIds = new Set(
          matching.map((e) => e.data?.choiceId).filter((id): id is string => typeof id === 'string')
        );
        return {
          ...node,
          choices: node.choices.map((ch) =>
            deletedChoiceIds.has(ch.id) || matching.some((e) => e.target === ch.targetNodeId && deletedChoiceIds.size === 0)
              ? { ...ch, targetNodeId: '' }
              : ch
          ),
        };
      });
      commitMutation(nextNodes);
    },
    [story.nodes, commitMutation]
  );

  const handleAddNode = (type: StoryNodeType) => {
    const defaultChapterId = story.chapters[0]?.id || '';
    const offset = story.nodes.length;
    const basePos = {
      x: 160 + (offset % 4) * 280,
      y: 120 + Math.floor(offset / 4) * 190,
    };

    const newNode: StoryNode = {
      id: `node_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type,
      title:
        type === 'start'
          ? 'New Start Point'
          : type === 'condition'
          ? 'Condition Check'
          : type === 'ending'
          ? 'New Ending'
          : type === 'choice'
          ? 'Decision Crossroads'
          : `Scene ${offset + 1}`,
      chapterId: defaultChapterId,
      sceneDescription: '',
      notes: '',
      characterIds: [],
      position: basePos,
      content:
        type === 'ending'
          ? '<p>Conclude this narrative branch.</p>'
          : type === 'condition'
          ? '<p>Evaluating branch state...</p>'
          : '<p>Describe what happens in this node...</p>',
      choices: [],
      conditionRule:
        type === 'condition'
          ? {
              variable: story.variables[0]?.name || '',
              operator: 'eq',
              value: story.variables[0]?.initialValue ?? true,
              trueTargetId: '',
              falseTargetId: '',
            }
          : undefined,
      endingTone: type === 'ending' ? 'mystery' : undefined,
    };

    commitMutation([...story.nodes, newNode]);
    onSelectNodeId(newNode.id);
    setRightTab('inspector');
  };

  const activeNode = useMemo(
    () => story.nodes.find((n) => n.id === selectedNodeId) || null,
    [story.nodes, selectedNodeId]
  );

  const updateActiveNode = (patch: Partial<StoryNode>) => {
    if (!activeNode) return;
    const nextNodes = story.nodes.map((n) =>
      n.id === activeNode.id ? { ...n, ...patch } : n
    );
    commitMutation(nextNodes);
  };

  const handleDeleteSelectedNode = () => {
    if (!activeNode || story.nodes.length <= 1) return;
    const remaining = story.nodes
      .filter((n) => n.id !== activeNode.id)
      .map((n) => ({
        ...n,
        choices: n.choices.filter((c) => c.targetNodeId !== activeNode.id),
        conditionRule: n.conditionRule
          ? {
              ...n.conditionRule,
              trueTargetId: n.conditionRule.trueTargetId === activeNode.id ? '' : n.conditionRule.trueTargetId,
              falseTargetId: n.conditionRule.falseTargetId === activeNode.id ? '' : n.conditionRule.falseTargetId,
            }
          : undefined,
      }));
    commitMutation(remaining);
    onSelectNodeId(remaining[0]?.id || null);
  };

  const focusNode = (nodeId: string) => {
    const target = story.nodes.find((n) => n.id === nodeId);
    if (!target) return;
    onSelectNodeId(nodeId);
    setCenter(target.position.x + 120, target.position.y + 60, { zoom: 1, duration: 300 });
  };

  // Variable Manager State
  const [newVarName, setNewVarName] = useState('');
  const [newVarType, setNewVarType] = useState<'boolean' | 'number' | 'string'>('boolean');
  const [newVarInitial, setNewVarInitial] = useState('false');
  const [varError, setVarError] = useState('');

  const handleAddVariable = (e: React.FormEvent) => {
    e.preventDefault();
    setVarError('');
    const cleanName = newVarName.trim().replace(/\s+/g, '');
    if (!cleanName) {
      setVarError('Enter a variable identifier (letters/numbers, no spaces).');
      return;
    }
    if (story.variables.some((v) => v.name.toLowerCase() === cleanName.toLowerCase())) {
      setVarError(`Variable "${cleanName}" already exists.`);
      return;
    }
    const parsedInitial =
      newVarType === 'boolean'
        ? newVarInitial === 'true'
        : newVarType === 'number'
        ? Number(newVarInitial) || 0
        : newVarInitial;
    const nextVar: StoryVariable = {
      id: `var_${Date.now()}`,
      name: cleanName,
      type: newVarType,
      initialValue: parsedInitial,
      description: '',
    };
    commitMutation(story.nodes, [...story.variables, nextVar]);
    setNewVarName('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 h-full min-h-0">
      {/* Main Interactive Flow Canvas */}
      <div className="lg:col-span-8 flex flex-col h-[500px] lg:h-full min-h-[440px] relative bg-[#0B0910]">
        {/* Canvas Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2C233E] bg-[#14101D] px-4 py-2.5 z-10">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { type: 'scene', label: 'Scene' },
                { type: 'choice', label: 'Choice' },
                { type: 'condition', label: 'Condition' },
                { type: 'ending', label: 'Ending' },
                { type: 'start', label: 'Start' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.type}
                type="button"
                onClick={() => handleAddNode(btn.type)}
                className="inline-flex items-center gap-1 rounded-md border border-[#352A4B] bg-[#1C1529] px-2.5 py-1.5 text-xs font-medium text-[#F3ECE1] hover:border-[#D65A76] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#E07A91]" />
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="inline-flex items-center gap-1 rounded-md border border-[#352A4B] bg-[#1C1529] px-2.5 py-1.5 text-xs text-[#F3ECE1] disabled:opacity-40 hover:border-[#D65A76] cursor-pointer"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="inline-flex items-center gap-1 rounded-md border border-[#352A4B] bg-[#1C1529] px-2.5 py-1.5 text-xs text-[#F3ECE1] disabled:opacity-40 hover:border-[#D65A76] cursor-pointer"
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
              Redo
            </button>
            <button
              type="button"
              onClick={() => fitView({ padding: 0.2 })}
              className="rounded-md border border-[#352A4B] bg-[#1C1529] px-2.5 py-1.5 text-xs text-[#B8AEBF] hover:text-[#F3ECE1] cursor-pointer"
            >
              Fit View
            </button>
          </div>
        </div>

        {/* Graph Summary Banner */}
        <div className="flex items-center justify-between gap-4 border-b border-[#241C34] bg-[#110D19] px-4 py-1.5 text-xs">
          <div className="flex items-center gap-2">
            {validation.isValid ? (
              <span className="inline-flex items-center gap-1.5 text-[#6EE7B7]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                All branches valid · {validation.reachableEndingIds.length}/{validation.endingNodeIds.length} endings reachable
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setRightTab('validation')}
                className="inline-flex items-center gap-1.5 text-[#FBBF24] hover:underline cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                {validation.issues.length} graph {validation.issues.length === 1 ? 'issue' : 'issues'} detected — review validation
              </button>
            )}
          </div>
          <span className="text-[#9E92A8] font-mono-tabular">
            Est. {validation.totalPathsEstimate} complete paths{validation.hasCycle ? ' · Loop present' : ''}
          </span>
        </div>

        <div className="flex-1 min-h-0">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={nodeTypes}
            onNodeClick={(_e, node) => {
              onSelectNodeId(node.id);
              setRightTab('inspector');
            }}
            onEdgeClick={handleEdgeClick}
            onEdgesDelete={handleEdgesDelete}
            onNodeDragStop={handleNodeDragStop}
            onConnect={handleConnect}
            fitView
            fitViewOptions={{ padding: 0.25 }}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#2D2440" />
            <Controls />
            <MiniMap
              nodeColor={(n) => {
                const d = n.data as FlowNodeData | undefined;
                if (d?.isUnreachable) return '#D97706';
                if (d?.storyNode.type === 'start') return '#8D4B7D';
                if (d?.storyNode.type === 'ending') return '#C94A67';
                return '#3B2E52';
              }}
              maskColor="rgba(14, 11, 20, 0.72)"
            />
          </ReactFlow>
        </div>
      </div>

      {/* Right Panel: Inspector, Validation & Story Variables */}
      <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#2C233E] bg-[#130F1C] flex flex-col min-h-0">
        <div className="grid grid-cols-3 border-b border-[#2C233E] bg-[#161120] p-1 gap-1">
          <button
            type="button"
            onClick={() => setRightTab('inspector')}
            className={`rounded-md py-1.5 text-xs font-medium cursor-pointer ${
              rightTab === 'inspector' ? 'bg-[#3B204A] text-[#F3ECE1]' : 'text-[#A89BB5] hover:text-[#F3ECE1]'
            }`}
          >
            Node Setup
          </button>
          <button
            type="button"
            onClick={() => setRightTab('validation')}
            className={`rounded-md py-1.5 text-xs font-medium cursor-pointer ${
              rightTab === 'validation' ? 'bg-[#3B204A] text-[#F3ECE1]' : 'text-[#A89BB5] hover:text-[#F3ECE1]'
            }`}
          >
            Validation ({validation.issues.length})
          </button>
          <button
            type="button"
            onClick={() => setRightTab('variables')}
            className={`rounded-md py-1.5 text-xs font-medium cursor-pointer ${
              rightTab === 'variables' ? 'bg-[#3B204A] text-[#F3ECE1]' : 'text-[#A89BB5] hover:text-[#F3ECE1]'
            }`}
          >
            Variables ({story.variables.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {rightTab === 'inspector' && (
            activeNode ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#E07A91]">
                    Selected {NODE_TYPE_LABELS[activeNode.type]} Node
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenInEditor(activeNode.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#352A4B] bg-[#1C1529] px-2.5 py-1 text-xs font-medium text-[#F3ECE1] hover:border-[#D65A76] cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Edit Prose
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#B8AEBF] mb-1">Node Title</label>
                    <input
                      type="text"
                      value={activeNode.title}
                      onChange={(e) => updateActiveNode({ title: e.target.value })}
                      className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-1.5 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#B8AEBF] mb-1">Node Type</label>
                    <select
                      value={activeNode.type}
                      onChange={(e) => {
                        const nextType = e.target.value as StoryNodeType;
                        updateActiveNode({
                          type: nextType,
                          conditionRule:
                            nextType === 'condition' && !activeNode.conditionRule
                              ? {
                                  variable: story.variables[0]?.name || '',
                                  operator: 'eq',
                                  value: true,
                                  trueTargetId: '',
                                  falseTargetId: '',
                                }
                              : activeNode.conditionRule,
                          endingTone: nextType === 'ending' ? activeNode.endingTone || 'mystery' : activeNode.endingTone,
                        });
                      }}
                      className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-1.5 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                    >
                      <option value="start">Start</option>
                      <option value="scene">Scene</option>
                      <option value="choice">Choice / Decision</option>
                      <option value="condition">Condition Gate</option>
                      <option value="ending">Ending</option>
                    </select>
                  </div>
                </div>

                {activeNode.type === 'ending' && (
                  <div>
                    <label className="block text-xs text-[#B8AEBF] mb-1">Ending Classification</label>
                    <select
                      value={activeNode.endingTone || 'mystery'}
                      onChange={(e) => updateActiveNode({ endingTone: e.target.value as EndingTone })}
                      className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-1.5 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                    >
                      <option value="triumph">Triumph</option>
                      <option value="bittersweet">Bittersweet</option>
                      <option value="mystery">Mystery</option>
                      <option value="tragedy">Tragedy</option>
                    </select>
                  </div>
                )}

                {activeNode.type === 'condition' && (
                  <div className="rounded-lg border border-[#2C233E] bg-[#0E0B14] p-4 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E07A91]">
                      <GitBranch className="w-3.5 h-3.5" />
                      Conditional Branch Rule
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] text-[#9E92A8] mb-1">Variable</label>
                        <select
                          value={activeNode.conditionRule?.variable || ''}
                          onChange={(e) =>
                            updateActiveNode({
                              conditionRule: {
                                ...(activeNode.conditionRule || {
                                  operator: 'eq',
                                  value: true,
                                  trueTargetId: '',
                                  falseTargetId: '',
                                }),
                                variable: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded border border-[#352A4B] bg-[#161120] px-2 py-1.5 text-xs text-[#F3ECE1]"
                        >
                          <option value="">Select...</option>
                          {story.variables.map((v) => (
                            <option key={v.id} value={v.name}>
                              {v.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#9E92A8] mb-1">Operator</label>
                        <select
                          value={activeNode.conditionRule?.operator || 'eq'}
                          onChange={(e) =>
                            updateActiveNode({
                              conditionRule: {
                                ...(activeNode.conditionRule || {
                                  variable: '',
                                  value: true,
                                  trueTargetId: '',
                                  falseTargetId: '',
                                }),
                                operator: e.target.value as ConditionOperator,
                              },
                            })
                          }
                          className="w-full rounded border border-[#352A4B] bg-[#161120] px-2 py-1.5 text-xs text-[#F3ECE1]"
                        >
                          <option value="eq">==</option>
                          <option value="neq">!=</option>
                          <option value="gt">&gt;</option>
                          <option value="gte">&gt;=</option>
                          <option value="lt">&lt;</option>
                          <option value="lte">&lt;=</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#9E92A8] mb-1">Value</label>
                        <input
                          type="text"
                          value={String(activeNode.conditionRule?.value ?? '')}
                          onChange={(e) =>
                            updateActiveNode({
                              conditionRule: {
                                ...(activeNode.conditionRule || {
                                  variable: '',
                                  operator: 'eq',
                                  trueTargetId: '',
                                  falseTargetId: '',
                                }),
                                value:
                                  e.target.value === 'true'
                                    ? true
                                    : e.target.value === 'false'
                                    ? false
                                    : !isNaN(Number(e.target.value)) && e.target.value.trim() !== ''
                                    ? Number(e.target.value)
                                    : e.target.value,
                              },
                            })
                          }
                          className="w-full rounded border border-[#352A4B] bg-[#161120] px-2 py-1.5 text-xs text-[#F3ECE1]"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#241C34]">
                      <div>
                        <label className="block text-[11px] text-[#6EE7B7] mb-1">
                          If True → Destination
                        </label>
                        <select
                          value={activeNode.conditionRule?.trueTargetId || ''}
                          onChange={(e) =>
                            updateActiveNode({
                              conditionRule: {
                                ...(activeNode.conditionRule || {
                                  variable: '',
                                  operator: 'eq',
                                  value: true,
                                  falseTargetId: '',
                                }),
                                trueTargetId: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded border border-[#352A4B] bg-[#161120] px-2.5 py-1.5 text-xs text-[#F3ECE1]"
                        >
                          <option value="">Select destination...</option>
                          {story.nodes
                            .filter((n) => n.id !== activeNode.id)
                            .map((n) => (
                              <option key={n.id} value={n.id}>
                                {n.title}
                              </option>
                            ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#FCA5A5] mb-1">
                          If False → Destination
                        </label>
                        <select
                          value={activeNode.conditionRule?.falseTargetId || ''}
                          onChange={(e) =>
                            updateActiveNode({
                              conditionRule: {
                                ...(activeNode.conditionRule || {
                                  variable: '',
                                  operator: 'eq',
                                  value: true,
                                  trueTargetId: '',
                                }),
                                falseTargetId: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded border border-[#352A4B] bg-[#161120] px-2.5 py-1.5 text-xs text-[#F3ECE1]"
                        >
                          <option value="">Select destination...</option>
                          {story.nodes
                            .filter((n) => n.id !== activeNode.id)
                            .map((n) => (
                              <option key={n.id} value={n.id}>
                                {n.title}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {activeNode.type !== 'condition' && activeNode.type !== 'ending' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#D6C9DF]">
                        Outgoing Choices ({activeNode.choices.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const newChoice: StoryChoice = {
                            id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                            label: 'New choice...',
                            targetNodeId: '',
                            effects: [],
                          };
                          updateActiveNode({ choices: [...activeNode.choices, newChoice] });
                        }}
                        className="inline-flex items-center gap-1 rounded bg-[#3B204A] px-2.5 py-1 text-xs font-medium text-[#F3ECE1] hover:bg-[#4F2B63] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Add Choice
                      </button>
                    </div>

                    {activeNode.choices.length === 0 ? (
                      <p className="text-xs text-[#9E92A8]">
                        Drag from the right handle onto another node or click Add Choice.
                      </p>
                    ) : (
                      activeNode.choices.map((ch, idx) => (
                        <div
                          key={ch.id}
                          className="rounded-lg border border-[#2C233E] bg-[#0E0B14] p-3 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono-tabular text-[#9E92A8]">
                              Choice {idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                updateActiveNode({
                                  choices: activeNode.choices.filter((c) => c.id !== ch.id),
                                });
                              }}
                              className="text-[#9E92A8] hover:text-[#FCA5A5] cursor-pointer"
                              aria-label="Remove choice"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <input
                            type="text"
                            value={ch.label}
                            onChange={(e) => {
                              const next = activeNode.choices.map((c) =>
                                c.id === ch.id ? { ...c, label: e.target.value } : c
                              );
                              updateActiveNode({ choices: next });
                            }}
                            placeholder="Choice button text..."
                            className="w-full rounded border border-[#352A4B] bg-[#161120] px-2.5 py-1.5 text-xs text-[#F3ECE1]"
                          />

                          <div>
                            <label className="block text-[11px] text-[#9E92A8] mb-1">
                              Destination Node
                            </label>
                            <select
                              value={ch.targetNodeId}
                              onChange={(e) => {
                                const next = activeNode.choices.map((c) =>
                                  c.id === ch.id ? { ...c, targetNodeId: e.target.value } : c
                                );
                                updateActiveNode({ choices: next });
                              }}
                              className="w-full rounded border border-[#352A4B] bg-[#161120] px-2.5 py-1.5 text-xs text-[#F3ECE1]"
                            >
                              <option value="">Unlinked (Select target...)</option>
                              {story.nodes
                                .filter((n) => n.id !== activeNode.id)
                                .map((n) => (
                                  <option key={n.id} value={n.id}>
                                    {n.title} ({NODE_TYPE_LABELS[n.type]})
                                  </option>
                                ))}
                            </select>
                          </div>

                          {/* Optional Choice Visibility Condition */}
                          {story.variables.length > 0 && (
                            <div className="pt-2 border-t border-[#221A32] space-y-1.5">
                              <div className="flex items-center justify-between text-[11px] text-[#B8AEBF]">
                                <span>Display Condition</span>
                                {ch.condition ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = activeNode.choices.map((c) =>
                                        c.id === ch.id ? { ...c, condition: undefined } : c
                                      );
                                      updateActiveNode({ choices: next });
                                    }}
                                    className="text-[#FCA5A5] hover:underline cursor-pointer"
                                  >
                                    Clear Condition
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const v = story.variables[0];
                                      const next = activeNode.choices.map((c) =>
                                        c.id === ch.id
                                          ? {
                                              ...c,
                                              condition: {
                                                variable: v.name,
                                                operator: 'eq' as ConditionOperator,
                                                value: v.type === 'boolean' ? true : v.initialValue,
                                              },
                                            }
                                          : c
                                      );
                                      updateActiveNode({ choices: next });
                                    }}
                                    className="text-[#E07A91] hover:underline cursor-pointer"
                                  >
                                    + Require Condition
                                  </button>
                                )}
                              </div>
                              {ch.condition && (
                                <div className="grid grid-cols-3 gap-1">
                                  <select
                                    value={ch.condition.variable}
                                    onChange={(e) => {
                                      const next = activeNode.choices.map((c) =>
                                        c.id === ch.id && c.condition
                                          ? { ...c, condition: { ...c.condition, variable: e.target.value } }
                                          : c
                                      );
                                      updateActiveNode({ choices: next });
                                    }}
                                    className="rounded border border-[#352A4B] bg-[#161120] px-1 py-1 text-[11px] text-[#F3ECE1]"
                                  >
                                    {story.variables.map((v) => (
                                      <option key={v.id} value={v.name}>
                                        {v.name}
                                      </option>
                                    ))}
                                  </select>
                                  <select
                                    value={ch.condition.operator}
                                    onChange={(e) => {
                                      const next = activeNode.choices.map((c) =>
                                        c.id === ch.id && c.condition
                                          ? {
                                              ...c,
                                              condition: {
                                                ...c.condition,
                                                operator: e.target.value as ConditionOperator,
                                              },
                                            }
                                          : c
                                      );
                                      updateActiveNode({ choices: next });
                                    }}
                                    className="rounded border border-[#352A4B] bg-[#161120] px-1 py-1 text-[11px] text-[#F3ECE1]"
                                  >
                                    <option value="eq">==</option>
                                    <option value="neq">!=</option>
                                    <option value="gt">&gt;</option>
                                    <option value="gte">&gt;=</option>
                                    <option value="lt">&lt;</option>
                                    <option value="lte">&lt;=</option>
                                  </select>
                                  <input
                                    type="text"
                                    value={String(ch.condition.value)}
                                    onChange={(e) => {
                                      const val =
                                        e.target.value === 'true'
                                          ? true
                                          : e.target.value === 'false'
                                          ? false
                                          : !isNaN(Number(e.target.value)) && e.target.value.trim() !== ''
                                          ? Number(e.target.value)
                                          : e.target.value;
                                      const next = activeNode.choices.map((c) =>
                                        c.id === ch.id && c.condition
                                          ? { ...c, condition: { ...c.condition, value: val } }
                                          : c
                                      );
                                      updateActiveNode({ choices: next });
                                    }}
                                    className="rounded border border-[#352A4B] bg-[#161120] px-1.5 py-1 text-[11px] text-[#F3ECE1]"
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {/* Optional State Effect */}
                          {story.variables.length > 0 && (
                            <div className="pt-2 border-t border-[#221A32] space-y-1.5">
                              <div className="flex items-center justify-between text-[11px] text-[#B8AEBF]">
                                <span>State Effects ({ch.effects?.length || 0})</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const eff: StateEffect = {
                                      id: `eff_${Date.now()}`,
                                      variable: story.variables[0].name,
                                      operation: story.variables[0].type === 'number' ? 'increment' : 'set',
                                      value: story.variables[0].type === 'number' ? 1 : true,
                                    };
                                    const next = activeNode.choices.map((c) =>
                                      c.id === ch.id
                                        ? { ...c, effects: [...(c.effects || []), eff] }
                                        : c
                                    );
                                    updateActiveNode({ choices: next });
                                  }}
                                  className="text-[#E07A91] hover:underline cursor-pointer"
                                >
                                  + Effect
                                </button>
                              </div>
                              {(ch.effects || []).map((eff) => (
                                <div key={eff.id} className="grid grid-cols-4 gap-1 items-center">
                                  <select
                                    value={eff.variable}
                                    onChange={(e) => {
                                      const next = activeNode.choices.map((c) =>
                                        c.id === ch.id
                                          ? {
                                              ...c,
                                              effects: (c.effects || []).map((x) =>
                                                x.id === eff.id ? { ...x, variable: e.target.value } : x
                                              ),
                                            }
                                          : c
                                      );
                                      updateActiveNode({ choices: next });
                                    }}
                                    className="rounded border border-[#352A4B] bg-[#161120] px-1 py-1 text-[11px] text-[#F3ECE1]"
                                  >
                                    {story.variables.map((v) => (
                                      <option key={v.id} value={v.name}>
                                        {v.name}
                                      </option>
                                    ))}
                                  </select>
                                  <select
                                    value={eff.operation}
                                    onChange={(e) => {
                                      const next = activeNode.choices.map((c) =>
                                        c.id === ch.id
                                          ? {
                                              ...c,
                                              effects: (c.effects || []).map((x) =>
                                                x.id === eff.id
                                                  ? { ...x, operation: e.target.value as StateEffect['operation'] }
                                                  : x
                                              ),
                                            }
                                          : c
                                      );
                                      updateActiveNode({ choices: next });
                                    }}
                                    className="rounded border border-[#352A4B] bg-[#161120] px-1 py-1 text-[11px] text-[#F3ECE1]"
                                  >
                                    <option value="set">set</option>
                                    <option value="increment">+ add</option>
                                    <option value="decrement">- sub</option>
                                    <option value="toggle">toggle</option>
                                  </select>
                                  <input
                                    type="text"
                                    value={String(eff.value ?? '')}
                                    onChange={(e) => {
                                      const val =
                                        e.target.value === 'true'
                                          ? true
                                          : e.target.value === 'false'
                                          ? false
                                          : !isNaN(Number(e.target.value)) && e.target.value.trim() !== ''
                                          ? Number(e.target.value)
                                          : e.target.value;
                                      const next = activeNode.choices.map((c) =>
                                        c.id === ch.id
                                          ? {
                                              ...c,
                                              effects: (c.effects || []).map((x) =>
                                                x.id === eff.id ? { ...x, value: val } : x
                                              ),
                                            }
                                          : c
                                      );
                                      updateActiveNode({ choices: next });
                                    }}
                                    className="rounded border border-[#352A4B] bg-[#161120] px-1.5 py-1 text-[11px] text-[#F3ECE1]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = activeNode.choices.map((c) =>
                                        c.id === ch.id
                                          ? {
                                              ...c,
                                              effects: (c.effects || []).filter((x) => x.id !== eff.id),
                                            }
                                          : c
                                      );
                                      updateActiveNode({ choices: next });
                                    }}
                                    className="text-[11px] text-[#9E92A8] hover:text-[#FCA5A5] cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {story.nodes.length > 1 && (
                  <div className="pt-4 border-t border-[#261E37]">
                    <button
                      type="button"
                      onClick={handleDeleteSelectedNode}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#6E2D40] bg-[#28141E] px-3 py-2 text-xs font-medium text-[#F5C2CE] hover:bg-[#3A1C2A] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Node from Graph
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-xs text-[#9E92A8]">
                Click any node on the canvas to configure its title, branches, and state effects.
              </div>
            )
          )}

          {rightTab === 'validation' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-[#2C233E] bg-[#0E0B14] p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#9E92A8]">Start Nodes</span>
                  <span className="font-mono-tabular text-[#F3ECE1]">{validation.startNodeIds.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9E92A8]">Reachable Endings</span>
                  <span className="font-mono-tabular text-[#F3ECE1]">
                    {validation.reachableEndingIds.length} / {validation.endingNodeIds.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9E92A8]">Unreachable Nodes</span>
                  <span className="font-mono-tabular text-[#FBBF24]">
                    {validation.unreachableNodeIds.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9E92A8]">Dead Ends</span>
                  <span className="font-mono-tabular text-[#FCA5A5]">
                    {validation.deadEndNodeIds.length}
                  </span>
                </div>
              </div>

              {validation.issues.length === 0 ? (
                <div className="rounded-lg border border-[#244B3A] bg-[#11241B] p-4 text-xs text-[#A7F3D0]">
                  Every scene and ending is reachable from the Start node with valid transitions.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {validation.issues.map((issue) => (
                    <div
                      key={issue.id}
                      className={`rounded-lg border p-3 text-xs space-y-2 ${
                        issue.severity === 'error'
                          ? 'border-[#7F2E3E] bg-[#26121A] text-[#FECDD3]'
                          : 'border-[#784F1E] bg-[#241A10] text-[#FDE68A]'
                      }`}
                    >
                      <div className="font-medium leading-relaxed">{issue.message}</div>
                      {issue.nodeId && (
                        <button
                          type="button"
                          onClick={() => focusNode(issue.nodeId!)}
                          className="text-[11px] font-semibold underline cursor-pointer"
                        >
                          Focus Node on Canvas
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {rightTab === 'variables' && (
            <div className="space-y-5">
              <form onSubmit={handleAddVariable} noValidate className="rounded-lg border border-[#2C233E] bg-[#0E0B14] p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E07A91]">
                  <Variable className="w-3.5 h-3.5" />
                  Add Story State Variable
                </div>
                <input
                  type="text"
                  value={newVarName}
                  onChange={(e) => {
                    setNewVarName(e.target.value);
                    setVarError('');
                  }}
                  placeholder="Variable name (e.g. hasPasskey)"
                  className="w-full rounded border border-[#352A4B] bg-[#161120] px-2.5 py-1.5 text-xs text-[#F3ECE1]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newVarType}
                    onChange={(e) => {
                      const t = e.target.value as 'boolean' | 'number' | 'string';
                      setNewVarType(t);
                      setNewVarInitial(t === 'boolean' ? 'false' : t === 'number' ? '0' : '');
                    }}
                    className="rounded border border-[#352A4B] bg-[#161120] px-2.5 py-1.5 text-xs text-[#F3ECE1]"
                  >
                    <option value="boolean">Boolean</option>
                    <option value="number">Number</option>
                    <option value="string">Text</option>
                  </select>
                  <input
                    type="text"
                    value={newVarInitial}
                    onChange={(e) => setNewVarInitial(e.target.value)}
                    placeholder="Initial value"
                    className="rounded border border-[#352A4B] bg-[#161120] px-2.5 py-1.5 text-xs text-[#F3ECE1]"
                  />
                </div>
                {varError && (
                  <p className="text-[11px] text-[#FCA5A5]">{varError}</p>
                )}
                <button
                  type="submit"
                  className="w-full rounded bg-[#C94A67] py-1.5 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
                >
                  Create Variable
                </button>
              </form>

              <div className="space-y-2">
                {story.variables.length === 0 ? (
                  <div className="rounded-lg border border-[#2C233E] bg-[#0E0B14] p-4 text-xs text-[#9E92A8]">
                    No state variables yet. Add a boolean, number, or text variable to gate choices and condition nodes.
                  </div>
                ) : (
                  story.variables.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-lg border border-[#2C233E] bg-[#0E0B14] p-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-mono-tabular text-xs font-semibold text-[#F3ECE1]">
                          {v.name}
                        </div>
                        <div className="text-[11px] text-[#9E92A8]">
                          {v.type} · initial: {String(v.initialValue)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          commitMutation(
                            story.nodes,
                            story.variables.filter((x) => x.id !== v.id)
                          )
                        }
                        className="text-[#9E92A8] hover:text-[#FCA5A5] cursor-pointer"
                        aria-label={`Delete variable ${v.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};

export const BranchingCanvasView: React.FC<BranchingCanvasViewProps> = (props) => {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
};
