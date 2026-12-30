# Sanctum Run — External 3D Asset & Texture Pipeline Specification

## Phase 1 Technical Audit Findings
Prior to this reconstruction, Sanctum Run rendered 100% procedural Three.js geometry primitives (`BoxGeometry`, `LatheGeometry`, `CylinderGeometry`, `CapsuleGeometry`) constructed synchronously in TypeScript and animated via direct child-group `.rotation.x/.z` assignments. There were **zero `.glb`/`.gltf` model files**, **zero `SkinnedMesh` rigs**, **zero `AnimationMixer` clip crossfades**, and **zero `THREE.LOD` meshes** in the repository.

### Baseline vs. Studio Replacement Strategy
To establish a genuine, working glTF 2.0 pipeline without any missing URLs or HTTP 404s, this repository now includes:
1. **`/scripts/build-glb-assets.ts` -> `/public/assets/models/*.glb`**: Generates and bundles real binary glTF 2.0 `.glb` files featuring a `SkinnedMesh` humanoid rig (`explorer.glb` with 11 embedded skeletal `AnimationClip` tracks), a rigged `SkinnedMesh` quadruped (`guardian_panther.glb` with `run` & `lunge` clips), rigged wildlife (`jungle_bird.glb`), and multi-tier `LOD0`/`LOD1` jungle environment models (`banyan_tree.glb`, `palm_tree.glb`, `jungle_rock.glb`, `temple_arch.glb`, `jungle_fern.glb`, `stone_barrier.glb`).
2. **`/src/game/assetLoader.ts`**: Loads every `.glb` at runtime via `three/addons/loaders/GLTFLoader.js` + `THREE.LoadingManager` + `SkeletonUtils.clone`, constructs `THREE.LOD` switching groups automatically, and binds calibrated PBR textures.
3. **Zero Fake Unity Tooling**: All mock Unity C# interfaces have been removed; this project is a pure React + TypeScript + Three.js WebGL engine.

> **Important Aesthetic Note**: While the bundled baseline `.glb` models use real skeletal skinning and multi-LOD geometry, upgrading `/public/assets/models/*.glb` with artist-sculpted ZBrush/Blender/Mixamo `.glb` assets below will instantly replace the geometry and animations without touching engine code.

---

## Drop-In Studio `.glb` Asset Requirements (`/public/assets/models/`)

Place replacement `.glb` files directly into `public/assets/models/` using the exact filenames, scales (`1 unit = 1 meter`, `+Y up`, `-Z forward`), and naming conventions below.

### 1. Playable Explorer Character — `explorer.glb`
- **Format**: Binary glTF 2.0 (`.glb`), Draco-optional (`assetLoader.ts` supports DRACO & KTX2).
- **Target Polycount**: 8,000 – 18,000 triangles (`SkinnedMesh`, single atlas or split material slots).
- **Required Bone Hierarchy** (Mixamo-compatible or exact names below):
  - `Hips` (root translation allowed on Y) -> `Spine` -> `Chest` -> `Neck` -> `Head`
  - `Chest` -> `UpperArmL` -> `ForearmL` | `UpperArmR` -> `ForearmR`
  - `Hips` -> `ThighL` -> `ShinL` | `ThighR` -> `ShinR`
- **Material Slot Names** (for live skin/outfit/sash customization):
  - `Mat_Tunic`, `Mat_Pants`, `Mat_Skin`, `Mat_Hair`, `Mat_Boots`, `Mat_Pack`, `Mat_Sash`, `Mat_Bronze`, `Mat_LanternGlow`
- **Optional Toggleable Attachment Nodes** (children of `Head` / `Chest`):
  - `Gear_Hat`, `Gear_Goggles`, `Gear_Lantern`
- **Required Embedded `AnimationClip` Names**:
  - `idle` (loop)
  - `run` (loop, tempo synced to run speed)
  - `sprint` (loop, high-speed boost forward lean)
  - `jump` (once / clamp)
  - `land` (once)
  - `slide` (once, low crouched slide clearance `<= 0.85m`)
  - `turn_left` (once)
  - `turn_right` (once)
  - `stumble` (once)
  - `fall` (loop)
  - `death` (once / clamp)
- **Recommended Free / Studio Sources**: Adobe **Mixamo** (rigging + locomotion pack exported as FBX -> converted to `.glb` in Blender with NLA strips), **ReadyPlayerMe / Blender Rigify** stylized adventurer meshes.

### 2. Chasing Predator — `guardian_panther.glb`
- **Format**: `.glb` (`SkinnedMesh`), ~4,000 – 10,000 triangles.
- **Required Clips**: `run` (quadruped gallop loop), `lunge` (attack leap).
- **Suggested Sources**: Sketchfab CC0 Jungle Panther / Quaternius Animated Monsters.

### 3. Giant Banyan / Jungle Tree — `banyan_tree.glb`
- **Format**: `.glb` containing `LOD0` (hero close-up, `<= 12,000` tris) and `LOD1` (medium/distant, `<= 3,000` tris).
- **Materials**: `Mat_Bark` (tileable bark albedo + normal), `Mat_Leaf` (alpha-cutout leaf cards with `alphaTest >= 0.4`, `DoubleSide`).
- **Suggested Sources**: **PolyHaven** / **Quixel Megascans** Tropical Banyan & Kapok assets (baked to low-poly LODs in Blender).

### 4. Arched Tropical Palm — `palm_tree.glb`
- **Format**: `.glb` with `LOD0` (`<= 4,500` tris) and `LOD1` (`<= 1,200` tris).
- **Materials**: `Mat_Bark`, `Mat_PalmFrond` (alpha-masked pinnate fronds).
- **Suggested Sources**: PolyHaven Botanical / Sketchfab CC0 Coconut Palm.

### 5. Mossy Temple Archway — `temple_arch.glb`
- **Format**: `.glb` with `LOD0` (`<= 6,500` tris) and `LOD1` (`<= 1,800` tris), clear inner span `>= 8.0m` wide x `6.0m` tall so road lanes remain unobstructed.
- **Materials**: `Mat_TempleStone`, `Mat_Pillar`, `Mat_Bronze`.
- **Suggested Sources**: Quixel Megascans Khmer/Mayan Ruin Gateways / Sketchfab CC0 Temple Ruins.

### 6. Moss-Capped Jungle Boulders — `jungle_rock.glb`
- **Format**: `.glb` with `LOD0` (`<= 1,800` tris) and `LOD1` (`<= 450` tris), bottom-centered pivot (`y = 0`).
- **Materials**: `Mat_CliffRock` (tri-planar or seamless mossy granite).
- **Suggested Sources**: PolyHaven Mossy Rock Scans / Megascans Granite Outcrops.

### 7. Tropical Undergrowth Ferns — `jungle_fern.glb`
- **Format**: `.glb` with `LOD0` (`<= 500` tris) and `LOD1` (`<= 160` tris), `Mat_Fern` alpha-cutout cards.
- **Suggested Sources**: PolyHaven Tropical Fern / Megascans Sword Fern.

### 8. High-Visibility Carved Stone Barrier — `stone_barrier.glb`
- **Format**: `.glb` (`<= 2,200` tris), single-lane footprint (`~2.0m` wide, `2.9m` tall).
- **Materials**: `Mat_DarkIron`, `Mat_Hazard` (kept visually high-contrast for rapid lane-switch readability).

### 9. Animated Wildlife — `jungle_bird.glb`
- **Format**: `.glb` (`<= 1,200` tris) with embedded `fly` `AnimationClip`.
- **Suggested Sources**: Sketchfab CC0 Macaw / Tropical Hornbill.

---

## PBR Texture Set Specification (2048px or 1024px Tileable)
All texture maps follow glTF 2.0 PBR conventions:
- **Albedo / BaseColor (`_albedo`)**: `THREE.SRGBColorSpace`, even diffuse lighting (no baked directional shadows).
- **Normal (`_normal`)**: Tangent-space OpenGL (`+Y` up), `THREE.NoColorSpace`.
- **Roughness (`_roughness`)** & **Ambient Occlusion (`_ao`)**: Grayscale linear (`THREE.NoColorSpace`), ideally packed as ORM (`R=AO, G=Roughness, B=Metallic`).
- **Foliage Alpha (`_alpha`)**: Crisp black/white leaf silhouette mask paired with `alphaTest: 0.42` (`transparent: false`) for clean shadow casting without depth-sorting artifacts.
- **Bundled Seamless Albedo Tiles**:
  - `src/assets/images/jungle_stone_tile_1798561145593.jpg` (ancient carved mossy temple flagstones)
  - `src/assets/images/jungle_cliff_moss_1798561147159.jpg` (fractured mossy jungle cliff rock)
  - `src/assets/images/jungle_wood_planks_1798561161789.jpg` (weathered suspension bridge planks)
- **Suggested Texture Libraries**: **PolyHaven.com** (CC0 2K–4K), **ambientCG.com** (CC0), **Quixel Megascans**.
