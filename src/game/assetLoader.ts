import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import type { SharedMaterials } from './models';
import { ACCENT_DEFS, CHARACTER_DEFS, type AccentId, type CharacterId } from './rules';

export type ExplorerAnimState =
  | 'idle'
  | 'run'
  | 'sprint'
  | 'jump'
  | 'land'
  | 'slide'
  | 'turn_left'
  | 'turn_right'
  | 'stumble'
  | 'fall'
  | 'death';

export type PropModelKey =
  | 'banyan_tree'
  | 'palm_tree'
  | 'jungle_rock'
  | 'temple_arch'
  | 'jungle_fern';

export interface ExplorerRigInstance {
  root: THREE.Group;
  model: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  actions: Record<ExplorerAnimState, THREE.AnimationAction>;
  currentState: ExplorerAnimState;
  shadow: THREE.Mesh;
  shieldAura: THREE.Mesh;
  boostTrail: THREE.Mesh;
  transitionTo: (next: ExplorerAnimState, fadeSec?: number, forceRestart?: boolean) => void;
  setAppearance: (charId: CharacterId, accentId: AccentId) => void;
  update: (dt: number, timeScale?: number) => void;
  dispose: () => void;
}

export interface GuardianRigInstance {
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  runAction: THREE.AnimationAction;
  lungeAction: THREE.AnimationAction;
  isLunging: boolean;
  setLunging: (lunging: boolean) => void;
  update: (dt: number, timeScale?: number) => void;
}

export interface BirdRigInstance {
  group: THREE.Group;
  mixer: THREE.AnimationMixer;
  phase: number;
  baseX: number;
  baseY: number;
  baseZ: number;
}

const MODEL_PATHS = {
  explorer: '/assets/models/explorer.glb',
  guardian: '/assets/models/guardian_panther.glb',
  banyan_tree: '/assets/models/banyan_tree.glb',
  palm_tree: '/assets/models/palm_tree.glb',
  jungle_rock: '/assets/models/jungle_rock.glb',
  temple_arch: '/assets/models/temple_arch.glb',
  jungle_fern: '/assets/models/jungle_fern.glb',
  stone_barrier: '/assets/models/stone_barrier.glb',
  jungle_bird: '/assets/models/jungle_bird.glb',
} as const;

function findClipOrEmpty(clips: THREE.AnimationClip[], name: string): THREE.AnimationClip {
  return THREE.AnimationClip.findByName(clips, name) ?? clips[0] ?? new THREE.AnimationClip(name, 0.4, []);
}

function applySharedEnvironmentMaterials(root: THREE.Object3D, mats: SharedMaterials) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.Material | undefined;
    const name = mat?.name || '';
    if (name === 'Mat_Bark') mesh.material = mats.trunkMat;
    else if (name === 'Mat_Leaf') mesh.material = mats.leafClusterMat;
    else if (name === 'Mat_PalmFrond') mesh.material = mats.palmFrondMat;
    else if (name === 'Mat_Fern') mesh.material = mats.fernMat;
    else if (name === 'Mat_CliffRock') mesh.material = mats.cliffRockMat;
    else if (name === 'Mat_TempleStone') mesh.material = mats.stoneWall;
    else if (name === 'Mat_Pillar') mesh.material = mats.pillarMat;
    else if (name === 'Mat_Bronze') mesh.material = mats.bronzeMat;
    else if (name === 'Mat_Hazard') mesh.material = mats.hazardMat;
    else if (name === 'Mat_DarkIron') mesh.material = mats.darkIronMat;
    else if (name === 'Mat_Ivory') mesh.material = mats.ivoryMat;
    else if (name === 'Mat_CrimsonFlag') mesh.material = mats.crimsonFlagMat;
    else if (name === 'Mat_GuardianHide') mesh.material = mats.catDarkMat;
    else if (name === 'Mat_GuardianBronze') mesh.material = mats.bronzeMat;
    else if (name === 'Mat_GuardianEye') mesh.material = mats.dangerRedGlowMat;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
}

export class JungleAssetLibrary {
  private explorerGltf: GLTF;
  private guardianGltf: GLTF;
  private birdGltf: GLTF;
  private stoneBarrierGltf: GLTF;
  private propGltfs: Record<PropModelKey, GLTF>;
  private mats: SharedMaterials;

  private constructor(
    mats: SharedMaterials,
    loaded: Record<keyof typeof MODEL_PATHS, GLTF>,
  ) {
    this.mats = mats;
    this.explorerGltf = loaded.explorer;
    this.guardianGltf = loaded.guardian;
    this.birdGltf = loaded.jungle_bird;
    this.stoneBarrierGltf = loaded.stone_barrier;
    this.propGltfs = {
      banyan_tree: loaded.banyan_tree,
      palm_tree: loaded.palm_tree,
      jungle_rock: loaded.jungle_rock,
      temple_arch: loaded.temple_arch,
      jungle_fern: loaded.jungle_fern,
    };

    // Bind PBR shared textures & materials onto template scenes once
    applySharedEnvironmentMaterials(this.guardianGltf.scene, mats);
    applySharedEnvironmentMaterials(this.birdGltf.scene, mats);
    applySharedEnvironmentMaterials(this.stoneBarrierGltf.scene, mats);
    (Object.keys(this.propGltfs) as PropModelKey[]).forEach((k) => {
      applySharedEnvironmentMaterials(this.propGltfs[k].scene, mats);
    });
  }

  public static async loadAll(
    mats: SharedMaterials,
    onProgress?: (progress01: number, label: string) => void,
  ): Promise<JungleAssetLibrary> {
    const manager = new THREE.LoadingManager();
    manager.onProgress = (_url, itemsLoaded, itemsTotal) => {
      if (itemsTotal > 0) {
        onProgress?.(itemsLoaded / itemsTotal, `Loading 3D Jungle Assets (${itemsLoaded}/${itemsTotal})`);
      }
    };

    const loader = new GLTFLoader(manager);
    const entries = Object.entries(MODEL_PATHS) as [keyof typeof MODEL_PATHS, string][];
    const results = await Promise.all(
      entries.map(async ([key, url]) => {
        const gltf = await loader.loadAsync(url);
        return [key, gltf] as const;
      }),
    );

    const map = Object.fromEntries(results) as Record<keyof typeof MODEL_PATHS, GLTF>;
    onProgress?.(1, '3D Assets Ready');
    return new JungleAssetLibrary(mats, map);
  }

  public createExplorerInstance(
    charId: CharacterId = 'aria',
    accentId: AccentId = 'crimson',
  ): ExplorerRigInstance {
    const root = new THREE.Group();
    const model = SkeletonUtils.clone(this.explorerGltf.scene);
    root.add(model);

    // Clone materials on this character instance so skin/tunic/sash customization stays isolated
    const clonedMats: THREE.Material[] = [];
    const byName = new Map<string, THREE.MeshStandardMaterial | THREE.MeshBasicMaterial>();
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const src = mesh.material as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
      if (!src) return;
      if (!byName.has(src.name)) {
        const copy = src.clone();
        if ('normalMap' in copy && (src.name === 'Mat_Tunic' || src.name === 'Mat_Pants' || src.name === 'Mat_Pack' || src.name === 'Mat_Sash')) {
          (copy as THREE.MeshStandardMaterial).normalMap = this.mats.fabricNormal;
          (copy as THREE.MeshStandardMaterial).normalScale = new THREE.Vector2(0.45, 0.45);
        }
        byName.set(src.name, copy);
        clonedMats.push(copy);
      }
      mesh.material = byName.get(src.name)!;
    });

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), this.mats.contactShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    root.add(shadow);

    const shieldAuraMat = new THREE.MeshBasicMaterial({
      color: 0xe6b84c,
      transparent: true,
      opacity: 0.28,
      wireframe: true,
      depthWrite: false,
    });
    const shieldAura = new THREE.Mesh(new THREE.SphereGeometry(1.18, 20, 14), shieldAuraMat);
    shieldAura.position.y = 1.05;
    shieldAura.visible = false;
    root.add(shieldAura);

    const boostTrailMat = new THREE.MeshBasicMaterial({
      color: 0xf27835,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const boostTrail = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.4, 14, 1, true), boostTrailMat);
    boostTrail.rotation.x = -Math.PI / 2;
    boostTrail.position.set(0, 1.05, 1.35);
    boostTrail.visible = false;
    root.add(boostTrail);

    const mixer = new THREE.AnimationMixer(model);
    const states: ExplorerAnimState[] = [
      'idle',
      'run',
      'sprint',
      'jump',
      'land',
      'slide',
      'turn_left',
      'turn_right',
      'stumble',
      'fall',
      'death',
    ];
    const actions = {} as Record<ExplorerAnimState, THREE.AnimationAction>;
    for (const s of states) {
      const clip = findClipOrEmpty(this.explorerGltf.animations, s);
      const action = mixer.clipAction(clip);
      if (s === 'jump' || s === 'land' || s === 'slide' || s === 'turn_left' || s === 'turn_right' || s === 'stumble' || s === 'death') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }
      actions[s] = action;
    }

    const instance: ExplorerRigInstance = {
      root,
      model,
      mixer,
      actions,
      currentState: 'idle',
      shadow,
      shieldAura,
      boostTrail,
      transitionTo: (next, fadeSec = 0.14, forceRestart = false) => {
        if (!forceRestart && instance.currentState === next) return;
        const prevAction = actions[instance.currentState];
        const nextAction = actions[next];
        nextAction.reset();
        nextAction.enabled = true;
        nextAction.setEffectiveWeight(1);
        nextAction.play();
        if (prevAction && prevAction !== nextAction) {
          prevAction.crossFadeTo(nextAction, fadeSec, false);
        }
        instance.currentState = next;
      },
      setAppearance: (cId, aId) => {
        const def = CHARACTER_DEFS[cId];
        const acc = ACCENT_DEFS[aId];
        const setCol = (name: string, hex: number) => {
          const m = byName.get(name);
          if (m && 'color' in m) m.color.setHex(hex);
        };
        setCol('Mat_Tunic', def.tunicColor);
        setCol('Mat_Pants', def.pantsColor);
        setCol('Mat_Skin', def.skinColor);
        setCol('Mat_Hair', def.hairColor);
        setCol('Mat_Boots', def.bootColor);
        setCol('Mat_Pack', def.packColor);
        setCol('Mat_Sash', acc.color);

        const hat = model.getObjectByName('Gear_Hat');
        const goggles = model.getObjectByName('Gear_Goggles');
        const lantern = model.getObjectByName('Gear_Lantern');
        if (hat) hat.visible = def.hasHat;
        if (goggles) goggles.visible = def.hasGoggles;
        if (lantern) lantern.visible = def.hasLantern;
      },
      update: (dt, timeScale = 1) => {
        mixer.timeScale = timeScale;
        mixer.update(dt);
      },
      dispose: () => {
        mixer.stopAllAction();
        mixer.uncacheRoot(model);
        for (const m of clonedMats) m.dispose();
        shieldAuraMat.dispose();
        boostTrailMat.dispose();
      },
    };

    instance.setAppearance(charId, accentId);
    actions.idle.play();
    mixer.update(0);
    return instance;
  }

  public createGuardianInstance(): GuardianRigInstance {
    const root = new THREE.Group();
    const model = SkeletonUtils.clone(this.guardianGltf.scene);
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.frustumCulled = false;
    });
    root.add(model);

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.15, 16), this.mats.contactShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    root.add(shadow);

    const mixer = new THREE.AnimationMixer(model);
    const runAction = mixer.clipAction(findClipOrEmpty(this.guardianGltf.animations, 'run'));
    const lungeAction = mixer.clipAction(findClipOrEmpty(this.guardianGltf.animations, 'lunge'));
    lungeAction.setLoop(THREE.LoopOnce, 1);
    lungeAction.clampWhenFinished = true;
    runAction.play();
    mixer.update(0);

    const inst: GuardianRigInstance = {
      root,
      mixer,
      runAction,
      lungeAction,
      isLunging: false,
      setLunging: (lunging) => {
        if (inst.isLunging === lunging) return;
        inst.isLunging = lunging;
        if (lunging) {
          lungeAction.reset().play();
          runAction.crossFadeTo(lungeAction, 0.12, false);
        } else {
          runAction.reset().play();
          lungeAction.crossFadeTo(runAction, 0.16, false);
        }
      },
      update: (dt, timeScale = 1) => {
        mixer.timeScale = timeScale;
        mixer.update(dt);
      },
    };
    return inst;
  }

  public createBirdInstance(phase: number, baseX: number, baseY: number, baseZ: number): BirdRigInstance {
    const group = SkeletonUtils.clone(this.birdGltf.scene) as THREE.Group;
    group.position.set(baseX, baseY, baseZ);
    const mixer = new THREE.AnimationMixer(group);
    const flyAction = mixer.clipAction(findClipOrEmpty(this.birdGltf.animations, 'fly'));
    flyAction.play();
    mixer.setTime(phase % 0.48);
    return { group, mixer, phase, baseX, baseY, baseZ };
  }

  public createLODProp(key: PropModelKey, lod1Distance = 42): THREE.LOD {
    const gltf = this.propGltfs[key];
    const lod = new THREE.LOD();
    const src0 = gltf.scene.getObjectByName('LOD0') ?? gltf.scene;
    const src1 = gltf.scene.getObjectByName('LOD1');
    const c0 = src0.clone(true);
    lod.addLevel(c0, 0);
    if (src1) {
      const c1 = src1.clone(true);
      lod.addLevel(c1, lod1Distance);
    }
    return lod;
  }

  public createStoneBarrier(): THREE.Group {
    const group = this.stoneBarrierGltf.scene.clone(true) as THREE.Group;
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.3, 14), this.mats.contactShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    group.add(shadow);
    return group;
  }
}
