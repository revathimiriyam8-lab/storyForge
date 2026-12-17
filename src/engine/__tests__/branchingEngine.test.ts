import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  stripHtml,
  countWords,
  computeStoryStats,
  getOutgoingTargetIds,
  validateStoryGraph,
} from '../branchingEngine';
import { createSeedDataForUser } from '../../data/seedStories';

describe('branchingEngine graph and text utilities', () => {
  it('strips HTML tags and counts words accurately', () => {
    assert.equal(stripHtml('<p>Hello <strong>world</strong>!</p>'), 'Hello world !');
    assert.equal(countWords('<p>One two   three</p>'), 3);
    assert.equal(countWords(''), 0);
  });

  it('computes story stats and validates seeded story graphs', () => {
    const { stories } = createSeedDataForUser('test-user');
    assert.ok(stories.length > 0, 'Expected at least one seeded story');

    const story = stories[0];
    const stats = computeStoryStats(story);
    assert.ok(stats.nodeCount > 0);
    assert.ok(stats.totalWords > 0);

    const validation = validateStoryGraph(story);
    assert.equal(validation.isValid, true);
    assert.equal(validation.issues.filter((i) => i.severity === 'error').length, 0);
  });

  it('extracts outgoing target IDs from story nodes', () => {
    const { stories } = createSeedDataForUser('test-user');
    const story = stories[0];
    const startNode = story.nodes.find((n) => n.type === 'start');
    assert.ok(startNode, 'Expected start node to exist');
    const targets = getOutgoingTargetIds(startNode);
    assert.ok(Array.isArray(targets));
  });
});
