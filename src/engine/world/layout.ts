import type { ResidentState, SlotName } from '../types';

export type AffordanceTag =
  | 'sleep'
  | 'cook'
  | 'brew'
  | 'eat'
  | 'read'
  | 'watch_tv'
  | 'stretch'
  | 'window'
  | 'outdoor';

export interface RoomDef {
  id: string;
  name: string;
  isOutdoor: boolean;
  bounds: { min: [number, number]; max: [number, number] };
}

export interface AnchorNode {
  id: string;
  roomId: string;
  slot?: SlotName;
  position: [number, number, number];
  rotationY: number;
  affordances: AffordanceTag[];
}

export interface WaypointNode {
  id: string;
  roomId: string;
  position: [number, number, number];
  neighbors: string[];
}

export interface WorldLayout {
  rooms: RoomDef[];
  anchors: AnchorNode[];
  waypoints: WaypointNode[];
}

export interface SlotTransform {
  position: [number, number, number];
  rotationY: number;
}

export interface LayoutValidationResult {
  valid: boolean;
  errors: string[];
}

const CORE_INDOOR_AFFORDANCES: readonly AffordanceTag[] = [
  'sleep',
  'cook',
  'brew',
  'eat',
  'read',
  'watch_tv',
  'stretch',
  'window',
];

const STATE_TO_SLOT: Record<ResidentState, SlotName> = {
  SLEEP: 'bed',
  BREW_DRINK: 'counter',
  COOK: 'stove',
  EAT: 'table',
  READ: 'armchair',
  WATCH_TV: 'couch',
  STRETCH: 'window',
  WINDOW_GAZE: 'window',
};

const STATE_TO_AFFORDANCE: Record<ResidentState, AffordanceTag> = {
  SLEEP: 'sleep',
  BREW_DRINK: 'brew',
  COOK: 'cook',
  EAT: 'eat',
  READ: 'read',
  WATCH_TV: 'watch_tv',
  STRETCH: 'stretch',
  WINDOW_GAZE: 'window',
};

function flatDistSq(
  a: [number, number, number],
  b: [number, number, number],
): number {
  const dx = a[0] - b[0];
  const dz = a[2] - b[2];
  return dx * dx + dz * dz;
}

export function findRoomAtPosition(
  layout: WorldLayout,
  pos: [number, number, number],
): RoomDef | undefined {
  const [x, , z] = pos;
  const exact = layout.rooms.find(
    (r) =>
      x >= r.bounds.min[0] &&
      x <= r.bounds.max[0] &&
      z >= r.bounds.min[1] &&
      z <= r.bounds.max[1],
  );
  if (exact) return exact;

  let bestRoom: RoomDef | undefined;
  let bestDist = Infinity;
  for (const room of layout.rooms) {
    const cx = (room.bounds.min[0] + room.bounds.max[0]) / 2;
    const cz = (room.bounds.min[1] + room.bounds.max[1]) / 2;
    const d = (x - cx) * (x - cx) + (z - cz) * (z - cz);
    if (d < bestDist) {
      bestDist = d;
      bestRoom = room;
    }
  }
  return bestRoom;
}

export function findAnchorForState(
  layout: WorldLayout,
  state: ResidentState,
): AnchorNode {
  const preferredSlot = STATE_TO_SLOT[state];
  const preferredAffordance = STATE_TO_AFFORDANCE[state];
  const roomMap = new Map(layout.rooms.map((r) => [r.id, r]));

  const bySlot = layout.anchors.find((a) => a.slot === preferredSlot);
  if (bySlot) return bySlot;

  const indoorByAffordance = layout.anchors.find(
    (a) =>
      a.affordances.includes(preferredAffordance) &&
      !roomMap.get(a.roomId)?.isOutdoor,
  );
  if (indoorByAffordance) return indoorByAffordance;

  const byAffordance = layout.anchors.find((a) =>
    a.affordances.includes(preferredAffordance),
  );
  if (byAffordance) return byAffordance;

  return layout.anchors[0];
}

export function slotsFromWorldLayout(
  layout: WorldLayout,
): Record<SlotName, SlotTransform> {
  const result = {} as Record<SlotName, SlotTransform>;
  const roomMap = new Map(layout.rooms.map((r) => [r.id, r]));

  // Populate indoor slots first, then fallback to any remaining slotted anchors
  for (const anchor of layout.anchors) {
    if (!anchor.slot) continue;
    const isOutdoor = roomMap.get(anchor.roomId)?.isOutdoor ?? false;
    if (!isOutdoor || !result[anchor.slot]) {
      result[anchor.slot] = {
        position: anchor.position,
        rotationY: anchor.rotationY,
      };
    }
  }
  return result;
}

/**
 * Validates room references, neighbor integrity, single connected component
 * reachability across all anchors/waypoints/rooms, and core indoor affordances.
 */
export function validateWorldLayout(
  layout: WorldLayout,
): LayoutValidationResult {
  const errors: string[] = [];

  if (layout.rooms.length === 0) {
    errors.push('WorldLayout must define at least one room');
  }
  if (layout.anchors.length === 0) {
    errors.push('WorldLayout must define at least one anchor');
  }

  const roomIds = new Set<string>();
  const roomMap = new Map<string, RoomDef>();
  for (const room of layout.rooms) {
    if (roomIds.has(room.id)) {
      errors.push(`Duplicate room ID: ${room.id}`);
    }
    roomIds.add(room.id);
    roomMap.set(room.id, room);
  }

  const nodeIds = new Set<string>();
  const adj = new Map<string, Set<string>>();
  const ensureAdj = (id: string) => {
    let s = adj.get(id);
    if (!s) {
      s = new Set<string>();
      adj.set(id, s);
    }
    return s;
  };

  for (const anchor of layout.anchors) {
    if (nodeIds.has(anchor.id)) {
      errors.push(`Duplicate node ID: ${anchor.id}`);
    }
    nodeIds.add(anchor.id);
    ensureAdj(anchor.id);
    if (!roomIds.has(anchor.roomId)) {
      errors.push(`Anchor ${anchor.id} references unknown room ${anchor.roomId}`);
    }
  }

  for (const wp of layout.waypoints) {
    if (nodeIds.has(wp.id)) {
      errors.push(`Duplicate node ID: ${wp.id}`);
    }
    nodeIds.add(wp.id);
    ensureAdj(wp.id);
    if (!roomIds.has(wp.roomId)) {
      errors.push(`Waypoint ${wp.id} references unknown room ${wp.roomId}`);
    }
  }

  for (const wp of layout.waypoints) {
    const wpAdj = ensureAdj(wp.id);
    for (const neighborId of wp.neighbors) {
      if (!nodeIds.has(neighborId)) {
        errors.push(`Waypoint ${wp.id} references missing neighbor ${neighborId}`);
        continue;
      }
      wpAdj.add(neighborId);
      ensureAdj(neighborId).add(wp.id);
    }
  }

  // Connected-component check over all nodes
  if (nodeIds.size > 0) {
    const startId = layout.waypoints[0]?.id ?? layout.anchors[0]?.id;
    const visited = new Set<string>();
    if (startId) {
      const queue: string[] = [startId];
      visited.add(startId);
      while (queue.length > 0) {
        const cur = queue.shift()!;
        for (const next of adj.get(cur) ?? []) {
          if (!visited.has(next)) {
            visited.add(next);
            queue.push(next);
          }
        }
      }
    }

    for (const id of nodeIds) {
      if (!visited.has(id)) {
        errors.push(`Node ${id} is unreachable from the main graph component`);
      }
    }

    // Check every room has at least one reachable node
    const reachableRooms = new Set<string>();
    for (const anchor of layout.anchors) {
      if (visited.has(anchor.id)) reachableRooms.add(anchor.roomId);
    }
    for (const wp of layout.waypoints) {
      if (visited.has(wp.id)) reachableRooms.add(wp.roomId);
    }
    for (const room of layout.rooms) {
      if (!reachableRooms.has(room.id)) {
        errors.push(`Room ${room.id} has no reachable anchors or waypoints`);
      }
    }
  }

  // Core indoor affordances check
  for (const tag of CORE_INDOOR_AFFORDANCES) {
    const hasIndoor = layout.anchors.some((anchor) => {
      if (!anchor.affordances.includes(tag)) return false;
      const room = roomMap.get(anchor.roomId);
      return room !== undefined && !room.isOutdoor;
    });
    if (!hasIndoor) {
      errors.push(`Core affordance "${tag}" lacks an indoor anchor`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Computes a portal-safe path from `fromPos` to `targetAnchorId`.
 * Cross-room movement always enters via the nearest waypoint inside the starting
 * room and traverses doorway portal waypoints into the destination room.
 */
export function findPath(
  layout: WorldLayout,
  fromPos: [number, number, number],
  targetAnchorId: string,
  fromRoomId?: string,
): [number, number, number][] {
  const targetAnchor = layout.anchors.find((a) => a.id === targetAnchorId);
  if (!targetAnchor) return [];

  if (flatDistSq(fromPos, targetAnchor.position) < 0.0225) {
    return [targetAnchor.position];
  }

  const fromRoom =
    (fromRoomId ? layout.rooms.find((r) => r.id === fromRoomId) : undefined) ??
    findRoomAtPosition(layout, fromPos);

  const sameRoom = fromRoom !== undefined && fromRoom.id === targetAnchor.roomId;

  // Same room & close: direct walk inside the room
  if (sameRoom && flatDistSq(fromPos, targetAnchor.position) <= 2.3 * 2.3) {
    return [targetAnchor.position];
  }

  const nodePos = new Map<string, [number, number, number]>();
  const adj = new Map<string, Set<string>>();
  const ensureAdj = (id: string): Set<string> => {
    let set = adj.get(id);
    if (!set) {
      set = new Set<string>();
      adj.set(id, set);
    }
    return set;
  };

  for (const anchor of layout.anchors) {
    nodePos.set(anchor.id, anchor.position);
    ensureAdj(anchor.id);
  }
  for (const wp of layout.waypoints) {
    nodePos.set(wp.id, wp.position);
    const wpSet = ensureAdj(wp.id);
    for (const neighborId of wp.neighbors) {
      wpSet.add(neighborId);
      ensureAdj(neighborId).add(wp.id);
    }
  }

  const roomWaypoints = fromRoom
    ? layout.waypoints.filter((w) => w.roomId === fromRoom.id)
    : [];
  const candidateNodes: Array<{ id: string; position: [number, number, number] }> =
    roomWaypoints.length > 0 ? roomWaypoints : layout.waypoints;

  if (candidateNodes.length === 0) {
    return [targetAnchor.position];
  }

  let startNodeId = candidateNodes[0].id;
  let bestDist = flatDistSq(fromPos, candidateNodes[0].position);
  for (let i = 1; i < candidateNodes.length; i++) {
    const d = flatDistSq(fromPos, candidateNodes[i].position);
    if (d < bestDist) {
      bestDist = d;
      startNodeId = candidateNodes[i].id;
    }
  }

  const queue: string[] = [startNodeId];
  const visited = new Set<string>([startNodeId]);
  const parent = new Map<string, string>();
  let found = false;

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === targetAnchorId) {
      found = true;
      break;
    }
    const neighbors = adj.get(current);
    if (!neighbors) continue;
    for (const nextId of neighbors) {
      if (!visited.has(nextId)) {
        visited.add(nextId);
        parent.set(nextId, current);
        queue.push(nextId);
      }
    }
  }

  if (!found) {
    return [targetAnchor.position];
  }

  const idChain: string[] = [];
  let cursor: string | undefined = targetAnchorId;
  while (cursor !== undefined) {
    idChain.push(cursor);
    cursor = parent.get(cursor);
  }
  idChain.reverse();

  const points: [number, number, number][] = [];
  for (let i = 0; i < idChain.length; i++) {
    const pos = nodePos.get(idChain[i]);
    if (!pos) continue;
    if (i === 0 && idChain.length > 1 && flatDistSq(fromPos, pos) < 0.09) {
      continue;
    }
    points.push(pos);
  }

  return points.length > 0 ? points : [targetAnchor.position];
}
