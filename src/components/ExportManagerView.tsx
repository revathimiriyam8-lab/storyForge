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
