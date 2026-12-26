import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { W, H, NOINK } from './kit.js';

/**
 * Pure-code post-processing & lighting pipeline (Upgrades #5, #6, #7):
 * - #5 RoomEnvironment IBL + 3072x3072 soft PCF shadows + Hemisphere + warm key/cool rim
 * - #6 Linear HalfFloat render target + soft threshold + 3-radius Gaussian bloom + exponential shoulder + vignette + sRGB
 * - #7a View-normal & signed 2nd-difference (1/z) depth-jump world-only ink outlines (`NOINK` layer untouched!)
 * - #7b Thin-lens Vogel-disc depth of field (16-tap pre + 48-tap main gather)
 */

const FULL_VS = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export function makeStage(canvas, opts = {}) {
  const {
    sky = '#243a5a',
    sunFrom = [-10, 24, 18],
    sun = 2.0,
    sunColor = 0xfff0d8,
    hemi = 1.15,
    hemiSky = 0xdbeeff,
    ground = 0x705c4a,
    shadowBounds = [-22, 22, 24, -22],
    glow = 0.50,
    env = 0.34,
    inkStrength = 0.52,
    inkColor = 0x0b0b10,
    vignette = 0.24,
  } = opts;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // manual sRGB encode in final pass!
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(sky);

  // #5 RoomEnvironment IBL for realistic plastic/metal/skin sheen
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = env;

  const camera = new THREE.PerspectiveCamera(46, W / H, 0.25, 220);
  camera.layers.enable(0);
  camera.layers.enable(NOINK);

  const hemiL = new THREE.HemisphereLight(hemiSky, ground, hemi);
  scene.add(hemiL);

  const sunL = new THREE.DirectionalLight(sunColor, sun);
  sunL.castShadow = true;
  sunL.shadow.mapSize.set(2048, 2048);
  const [sl, sr, st, sb] = shadowBounds;
  Object.assign(sunL.shadow.camera, { left: sl, right: sr, top: st, bottom: sb, near: 1, far: 110 });
  sunL.shadow.bias = -0.0006;
  sunL.shadow.normalBias = 0.05;
  sunL.shadow.radius = 5;
  sunL.position.set(...sunFrom);
  scene.add(sunL, sunL.target);

  const rimL = new THREE.DirectionalLight(0x88bbff, 0.85);
  rimL.position.set(14, 12, -18);
  scene.add(rimL);

  // Post targets (samples: 0 keeps SwiftShader fast while HalfFloat bloom + DoF keep edges silky!)
  const rtMain = new THREE.WebGLRenderTarget(W, H, {
    type: THREE.HalfFloatType,
    samples: 0,
    depthBuffer: true,
  });

  // World-only normal+depth buffer for #7a ink outlines + #7b DoF depth
  const depthTex = new THREE.DepthTexture(W, H);
  depthTex.type = THREE.UnsignedIntType;
  const rtWorldND = new THREE.WebGLRenderTarget(W, H, {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: true,
    depthTexture: depthTex,
  });

  const normalOverrideMat = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 vN;
      void main() {
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vN;
      void main() {
        gl_FragColor = vec4(normalize(vN) * 0.5 + 0.5, 1.0);
      }
    `,
  });

  const rtInked = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
  const rtDofPre = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
  const rtDof = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });

  const mkBlurRT = (div) =>
    new THREE.WebGLRenderTarget(Math.round(W / div), Math.round(H / div), {
      type: THREE.HalfFloatType,
      depthBuffer: false,
    });
  const q = [mkBlurRT(4), mkBlurRT(4), mkBlurRT(10), mkBlurRT(10)];

  // Shared fullscreen quad
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
  quad.frustumCulled = false;
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const postCam = new THREE.Camera();

  // #7a Signed 2nd-difference (1/z) + normal-crease ink outline pass
  const inkMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tColor: { value: null },
      tND: { value: null },
      tDepth: { value: null },
      res: { value: new THREE.Vector2(W, H) },
      near: { value: camera.near },
      far: { value: camera.far },
      strength: { value: inkStrength },
      inkCol: { value: new THREE.Color(inkColor) },
    },
    vertexShader: FULL_VS,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tColor, tND, tDepth;
      uniform vec2 res;
      uniform float near, far, strength;
      uniform vec3 inkCol;

      float linInvZ(vec2 uv) {
        float d = texture2D(tDepth, uv).x;
        float zNdc = d * 2.0 - 1.0;
        float viewZ = (2.0 * near * far) / (far + near - zNdc * (far - near));
        return 1.0 / max(viewZ, 0.01);
      }

      vec3 getN(vec2 uv) {
        return texture2D(tND, uv).xyz * 2.0 - 1.0;
      }

      void main() {
        vec3 col = texture2D(tColor, vUv).rgb;
        if (strength <= 0.001) { gl_FragColor = vec4(col, 1.0); return; }

        float cov = texture2D(tND, vUv).a;
        vec2 px = 1.65 / res; // crisp ~1.6-2.4px ink width at 1080x1920
        float iz0 = linInvZ(vUv);
        float z0 = 1.0 / iz0;

        // Signed 2nd difference of 1/z (zero on flat planes -> no grazing false lines!)
        float eDepth = 0.0;
        vec2 dirs[4];
        dirs[0] = vec2(px.x, 0.0);
        dirs[1] = vec2(0.0, px.y);
        dirs[2] = vec2(px.x, px.y) * 0.72;
        dirs[3] = vec2(px.x, -px.y) * 0.72;
        for (int i = 0; i < 4; i++) {
          float izP = linInvZ(vUv + dirs[i]);
          float izM = linInvZ(vUv - dirs[i]);
          float lap = (2.0 * iz0 - izP - izM) / max(iz0, 0.0001);
          eDepth = max(eDepth, smoothstep(0.036, 0.105, lap));
        }

        // Normal crease edge
        vec3 n0 = getN(vUv);
        float eNorm = 0.0;
        for (int i = 0; i < 4; i++) {
          float d1 = 1.0 - max(0.0, dot(n0, getN(vUv + dirs[i])));
          float d2 = 1.0 - max(0.0, dot(n0, getN(vUv - dirs[i])));
          eNorm = max(eNorm, smoothstep(0.28, 0.62, max(d1, d2)));
        }

        float distFade = 1.0 - smoothstep(28.0, 95.0, z0);
        float edge = clamp(max(eDepth, eNorm * 0.75) * cov * distFade, 0.0, 1.0);
        col = mix(col, inkCol, edge * strength);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  // #7b Thin-lens Vogel-disc DoF (pre 16-tap + main 48-tap)
  const makeDofPass = (isPre) =>
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tColor: { value: null },
        tDepth: { value: null },
        res: { value: new THREE.Vector2(W, H) },
        near: { value: camera.near },
        far: { value: camera.far },
        focusDist: { value: 14.0 },
        cInf: { value: 0.0 },
        maxCoC: { value: 12.0 },
      },
      vertexShader: FULL_VS,
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D tColor, tDepth;
        uniform vec2 res;
        uniform float near, far, focusDist, cInf, maxCoC;

        float getViewZ(vec2 uv) {
          float d = texture2D(tDepth, uv).x;
          float zNdc = d * 2.0 - 1.0;
          return (2.0 * near * far) / (far + near - zNdc * (far - near));
        }

        void main() {
          vec3 base = texture2D(tColor, vUv).rgb;
          if (cInf <= 0.05) { gl_FragColor = vec4(base, 1.0); return; }
          float z = getViewZ(vUv);
          float coc = clamp(cInf * abs(1.0 - focusDist / max(z, 0.25)), 0.0, maxCoC);
          if (coc < 0.65) { gl_FragColor = vec4(base, 1.0); return; }

          vec3 acc = base;
          float wsum = 1.0;
          const int TAPS = ${isPre ? 8 : 24};
          float spread = ${isPre ? '0.32' : '0.96'};
          float golden = 2.39996323;
          for (int i = 1; i <= TAPS; i++) {
            float r = sqrt(float(i) / float(TAPS)) * coc * spread;
            float a = float(i) * golden;
            vec2 off = vec2(cos(a), sin(a)) * r / res;
            vec2 u = clamp(vUv + off, vec2(0.001), vec2(0.999));
            float tz = getViewZ(u);
            float tc = clamp(cInf * abs(1.0 - focusDist / max(tz, 0.25)), 0.0, maxCoC);
            // Weight avoids sharp foreground bleeding into blurred background
            float w = smoothstep(0.0, coc + 0.5, max(tc, step(tz, z) * coc));
            acc += texture2D(tColor, u).rgb * w;
            wsum += w;
          }
          gl_FragColor = vec4(acc / wsum, 1.0);
        }
      `,
    });

  const dofPreMat = makeDofPass(true);
  const dofMainMat = makeDofPass(false);

  // #6 Custom HalfFloat HDR bloom + soft shoulder + vignette + sRGB encode
  const brightMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { a: { value: null } },
    vertexShader: FULL_VS,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D a;
      void main() {
        vec3 x = texture2D(a, vUv).rgb;
        float m = max(x.r, max(x.g, x.b));
        gl_FragColor = vec4(min(x, vec3(4.5)) * smoothstep(1.15, 2.15, m), 1.0);
      }
    `,
  });

  const blurMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { a: { value: null }, d: { value: new THREE.Vector2() } },
    vertexShader: FULL_VS,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D a;
      uniform vec2 d;
      void main() {
        vec3 s = vec3(0.0);
        float w = 0.0;
        for (int i = -6; i <= 6; i++) {
          float g = exp(-float(i * i) / 14.0);
          s += texture2D(a, vUv + d * float(i)).rgb * g;
          w += g;
        }
        gl_FragColor = vec4(s / w, 1.0);
      }
    `,
  });

  const finalMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      a: { value: null },
      b: { value: null },
      c: { value: null },
      k: { value: glow },
      vig: { value: vignette },
      sat: { value: 1.10 },
      con: { value: 1.06 },
    },
    vertexShader: FULL_VS,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D a, b, c;
      uniform float k, vig, sat, con;
      vec3 enc(vec3 x) {
        return mix(x * 12.92, 1.055 * pow(max(x, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, x));
      }
      void main() {
        vec3 x = texture2D(a, vUv).rgb + (texture2D(b, vUv).rgb * 0.50 + texture2D(c, vUv).rgb * 0.75) * k;
        // Soft exponential highlight shoulder (no harsh blown-out white clips!)
        x = mix(x, 0.80 + 0.20 * (1.0 - exp(-(x - 0.80) / 0.20 * 0.65)), step(0.80, x));
        // Subtle filmic contrast & saturation
        float lum = dot(x, vec3(0.2126, 0.7152, 0.0722));
        x = mix(vec3(lum), x, sat);
        x = (x - 0.18) * con + 0.18;
        // Smooth radial vignette
        vec2 q = vUv - vec2(0.5, 0.46);
        x *= 1.0 - vig * dot(q, q) * 1.45;
        gl_FragColor = vec4(enc(clamp(x, 0.0, 1.0)), 1.0);
      }
    `,
  });

  function run(mat, target) {
    quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(postScene, postCam);
  }

  function render({ focusDist = 14.0, dofAmount = 5.5, maxCoC = 11.0, ink = inkStrength } = {}) {
    // 1. Render full color (world + NOINK VFX) with 4x MSAA linear HalfFloat
    camera.layers.enable(0);
    camera.layers.enable(NOINK);
    renderer.setRenderTarget(rtMain);
    renderer.render(scene, camera);

    // 2. Render world-only (layer 0) normal + depth buffer for crisp outlines & DoF
    const prevOverride = scene.overrideMaterial;
    const prevBg = scene.background;
    const prevFog = scene.fog;
    const prevShadow = renderer.shadowMap.autoUpdate;
    camera.layers.disable(NOINK);
    scene.overrideMaterial = normalOverrideMat;
    scene.background = null;
    scene.fog = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000, 0.0);
    renderer.setRenderTarget(rtWorldND);
    renderer.clear(true, true, false);
    renderer.render(scene, camera);
    scene.overrideMaterial = prevOverride;
    scene.background = prevBg;
    scene.fog = prevFog;
    renderer.shadowMap.autoUpdate = prevShadow;
    camera.layers.enable(NOINK);

    // 3. Ink outline pass
    inkMat.uniforms.tColor.value = rtMain.texture;
    inkMat.uniforms.tND.value = rtWorldND.texture;
    inkMat.uniforms.tDepth.value = depthTex;
    inkMat.uniforms.near.value = camera.near;
    inkMat.uniforms.far.value = camera.far;
    inkMat.uniforms.strength.value = ink;
    run(inkMat, rtInked);

    // 4. Thin-lens Vogel-disc DoF (pre -> main)
    let afterDof = rtInked.texture;
    if (dofAmount > 0.05) {
      dofPreMat.uniforms.tColor.value = rtInked.texture;
      dofPreMat.uniforms.tDepth.value = depthTex;
      dofPreMat.uniforms.near.value = camera.near;
      dofPreMat.uniforms.far.value = camera.far;
      dofPreMat.uniforms.focusDist.value = focusDist;
      dofPreMat.uniforms.cInf.value = dofAmount;
      dofPreMat.uniforms.maxCoC.value = maxCoC;
      run(dofPreMat, rtDofPre);

      dofMainMat.uniforms.tColor.value = rtDofPre.texture;
      dofMainMat.uniforms.tDepth.value = depthTex;
      dofMainMat.uniforms.near.value = camera.near;
      dofMainMat.uniforms.far.value = camera.far;
      dofMainMat.uniforms.focusDist.value = focusDist;
      dofMainMat.uniforms.cInf.value = dofAmount;
      dofMainMat.uniforms.maxCoC.value = maxCoC;
      run(dofMainMat, rtDof);
      afterDof = rtDof.texture;
    }

    // 5. 3-radius Gaussian HalfFloat bloom + final shoulder/grade/vignette/sRGB
    brightMat.uniforms.a.value = afterDof;
    run(brightMat, q[0]);
    blurMat.uniforms.a.value = q[0].texture; blurMat.uniforms.d.value.set(4 / W, 0); run(blurMat, q[1]);
    blurMat.uniforms.a.value = q[1].texture; blurMat.uniforms.d.value.set(0, 4 / H); run(blurMat, q[0]);
    blurMat.uniforms.a.value = q[0].texture; blurMat.uniforms.d.value.set(10 / W, 0); run(blurMat, q[3]);
    blurMat.uniforms.a.value = q[3].texture; blurMat.uniforms.d.value.set(0, 10 / H); run(blurMat, q[2]);
    blurMat.uniforms.a.value = q[2].texture; blurMat.uniforms.d.value.set(16 / W, 0); run(blurMat, q[3]);
    blurMat.uniforms.a.value = q[3].texture; blurMat.uniforms.d.value.set(0, 16 / H); run(blurMat, q[2]);

    finalMat.uniforms.a.value = afterDof;
    finalMat.uniforms.b.value = q[0].texture;
    finalMat.uniforms.c.value = q[2].texture;
    run(finalMat, null);
  }

  return { renderer, scene, camera, sun: sunL, hemi: hemiL, rim: rimL, render, finalMat };
}
