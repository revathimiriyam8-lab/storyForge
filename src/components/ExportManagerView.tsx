import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  Copy,
  Download,
  FileText,
  Printer,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Story,
  StoryChapter,
  StoryFolder,
  StudioBackup,
  WorldProject,
} from '../types/story';
import { computeStoryStats, stripHtml } from '../engine/branchingEngine';

interface ExportManagerViewProps {
  ownerId: string;
  activeStory: Story | null;
  stories: Story[];
  worlds: WorldProject[];
  folders: StoryFolder[];
  backups: StudioBackup[];
  onImportStory: (story: Story, importedWorld?: WorldProject) => void;
  onDuplicateStory: (story: Story) => void;
  onCreateBackup: (label: string) => void;
  onRestoreBackup: (backup: StudioBackup) => void;
  onDeleteBackup: (backupId: string) => void;
}

function downloadTextFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const ExportManagerView: React.FC<ExportManagerViewProps> = ({
  ownerId,
  activeStory,
  stories,
  worlds,
  folders,
  backups,
  onImportStory,
  onDuplicateStory,
  onCreateBackup,
  onRestoreBackup,
  onDeleteBackup,
}) => {
  const [backupLabel, setBackupLabel] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    tone: 'success' | 'error';
  } | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [pendingArchiveRestore, setPendingArchiveRestore] = useState<StudioBackup | null>(null);
  const [confirmRestoreBackupId, setConfirmRestoreBackupId] = useState<string | null>(null);
  const [confirmDeleteBackupId, setConfirmDeleteBackupId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeWorld = useMemo(() => {
    if (!activeStory?.worldId) return null;
    return worlds.find((w) => w.id === activeStory.worldId) || null;
  }, [activeStory, worlds]);

  const stats = useMemo(
    () => (activeStory ? computeStoryStats(activeStory) : null),
    [activeStory]
  );

  const handleExportStoryJson = () => {
    if (!activeStory) return;
    const payload = {
      format: 'storyforge-story-v1',
      exportedAt: new Date().toISOString(),
      story: activeStory,
      world: activeWorld || null,
    };
    const safeName = activeStory.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(`${safeName || 'story'}.storyforge.json`, JSON.stringify(payload, null, 2));
    setStatusMessage({ text: `Exported "${activeStory.title}" as JSON.`, tone: 'success' });
  };

  const handleExportChapter = (chapter: StoryChapter, ext: 'md' | 'txt') => {
    if (!activeStory) return;
    const nodes = activeStory.nodes.filter((n) => n.chapterId === chapter.id);
    const lines: string[] = [];
    if (ext === 'md') {
      lines.push(`# ${activeStory.title}`);
      lines.push(`## ${chapter.title}\n`);
      for (const n of nodes) {
        lines.push(`### ${n.title}\n`);
        lines.push(stripHtml(n.content) + '\n');
        if (n.choices.length > 0) {
          lines.push('**Choices:**');
          n.choices.forEach((c) => {
            const target = activeStory.nodes.find((x) => x.id === c.targetNodeId);
            lines.push(`- ${c.label} -> *${target?.title || 'Unlinked'}*`);
          });
          lines.push('');
        }
      }
    } else {
      lines.push(`${activeStory.title.toUpperCase()}`);
      lines.push(`${chapter.title}\n${'='.repeat(40)}\n`);
      for (const n of nodes) {
        lines.push(`${n.title}\n${'-'.repeat(n.title.length)}`);
        lines.push(stripHtml(n.content) + '\n');
      }
    }
    const safeCh = chapter.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(
      `${safeCh || 'chapter'}.${ext}`,
      lines.join('\n'),
      ext === 'md' ? 'text/markdown' : 'text/plain'
    );
    setStatusMessage({ text: `Exported "${chapter.title}" as .${ext}.`, tone: 'success' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingArchiveRestore(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);

      // Handle full studio backup archive JSON
      if (parsed && parsed.format === 'storyforge-backup-v1' && Array.isArray(parsed.stories)) {
        const importedWorlds: WorldProject[] = Array.isArray(parsed.worlds) ? parsed.worlds : [];
        const importedFolders: StoryFolder[] = Array.isArray(parsed.folders) ? parsed.folders : [];
        const archiveBackup: StudioBackup = {
          id: `archive_${Date.now()}`,
          ownerId,
          label: `Archive (${file.name})`,
          createdAt: parsed.createdAt || new Date().toISOString(),
          storyCount: parsed.stories.length,
          worldCount: importedWorlds.length,
          stories: parsed.stories,
          worlds: importedWorlds,
          folders: importedFolders,
        };
        setPendingArchiveRestore(archiveBackup);
        setStatusMessage({
          text: `Loaded studio archive "${file.name}". Confirm restoration below to apply.`,
          tone: 'success',
        });
        return;
      }

      // Handle single Story JSON export
      const rawStory: Story | undefined =
        parsed?.story || (parsed?.nodes && parsed?.title ? parsed : undefined);
      if (!rawStory || !Array.isArray(rawStory.nodes) || !rawStory.title) {
        setStatusMessage({
          text: 'Invalid StoryForge JSON file. Expected a story export or studio backup archive.',
          tone: 'error',
        });
        return;
      }
      const now = new Date().toISOString();
      const importedStory: Story = {
        ...rawStory,
        id: `story_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId,
        title: `${rawStory.title} (Imported)`,
        completedEndingIds: Array.isArray(rawStory.completedEndingIds)
          ? rawStory.completedEndingIds
          : [],
        chapters: Array.isArray(rawStory.chapters) ? rawStory.chapters : [],
        variables: Array.isArray(rawStory.variables) ? rawStory.variables : [],
        revisions: Array.isArray(rawStory.revisions) ? rawStory.revisions : [],
        createdAt: now,
        updatedAt: now,
      };
      let importedWorld: WorldProject | undefined;
      if (parsed.world && parsed.world.name) {
        const nextWorld: WorldProject = {
          ...parsed.world,
          id: `world_${Date.now()}`,
          ownerId,
          updatedAt: now,
        };
        importedWorld = nextWorld;
        importedStory.worldId = nextWorld.id;
      }
      onImportStory(importedStory, importedWorld);
      setStatusMessage({
        text: `Imported "${importedStory.title}" successfully.`,
        tone: 'success',
      });
    } catch {
      setStatusMessage({
        text: 'Failed to parse JSON file. Check that the file contains valid JSON.',
        tone: 'error',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadFullBackup = () => {
    const payload = {
      format: 'storyforge-backup-v1',
      createdAt: new Date().toISOString(),
      stories,
      worlds,
      folders,
    };
    downloadTextFile(
      `storyforge-studio-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2)
    );
    setStatusMessage({ text: 'Downloaded full studio backup archive.', tone: 'success' });
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8 space-y-8">
      <div className="no-print space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#F3ECE1] tracking-tight">
              Export, Print & Studio Backups
            </h1>
            <p className="text-sm text-[#B8AEBF] mt-1">
              Export portable JSON manuscripts, download individual chapters, print book documents, or restore full workspace archives.
            </p>
          </div>
        </div>

        {statusMessage && (
          <div
            className={`rounded-lg border px-4 py-3 text-xs ${
              statusMessage.tone === 'error'
                ? 'border-[#9E3D56] bg-[#301622] text-[#F5C2CE]'
                : 'border-[#5B3A6E] bg-[#221730] text-[#F3ECE1]'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {pendingArchiveRestore && (
          <div className="rounded-xl border border-[#8E5B32] bg-[#241A10] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#FDE68A]">
                Restore Studio Archive: {pendingArchiveRestore.label}
              </div>
              <p className="text-xs text-[#E5D3B3] font-mono-tabular">
                Contains {pendingArchiveRestore.storyCount} stories, {pendingArchiveRestore.worldCount} worlds, and{' '}
                {pendingArchiveRestore.folders.length} folders. Restoring replaces your current workspace.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onRestoreBackup(pendingArchiveRestore);
                  setStatusMessage({
                    text: `Restored studio from "${pendingArchiveRestore.label}".`,
                    tone: 'success',
                  });
                  setPendingArchiveRestore(null);
                }}
                className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
              >
                Confirm Restore
              </button>
              <button
                type="button"
                onClick={() => setPendingArchiveRestore(null)}
                className="rounded-lg border border-[#5B4532] px-3 py-2 text-xs text-[#F3ECE1] hover:bg-[#332417] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Active Story Export & Print */}
          <section className="lg:col-span-6 rounded-xl border border-[#2C233E] bg-[#161120] p-6 space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F3ECE1]">
                Active Story Exports
              </h2>
              <p className="text-xs text-[#9E92A8] mt-1">
                {activeStory
                  ? `${activeStory.title} · ${stats?.totalWords || 0} words · ${activeStory.chapters.length} chapters`
                  : 'Select a story from the sidebar to export.'}
              </p>
            </div>

            {activeStory ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={handleExportStoryJson}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C94A67] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPrintPreview(true);
                      setTimeout(() => window.print(), 150);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#3B2E52] bg-[#1E172C] px-3 py-2.5 text-xs font-medium text-[#F3ECE1] hover:border-[#D65A76] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Story
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDuplicateStory(activeStory);
                      setStatusMessage({
                        text: `Duplicated "${activeStory.title}".`,
                        tone: 'success',
                      });
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#3B2E52] bg-[#1E172C] px-3 py-2.5 text-xs font-medium text-[#F3ECE1] hover:border-[#D65A76] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Duplicate
                  </button>
                </div>

                {/* Chapter Export List */}
                <div className="pt-4 border-t border-[#261E37] space-y-2.5">
                  <h3 className="text-xs font-semibold text-[#E07A91]">Chapter-by-Chapter Export</h3>
                  {activeStory.chapters.length === 0 ? (
                    <p className="text-xs text-[#9E92A8]">No chapters defined in this story.</p>
                  ) : (
                    activeStory.chapters.map((ch) => (
                      <div
                        key={ch.id}
                        className="rounded-lg border border-[#2A213C] bg-[#0E0B14] px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-3.5 h-3.5 text-[#9E92A8] shrink-0" />
                          <span className="text-xs font-medium text-[#F3ECE1] truncate">
                            {ch.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleExportChapter(ch, 'md')}
                            className="rounded border border-[#352A4B] px-2 py-1 text-[11px] text-[#D6C9DF] hover:border-[#D65A76] cursor-pointer"
                          >
                            .MD
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportChapter(ch, 'txt')}
                            className="rounded border border-[#352A4B] px-2 py-1 text-[11px] text-[#D6C9DF] hover:border-[#D65A76] cursor-pointer"
                          >
                            .TXT
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowPrintPreview((v) => !v)}
                  className="text-xs font-medium text-[#E07A91] hover:underline cursor-pointer"
                >
                  {showPrintPreview ? 'Hide Printable Manuscript Preview' : 'Preview Printable Manuscript Below'}
                </button>
              </>
            ) : (
              <div className="rounded-lg border border-[#2A213C] bg-[#0E0B14] p-6 text-xs text-[#9E92A8]">
                No active story selected. Import a StoryForge JSON file on the right or pick a story from the Story Library.
              </div>
            )}
          </section>

          {/* Import & Backups */}
          <section className="lg:col-span-6 rounded-xl border border-[#2C233E] bg-[#161120] p-6 space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F3ECE1]">
                JSON Import, Archive Restore & Snapshots
              </h2>
              <p className="text-xs text-[#9E92A8] mt-1">
                Import `.storyforge.json` files or full `storyforge-backup-v1` studio archives, or save IndexedDB snapshots.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
                id="story-json-import"
              />
              <label
                htmlFor="story-json-import"
                className="inline-flex items-center gap-2 rounded-lg border border-[#3B2E52] bg-[#1E172C] px-4 py-2 text-xs font-medium text-[#F3ECE1] hover:border-[#D65A76] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Import Story / Archive JSON
              </label>
              <button
                type="button"
                onClick={handleDownloadFullBackup}
                className="inline-flex items-center gap-2 rounded-lg border border-[#3B2E52] bg-[#1E172C] px-4 py-2 text-xs font-medium text-[#F3ECE1] hover:border-[#D65A76] cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5" />
                Download Studio Archive
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onCreateBackup(
                  backupLabel.trim() || `Backup ${new Date().toLocaleTimeString()}`
                );
                setBackupLabel('');
                setStatusMessage({
                  text: 'Saved studio restore point to IndexedDB.',
                  tone: 'success',
                });
              }}
              className="pt-4 border-t border-[#261E37] flex gap-2"
            >
              <input
                type="text"
                value={backupLabel}
                onChange={(e) => setBackupLabel(e.target.value)}
                placeholder="Snapshot label (e.g. Before Act II rewrite)"
                className="flex-1 rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#3B204A] border border-[#6E3B6E] px-3.5 py-2 text-xs font-semibold text-[#F3ECE1] hover:bg-[#4E2A62] cursor-pointer"
              >
                Save Snapshot
              </button>
            </form>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {backups.length === 0 ? (
                <p className="text-xs text-[#9E92A8]">No local restore snapshots created yet.</p>
              ) : (
                backups.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-lg border border-[#2A213C] bg-[#0E0B14] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F3ECE1] truncate">{b.label}</div>
                      <div className="text-[11px] text-[#9E92A8] font-mono-tabular">
                        {new Date(b.createdAt).toLocaleString()} · {b.storyCount} stories · {b.worldCount} worlds
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {confirmRestoreBackupId === b.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onRestoreBackup(b);
                              setConfirmRestoreBackupId(null);
                              setStatusMessage({
                                text: `Restored workspace from "${b.label}".`,
                                tone: 'success',
                              });
                            }}
                            className="rounded bg-[#C94A67] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRestoreBackupId(null)}
                            className="rounded border border-[#352A4B] px-2 py-1 text-[11px] text-[#B8AEBF] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : confirmDeleteBackupId === b.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteBackup(b.id);
                              setConfirmDeleteBackupId(null);
                              setStatusMessage({
                                text: `Deleted snapshot "${b.label}".`,
                                tone: 'success',
                              });
                            }}
                            className="rounded bg-[#C94A67] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteBackupId(null)}
                            className="rounded border border-[#352A4B] px-2 py-1 text-[11px] text-[#B8AEBF] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmRestoreBackupId(b.id);
                              setConfirmDeleteBackupId(null);
                            }}
                            className="inline-flex items-center gap-1 rounded bg-[#241C34] px-2.5 py-1 text-[11px] font-medium text-[#E07A91] hover:bg-[#35294B] cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteBackupId(b.id);
                              setConfirmRestoreBackupId(null);
                            }}
                            className="p-1 text-[#9E92A8] hover:text-[#FCA5A5] cursor-pointer"
                            aria-label="Delete backup"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Printable Story Manuscript Document */}
      {activeStory && showPrintPreview && (
        <section className="print-only-document rounded-xl border border-[#DFD4C4] bg-[#F5EFE6] text-[#1B1424] p-10 space-y-8">
          <header className="border-b border-[#D1C4B2] pb-6">
            <div className="text-xs uppercase tracking-widest text-[#7E2D45] mb-2">
              {activeStory.genre}
            </div>
            <h1 className="font-display text-4xl font-semibold mb-2">{activeStory.title}</h1>
            <p className="text-sm text-[#493E56]">{activeStory.logline}</p>
          </header>

          {activeStory.chapters.map((ch) => {
            const nodes = activeStory.nodes.filter((n) => n.chapterId === ch.id);
            return (
              <div key={ch.id} className="space-y-6">
                <h2 className="font-display text-2xl font-semibold border-b border-[#DFD4C4] pb-2">
                  {ch.title}
                </h2>
                {nodes.map((node) => (
                  <article key={node.id} className="space-y-3">
                    <h3 className="font-display text-lg font-semibold text-[#3B204A]">
                      {node.title}
                    </h3>
                    <div
                      className="story-prose text-sm leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: node.content }}
                    />
                    {node.choices.length > 0 && (
                      <div className="rounded-lg border border-[#D1C4B2] bg-[#EBE1D2]/60 p-3 text-xs text-[#4F435C]">
                        <strong>Branching Paths:</strong>
                        <ul className="list-disc pl-5 mt-1">
                          {node.choices.map((c) => {
                            const target = activeStory.nodes.find((x) => x.id === c.targetNodeId);
                            return (
                              <li key={c.id}>
                                {c.label} → <em>{target?.title || 'Unlinked'}</em>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
};
