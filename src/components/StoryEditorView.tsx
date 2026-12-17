import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  Check,
  ChevronRight,
  Clock,
  FilePlus,
  FolderPlus,
  History,
  Italic,
  MessageSquareQuote,
  Minus,
  Pencil,
  RotateCcw,
  Save,
  Trash2,
  Type,
  UserPlus,
  X,
} from 'lucide-react';
import {
  Story,
  StoryChapter,
  StoryFolder,
  StoryNode,
  StoryRevision,
  WorldProject,
} from '../types/story';
import { computeStoryStats, countWords } from '../engine/branchingEngine';

interface StoryEditorViewProps {
  story: Story;
  world: WorldProject | null;
  folders: StoryFolder[];
  selectedNodeId: string | null;
  onSelectNodeId: (id: string) => void;
  onUpdateStory: (story: Story) => void;
}

export const StoryEditorView: React.FC<StoryEditorViewProps> = ({
  story,
  world,
  folders,
  selectedNodeId,
  onSelectNodeId,
  onUpdateStory,
}) => {
  const activeNode = useMemo(() => {
    return (
      story.nodes.find((n) => n.id === selectedNodeId) ||
      story.nodes[0] ||
      null
    );
  }, [story.nodes, selectedNodeId]);

  const [inspectorTab, setInspectorTab] = useState<'details' | 'notes' | 'revisions'>('details');
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [addingChapter, setAddingChapter] = useState(false);
  const [chapterError, setChapterError] = useState('');
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [editingChapterTitle, setEditingChapterTitle] = useState('');
  const [confirmDeleteChapterId, setConfirmDeleteChapterId] = useState<string | null>(null);
  const [revisionSummary, setRevisionSummary] = useState('');
  const [revisionNotice, setRevisionNotice] = useState('');
  const [showCharacterMenu, setShowCharacterMenu] = useState(false);
  const [dialogueSpeaker, setDialogueSpeaker] = useState('');
  const [dialoguePromptOpen, setDialoguePromptOpen] = useState(false);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const loadedNodeKeyRef = useRef<string>('');

  useEffect(() => {
    if (!editorRef.current || !activeNode) return;
    const key = `${story.id}:${activeNode.id}:${activeNode.content.length}`;
    if (
      loadedNodeKeyRef.current.split(':').slice(0, 2).join(':') !== `${story.id}:${activeNode.id}` ||
      document.activeElement !== editorRef.current
    ) {
      if (editorRef.current.innerHTML !== activeNode.content) {
        editorRef.current.innerHTML = activeNode.content || '<p></p>';
      }
      loadedNodeKeyRef.current = key;
    }
  }, [story.id, activeNode]);

  const stats = useMemo(() => computeStoryStats(story), [story]);
  const activeWordCount = activeNode ? countWords(activeNode.content) : 0;
  const activeReadMinutes = Math.max(1, Math.ceil(activeWordCount / 210));

  const updateActiveNode = (patch: Partial<StoryNode>) => {
    if (!activeNode) return;
    const nextNodes = story.nodes.map((n) =>
      n.id === activeNode.id ? { ...n, ...patch } : n
    );
    onUpdateStory({ ...story, nodes: nextNodes });
  };

  const handleEditorInput = () => {
    if (!editorRef.current || !activeNode) return;
    const html = editorRef.current.innerHTML;
    updateActiveNode({ content: html });
  };

  const applyFormat = (command: string, value?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
    handleEditorInput();
  };

  const insertDialogueBlock = (speaker: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    const prefix = speaker.trim() ? `<strong>${speaker.trim()}:</strong> ` : '';
    const html = `<blockquote>${prefix}"Write spoken dialogue here..."</blockquote><p><br></p>`;
    document.execCommand('insertHTML', false, html);
    handleEditorInput();
    setDialoguePromptOpen(false);
    setDialogueSpeaker('');
  };

  const insertCharacterReference = (charId: string, charName: string) => {
    if (!editorRef.current || !activeNode) return;
    editorRef.current.focus();
    const mentionHtml = `<span class="character-mention">@${charName}</span>&nbsp;`;
    document.execCommand('insertHTML', false, mentionHtml);
    const updatedChars = activeNode.characterIds.includes(charId)
      ? activeNode.characterIds
      : [...activeNode.characterIds, charId];
    const nextNodes = story.nodes.map((n) =>
      n.id === activeNode.id
        ? {
            ...n,
            content: editorRef.current!.innerHTML,
            characterIds: updatedChars,
          }
        : n
    );
    onUpdateStory({ ...story, nodes: nextNodes });
    setShowCharacterMenu(false);
  };

  const handleAddChapter = (e: React.FormEvent) => {
    e.preventDefault();
    setChapterError('');
    if (!newChapterTitle.trim()) {
      setChapterError('Enter a chapter title.');
      return;
    }
    const nextChapter: StoryChapter = {
      id: `ch_${Date.now()}`,
      title: newChapterTitle.trim(),
      order: story.chapters.length + 1,
      summary: '',
    };
    onUpdateStory({ ...story, chapters: [...story.chapters, nextChapter] });
    setNewChapterTitle('');
    setAddingChapter(false);
  };

  const handleRenameChapter = (chapterId: string) => {
    const clean = editingChapterTitle.trim();
    if (!clean) return;
    onUpdateStory({
      ...story,
      chapters: story.chapters.map((c) => (c.id === chapterId ? { ...c, title: clean } : c)),
    });
    setEditingChapterId(null);
  };

  const handleDeleteChapter = (chapterId: string) => {
    if (story.chapters.length <= 1) return;
    const remaining = story.chapters.filter((c) => c.id !== chapterId);
    const fallbackChapterId = remaining[0]?.id || '';
    const nextNodes = story.nodes.map((n) =>
      n.chapterId === chapterId ? { ...n, chapterId: fallbackChapterId } : n
    );
    onUpdateStory({ ...story, chapters: remaining, nodes: nextNodes });
    setConfirmDeleteChapterId(null);
  };

  const handleAddSceneToChapter = (chapterId: string) => {
    const newNode: StoryNode = {
      id: `node_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type: 'scene',
      title: `Scene ${story.nodes.length + 1}`,
      chapterId,
      sceneDescription: '',
      notes: '',
      characterIds: [],
      position: {
        x: 180 + (story.nodes.length % 4) * 260,
        y: 120 + Math.floor(story.nodes.length / 4) * 180,
      },
      content: '<p>Continue the narrative here...</p>',
      choices: [],
    };
    onUpdateStory({ ...story, nodes: [...story.nodes, newNode] });
    onSelectNodeId(newNode.id);
  };

  const handleDeleteNode = (nodeId: string) => {
    if (story.nodes.length <= 1) return;
    const remaining = story.nodes
      .filter((n) => n.id !== nodeId)
      .map((n) => ({
        ...n,
        choices: n.choices.filter((c) => c.targetNodeId !== nodeId),
      }));
    onUpdateStory({ ...story, nodes: remaining });
    if (activeNode?.id === nodeId && remaining[0]) {
      onSelectNodeId(remaining[0].id);
    }
  };

  const handleSaveRevision = (e: React.FormEvent) => {
    e.preventDefault();
    const rev: StoryRevision = {
      id: `rev_${Date.now()}`,
      timestamp: new Date().toISOString(),
      summary: revisionSummary.trim() || `Manual checkpoint (${stats.totalWords} words)`,
      wordCount: stats.totalWords,
      nodes: JSON.parse(JSON.stringify(story.nodes)),
      chapters: JSON.parse(JSON.stringify(story.chapters)),
    };
    onUpdateStory({
      ...story,
      revisions: [rev, ...story.revisions].slice(0, 25),
    });
    setRevisionSummary('');
    setRevisionNotice('Saved revision checkpoint.');
  };

  const handleRestoreRevision = (rev: StoryRevision) => {
    const restoredNodes: StoryNode[] = JSON.parse(JSON.stringify(rev.nodes));
    const restoredChapters: StoryChapter[] = JSON.parse(JSON.stringify(rev.chapters));
    onUpdateStory({
      ...story,
      nodes: restoredNodes,
      chapters: restoredChapters,
    });
    if (restoredNodes[0]) {
      onSelectNodeId(restoredNodes[0].id);
      if (editorRef.current) {
        editorRef.current.innerHTML = restoredNodes[0].content || '<p></p>';
      }
      loadedNodeKeyRef.current = `${story.id}:${restoredNodes[0].id}:${restoredNodes[0].content.length}`;
    }
    setRevisionNotice(`Restored "${rev.summary}".`);
  };

