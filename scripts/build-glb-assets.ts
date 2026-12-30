import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Minimal Node polyfill so Three's GLTFExporter can serialize binary GLB Buffers cleanly
if (typeof globalThis.FileReader === 'undefined') {
  class NodeFileReader {
    public result: ArrayBuffer | string | null = null;
    public onloadend: (() => void) | null = null;
    public onerror: ((err: unknown) => void) | null = null;

    readAsArrayBuffer(blob: Blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          this.onloadend?.();
        })
        .catch((err) => {
          this.onerror?.(err);
        });
    }

    readAsDataURL(blob: Blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          const b64 = Buffer.from(buf).toString('base64');
          this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
          this.onloadend?.();
        })
        .catch((err) => {
          this.onerror?.(err);
        });
    }
  }
  (globalThis as unknown as { FileReader: typeof NodeFileReader }).FileReader = NodeFileReader;
}

const OUT_DIR = path.resolve(process.cwd(), 'public/assets/models');
fs.mkdirSync(OUT_DIR, { recursive: true });

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createBeveledBlock(
  width: number,
  height: number,
  depth: number,
  radius = 0.08,
  bevelSize = 0.03,
  bevelThickness = 0.03,
): THREE.BufferGeometry {
  const w = Math.max(0.02, width - bevelSize * 2);
  const h = Math.max(0.02, height - bevelSize * 2);
  const d = Math.max(0.02, depth - bevelThickness * 2);
  const r = Math.min(radius, w * 0.48, h * 0.48);
  const hw = w * 0.5;
  const hh = h * 0.5;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: 5,
  });
  geo.center();
  return geo;
}

function createCraggyRock(radius = 1.0, detail = 2, seed = 42): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    const n1 = Math.sin(nx * 3.1 + seed) * Math.cos(ny * 2.7 - seed * 0.6) * Math.sin(nz * 3.4 + seed * 0.3);
    const n2 = Math.cos(nx * 6.3 - ny * 4.9 + nz * 5.7 + seed * 1.3) * 0.35;
    const facet = 1.0 + n1 * 0.24 + n2 * 0.14;
    const baseY = y < 0 ? y * 0.72 : y;
    pos.setXYZ(i, x * facet, baseY * facet, z * facet);
  }
  geo.computeVertexNormals();
  return geo;
}

function tagSkinWeights(
  geo: THREE.BufferGeometry,
  boneMap: (x: number, y: number, z: number) => [number, number, number, number],
): THREE.BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo;
  const pos = nonIndexed.attributes.position;
  const si = new Uint16Array(pos.count * 4);
  const sw = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const [b0, w0, b1, w1] = boneMap(pos.getX(i), pos.getY(i), pos.getZ(i));
    const sum = w0 + w1 || 1;
    si[i * 4] = b0;
    si[i * 4 + 1] = b1;
    sw[i * 4] = w0 / sum;
    sw[i * 4 + 1] = w1 / sum;
  }
  nonIndexed.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  nonIndexed.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return nonIndexed;
}

function mergeSkinnedParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    return g;
  });
  return mergeGeometries(normalized, false)!;
}

function qTrack(boneName: string, times: number[], eulers: [number, number, number][]): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, 'XYZ');
  for (const [rx, ry, rz] of eulers) {
    e.set(rx, ry, rz);
    q.setFromEuler(e);
    values.push(q.x, q.y, q.z, q.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
}

function vTrack(nodePath: string, times: number[], vecs: [number, number, number][]): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  for (const [x, y, z] of vecs) values.push(x, y, z);
  return new THREE.VectorKeyframeTrack(`${nodePath}.position`, times, values);
}

async function exportGLB(name: string, root: THREE.Object3D, animations: THREE.AnimationClip[] = []) {
  const exporter = new GLTFExporter();
  const arrayBuffer = (await exporter.parseAsync(root, {
    binary: true,
    animations,
  })) as ArrayBuffer;
  const outPath = path.join(OUT_DIR, name);
  fs.writeFileSync(outPath, Buffer.from(arrayBuffer));
  console.log(`Exported ${name} (${(arrayBuffer.byteLength / 1024).toFixed(1)} KB, ${animations.length} clips)`);
}

// ============================================================================
// 1. RIGGED HUMANOID EXPLORER (SkinnedMesh + Gear Slots + 11 AnimationClips)
// ============================================================================
async function buildExplorerGLB() {
  const root = new THREE.Group();
  root.name = 'ExplorerRoot';

  // Bone hierarchy (world-space rest pose matches upright human at y=0 ground)
  const bHips = new THREE.Bone(); bHips.name = 'Hips'; bHips.position.set(0, 0.92, 0);
  const bSpine = new THREE.Bone(); bSpine.name = 'Spine'; bSpine.position.set(0, 0.14, 0);
  const bChest = new THREE.Bone(); bChest.name = 'Chest'; bChest.position.set(0, 0.24, 0);
  const bNeck = new THREE.Bone(); bNeck.name = 'Neck'; bNeck.position.set(0, 0.22, 0);
  const bHead = new THREE.Bone(); bHead.name = 'Head'; bHead.position.set(0, 0.1, 0);

  const bUpperArmL = new THREE.Bone(); bUpperArmL.name = 'UpperArmL'; bUpperArmL.position.set(-0.27, 0.16, 0);
  const bForearmL = new THREE.Bone(); bForearmL.name = 'ForearmL'; bForearmL.position.set(0, -0.28, 0);
  const bUpperArmR = new THREE.Bone(); bUpperArmR.name = 'UpperArmR'; bUpperArmR.position.set(0.27, 0.16, 0);
  const bForearmR = new THREE.Bone(); bForearmR.name = 'ForearmR'; bForearmR.position.set(0, -0.28, 0);

  const bThighL = new THREE.Bone(); bThighL.name = 'ThighL'; bThighL.position.set(-0.115, -0.04, 0);
  const bShinL = new THREE.Bone(); bShinL.name = 'ShinL'; bShinL.position.set(0, -0.42, 0);
  const bThighR = new THREE.Bone(); bThighR.name = 'ThighR'; bThighR.position.set(0.115, -0.04, 0);
  const bShinR = new THREE.Bone(); bShinR.name = 'ShinR'; bShinR.position.set(0, -0.42, 0);
  const bSash = new THREE.Bone(); bSash.name = 'SashTail'; bSash.position.set(0.16, 0.06, 0.16);

  bHips.add(bSpine, bThighL, bThighR, bSash);
  bSpine.add(bChest);
  bChest.add(bNeck, bUpperArmL, bUpperArmR);
  bNeck.add(bHead);
  bUpperArmL.add(bForearmL);
  bUpperArmR.add(bForearmR);
  bThighL.add(bShinL);
  bThighR.add(bShinR);

  const bones = [
    bHips,      // 0
    bSpine,     // 1
    bChest,     // 2
    bNeck,      // 3
    bHead,      // 4
    bUpperArmL, // 5
    bForearmL,  // 6
    bUpperArmR, // 7
    bForearmR,  // 8
    bThighL,    // 9
    bShinL,     // 10
    bThighR,    // 11
    bShinR,     // 12
    bSash,      // 13
  ];

  // Smooth multi-bone weighted Tunic/Torso continuous mesh (Hips 0 -> Spine 1 -> Chest 2 -> UpperArmL 5 / UpperArmR 7)
  const tunicParts: THREE.BufferGeometry[] = [];
  const torsoGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.86),
      new THREE.Vector2(0.175, 0.88),
      new THREE.Vector2(0.165, 1.04),
      new THREE.Vector2(0.185, 1.2),
      new THREE.Vector2(0.235, 1.38),
      new THREE.Vector2(0.21, 1.49),
      new THREE.Vector2(0.09, 1.54),
      new THREE.Vector2(0.0, 1.54),
    ],
    20,
  );
  torsoGeo.scale(1.18, 1, 0.78);
  tunicParts.push(
    tagSkinWeights(torsoGeo, (_x, y) => {
      if (y < 1.02) return [0, 0.75, 1, 0.25];
      if (y < 1.26) return [1, 0.65, 2, 0.35];
      return [2, 0.85, 1, 0.15];
    }),
  );

  // Sleeves + shoulder caps weighted to UpperArmL(5) / UpperArmR(7) blended into Chest(2)
  const sleeveGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -0.24),
      new THREE.Vector2(0.06, -0.22),
      new THREE.Vector2(0.072, -0.04),
      new THREE.Vector2(0.078, 0.04),
      new THREE.Vector2(0, 0.07),
    ],
    14,
  );
  for (const [side, armIdx] of [[-1, 5], [1, 7]] as const) {
    const sg = sleeveGeo.clone().translate(side * 0.27, 1.46, 0);
    tunicParts.push(
      tagSkinWeights(sg, (_x, y) => {
        const shoulderBlend = THREE.MathUtils.clamp((y - 1.36) / 0.14, 0, 1) * 0.35;
        return [armIdx, 1 - shoulderBlend, 2, shoulderBlend];
      }),
    );
  }
  const tunicGeo = mergeSkinnedParts(tunicParts);
  const tunicMat = new THREE.MeshStandardMaterial({ name: 'Mat_Tunic', color: 0x3b6e5c, roughness: 0.78, metalness: 0.04 });
  const tunicMesh = new THREE.SkinnedMesh(tunicGeo, tunicMat);
  tunicMesh.name = 'Explorer_Tunic';

  // Continuous Skinned Pants & Thigh/Knee/Calf Deformation (Hips 0 -> ThighL 9 -> ShinL 10, ThighR 11 -> ShinR 12)
  const pantsParts: THREE.BufferGeometry[] = [];
  const pelvisGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -0.1),
      new THREE.Vector2(0.18, -0.08),
      new THREE.Vector2(0.2, 0.02),
      new THREE.Vector2(0.185, 0.1),
      new THREE.Vector2(0, 0.1),
    ],
    18,
  );
  pelvisGeo.scale(1.14, 1, 0.85);
  pelvisGeo.translate(0, 0.9, 0);
  pantsParts.push(tagSkinWeights(pelvisGeo, () => [0, 1, 0, 0]));

  const legGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -0.74),
      new THREE.Vector2(0.056, -0.72),
      new THREE.Vector2(0.075, -0.52),
      new THREE.Vector2(0.072, -0.42),
      new THREE.Vector2(0.088, -0.22),
      new THREE.Vector2(0.095, -0.02),
      new THREE.Vector2(0.075, 0.05),
      new THREE.Vector2(0, 0.05),
    ],
    16,
  );
  for (const [side, thighIdx, shinIdx] of [[-1, 9, 10], [1, 11, 12]] as const) {
    const lg = legGeo.clone().translate(side * 0.115, 0.88, 0);
    pantsParts.push(
      tagSkinWeights(lg, (_x, y) => {
        if (y > 0.84) return [thighIdx, 0.72, 0, 0.28];
        if (y > 0.54) return [thighIdx, 1, 0, 0];
        if (y > 0.4) {
          const t = (0.54 - y) / 0.14;
          return [thighIdx, 1 - t, shinIdx, t];
        }
        return [shinIdx, 1, 0, 0];
      }),
    );
  }
  const pantsGeo = mergeSkinnedParts(pantsParts);
  const pantsMat = new THREE.MeshStandardMaterial({ name: 'Mat_Pants', color: 0x38342e, roughness: 0.86, metalness: 0.02 });
  const pantsMesh = new THREE.SkinnedMesh(pantsGeo, pantsMat);
  pantsMesh.name = 'Explorer_Pants';

  // Continuous Skinned Arms Skin (Neck/Head + Forearms)
  const skinParts: THREE.BufferGeometry[] = [];
  const neckGeo = new THREE.CylinderGeometry(0.06, 0.075, 0.14, 14).translate(0, 1.56, 0);
  skinParts.push(tagSkinWeights(neckGeo, (_x, y) => (y > 1.58 ? [4, 0.7, 3, 0.3] : [3, 0.8, 2, 0.2])));

  const skullGeo = new THREE.SphereGeometry(0.148, 20, 16);
  const skullPos = skullGeo.attributes.position;
  for (let i = 0; i < skullPos.count; i++) {
    let x = skullPos.getX(i);
    const y = skullPos.getY(i);
    let z = skullPos.getZ(i);
    if (y < -0.02) {
      const jawT = Math.min(1, (-0.02 - y) / 0.13);
      x *= 1 - jawT * 0.28;
      if (z < 0) z -= jawT * 0.02;
    }
    skullPos.setXYZ(i, x * 0.92, y * 1.08, z * 0.98);
  }
  skullGeo.computeVertexNormals();
  skullGeo.translate(0, 1.78, 0);
  skinParts.push(tagSkinWeights(skullGeo, () => [4, 1, 0, 0]));

  const noseGeo = new THREE.CapsuleGeometry(0.015, 0.032, 4, 8).rotateX(0.48).translate(0, 1.77, -0.142);
  skinParts.push(tagSkinWeights(noseGeo, () => [4, 1, 0, 0]));

  for (const [side, armIdx, foreIdx] of [[-1, 5, 6], [1, 7, 8]] as const) {
    const fg = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, -0.26),
        new THREE.Vector2(0.042, -0.24),
        new THREE.Vector2(0.055, -0.08),
        new THREE.Vector2(0.054, 0.03),
        new THREE.Vector2(0, 0.03),
      ],
      14,
    ).translate(side * 0.27, 1.18, 0);
    skinParts.push(
      tagSkinWeights(fg, (_x, y) => {
        if (y > 1.15) return [armIdx, 0.45, foreIdx, 0.55];
        return [foreIdx, 1, 0, 0];
      }),
    );
  }
  const skinGeo = mergeSkinnedParts(skinParts);
  const skinMat = new THREE.MeshStandardMaterial({ name: 'Mat_Skin', color: 0xd9a47e, roughness: 0.54, metalness: 0.0 });
  const skinMesh = new THREE.SkinnedMesh(skinGeo, skinMat);
  skinMesh.name = 'Explorer_Skin';

  // Flowing Skinned Sash Ribbon (Hips 0 -> SashTail 13)
  const sashGeo = new THREE.PlaneGeometry(0.14, 0.48, 3, 10);
  const sPos = sashGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const px = sPos.getX(i);
    const py = sPos.getY(i);
    const t = (0.24 - py) / 0.48;
    const taper = 1 - t * 0.48;
    sPos.setXYZ(i, px * taper, py - 0.24, Math.sin(t * Math.PI * 1.5) * 0.04 + t * t * 0.06);
  }
  sashGeo.computeVertexNormals();
  sashGeo.rotateX(0.32);
  sashGeo.translate(0.16, 0.98, 0.16);
  const skinnedSashGeo = tagSkinWeights(sashGeo, (_x, y) => {
    const t = THREE.MathUtils.clamp((0.98 - y) / 0.48, 0, 1);
    return [13, t, 0, 1 - t];
  });
  const sashMat = new THREE.MeshStandardMaterial({
    name: 'Mat_Sash',
    color: 0xc83e33,
    roughness: 0.68,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const sashMesh = new THREE.SkinnedMesh(skinnedSashGeo, sashMat);
  sashMesh.name = 'Explorer_Sash';

  // Bind single shared skeleton across all SkinnedMeshes (update world matrices first so boneInverses are exact!)
  root.add(bHips);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  for (const sm of [tunicMesh, pantsMesh, skinMesh, sashMesh]) {
    sm.castShadow = true;
    sm.receiveShadow = true;
    sm.bind(skeleton);
    root.add(sm);
  }

  // Bone-attached rigid sculpted equipment (Boots, Gloves, Pack, Hair, Eyes, Hat, Goggles, Lantern)
  const bootMat = new THREE.MeshStandardMaterial({ name: 'Mat_Boots', color: 0x4d2f1a, roughness: 0.46, metalness: 0.12 });
  const packMat = new THREE.MeshStandardMaterial({ name: 'Mat_Pack', color: 0x6b4528, roughness: 0.56, metalness: 0.1 });
  const hairMat = new THREE.MeshStandardMaterial({ name: 'Mat_Hair', color: 0x3b2314, roughness: 0.58, metalness: 0.08 });
  const bronzeMat = new THREE.MeshStandardMaterial({ name: 'Mat_Bronze', color: 0xc9923d, roughness: 0.25, metalness: 0.9 });
  const glowMat = new THREE.MeshStandardMaterial({
    name: 'Mat_LanternGlow',
    color: 0x3ef0ff,
    emissive: 0x1ee6ff,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ name: 'Mat_Eye', color: 0x191614 });

  // Boots on ShinL & ShinR
  for (const shin of [bShinL, bShinR]) {
    const bootCollar = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 8, 16), packMat);
    bootCollar.rotation.x = Math.PI / 2;
    bootCollar.position.set(0, -0.31, -0.005);
    const bootAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.072, 0.12, 14), bootMat);
    bootAnkle.position.set(0, -0.37, -0.01);
    const bootVamp = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.13, 6, 12), bootMat);
    bootVamp.rotation.x = Math.PI / 2;
    bootVamp.scale.set(1.08, 1, 0.78);
    bootVamp.position.set(0, -0.415, -0.058);
    const bootSole = new THREE.Mesh(createBeveledBlock(0.125, 0.04, 0.25, 0.05, 0.01, 0.01), bootMat);
    bootSole.position.set(0, -0.445, -0.052);
    shin.add(bootCollar, bootAnkle, bootVamp, bootSole);
  }

  // Gloves & Compass on ForearmL / ForearmR
  for (const [forearm, isRight] of [[bForearmL, false], [bForearmR, true]] as const) {
    const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.05, 6, 10), bootMat);
    palm.position.set(0, -0.265, 0);
    forearm.add(palm);
    if (isRight) {
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.13, 14), bronzeMat);
      bracer.position.set(0, -0.16, 0);
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 12), glowMat);
      dial.rotation.z = Math.PI / 2;
      dial.position.set(0.058, -0.16, 0);
      forearm.add(bracer, dial);
    }
  }

  // Backpack + Bandolier + Collar + Toggleable Lantern on Chest
  const pack = new THREE.Mesh(createBeveledBlock(0.3, 0.36, 0.16, 0.075, 0.03, 0.03), packMat);
  pack.position.set(0, 0.04, 0.21);
  const bedroll = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.2, 6, 12), sashMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.23, 0.2);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 10, 20), sashMat);
  collar.rotation.x = Math.PI / 2 + 0.12;
  collar.position.set(0, 0.22, 0);
  const lanternGroup = new THREE.Group();
  lanternGroup.name = 'Gear_Lantern';
  const lHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.13, 10), bronzeMat);
  lHousing.position.set(0.18, -0.02, 0.24);
  const lCore = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), glowMat);
  lCore.position.set(0.18, -0.02, 0.24);
  lanternGroup.add(lHousing, lCore);
  bChest.add(pack, bedroll, collar, lanternGroup);

  // Hair + Eyes + Toggleable Hat & Goggles on Head
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.156, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairCrown.position.set(0, 0.22, 0.015);
  hairCrown.rotation.x = 0.22;
  const ponyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.23, 0.135),
    new THREE.Vector3(0, 0.19, 0.22),
    new THREE.Vector3(0.02, 0.09, 0.265),
    new THREE.Vector3(0.01, -0.01, 0.24),
  ]);
  const ponytail = new THREE.Mesh(new THREE.TubeGeometry(ponyCurve, 12, 0.038, 10, false), hairMat);
  bHead.add(hairCrown, ponytail);

  for (const sx of [-0.048, 0.048]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
    eye.position.set(sx, 0.185, -0.136);
    bHead.add(eye);
  }

  const hatGroup = new THREE.Group();
  hatGroup.name = 'Gear_Hat';
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.295, 0.026, 22), packMat);
  brim.position.set(0, 0.305, 0.01);
  brim.rotation.x = -0.06;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.165, 0.135, 18), packMat);
  crown.position.set(0, 0.365, 0.01);
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.168, 0.034, 18), sashMat);
  hatBand.position.set(0, 0.325, 0.01);
  hatGroup.add(brim, crown, hatBand);

  const gogglesGroup = new THREE.Group();
  gogglesGroup.name = 'Gear_Goggles';
  const gStrap = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.018, 8, 20), packMat);
  gStrap.rotation.x = Math.PI / 2;
  gStrap.position.set(0, 0.28, 0);
  gogglesGroup.add(gStrap);
  for (const gx of [-0.052, 0.052]) {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 8, 16), bronzeMat);
    frame.position.set(gx, 0.29, -0.144);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), glowMat);
    lens.scale.set(1, 1, 0.45);
    lens.position.set(gx, 0.29, -0.141);
    gogglesGroup.add(frame, lens);
  }
  bHead.add(hatGroup, gogglesGroup);

  // Build 11 Skeletal AnimationClips
  const idleClip = new THREE.AnimationClip('idle', 2.4, [
    vTrack('Hips', [0, 1.2, 2.4], [[0, 0.92, 0], [0, 0.94, 0], [0, 0.92, 0]]),
    qTrack('Chest', [0, 1.2, 2.4], [[0.03, 0, 0], [0.06, 0.04, 0], [0.03, 0, 0]]),
    qTrack('Head', [0, 0.8, 1.6, 2.4], [[0, 0, 0], [0.02, 0.14, 0], [-0.02, -0.12, 0], [0, 0, 0]]),
    qTrack('UpperArmL', [0, 1.2, 2.4], [[0.05, 0, 0.12], [-0.04, 0, 0.15], [0.05, 0, 0.12]]),
    qTrack('UpperArmR', [0, 1.2, 2.4], [[-0.04, 0, -0.12], [0.05, 0, -0.15], [-0.04, 0, -0.12]]),
    qTrack('ForearmL', [0, 2.4], [[-0.36, 0, 0], [-0.36, 0, 0]]),
    qTrack('ForearmR', [0, 2.4], [[-0.36, 0, 0], [-0.36, 0, 0]]),
    qTrack('SashTail', [0, 1.2, 2.4], [[0.18, 0, 0], [0.32, 0.08, 0], [0.18, 0, 0]]),
  ]);

  const runClip = new THREE.AnimationClip('run', 0.68, [
    vTrack('Hips', [0, 0.17, 0.34, 0.51, 0.68], [
      [0, 0.9, 0], [0, 0.97, 0], [0, 0.9, 0], [0, 0.97, 0], [0, 0.9, 0],
    ]),
    qTrack('Hips', [0, 0.17, 0.34, 0.51, 0.68], [
      [0, 0.08, 0], [0, 0, 0], [0, -0.08, 0], [0, 0, 0], [0, 0.08, 0],
    ]),
    qTrack('Spine', [0, 0.68], [[0.12, 0, 0], [0.12, 0, 0]]),
    qTrack('Chest', [0, 0.17, 0.34, 0.51, 0.68], [
      [0.14, -0.1, 0], [0.12, 0, 0], [0.14, 0.1, 0], [0.12, 0, 0], [0.14, -0.1, 0],
    ]),
    qTrack('Head', [0, 0.68], [[-0.18, 0, 0], [-0.18, 0, 0]]),
    qTrack('ThighL', [0, 0.17, 0.34, 0.51, 0.68], [
      [0.88, 0, 0], [0.12, 0, 0], [-0.78, 0, 0], [-0.12, 0, 0], [0.88, 0, 0],
    ]),
    qTrack('ShinL', [0, 0.17, 0.34, 0.51, 0.68], [
      [0.2, 0, 0], [1.1, 0, 0], [0.85, 0, 0], [0.15, 0, 0], [0.2, 0, 0],
    ]),
    qTrack('ThighR', [0, 0.17, 0.34, 0.51, 0.68], [
      [-0.78, 0, 0], [-0.12, 0, 0], [0.88, 0, 0], [0.12, 0, 0], [-0.78, 0, 0],
    ]),
    qTrack('ShinR', [0, 0.17, 0.34, 0.51, 0.68], [
      [0.85, 0, 0], [0.15, 0, 0], [0.2, 0, 0], [1.1, 0, 0], [0.85, 0, 0],
    ]),
    qTrack('UpperArmL', [0, 0.17, 0.34, 0.51, 0.68], [
      [-0.85, 0, 0.1], [0, 0, 0.1], [0.85, 0, 0.1], [0, 0, 0.1], [-0.85, 0, 0.1],
    ]),
    qTrack('ForearmL', [0, 0.34, 0.68], [[-1.15, 0, 0], [-0.78, 0, 0], [-1.15, 0, 0]]),
    qTrack('UpperArmR', [0, 0.17, 0.34, 0.51, 0.68], [
      [0.85, 0, -0.1], [0, 0, -0.1], [-0.85, 0, -0.1], [0, 0, -0.1], [0.85, 0, -0.1],
    ]),
    qTrack('ForearmR', [0, 0.34, 0.68], [[-0.78, 0, 0], [-1.15, 0, 0], [-0.78, 0, 0]]),
    qTrack('SashTail', [0, 0.17, 0.34, 0.51, 0.68], [
      [0.65, 0.1, 0], [0.85, -0.1, 0], [0.62, 0.12, 0], [0.88, -0.08, 0], [0.65, 0.1, 0],
    ]),
  ]);

  const sprintClip = new THREE.AnimationClip('sprint', 0.56, [
    vTrack('Hips', [0, 0.14, 0.28, 0.42, 0.56], [
      [0, 0.88, 0], [0, 0.98, 0], [0, 0.88, 0], [0, 0.98, 0], [0, 0.88, 0],
    ]),
    qTrack('Spine', [0, 0.56], [[0.2, 0, 0], [0.2, 0, 0]]),
    qTrack('Chest', [0, 0.14, 0.28, 0.42, 0.56], [
      [0.2, -0.14, 0], [0.18, 0, 0], [0.2, 0.14, 0], [0.18, 0, 0], [0.2, -0.14, 0],
    ]),
    qTrack('Head', [0, 0.56], [[-0.28, 0, 0], [-0.28, 0, 0]]),
    qTrack('ThighL', [0, 0.28, 0.56], [[1.05, 0, 0], [-0.95, 0, 0], [1.05, 0, 0]]),
    qTrack('ShinL', [0, 0.14, 0.28, 0.42, 0.56], [[0.22, 0, 0], [1.22, 0, 0], [0.95, 0, 0], [0.16, 0, 0], [0.22, 0, 0]]),
    qTrack('ThighR', [0, 0.28, 0.56], [[-0.95, 0, 0], [1.05, 0, 0], [-0.95, 0, 0]]),
    qTrack('ShinR', [0, 0.14, 0.28, 0.42, 0.56], [[0.95, 0, 0], [0.16, 0, 0], [0.22, 0, 0], [1.22, 0, 0], [0.95, 0, 0]]),
    qTrack('UpperArmL', [0, 0.28, 0.56], [[-1.05, 0, 0.1], [1.02, 0, 0.1], [-1.05, 0, 0.1]]),
    qTrack('UpperArmR', [0, 0.28, 0.56], [[1.02, 0, -0.1], [-1.05, 0, -0.1], [1.02, 0, -0.1]]),
    qTrack('ForearmL', [0, 0.56], [[-1.2, 0, 0], [-1.2, 0, 0]]),
    qTrack('ForearmR', [0, 0.56], [[-1.2, 0, 0], [-1.2, 0, 0]]),
    qTrack('SashTail', [0, 0.28, 0.56], [[0.95, 0.12, 0], [1.1, -0.12, 0], [0.95, 0.12, 0]]),
  ]);

  const jumpClip = new THREE.AnimationClip('jump', 0.65, [
    vTrack('Hips', [0, 0.25, 0.65], [[0, 0.92, 0], [0, 0.96, 0], [0, 0.92, 0]]),
    qTrack('Spine', [0, 0.3, 0.65], [[0.14, 0, 0], [0.06, 0, 0], [0.12, 0, 0]]),
    qTrack('Chest', [0, 0.65], [[0.1, 0, 0], [0.1, 0, 0]]),
    qTrack('ThighL', [0, 0.22, 0.65], [[0.98, 0, 0], [0.88, 0, 0], [0.65, 0, 0]]),
    qTrack('ShinL', [0, 0.22, 0.65], [[1.1, 0, 0], [1.0, 0, 0], [0.75, 0, 0]]),
    qTrack('ThighR', [0, 0.22, 0.65], [[-0.45, 0, 0], [-0.35, 0, 0], [-0.15, 0, 0]]),
    qTrack('ShinR', [0, 0.65], [[0.42, 0, 0], [0.35, 0, 0]]),
    qTrack('UpperArmL', [0, 0.3, 0.65], [[1.45, 0, 0.35], [1.15, 0, 0.28], [0.75, 0, 0.2]]),
    qTrack('UpperArmR', [0, 0.3, 0.65], [[-0.55, 0, -0.25], [-0.45, 0, -0.22], [-0.3, 0, -0.18]]),
    qTrack('SashTail', [0, 0.65], [[0.82, 0, 0], [0.55, 0, 0]]),
  ]);

  const landClip = new THREE.AnimationClip('land', 0.28, [
    vTrack('Hips', [0, 0.12, 0.28], [[0, 0.9, 0], [0, 0.76, 0], [0, 0.92, 0]]),
    qTrack('Chest', [0, 0.12, 0.28], [[0.15, 0, 0], [0.32, 0, 0], [0.14, 0, 0]]),
    qTrack('ThighL', [0, 0.12, 0.28], [[0.3, 0, 0], [0.65, 0, 0], [0.15, 0, 0]]),
    qTrack('ShinL', [0, 0.12, 0.28], [[0.4, 0, 0], [0.95, 0, 0], [0.25, 0, 0]]),
    qTrack('ThighR', [0, 0.12, 0.28], [[0.3, 0, 0], [0.65, 0, 0], [0.15, 0, 0]]),
    qTrack('ShinR', [0, 0.12, 0.28], [[0.4, 0, 0], [0.95, 0, 0], [0.25, 0, 0]]),
  ]);

  const slideClip = new THREE.AnimationClip('slide', 0.68, [
    vTrack('Hips', [0, 0.12, 0.56, 0.68], [[0, 0.44, 0], [0, 0.36, 0], [0, 0.36, 0], [0, 0.65, 0]]),
    qTrack('Spine', [0, 0.12, 0.56, 0.68], [[-0.45, 0, 0], [-0.58, 0, 0], [-0.58, 0, 0], [-0.15, 0, 0]]),
    qTrack('Chest', [0, 0.12, 0.56, 0.68], [[-0.25, 0, 0], [-0.32, 0, 0], [-0.32, 0, 0], [0, 0, 0]]),
    qTrack('Head', [0, 0.12, 0.56, 0.68], [[0.48, 0, 0], [0.58, 0, 0], [0.58, 0, 0], [0.15, 0, 0]]),
    qTrack('ThighL', [0, 0.12, 0.56, 0.68], [[1.15, 0, 0], [1.3, 0, 0], [1.3, 0, 0], [0.4, 0, 0]]),
    qTrack('ShinL', [0, 0.68], [[0.14, 0, 0], [0.18, 0, 0]]),
    qTrack('ThighR', [0, 0.12, 0.56, 0.68], [[0.35, 0, 0], [0.42, 0, 0], [0.42, 0, 0], [0.1, 0, 0]]),
    qTrack('ShinR', [0, 0.12, 0.56, 0.68], [[1.1, 0, 0], [1.28, 0, 0], [1.28, 0, 0], [0.4, 0, 0]]),
    qTrack('UpperArmL', [0, 0.56, 0.68], [[-0.68, 0, 0.35], [-0.68, 0, 0.35], [-0.2, 0, 0.15]]),
    qTrack('UpperArmR', [0, 0.56, 0.68], [[-0.68, 0, -0.35], [-0.68, 0, -0.35], [-0.2, 0, -0.15]]),
    qTrack('SashTail', [0, 0.68], [[0.95, 0, 0], [0.7, 0, 0]]),
  ]);

  const turnLeftClip = new THREE.AnimationClip('turn_left', 0.34, [
    qTrack('Hips', [0, 0.16, 0.34], [[0, 0.12, 0.08], [0, 0.25, 0.12], [0, 0, 0]]),
    qTrack('Chest', [0, 0.16, 0.34], [[0.16, 0.22, 0.14], [0.16, 0.3, 0.18], [0.14, 0, 0]]),
  ]);

  const turnRightClip = new THREE.AnimationClip('turn_right', 0.34, [
    qTrack('Hips', [0, 0.16, 0.34], [[0, -0.12, -0.08], [0, -0.25, -0.12], [0, 0, 0]]),
    qTrack('Chest', [0, 0.16, 0.34], [[0.16, -0.22, -0.14], [0.16, -0.3, -0.18], [0.14, 0, 0]]),
  ]);

  const stumbleClip = new THREE.AnimationClip('stumble', 0.52, [
    vTrack('Hips', [0, 0.18, 0.36, 0.52], [[0, 0.85, 0], [0, 0.72, 0.08], [0, 0.84, 0.04], [0, 0.91, 0]]),
    qTrack('Spine', [0, 0.18, 0.52], [[0.1, 0, 0], [0.48, 0.18, 0.14], [0.15, 0, 0]]),
    qTrack('UpperArmL', [0, 0.18, 0.36, 0.52], [[0.2, 0, 0.5], [1.2, 0, 0.8], [-0.4, 0, 0.4], [0, 0, 0.15]]),
    qTrack('UpperArmR', [0, 0.18, 0.36, 0.52], [[-0.2, 0, -0.5], [-0.9, 0, -0.8], [0.6, 0, -0.4], [0, 0, -0.15]]),
  ]);

  const fallClip = new THREE.AnimationClip('fall', 0.6, [
    qTrack('Spine', [0, 0.3, 0.6], [[-0.18, 0, 0], [-0.28, 0.1, 0], [-0.18, 0, 0]]),
    qTrack('UpperArmL', [0, 0.3, 0.6], [[1.6, 0, 0.6], [1.9, 0, 0.9], [1.6, 0, 0.6]]),
    qTrack('UpperArmR', [0, 0.3, 0.6], [[1.8, 0, -0.7], [1.5, 0, -0.9], [1.8, 0, -0.7]]),
    qTrack('ThighL', [0, 0.3, 0.6], [[0.4, 0, 0], [-0.35, 0, 0], [0.4, 0, 0]]),
    qTrack('ThighR', [0, 0.3, 0.6], [[-0.35, 0, 0], [0.4, 0, 0], [-0.35, 0, 0]]),
  ]);

  const deathClip = new THREE.AnimationClip('death', 0.65, [
    vTrack('Hips', [0, 0.3, 0.65], [[0, 0.9, 0], [0, 0.45, 0.15], [0, 0.24, 0.3]]),
    qTrack('Hips', [0, 0.3, 0.65], [[0, 0, 0], [-0.75, 0, 0.1], [-1.35, 0, 0.15]]),
    qTrack('Chest', [0, 0.3, 0.65], [[0, 0, 0], [-0.3, 0, 0], [-0.25, 0.15, 0]]),
    qTrack('UpperArmL', [0, 0.65], [[0.2, 0, 0.4], [0.85, 0, 0.7]]),
    qTrack('UpperArmR', [0, 0.65], [[0.2, 0, -0.4], [0.85, 0, -0.7]]),
  ]);

  await exportGLB('explorer.glb', root, [
    idleClip,
    runClip,
    sprintClip,
    jumpClip,
    landClip,
    slideClip,
    turnLeftClip,
    turnRightClip,
    stumbleClip,
    fallClip,
    deathClip,
  ]);
}

// ============================================================================
// 2. RIGGED GUARDIAN PANTHER (SkinnedMesh + Run & Lunge Clips)
// ============================================================================
async function buildGuardianGLB() {
  const root = new THREE.Group();
  root.name = 'GuardianRoot';

  const bRoot = new THREE.Bone(); bRoot.name = 'G_Root'; bRoot.position.set(0, 1.35, 0);
  const bChest = new THREE.Bone(); bChest.name = 'G_Chest'; bChest.position.set(0, 0.08, -0.45);
  const bHead = new THREE.Bone(); bHead.name = 'G_Head'; bHead.position.set(0, 0.32, -0.46);
  const bTail1 = new THREE.Bone(); bTail1.name = 'G_Tail1'; bTail1.position.set(0, 0.04, 0.85);
  const bFrontL = new THREE.Bone(); bFrontL.name = 'G_FrontL'; bFrontL.position.set(-0.56, -0.04, -0.1);
  const bFrontR = new THREE.Bone(); bFrontR.name = 'G_FrontR'; bFrontR.position.set(0.56, -0.04, -0.1);
  const bBackL = new THREE.Bone(); bBackL.name = 'G_BackL'; bBackL.position.set(-0.5, -0.25, 0.52);
  const bBackR = new THREE.Bone(); bBackR.name = 'G_BackR'; bBackR.position.set(0.5, -0.25, 0.52);

  bRoot.add(bChest, bTail1, bBackL, bBackR);
  bChest.add(bHead, bFrontL, bFrontR);
  const bones = [bRoot, bChest, bHead, bTail1, bFrontL, bFrontR, bBackL, bBackR];

  const hideParts: THREE.BufferGeometry[] = [];
  const chestGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -1.05),
      new THREE.Vector2(0.45, -0.9),
      new THREE.Vector2(0.54, -0.35),
      new THREE.Vector2(0.76, 0.25),
      new THREE.Vector2(0.82, 0.65),
      new THREE.Vector2(0.52, 0.98),
      new THREE.Vector2(0, 1.02),
    ],
    18,
  );
  chestGeo.rotateX(-Math.PI / 2);
  chestGeo.scale(0.94, 0.84, 1);
  chestGeo.translate(0, 1.4, 0.1);
  hideParts.push(
    tagSkinWeights(chestGeo, (_x, _y, z) => {
      if (z < -0.25) return [1, 0.85, 0, 0.15];
      if (z < 0.25) return [0, 0.55, 1, 0.45];
      return [0, 1, 0, 0];
    }),
  );

  const skullGeo = new THREE.SphereGeometry(0.44, 16, 14).scale(0.94, 0.86, 1.15).translate(0, 1.8, -0.82);
  hideParts.push(tagSkinWeights(skullGeo, () => [2, 1, 0, 0]));
  const muzzleGeo = new THREE.CapsuleGeometry(0.16, 0.22, 6, 10).rotateX(Math.PI / 2).translate(0, 1.68, -1.18);
  hideParts.push(tagSkinWeights(muzzleGeo, () => [2, 1, 0, 0]));

  const limbGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -1.02),
      new THREE.Vector2(0.13, -0.94),
      new THREE.Vector2(0.16, -0.52),
      new THREE.Vector2(0.21, -0.14),
      new THREE.Vector2(0.19, 0),
      new THREE.Vector2(0, 0),
    ],
    12,
  );
  for (const [bx, by, bz, idx] of [
    [-0.56, 1.38, -0.55, 4],
    [0.56, 1.38, -0.55, 5],
    [-0.5, 1.1, 0.52, 6],
    [0.5, 1.1, 0.52, 7],
  ] as const) {
    hideParts.push(tagSkinWeights(limbGeo.clone().translate(bx, by, bz), () => [idx, 1, 0, 0]));
  }

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.38, 0.86),
    new THREE.Vector3(0, 1.56, 1.34),
    new THREE.Vector3(0.08, 1.9, 1.78),
  ]);
  hideParts.push(tagSkinWeights(new THREE.TubeGeometry(tailCurve, 12, 0.075, 8, false), () => [3, 1, 0, 0]));

  const hideMat = new THREE.MeshStandardMaterial({ name: 'Mat_GuardianHide', color: 0x1d1b22, roughness: 0.6, metalness: 0.14 });
  const hideMesh = new THREE.SkinnedMesh(mergeSkinnedParts(hideParts), hideMat);
  hideMesh.castShadow = true;
  root.add(bRoot);
  root.updateMatrixWorld(true);
  hideMesh.bind(new THREE.Skeleton(bones));
  root.add(hideMesh);

  // Armor & Eyes attached to bones
  const armorMat = new THREE.MeshStandardMaterial({ name: 'Mat_GuardianBronze', color: 0xc9923d, roughness: 0.28, metalness: 0.88 });
  const eyeMat = new THREE.MeshBasicMaterial({ name: 'Mat_GuardianEye', color: 0xff3b1f });
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 8, 16), armorMat);
  collar.position.set(0, 0.1, -0.15);
  bChest.add(collar);
  for (const sx of [-0.17, 0.17]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), eyeMat);
    eye.position.set(sx, 0.15, -0.36);
    bHead.add(eye);
  }

  const runClip = new THREE.AnimationClip('run', 0.6, [
    vTrack('G_Root', [0, 0.15, 0.3, 0.45, 0.6], [
      [0, 1.35, 0], [0, 1.56, 0], [0, 1.32, 0], [0, 1.52, 0], [0, 1.35, 0],
    ]),
    qTrack('G_Chest', [0, 0.15, 0.3, 0.6], [[0.14, 0, 0], [-0.16, 0, 0], [0.12, 0, 0], [0.14, 0, 0]]),
    qTrack('G_FrontL', [0, 0.3, 0.6], [[0.78, 0, 0], [-0.72, 0, 0], [0.78, 0, 0]]),
    qTrack('G_FrontR', [0, 0.3, 0.6], [[0.62, 0, 0], [-0.82, 0, 0], [0.62, 0, 0]]),
    qTrack('G_BackL', [0, 0.3, 0.6], [[-0.75, 0, 0], [0.75, 0, 0], [-0.75, 0, 0]]),
    qTrack('G_BackR', [0, 0.3, 0.6], [[-0.65, 0, 0], [0.85, 0, 0], [-0.65, 0, 0]]),
    qTrack('G_Tail1', [0, 0.3, 0.6], [[0, 0.38, 0], [0, -0.38, 0], [0, 0.38, 0]]),
  ]);

  const lungeClip = new THREE.AnimationClip('lunge', 0.5, [
    vTrack('G_Root', [0, 0.25, 0.5], [[0, 1.35, 0], [0, 1.82, -0.55], [0, 1.35, 0]]),
    qTrack('G_Chest', [0, 0.25, 0.5], [[0, 0, 0], [-0.28, 0, 0], [0, 0, 0]]),
    qTrack('G_FrontL', [0, 0.25, 0.5], [[0, 0, 0], [-1.1, 0, 0], [0, 0, 0]]),
    qTrack('G_FrontR', [0, 0.25, 0.5], [[0, 0, 0], [-1.1, 0, 0], [0, 0, 0]]),
  ]);

  await exportGLB('guardian_panther.glb', root, [runClip, lungeClip]);
}

// ============================================================================
// 3. ENVIRONMENT & WILDLIFE GLB MODELS (with LOD0 / LOD1 tier groups)
// ============================================================================
async function buildEnvironmentGLBs() {
  const barkMat = new THREE.MeshStandardMaterial({ name: 'Mat_Bark', color: 0x8f7156, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ name: 'Mat_Leaf', color: 0xffffff, roughness: 0.72, side: THREE.DoubleSide });
  const palmMat = new THREE.MeshStandardMaterial({ name: 'Mat_PalmFrond', color: 0xffffff, roughness: 0.66, side: THREE.DoubleSide });
  const fernMat = new THREE.MeshStandardMaterial({ name: 'Mat_Fern', color: 0xffffff, roughness: 0.76, side: THREE.DoubleSide });
  const rockMat = new THREE.MeshStandardMaterial({ name: 'Mat_CliffRock', color: 0xffffff, roughness: 0.92 });
  const stoneMat = new THREE.MeshStandardMaterial({ name: 'Mat_TempleStone', color: 0xffffff, roughness: 0.86 });
  const pillarMat = new THREE.MeshStandardMaterial({ name: 'Mat_Pillar', color: 0xdfd4bc, roughness: 0.74 });
  const bronzeMat = new THREE.MeshStandardMaterial({ name: 'Mat_Bronze', color: 0xc9923d, roughness: 0.25, metalness: 0.9 });
  const hazardMat = new THREE.MeshStandardMaterial({ name: 'Mat_Hazard', color: 0xffffff, roughness: 0.48, metalness: 0.16 });
  const ironMat = new THREE.MeshStandardMaterial({ name: 'Mat_DarkIron', color: 0x26282b, roughness: 0.36, metalness: 0.84 });

  // A. Banyan Tree (LOD0 + LOD1)
  {
    const root = new THREE.Group();
    const rand = seededRand(101);
    const buildTier = (detail: number) => {
      const g = new THREE.Group();
      const trunkParts: THREE.BufferGeometry[] = [];
      const h = 11.2;
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.18, h * 0.3, -0.1),
        new THREE.Vector3(-0.12, h * 0.58, 0.12),
        new THREE.Vector3(0, h * 0.74, 0),
      ]);
      trunkParts.push(new THREE.TubeGeometry(trunkCurve, detail === 0 ? 14 : 6, 0.62, detail === 0 ? 10 : 6, false));

      const rootCount = detail === 0 ? 6 : 3;
      for (let i = 0; i < rootCount; i++) {
        const a = (i / rootCount) * Math.PI * 2 + 0.3;
        const c = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(a) * 0.32, h * 0.25, Math.sin(a) * 0.32),
          new THREE.Vector3(Math.cos(a) * 1.15, h * 0.08, Math.sin(a) * 1.15),
          new THREE.Vector3(Math.cos(a) * 2.15, -0.25, Math.sin(a) * 2.15),
        ]);
        trunkParts.push(new THREE.TubeGeometry(c, detail === 0 ? 9 : 4, 0.22, detail === 0 ? 7 : 5, false));
      }

      const branchTips: THREE.Vector3[] = [];
      const branches = detail === 0 ? 5 : 3;
      for (let b = 0; b < branches; b++) {
        const ang = (b / branches) * Math.PI * 2 + rand() * 0.4;
        const tip = new THREE.Vector3(Math.cos(ang) * 4.4, h * (0.9 + (b % 2) * 0.16), Math.sin(ang) * 4.4);
        branchTips.push(tip);
        const bc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, h * 0.64, 0),
          new THREE.Vector3(tip.x * 0.5, h * 0.78, tip.z * 0.5),
          tip,
        ]);
        trunkParts.push(new THREE.TubeGeometry(bc, detail === 0 ? 10 : 5, 0.24, detail === 0 ? 7 : 5, false));
      }

      const trunkMesh = new THREE.Mesh(mergeSkinnedParts(trunkParts), barkMat);
      trunkMesh.castShadow = detail === 0;
      trunkMesh.receiveShadow = true;
      g.add(trunkMesh);

      const leafParts: THREE.BufferGeometry[] = [];
      const spraysPerTip = detail === 0 ? 3 : 2;
      const spraySize = 3.9;
      for (const tip of [...branchTips, new THREE.Vector3(0, h * 1.05, 0)]) {
        for (let s = 0; s < spraysPerTip; s++) {
          const card = new THREE.PlaneGeometry(spraySize, spraySize * 0.86, 2, 2);
          const pos = card.attributes.position;
          for (let v = 0; v < pos.count; v++) {
            const x = pos.getX(v);
            const y = pos.getY(v);
            pos.setZ(v, -((x * x + y * y) * 0.08));
          }
          card.computeVertexNormals();
          card.rotateX(-0.22 + (s % 2) * 0.36);
          card.rotateY((s / spraysPerTip) * Math.PI + rand() * 0.5);
          card.translate(tip.x + (rand() - 0.5) * 1.2, tip.y + (rand() - 0.5) * 0.6, tip.z + (rand() - 0.5) * 1.2);
          leafParts.push(card);
        }
      }
      const foliageMesh = new THREE.Mesh(mergeSkinnedParts(leafParts), leafMat);
      foliageMesh.castShadow = detail === 0;
      g.add(foliageMesh);
      return g;
    };

    const lod0 = buildTier(0); lod0.name = 'LOD0';
    const lod1 = buildTier(1); lod1.name = 'LOD1';
    root.add(lod0, lod1);
    await exportGLB('banyan_tree.glb', root);
  }

  // B. Palm Tree (LOD0 + LOD1)
  {
    const root = new THREE.Group();
    const buildTier = (detail: number) => {
      const g = new THREE.Group();
      const h = 9.4;
      const topPos = new THREE.Vector3(1.6, h, 0.4);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.45, h * 0.38, 0.1),
        new THREE.Vector3(1.15, h * 0.74, 0.25),
        topPos,
      ]);
      const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, detail === 0 ? 12 : 6, 0.27, detail === 0 ? 8 : 5, false), barkMat);
      trunk.castShadow = detail === 0;
      g.add(trunk);

      const frondGeo = new THREE.PlaneGeometry(3.8, 1.85, detail === 0 ? 6 : 3, 1);
      const fp = frondGeo.attributes.position;
      for (let i = 0; i < fp.count; i++) {
        const normX = (fp.getX(i) + 1.9) / 3.8;
        fp.setX(i, normX * 3.8);
        fp.setZ(i, Math.sin(normX * Math.PI) * 0.36 - normX * normX * 1.18);
      }
      frondGeo.computeVertexNormals();

      const frondParts: THREE.BufferGeometry[] = [];
      const count = detail === 0 ? 10 : 6;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const f = frondGeo.clone();
        f.rotateX(-Math.PI / 2 + (i % 2 === 0 ? -0.18 : 0.22));
        f.rotateY(ang);
        f.translate(topPos.x, topPos.y, topPos.z);
        frondParts.push(f);
      }
      const crown = new THREE.Mesh(mergeSkinnedParts(frondParts), palmMat);
      crown.castShadow = detail === 0;
      g.add(crown);
      return g;
    };
    const lod0 = buildTier(0); lod0.name = 'LOD0';
    const lod1 = buildTier(1); lod1.name = 'LOD1';
    root.add(lod0, lod1);
    await exportGLB('palm_tree.glb', root);
  }

  // C. Craggy Jungle Rock (LOD0 + LOD1)
  {
    const root = new THREE.Group();
    const lod0 = new THREE.Mesh(createCraggyRock(1.4, 2, 51), rockMat);
    lod0.name = 'LOD0';
    lod0.castShadow = true;
    lod0.receiveShadow = true;
    const lod1 = new THREE.Mesh(createCraggyRock(1.4, 1, 51), rockMat);
    lod1.name = 'LOD1';
    root.add(lod0, lod1);
    await exportGLB('jungle_rock.glb', root);
  }

  // D. Temple Archway (LOD0 + LOD1)
  {
    const root = new THREE.Group();
    const buildArch = (detail: number) => {
      const g = new THREE.Group();
      const width = 8.4;
      const height = 6.2;
      const half = width * 0.5;
      const stoneParts: THREE.BufferGeometry[] = [];
      const pillarParts: THREE.BufferGeometry[] = [];

      const colPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.66, 0),
        new THREE.Vector2(0.6, height * 0.18),
        new THREE.Vector2(0.62, height * 0.52),
        new THREE.Vector2(0.54, height * 0.92),
        new THREE.Vector2(0.6, height),
        new THREE.Vector2(0, height),
      ];
      const colGeo = new THREE.LatheGeometry(colPts, detail === 0 ? 16 : 8);

      for (const sx of [-half, half]) {
        stoneParts.push(createBeveledBlock(1.62, 0.72, 1.62, 0.12, 0.06, 0.06).translate(sx, 0.36, 0));
        pillarParts.push(colGeo.clone().translate(sx, 0, 0));
        stoneParts.push(createBeveledBlock(1.76, 0.56, 1.76, 0.12, 0.06, 0.06).translate(sx, height + 0.15, 0));
      }
      stoneParts.push(createBeveledBlock(width + 2.4, 0.96, 1.68, 0.14, 0.07, 0.07).translate(0, height + 0.72, 0));
      pillarParts.push(createBeveledBlock(width + 1.1, 0.58, 1.28, 0.12, 0.06, 0.06).translate(0, height + 1.42, 0));

      const stoneMesh = new THREE.Mesh(mergeSkinnedParts(stoneParts), stoneMat);
      stoneMesh.castShadow = detail === 0;
      stoneMesh.receiveShadow = true;
      const pillarMesh = new THREE.Mesh(mergeSkinnedParts(pillarParts), pillarMat);
      pillarMesh.castShadow = detail === 0;
      pillarMesh.receiveShadow = true;
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, detail === 0 ? 1 : 0), bronzeMat);
      crest.scale.set(1.8, 0.85, 0.8);
      crest.position.set(0, height + 2.05, 0);
      g.add(stoneMesh, pillarMesh, crest);
      return g;
    };
    const lod0 = buildArch(0); lod0.name = 'LOD0';
    const lod1 = buildArch(1); lod1.name = 'LOD1';
    root.add(lod0, lod1);
    await exportGLB('temple_arch.glb', root);
  }

  // E. Jungle Fern Cluster (LOD0 + LOD1)
  {
    const root = new THREE.Group();
    const buildFern = (count: number) => {
      const frondParts: THREE.BufferGeometry[] = [];
      for (let i = 0; i < count; i++) {
        const g = new THREE.PlaneGeometry(1.5, 1.45, 2, 3);
        const pos = g.attributes.position;
        for (let v = 0; v < pos.count; v++) {
          const yNorm = (pos.getY(v) + 0.725) / 1.45;
          pos.setZ(v, yNorm * yNorm * 0.48);
        }
        g.computeVertexNormals();
        g.rotateX(-0.48 - (i % 2) * 0.18);
        g.rotateY((i / count) * Math.PI * 2);
        g.translate(0, 0.52, 0);
        frondParts.push(g);
      }
      return new THREE.Mesh(mergeSkinnedParts(frondParts), fernMat);
    };
    const lod0 = buildFern(6); lod0.name = 'LOD0';
    const lod1 = buildFern(3); lod1.name = 'LOD1';
    root.add(lod0, lod1);
    await exportGLB('jungle_fern.glb', root);
  }

  // F. High-Visibility Guarded Temple Totem (distinct blocked-lane obstacle)
  {
    const ivoryMat = new THREE.MeshStandardMaterial({ name: 'Mat_Ivory', color: 0xf4ebd4, roughness: 0.52, metalness: 0.05 });
    const crimsonMat = new THREE.MeshStandardMaterial({ name: 'Mat_CrimsonFlag', color: 0xd9261b, roughness: 0.55, metalness: 0.05 });
    const root = new THREE.Group();
    const base = new THREE.Mesh(createBeveledBlock(2.2, 0.48, 1.85, 0.12, 0.05, 0.05), ironMat);
    base.position.y = 0.24;
    const baseTrim = new THREE.Mesh(createBeveledBlock(2.28, 0.22, 1.92, 0.08, 0.03, 0.03), hazardMat);
    baseTrim.position.y = 0.54;
    const body = new THREE.Mesh(createBeveledBlock(1.42, 2.15, 1.32, 0.14, 0.06, 0.06), hazardMat);
    body.position.y = 1.68;
    body.castShadow = true;
    const shieldPlate = new THREE.Mesh(createBeveledBlock(1.62, 0.95, 1.46, 0.1, 0.04, 0.04), crimsonMat);
    shieldPlate.position.y = 1.65;
    const crossBand = new THREE.Mesh(createBeveledBlock(1.72, 0.34, 1.54, 0.08, 0.03, 0.03), ivoryMat);
    crossBand.position.y = 1.65;
    const cap = new THREE.Mesh(createBeveledBlock(2.05, 0.38, 1.6, 0.1, 0.04, 0.04), ironMat);
    cap.position.y = 2.86;
    for (const sx of [-0.72, 0.72]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 8), ivoryMat);
      tusk.position.set(sx, 3.32, 0.3);
      tusk.rotation.z = sx < 0 ? 0.16 : -0.16;
      const pennant = new THREE.Mesh(createBeveledBlock(0.24, 0.68, 0.08, 0.03, 0.01, 0.01), crimsonMat);
      pennant.position.set(sx * 1.15, 2.45, 0.55);
      root.add(tusk, pennant);
    }
    const topCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), bronzeMat);
    topCrest.position.set(0, 3.28, 0);
    root.add(base, baseTrim, body, shieldPlate, crossBand, cap, topCrest);
    await exportGLB('stone_barrier.glb', root);
  }

  // G. Jungle Bird (Rigged Wing Bones + Fly Clip)
  {
    const root = new THREE.Group();
    const bBody = new THREE.Bone(); bBody.name = 'Bird_Body';
    const bWingL = new THREE.Bone(); bWingL.name = 'Bird_WingL';
    const bWingR = new THREE.Bone(); bWingR.name = 'Bird_WingR';
    bBody.add(bWingL, bWingR);

    const bodyMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 6, 10), bronzeMat);
    bodyMesh.rotation.x = Math.PI / 2;
    bBody.add(bodyMesh);

    const makeWing = (side: number) => {
      const s = new THREE.Shape();
      s.moveTo(0, 0.1);
      s.quadraticCurveTo(side * 0.45, 0.14, side * 0.92, -0.04);
      s.quadraticCurveTo(side * 0.55, -0.18, 0, -0.1);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
      geo.rotateX(Math.PI / 2);
      return new THREE.Mesh(geo, ironMat);
    };
    bWingL.add(makeWing(-1));
    bWingR.add(makeWing(1));
    root.add(bBody);

    const flyClip = new THREE.AnimationClip('fly', 0.48, [
      qTrack('Bird_WingL', [0, 0.24, 0.48], [[0, 0, 0.52], [0, 0, -0.48], [0, 0, 0.52]]),
      qTrack('Bird_WingR', [0, 0.24, 0.48], [[0, 0, -0.52], [0, 0, 0.48], [0, 0, -0.52]]),
    ]);
    await exportGLB('jungle_bird.glb', root, [flyClip]);
  }
}

async function main() {
  await buildExplorerGLB();
  await buildGuardianGLB();
  await buildEnvironmentGLBs();
  console.log('All GLB assets exported to', OUT_DIR);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
