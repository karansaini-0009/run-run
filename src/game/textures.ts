import * as THREE from 'three';
import { ATMOSPHERE_ORDER, JUNGLE_ATMOSPHERES, type AtmosphereId } from './rules';

import jungleStoneTileUrl from '../assets/images/jungle_stone_tile_1798561145593.jpg';
import jungleCliffMossUrl from '../assets/images/jungle_cliff_moss_1798561147159.jpg';
import jungleWoodPlanksUrl from '../assets/images/jungle_wood_planks_1798561161789.jpg';

export interface TempleTextureSet {
  stoneAlbedo: THREE.CanvasTexture;
  stoneNormal: THREE.CanvasTexture;
  stoneDisplacement: THREE.CanvasTexture;
  stoneRoughness: THREE.CanvasTexture;
  stoneAO: THREE.CanvasTexture;
  woodBridgeAlbedo: THREE.CanvasTexture;
  woodBridgeNormal: THREE.CanvasTexture;
  woodBridgeRoughness: THREE.CanvasTexture;
  woodBridgeAO: THREE.CanvasTexture;
  mudAlbedo: THREE.CanvasTexture;
  mudNormal: THREE.CanvasTexture;
  pillarAlbedo: THREE.CanvasTexture;
  pillarNormal: THREE.CanvasTexture;
  wallMossAlbedo: THREE.CanvasTexture;
  wallNormal: THREE.CanvasTexture;
  wallAO: THREE.CanvasTexture;
  cliffAlbedo: THREE.CanvasTexture;
  cliffNormal: THREE.CanvasTexture;
  cliffDisplacement: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  barkDisplacement: THREE.CanvasTexture;
  leafClusterAlbedo: THREE.CanvasTexture;
  leafClusterAlpha: THREE.CanvasTexture;
  palmFrondAlbedo: THREE.CanvasTexture;
  palmFrondAlpha: THREE.CanvasTexture;
  fernAlbedo: THREE.CanvasTexture;
  fernAlpha: THREE.CanvasTexture;
  vineAlbedo: THREE.CanvasTexture;
  vineAlpha: THREE.CanvasTexture;
  runeEmissive: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  coinAlbedo: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
  turnChevronLeft: THREE.CanvasTexture;
  turnChevronRight: THREE.CanvasTexture;
  waterAlbedo: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  waterFlowMap: THREE.CanvasTexture;
  waterfallAlbedo: THREE.CanvasTexture;
  barrierHazard: THREE.CanvasTexture;
  moonAlbedo: THREE.CanvasTexture;
  glowHalo: THREE.CanvasTexture;
  skyByAtmosphere: Record<AtmosphereId, THREE.CanvasTexture>;
  dispose: () => void;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createCanvas(width = 512, height = width): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  return [c, ctx];
}

function makeTexture(
  canvas: HTMLCanvasElement,
  srgb: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  clamp = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function heightCanvasToNormalCanvas(
  heightCanvas: HTMLCanvasElement,
  strength = 2.8,
  outCanvas?: HTMLCanvasElement,
): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d', { willReadFrequently: true })!;
  const src = hCtx.getImageData(0, 0, w, h).data;
  const [outC, outCtx] = outCanvas ? [outCanvas, outCanvas.getContext('2d', { willReadFrequently: true })!] : createCanvas(w, h);
  const dst = outCtx.createImageData(w, h);

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + nz * nz);

      const idx = (y * w + x) * 4;
      dst.data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst.data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst.data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      dst.data[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);
  return outC;
}

/**
 * Hydrates a canvas-backed PBR texture set from a bundled seamless albedo image,
 * deriving matching luminance Height/Displacement, Sobel Normal, Roughness, and AO maps.
 */
function hydrateSeamlessPBRFromUrl(
  url: string,
  targets: {
    albedoC: HTMLCanvasElement;
    albedoTex: THREE.CanvasTexture;
    heightC: HTMLCanvasElement;
    dispTex?: THREE.CanvasTexture;
    normalC: HTMLCanvasElement;
    normalTex: THREE.CanvasTexture;
    roughC?: HTMLCanvasElement;
    roughTex?: THREE.CanvasTexture;
    aoC?: HTMLCanvasElement;
    aoTex?: THREE.CanvasTexture;
    normalStrength: number;
    roughBase: number;
  },
) {
  const img = new Image();
  img.onload = () => {
    const w = targets.albedoC.width;
    const h = targets.albedoC.height;
    const aCtx = targets.albedoC.getContext('2d')!;
    aCtx.drawImage(img, 0, 0, w, h);
    targets.albedoTex.needsUpdate = true;

    const px = aCtx.getImageData(0, 0, w, h).data;
    const hCtx = targets.heightC.getContext('2d')!;
    const hImg = hCtx.createImageData(w, h);
    const rCtx = targets.roughC?.getContext('2d');
    const rImg = rCtx ? rCtx.createImageData(w, h) : null;
    const aoCtx = targets.aoC?.getContext('2d');
    const aoImg = aoCtx ? aoCtx.createImageData(w, h) : null;

    for (let i = 0; i < px.length; i += 4) {
      const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      const hVal = Math.max(0, Math.min(255, Math.round(lum * 1.1)));
      hImg.data[i] = hVal;
      hImg.data[i + 1] = hVal;
      hImg.data[i + 2] = hVal;
      hImg.data[i + 3] = 255;

      if (rImg) {
        // Dark crevices & mossy joints are rougher; worn stone crowns are smoother
        const rVal = Math.max(85, Math.min(242, Math.round(targets.roughBase + (128 - lum) * 0.45)));
        rImg.data[i] = rVal;
        rImg.data[i + 1] = rVal;
        rImg.data[i + 2] = rVal;
        rImg.data[i + 3] = 255;
      }
      if (aoImg) {
        const aoVal = Math.max(95, Math.min(255, Math.round(110 + lum * 0.65)));
        aoImg.data[i] = aoVal;
        aoImg.data[i + 1] = aoVal;
        aoImg.data[i + 2] = aoVal;
        aoImg.data[i + 3] = 255;
      }
    }
    hCtx.putImageData(hImg, 0, 0);
    if (targets.dispTex) targets.dispTex.needsUpdate = true;

    heightCanvasToNormalCanvas(targets.heightC, targets.normalStrength, targets.normalC);
    targets.normalTex.needsUpdate = true;

    if (rCtx && rImg && targets.roughTex) {
      rCtx.putImageData(rImg, 0, 0);
      targets.roughTex.needsUpdate = true;
    }
    if (aoCtx && aoImg && targets.aoTex) {
      aoCtx.putImageData(aoImg, 0, 0);
      targets.aoTex.needsUpdate = true;
    }
  };
  img.src = url;
}

function createChevronTexture(direction: 'left' | 'right', anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  ctx.translate(128, 128);
  if (direction === 'left') ctx.scale(-1, 1);

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(18, 12, 6, 0.92)';
  ctx.lineWidth = 38;
  ctx.beginPath();
  ctx.moveTo(-58, -56);
  ctx.lineTo(14, -56);
  ctx.lineTo(14, -84);
  ctx.lineTo(76, 0);
  ctx.lineTo(14, 84);
  ctx.lineTo(14, 56);
  ctx.lineTo(-58, 56);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#ffd257';
  ctx.fill();
  ctx.strokeStyle = '#fff5c4';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function buildBotanicalTextures(anisotropy: number, rand: () => number) {
  const [lcC, lc] = createCanvas(512);
  const [laC, la] = createCanvas(512);
  lc.clearRect(0, 0, 512, 512);
  la.fillStyle = '#000000';
  la.fillRect(0, 0, 512, 512);

  lc.strokeStyle = '#3b2b1a';
  lc.lineWidth = 7;
  lc.beginPath();
  lc.moveTo(256, 498);
  lc.quadraticCurveTo(248, 280, 256, 80);
  lc.stroke();
  la.strokeStyle = '#ffffff';
  la.lineWidth = 7;
  la.beginPath();
  la.moveTo(256, 498);
  la.quadraticCurveTo(248, 280, 256, 80);
  la.stroke();

  const drawLeaf = (cx: number, cy: number, ang: number, len: number, wid: number, hueShift: number) => {
    for (const [ctx, isMask] of [
      [lc, false],
      [la, true],
    ] as const) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const steps = 6;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const w = Math.sin(t * Math.PI) * wid * (s % 2 === 0 ? 1.05 : 0.88);
        ctx.lineTo(w, -t * len);
      }
      ctx.lineTo(0, -len * 1.06);
      for (let s = steps; s >= 1; s--) {
        const t = s / steps;
        const w = Math.sin(t * Math.PI) * wid * (s % 2 === 0 ? 1.05 : 0.88);
        ctx.lineTo(-w, -t * len);
      }
      ctx.closePath();

      if (isMask) {
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, -len);
        const rBase = Math.max(16, Math.min(92, 34 + hueShift));
        const gBase = Math.max(42, Math.min(164, 92 + hueShift));
        const bBase = Math.max(14, Math.min(72, 28 + Math.floor(hueShift * 0.35)));
        g.addColorStop(0, `rgb(${Math.max(10, rBase - 14)}, ${Math.max(26, gBase - 30)}, ${Math.max(10, bBase - 10)})`);
        g.addColorStop(0.55, `rgb(${rBase + 8}, ${gBase + 12}, ${bBase + 4})`);
        g.addColorStop(1, `rgb(${rBase + 26}, ${gBase + 34}, ${bBase + 10})`);
        ctx.fillStyle = g;
        ctx.fill();

        ctx.strokeStyle = 'rgba(148, 198, 92, 0.34)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(0, -len * 0.94);
        for (let v = 1; v <= 4; v++) {
          const vy = -len * (v * 0.2);
          ctx.moveTo(0, vy);
          ctx.lineTo(wid * 0.65, vy - len * 0.11);
          ctx.moveTo(0, vy);
          ctx.lineTo(-wid * 0.65, vy - len * 0.11);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  for (let i = 0; i < 108; i++) {
    const t = i / 107;
    const spread = 115 + Math.sin(t * Math.PI) * 140;
    const baseX = 256 + (rand() - 0.5) * spread * 1.65;
    const baseY = 448 - t * 320 + (rand() - 0.5) * 48;
    const ang = (rand() - 0.5) * 2.55;
    const len = 54 + rand() * 64;
    const wid = 16 + rand() * 16;
    const isShadowLayer = i < 42;
    const hueShift = isShadowLayer ? -32 + Math.floor(rand() * 12) : Math.floor((rand() - 0.3) * 42);
    drawLeaf(baseX, baseY, ang, len, wid, hueShift);
  }

  const [pfC, pf] = createCanvas(512, 256);
  const [pfaC, pfa] = createCanvas(512, 256);
  pf.clearRect(0, 0, 512, 256);
  pfa.fillStyle = '#000000';
  pfa.fillRect(0, 0, 512, 256);

  pf.strokeStyle = '#3f5c22';
  pf.lineWidth = 8;
  pf.beginPath();
  pf.moveTo(8, 128);
  pf.lineTo(498, 128);
  pf.stroke();
  pfa.strokeStyle = '#ffffff';
  pfa.lineWidth = 8;
  pfa.beginPath();
  pfa.moveTo(8, 128);
  pfa.lineTo(498, 128);
  pfa.stroke();

  for (let i = 0; i < 24; i++) {
    const x = 24 + i * 19.5;
    const t = i / 23;
    const bladeLen = (0.45 + Math.sin(t * Math.PI) * 0.65) * 116;
    for (const side of [-1, 1]) {
      for (const [ctx, isMask] of [
        [pf, false],
        [pfa, true],
      ] as const) {
        ctx.save();
        ctx.translate(x, 128);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(16, side * bladeLen * 0.55, 42, side * bladeLen);
        ctx.quadraticCurveTo(18, side * bladeLen * 0.45, 7, 0);
        ctx.closePath();
        if (isMask) {
          ctx.fillStyle = '#ffffff';
        } else {
          const g = ctx.createLinearGradient(0, 0, 36, side * bladeLen);
          g.addColorStop(0, '#254e1d');
          g.addColorStop(0.65, '#3d782b');
          g.addColorStop(1, '#66a23b');
          ctx.fillStyle = g;
        }
        ctx.fill();
        ctx.restore();
      }
    }
  }

  const [fnC, fn] = createCanvas(256, 256);
  const [fnaC, fna] = createCanvas(256, 256);
  fn.clearRect(0, 0, 256, 256);
  fna.fillStyle = '#000000';
  fna.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) {
    const y = 236 - i * 13.5;
    const t = i / 15;
    const span = Math.sin((1 - t * 0.85) * Math.PI * 0.65) * 98;
    for (const side of [-1, 1]) {
      for (const [ctx, isMask] of [
        [fn, false],
        [fna, true],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(128, y);
        ctx.quadraticCurveTo(128 + side * span * 0.6, y - 14, 128 + side * span, y - 6);
        ctx.quadraticCurveTo(128 + side * span * 0.5, y + 6, 128, y + 6);
        ctx.closePath();
        ctx.fillStyle = isMask ? '#ffffff' : i % 2 === 0 ? '#2e6324' : '#458734';
        ctx.fill();
      }
    }
  }

  const [vnC, vn] = createCanvas(128, 512);
  const [vnaC, vna] = createCanvas(128, 512);
  vn.clearRect(0, 0, 128, 512);
  vna.fillStyle = '#000000';
  vna.fillRect(0, 0, 128, 512);
  for (const sx of [38, 66, 92]) {
    for (const [ctx, isMask] of [
      [vn, false],
      [vna, true],
    ] as const) {
      ctx.strokeStyle = isMask ? '#ffffff' : '#355926';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      for (let y = 0; y <= 512; y += 32) {
        ctx.lineTo(sx + Math.sin(y * 0.04 + sx) * 7, y);
      }
      ctx.stroke();
    }
    for (let y = 18; y < 496; y += 22) {
      const side = ((y + sx) % 44 === 0 ? 1 : -1) * (8 + rand() * 8);
      for (const [ctx, isMask] of [
        [vn, false],
        [vna, true],
      ] as const) {
        ctx.beginPath();
        ctx.ellipse(sx + side, y, 9, 5, side * 0.08, 0, Math.PI * 2);
        ctx.fillStyle = isMask ? '#ffffff' : rand() < 0.5 ? '#497d34' : '#6da648';
        ctx.fill();
      }
    }
  }

  return {
    leafClusterAlbedo: makeTexture(lcC, true, anisotropy, 1, 1, true),
    leafClusterAlpha: makeTexture(laC, false, anisotropy, 1, 1, true),
    palmFrondAlbedo: makeTexture(pfC, true, anisotropy, 1, 1, true),
    palmFrondAlpha: makeTexture(pfaC, false, anisotropy, 1, 1, true),
    fernAlbedo: makeTexture(fnC, true, anisotropy, 1, 1, true),
    fernAlpha: makeTexture(fnaC, false, anisotropy, 1, 1, true),
    vineAlbedo: makeTexture(vnC, true, anisotropy, 1, 1, true),
    vineAlpha: makeTexture(vnaC, false, anisotropy, 1, 1, true),
  };
}

export function createTempleTextures(renderer: THREE.WebGLRenderer): TempleTextureSet {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const rand = seededRand(4049);

  // 1. Stone Road Albedo + Height/Displacement + Normal + Roughness + AO (immediate canvas base + seamless .jpg upgrade)
  const [stoneAlbC, stoneAlb] = createCanvas(512);
  const [bmpC, bmp] = createCanvas(512);
  const [rghC, rgh] = createCanvas(512);
  const [aoC, ao] = createCanvas(512);
  stoneAlb.fillStyle = '#2d281f';
  stoneAlb.fillRect(0, 0, 512, 512);
  bmp.fillStyle = '#242424';
  bmp.fillRect(0, 0, 512, 512);
  rgh.fillStyle = '#d4d4d4';
  rgh.fillRect(0, 0, 512, 512);
  ao.fillStyle = '#555555';
  ao.fillRect(0, 0, 512, 512);

  const rows = 4;
  const cols = 3;
  const cellH = 512 / rows;
  const cellW = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cellW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * cellW + offset + 5;
      const y = r * cellH + 5;
      const w = cellW - 10;
      const h = cellH - 10;
      const lum = 112 + Math.floor((rand() - 0.5) * 26);
      stoneAlb.fillStyle = `rgb(${lum + 8}, ${lum + 3}, ${lum - 10})`;
      stoneAlb.fillRect(x, y, w, h);

      const heightVal = 192 + Math.floor((rand() - 0.5) * 44);
      bmp.fillStyle = `rgb(${heightVal},${heightVal},${heightVal})`;
      bmp.fillRect(x, y, w, h);

      ao.fillStyle = '#efefef';
      ao.fillRect(x + 4, y + 4, w - 8, h - 8);

      const roughVal = 162 + Math.floor((rand() - 0.5) * 42);
      rgh.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      rgh.fillRect(x, y, w, h);
    }
  }
  const stoneNormC = heightCanvasToNormalCanvas(bmpC, 3.0);

  // 2. Wooden Suspension Bridge Planks
  const [wdC, wd] = createCanvas(512);
  const [wdHC, wdH] = createCanvas(512);
  const [wdRC, wdR] = createCanvas(512);
  const [wdAOC, wdAO] = createCanvas(512);
  wd.fillStyle = '#24160d';
  wd.fillRect(0, 0, 512, 512);
  wdH.fillStyle = '#1c1c1c';
  wdH.fillRect(0, 0, 512, 512);
  wdR.fillStyle = '#c8c8c8';
  wdR.fillRect(0, 0, 512, 512);
  wdAO.fillStyle = '#4c4c4c';
  wdAO.fillRect(0, 0, 512, 512);
  const planks = 8;
  const pH = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * pH + 4;
    const h = pH - 8;
    wd.fillStyle = `rgb(${112 + Math.floor((rand() - 0.5) * 28)}, ${72 + Math.floor((rand() - 0.5) * 18)}, 42)`;
    wd.fillRect(0, y, 512, h);
    wdH.fillStyle = '#b4b4b4';
    wdH.fillRect(0, y, 512, h);
    wdAO.fillStyle = '#ececec';
    wdAO.fillRect(0, y + 4, 512, h - 8);
    wdR.fillStyle = '#b0b0b0';
    wdR.fillRect(0, y, 512, h);
  }
  const woodNormC = heightCanvasToNormalCanvas(wdHC, 3.0);

  // 3. Wet Mud & Riverbank Soil
  const [mudC, mud] = createCanvas(256);
  const [mudHC, mudH] = createCanvas(256);
  mud.fillStyle = '#423022';
  mud.fillRect(0, 0, 256, 256);
  mudH.fillStyle = '#808080';
  mudH.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const mx = rand() * 256;
    const my = rand() * 256;
    const mr = 4 + rand() * 14;
    const dark = rand() < 0.5;
    mud.fillStyle = dark ? 'rgba(34, 22, 14, 0.35)' : 'rgba(94, 74, 48, 0.28)';
    mud.beginPath();
    mud.ellipse(mx, my, mr * 1.4, mr * 0.7, rand() * Math.PI, 0, Math.PI * 2);
    mud.fill();
    mudH.fillStyle = dark ? 'rgba(55,55,55,0.4)' : 'rgba(210,210,210,0.4)';
    mudH.beginPath();
    mudH.ellipse(mx, my, mr * 1.4, mr * 0.7, 0, 0, Math.PI * 2);
    mudH.fill();
  }
  const mudNormC = heightCanvasToNormalCanvas(mudHC, 2.6);

  // 4. Carved Fluted Pillar Albedo + Normal
  const [pilC, pil] = createCanvas(256);
  const [pilHC, pilH] = createCanvas(256);
  pil.fillStyle = '#7e715b';
  pil.fillRect(0, 0, 256, 256);
  pilH.fillStyle = '#999999';
  pilH.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    const x = i * 32;
    const g = pil.createLinearGradient(x, 0, x + 32, 0);
    g.addColorStop(0, '#544a3a');
    g.addColorStop(0.5, '#b2a68b');
    g.addColorStop(1, '#544a3a');
    pil.fillStyle = g;
    pil.fillRect(x, 0, 32, 256);
    const gb = pilH.createLinearGradient(x, 0, x + 32, 0);
    gb.addColorStop(0, '#3a3a3a');
    gb.addColorStop(0.5, '#f0f0f0');
    gb.addColorStop(1, '#3a3a3a');
    pilH.fillStyle = gb;
    pilH.fillRect(x, 0, 32, 256);
  }
  for (const bandY of [40, 124, 212]) {
    pil.fillStyle = 'rgba(42, 36, 28, 0.48)';
    pil.fillRect(0, bandY, 256, 12);
    pil.fillStyle = 'rgba(218, 174, 92, 0.62)';
    pil.fillRect(0, bandY + 4, 256, 4);
    pilH.fillStyle = '#252525';
    pilH.fillRect(0, bandY, 256, 12);
  }
  const pillarNormC = heightCanvasToNormalCanvas(pilHC, 3.0);

  // 5. Mossy Temple Wall Masonry
  const [wallC, wall] = createCanvas(256);
  const [wallHC, wallH] = createCanvas(256);
  const [wallAOC, wallAOCtx] = createCanvas(256);
  wall.fillStyle = '#474136';
  wall.fillRect(0, 0, 256, 256);
  wallH.fillStyle = '#303030';
  wallH.fillRect(0, 0, 256, 256);
  wallAOCtx.fillStyle = '#606060';
  wallAOCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 6; r++) {
    const y = r * (256 / 6);
    const off = (r % 2) * 32;
    for (let c = -1; c < 5; c++) {
      const bx = c * 64 + off + 2;
      const by = y + 2;
      const bw = 60;
      const bh = 256 / 6 - 4;
      const lum = 84 + Math.floor((rand() - 0.5) * 26);
      wall.fillStyle = `rgb(${lum + 10}, ${lum + 6}, ${lum - 4})`;
      wall.fillRect(bx, by, bw, bh);
      const hv = 175 + Math.floor((rand() - 0.5) * 36);
      wallH.fillStyle = `rgb(${hv}, ${hv}, ${hv})`;
      wallH.fillRect(bx, by, bw, bh);
      wallAOCtx.fillStyle = '#ededed';
      wallAOCtx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
    }
  }
  const mossGrad = wall.createLinearGradient(0, 0, 0, 128);
  mossGrad.addColorStop(0, 'rgba(62, 114, 42, 0.94)');
  mossGrad.addColorStop(0.65, 'rgba(54, 88, 38, 0.45)');
  mossGrad.addColorStop(1, 'rgba(54, 88, 38, 0)');
  wall.fillStyle = mossGrad;
  wall.fillRect(0, 0, 256, 128);
  const wallNormC = heightCanvasToNormalCanvas(wallHC, 2.8);

  // 6. Mossy Granite Cliff Rock (immediate base + seamless .jpg upgrade)
  const [clfC, clf] = createCanvas(512);
  const [clfHC, clfH] = createCanvas(512);
  clf.fillStyle = '#5c584d';
  clf.fillRect(0, 0, 512, 512);
  clfH.fillStyle = '#808080';
  clfH.fillRect(0, 0, 512, 512);
  for (let p = 0; p < 180; p++) {
    const cx = rand() * 512;
    const cy = rand() * 512;
    const rx = 18 + rand() * 44;
    const ry = 14 + rand() * 34;
    const shade = 78 + Math.floor((rand() - 0.5) * 44);
    clf.fillStyle = `rgba(${shade + 6}, ${shade + 4}, ${shade - 4}, 0.42)`;
    clf.beginPath();
    clf.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    clf.fill();
    const hVal = Math.max(30, Math.min(225, shade + 42));
    clfH.fillStyle = `rgba(${hVal}, ${hVal}, ${hVal}, 0.45)`;
    clfH.beginPath();
    clfH.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    clfH.fill();
  }
  const cliffNormC = heightCanvasToNormalCanvas(clfHC, 2.8);

  // 7. Organic Tree Bark
  const [barkC, bark] = createCanvas(256);
  const [barkHC, barkH] = createCanvas(256);
  bark.fillStyle = '#533b27';
  bark.fillRect(0, 0, 256, 256);
  barkH.fillStyle = '#808080';
  barkH.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 110; i++) {
    const bx = rand() * 256;
    const by = rand() * 256;
    const bw = 24 + rand() * 68;
    const bh = 3 + rand() * 9;
    const dark = rand() < 0.52;
    bark.fillStyle = dark ? 'rgba(34, 22, 12, 0.42)' : 'rgba(104, 78, 52, 0.34)';
    bark.beginPath();
    bark.ellipse(bx, by, bw * 0.5, bh * 0.5, (rand() - 0.5) * 0.16, 0, Math.PI * 2);
    bark.fill();
    barkH.fillStyle = dark ? 'rgba(56, 56, 56, 0.42)' : 'rgba(196, 196, 196, 0.36)';
    barkH.beginPath();
    barkH.ellipse(bx, by, bw * 0.5, bh * 0.5, 0, 0, Math.PI * 2);
    barkH.fill();
  }
  for (let m = 0; m < 18; m++) {
    bark.fillStyle = 'rgba(64, 108, 42, 0.34)';
    bark.beginPath();
    bark.ellipse(rand() * 256, rand() * 256, 12 + rand() * 18, 7 + rand() * 10, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
    bark.fill();
  }
  const barkNormC = heightCanvasToNormalCanvas(barkHC, 2.5);

  // 8. Botanical Alpha-Masked Foliage Textures
  const botanical = buildBotanicalTextures(maxAniso, rand);

  // 9. Glowing Carved Temple Rune Emissive Map
  const [runC, run] = createCanvas(256);
  run.fillStyle = '#000000';
  run.fillRect(0, 0, 256, 256);
  run.strokeStyle = '#ffffff';
  run.lineWidth = 4;
  for (const ry of [44, 128, 212]) {
    run.strokeRect(18, ry - 18, 220, 36);
    for (let gx = 32; gx < 220; gx += 32) {
      run.beginPath();
      run.moveTo(gx, ry - 10);
      run.lineTo(gx + 10, ry);
      run.lineTo(gx, ry + 10);
      run.lineTo(gx - 10, ry);
      run.closePath();
      run.stroke();
    }
  }

  // 10. Fabric / Leather Weave Normal
  const [fabHC, fabH] = createCanvas(128);
  fabH.fillStyle = '#808080';
  fabH.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      fabH.fillStyle = (x + y) % 8 === 0 ? '#a8a8a8' : '#5c5c5c';
      fabH.fillRect(x, y, 3, 3);
    }
  }
  const fabricNormC = heightCanvasToNormalCanvas(fabHC, 1.8);

  // 11. Antique Gold Coin
  const [coinC, coin] = createCanvas(128);
  const cg = coin.createRadialGradient(64, 64, 8, 64, 64, 64);
  cg.addColorStop(0, '#fff4bd');
  cg.addColorStop(0.65, '#f0b63e');
  cg.addColorStop(1, '#9b6718');
  coin.fillStyle = cg;
  coin.fillRect(0, 0, 128, 128);
  coin.strokeStyle = '#73490e';
  coin.lineWidth = 8;
  coin.beginPath();
  coin.arc(64, 64, 48, 0, Math.PI * 2);
  coin.stroke();
  coin.fillStyle = '#fff8d4';
  coin.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? 28 : 13;
    const px = 64 + Math.cos(ang) * rad;
    const py = 64 + Math.sin(ang) * rad;
    if (i === 0) coin.moveTo(px, py);
    else coin.lineTo(px, py);
  }
  coin.closePath();
  coin.fill();

  // 12. Radial Contact Shadow Disc
  const [shC, sh] = createCanvas(128);
  const sg = sh.createRadialGradient(64, 64, 4, 64, 64, 60);
  sg.addColorStop(0, 'rgba(6, 5, 4, 0.78)');
  sg.addColorStop(0.55, 'rgba(6, 5, 4, 0.36)');
  sg.addColorStop(1, 'rgba(6, 5, 4, 0)');
  sh.fillStyle = sg;
  sh.fillRect(0, 0, 128, 128);

  // 13. Emerald River Water Albedo, Normal Map, Flow Map
  const [watC, wat] = createCanvas(256);
  const [watHC, watH] = createCanvas(256);
  wat.fillStyle = '#386f78';
  wat.fillRect(0, 0, 256, 256);
  watH.fillStyle = '#808080';
  watH.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 130; i++) {
    const rx = rand() * 256;
    const ry = rand() * 256;
    const rw = 14 + rand() * 34;
    const rh = 4 + rand() * 10;
    const gW = wat.createRadialGradient(rx, ry, 1, rx, ry, rw);
    gW.addColorStop(0, rand() < 0.55 ? 'rgba(98, 172, 182, 0.28)' : 'rgba(16, 46, 54, 0.32)');
    gW.addColorStop(1, 'rgba(56, 111, 120, 0)');
    wat.fillStyle = gW;
    wat.beginPath();
    wat.ellipse(rx, ry, rw, rh, (rand() - 0.5) * 0.25, 0, Math.PI * 2);
    wat.fill();

    const gWB = watH.createRadialGradient(rx, ry, 1, rx, ry, rw);
    gWB.addColorStop(0, 'rgba(232, 232, 232, 0.62)');
    gWB.addColorStop(1, 'rgba(128, 128, 128, 0)');
    watH.fillStyle = gWB;
    watH.beginPath();
    watH.ellipse(rx, ry, rw, rh, 0, 0, Math.PI * 2);
    watH.fill();
  }
  const watNormC = heightCanvasToNormalCanvas(watHC, 3.2);

  const [flwC, flw] = createCanvas(256);
  const flwImg = flw.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * Math.PI * 2;
      const v = (y / 256) * Math.PI * 2;
      const vx = Math.sin(u * 2 + Math.cos(v * 2)) * 0.42;
      const vy = 0.55 + Math.cos(u * 3 + v) * 0.25;
      const idx = (y * 256 + x) * 4;
      flwImg.data[idx] = Math.max(0, Math.min(255, Math.round((vx * 0.5 + 0.5) * 255)));
      flwImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round((vy * 0.5 + 0.5) * 255)));
      flwImg.data[idx + 2] = 128;
      flwImg.data[idx + 3] = 255;
    }
  }
  flw.putImageData(flwImg, 0, 0);

  // 14. Waterfall Albedo
  const [wfC, wf] = createCanvas(128, 256);
  const wfg = wf.createLinearGradient(0, 0, 128, 0);
  wfg.addColorStop(0, 'rgba(130, 215, 245, 0.2)');
  wfg.addColorStop(0.5, 'rgba(225, 250, 255, 0.88)');
  wfg.addColorStop(1, 'rgba(130, 215, 245, 0.2)');
  wf.fillStyle = wfg;
  wf.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 65; i++) {
    wf.fillStyle = rand() < 0.7 ? 'rgba(255, 255, 255, 0.86)' : 'rgba(185, 244, 255, 0.52)';
    wf.fillRect(rand() * 120, rand() * 256, 2 + rand() * 5, 24 + rand() * 72);
  }

  // 15. High-Contrast Barrier Hazard Texture (crisp crimson, safety amber & cream ivory)
  const [hazC, haz] = createCanvas(256);
  haz.fillStyle = '#ffbf2e';
  haz.fillRect(0, 0, 256, 256);
  haz.fillStyle = '#d62218';
  for (let i = -256; i < 512; i += 64) {
    haz.beginPath();
    haz.moveTo(i, 0);
    haz.lineTo(i + 32, 0);
    haz.lineTo(i - 96, 256);
    haz.lineTo(i - 128, 256);
    haz.closePath();
    haz.fill();
  }
  haz.strokeStyle = '#faf0d7';
  haz.lineWidth = 12;
  haz.strokeRect(6, 6, 244, 244);

  // 16. Silver Full Moon
  const [moonC, moon] = createCanvas(256);
  const mg = moon.createRadialGradient(116, 108, 12, 128, 128, 124);
  mg.addColorStop(0, '#f0f5ff');
  mg.addColorStop(0.75, '#cfdcf5');
  mg.addColorStop(1, '#8ea6cf');
  moon.fillStyle = mg;
  moon.beginPath();
  moon.arc(128, 128, 120, 0, Math.PI * 2);
  moon.fill();
  for (const [cx, cy, cr] of [
    [92, 96, 22],
    [154, 88, 16],
    [142, 152, 28],
    [82, 158, 14],
    [172, 130, 12],
  ]) {
    moon.fillStyle = 'rgba(116, 138, 174, 0.35)';
    moon.beginPath();
    moon.arc(cx, cy, cr, 0, Math.PI * 2);
    moon.fill();
  }

  // 17. All 5 World Panoramic Sky Domes (1024x512)
  const skyByAtmosphere = {} as Record<AtmosphereId, THREE.CanvasTexture>;
  const skyList: THREE.CanvasTexture[] = [];
  const ridgePalette: Record<AtmosphereId, [string, string]> = {
    jungle: ['rgba(28, 52, 44, 0.28)', 'rgba(28, 52, 44, 0.45)'],
    crimson: ['rgba(74, 28, 22, 0.32)', 'rgba(74, 28, 22, 0.48)'],
    sapphire: ['rgba(24, 52, 74, 0.28)', 'rgba(24, 52, 74, 0.45)'],
    moonlit: ['rgba(12, 22, 42, 0.32)', 'rgba(12, 22, 42, 0.50)'],
    kingdom: ['rgba(64, 56, 36, 0.28)', 'rgba(64, 56, 36, 0.44)'],
  };
  ATMOSPHERE_ORDER.forEach((atmId, aIdx) => {
    const cfg = JUNGLE_ATMOSPHERES[atmId];
    const sRand = seededRand(9001 + aIdx * 313);
    const [sc, sctx] = createCanvas(1024, 512);
    const grad = sctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, cfg.skyTop);
    grad.addColorStop(0.36, cfg.skyMid);
    grad.addColorStop(0.56, cfg.skyHorizon);
    grad.addColorStop(1.0, cfg.skyTop);
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 1024, 512);

    for (let i = 0; i < 26; i++) {
      const cx = sRand() * 1024;
      const cy = 96 + sRand() * 135;
      const rx = 55 + sRand() * 110;
      const ry = 8 + sRand() * 18;
      const cg = sctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      cg.addColorStop(0, cfg.isNight ? 'rgba(118, 155, 205, 0.12)' : 'rgba(255, 240, 212, 0.14)');
      cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      sctx.fillStyle = cg;
      sctx.beginPath();
      sctx.ellipse(cx, cy, rx, ry, (sRand() - 0.5) * 0.08, 0, Math.PI * 2);
      sctx.fill();
    }

    for (let layer = 0; layer < 2; layer++) {
      const baseY = layer === 0 ? 286 : 298;
      const amp = layer === 0 ? 44 : 26;
      sctx.fillStyle = ridgePalette[atmId][layer];
      sctx.beginPath();
      sctx.moveTo(0, 360);
      for (let x = 0; x <= 1024; x += 16) {
        const ang = (x / 1024) * Math.PI * 2;
        const ridge =
          Math.sin(ang * 4 + layer * 1.4 + aIdx) * 0.45 +
          Math.sin(ang * 9 - layer * 0.8) * 0.3 +
          Math.cos(ang * 17 + aIdx) * 0.25;
        sctx.lineTo(x, baseY - Math.abs(ridge) * amp);
      }
      sctx.lineTo(1024, 360);
      sctx.closePath();
      sctx.fill();
    }

    const mistG = sctx.createLinearGradient(0, 265, 0, 345);
    mistG.addColorStop(0, 'rgba(255,255,255,0)');
    mistG.addColorStop(0.65, cfg.skyHorizon);
    mistG.addColorStop(1, cfg.skyHorizon);
    sctx.globalAlpha = 0.48;
    sctx.fillStyle = mistG;
    sctx.fillRect(0, 265, 1024, 80);
    sctx.globalAlpha = 1;

    const st = new THREE.CanvasTexture(sc);
    st.colorSpace = THREE.SRGBColorSpace;
    st.wrapS = THREE.RepeatWrapping;
    st.wrapT = THREE.ClampToEdgeWrapping;
    skyByAtmosphere[atmId] = st;
    skyList.push(st);
  });

  // 18. Radial Glow Halo
  const [haloC, halo] = createCanvas(256);
  const hg = halo.createRadialGradient(128, 128, 16, 128, 128, 126);
  hg.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
  hg.addColorStop(0.35, 'rgba(255, 255, 255, 0.44)');
  hg.addColorStop(0.75, 'rgba(255, 255, 255, 0.08)');
  hg.addColorStop(1, 'rgba(255, 255, 255, 0)');
  halo.fillStyle = hg;
  halo.fillRect(0, 0, 256, 256);

  const stoneAlbedo = makeTexture(stoneAlbC, true, maxAniso, 1.5, 3);
  const stoneNormal = makeTexture(stoneNormC, false, maxAniso, 1.5, 3);
  const stoneDisplacement = makeTexture(bmpC, false, maxAniso, 1.5, 3);
  const stoneRoughness = makeTexture(rghC, false, maxAniso, 1.5, 3);
  const stoneAO = makeTexture(aoC, false, maxAniso, 1.5, 3);
  stoneAO.channel = 0;

  const woodBridgeAlbedo = makeTexture(wdC, true, maxAniso, 1, 2);
  const woodBridgeNormal = makeTexture(woodNormC, false, maxAniso, 1, 2);
  const woodBridgeRoughness = makeTexture(wdRC, false, maxAniso, 1, 2);
  const woodBridgeAO = makeTexture(wdAOC, false, maxAniso, 1, 2);
  woodBridgeAO.channel = 0;

  const cliffAlbedo = makeTexture(clfC, true, maxAniso, 2, 2);
  const cliffNormal = makeTexture(cliffNormC, false, maxAniso, 2, 2);
  const cliffDisplacement = makeTexture(clfHC, false, maxAniso, 2, 2);

  // Hydrate generated seamless PBR JPG tiles into Albedo + Height/Displacement + Sobel Normal + Roughness + AO
  hydrateSeamlessPBRFromUrl(jungleStoneTileUrl, {
    albedoC: stoneAlbC,
    albedoTex: stoneAlbedo,
    heightC: bmpC,
    dispTex: stoneDisplacement,
    normalC: stoneNormC,
    normalTex: stoneNormal,
    roughC: rghC,
    roughTex: stoneRoughness,
    aoC,
    aoTex: stoneAO,
    normalStrength: 2.6,
    roughBase: 175,
  });

  hydrateSeamlessPBRFromUrl(jungleCliffMossUrl, {
    albedoC: clfC,
    albedoTex: cliffAlbedo,
    heightC: clfHC,
    dispTex: cliffDisplacement,
    normalC: cliffNormC,
    normalTex: cliffNormal,
    normalStrength: 2.8,
    roughBase: 205,
  });

  hydrateSeamlessPBRFromUrl(jungleWoodPlanksUrl, {
    albedoC: wdC,
    albedoTex: woodBridgeAlbedo,
    heightC: wdHC,
    normalC: woodNormC,
    normalTex: woodBridgeNormal,
    roughC: wdRC,
    roughTex: woodBridgeRoughness,
    aoC: wdAOC,
    aoTex: woodBridgeAO,
    normalStrength: 2.5,
    roughBase: 185,
  });

  const mudAlbedo = makeTexture(mudC, true, maxAniso, 3, 3);
  const mudNormal = makeTexture(mudNormC, false, maxAniso, 3, 3);
  const pillarAlbedo = makeTexture(pilC, true, maxAniso, 1, 2);
  const pillarNormal = makeTexture(pillarNormC, false, maxAniso, 1, 2);
  const wallMossAlbedo = makeTexture(wallC, true, maxAniso, 3, 1);
  const wallNormal = makeTexture(wallNormC, false, maxAniso, 3, 1);
  const wallAO = makeTexture(wallAOC, false, maxAniso, 3, 1);
  wallAO.channel = 0;

  const barkAlbedo = makeTexture(barkC, true, maxAniso, 2, 2);
  const barkNormal = makeTexture(barkNormC, false, maxAniso, 2, 2);
  const barkDisplacement = makeTexture(barkHC, false, maxAniso, 2, 2);

  const runeEmissive = makeTexture(runC, false, maxAniso, 1, 2);
  const fabricNormal = makeTexture(fabricNormC, false, maxAniso, 3, 3);

  const coinAlbedo = makeTexture(coinC, true, maxAniso, 1, 1);
  const shadowDisc = new THREE.CanvasTexture(shC);
  shadowDisc.colorSpace = THREE.SRGBColorSpace;
  const turnChevronLeft = createChevronTexture('left', maxAniso);
  const turnChevronRight = createChevronTexture('right', maxAniso);

  const waterAlbedo = makeTexture(watC, true, maxAniso, 10, 14);
  const waterNormal = makeTexture(watNormC, false, maxAniso, 10, 14);
  const waterFlowMap = makeTexture(flwC, false, maxAniso, 1, 1);
  const waterfallAlbedo = makeTexture(wfC, true, maxAniso, 1, 2);
  const barrierHazard = makeTexture(hazC, true, maxAniso, 2, 1);
  const moonAlbedo = new THREE.CanvasTexture(moonC);
  moonAlbedo.colorSpace = THREE.SRGBColorSpace;
  const glowHalo = new THREE.CanvasTexture(haloC);
  glowHalo.colorSpace = THREE.SRGBColorSpace;

  const all: THREE.Texture[] = [
    stoneAlbedo,
    stoneNormal,
    stoneDisplacement,
    stoneRoughness,
    stoneAO,
    woodBridgeAlbedo,
    woodBridgeNormal,
    woodBridgeRoughness,
    woodBridgeAO,
    mudAlbedo,
    mudNormal,
    pillarAlbedo,
    pillarNormal,
    wallMossAlbedo,
    wallNormal,
    wallAO,
    cliffAlbedo,
    cliffNormal,
    cliffDisplacement,
    barkAlbedo,
    barkNormal,
    barkDisplacement,
    botanical.leafClusterAlbedo,
    botanical.leafClusterAlpha,
    botanical.palmFrondAlbedo,
    botanical.palmFrondAlpha,
    botanical.fernAlbedo,
    botanical.fernAlpha,
    botanical.vineAlbedo,
    botanical.vineAlpha,
    runeEmissive,
    fabricNormal,
    coinAlbedo,
    shadowDisc,
    turnChevronLeft,
    turnChevronRight,
    waterAlbedo,
    waterNormal,
    waterFlowMap,
    waterfallAlbedo,
    barrierHazard,
    moonAlbedo,
    glowHalo,
    ...skyList,
  ];

  return {
    stoneAlbedo,
    stoneNormal,
    stoneDisplacement,
    stoneRoughness,
    stoneAO,
    woodBridgeAlbedo,
    woodBridgeNormal,
    woodBridgeRoughness,
    woodBridgeAO,
    mudAlbedo,
    mudNormal,
    pillarAlbedo,
    pillarNormal,
    wallMossAlbedo,
    wallNormal,
    wallAO,
    cliffAlbedo,
    cliffNormal,
    cliffDisplacement,
    barkAlbedo,
    barkNormal,
    barkDisplacement,
    leafClusterAlbedo: botanical.leafClusterAlbedo,
    leafClusterAlpha: botanical.leafClusterAlpha,
    palmFrondAlbedo: botanical.palmFrondAlbedo,
    palmFrondAlpha: botanical.palmFrondAlpha,
    fernAlbedo: botanical.fernAlbedo,
    fernAlpha: botanical.fernAlpha,
    vineAlbedo: botanical.vineAlbedo,
    vineAlpha: botanical.vineAlpha,
    runeEmissive,
    fabricNormal,
    coinAlbedo,
    shadowDisc,
    turnChevronLeft,
    turnChevronRight,
    waterAlbedo,
    waterNormal,
    waterFlowMap,
    waterfallAlbedo,
    barrierHazard,
    moonAlbedo,
    glowHalo,
    skyByAtmosphere,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
