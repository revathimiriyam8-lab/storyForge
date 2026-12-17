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

  const sortedChapters = [...story.chapters].sort((a, b) => a.order - b.order);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 h-full min-h-0">
      <aside className="lg:col-span-3 max-h-72 lg:max-h-none border-b lg:border-b-0 lg:border-r border-[#2C233E] bg-[#130F1C] flex flex-col min-h-0">
        <div className="p-4 border-b border-[#251D36] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold text-[#E07A91]">Chapters & Scenes</h2>
            <p className="text-xs text-[#9E92A8] font-mono-tabular mt-0.5">
              {story.chapters.length} chapters · {story.nodes.length} scenes
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAddingChapter((v) => !v);
              setChapterError('');
            }}
            className="rounded-md border border-[#352A4B] bg-[#1B1426] p-1.5 text-[#D6C9DF] hover:border-[#D65A76] cursor-pointer"
            title="Add chapter"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
        </div>

        {addingChapter && (
          <form onSubmit={handleAddChapter} noValidate className="p-3 border-b border-[#251D36] space-y-2">
            <input
              type="text"
              value={newChapterTitle}
              onChange={(e) => {
                setNewChapterTitle(e.target.value);
                setChapterError('');
              }}
              placeholder="Chapter title..."
              className="w-full rounded-md border border-[#352A4B] bg-[#0E0B14] px-2.5 py-1.5 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
            />
            {chapterError && (
              <p className="text-[11px] text-[#FCA5A5]">{chapterError}</p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setAddingChapter(false);
                  setChapterError('');
                }}
                className="text-xs text-[#9E92A8] hover:text-[#F3ECE1] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-[#C94A67] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>
        )}

        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {sortedChapters.map((ch) => {
            const chapterNodes = story.nodes.filter((n) => n.chapterId === ch.id);
            const isEditing = editingChapterId === ch.id;
            const isConfirmingDelete = confirmDeleteChapterId === ch.id;
            return (
              <div key={ch.id} className="space-y-1.5">
                {isEditing ? (
                  <div className="flex items-center gap-1 px-1 py-1">
                    <input
                      type="text"
                      value={editingChapterTitle}
                      onChange={(e) => setEditingChapterTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleRenameChapter(ch.id);
                        } else if (e.key === 'Escape') {
                          setEditingChapterId(null);
                        }
                      }}
                      className="flex-1 min-w-0 rounded border border-[#D65A76] bg-[#0E0B14] px-2 py-1 text-xs text-[#F3ECE1] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleRenameChapter(ch.id)}
                      className="rounded p-1 text-[#6EE7B7] hover:bg-[#1B2B22] cursor-pointer"
                      aria-label="Save chapter title"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingChapterId(null)}
                      className="rounded p-1 text-[#9E92A8] hover:bg-[#241C34] cursor-pointer"
                      aria-label="Cancel rename"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : isConfirmingDelete ? (
                  <div className="rounded-lg border border-[#7F2E3E] bg-[#26121A] px-2.5 py-2 text-[11px] text-[#FECDD3] space-y-1.5">
                    <div>Delete chapter? Scenes move to the first chapter.</div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDeleteChapter(ch.id)}
                        className="rounded bg-[#C94A67] px-2 py-0.5 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteChapterId(null)}
                        className="text-[11px] text-[#D6C9DF] hover:underline cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-1 px-2 py-1">
                    <span className="text-xs font-semibold text-[#F3ECE1] truncate">
                      {ch.title}
                    </span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingChapterId(ch.id);
                          setEditingChapterTitle(ch.title);
                          setConfirmDeleteChapterId(null);
                        }}
                        className="rounded p-1 text-[#9E92A8] hover:bg-[#241C34] hover:text-[#F3ECE1] cursor-pointer"
                        title="Rename chapter"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      {story.chapters.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteChapterId(ch.id)}
                          className="rounded p-1 text-[#9E92A8] hover:bg-[#331724] hover:text-[#F5C2CE] cursor-pointer"
                          title="Delete chapter"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAddSceneToChapter(ch.id)}
                        className="rounded p-1 text-[#9E92A8] hover:bg-[#241C34] hover:text-[#F3ECE1] cursor-pointer"
                        title="Add scene to chapter"
                      >
                        <FilePlus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  {chapterNodes.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-[#7B6E87]">No scenes in chapter</div>
                  ) : (
                    chapterNodes.map((node) => {
                      const isSel = activeNode?.id === node.id;
                      const wc = countWords(node.content);
                      return (
                        <div
                          key={node.id}
                          className={`group flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs transition-colors cursor-pointer ${
                            isSel
                              ? 'bg-[#3B204A] text-[#F3ECE1] border border-[#6E3B6E]'
                              : 'text-[#B8AEBF] hover:bg-[#1D162B] hover:text-[#F3ECE1]'
                          }`}
                          onClick={() => onSelectNodeId(node.id)}
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <ChevronRight className={`w-3 h-3 shrink-0 ${isSel ? 'text-[#E88A9E]' : 'text-[#6E5F7D]'}`} />
                            <span className="truncate font-medium">{node.title}</span>
                          </div>
                          <span className="font-mono-tabular text-[11px] text-[#9E92A8] shrink-0">
                            {wc}w
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      <section className="lg:col-span-6 flex flex-col bg-[#0E0B14] min-h-0">
        {activeNode ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C233E] bg-[#14101D] px-5 py-2.5">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => applyFormat('bold')}
                  className="rounded p-1.5 text-[#D6C9DF] hover:bg-[#241C34] hover:text-white cursor-pointer"
                  title="Bold"
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('italic')}
                  className="rounded p-1.5 text-[#D6C9DF] hover:bg-[#241C34] hover:text-white cursor-pointer"
                  title="Italic"
                >
                  <Italic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('formatBlock', '<h3>')}
                  className="rounded p-1.5 text-[#D6C9DF] hover:bg-[#241C34] hover:text-white cursor-pointer"
                  title="Scene Subheading"
                >
                  <Type className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('insertHorizontalRule')}
                  className="rounded p-1.5 text-[#D6C9DF] hover:bg-[#241C34] hover:text-white cursor-pointer"
                  title="Scene Break"
                >
                  <Minus className="w-4 h-4" />
                </button>

                <div className="h-4 w-px bg-[#2C233E] mx-1" />

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setDialoguePromptOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium text-[#D6C9DF] hover:bg-[#241C34] hover:text-white cursor-pointer"
                  >
                    <MessageSquareQuote className="w-3.5 h-3.5 text-[#E07A91]" />
                    Dialogue
                  </button>
                  {dialoguePromptOpen && (
                    <div className="absolute left-0 top-full mt-1 z-30 w-64 rounded-lg border border-[#3B2E52] bg-[#161120] p-3 shadow-xl space-y-2">
                      <label className="block text-xs text-[#B8AEBF]">
                        Speaker Name (optional)
                      </label>
                      <input
                        type="text"
                        value={dialogueSpeaker}
                        onChange={(e) => setDialogueSpeaker(e.target.value)}
                        placeholder="e.g. Seraphina"
                        className="w-full rounded border border-[#352A4B] bg-[#0E0B14] px-2.5 py-1.5 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setDialoguePromptOpen(false)}
                          className="text-xs text-[#9E92A8] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => insertDialogueBlock(dialogueSpeaker)}
                          className="rounded bg-[#C94A67] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                        >
                          Insert Block
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowCharacterMenu((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium text-[#D6C9DF] hover:bg-[#241C34] hover:text-white cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-[#E07A91]" />
                    Character Ref
                  </button>
                  {showCharacterMenu && (
                    <div className="absolute left-0 top-full mt-1 z-30 w-56 rounded-lg border border-[#3B2E52] bg-[#161120] py-1.5 shadow-xl">
                      {!world || world.characters.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-[#9E92A8]">
                          No characters in linked world.
                        </div>
                      ) : (
                        world.characters.map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => insertCharacterReference(ch.id, ch.name)}
                            className="w-full px-3 py-1.5 text-left text-xs text-[#F3ECE1] hover:bg-[#281F3A] cursor-pointer"
                          >
                            @{ch.name} <span className="text-[#9E92A8]">· {ch.role}</span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="text-xs text-[#9E92A8] font-mono-tabular">
                {activeWordCount} words · {activeReadMinutes} min scene
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-8 py-8">
              <div className="mx-auto max-w-[68ch] space-y-5">
                <div>
                  <input
                    type="text"
                    value={story.title}
                    onChange={(e) => onUpdateStory({ ...story, title: e.target.value })}
                    className="w-full bg-transparent text-xs font-medium text-[#E07A91] focus:outline-none mb-1"
                    aria-label="Story title"
                  />
                  <input
                    type="text"
                    value={activeNode.title}
                    onChange={(e) => updateActiveNode({ title: e.target.value })}
                    className="w-full bg-transparent font-display text-3xl font-semibold text-[#F3ECE1] focus:outline-none"
                    aria-label="Scene title"
                    placeholder="Scene Title"
                  />
                </div>

                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={handleEditorInput}
                  className="story-prose min-h-[380px] text-base text-[#EAE2D6] focus:outline-none"
                  aria-label="Scene prose editor"
                />
              </div>
            </div>

            <div className="border-t border-[#2C233E] bg-[#130F1C] px-5 py-2.5 flex items-center justify-between text-xs text-[#9E92A8]">
              <span className="font-mono-tabular">
                Full Story: {stats.totalWords} words · Est. {stats.readingTimeMinutes} min read
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Autosave active
              </span>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-[#9E92A8]">
            Select or create a scene to start writing.
          </div>
        )}
      </section>

      <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-[#2C233E] bg-[#130F1C] flex flex-col min-h-0">
        <div className="grid grid-cols-3 border-b border-[#2C233E] bg-[#161120] p-1 gap-1">
          {(
            [
              { id: 'details', label: 'Details' },
              { id: 'notes', label: 'Notes' },
              { id: 'revisions', label: 'Revisions' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setInspectorTab(t.id)}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                inspectorTab === t.id
                  ? 'bg-[#3B204A] text-[#F3ECE1]'
                  : 'text-[#A89BB5] hover:text-[#F3ECE1]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {inspectorTab === 'details' && activeNode && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#D6C9DF] mb-1">
                  Story Status
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['draft', 'completed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateStory({ ...story, status: st })}
                      className={`rounded-lg border py-1.5 text-xs font-medium capitalize cursor-pointer ${
                        story.status === st
                          ? 'border-[#D65A76] bg-[#3B204A] text-[#F3ECE1]'
                          : 'border-[#352A4B] bg-[#0E0B14] text-[#9E92A8]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6C9DF] mb-1">
                  Folder
                </label>
                <select
                  value={story.folderId || ''}
                  onChange={(e) =>
                    onUpdateStory({ ...story, folderId: e.target.value || undefined })
                  }
                  className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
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
                <label className="block text-xs font-medium text-[#D6C9DF] mb-1">
                  Scene Chapter
                </label>
                <select
                  value={activeNode.chapterId}
                  onChange={(e) => updateActiveNode({ chapterId: e.target.value })}
                  className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                >
                  {sortedChapters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6C9DF] mb-1">
                  Scene Description
                </label>
                <textarea
                  rows={3}
                  value={activeNode.sceneDescription}
                  onChange={(e) => updateActiveNode({ sceneDescription: e.target.value })}
                  placeholder="Summary of dramatic stakes and setting..."
                  className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                />
              </div>

              {world && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#D6C9DF] mb-1">
                      Scene Location
                    </label>
                    <select
                      value={activeNode.locationId || ''}
                      onChange={(e) =>
                        updateActiveNode({ locationId: e.target.value || undefined })
                      }
                      className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                    >
                      <option value="">Unspecified</option>
                      {world.locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#D6C9DF] mb-1.5">
                      Characters in Scene
                    </label>
                    <div className="space-y-1.5">
                      {world.characters.map((ch) => {
                        const checked = activeNode.characterIds.includes(ch.id);
                        return (
                          <label
                            key={ch.id}
                            className="flex items-center gap-2 text-xs text-[#C4BACD] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const nextIds = checked
                                  ? activeNode.characterIds.filter((id) => id !== ch.id)
                                  : [...activeNode.characterIds, ch.id];
                                updateActiveNode({ characterIds: nextIds });
                              }}
                              className="accent-[#D65A76]"
                            />
                            <span>{ch.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {story.nodes.length > 1 && (
                <div className="pt-4 border-t border-[#261E37]">
                  <button
                    type="button"
                    onClick={() => handleDeleteNode(activeNode.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#6E2D40] bg-[#28141E] px-3 py-2 text-xs font-medium text-[#F5C2CE] hover:bg-[#3A1C2A] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Scene
                  </button>
                </div>
              )}
            </>
          )}

          {inspectorTab === 'notes' && activeNode && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#D6C9DF] mb-1">
                  Scene Author Notes
                </label>
                <textarea
                  rows={6}
                  value={activeNode.notes}
                  onChange={(e) => updateActiveNode({ notes: e.target.value })}
                  placeholder="Track continuity clues, pacing reminders, or foreshadowing..."
                  className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6C9DF] mb-1">
                  Story Logline & Premise
                </label>
                <textarea
                  rows={4}
                  value={story.logline}
                  onChange={(e) => onUpdateStory({ ...story, logline: e.target.value })}
                  className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                />
              </div>
            </div>
          )}

          {inspectorTab === 'revisions' && (
            <div className="space-y-4">
              <form onSubmit={handleSaveRevision} className="space-y-2">
                <label className="block text-xs font-medium text-[#D6C9DF]">
                  Save Revision Checkpoint
                </label>
                <input
                  type="text"
                  value={revisionSummary}
                  onChange={(e) => setRevisionSummary(e.target.value)}
                  placeholder="Note (e.g. Revised vault ending)"
                  className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#C94A67] px-3 py-2 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Create Revision Snapshot
                </button>
              </form>

              {revisionNotice && (
                <div className="rounded-lg border border-[#244B3A] bg-[#11241B] px-3 py-2 text-xs text-[#A7F3D0]">
                  {revisionNotice}
                </div>
              )}

              <div className="border-t border-[#261E37] pt-3 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E07A91]">
                  <History className="w-3.5 h-3.5" />
                  Saved Revisions ({story.revisions.length})
                </div>
                {story.revisions.length === 0 ? (
                  <p className="text-xs text-[#9E92A8]">
                    No checkpoints saved yet. Create one before major branch rewrites.
                  </p>
                ) : (
                  story.revisions.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-lg border border-[#2C233E] bg-[#0E0B14] p-3 space-y-2"
                    >
                      <div className="text-xs font-medium text-[#F3ECE1]">{rev.summary}</div>
                      <div className="flex items-center justify-between text-[11px] text-[#9E92A8] font-mono-tabular">
                        <span>{new Date(rev.timestamp).toLocaleString()}</span>
                        <span>{rev.wordCount}w</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRestoreRevision(rev)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#E07A91] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore Snapshot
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
