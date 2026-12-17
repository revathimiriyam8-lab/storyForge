import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialRuntimeState,
  evaluateCondition,
  applyEffects,
} from '../branchingEngine';
import { createSeedDataForUser } from '../../data/seedStories';

describe('branchingEngine runtime state', () => {
  it('initializes runtime state from a story', () => {
    const { stories } = createSeedDataForUser('test-user');
    const story = stories[0];
    const state = createInitialRuntimeState(story);
    assert.equal(typeof state, 'object');
  });

  it('evaluates conditions and applies state effects', () => {
    const { stories } = createSeedDataForUser('test-user');
    const story = stories[0];
    const state = createInitialRuntimeState(story);

    const updated = applyEffects(
      [{ id: 'eff-1', variable: 'trust', operation: 'set', value: 5 }],
      state,
    );
    assert.equal(updated['trust'], 5);

    const matches = evaluateCondition(
      { variable: 'trust', operator: 'gte', value: 5 },
      updated,
    );
    assert.equal(matches, true);
  });
});
