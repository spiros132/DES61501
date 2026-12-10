import type { Node } from '@xyflow/react';
import type { ResearchComponent, ResearchProject, TypeLabels } from './types';

/**
 * Stable seeded scatter + rectangle collision packing.
 * Sources/evidence sit within the cloud with the idea nodes. Owner/burden
 * inputs sit outside. Consequence outputs stay in the cloud when they feed
 * another relationship; only terminal outputs are placed outside.
 */
export const NODE_W = 260;
export const NODE_H = 188;
export const NODE_GAP = 96;

export function seededUnit(value: string, salt = 0): number {
  let hash = 2166136261 ^ salt;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

export function rectanglesOverlap(
  a: { x: number; y: number },
  b: { x: number; y: number },
): boolean {
  const halfW = NODE_W / 2 + NODE_GAP / 2;
  const halfH = NODE_H / 2 + NODE_GAP / 2;
  return Math.abs(a.x - b.x) < halfW * 2 && Math.abs(a.y - b.y) < halfH * 2;
}

function packWithoutOverlap(
  items: ResearchComponent[],
  occupied: Map<string, { x: number; y: number }>,
  startRadius: number,
): Map<string, { x: number; y: number }> {
  const placed = new Map<string, { x: number; y: number }>();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const ordered = [...items].sort((a, b) => seededUnit(a.id, 71) - seededUnit(b.id, 71));

  ordered.forEach((item) => {
    let candidate = { x: 0, y: 0 };
    let found = false;
    for (let attempt = 0; attempt < 12000; attempt += 1) {
      const angle = seededUnit(item.id, 19) * Math.PI * 2 + attempt * goldenAngle;
      const radius = startRadius + Math.sqrt(attempt) * (NODE_W * 0.60);
      candidate = { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
      const allPlaced = [...occupied.values(), ...placed.values()];
      if (!allPlaced.some((point) => rectanglesOverlap(candidate, point))) {
        found = true;
        break;
      }
    }
    // The fallback continues expanding until a collision-free position is found.
    if (!found) {
      let attempt = 12001;
      while (true) {
        const angle = seededUnit(item.id, 19) * Math.PI * 2 + attempt * goldenAngle;
        const radius = startRadius + Math.sqrt(attempt) * (NODE_W * 0.60);
        candidate = { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
        if (![...occupied.values(), ...placed.values()].some((point) => rectanglesOverlap(candidate, point))) break;
        attempt += 1;
      }
    }
    placed.set(item.id, candidate);
  });
  return placed;
}

// Every node position is computed once per loaded project; filtering and
// search reuse the cached positions instead of re-packing the visible set.
export function computePositions(
  components: ResearchComponent[],
  connections: ResearchProject['connections'],
): Map<string, { x: number; y: number }> {
  const terminalOutputIds = new Set(
    components
      .filter((component) => component.type === 'output')
      .filter((component) => !connections.some((edge) => edge.source === component.id))
      .map((component) => component.id),
  );

  const inside = components.filter((component) =>
    component.type === 'node' ||
    component.type === 'source' ||
    (component.type === 'output' && !terminalOutputIds.has(component.id)),
  );
  const outside = components.filter((component) =>
    component.type === 'input' ||
    (component.type === 'output' && terminalOutputIds.has(component.id)),
  );

  const corePositions = packWithoutOverlap(inside, new Map(), 0);
  const outerStartRadius = Math.max(1060, Math.sqrt(inside.length) * 210);
  const outerPositions = packWithoutOverlap(outside, corePositions, outerStartRadius);
  return new Map([...corePositions, ...outerPositions]);
}

export function arrangeComponents(
  visibleComponents: ResearchComponent[],
  positions: Map<string, { x: number; y: number }>,
  typeLabels: TypeLabels,
): Node[] {
  return visibleComponents.map((component) => {
    const center = positions.get(component.id) ?? { x: 0, y: 0 };
    return {
      id: component.id,
      type: 'research' as const,
      position: { x: center.x - NODE_W / 2, y: center.y - NODE_H / 2 },
      style: { width: NODE_W, height: NODE_H },
      // Carrying measured keeps xyflow's internal rebuilds dimension-stable;
      // without it each node-array replacement flips wrappers visibility:hidden
      // until re-measured, which makes Chrome 144+ re-dispatch hover events.
      measured: { width: NODE_W, height: NODE_H },
      data: {
        title: component.title,
        description: component.description,
        componentType: component.type,
        typeLabel: typeLabels[component.type],
        status: component.status,
      },
      draggable: false,
      selectable: true,
    };
  });
}

export function nearestHandles(
  source: { x: number; y: number },
  target: { x: number; y: number },
): { sourceHandle: string; targetHandle: string } {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  if (Math.abs(dx) / NODE_W > Math.abs(dy) / NODE_H) {
    return dx >= 0
      ? { sourceHandle: 'source-right', targetHandle: 'target-left' }
      : { sourceHandle: 'source-left', targetHandle: 'target-right' };
  }
  return dy >= 0
    ? { sourceHandle: 'source-bottom', targetHandle: 'target-top' }
    : { sourceHandle: 'source-top', targetHandle: 'target-bottom' };
}
