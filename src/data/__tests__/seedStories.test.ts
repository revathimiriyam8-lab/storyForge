import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  STORY_TEMPLATES,
  createSeedWorlds,
  createSeedDataForUser,
} from '../seedStories';

describe('seedStories', () => {
  it('provides non-empty story templates and seed worlds', () => {
    assert.ok(STORY_TEMPLATES.length > 0);
    const worlds = createSeedWorlds('user-1');
    assert.ok(worlds.length > 0);
    assert.equal(worlds[0].ownerId, 'user-1');
  });

  it('creates isolated seed data for a given user', () => {
    const data = createSeedDataForUser('user-42');
    assert.ok(data.stories.length > 0);
    assert.ok(data.worlds.length > 0);
    assert.equal(data.stories[0].ownerId, 'user-42');
  });
});
