import { Story, StoryFolder, WorldProject } from '../types/story';

export const COVER_IMAGES = {
  hero: '/src/assets/images/hero_storyforge_studio_1797395837257.jpg',
  obsidianCrown: '/src/assets/images/template_obsidian_crown_1797395836259.jpg',
  glassHarbor: '/src/assets/images/template_glass_harbor_1797395836403.jpg',
  velvetOrbit: '/src/assets/images/template_velvet_orbit_1797395837935.jpg',
  archivistPortrait: '/src/assets/images/world_character_portrait_1797395838927.jpg',
};

export interface StoryTemplateSpec {
  id: string;
  title: string;
  subtitle: string;
  genre: string;
  logline: string;
  coverImage: string;
  buildStory: (ownerId: string, worldId?: string) => Story;
}

export function createSeedWorlds(ownerId: string): WorldProject[] {
  const now = new Date().toISOString();
  const world1: WorldProject = {
    id: `world_velvet_${ownerId}`,
    ownerId,
    name: 'The Ash Meridian',
    genre: 'Gothic Fantasy',
    era: 'Late Clockwork Regency',
    summary:
      'A high-altitude archipelago of volcanic spires where glass-domed observatories chart eclipse tides and silenced royal treaties.',
    createdAt: now,
    updatedAt: now,
    characters: [
      {
        id: 'char_seraphina',
        name: 'Seraphina Mire',
        role: 'Chief Archivist',
        archetype: 'Reluctant Keeper',
        appearance: 'Silver-streaked hair, tailored plum wool coat, ink-stained cuffs, carries a notched brass cipher key.',
        motivation: 'Prevent the Observatory Concordat from erasing the southern tide charts.',
        developmentNotes: 'Starts guarded and formal; reveals warmth only when the protagonist demonstrates honesty about the missing ledger.',
        portraitUrl: COVER_IMAGES.archivistPortrait,
        relationships: [
          {
            id: 'rel_1',
            targetCharacterId: 'char_julian',
            type: 'Estranged Mentor',
            description: 'Taught Julian star-reckoning before his exile from the High Spire.',
          },
        ],
      },
      {
        id: 'char_julian',
        name: 'Julian Vance',
        role: 'Disgraced Astronomer',
        archetype: 'Truth Seeker',
        appearance: 'Weathered velvet waistcoat, brass sextant slung across his shoulder, sharp hazel eyes.',
        motivation: 'Prove that the crimson eclipse is cyclical rather than an omen of war.',
        developmentNotes: 'Responds well to direct evidence; becomes defensive if pressed about the 1842 fire.',
        relationships: [
          {
            id: 'rel_2',
            targetCharacterId: 'char_seraphina',
            type: 'Former Apprentice',
            description: 'Still respects Seraphina despite their public split over the vault records.',
          },
        ],
      },
      {
        id: 'char_corin',
        name: 'Magistrate Corin',
        role: 'Chancellor of Bells',
        archetype: 'Pragmatic Politician',
        appearance: 'Midnight brocade cape fastened with a silver crescent clasp.',
        motivation: 'Maintain civic calm at any cost—even by sealing the lower archives.',
        developmentNotes: 'Antagonist only if the protagonist refuses compromise during the midnight hearing.',
        relationships: [],
      },
    ],
    locations: [
      {
        id: 'loc_observatory',
        name: 'Spire of Velvet Ash',
        region: 'Northern Basalt Ridge',
        atmosphere: 'Cold mountain wind, ozone, oil lamps humming against leaded glass.',
        description: 'A seven-story gothic observatory built into a dormant caldera rim, housing a counterweighted brass telescope.',
        notableFeatures: 'Pendulum stairwell, whisper gallery, and the sealed Astrolabe Vault.',
      },
      {
        id: 'loc_catacombs',
        name: 'The Sunken Scriptorium',
        region: 'Beneath Spire Courtyard',
        atmosphere: 'Damp slate, cedar smoke, echoes of dripping rainwater.',
        description: 'Vaulted stone chambers where pre-treaty maritime star maps are stored in copper cylinders.',
        notableFeatures: 'Floodgate lever and bronze lantern alcoves.',
      },
    ],
    timeline: [
      {
        id: 'tl_1',
        dateLabel: 'Year 412 of the Meridian',
        title: 'Founding of the Observatory Concordat',
        description: 'Seven coastal baronies pooled silver to erect the Spire and standardize navigation charts.',
        significance: 'Established the legal authority of the Chief Archivist.',
      },
      {
        id: 'tl_2',
        dateLabel: 'Year 489 — The Red Winter',
        title: 'The Great Vault Sealing',
        description: 'Following a disputed eclipse prediction, the lower scriptorium was bricked over by order of the Chancellor.',
        significance: 'Created the rift between Seraphina and Julian.',
      },
    ],
    factions: [
      {
        id: 'fac_1',
