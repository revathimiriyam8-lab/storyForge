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
