import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  GitBranch,
  Globe,
  RotateCcw,
  CheckCircle2,
  X,
} from 'lucide-react';
import { COVER_IMAGES, STORY_TEMPLATES } from '../data/seedStories';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'register', pendingTemplateId?: string) => void;
  onEnterDemo: (pendingTemplateId?: string) => void;
}

interface DemoNode {
  id: string;
  label: string;
  title: string;
  prose: string;
  trustDelta?: number;
  grantsKey?: boolean;
  isEnding?: boolean;
  endingKind?: string;
  choices: { label: string; nextId: string; requiresKey?: boolean }[];
}

const DEMO_NODES: Record<string, DemoNode> = {
  start: {
    id: 'start',
    label: 'Start',
    title: '01. The Wind-Scoured Steps',
    prose:
      'Velvet ash drifts across the basalt stairs as the crescent moon turns the shade of pressed roses. At the observatory gate, Chief Archivist Seraphina Mire raises an oil lamp against the mist.',
    choices: [
      { label: 'Present Julian’s torn tide-chart honestly', nextId: 'gallery' },
      { label: 'Slip past into the lower scriptorium', nextId: 'scriptorium' },
    ],
  },
  gallery: {
    id: 'gallery',
    label: 'Scene A',
    title: '02. The Whisper Gallery',
    prose:
      'Seraphina traces the vermilion ink on the margin notes. Recognizing her former apprentice’s hand, she unclips a notched brass cipher key from her plum wool coat.',
    trustDelta: 1,
    grantsKey: true,
    choices: [
      { label: 'Ascend to the Astrolabe Vault with the key', nextId: 'ending_meridian', requiresKey: true },
      { label: 'Climb straight to the roof parapet instead', nextId: 'ending_parapet' },
    ],
  },
  scriptorium: {
    id: 'scriptorium',
    label: 'Scene B',
    title: '02. The Sunken Scriptorium',
    prose:
      'You descend wet slate stairs beside copper map cylinders. Overhead, Magistrate Corin’s wardens lock the iron stairwell—forcing you toward the vault without Seraphina’s brass key.',
    choices: [
      { label: 'Force the Astrolabe Vault latch manually', nextId: 'ending_locked' },
      { label: 'Take the exterior service ladder to the parapet', nextId: 'ending_parapet' },
    ],
  },
  ending_meridian: {
    id: 'ending_meridian',
    label: 'Ending I',
    title: 'The Unsealed Meridian',
    prose:
      'The notched brass key turns with a resonant chime. You and Seraphina align the rose prism and flash the true tide warning across the archipelago—saving every coastal vessel before dawn.',
    isEnding: true,
    endingKind: 'Triumph Ending',
    choices: [],
  },
  ending_locked: {
    id: 'ending_locked',
    label: 'Ending II',
    title: 'Behind Iron Doors',
    prose:
      'Without the brass cipher key, the counterweighted lock holds fast. The dome shutters grind closed over the crimson eclipse, sealing the meridian records for another century.',
    isEnding: true,
    endingKind: 'Tragedy Ending',
    choices: [],
  },
  ending_parapet: {
    id: 'ending_parapet',
    label: 'Ending III',
    title: 'Lanterns on the Parapet',
    prose:
      'You ignite the emergency flares from the sleet-slick parapet. Townsfolk evacuate the wharves in time, though the vault archives remain unspoken beneath the spire.',
    isEnding: true,
    endingKind: 'Bittersweet Ending',
    choices: [],
  },
};

const FAQS = [
  {
    q: 'How does StoryForge store my stories and world-building bibles?',
    a: 'All manuscripts, node graphs, world-building bibles, revisions, and backups are saved directly in your browser using IndexedDB and LocalStorage. Nothing is sent to external servers or paid APIs.',
  },
  {
    q: 'Is local demo authentication secure for sensitive passwords?',
    a: 'No. Local demo authentication is strictly for workspace separation and demonstration inside your browser. Never reuse passwords from real accounts.',
  },
  {
    q: 'Does the branching engine validate broken paths and unreachable scenes?',
    a: 'Yes. StoryForge runs graph traversal from your Start node in real time to flag unreachable scenes, dead-end nodes, missing Start/Ending nodes, and unconfigured conditional checks.',
  },
  {
    q: 'Can I export or print my finished interactive story?',
    a: 'Yes. You can export complete stories as structured JSON, download individual chapters in Markdown or plain text, create studio backups, or generate a formatted printable manuscript.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth, onEnterDemo }) => {
  const [demoNodeId, setDemoNodeId] = useState<string>('start');
  const [demoHistory, setDemoHistory] = useState<string[]>(['start']);
  const [demoTrust, setDemoTrust] = useState<number>(0);
  const [demoHasKey, setDemoHasKey] = useState<boolean>(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
