import * as THREE from 'three';

export interface VolumetricShaftUniforms {
  uTime: { value: number };
  uColor: { value: THREE.Color };
  uOpacity: { value: number };
}

/**
 * Depth-Buffer Screen-Space Ambient Occlusion (SSAO) ShaderPass.
 * Samples packed scene depth from WebGLRenderTarget and darkens contact corners,
 * wall creases, and rock crevices while keeping distant sky & fog crisp.
 */
export function createScreenSpaceAOShader() {
  return {
    uniforms: {
      tDiffuse: { value: null as THREE.Texture | null },
      tDepth: { value: null as THREE.Texture | null },
      uResolution: { value: new THREE.Vector2(1280, 720) },
      uCameraNear: { value: 0.2 },
      uCameraFar: { value: 240.0 },
      uIntensity: { value: 0.72 },
      uRadius: { value: 6.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      #include <packing>
      uniform sampler2D tDiffuse;
      uniform sampler2D tDepth;
      uniform vec2 uResolution;
      uniform float uCameraNear;
      uniform float uCameraFar;
      uniform float uIntensity;
      uniform float uRadius;
      varying vec2 vUv;

      float readLinearDepth(vec2 uv) {
        vec4 packedZ = texture2D(tDepth, clamp(uv, 0.001, 0.999));
        float fragCoordZ = unpackRGBAToDepth(packedZ);
        float viewZ = perspectiveDepthToViewZ(fragCoordZ, uCameraNear, uCameraFar);
        return -viewZ;
      }

      void main() {
        vec4 base = texture2D(tDiffuse, vUv);
        float centerZ = readLinearDepth(vUv);

        // Skip distant sky & far haze (> 90m) so atmospheric horizon never darkens
        if (centerZ > 90.0 || uIntensity <= 0.01) {
          gl_FragColor = base;
          return;
        }

        vec2 texel = (uRadius / max(centerZ * 0.16, 1.0)) / uResolution;
        float occ = 0.0;

        // 8-tap Poisson-like horizon ring
        vec2 offsets[8];
        offsets[0] = vec2( 1.0,  0.0);
        offsets[1] = vec2(-1.0,  0.0);
        offsets[2] = vec2( 0.0,  1.0);
        offsets[3] = vec2( 0.0, -1.0);
        offsets[4] = vec2( 0.707,  0.707);
        offsets[5] = vec2(-0.707,  0.707);
        offsets[6] = vec2( 0.707, -0.707);
        offsets[7] = vec2(-0.707, -0.707);

        for (int i = 0; i < 8; i++) {
          vec2 sampleUv = vUv + offsets[i] * texel * (mod(float(i), 2.0) == 0.0 ? 1.0 : 0.62);
          float sampleZ = readLinearDepth(sampleUv);
          float diff = centerZ - sampleZ;
          float rangeCheck = smoothstep(0.0, 1.0, 1.9 / (abs(diff) + 0.05));
          occ += smoothstep(0.04, 0.78, diff) * rangeCheck;
        }

        float ao = 1.0 - clamp((occ / 8.0) * uIntensity, 0.0, 0.58);
        float distFade = smoothstep(90.0, 42.0, centerZ);
        ao = mix(1.0, ao, distFade);

        gl_FragColor = vec4(base.rgb * ao, base.a);
      }
    `,
  };
}

export function createVolumetricShaftMaterial(
  colorHex = 0xffe49e,
  opacity = 0.2,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float xDist = abs(vUv.x - 0.5) * 2.0;
        float radialFade = pow(max(0.0, 1.0 - xDist), 2.1);
        float verticalFade = smoothstep(0.0, 0.34, vUv.y) * smoothstep(1.0, 0.14, vUv.y);

        vec3 viewDir = normalize(vViewPos);
        float facing = abs(dot(normalize(vNormalView), viewDir));
        float angleFade = pow(clamp(facing, 0.0, 1.0), 1.15);

        float streak = 0.68 + 0.32 * sin(vUv.x * 16.0 + uTime * 0.45);
        float mist = 0.72 + 0.28 * noise(vec2(vUv.x * 5.0 - uTime * 0.18, vUv.y * 3.5 + uTime * 0.12));

        float alpha = radialFade * verticalFade * angleFade * streak * mist * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor * (1.1 + 0.25 * mist), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
}

export interface WaterShaderRefs {
  uTime: { value: number };
  uFlowSpeed: { value: number };
  uShallowColor: { value: THREE.Color };
  uDeepColor: { value: THREE.Color };
  uSunColor: { value: THREE.Color };
  uSunDir: { value: THREE.Vector3 };
  uReflectMix: { value: number };
}

export function applyWaterFlowShader(
  material: THREE.MeshStandardMaterial,
  flowMap: THREE.Texture,
  waterNormal: THREE.Texture,
): WaterShaderRefs {
  const refs: WaterShaderRefs = {
    uTime: { value: 0 },
    uFlowSpeed: { value: 0.45 },
    uShallowColor: { value: new THREE.Color(0x1f8f82) },
    uDeepColor: { value: new THREE.Color(0x093b44) },
    uSunColor: { value: new THREE.Color(0xffe7b3) },
    uSunDir: { value: new THREE.Vector3(0.35, 0.65, -0.66).normalize() },
    uReflectMix: { value: 0.52 },
  };

  material.customProgramCacheKey = () => 'sanctum-water-flow-v2';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = refs.uTime;
    shader.uniforms.uFlowSpeed = refs.uFlowSpeed;
    shader.uniforms.uFlowMap = { value: flowMap };
    shader.uniforms.uWaterNormal = { value: waterNormal };
    shader.uniforms.uShallowColor = refs.uShallowColor;
    shader.uniforms.uDeepColor = refs.uDeepColor;
    shader.uniforms.uSunColor = refs.uSunColor;
    shader.uniforms.uSunDir = refs.uSunDir;
    shader.uniforms.uReflectMix = refs.uReflectMix;

    shader.vertexShader =
      `varying vec3 vWaterWorldPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 wPosWater = modelMatrix * vec4(transformed, 1.0);
        transformed.z += sin(wPosWater.x * 0.45 + uTime * 2.1) * 0.055 + cos(wPosWater.z * 0.35 + uTime * 1.7) * 0.055;
        vWaterWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `,
      );
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;

    shader.fragmentShader =
      `
      uniform float uTime;
      uniform float uFlowSpeed;
      uniform sampler2D uFlowMap;
      uniform sampler2D uWaterNormal;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uReflectMix;
      varying vec3 vWaterWorldPos;
      ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          vec2 worldUv = vWaterWorldPos.xz * 0.035;
          vec2 flowSample = texture2D(uFlowMap, worldUv * 0.5 + vec2(0.0, uTime * 0.02)).xy * 2.0 - 1.0;
          vec2 flowDir = flowSample * 0.24 + vec2(0.0, 0.38);
          float phase0 = fract(uTime * uFlowSpeed);
          float phase1 = fract(uTime * uFlowSpeed + 0.5);
          float flowBlend = abs(2.0 * phase0 - 1.0);

          vec2 uvA = worldUv * 2.6 - flowDir * phase0;
          vec2 uvB = worldUv * 2.6 - flowDir * phase1 + vec2(0.37, 0.61);

          vec3 nA = texture2D(uWaterNormal, uvA).xyz * 2.0 - 1.0;
          vec3 nB = texture2D(uWaterNormal, uvB).xyz * 2.0 - 1.0;
          vec3 rippleN = normalize(mix(nA, nB, flowBlend));

          vec3 viewDirW = normalize(cameraPosition - vWaterWorldPos);
          vec3 worldN = normalize(vec3(rippleN.x * 0.42, 1.0, rippleN.y * 0.42));
          float fresnel = pow(1.0 - max(0.0, dot(viewDirW, worldN)), 3.2);

          float bankMask = smoothstep(3.0, 14.0, abs(vWaterWorldPos.x));
          vec3 waterBase = mix(uDeepColor, uShallowColor, bankMask * 0.72 + 0.2);

          float swirlFoam = smoothstep(0.55, 0.92, abs(rippleN.x) + abs(rippleN.y));
          float channelEdgeFoam = smoothstep(8.2, 6.4, abs(vWaterWorldPos.x)) * smoothstep(4.2, 6.4, abs(vWaterWorldPos.x));
          float foamMask = clamp(swirlFoam * 0.32 + channelEdgeFoam * 0.28, 0.0, 0.65);

          vec3 halfVec = normalize(uSunDir + viewDirW);
          float specGlint = pow(max(0.0, dot(worldN, halfVec)), 96.0) * 0.14;
          vec3 skyBounce = mix(uShallowColor * 1.06, uSunColor, 0.24);

          diffuseColor.rgb = mix(waterBase, skyBounce, fresnel * uReflectMix);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.76, 0.86, 0.90), foamMask * 0.52);
          diffuseColor.rgb += uSunColor * specGlint;
          `,
        );
  };

  return refs;
}

export function applyFoliageWindShader(
  material: THREE.MeshStandardMaterial,
  timeUniform: { value: number },
  swayAmp = 0.09,
): void {
  material.customProgramCacheKey = () => `sanctum-foliage-wind-${swayAmp.toFixed(2)}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uSwayAmp = { value: swayAmp };
    shader.vertexShader =
      `uniform float uTime;\nuniform float uSwayAmp;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 wPosLeaf = modelMatrix * vec4(transformed, 1.0);
        float tipWeight = smoothstep(0.0, 1.0, uv.y);
        float gust = sin(uTime * 2.1 + wPosLeaf.x * 0.55 + wPosLeaf.z * 0.42);
        float flutter = cos(uTime * 4.4 + wPosLeaf.x * 1.7 + wPosLeaf.y * 1.3) * 0.35;
        transformed.x += (gust + flutter) * uSwayAmp * tipWeight;
        transformed.z += cos(uTime * 1.8 + wPosLeaf.z * 0.6) * uSwayAmp * 0.5 * tipWeight;
        `,
      );
  };
}

export function applyRoadContactAOShader(material: THREE.MeshStandardMaterial): void {
  material.customProgramCacheKey = () => 'sanctum-road-contact-ao-v1';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `varying vec3 vRoadLocalPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vRoadLocalPos = position;
        `,
      );

    shader.fragmentShader =
      `varying vec3 vRoadLocalPos;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float edgeAO = 1.0 - smoothstep(2.4, 3.9, abs(vRoadLocalPos.x)) * 0.28;
        diffuseColor.rgb *= edgeAO;
        `,
      );
  };
}

export function createWaterfallShaderMaterial(
  waterfallTex: THREE.Texture,
  flowMap: THREE.Texture,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTex: { value: waterfallTex },
      uFlowMap: { value: flowMap },
      uTint: { value: new THREE.Color(0xe6fbff) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uTex;
      uniform sampler2D uFlowMap;
      uniform vec3 uTint;
      varying vec2 vUv;

      void main() {
        vec2 flow = texture2D(uFlowMap, vec2(vUv.x, fract(vUv.y - uTime * 0.28))).xy * 2.0 - 1.0;
        vec2 uv1 = vec2(vUv.x + flow.x * 0.04, fract(vUv.y * 1.6 + uTime * 1.15));
        vec2 uv2 = vec2(vUv.x * 1.3 - flow.x * 0.03, fract(vUv.y * 2.2 + uTime * 1.65));
        vec4 s1 = texture2D(uTex, uv1);
        vec4 s2 = texture2D(uTex, uv2);
        vec3 col = mix(s1.rgb, s2.rgb, 0.45) * uTint;

        float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float bottomMist = smoothstep(0.0, 0.18, vUv.y);
        float crestFoam = smoothstep(0.88, 1.0, vUv.y) * 0.45;
        col = mix(col, vec3(0.95, 0.99, 1.0), crestFoam);
        float alpha = clamp((s1.a * 0.65 + s2.a * 0.45) * sideFade * (0.45 + 0.55 * bottomMist), 0.0, 0.92);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
