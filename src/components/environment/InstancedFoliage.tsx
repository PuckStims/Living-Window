import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Mulberry32 } from '../../engine/core/rng';
import {
  distanceToRect,
  sampleTerrainHeight,
  type TerrainConfig,
} from '../../engine/world/noise';

const sharedDummy = new THREE.Object3D();

function isInsideSightlineCorridor(x: number, z: number): boolean {
  return x > -2.5 && z > 2.2 && x < 11 && z < 15;
}

export interface ScatterItem {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  tiltX: number;
  tiltZ: number;
  colorHex: string;
}

/* -------------------------------------------------------------------------- */
/*  Slender Multi-Tiered Italian Cypress Columns (Mediterranean)              */
/* -------------------------------------------------------------------------- */
export const InstancedCypressTrees: React.FC<{
  terrain: TerrainConfig;
  count?: number;
  seed?: number;
  castShadow?: boolean;
}> = ({ terrain, count = 22, seed = 4102, castShadow = false }) => {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const baseColRef = useRef<THREE.InstancedMesh>(null);
  const midColRef = useRef<THREE.InstancedMesh>(null);
  const tipColRef = useRef<THREE.InstancedMesh>(null);

  const items = useMemo(() => {
    const rng = new Mulberry32(seed);
    const list: ScatterItem[] = [];
    const tones = ['#234427', '#2a4f2f', '#1d3820', '#2e5433'];

    let attempts = 0;
    while (list.length < count && attempts < count * 12) {
      attempts++;
      const x = rng.next() * 24 - 15;
      const z = rng.next() * 20 - 11;
      const dist = distanceToRect(x, z, terrain.flatRect);
      if (dist < 1.2 || dist > 10.5) continue;
      if (isInsideSightlineCorridor(x, z)) continue;

      const y = sampleTerrainHeight(x, z, terrain);
      if (y < terrain.plateauY - 0.85) continue; // Keep on dry headland

      list.push({
        x,
        y,
        z,
        scale: 0.85 + rng.next() * 0.6,
        rotY: rng.next() * Math.PI * 2,
        tiltX: (rng.next() - 0.5) * 0.04,
        tiltZ: (rng.next() - 0.5) * 0.04,
        colorHex: rng.pick(tones),
      });
    }
    return list;
  }, [terrain, count, seed]);

  useLayoutEffect(() => {
    const trunk = trunkRef.current;
    const baseCol = baseColRef.current;
    const midCol = midColRef.current;
    const tipCol = tipColRef.current;
    if (!trunk || !baseCol || !midCol || !tipCol) return;

    const col = new THREE.Color();
    items.forEach((item, i) => {
      sharedDummy.rotation.set(item.tiltX, item.rotY, item.tiltZ);

      sharedDummy.scale.setScalar(item.scale);
      sharedDummy.position.set(item.x, item.y + 0.4 * item.scale, item.z);
      sharedDummy.updateMatrix();
      trunk.setMatrixAt(i, sharedDummy.matrix);

      // Tall slender rounded column tiers (distinct from spiky pines)
      sharedDummy.scale.set(item.scale * 0.34, item.scale * 1.15, item.scale * 0.34);
      sharedDummy.position.set(item.x, item.y + 1.45 * item.scale, item.z);
      sharedDummy.updateMatrix();
      baseCol.setMatrixAt(i, sharedDummy.matrix);

      sharedDummy.scale.set(item.scale * 0.28, item.scale * 1.1, item.scale * 0.28);
      sharedDummy.position.set(item.x, item.y + 2.45 * item.scale, item.z);
      sharedDummy.updateMatrix();
      midCol.setMatrixAt(i, sharedDummy.matrix);

      sharedDummy.scale.set(item.scale * 0.19, item.scale * 0.9, item.scale * 0.19);
      sharedDummy.position.set(item.x, item.y + 3.35 * item.scale, item.z);
      sharedDummy.updateMatrix();
      tipCol.setMatrixAt(i, sharedDummy.matrix);

      col.set(item.colorHex);
      baseCol.setColorAt(i, col);
      midCol.setColorAt(i, col);
      tipCol.setColorAt(i, col);
    });

    trunk.instanceMatrix.needsUpdate = true;
    baseCol.instanceMatrix.needsUpdate = true;
    midCol.instanceMatrix.needsUpdate = true;
    tipCol.instanceMatrix.needsUpdate = true;
    if (baseCol.instanceColor) baseCol.instanceColor.needsUpdate = true;
    if (midCol.instanceColor) midCol.instanceColor.needsUpdate = true;
    if (tipCol.instanceColor) tipCol.instanceColor.needsUpdate = true;
  }, [items]);

  if (items.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, items.length]}
        castShadow={castShadow}
      >
        <cylinderGeometry args={[0.07, 0.11, 0.85, 6]} />
        <meshStandardMaterial color="#594230" roughness={0.94} />
      </instancedMesh>
      <instancedMesh
        ref={baseColRef}
        args={[undefined, undefined, items.length]}
        castShadow={castShadow}
        receiveShadow
      >
        <sphereGeometry args={[1, 9, 8]} />
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
      <instancedMesh
        ref={midColRef}
        args={[undefined, undefined, items.length]}
        castShadow={castShadow}
      >
        <sphereGeometry args={[1, 9, 8]} />
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
      <instancedMesh
        ref={tipColRef}
        args={[undefined, undefined, items.length]}
        castShadow={castShadow}
      >
        <coneGeometry args={[1, 1.45, 8]} />
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Gnarled Hillside Silver-Green Olive Trees (Mediterranean)                 */
/* -------------------------------------------------------------------------- */
export const InstancedOliveTrees: React.FC<{
  terrain: TerrainConfig;
  count?: number;
  seed?: number;
  castShadow?: boolean;
}> = ({ terrain, count = 12, seed = 6214, castShadow = false }) => {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownARef = useRef<THREE.InstancedMesh>(null);
  const crownBRef = useRef<THREE.InstancedMesh>(null);

  const items = useMemo(() => {
    const rng = new Mulberry32(seed);
    const list: ScatterItem[] = [];
    const tones = ['#7c9268', '#8ba177', '#6f855c', '#82996e'];

    let attempts = 0;
    while (list.length < count && attempts < count * 14) {
      attempts++;
      const x = rng.next() * 22 - 14;
      const z = rng.next() * 18 - 9;
      const dist = distanceToRect(x, z, terrain.flatRect);
      if (dist < 1.1 || dist > 9.8) continue;
      if (isInsideSightlineCorridor(x, z)) continue;

      const y = sampleTerrainHeight(x, z, terrain);
      if (y < terrain.plateauY - 0.75) continue;

      list.push({
        x,
        y,
        z,
        scale: 0.78 + rng.next() * 0.45,
        rotY: rng.next() * Math.PI * 2,
        tiltX: (rng.next() - 0.5) * 0.14,
        tiltZ: (rng.next() - 0.5) * 0.18,
        colorHex: rng.pick(tones),
      });
    }
    return list;
  }, [terrain, count, seed]);

  useLayoutEffect(() => {
    const trunk = trunkRef.current;
    const crownA = crownARef.current;
    const crownB = crownBRef.current;
    if (!trunk || !crownA || !crownB) return;

    const col = new THREE.Color();
    items.forEach((item, i) => {
      sharedDummy.rotation.set(item.tiltX, item.rotY, item.tiltZ);
      sharedDummy.scale.setScalar(item.scale);
      sharedDummy.position.set(item.x, item.y + 0.55 * item.scale, item.z);
      sharedDummy.updateMatrix();
      trunk.setMatrixAt(i, sharedDummy.matrix);

      // Broad irregular olive canopy clusters
      sharedDummy.rotation.set(0, item.rotY, 0);
      sharedDummy.scale.set(item.scale * 0.9, item.scale * 0.56, item.scale * 0.85);
      sharedDummy.position.set(
        item.x + Math.sin(item.rotY) * 0.16,
        item.y + 1.32 * item.scale,
        item.z + Math.cos(item.rotY) * 0.16,
      );
      sharedDummy.updateMatrix();
      crownA.setMatrixAt(i, sharedDummy.matrix);

      sharedDummy.scale.set(item.scale * 0.72, item.scale * 0.48, item.scale * 0.68);
      sharedDummy.position.set(
        item.x - Math.sin(item.rotY) * 0.22,
        item.y + 1.18 * item.scale,
        item.z - Math.cos(item.rotY) * 0.22,
      );
      sharedDummy.updateMatrix();
      crownB.setMatrixAt(i, sharedDummy.matrix);

      col.set(item.colorHex);
      crownA.setColorAt(i, col);
      crownB.setColorAt(i, col);
    });

    trunk.instanceMatrix.needsUpdate = true;
    crownA.instanceMatrix.needsUpdate = true;
    crownB.instanceMatrix.needsUpdate = true;
    if (crownA.instanceColor) crownA.instanceColor.needsUpdate = true;
    if (crownB.instanceColor) crownB.instanceColor.needsUpdate = true;
  }, [items]);

  if (items.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, items.length]}
        castShadow={castShadow}
      >
        <cylinderGeometry args={[0.07, 0.13, 1.15, 7]} />
        <meshStandardMaterial color="#6e5742" roughness={0.92} />
      </instancedMesh>
      <instancedMesh
        ref={crownARef}
        args={[undefined, undefined, items.length]}
        castShadow={castShadow}
        receiveShadow
      >
        <dodecahedronGeometry args={[0.85, 1]} />
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh
        ref={crownBRef}
        args={[undefined, undefined, items.length]}
        castShadow={castShadow}
      >
        <dodecahedronGeometry args={[0.78, 1]} />
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Coastal Scrub & Limestone Shoreline Boulders                              */
/* -------------------------------------------------------------------------- */
export const InstancedScrubAndRocks: React.FC<{
  terrain: TerrainConfig;
  scrubCount?: number;
  rockCount?: number;
  seed?: number;
}> = ({ terrain, scrubCount = 46, rockCount = 44, seed = 5501 }) => {
  const scrubRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);

  const { scrubs, rocks } = useMemo(() => {
    const rng = new Mulberry32(seed);
    const scrubTones = ['#6b8052', '#7e9463', '#5c7249', '#827196', '#697856'];
    const rockTones = ['#d8cbb6', '#c6b8a2', '#e2d7c3', '#b8aa95'];

    const sList: ScatterItem[] = [];
    let attempts = 0;
    while (sList.length < scrubCount && attempts < scrubCount * 10) {
      attempts++;
      const x = rng.next() * 26 - 14;
      const z = rng.next() * 22 - 12;
      const dist = distanceToRect(x, z, terrain.flatRect);
      if (dist < 0.7 || dist > 12.5) continue;
      if (isInsideSightlineCorridor(x, z)) continue;

      const y = sampleTerrainHeight(x, z, terrain);
      if (y < terrain.plateauY - 1.1) continue;

      sList.push({
        x,
        y,
        z,
        scale: 0.22 + rng.next() * 0.34,
        rotY: rng.next() * Math.PI * 2,
        tiltX: 0,
        tiltZ: 0,
        colorHex: rng.pick(scrubTones),
      });
    }

    const rList: ScatterItem[] = [];
    attempts = 0;
    while (rList.length < rockCount && attempts < rockCount * 12) {
      attempts++;
      const x = rng.next() * 30 - 15;
      const z = rng.next() * 24 - 13;
      const dist = distanceToRect(x, z, terrain.flatRect);
      if (dist < 0.8 || dist > 14.5) continue;
      if (isInsideSightlineCorridor(x, z)) continue;

      const y = sampleTerrainHeight(x, z, terrain);
      // Focus rocks on slopes and waterline (-2.4 .. -0.45) to break up the shoreline organically
      if (y < -2.45 || y > 0.2) continue;

      rList.push({
        x,
        y,
        z,
        scale: 0.34 + rng.next() * 0.72,
        rotY: rng.next() * Math.PI * 2,
        tiltX: rng.next() * 0.4,
        tiltZ: rng.next() * 0.4,
        colorHex: rng.pick(rockTones),
      });
    }

    return { scrubs: sList, rocks: rList };
  }, [terrain, scrubCount, rockCount, seed]);

  useLayoutEffect(() => {
    const col = new THREE.Color();
    if (scrubRef.current) {
      scrubs.forEach((s, i) => {
        sharedDummy.position.set(s.x, s.y + s.scale * 0.55, s.z);
        sharedDummy.rotation.set(0, s.rotY, 0);
        sharedDummy.scale.set(s.scale * 1.2, s.scale * 0.85, s.scale * 1.1);
        sharedDummy.updateMatrix();
        scrubRef.current!.setMatrixAt(i, sharedDummy.matrix);
        col.set(s.colorHex);
        scrubRef.current!.setColorAt(i, col);
      });
      scrubRef.current.instanceMatrix.needsUpdate = true;
      if (scrubRef.current.instanceColor)
        scrubRef.current.instanceColor.needsUpdate = true;
    }
    if (rockRef.current) {
      rocks.forEach((r, i) => {
        sharedDummy.position.set(r.x, r.y + r.scale * 0.3, r.z);
        sharedDummy.rotation.set(r.tiltX, r.rotY, r.tiltZ);
        sharedDummy.scale.set(r.scale * 1.3, r.scale * 0.72, r.scale);
        sharedDummy.updateMatrix();
        rockRef.current!.setMatrixAt(i, sharedDummy.matrix);
        col.set(r.colorHex);
        rockRef.current!.setColorAt(i, col);
      });
      rockRef.current.instanceMatrix.needsUpdate = true;
      if (rockRef.current.instanceColor)
        rockRef.current.instanceColor.needsUpdate = true;
    }
  }, [scrubs, rocks]);

  return (
    <group>
      {scrubs.length > 0 && (
        <instancedMesh
          ref={scrubRef}
          args={[undefined, undefined, scrubs.length]}
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial roughness={0.9} />
        </instancedMesh>
      )}
      {rocks.length > 0 && (
        <instancedMesh
          ref={rockRef}
          args={[undefined, undefined, rocks.length]}
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial roughness={0.94} />
        </instancedMesh>
      )}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Pacific Northwest Evergreen Pine Forest                                   */
/* -------------------------------------------------------------------------- */
export const InstancedPineForest: React.FC<{
  terrain: TerrainConfig;
  count?: number;
  seed?: number;
  castShadow?: boolean;
}> = ({ terrain, count = 68, seed = 8803, castShadow = false }) => {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const tier1Ref = useRef<THREE.InstancedMesh>(null);
  const tier2Ref = useRef<THREE.InstancedMesh>(null);
  const tier3Ref = useRef<THREE.InstancedMesh>(null);

  const items = useMemo(() => {
    const rng = new Mulberry32(seed);
    const list: ScatterItem[] = [];
    const tones = ['#1f3f2c', '#264b34', '#1a3525', '#2c543a', '#234430'];

    let attempts = 0;
    while (list.length < count && attempts < count * 10) {
      attempts++;
      const x = rng.next() * 44 - 22;
      const z = rng.next() * 38 - 22;
      const dist = distanceToRect(x, z, terrain.flatRect);
      if (dist < 2.2 || dist > 21) continue;
      if (isInsideSightlineCorridor(x, z)) continue;

      const y = sampleTerrainHeight(x, z, terrain);
      if (y < terrain.plateauY - 0.52) continue;

      list.push({
        x,
        y,
        z,
        scale: 0.9 + rng.next() * 0.95,
        rotY: rng.next() * Math.PI * 2,
        tiltX: (rng.next() - 0.5) * 0.06,
        tiltZ: (rng.next() - 0.5) * 0.06,
        colorHex: rng.pick(tones),
      });
    }
    return list;
  }, [terrain, count, seed]);

  useLayoutEffect(() => {
    const trunk = trunkRef.current;
    const t1 = tier1Ref.current;
    const t2 = tier2Ref.current;
    const t3 = tier3Ref.current;
    if (!trunk || !t1 || !t2 || !t3) return;

    const col = new THREE.Color();
    items.forEach((item, i) => {
      sharedDummy.rotation.set(item.tiltX, item.rotY, item.tiltZ);
      sharedDummy.scale.setScalar(item.scale);

      sharedDummy.position.set(item.x, item.y + 0.7 * item.scale, item.z);
      sharedDummy.updateMatrix();
      trunk.setMatrixAt(i, sharedDummy.matrix);

      sharedDummy.position.set(item.x, item.y + 1.65 * item.scale, item.z);
      sharedDummy.updateMatrix();
      t1.setMatrixAt(i, sharedDummy.matrix);

      sharedDummy.position.set(item.x, item.y + 2.45 * item.scale, item.z);
      sharedDummy.updateMatrix();
      t2.setMatrixAt(i, sharedDummy.matrix);

      sharedDummy.position.set(item.x, item.y + 3.15 * item.scale, item.z);
      sharedDummy.updateMatrix();
      t3.setMatrixAt(i, sharedDummy.matrix);

      col.set(item.colorHex);
      t1.setColorAt(i, col);
      t2.setColorAt(i, col);
      t3.setColorAt(i, col);
    });

    trunk.instanceMatrix.needsUpdate = true;
    t1.instanceMatrix.needsUpdate = true;
    t2.instanceMatrix.needsUpdate = true;
    t3.instanceMatrix.needsUpdate = true;
    if (t1.instanceColor) t1.instanceColor.needsUpdate = true;
    if (t2.instanceColor) t2.instanceColor.needsUpdate = true;
    if (t3.instanceColor) t3.instanceColor.needsUpdate = true;
  }, [items]);

  if (items.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, items.length]}
        castShadow={castShadow}
      >
        <cylinderGeometry args={[0.13, 0.21, 1.4, 7]} />
        <meshStandardMaterial color="#4e3627" roughness={0.95} />
      </instancedMesh>
      <instancedMesh
        ref={tier1Ref}
        args={[undefined, undefined, items.length]}
        castShadow={castShadow}
        receiveShadow
      >
        <coneGeometry args={[1.05, 1.5, 8]} />
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={tier2Ref}
        args={[undefined, undefined, items.length]}
        castShadow={castShadow}
      >
        <coneGeometry args={[0.82, 1.35, 8]} />
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={tier3Ref}
        args={[undefined, undefined, items.length]}
        castShadow={castShadow}
      >
        <coneGeometry args={[0.56, 1.1, 8]} />
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Woodland Ferns & Mossy Boulders                                           */
/* -------------------------------------------------------------------------- */
export const InstancedFernsAndBoulders: React.FC<{
  terrain: TerrainConfig;
  fernCount?: number;
  boulderCount?: number;
  seed?: number;
}> = ({ terrain, fernCount = 56, boulderCount = 26, seed = 7731 }) => {
  const fernRef = useRef<THREE.InstancedMesh>(null);
  const boulderRef = useRef<THREE.InstancedMesh>(null);

  const { ferns, boulders } = useMemo(() => {
    const rng = new Mulberry32(seed);
    const fernTones = ['#396336', '#467340', '#2e542c', '#527d46'];
    const boulderTones = ['#586157', '#676e64', '#4d574d', '#5c6655'];

    const fList: ScatterItem[] = [];
    let attempts = 0;
    while (fList.length < fernCount && attempts < fernCount * 8) {
      attempts++;
      const x = rng.next() * 32 - 16;
      const z = rng.next() * 26 - 14;
      const dist = distanceToRect(x, z, terrain.flatRect);
      if (dist < 0.7 || dist > 15) continue;
      if (isInsideSightlineCorridor(x, z)) continue;

      const y = sampleTerrainHeight(x, z, terrain);
      if (y < terrain.plateauY - 0.65) continue;
      fList.push({
        x,
        y,
        z,
        scale: 0.24 + rng.next() * 0.28,
        rotY: rng.next() * Math.PI * 2,
        tiltX: 0,
        tiltZ: 0,
        colorHex: rng.pick(fernTones),
      });
    }

    const bList: ScatterItem[] = [];
    attempts = 0;
    while (bList.length < boulderCount && attempts < boulderCount * 10) {
      attempts++;
      const x = rng.next() * 32 - 15;
      const z = rng.next() * 26 - 14;
      const dist = distanceToRect(x, z, terrain.flatRect);
      if (dist < 1.0 || dist > 16) continue;
      if (isInsideSightlineCorridor(x, z)) continue;

      const y = sampleTerrainHeight(x, z, terrain);
      bList.push({
        x,
        y,
        z,
        scale: 0.25 + rng.next() * 0.55,
        rotY: rng.next() * Math.PI * 2,
        tiltX: rng.next() * 0.4,
        tiltZ: rng.next() * 0.4,
        colorHex: rng.pick(boulderTones),
      });
    }

    return { ferns: fList, boulders: bList };
  }, [terrain, fernCount, boulderCount, seed]);

  useLayoutEffect(() => {
    const col = new THREE.Color();
    if (fernRef.current) {
      ferns.forEach((f, i) => {
        sharedDummy.position.set(f.x, f.y + f.scale * 0.45, f.z);
        sharedDummy.rotation.set(0, f.rotY, 0);
        sharedDummy.scale.set(f.scale * 1.35, f.scale * 0.75, f.scale * 1.35);
        sharedDummy.updateMatrix();
        fernRef.current!.setMatrixAt(i, sharedDummy.matrix);
        col.set(f.colorHex);
        fernRef.current!.setColorAt(i, col);
      });
      fernRef.current.instanceMatrix.needsUpdate = true;
      if (fernRef.current.instanceColor)
        fernRef.current.instanceColor.needsUpdate = true;
    }
    if (boulderRef.current) {
      boulders.forEach((b, i) => {
        sharedDummy.position.set(b.x, b.y + b.scale * 0.35, b.z);
        sharedDummy.rotation.set(b.tiltX, b.rotY, b.tiltZ);
        sharedDummy.scale.set(b.scale * 1.25, b.scale * 0.75, b.scale);
        sharedDummy.updateMatrix();
        boulderRef.current!.setMatrixAt(i, sharedDummy.matrix);
        col.set(b.colorHex);
        boulderRef.current!.setColorAt(i, col);
      });
      boulderRef.current.instanceMatrix.needsUpdate = true;
      if (boulderRef.current.instanceColor)
        boulderRef.current.instanceColor.needsUpdate = true;
    }
  }, [ferns, boulders]);

  return (
    <group>
      {ferns.length > 0 && (
        <instancedMesh
          ref={fernRef}
          args={[undefined, undefined, ferns.length]}
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial roughness={0.92} />
        </instancedMesh>
      )}
      {boulders.length > 0 && (
        <instancedMesh
          ref={boulderRef}
          args={[undefined, undefined, boulders.length]}
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial roughness={0.95} />
        </instancedMesh>
      )}
    </group>
  );
};
