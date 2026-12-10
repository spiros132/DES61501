// Layout regression tests, run with the Node built-in test runner:
//   npm test        (requires Node 22.6+ for direct TypeScript execution)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NODE_H, NODE_W, arrangeComponents, computePositions,
  nearestHandles, rectanglesOverlap, seededUnit,
} from '../src/layout.ts';
import type { ResearchComponent, ResearchProject, TypeLabels } from '../src/types.ts';

const component = (id: string, type: ResearchComponent['type'] = 'node'): ResearchComponent => ({
  id, type, title: id, description: '', sourceIds: [],
});

const typeLabels: TypeLabels = { input: 'I', source: 'S', node: 'N', output: 'O' };

test('seededUnit is deterministic and inside [0, 1)', () => {
  assert.equal(seededUnit('anything'), seededUnit('anything'));
  for (const value of ['a', 'node-1', 'quite a long component identifier']) {
    const unit = seededUnit(value);
    assert.ok(unit >= 0 && unit < 1, `${value} -> ${unit}`);
  }
});

test('computePositions places every component without overlap', () => {
  const components = [
    component('input-1', 'input'), component('input-2', 'input'),
    component('source-1', 'source'), component('source-2', 'source'),
    component('node-1', 'node'), component('node-2', 'node'), component('node-3', 'node'),
    component('output-1', 'output'), component('output-2', 'output'),
  ];
  const connections: ResearchProject['connections'] = [
    { id: 'c1', source: 'node-1', target: 'output-1', relationship: 'supports' },
  ];
  const positions = computePositions(components, connections);
  assert.equal(positions.size, components.length, 'every component gets a position');
  const points = [...positions.values()];
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      assert.ok(!rectanglesOverlap(points[i], points[j]), `overlap between #${i} and #${j}`);
    }
  }
});

test('computePositions is stable across runs', () => {
  const components = [component('a', 'source'), component('b'), component('c', 'output')];
  const first = computePositions(components, []);
  const second = computePositions(components, []);
  assert.deepEqual([...first], [...second]);
});

test('nearestHandles picks handles on the dominant axis', () => {
  assert.deepEqual(nearestHandles({ x: 0, y: 0 }, { x: 1000, y: 10 }),
    { sourceHandle: 'source-right', targetHandle: 'target-left' });
  assert.deepEqual(nearestHandles({ x: 0, y: 0 }, { x: -1000, y: 10 }),
    { sourceHandle: 'source-left', targetHandle: 'target-right' });
  assert.deepEqual(nearestHandles({ x: 0, y: 0 }, { x: 10, y: 1000 }),
    { sourceHandle: 'source-bottom', targetHandle: 'target-top' });
  assert.deepEqual(nearestHandles({ x: 0, y: 0 }, { x: 10, y: -1000 }),
    { sourceHandle: 'source-top', targetHandle: 'target-bottom' });
});

test('arrangeComponents centers cards and carries fixed dimensions', () => {
  const positions = new Map([['a', { x: 500, y: 400 }]]);
  const [node] = arrangeComponents([component('a')], positions, typeLabels);
  assert.deepEqual(node.position, { x: 500 - NODE_W / 2, y: 400 - NODE_H / 2 });
  assert.deepEqual(node.style, { width: NODE_W, height: NODE_H });
  // Guard for the Chrome 144+ hover fix: rebuilds must keep dimensions.
  assert.deepEqual(node.measured, { width: NODE_W, height: NODE_H });
});
