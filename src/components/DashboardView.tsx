import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Copy,
  Folder,
  FolderPlus,
  GitBranch,
  Globe,
  Play,
  Plus,
  Search,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Story, StoryFolder, StudioModule, WorldProject } from '../types/story';
import { STORY_TEMPLATES } from '../data/seedStories';
import { computeStoryStats } from '../engine/branchingEngine';

interface DashboardViewProps {
  ownerId: string;
  stories: Story[];
  worlds: WorldProject[];
  folders: StoryFolder[];
  onOpenStory: (storyId: string, targetModule: StudioModule) => void;
  onCreateStory: (story: Story) => void;
  onUpdateStory: (story: Story) => void;
  onDuplicateStory: (story: Story) => void;
  onDeleteStory: (storyId: string) => void;
  onSaveFolders: (folders: StoryFolder[]) => void;
  onSelectWorld: (worldId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  ownerId,
  stories,
  worlds,
  folders,
  onOpenStory,
  onCreateStory,
  onUpdateStory,
  onDuplicateStory,
  onDeleteStory,
  onSaveFolders,
  onSelectWorld,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'completed' | 'favorites'>('all');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [newModalOpen, setNewModalOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newGenre, setNewGenre] = useState('Literary Fantasy');
  const [newLogline, setNewLogline] = useState('');
  const [newFolderId, setNewFolderId] = useState('');
  const [newWorldId, setNewWorldId] = useState(worlds[0]?.id || '');

  const [addingFolder, setAddingFolder] = useState(false);
  const [folderNameInput, setFolderNameInput] = useState('');
  const [folderError, setFolderError] = useState('');
  const [confirmDeleteStoryId, setConfirmDeleteStoryId] = useState<string | null>(null);
  const [createStoryError, setCreateStoryError] = useState('');

  const filteredStories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stories.filter((s) => {
      if (statusFilter === 'draft' && s.status !== 'draft') return false;
      if (statusFilter === 'completed' && s.status !== 'completed') return false;
      if (statusFilter === 'favorites' && !s.isFavorite) return false;
      if (folderFilter !== 'all' && s.folderId !== folderFilter) return false;
      if (q) {
        const hay = `${s.title} ${s.genre} ${s.logline}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [stories, search, statusFilter, folderFilter]);

  const recentStories = stories.slice(0, 3);

  const allCharacters = useMemo(() => {
    return worlds.flatMap((w) =>
      w.characters.map((c) => ({ ...c, worldName: w.name, worldId: w.id }))
    );
  }, [worlds]);

  const handleCreateBlankStory = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateStoryError('');
    if (!newTitle.trim()) {
      setCreateStoryError('Enter a title for your new story.');
      return;
    }
    const now = new Date().toISOString();
    const chId = `ch_${Date.now()}`;
    const startId = `n_start_${Date.now()}`;
    const endId = `n_end_${Date.now()}`;
    const blank: Story = {
      id: `story_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ownerId,
      title: newTitle.trim(),
      subtitle: 'Interactive Draft',
      genre: newGenre.trim() || 'Speculative Fiction',
      logline: newLogline.trim() || 'A branching narrative waiting to be shaped.',
      folderId: newFolderId || undefined,
      worldId: newWorldId || undefined,
      isFavorite: false,
      status: 'draft',
      completedEndingIds: [],
      variables: [
        {
          id: 'var_resolve',
          name: 'resolve',
          type: 'number',
          initialValue: 0,
          description: 'Protagonist determination score.',
        },
      ],
      chapters: [
        {
          id: chId,
          title: 'Chapter I: Opening Threshold',
          order: 1,
          summary: 'The inciting scene and initial decision.',
        },
      ],
      nodes: [
        {
          id: startId,
          type: 'start',
          title: 'Opening Scene',
          chapterId: chId,
          sceneDescription: 'Set the tone and introduce the central dilemma.',
          notes: '',
          characterIds: [],
          position: { x: 100, y: 160 },
          content: '<p>Begin your opening scene here. Use the formatting bar to craft dialogue, headings, and character references.</p>',
          choices: [
            {
              id: `c_${Date.now()}`,
              label: 'Step forward into the unknown',
              targetNodeId: endId,
            },
          ],
        },
        {
          id: endId,
          type: 'ending',
          title: 'First Ending',
          chapterId: chId,
          endingTone: 'mystery',
          sceneDescription: 'Closing resolution for this branch.',
          notes: '',
          characterIds: [],
          position: { x: 460, y: 160 },
          content: '<p>Every ending closes one path and invites the reader to explore another.</p>',
          choices: [],
        },
      ],
      revisions: [],
      createdAt: now,
      updatedAt: now,
    };

    onCreateStory(blank);
    setNewModalOpen(false);
    setNewTitle('');
    setNewLogline('');
  };

  const handleUseTemplate = (tplId: string) => {
    const tpl = STORY_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    const created = tpl.buildStory(ownerId, worlds[0]?.id);
    onCreateStory(created);
    setNewModalOpen(false);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    setFolderError('');
    const clean = folderNameInput.trim();
    if (!clean) {
      setFolderError('Enter a folder name.');
      return;
    }
    if (folders.some((f) => f.name.toLowerCase() === clean.toLowerCase())) {
      setFolderError(`Folder "${clean}" already exists.`);
      return;
    }
    const next: StoryFolder[] = [
      ...folders,
      { id: `folder_${Date.now()}`, name: clean },
    ];
    onSaveFolders(next);
    setFolderNameInput('');
    setAddingFolder(false);
  };

  const handleDeleteActiveFolder = (folderId: string) => {
    onSaveFolders(folders.filter((f) => f.id !== folderId));
    stories
      .filter((s) => s.folderId === folderId)
      .forEach((s) => onUpdateStory({ ...s, folderId: undefined }));
    setFolderFilter('all');
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F3ECE1] tracking-tight">
            Story Library & Studio Overview
          </h1>
          <p className="text-sm text-[#B8AEBF] mt-1">
            Organize drafts, launch branching templates, and jump into your world-building bibles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNewModalOpen(true)}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-[#C94A67] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#D65A76] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
