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
        name: 'Order of the Rose Lens',
        ideology: 'Unrestricted empirical observation of the heavens regardless of political fallout.',
        leadership: 'Guided by a rotating trio of senior astronomers.',
        territory: 'Upper Spire Dome & Signal Towers',
        alliesAndRivals: 'Allied with Maritime Guilds; frequently clashes with the Chancellery.',
      },
      {
        id: 'fac_2',
        name: 'The Bell Chancellery',
        ideology: 'Order through curated public knowledge and strict curfew decrees.',
        leadership: 'Magistrate Corin',
        territory: 'Lower Citadel & Harbor Customs',
        alliesAndRivals: 'Backed by merchant insurers; suspicious of independent archivists.',
      },
    ],
    artifacts: [
      {
        id: 'art_1',
        name: 'Notched Brass Cipher Key',
        origin: 'Forged during the founding of the Concordat in Year 412.',
        properties: 'Unlocks the counterweighted star-vault and aligns the copper meridian plates.',
        currentHolder: 'Seraphina Mire',
        lore: 'Said to be cast from the melted bell of the first sunken lighthouse.',
      },
    ],
    glossary: [
      {
        id: 'gl_1',
        term: 'Eclipse Tide',
        category: 'Astronomy',
        definition: 'A rare bi-century surge caused by lunar perigee aligning with volcanic thermal vents.',
      },
      {
        id: 'gl_2',
        term: 'Velvet Ash',
        category: 'Geology',
        definition: 'Fine dark-plum pumice dust that settles over the northern ridges after winter tremors.',
      },
    ],
  };

  const world2: WorldProject = {
    id: `world_harbor_${ownerId}`,
    ownerId,
    name: 'Glass Harbor District',
    genre: 'Literary Noir',
    era: '1934 Coastal Fog',
    summary:
      'A rain-slicked port city of iron drawbridges, lantern-lit piers, and shipping syndicates hiding wartime cargo logs.',
    createdAt: now,
    updatedAt: now,
    characters: [
      {
        id: 'char_elena',
        name: 'Detective Elena Marlow',
        role: 'Harbor Investigator',
        archetype: 'Dogged Realist',
        appearance: 'Charcoal trench coat, pocket notebook damp from sea spray.',
        motivation: 'Locate the missing lighthouse keeper before the morning freighter departs.',
        developmentNotes: 'Notices micro-details in speech; keeps emotional distance.',
        relationships: [],
      },
    ],
    locations: [
      {
        id: 'loc_pier9',
        name: 'Pier Nine & Lantern Walk',
        region: 'East Breakwater',
        atmosphere: 'Salt mist, groaning timber pilings, amber oil lanterns swinging in the swell.',
        description: 'A mile-long wooden jetty connecting customs warehouses to the outer beacon.',
        notableFeatures: 'Harbormaster shed and sunken mooring bell.',
      },
    ],
    timeline: [
      {
        id: 'tl_harbor_1',
        dateLabel: 'November 14, 1934',
        title: 'The Blackout at Beacon Point',
        description: 'The harbor beacon went dark for nineteen minutes during an incoming fog bank.',
        significance: 'Inciting incident of the Glass Harbor inquiry.',
      },
    ],
    factions: [
      {
        id: 'fac_harbor_1',
        name: 'Breakwater Stevedores Union',
        ideology: 'Protect dockworker safety against night-shift smuggling.',
        leadership: 'Steward Tomas',
        territory: 'Piers Four through Eleven',
        alliesAndRivals: 'Distrusts Customs Office.',
      },
    ],
    artifacts: [
      {
        id: 'art_harbor_1',
        name: 'Waterproof Manifest Ledger',
        origin: 'Customs Office Vault',
        properties: 'Contains coded tonnage figures for ships that never docked officially.',
        currentHolder: 'Missing',
        lore: 'Bound in oiled plum canvas.',
      },
    ],
    glossary: [
      {
        id: 'gl_harbor_1',
        term: 'Lantern Signal',
        category: 'Maritime Code',
        definition: 'Three low swings with a red-tinted lens indicating an unscheduled midnight drop.',
      },
    ],
  };

  return [world1, world2];
}

export const STORY_TEMPLATES: StoryTemplateSpec[] = [
  {
    id: 'tpl_observatory',
    title: 'The Observatory of Velvet Ash',
    subtitle: 'A Gothic Branching Mystery',
    genre: 'Gothic Fantasy',
    logline:
      'On the night of the crimson eclipse, you ascend the Spire of Velvet Ash to recover a sealed star-ledger before the Chancellor locks the dome forever.',
    coverImage: COVER_IMAGES.obsidianCrown,
    buildStory: (ownerId, worldId) => {
      const now = new Date().toISOString();
      return {
        id: `story_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId,
        title: 'The Observatory of Velvet Ash',
        subtitle: 'A Gothic Branching Mystery',
        genre: 'Gothic Fantasy',
        logline:
          'On the night of the crimson eclipse, you ascend the Spire of Velvet Ash to recover a sealed star-ledger before the Chancellor locks the dome forever.',
        coverImage: COVER_IMAGES.obsidianCrown,
        folderId: 'folder_published',
        isFavorite: true,
        status: 'completed',
        worldId,
        completedEndingIds: [],
        createdAt: now,
        updatedAt: now,
        variables: [
          {
            id: 'var_trust',
            name: 'archivistTrust',
            type: 'number',
            initialValue: 0,
            description: 'Measure of Seraphina Mire’s confidence in your motives.',
          },
          {
            id: 'var_key',
            name: 'hasCipherKey',
            type: 'boolean',
            initialValue: false,
            description: 'Whether you possess the notched brass cipher key.',
          },
        ],
        chapters: [
          {
            id: 'ch_1',
            title: 'Chapter I: Ascent Under the Rose Moon',
            order: 1,
            summary: 'Arrival at the obsidian steps and first encounter with Seraphina.',
          },
          {
            id: 'ch_2',
            title: 'Chapter II: The Counterweight Vault',
            order: 2,
            summary: 'Navigating the scriptorium and facing the eclipse reckoning.',
          },
        ],
        nodes: [
          {
            id: 'n_start',
            type: 'start',
            title: 'The Wind-Scoured Steps',
            chapterId: 'ch_1',
            sceneDescription: 'Opening arrival at the base of the Spire as velvet ash falls like snow.',
            notes: 'Establish sensory atmosphere and the ticking clock of the eclipse.',
            characterIds: ['char_seraphina'],
            locationId: 'loc_observatory',
            position: { x: 60, y: 180 },
            content:
              '<p>Fine plum-dark ash drifts across the basalt steps as the crescent moon turns the color of pressed roses. Above you, the brass dome of the Spire of Velvet Ash groans against the rising gale.</p><p>At the iron threshold stands <span class="character-mention">@Seraphina Mire</span>, lantern raised against the mist, her gloved fingers resting on the hilt of a notched brass key.</p><blockquote>"You are late," Seraphina says quietly. "The Chancellor’s bells ring in twenty minutes. Tell me plainly why you climbed here tonight."</blockquote>',
            choices: [
              {
                id: 'c_start_1',
                label: 'Show her Julian’s torn tide-chart in good faith',
                targetNodeId: 'n_trust_scene',
                effects: [
                  { id: 'e1', variable: 'archivistTrust', operation: 'increment', value: 1 },
                ],
              },
              {
                id: 'c_start_2',
                label: 'Slip past her into the shadow of the lower scriptorium',
                targetNodeId: 'n_catacomb_scene',
                effects: [],
              },
            ],
          },
          {
            id: 'n_trust_scene',
            type: 'scene',
            title: 'The Whisper Gallery',
            chapterId: 'ch_1',
            sceneDescription: 'Seraphina examines Julian’s chart under the gallery lamp.',
            notes: 'Reward honesty with lore and an opportunity to earn the key.',
            characterIds: ['char_seraphina', 'char_julian'],
            locationId: 'loc_observatory',
            position: { x: 380, y: 60 },
            content:
              '<p>Seraphina’s gaze softens as she traces the faded vermilion ink on Julian’s margin notes. For a heartbeat, the rigid posture of the Chief Archivist gives way to grief.</p><blockquote>"He always underlined the southern currents twice," she murmurs. "If the vault seals tonight, three harbor towns will flood at dawn."</blockquote><p>She unclips the notched brass cipher key from her wool coat and holds it between you.</p>',
            choices: [
              {
                id: 'c_trust_1',
                label: 'Accept the cipher key and swear to protect the archives',
                targetNodeId: 'n_dome_choice',
                effects: [
                  { id: 'e2', variable: 'hasCipherKey', operation: 'set', value: true },
                  { id: 'e3', variable: 'archivistTrust', operation: 'increment', value: 1 },
                ],
              },
              {
                id: 'c_trust_2',
                label: 'Leave the key with her and rush ahead to confront Corin',
                targetNodeId: 'n_dome_choice',
                effects: [],
              },
            ],
          },
          {
            id: 'n_catacomb_scene',
            type: 'scene',
            title: 'The Sunken Scriptorium',
            chapterId: 'ch_1',
            sceneDescription: 'Sneaking through the damp slate vaults beneath the tower.',
            notes: 'Alternative stealth route with a risky shortcut.',
            characterIds: ['char_corin'],
            locationId: 'loc_catacombs',
            position: { x: 380, y: 310 },
            content:
              '<p>You duck behind a fluted pillar and descend the wet slate stairs into the Sunken Scriptorium. Copper map cylinders glint beside tallow sconces.</p><p>Through the iron grate overhead, boots strike marble—<span class="character-mention">@Magistrate Corin</span> is already ascending toward the main telescope dome with his wardens.</p>',
            choices: [
              {
                id: 'c_cat_1',
                label: 'Pry open the emergency counterweight shaft to beat Corin upstairs',
                targetNodeId: 'n_dome_choice',
                effects: [],
              },
            ],
          },
          {
            id: 'n_dome_choice',
            type: 'choice',
            title: 'At the Astrolabe Vault',
            chapterId: 'ch_2',
            sceneDescription: 'Climactic decision before the eclipse reaches totality.',
            notes: 'Routes to a real Condition check on hasCipherKey and archivistTrust.',
            characterIds: ['char_seraphina', 'char_corin'],
            locationId: 'loc_observatory',
            position: { x: 710, y: 180 },
            content:
              '<p>The great brass telescope hums as clockwork gears engage overhead. Before you stands the oak-and-iron Astrolabe Vault, while footsteps echo up the spiral stair.</p><p>The eclipse shadow begins to kiss the rim of the rose moon. You have seconds to decide how to face what lies behind the vault door.</p>',
            choices: [
              {
                id: 'c_dome_1',
                label: 'Attempt to unlock the Astrolabe Vault directly',
                targetNodeId: 'n_cond_key',
              },
              {
                id: 'c_dome_2',
                label: 'Signal the harbor beacons manually from the roof parapet',
                targetNodeId: 'n_end_beacon',
              },
            ],
          },
          {
            id: 'n_cond_key',
            type: 'condition',
            title: 'Check: Brass Cipher Key',
            chapterId: 'ch_2',
            sceneDescription: 'Evaluates whether the protagonist earned the cipher key.',
            notes: 'Automatic conditional gate.',
            characterIds: [],
            position: { x: 1030, y: 110 },
            content: '<p>Evaluating vault access…</p>',
            choices: [],
            conditionRule: {
              variable: 'hasCipherKey',
              operator: 'eq',
              value: true,
              trueTargetId: 'n_end_triumph',
              falseTargetId: 'n_end_locked',
            },
          },
          {
            id: 'n_end_triumph',
            type: 'ending',
            title: 'Ending I: The Unsealed Meridian',
            chapterId: 'ch_2',
            endingTone: 'triumph',
            sceneDescription: 'With the brass key, the true star-charts are broadcast to the fleet.',
            notes: 'Best ending unlocked through trust.',
            characterIds: ['char_seraphina', 'char_julian'],
            locationId: 'loc_observatory',
            position: { x: 1350, y: 20 },
            content:
              '<p>The notched brass key turns with a resonant chime. Inside the velvet-lined alcove rest the original meridian plates, untouched since Year 489.</p><p>Together with <span class="character-mention">@Seraphina Mire</span>, you align the rose prism and flash the true tide warning across the archipelago. By dawn, every harbor vessel rides safely beyond the breakers.</p>',
            choices: [],
          },
          {
            id: 'n_end_locked',
            type: 'ending',
            title: 'Ending II: Behind Iron Doors',
            chapterId: 'ch_2',
            endingTone: 'tragedy',
            sceneDescription: 'Without the cipher key, Corin seals the dome before the charts can be read.',
            notes: 'Consequence of bypassing Seraphina’s trust.',
            characterIds: ['char_corin'],
            locationId: 'loc_observatory',
            position: { x: 1350, y: 195 },
            content:
              '<p>You wrench at the iron latch, but without the notched cipher key the counterweights lock fast. Heavy boots crest the stairwell as <span class="character-mention">@Magistrate Corin</span> steps into the lantern light.</p><p>The dome shutters grind closed over the rose moon, burying the warning inside another century of silence.</p>',
            choices: [],
          },
          {
            id: 'n_end_beacon',
            type: 'ending',
            title: 'Ending III: Lanterns on the Parapet',
            chapterId: 'ch_2',
            endingTone: 'bittersweet',
            sceneDescription: 'Sacrificing the vault archive to warn the coastal ships by hand.',
            notes: 'Bittersweet civic rescue ending.',
            characterIds: ['char_julian'],
            locationId: 'loc_observatory',
            position: { x: 1030, y: 340 },
            content:
              '<p>Leaving the vault untouched behind you, you climb onto the sleet-slick parapet and ignite the emergency signal flares. Rose-gold sparks arc over the basalt ridge.</p><p>The townsfolk heed the warning and evacuate the wharves—though the sealed records of the Concordat remain lost until another eclipse returns.</p>',
            choices: [],
          },
        ],
        revisions: [],
      };
    },
  },
  {
    id: 'tpl_harbor',
    title: 'Lanterns of Glass Harbor',
    subtitle: 'A Noir Pier Investigation',
    genre: 'Literary Noir',
    logline:
      'Nineteen minutes of blackout at Beacon Point leave a freighter vanished and a ledger waiting at the end of Pier Nine.',
    coverImage: COVER_IMAGES.glassHarbor,
    buildStory: (ownerId, worldId) => {
      const now = new Date().toISOString();
      return {
        id: `story_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId,
        title: 'Lanterns of Glass Harbor',
        subtitle: 'A Noir Pier Investigation',
        genre: 'Literary Noir',
        logline:
          'Nineteen minutes of blackout at Beacon Point leave a freighter vanished and a ledger waiting at the end of Pier Nine.',
        coverImage: COVER_IMAGES.glassHarbor,
        folderId: 'folder_drafts',
        isFavorite: false,
        status: 'draft',
        worldId,
        completedEndingIds: [],
        createdAt: now,
        updatedAt: now,
        variables: [
          {
            id: 'var_ledger',
            name: 'foundLedger',
            type: 'boolean',
            initialValue: false,
            description: 'Whether Elena recovered the waterproof manifest ledger.',
          },
        ],
        chapters: [
          {
            id: 'ch_h1',
            title: 'Part I: Low Tide on Pier Nine',
            order: 1,
            summary: 'Walking the lantern-lit boardwalk in freezing fog.',
          },
        ],
        nodes: [
          {
            id: 'hn_start',
            type: 'start',
            title: 'The Wet Planks of Pier Nine',
            chapterId: 'ch_h1',
            sceneDescription: 'Opening walk down the oil-lantern pier.',
            notes: 'Keep prose crisp and atmospheric.',
            characterIds: ['char_elena'],
            locationId: 'loc_pier9',
            position: { x: 80, y: 180 },
            content:
              '<p>Oil lanterns bleed warm rose-amber streaks across the rain-slick timber of Pier Nine. Out in the channel, the foghorn bellows every forty seconds like a wounded beast.</p><p>You adjust your collar and eye the harbormaster’s shed ahead—its padlock hangs open, swinging gently in the swell.</p>',
            choices: [
              {
                id: 'hc_1',
                label: 'Inspect the unlocked harbormaster shed first',
                targetNodeId: 'hn_shed',
              },
              {
                id: 'hc_2',
                label: 'Walk straight to the lighthouse catwalk',
                targetNodeId: 'hn_lighthouse',
              },
            ],
          },
          {
            id: 'hn_shed',
            type: 'scene',
            title: 'Inside the Harbormaster Shed',
            chapterId: 'ch_h1',
            sceneDescription: 'Searching the customs desk by pocket flashlight.',
            notes: 'Grants the manifest ledger clue.',
            characterIds: ['char_elena'],
            locationId: 'loc_pier9',
            position: { x: 410, y: 70 },
            content:
              '<p>Beneath a overturned coffee tin, your fingers brush oiled plum canvas—the missing waterproof manifest ledger. Three midnight entries are circled in red grease pencil.</p>',
            choices: [
              {
                id: 'hc_shed_next',
                label: 'Pocket the ledger and head up to the lighthouse',
                targetNodeId: 'hn_lighthouse',
                effects: [{ id: 'he_1', variable: 'foundLedger', operation: 'set', value: true }],
              },
            ],
          },
          {
            id: 'hn_lighthouse',
            type: 'choice',
            title: 'The Beacon Door',
            chapterId: 'ch_h1',
            sceneDescription: 'Confronting the shadow at the lighthouse threshold.',
            notes: 'Branch into conditional evidence check or quiet retreat.',
            characterIds: ['char_elena'],
            locationId: 'loc_pier9',
            position: { x: 720, y: 180 },
            content:
              '<p>At the base of the lighthouse, a lone figure in a soaked pea coat rests a brass lantern beside the iron door. Smoke curls from a fresh match.</p><blockquote>"You’re off your beat, Detective," a gravelly voice calls over the surf. "Nothing docked here tonight."</blockquote>',
            choices: [
              {
                id: 'hc_lh_1',
                label: 'Confront him with what you know about the manifest',
                targetNodeId: 'hn_cond_ledger',
              },
              {
                id: 'hc_lh_2',
                label: 'Record his boat registration quietly and fall back',
                targetNodeId: 'hn_end_surveillance',
              },
            ],
          },
          {
            id: 'hn_cond_ledger',
            type: 'condition',
            title: 'Check: Manifest Ledger',
            chapterId: 'ch_h1',
            sceneDescription: 'Checks whether Elena holds hard proof.',
            notes: '',
            characterIds: [],
            position: { x: 1030, y: 100 },
            content: '<p>Checking evidence inventory…</p>',
            choices: [],
            conditionRule: {
              variable: 'foundLedger',
              operator: 'eq',
              value: true,
              trueTargetId: 'hn_end_arrest',
              falseTargetId: 'hn_end_bluff',
            },
          },
          {
            id: 'hn_end_arrest',
            type: 'ending',
            title: 'Ending I: Signed in Salt and Ink',
            chapterId: 'ch_h1',
            endingTone: 'triumph',
            sceneDescription: 'Hard evidence forces a confession before dawn.',
            notes: '',
            characterIds: ['char_elena'],
            position: { x: 1350, y: 20 },
            content:
              '<p>You hold the plum canvas ledger beneath the lantern glow. Seeing the circled tonnage numbers, the keeper exhales a long plume of mist and lowers his hands.</p><p>By sunrise, the customs syndicate’s midnight route is broken open in full.</p>',
            choices: [],
          },
          {
            id: 'hn_end_bluff',
            type: 'ending',
            title: 'Ending II: Empty Hands in the Fog',
            chapterId: 'ch_h1',
            endingTone: 'mystery',
            sceneDescription: 'Without the ledger, the suspect vanishes into the harbor swell.',
            notes: '',
            characterIds: ['char_elena'],
            position: { x: 1350, y: 190 },
            content:
              '<p>You press your accusation, but without numbers or dates he simply smiles, kicks the lantern into the tide, and slips down the ladder into a waiting skiff.</p>',
            choices: [],
          },
          {
            id: 'hn_end_surveillance',
            type: 'ending',
            title: 'Ending III: The Long Watch',
            chapterId: 'ch_h1',
            endingTone: 'bittersweet',
            sceneDescription: 'Patience yields a plate number for tomorrow’s raid.',
            notes: '',
            characterIds: ['char_elena'],
            position: { x: 1030, y: 310 },
            content:
              '<p>You step back behind the pilings and jot the hull markings into your damp notebook. Tonight belongs to the fog—but tomorrow the dock gates lock at noon.</p>',
            choices: [],
          },
        ],
        revisions: [],
      };
    },
  },
  {
    id: 'tpl_orbit',
    title: 'Arcadia in Quiet Orbit',
    subtitle: 'An Orbital Speculative Drama',
    genre: 'Literary Sci-Fi',
    logline:
      'Aboard an aging botanical dome circling a ringed twilight giant, one steward must decide which seed vault survives solar drift.',
    coverImage: COVER_IMAGES.velvetOrbit,
    buildStory: (ownerId, worldId) => {
      const now = new Date().toISOString();
      return {
        id: `story_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId,
        title: 'Arcadia in Quiet Orbit',
        subtitle: 'An Orbital Speculative Drama',
        genre: 'Literary Sci-Fi',
        logline:
          'Aboard an aging botanical dome circling a ringed twilight giant, one steward must decide which seed vault survives solar drift.',
        coverImage: COVER_IMAGES.velvetOrbit,
        folderId: 'folder_drafts',
        isFavorite: true,
        status: 'draft',
        worldId,
        completedEndingIds: [],
        createdAt: now,
        updatedAt: now,
        variables: [
          {
            id: 'var_reserve',
            name: 'coolantReserve',
            type: 'number',
            initialValue: 2,
            description: 'Remaining thermal coolant cells for the glass biodome.',
          },
        ],
        chapters: [
          {
            id: 'ch_o1',
            title: 'Cycle I: Rings at Twilight',
            order: 1,
            summary: 'Morning inspection beneath the Arcadia glass dome.',
          },
        ],
        nodes: [
          {
            id: 'on_start',
            type: 'start',
            title: 'Beneath the Glass Canopy',
            chapterId: 'ch_o1',
            sceneDescription: 'Quiet dawn inside the orbital conservatory.',
            notes: '',
            characterIds: [],
            position: { x: 80, y: 160 },
            content:
              '<p>Below the curved mullions of Arcadia Dome, the plum-tinted bands of the ringed planet turn slowly through silence. Condensation beads along fern fronds as the orbital alarm chimes a single low note.</p><p>Two thermal coolant cells remain in reserve before the outer ring enters eclipse shadow.</p>',
            choices: [
              {
                id: 'oc_1',
                label: 'Divert one coolant cell to preserve the heirloom orchard',
                targetNodeId: 'on_hub',
                effects: [{ id: 'oe_1', variable: 'coolantReserve', operation: 'decrement', value: 1 }],
              },
              {
                id: 'oc_2',
                label: 'Hold both cells for the emergency communications mast',
                targetNodeId: 'on_hub',
                effects: [],
              },
            ],
          },
          {
            id: 'on_hub',
            type: 'choice',
            title: 'Eclipse Horizon',
            chapterId: 'ch_o1',
            sceneDescription: 'Shadow sweeps across the ring plane.',
            notes: '',
            characterIds: [],
            position: { x: 430, y: 160 },
            content:
              '<p>Frost feathers across the upper glass panes as sunlight slips behind the planetary rings. On your console, the deep-space relay blinks—waiting for power.</p>',
            choices: [
              {
                id: 'oc_hub_1',
                label: 'Attempt full-power distress broadcast to the outer relay',
                targetNodeId: 'on_cond_coolant',
              },
            ],
          },
          {
            id: 'on_cond_coolant',
            type: 'condition',
            title: 'Check: Coolant Reserve >= 2',
            chapterId: 'ch_o1',
            sceneDescription: 'Checks whether enough coolant remains for the relay surge.',
            notes: '',
            characterIds: [],
            position: { x: 760, y: 160 },
            content: '<p>Verifying thermal buffer…</p>',
            choices: [],
            conditionRule: {
              variable: 'coolantReserve',
              operator: 'gte',
              value: 2,
              trueTargetId: 'on_end_signal',
              falseTargetId: 'on_end_garden',
            },
          },
          {
            id: 'on_end_signal',
            type: 'ending',
            title: 'Ending I: Echo Across the Rings',
            chapterId: 'ch_o1',
            endingTone: 'triumph',
            sceneDescription: 'Relay reaches the relief vessel; orchard rests in frost dormancy.',
            notes: '',
            characterIds: [],
            position: { x: 1090, y: 70 },
            content:
              '<p>Both coolant cells absorb the transmitter’s heat spike. Across ninety million kilometers of dust and ice, a steady carrier wave answers back—a relief tender is changing course.</p>',
            choices: [],
          },
          {
            id: 'on_end_garden',
            type: 'ending',
            title: 'Ending II: The Winter Sanctuary',
            chapterId: 'ch_o1',
            endingTone: 'bittersweet',
            sceneDescription: 'The orchard survives in silence until the next orbital season.',
            notes: '',
            characterIds: [],
            position: { x: 1090, y: 260 },
            content:
              '<p>The relay falls quiet, yet beneath the warm mist of the conserved core, every blossom in the heirloom orchard opens intact—a living archive waiting for spring.</p>',
            choices: [],
          },
        ],
        revisions: [],
      };
    },
  },
];

export function createSeedDataForUser(ownerId: string): {
  worlds: WorldProject[];
  stories: Story[];
  folders: StoryFolder[];
} {
  const worlds = createSeedWorlds(ownerId);
  const folders: StoryFolder[] = [
    { id: 'folder_published', name: 'Featured Chronicles', description: 'Polished multi-ending stories' },
    { id: 'folder_drafts', name: 'Works in Progress', description: 'Active drafts and experiments' },
  ];

  const stories = [
    STORY_TEMPLATES[0].buildStory(ownerId, worlds[0].id),
    STORY_TEMPLATES[1].buildStory(ownerId, worlds[1].id),
    STORY_TEMPLATES[2].buildStory(ownerId, worlds[0].id),
  ];

  return { worlds, stories, folders };
}
