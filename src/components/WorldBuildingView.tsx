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
      developmentNotes: '',
      relationships: [],
    };
    updateWorld({ characters: [...world.characters, newChar] });
    setSelectedCharId(newChar.id);
  };

  const updateActiveChar = (patch: Partial<CharacterProfile>) => {
    if (!activeChar) return;
    updateWorld({
      characters: world.characters.map((c) => (c.id === activeChar.id ? { ...c, ...patch } : c)),
    });
  };

  const handleAddRelationship = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!activeChar || !relTargetId || !relType.trim()) {
      setFormError('Select a target character and specify the relationship type.');
      return;
    }
    const rel: CharacterRelationship = {
      id: `rel_${Date.now()}`,
      targetCharacterId: relTargetId,
      type: relType.trim(),
      description: relDesc.trim(),
    };
    updateActiveChar({ relationships: [...activeChar.relationships, rel] });
    setRelTargetId('');
    setRelType('');
    setRelDesc('');
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8 space-y-7">
      {/* Top World Selector & Summary */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#2C233E]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Select world project"
              value={world.id}
              onChange={(e) => onSelectWorldId(e.target.value)}
              className="rounded-lg border border-[#352A4B] bg-[#161120] px-3 py-2 font-display text-lg font-semibold text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
            >
              {worlds.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setCreatingWorld((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#352A4B] bg-[#161120] px-3 py-2 text-xs font-medium text-[#F3ECE1] hover:border-[#D65A76] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New World
            </button>
          </div>
          <p className="text-xs text-[#A89BB5]">
            {world.genre} · Era: {world.era}
          </p>
        </div>

        {activeStory && (
          <div className="flex items-center gap-3">
            {activeStory.worldId === world.id ? (
              <span className="text-xs text-[#6EE7B7]">
                Linked to active story "{activeStory.title}"
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onLinkWorldToStory(world.id)}
                className="rounded-lg bg-[#3B204A] border border-[#6E3B6E] px-3.5 py-2 text-xs font-medium text-[#F3ECE1] hover:bg-[#4D2960] cursor-pointer"
              >
                Link to "{activeStory.title}"
              </button>
            )}
          </div>
        )}
      </div>

      {creatingWorld && (
        <form
          onSubmit={handleCreateWorld}
          noValidate
          className="rounded-xl border border-[#352A4B] bg-[#161120] p-4 flex flex-wrap items-center gap-3"
        >
          <input
            type="text"
            required
            value={newWorldName}
            onChange={(e) => {
              setNewWorldName(e.target.value);
              setFormError('');
            }}
            placeholder="World title..."
            className="flex-1 min-w-[200px] rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
          />
          <input
            type="text"
            value={newWorldGenre}
            onChange={(e) => setNewWorldGenre(e.target.value)}
            placeholder="Genre..."
            className="w-44 rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Create Project
          </button>
        </form>
      )}

      {formError && (
        <div className="rounded-lg border border-[#9E3D56] bg-[#301622] px-4 py-2.5 text-xs text-[#F5C2CE]">
          {formError}
        </div>
      )}

      {/* World Summary Editable Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl border border-[#2C233E] bg-[#161120] p-5">
        <div>
          <label className="block text-xs text-[#9E92A8] mb-1">World Genre</label>
          <input
            type="text"
            value={world.genre}
            onChange={(e) => updateWorld({ genre: e.target.value })}
            className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-1.5 text-xs text-[#F3ECE1]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#9E92A8] mb-1">Historical Era</label>
          <input
            type="text"
            value={world.era}
            onChange={(e) => updateWorld({ era: e.target.value })}
            className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-1.5 text-xs text-[#F3ECE1]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#9E92A8] mb-1">Setting Premise</label>
          <input
            type="text"
            value={world.summary}
            onChange={(e) => updateWorld({ summary: e.target.value })}
            className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-1.5 text-xs text-[#F3ECE1]"
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#161120] p-1 border border-[#2C233E] w-fit">
        {(
          [
            { id: 'characters', label: `Characters (${world.characters.length})`, icon: Users },
            { id: 'locations', label: `Locations (${world.locations.length})`, icon: MapPin },
            { id: 'timeline', label: `Timeline (${world.timeline.length})`, icon: Clock },
            { id: 'factions', label: `Factions (${world.factions.length})`, icon: Shield },
            { id: 'artifacts', label: `Artifacts (${world.artifacts.length})`, icon: Gem },
            { id: 'glossary', label: `Glossary (${world.glossary.length})`, icon: BookMarked },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'bg-[#3B204A] text-[#F3ECE1]'
                  : 'text-[#A89BB5] hover:text-[#F3ECE1]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB: CHARACTERS & RELATIONSHIPS */}
      {tab === 'characters' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-xl border border-[#2C233E] bg-[#161120] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#E07A91]">Cast Roster</span>
              <button
                type="button"
                onClick={handleAddCharacter}
                className="inline-flex items-center gap-1 rounded bg-[#C94A67] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Character
              </button>
            </div>
            <div className="space-y-1.5">
              {world.characters.length === 0 ? (
                <p className="text-xs text-[#9E92A8] py-4">No characters created yet.</p>
              ) : (
                world.characters.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedCharId(ch.id)}
                    className={`w-full rounded-lg p-3 text-left transition-colors cursor-pointer ${
                      activeChar?.id === ch.id
                        ? 'bg-[#3B204A] border border-[#6E3B6E]'
                        : 'bg-[#110D19] border border-[#251D36] hover:border-[#4B3A66]'
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#F3ECE1]">{ch.name}</div>
                    <div className="text-xs text-[#A89BB5] mt-0.5">
                      {ch.role} · {ch.archetype}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-[#2C233E] bg-[#161120] p-6">
            {activeChar ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    {activeChar.portraitUrl ? (
                      <img
                        src={activeChar.portraitUrl}
                        alt={activeChar.name}
                        referrerPolicy="no-referrer"
                        className="w-16 h-20 rounded-lg object-cover border border-[#352A4B]"
                      />
                    ) : (
                      <div className="w-16 h-20 rounded-lg border border-[#352A4B] bg-[#241B35] flex items-center justify-center font-display text-lg font-semibold text-[#E07A91]">
                        {activeChar.name
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((p) => p[0] || '')
                          .join('')
                          .toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#F3ECE1]">
                        {activeChar.name}
                      </h2>
                      <p className="text-xs text-[#E07A91]">{activeChar.role}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <select
                          aria-label="Character portrait"
                          value={activeChar.portraitUrl || ''}
                          onChange={(e) =>
                            updateActiveChar({ portraitUrl: e.target.value || undefined })
                          }
                          className="rounded border border-[#352A4B] bg-[#0E0B14] px-2 py-1 text-[11px] text-[#D6C9DF]"
                        >
                          <option value="">Monogram Initials</option>
                          <option value={COVER_IMAGES.archivistPortrait}>Archivist Portrait</option>
                          <option value={COVER_IMAGES.hero}>Study Desk Portrait</option>
                          <option value={COVER_IMAGES.obsidianCrown}>Observatory Scene</option>
                          <option value={COVER_IMAGES.glassHarbor}>Lantern Harbor Scene</option>
                          <option value={COVER_IMAGES.velvetOrbit}>Orbital Deck Scene</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = world.characters.filter((c) => c.id !== activeChar.id);
                      updateWorld({ characters: next });
                      setSelectedCharId(next[0]?.id || null);
                    }}
                    className="rounded-lg border border-[#6E2D40] p-2 text-[#F5C2CE] hover:bg-[#3A1C2A] cursor-pointer"
                    title="Delete character"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-[#B8AEBF] mb-1">Name</label>
                    <input
                      type="text"
                      value={activeChar.name}
                      onChange={(e) => updateActiveChar({ name: e.target.value })}
                      className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#B8AEBF] mb-1">Role</label>
                    <input
                      type="text"
                      value={activeChar.role}
                      onChange={(e) => updateActiveChar({ role: e.target.value })}
                      className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#B8AEBF] mb-1">Archetype</label>
                    <input
                      type="text"
                      value={activeChar.archetype}
                      onChange={(e) => updateActiveChar({ archetype: e.target.value })}
                      className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#B8AEBF] mb-1">Appearance & Mannerisms</label>
                    <textarea
                      rows={3}
                      value={activeChar.appearance}
                      onChange={(e) => updateActiveChar({ appearance: e.target.value })}
                      className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#B8AEBF] mb-1">Core Motivation</label>
                    <textarea
                      rows={3}
                      value={activeChar.motivation}
                      onChange={(e) => updateActiveChar({ motivation: e.target.value })}
                      className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#B8AEBF] mb-1">
                    Character Development Notes & Branching Arc
                  </label>
                  <textarea
                    rows={3}
                    value={activeChar.developmentNotes}
                    onChange={(e) => updateActiveChar({ developmentNotes: e.target.value })}
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
                  />
                </div>

                {/* Character Relationships */}
                <div className="pt-5 border-t border-[#2C233E] space-y-4">
                  <h3 className="text-sm font-semibold text-[#E07A91]">
                    Character Relationships
                  </h3>
                  {activeChar.relationships.length === 0 ? (
                    <p className="text-xs text-[#9E92A8]">No relationships mapped yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {activeChar.relationships.map((rel) => {
                        const target = world.characters.find((c) => c.id === rel.targetCharacterId);
                        return (
                          <div
                            key={rel.id}
                            className="rounded-lg border border-[#2C233E] bg-[#0E0B14] p-3 flex items-start justify-between gap-4"
                          >
                            <div>
                              <div className="text-xs font-semibold text-[#F3ECE1]">
                                {target?.name || 'Unknown Character'} ·{' '}
                                <span className="text-[#E07A91]">{rel.type}</span>
                              </div>
                              <p className="text-xs text-[#A89BB5] mt-1">{rel.description}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveChar({
                                  relationships: activeChar.relationships.filter((r) => r.id !== rel.id),
                                })
                              }
                              className="text-[#9E92A8] hover:text-[#FCA5A5] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {world.characters.length > 1 && (
                    <form onSubmit={handleAddRelationship} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
                      <select
                        value={relTargetId}
                        onChange={(e) => setRelTargetId(e.target.value)}
                        className="rounded-lg border border-[#352A4B] bg-[#0E0B14] px-2.5 py-2 text-xs text-[#F3ECE1]"
                      >
                        <option value="">Related character...</option>
                        {world.characters
                          .filter((c) => c.id !== activeChar.id)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                      </select>
                      <input
                        type="text"
                        value={relType}
                        onChange={(e) => setRelType(e.target.value)}
                        placeholder="Relation (e.g. Rival)"
                        className="rounded-lg border border-[#352A4B] bg-[#0E0B14] px-2.5 py-2 text-xs text-[#F3ECE1]"
                      />
                      <input
                        type="text"
                        value={relDesc}
                        onChange={(e) => setRelDesc(e.target.value)}
                        placeholder="Dynamic summary..."
                        className="rounded-lg border border-[#352A4B] bg-[#0E0B14] px-2.5 py-2 text-xs text-[#F3ECE1]"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#3B204A] px-3 py-2 text-xs font-semibold text-[#F3ECE1] hover:bg-[#522D66] cursor-pointer"
                      >
                        Add Link
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-xs text-[#9E92A8]">
                Select or add a character on the left to build their profile.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: LOCATIONS */}
      {tab === 'locations' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!locName.trim()) return;
              const loc: WorldLocation = {
                id: `loc_${Date.now()}`,
                name: locName.trim(),
                region: locRegion.trim() || 'Central Territory',
                atmosphere: '',
                description: '',
                notableFeatures: '',
              };
              updateWorld({ locations: [...world.locations, loc] });
              setLocName('');
              setLocRegion('');
            }}
            className="flex flex-wrap gap-3 rounded-xl border border-[#2C233E] bg-[#161120] p-4"
          >
            <input
              type="text"
              required
              value={locName}
              onChange={(e) => setLocName(e.target.value)}
              placeholder="Location name..."
              className="flex-1 min-w-[180px] rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
            />
            <input
              type="text"
              value={locRegion}
              onChange={(e) => setLocRegion(e.target.value)}
              placeholder="Region / District..."
              className="w-52 rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Add Location
            </button>
          </form>

          {world.locations.length === 0 ? (
            <div className="rounded-xl border border-[#2C233E] bg-[#161120] p-8 text-center text-xs text-[#9E92A8]">
              No locations documented in {world.name} yet. Add a landmark or district above.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {world.locations.map((loc) => (
                <div key={loc.id} className="rounded-xl border border-[#2C233E] bg-[#161120] p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#F3ECE1]">{loc.name}</h3>
                      <p className="text-xs text-[#E07A91]">{loc.region}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateWorld({ locations: world.locations.filter((x) => x.id !== loc.id) })
                      }
                      className="text-[#9E92A8] hover:text-[#FCA5A5] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={loc.atmosphere}
                    onChange={(e) =>
                      updateWorld({
                        locations: world.locations.map((x) =>
                          x.id === loc.id ? { ...x, atmosphere: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Sensory atmosphere..."
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-1.5 text-xs text-[#F3ECE1]"
                  />
                  <textarea
                    rows={3}
                    value={loc.description}
                    onChange={(e) =>
                      updateWorld({
                        locations: world.locations.map((x) =>
                          x.id === loc.id ? { ...x, description: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Architectural and historical description..."
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: TIMELINE */}
      {tab === 'timeline' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!tlTitle.trim()) return;
              const ev: TimelineEvent = {
                id: `tl_${Date.now()}`,
                dateLabel: tlDate.trim() || 'Undated Era',
                title: tlTitle.trim(),
                description: '',
                significance: '',
              };
              updateWorld({ timeline: [...world.timeline, ev] });
              setTlDate('');
              setTlTitle('');
            }}
            className="flex flex-wrap gap-3 rounded-xl border border-[#2C233E] bg-[#161120] p-4"
          >
            <input
              type="text"
              value={tlDate}
              onChange={(e) => setTlDate(e.target.value)}
              placeholder="Date / Era (e.g. Year 412)"
              className="w-48 rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
            />
            <input
              type="text"
              required
              value={tlTitle}
              onChange={(e) => setTlTitle(e.target.value)}
              placeholder="Historical event title..."
              className="flex-1 min-w-[200px] rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Add Event
            </button>
          </form>

          {world.timeline.length === 0 ? (
            <div className="rounded-xl border border-[#2C233E] bg-[#161120] p-8 text-center text-xs text-[#9E92A8]">
              No timeline events recorded yet. Add an era milestone above to track history.
            </div>
          ) : (
            <div className="space-y-4">
              {world.timeline.map((ev) => (
                <div key={ev.id} className="rounded-xl border border-[#2C233E] bg-[#161120] p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono-tabular text-[#E07A91]">{ev.dateLabel}</div>
                      <h3 className="font-display text-lg font-semibold text-[#F3ECE1]">{ev.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateWorld({ timeline: world.timeline.filter((x) => x.id !== ev.id) })
                      }
                      className="text-[#9E92A8] hover:text-[#FCA5A5] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={ev.description}
                    onChange={(e) =>
                      updateWorld({
                        timeline: world.timeline.map((x) =>
                          x.id === ev.id ? { ...x, description: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="What transpired during this event..."
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
                  />
                  <input
                    type="text"
                    value={ev.significance}
                    onChange={(e) =>
                      updateWorld({
                        timeline: world.timeline.map((x) =>
                          x.id === ev.id ? { ...x, significance: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Narrative consequence for your story..."
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-1.5 text-xs text-[#F3ECE1]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: FACTIONS */}
      {tab === 'factions' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!facName.trim()) return;
              const fac: Faction = {
                id: `fac_${Date.now()}`,
                name: facName.trim(),
                ideology: facIdeology.trim(),
                leadership: '',
                territory: '',
                alliesAndRivals: '',
              };
              updateWorld({ factions: [...world.factions, fac] });
              setFacName('');
              setFacIdeology('');
            }}
            className="flex flex-wrap gap-3 rounded-xl border border-[#2C233E] bg-[#161120] p-4"
          >
            <input
              type="text"
              required
              value={facName}
              onChange={(e) => setFacName(e.target.value)}
              placeholder="Faction or guild name..."
              className="w-56 rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
            />
            <input
              type="text"
              value={facIdeology}
              onChange={(e) => setFacIdeology(e.target.value)}
              placeholder="Core ideology or mandate..."
              className="flex-1 min-w-[200px] rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Add Faction
            </button>
          </form>

          {world.factions.length === 0 ? (
            <div className="rounded-xl border border-[#2C233E] bg-[#161120] p-8 text-center text-xs text-[#9E92A8]">
              No factions or organizations created yet. Add one above to track alliances and rivalries.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {world.factions.map((fac) => (
                <div key={fac.id} className="rounded-xl border border-[#2C233E] bg-[#161120] p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <h3 className="font-display text-lg font-semibold text-[#F3ECE1]">{fac.name}</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateWorld({ factions: world.factions.filter((x) => x.id !== fac.id) })
                      }
                      className="text-[#9E92A8] hover:text-[#FCA5A5] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={fac.ideology}
                    onChange={(e) =>
                      updateWorld({
                        factions: world.factions.map((x) =>
                          x.id === fac.id ? { ...x, ideology: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Ideology..."
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={fac.leadership}
                      onChange={(e) =>
                        updateWorld({
                          factions: world.factions.map((x) =>
                            x.id === fac.id ? { ...x, leadership: e.target.value } : x
                          ),
                        })
                      }
                      placeholder="Leadership"
                      className="rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-1.5 text-xs text-[#F3ECE1]"
                    />
                    <input
                      type="text"
                      value={fac.territory}
                      onChange={(e) =>
                        updateWorld({
                          factions: world.factions.map((x) =>
                            x.id === fac.id ? { ...x, territory: e.target.value } : x
                          ),
                        })
                      }
                      placeholder="Territory"
                      className="rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-1.5 text-xs text-[#F3ECE1]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: ARTIFACTS */}
      {tab === 'artifacts' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!artName.trim()) return;
              const art: Artifact = {
                id: `art_${Date.now()}`,
                name: artName.trim(),
                origin: artOrigin.trim(),
                properties: '',
                currentHolder: '',
                lore: '',
              };
              updateWorld({ artifacts: [...world.artifacts, art] });
              setArtName('');
              setArtOrigin('');
            }}
            className="flex flex-wrap gap-3 rounded-xl border border-[#2C233E] bg-[#161120] p-4"
          >
            <input
              type="text"
              required
              value={artName}
              onChange={(e) => setArtName(e.target.value)}
              placeholder="Object or artifact name..."
              className="w-56 rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
            />
            <input
              type="text"
              value={artOrigin}
              onChange={(e) => setArtOrigin(e.target.value)}
              placeholder="Origin / Maker..."
              className="flex-1 min-w-[200px] rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Add Artifact
            </button>
          </form>

          {world.artifacts.length === 0 ? (
            <div className="rounded-xl border border-[#2C233E] bg-[#161120] p-8 text-center text-xs text-[#9E92A8]">
              No objects or artifacts cataloged yet. Add key narrative items above.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {world.artifacts.map((art) => (
                <div key={art.id} className="rounded-xl border border-[#2C233E] bg-[#161120] p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#F3ECE1]">{art.name}</h3>
                      <p className="text-xs text-[#E07A91]">{art.origin}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateWorld({ artifacts: world.artifacts.filter((x) => x.id !== art.id) })
                      }
                      className="text-[#9E92A8] hover:text-[#FCA5A5] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={art.currentHolder}
                    onChange={(e) =>
                      updateWorld({
                        artifacts: world.artifacts.map((x) =>
                          x.id === art.id ? { ...x, currentHolder: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Current holder..."
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-1.5 text-xs text-[#F3ECE1]"
                  />
                  <textarea
                    rows={2}
                    value={art.properties}
                    onChange={(e) =>
                      updateWorld({
                        artifacts: world.artifacts.map((x) =>
                          x.id === art.id ? { ...x, properties: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Properties & story significance..."
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: GLOSSARY */}
      {tab === 'glossary' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!glTerm.trim() || !glDef.trim()) return;
              const entry: GlossaryTerm = {
                id: `gl_${Date.now()}`,
                term: glTerm.trim(),
                category: glCategory.trim() || 'General',
                definition: glDef.trim(),
              };
              updateWorld({ glossary: [...world.glossary, entry] });
              setGlTerm('');
              setGlDef('');
            }}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-xl border border-[#2C233E] bg-[#161120] p-4"
          >
            <input
              type="text"
              required
              value={glTerm}
              onChange={(e) => setGlTerm(e.target.value)}
              placeholder="Term..."
              className="rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
            />
            <input
              type="text"
              value={glCategory}
              onChange={(e) => setGlCategory(e.target.value)}
              placeholder="Category..."
              className="rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
            />
            <input
              type="text"
              required
              value={glDef}
              onChange={(e) => setGlDef(e.target.value)}
              placeholder="Definition..."
              className="rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-xs text-[#F3ECE1]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Add Term
            </button>
          </form>

          {world.glossary.length === 0 ? (
            <div className="rounded-xl border border-[#2C233E] bg-[#161120] p-8 text-center text-xs text-[#9E92A8]">
              No glossary entries yet. Add world terminology and definitions above.
            </div>
          ) : (
            <div className="divide-y divide-[#2C233E] rounded-xl border border-[#2C233E] bg-[#161120]">
              {world.glossary.map((g) => (
                <div key={g.id} className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-[#F3ECE1]">
                      {g.term} <span className="text-xs font-normal text-[#E07A91]">· {g.category}</span>
                    </div>
                    <p className="text-xs text-[#B8AEBF] mt-1">{g.definition}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateWorld({ glossary: world.glossary.filter((x) => x.id !== g.id) })
                    }
                    className="text-[#9E92A8] hover:text-[#FCA5A5] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
