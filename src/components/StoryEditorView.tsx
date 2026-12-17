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
