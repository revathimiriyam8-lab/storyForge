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
  const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(null);

  const activeNode = DEMO_NODES[demoNodeId];

  const handleDemoChoice = (nextId: string) => {
    const nextNode = DEMO_NODES[nextId];
    if (!nextNode) return;
    if (nextNode.trustDelta) setDemoTrust((t) => t + nextNode.trustDelta!);
    if (nextNode.grantsKey) setDemoHasKey(true);
    setDemoNodeId(nextId);
    setDemoHistory((h) => [...h, nextId]);
  };

  const resetDemo = () => {
    setDemoNodeId('start');
    setDemoHistory(['start']);
    setDemoTrust(0);
    setDemoHasKey(false);
  };

  const previewTemplate = STORY_TEMPLATES.find((t) => t.id === previewTemplateId);

  return (
    <div className="min-h-screen bg-[#0E0B14] text-[#F3ECE1]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#2C233E] bg-[#0E0B14]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-xl font-semibold tracking-tight text-[#F3ECE1] whitespace-nowrap shrink-0"
          >
            StoryForge
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#B8AEBF]">
            <a
              href="#demo"
              className="hover:text-[#F3ECE1] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Interactive Demo
            </a>
            <a
              href="#features"
              className="hover:text-[#F3ECE1] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#worldbuilding"
              className="hover:text-[#F3ECE1] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              World-Building
            </a>
            <a
              href="#templates"
              className="hover:text-[#F3ECE1] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Templates
            </a>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-[#F3ECE1] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Log In
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="md:hidden text-xs font-medium text-[#D6C9DF] hover:text-[#F3ECE1] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="rounded-lg bg-[#C94A67] px-4 py-2 text-sm font-semibold text-white hover:bg-[#D65A76] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E16F89]"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Split */}
      <section id="top" className="mx-auto max-w-[1200px] px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-sm font-medium text-[#E07A91] mb-4">
                Interactive Story Creation Studio
              </p>
              <h1
                className="font-display font-semibold tracking-tight text-[#F3ECE1] leading-[1.08] mb-6 max-w-xl"
                style={{ fontSize: 'clamp(2.5rem, 4.3vw, 3.85rem)', textWrap: 'balance' }}
              >
                Every Choice Creates a Story.
              </h1>
              <p className="text-base lg:text-lg text-[#C4BACD] leading-relaxed max-w-xl mb-8">
                Write multi-chapter manuscripts, map conditional branching graphs on an interactive node canvas, organize living world-building bibles, and playtest every ending offline in your browser.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C94A67] px-6 py-3 text-sm font-semibold text-white hover:bg-[#D65A76] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onEnterDemo()}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#3B2E52] bg-[#161120] px-5 py-3 text-sm font-medium text-[#F3ECE1] hover:border-[#D65A76]/60 hover:bg-[#1E172C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Instant Demo
                </button>
              </div>
