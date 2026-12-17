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
            </div>

            <div className="mt-10 pt-6 border-t border-[#2C233E] grid grid-cols-3 gap-6 text-sm">
              <div>
                <div className="font-mono-tabular text-lg font-semibold text-[#F3ECE1]">5 Node Types</div>
                <div className="text-xs text-[#9E92A8] mt-1">Start, Scene, Choice, Condition, Ending</div>
              </div>
              <div>
                <div className="font-mono-tabular text-lg font-semibold text-[#F3ECE1]">100% Local</div>
                <div className="text-xs text-[#9E92A8] mt-1">IndexedDB & LocalStorage persistence</div>
              </div>
              <div>
                <div className="font-mono-tabular text-lg font-semibold text-[#F3ECE1]">Zero API Keys</div>
                <div className="text-xs text-[#9E92A8] mt-1">Runs offline with full JSON export</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[340px] lg:min-h-[460px] rounded-xl overflow-hidden border border-[#2C233E] bg-[#161120]">
              <img
                src={COVER_IMAGES.hero}
                alt="Writer crafting a branching story manuscript under warm desk light"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E0B14]/85 via-[#0E0B14]/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#D6C9DF]">Featured Workspace</p>
                  <p className="font-display text-lg font-semibold text-[#F3ECE1]">
                    Manuscript Editor · Visual Node Canvas · Reader Preview
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Branching-Story Demonstration */}
      <section id="demo" className="border-t border-[#2C233E] bg-[#130F1C] py-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-sm font-medium text-[#E07A91] mb-2">Live Branching Sampler</p>
              <h2 className="font-display text-3xl font-semibold text-[#F3ECE1] tracking-tight">
                Test a conditional narrative path right here
              </h2>
            </div>
            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-2 self-start rounded-lg border border-[#3B2E52] bg-[#1A1426] px-4 py-2 text-xs font-medium text-[#F3ECE1] hover:border-[#D65A76] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Sampler
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Visual Graph Map */}
            <div className="lg:col-span-6 rounded-xl border border-[#2C233E] bg-[#0E0B14] p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-[#A89BB5] pb-4 border-b border-[#251D36]">
                <span>Branch Topology · The Observatory of Velvet Ash</span>
                <span className="font-mono-tabular">
                  Trust: {demoTrust} · Cipher Key: {demoHasKey ? 'Held' : 'None'}
                </span>
              </div>

              <div className="my-6">
                <svg viewBox="0 0 540 270" className="w-full h-auto" role="img" aria-label="Interactive story branching tree">
                  {/* Connector lines */}
                  <path d="M105 135 C 145 135, 155 65, 195 65" fill="none" stroke={demoHistory.includes('gallery') ? '#D65A76' : '#3A2E52'} strokeWidth="2.5" />
                  <path d="M105 135 C 145 135, 155 205, 195 205" fill="none" stroke={demoHistory.includes('scriptorium') ? '#D65A76' : '#3A2E52'} strokeWidth="2.5" />
                  <path d="M315 65 C 355 65, 365 40, 405 40" fill="none" stroke={demoHistory.includes('ending_meridian') ? '#D65A76' : '#3A2E52'} strokeWidth="2.5" />
                  <path d="M315 65 C 355 65, 365 135, 405 135" fill="none" stroke={demoHistory.includes('gallery') && demoHistory.includes('ending_parapet') ? '#D65A76' : '#3A2E52'} strokeWidth="2" />
                  <path d="M315 205 C 355 205, 365 135, 405 135" fill="none" stroke={demoHistory.includes('scriptorium') && demoHistory.includes('ending_parapet') ? '#D65A76' : '#3A2E52'} strokeWidth="2" />
                  <path d="M315 205 C 355 205, 365 230, 405 230" fill="none" stroke={demoHistory.includes('ending_locked') ? '#D65A76' : '#3A2E52'} strokeWidth="2.5" />

                  {[
                    { id: 'start', x: 15, y: 110, w: 90, h: 50, title: 'Start', sub: 'Steps' },
                    { id: 'gallery', x: 195, y: 40, w: 120, h: 50, title: 'Whisper Gallery', sub: '+Key' },
                    { id: 'scriptorium', x: 195, y: 180, w: 120, h: 50, title: 'Scriptorium', sub: 'Stealth' },
                    { id: 'ending_meridian', x: 405, y: 15, w: 120, h: 48, title: 'Ending I', sub: 'Unsealed' },
                    { id: 'ending_parapet', x: 405, y: 111, w: 120, h: 48, title: 'Ending III', sub: 'Parapet' },
                    { id: 'ending_locked', x: 405, y: 206, w: 120, h: 48, title: 'Ending II', sub: 'Locked' },
                  ].map((n) => {
                    const isActive = demoNodeId === n.id;
                    const wasVisited = demoHistory.includes(n.id);
                    return (
                      <g key={n.id}>
                        <rect
                          x={n.x}
                          y={n.y}
                          width={n.w}
                          height={n.h}
                          rx={8}
                          fill={isActive ? '#3B204A' : wasVisited ? '#221833' : '#161120'}
                          stroke={isActive ? '#D65A76' : wasVisited ? '#8A4E6E' : '#352A4B'}
                          strokeWidth={isActive ? 2 : 1}
                        />
                        <text x={n.x + 12} y={n.y + 22} fill="#F3ECE1" fontSize="11" fontWeight="600">
                          {n.title}
                        </text>
                        <text x={n.x + 12} y={n.y + 38} fill="#B8AEBF" fontSize="10">
                          {n.sub}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="text-xs text-[#9E92A8]">
                Active Path: {demoHistory.map((id) => DEMO_NODES[id].label).join(' → ')}
              </div>
            </div>

            {/* Interactive Scene Reader */}
            <div className="lg:col-span-6 rounded-xl border border-[#2C233E] bg-[#161120] p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-[#E07A91] mb-3">
                  <span>{activeNode.isEnding ? activeNode.endingKind : activeNode.label}</span>
                  <span className="text-[#9E92A8]">Interactive Reader Preview</span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#F3ECE1] mb-4">
                  {activeNode.title}
                </h3>
                <p className="text-base text-[#DDD4E4] leading-relaxed mb-8">
                  {activeNode.prose}
                </p>
              </div>

              {activeNode.choices.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#A89BB5]">Choose your next action</p>
                  {activeNode.choices.map((c) => (
                    <button
                      key={c.nextId}
                      type="button"
                      onClick={() => handleDemoChoice(c.nextId)}
                      className="w-full flex items-center justify-between gap-4 rounded-lg border border-[#3B2E52] bg-[#1E172C] px-4 py-3 text-left text-sm font-medium text-[#F3ECE1] hover:border-[#D65A76] hover:bg-[#291E3C] transition-colors cursor-pointer"
                    >
                      <span>{c.label}</span>
                      <ArrowRight className="w-4 h-4 text-[#E07A91] shrink-0" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-[#3B2E52] bg-[#1E172C] p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#F3ECE1]">Path Complete</p>
                    <p className="text-xs text-[#B8AEBF] mt-0.5">
                      Replay to discover the other two endings.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={resetDemo}
                    className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D65A76] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Play Again
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Storytelling Features - Asymmetric Editorial Bento */}
      <section id="features" className="mx-auto max-w-[1200px] px-6 py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[#E07A91] mb-2">Studio Capabilities</p>
          <h2 className="font-display text-3xl font-semibold text-[#F3ECE1] tracking-tight">
            Built for authors who treat interactive fiction as literature
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 rounded-xl border border-[#2C233E] bg-[#161120] p-7">
            <div className="flex items-center gap-3 text-xs font-medium text-[#E07A91] mb-3">
              <GitBranch className="w-4 h-4" />
              <span>01. Real Branching Engine & Graph Validation</span>
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#F3ECE1] mb-3">
              Visual node mapping that verifies every path
            </h3>
            <p className="text-sm text-[#C4BACD] leading-relaxed mb-6 max-w-xl">
              Connect Start, Scene, Choice, Condition, and Ending nodes with drag-and-drop handles. StoryForge runs live reachability checks from your opening scene to catch dead ends, orphan branches, and broken variable rules before readers ever encounter them.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-5 border-t border-[#261E37] text-xs text-[#B8AEBF]">
              <div>Undo & Redo history stack</div>
              <div>State variables & effects</div>
              <div>Unreachable node warnings</div>
            </div>
          </div>

          <div className="rounded-xl border border-[#2C233E] bg-[#161120] p-7">
            <div className="flex items-center gap-3 text-xs font-medium text-[#E07A91] mb-3">
              <BookOpen className="w-4 h-4" />
              <span>02. Rich Manuscript Editor</span>
            </div>
            <h3 className="font-display text-xl font-semibold text-[#F3ECE1] mb-3">
              Chapters, dialogue & revisions
            </h3>
            <p className="text-sm text-[#C4BACD] leading-relaxed">
              Format prose and dialogue blocks, tag linked characters inline, inspect revision snapshots, and track live word counts and reading-time estimates with automatic IndexedDB saving.
            </p>
          </div>

          <div className="rounded-xl border border-[#2C233E] bg-[#161120] p-7">
            <div className="flex items-center gap-3 text-xs font-medium text-[#E07A91] mb-3">
              <Globe className="w-4 h-4" />
              <span>03. Story Player & Reader Mode</span>
            </div>
            <h3 className="font-display text-xl font-semibold text-[#F3ECE1] mb-3">
              Playtest with live variable tracking
            </h3>
            <p className="text-sm text-[#C4BACD] leading-relaxed">
              Experience your narrative from Start to Ending in dark Midnight or warm Cream paper mode, watch conditions evaluate in real time, and track every ending you unlock.
            </p>
          </div>

          <div className="md:col-span-2 rounded-xl border border-[#2C233E] bg-[#161120] p-7">
            <div className="flex items-center gap-3 text-xs font-medium text-[#E07A91] mb-3">
              <CheckCircle2 className="w-4 h-4" />
              <span>04. Portable Ownership & Backups</span>
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#F3ECE1] mb-3">
              JSON exports, chapter files & printable manuscripts
            </h3>
            <p className="text-sm text-[#C4BACD] leading-relaxed max-w-xl">
              Your work never locks inside a proprietary cloud. Export complete stories as JSON, download individual chapters in Markdown or plain text, duplicate drafts, print clean book-style manuscripts, and restore full studio backups locally.
            </p>
          </div>
        </div>
      </section>

      {/* World-Building Preview */}
      <section id="worldbuilding" className="border-t border-[#2C233E] bg-[#130F1C] py-20">
        <div className="mx-auto max-w-[1200px] px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-[#2C233E] bg-[#161120] aspect-[3/4] max-w-sm mx-auto lg:mx-0">
              <img
                src={COVER_IMAGES.archivistPortrait}
                alt="Seraphina Mire character portrait in tailored plum coat holding a brass cipher key"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#E07A91] mb-2">World-Building Studio</p>
            <h2 className="font-display text-3xl font-semibold text-[#F3ECE1] tracking-tight mb-4">
              Keep every character, faction, and timeline aligned with your scenes
            </h2>
            <p className="text-base text-[#C4BACD] leading-relaxed mb-8">
              Build dedicated story bibles linked directly to your narrative nodes. Reference characters inside prose, map relationships, document historical eras, and track important artifacts across branching chapters.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-[#2C233E] pt-6">
              <div>
                <h3 className="text-sm font-semibold text-[#F3ECE1] mb-1">Character Profiles & Dynamics</h3>
                <p className="text-xs text-[#A89BB5] leading-relaxed">
                  Archetypes, motivations, character development arcs, and typed relationships between cast members.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#F3ECE1] mb-1">Locations & World Timelines</h3>
                <p className="text-xs text-[#A89BB5] leading-relaxed">
                  Sensory setting notes, regional landmarks, and chronological era milestones.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#F3ECE1] mb-1">Factions & Organizations</h3>
                <p className="text-xs text-[#A89BB5] leading-relaxed">
                  Ideologies, leadership hierarchies, territories, and shifting alliances.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#F3ECE1] mb-1">Artifacts & Story Glossary</h3>
                <p className="text-xs text-[#A89BB5] leading-relaxed">
                  Lore-rich objects, current holders, and categorized terminology reference.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Example Story Templates */}
      <section id="templates" className="mx-auto max-w-[1200px] px-6 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-sm font-medium text-[#E07A91] mb-2">Starter Templates</p>
            <h2 className="font-display text-3xl font-semibold text-[#F3ECE1] tracking-tight">
              Begin from a crafted branching foundation
            </h2>
          </div>
          <p className="text-sm text-[#A89BB5] max-w-md">
            Every template ships with complete chapters, variable logic, multiple endings, and linked world entries.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STORY_TEMPLATES.map((tpl) => {
            const sample = tpl.buildStory('preview');
            const endingCount = sample.nodes.filter((n) => n.type === 'ending').length;
            return (
              <article
                key={tpl.id}
                className="rounded-xl border border-[#2C233E] bg-[#161120] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#1E172C]">
                    <img
                      src={tpl.coverImage}
                      alt={tpl.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <div className="text-xs text-[#B8AEBF] mb-2">
                      {tpl.genre} · {sample.nodes.length} Nodes · {endingCount} Endings
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#F3ECE1] mb-2">
                      {tpl.title}
                    </h3>
                    <p className="text-sm text-[#B8AEBF] leading-relaxed">
                      {tpl.logline}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPreviewTemplateId(tpl.id)}
                    className="flex-1 rounded-lg border border-[#3B2E52] bg-[#1E172C] px-3 py-2 text-xs font-medium text-[#F3ECE1] hover:border-[#D65A76] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Read Excerpt
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterDemo(tpl.id)}
                    className="flex-1 rounded-lg bg-[#C94A67] px-3 py-2 text-xs font-semibold text-white hover:bg-[#D65A76] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Use Template
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-[#2C233E] bg-[#130F1C] py-20">
        <div className="mx-auto max-w-[840px] px-6">
          <div className="mb-10">
            <p className="text-sm font-medium text-[#E07A91] mb-2">Questions & Architecture</p>
            <h2 className="font-display text-3xl font-semibold text-[#F3ECE1] tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="divide-y divide-[#2C233E] border-y border-[#2C233E]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-base font-medium text-[#F3ECE1]">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#B8AEBF] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-[#B8AEBF] leading-relaxed pr-8">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#2C233E] bg-[#0E0B14] py-12">
        <div className="mx-auto max-w-[1200px] px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="font-display text-lg font-semibold text-[#F3ECE1]">StoryForge</div>
            <p className="text-xs text-[#9E92A8] mt-1">
              Interactive Story Creation Studio · Browser-local IndexedDB & LocalStorage Demo
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#B8AEBF]">
            <a href="#demo" className="hover:text-[#F3ECE1]">Demo</a>
            <a href="#features" className="hover:text-[#F3ECE1]">Capabilities</a>
            <a href="#templates" className="hover:text-[#F3ECE1]">Templates</a>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-[#F3ECE1] cursor-pointer"
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="text-[#E07A91] hover:text-[#F3ECE1] font-medium cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </footer>

      {/* Excerpt Modal */}
      {previewTemplate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={previewTemplate.title}
        >
          <div className="w-full max-w-xl rounded-xl border border-[#3B2E52] bg-[#161120] p-7">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-xs text-[#E07A91] mb-1">{previewTemplate.genre}</p>
                <h3 className="font-display text-2xl font-semibold text-[#F3ECE1]">
                  {previewTemplate.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTemplateId(null)}
                className="rounded-lg p-1.5 text-[#B8AEBF] hover:bg-[#241C34] hover:text-[#F3ECE1] cursor-pointer"
                aria-label="Close excerpt"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div
              className="story-prose text-sm text-[#DDD4E4] max-h-[45vh] overflow-y-auto pr-2 mb-6"
              dangerouslySetInnerHTML={{
                __html: previewTemplate.buildStory('preview').nodes[0]?.content || '',
              }}
            />
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2C233E]">
              <button
                type="button"
                onClick={() => setPreviewTemplateId(null)}
                className="rounded-lg border border-[#3B2E52] px-4 py-2 text-xs font-medium text-[#F3ECE1] hover:bg-[#241C34] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = previewTemplate.id;
                  setPreviewTemplateId(null);
                  onEnterDemo(id);
                }}
                className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
              >
                Clone into Studio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
