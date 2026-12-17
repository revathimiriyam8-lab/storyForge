import React, { useState } from 'react';
import {
  BookMarked,
  Clock,
  Gem,
  Globe,
  MapPin,
  Plus,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Artifact,
  CharacterProfile,
  CharacterRelationship,
  Faction,
  GlossaryTerm,
  Story,
  TimelineEvent,
  WorldLocation,
  WorldProject,
} from '../types/story';
import { COVER_IMAGES } from '../data/seedStories';

interface WorldBuildingViewProps {
  ownerId: string;
  worlds: WorldProject[];
  activeWorldId: string | null;
  onSelectWorldId: (id: string) => void;
  onSaveWorld: (world: WorldProject) => void;
  onCreateWorld: (world: WorldProject) => void;
  activeStory: Story | null;
  onLinkWorldToStory: (worldId: string) => void;
}

type WorldTab =
  | 'characters'
  | 'locations'
  | 'timeline'
  | 'factions'
  | 'artifacts'
  | 'glossary';

export const WorldBuildingView: React.FC<WorldBuildingViewProps> = ({
  ownerId,
  worlds,
  activeWorldId,
  onSelectWorldId,
  onSaveWorld,
  onCreateWorld,
  activeStory,
  onLinkWorldToStory,
}) => {
  const world = worlds.find((w) => w.id === activeWorldId) || worlds[0] || null;
  const [tab, setTab] = useState<WorldTab>('characters');
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [creatingWorld, setCreatingWorld] = useState(false);
  const [newWorldName, setNewWorldName] = useState('');
  const [newWorldGenre, setNewWorldGenre] = useState('Dark Fantasy');

  // Relationship form
  const [relTargetId, setRelTargetId] = useState('');
  const [relType, setRelType] = useState('');
  const [relDesc, setRelDesc] = useState('');

  // Quick add forms for other tabs
  const [locName, setLocName] = useState('');
  const [locRegion, setLocRegion] = useState('');
  const [tlDate, setTlDate] = useState('');
  const [tlTitle, setTlTitle] = useState('');
  const [facName, setFacName] = useState('');
  const [facIdeology, setFacIdeology] = useState('');
  const [artName, setArtName] = useState('');
  const [artOrigin, setArtOrigin] = useState('');
  const [glTerm, setGlTerm] = useState('');
  const [glCategory, setGlCategory] = useState('Lore');
  const [glDef, setGlDef] = useState('');
  const [formError, setFormError] = useState('');

  const handleCreateWorld = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!newWorldName.trim()) {
      setFormError('Enter a name for the new world project.');
      return;
    }
    const now = new Date().toISOString();
    const w: WorldProject = {
      id: `world_${Date.now()}`,
      ownerId,
      name: newWorldName.trim(),
      genre: newWorldGenre.trim() || 'Speculative',
      era: 'First Era',
      summary: 'A living setting bible for your branching stories.',
      characters: [],
      locations: [],
      timeline: [],
      factions: [],
      artifacts: [],
      glossary: [],
      createdAt: now,
      updatedAt: now,
    };
    onCreateWorld(w);
    onSelectWorldId(w.id);
    setNewWorldName('');
    setCreatingWorld(false);
  };

  if (!world) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center space-y-4">
        <Globe className="w-10 h-10 text-[#E07A91] mx-auto" />
        <h1 className="font-display text-2xl font-semibold text-[#F3ECE1]">
          Create Your First World-Building Bible
        </h1>
        <form onSubmit={handleCreateWorld} className="flex items-center gap-2 justify-center">
          <input
            type="text"
            required
            value={newWorldName}
            onChange={(e) => setNewWorldName(e.target.value)}
            placeholder="World name..."
            className="rounded-lg border border-[#352A4B] bg-[#161120] px-3.5 py-2 text-sm text-[#F3ECE1]"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#C94A67] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            Create World
          </button>
        </form>
      </div>
    );
  }

  const activeChar =
    world.characters.find((c) => c.id === selectedCharId) || world.characters[0] || null;

  const updateWorld = (patch: Partial<WorldProject>) => {
    onSaveWorld({
      ...world,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddCharacter = () => {
    const newChar: CharacterProfile = {
      id: `char_${Date.now()}`,
      name: `New Character ${world.characters.length + 1}`,
      role: 'Supporting Figure',
      archetype: 'Observer',
      appearance: '',
      motivation: '',
