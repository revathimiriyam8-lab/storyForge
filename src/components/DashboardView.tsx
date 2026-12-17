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
          New Story
        </button>
      </div>

      {recentStories.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#E07A91]">Recently Edited</h2>
            <span className="text-xs text-[#9E92A8] font-mono-tabular">
              {stories.length} {stories.length === 1 ? 'Story' : 'Stories'} Total
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {recentStories.map((story) => {
              const stats = computeStoryStats(story);
              return (
                <div
                  key={`recent-${story.id}`}
                  className="rounded-xl border border-[#2C233E] bg-[#161120] p-5 flex flex-col justify-between hover:border-[#5A3B6E] transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#A89BB5] mb-2">
                      <span>{story.genre} · {story.status === 'completed' ? 'Completed' : 'Draft'}</span>
                      <span className="font-mono-tabular">{stats.totalWords} words</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#F3ECE1] mb-1.5">
                      {story.title}
                    </h3>
                    <p className="text-xs text-[#B8AEBF] line-clamp-2 mb-4">
                      {story.logline}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-3 border-t border-[#261E37]">
                    <button
                      type="button"
                      onClick={() => onOpenStory(story.id, 'editor')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#241C34] px-3 py-1.5 text-xs font-medium text-[#F3ECE1] hover:bg-[#33264A] transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Write
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenStory(story.id, 'canvas')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#241C34] px-3 py-1.5 text-xs font-medium text-[#F3ECE1] hover:bg-[#33264A] transition-colors cursor-pointer"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      Nodes
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenStory(story.id, 'player')}
                      className="inline-flex items-center justify-center rounded-md bg-[#C94A67]/20 border border-[#D65A76]/40 px-3 py-1.5 text-xs font-medium text-[#F3ECE1] hover:bg-[#C94A67] transition-colors cursor-pointer"
                      aria-label={`Play ${story.title}`}
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#2C233E]">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#161120] p-1 border border-[#2C233E]">
            {(
              [
                { id: 'all', label: 'All Stories' },
                { id: 'draft', label: 'Drafts' },
                { id: 'completed', label: 'Completed' },
                { id: 'favorites', label: 'Favorites' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[#3B204A] text-[#F3ECE1]'
                    : 'text-[#A89BB5] hover:text-[#F3ECE1]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Folder className="w-4 h-4 text-[#9E92A8]" />
              <select
                aria-label="Filter by folder"
                value={folderFilter}
                onChange={(e) => setFolderFilter(e.target.value)}
                className="rounded-lg border border-[#352A4B] bg-[#161120] px-3 py-1.5 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
              >
                <option value="all">All Folders</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              {folderFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => handleDeleteActiveFolder(folderFilter)}
                  className="rounded-lg border border-[#6E2D40] bg-[#28141E] p-1.5 text-[#F5C2CE] hover:bg-[#3A1C2A] cursor-pointer"
                  title="Delete selected folder"
                  aria-label="Delete selected folder"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setAddingFolder((v) => !v);
                  setFolderError('');
                }}
                className="rounded-lg border border-[#352A4B] bg-[#161120] p-1.5 text-[#B8AEBF] hover:text-[#F3ECE1] hover:border-[#D65A76] cursor-pointer"
                title="Create Story Folder"
              >
                <FolderPlus className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#9E92A8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search titles, genres..."
                className="w-60 rounded-lg border border-[#352A4B] bg-[#161120] pl-9 pr-3 py-1.5 text-xs text-[#F3ECE1] placeholder-[#7B6E87] focus:border-[#D65A76] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {addingFolder && (
          <form onSubmit={handleCreateFolder} noValidate className="space-y-2 rounded-lg border border-[#352A4B] bg-[#161120] p-3 max-w-md">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={folderNameInput}
                onChange={(e) => {
                  setFolderNameInput(e.target.value);
                  setFolderError('');
                }}
                placeholder="New folder name (e.g. Autumn Anthology)"
                className="flex-1 rounded-md border border-[#352A4B] bg-[#0E0B14] px-3 py-1.5 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md bg-[#C94A67] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
              >
                Add Folder
              </button>
            </div>
            {folderError && <p className="text-[11px] text-[#FCA5A5]">{folderError}</p>}
          </form>
        )}

        {filteredStories.length === 0 ? (
          <div className="rounded-xl border border-[#2C233E] bg-[#161120] p-12 text-center">
            <p className="font-display text-xl text-[#F3ECE1] mb-2">No matching stories found</p>
            <p className="text-xs text-[#A89BB5] mb-5">
              Adjust your search or folder filter, or start a fresh story manuscript.
            </p>
            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
            >
              Create New Story
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStories.map((story) => {
              const stats = computeStoryStats(story);
              const folderName = folders.find((f) => f.id === story.folderId)?.name;
              return (
                <article
                  key={story.id}
                  className="rounded-xl border border-[#2C233E] bg-[#161120] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {story.coverImage ? (
                      <div className="aspect-[16/9] w-full overflow-hidden bg-[#1E172C]">
                        <img
                          src={story.coverImage}
                          alt={story.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[16/9] w-full bg-gradient-to-br from-[#2C1B3D] via-[#1B1426] to-[#361A28] p-5 flex items-end border-b border-[#2C233E]">
                        <span className="font-display text-lg font-semibold text-[#F3ECE1]">
                          {story.title}
                        </span>
                      </div>
                    )}

                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="text-xs text-[#A89BB5] truncate">
                          {story.genre} · {story.status === 'completed' ? 'Completed' : 'Draft'}
                          {folderName ? ` · ${folderName}` : ''}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStory({ ...story, isFavorite: !story.isFavorite })
                          }
                          className="p-1 text-[#A89BB5] hover:text-[#E88A9E] cursor-pointer"
                          aria-label={story.isFavorite ? 'Remove favorite' : 'Mark favorite'}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              story.isFavorite ? 'fill-[#E07A91] text-[#E07A91]' : ''
                            }`}
                          />
                        </button>
                      </div>

                      <h3 className="font-display text-xl font-semibold text-[#F3ECE1] mb-1.5">
                        {story.title}
                      </h3>
                      <p className="text-xs text-[#B8AEBF] leading-relaxed line-clamp-2 mb-4">
                        {story.logline}
                      </p>

                      <div className="text-xs text-[#9E92A8] font-mono-tabular">
                        {stats.totalWords} words · {stats.readingTimeMinutes} min read · {stats.nodeCount} nodes · {story.completedEndingIds.length}/{stats.endingCount} endings played
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-[#261E37] space-y-2.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenStory(story.id, 'editor')}
                        className="flex-1 rounded-lg bg-[#241C34] px-3 py-2 text-xs font-medium text-[#F3ECE1] hover:bg-[#35294B] cursor-pointer"
                      >
                        Editor
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenStory(story.id, 'canvas')}
                        className="flex-1 rounded-lg bg-[#241C34] px-3 py-2 text-xs font-medium text-[#F3ECE1] hover:bg-[#35294B] cursor-pointer"
                      >
                        Branch Map
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenStory(story.id, 'player')}
                        className="flex-1 rounded-lg bg-[#C94A67] px-3 py-2 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
                      >
                        Play
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <select
                        aria-label={`Folder for ${story.title}`}
                        value={story.folderId || ''}
                        onChange={(e) =>
                          onUpdateStory({
                            ...story,
                            folderId: e.target.value || undefined,
                          })
                        }
                        className="rounded border border-[#2F2544] bg-[#0E0B14] px-2 py-1 text-xs text-[#B8AEBF] focus:outline-none"
                      >
                        <option value="">No Folder</option>
                        {folders.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDuplicateStory(story)}
                          className="rounded p-1.5 text-[#A89BB5] hover:bg-[#241C34] hover:text-[#F3ECE1] cursor-pointer"
                          title="Duplicate story"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteStoryId === story.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteStory(story.id);
                                setConfirmDeleteStoryId(null);
                              }}
                              className="rounded bg-[#C94A67] px-2 py-1 text-[11px] font-semibold text-white cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteStoryId(null)}
                              className="rounded border border-[#352A4B] px-2 py-1 text-[11px] text-[#B8AEBF] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteStoryId(story.id)}
                            className="rounded p-1.5 text-[#A89BB5] hover:bg-[#331724] hover:text-[#F5C2CE] cursor-pointer"
                            title="Delete story"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-[#2C233E]">
        <div className="lg:col-span-6 rounded-xl border border-[#2C233E] bg-[#161120] p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#E07A91]" />
              <h2 className="font-display text-lg font-semibold text-[#F3ECE1]">
                Character Library
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenStory(stories[0]?.id || '', 'world')}
              className="text-xs font-medium text-[#E07A91] hover:underline cursor-pointer"
            >
              Open World Studio
            </button>
          </div>
          <div className="divide-y divide-[#251D36]">
            {allCharacters.length === 0 ? (
              <div className="py-6 text-xs text-[#9E92A8]">
                No characters created yet. Open World Studio to build your cast roster.
              </div>
            ) : (
              allCharacters.slice(0, 4).map((char) => (
                <div key={char.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#F3ECE1] truncate">{char.name}</div>
                    <div className="text-xs text-[#9E92A8] truncate">
                      {char.role} · {char.worldName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectWorld(char.worldId)}
                    className="text-xs text-[#B8AEBF] hover:text-[#F3ECE1] whitespace-nowrap cursor-pointer"
                  >
                    Inspect
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-[#2C233E] bg-[#161120] p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#E07A91]" />
              <h2 className="font-display text-lg font-semibold text-[#F3ECE1]">
                World-Building Projects
              </h2>
            </div>
            <span className="text-xs text-[#9E92A8] font-mono-tabular">{worlds.length} Worlds</span>
          </div>
          <div className="space-y-3">
            {worlds.length === 0 ? (
              <div className="rounded-lg border border-[#2A213C] bg-[#110D19] p-6 text-center text-xs text-[#9E92A8]">
                No world-building projects yet. Open World Studio to create a setting bible.
              </div>
            ) : (
              worlds.map((w) => (
                <div
                  key={w.id}
                  className="rounded-lg border border-[#2A213C] bg-[#110D19] p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#F3ECE1] truncate">{w.name}</div>
                    <div className="text-xs text-[#A89BB5] mt-0.5">
                      {w.genre} · {w.characters.length} characters · {w.locations.length} locations · {w.factions.length} factions
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectWorld(w.id)}
                    className="rounded-lg border border-[#3B2E52] bg-[#1E172C] px-3 py-1.5 text-xs font-medium text-[#F3ECE1] hover:border-[#D65A76] whitespace-nowrap cursor-pointer"
                  >
                    Open Bible
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {newModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create New Story"
        >
          <div className="w-full max-w-2xl rounded-xl border border-[#3B2E52] bg-[#161120] p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-2xl font-semibold text-[#F3ECE1]">
                Create a New Story
              </h2>
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="rounded p-1 text-[#B8AEBF] hover:bg-[#241C34] hover:text-[#F3ECE1] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mb-6">
              <h3 className="text-xs font-semibold text-[#E07A91] mb-3">
                Clone from a Starter Template
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {STORY_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleUseTemplate(tpl.id)}
                    className="rounded-lg border border-[#352A4B] bg-[#110D19] p-3 text-left hover:border-[#D65A76] transition-colors cursor-pointer"
                  >
                    <div className="text-xs text-[#E07A91] mb-1">{tpl.genre}</div>
                    <div className="text-sm font-semibold text-[#F3ECE1] mb-1">{tpl.title}</div>
                    <div className="text-xs text-[#9E92A8] line-clamp-2">{tpl.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateBlankStory} noValidate className="space-y-4 pt-5 border-t border-[#2C233E]">
              <h3 className="text-xs font-semibold text-[#E07A91]">Or Start a Blank Manuscript</h3>
              {createStoryError && (
                <div className="rounded-lg border border-[#9E3D56] bg-[#301622] px-3 py-2 text-xs text-[#F5C2CE]">
                  {createStoryError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#D6C9DF] mb-1">Story Title</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => {
                      setNewTitle(e.target.value);
                      setCreateStoryError('');
                    }}
                    placeholder="The Clockwork Solstice"
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-sm text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D6C9DF] mb-1">Genre</label>
                  <input
                    type="text"
                    value={newGenre}
                    onChange={(e) => setNewGenre(e.target.value)}
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-sm text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6C9DF] mb-1">Logline</label>
                <textarea
                  rows={2}
                  value={newLogline}
                  onChange={(e) => setNewLogline(e.target.value)}
                  placeholder="One-sentence premise of your branching chronicle..."
                  className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-sm text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#D6C9DF] mb-1">Folder</label>
                  <select
                    value={newFolderId}
                    onChange={(e) => setNewFolderId(e.target.value)}
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-sm text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                  >
                    <option value="">Unfiled</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D6C9DF] mb-1">Linked World</label>
                  <select
                    value={newWorldId}
                    onChange={(e) => setNewWorldId(e.target.value)}
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-sm text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                  >
                    <option value="">None</option>
                    {worlds.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setNewModalOpen(false)}
                  className="rounded-lg border border-[#3B2E52] px-4 py-2 text-xs font-medium text-[#F3ECE1] hover:bg-[#241C34] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
                >
                  Create Blank Story
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
