"use client";

import { type RefObject, useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

const NIGHT = new THREE.Color("#0c0b0a");
const AMBER = new THREE.Color("#f0b340");
const IVORY = new THREE.Color("#efe9df");

const RADIUS = 4.7;
const STRANDS = 84;
const SAMPLES = 110;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
// How far the globe rises above the form when the form stands in front of it: a share of the gap above the form.
const LIFT = 0.75;
// The picture goes on below its section, where it fades out: a share of the section's height.
const BELOW = 0.32;

/** Deterministic noise, so the picture is the same on every load. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Land and sea: one smooth field, read by the shader for the coastline and here to place the lights.
const WAVES = [
  [2.3, 1.1, -1.7, 0.5, 1],
  [-1.4, 2.9, 1.2, 2.1, 0.8],
  [3.6, -2.2, 2.7, 4.0, 0.6],
  [-4.4, -3.1, 3.9, 1.1, 0.45],
  [6.2, 5.1, -4.3, 3.3, 0.3],
  [-7.9, 6.4, 6.8, 5.2, 0.22],
];
function field(x: number, y: number, z: number) {
  const qx = x + 0.28 * Math.sin(2.1 * y + 1.3);
  const qy = y + 0.28 * Math.sin(1.7 * z + 4.1);
  const qz = z + 0.28 * Math.sin(2.6 * x + 2.2);
  let f = 0;
  for (const [a, b, c, shift, gain] of WAVES) f += gain * Math.sin(a * qx + b * qy + c * qz + shift);
  return f * 0.4 - 0.12;
}
const FIELD = /* glsl */ `
  float field(vec3 p) {
    vec3 q = p + 0.28 * sin(vec3(2.1 * p.y + 1.3, 1.7 * p.z + 4.1, 2.6 * p.x + 2.2));
    float f = 0.0;
    ${WAVES.map(
      ([a, b, c, shift, gain]) =>
        `f += ${gain.toFixed(2)} * sin(dot(q, vec3(${a.toFixed(1)}, ${b.toFixed(1)}, ${c.toFixed(1)})) + ${shift.toFixed(1)});`,
    ).join("\n    ")}
    return f * 0.4 - 0.12;
  }`;

// Shared by the threads and the line, so they move as one bundle.
const SWAY = /* glsl */ `
  vec3 sway(float along, float seed, float t, float own) {
    float envelope = sin(3.14159 * along);
    vec3 shared = vec3(0.0, sin(along * 4.0 - t * 0.45), cos(along * 3.0 + t * 0.35)) * 0.07;
    vec3 mine = vec3(
      sin(along * 9.0 + t * 0.7 + seed * 40.0),
      cos(along * 7.0 - t * 0.6 + seed * 23.0),
      sin(along * 8.0 + t * 0.5 + seed * 11.0)
    ) * 0.035 * (1.0 - along) * own;
    return (shared + mine) * envelope;
  }`;

// Lines are drawn as thin ribbons facing the screen, so their edges can be soft.
const RIBBON = /* glsl */ `
  uniform vec2 uViewport;
  vec4 ribbon(vec3 p, vec3 flow, float side, float halfWidth) {
    vec4 a = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    vec4 b = projectionMatrix * modelViewMatrix * vec4(p + flow * 0.05, 1.0);
    vec2 dir = (b.xy / b.w - a.xy / a.w) * uViewport;
    float len = length(dir);
    dir = len > 1e-5 ? dir / len : vec2(1.0, 0.0);
    a.xy += vec2(-dir.y, dir.x) * side * halfWidth * 2.0 / uViewport * a.w;
    return a;
  }`;

function ribbon(paths: THREE.Vector3[][], seeds: number[]) {
  const count = paths.reduce((n, path) => n + path.length, 0) * 2;
  const position = new Float32Array(count * 3);
  const flow = new Float32Array(count * 3);
  const along = new Float32Array(count);
  const seed = new Float32Array(count);
  const side = new Float32Array(count);
  const index: number[] = [];
  const t = new THREE.Vector3();
  let v = 0;
  paths.forEach((path, s) => {
    const last = path.length - 1;
    for (let i = 0; i <= last; i++) {
      t.subVectors(path[Math.min(i + 1, last)], path[Math.max(i - 1, 0)]).normalize();
      if (i < last) index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      for (const edge of [-1, 1]) {
        path[i].toArray(position, v * 3);
        t.toArray(flow, v * 3);
        along[v] = i / last;
        seed[v] = seeds[s];
        side[v] = edge;
        v++;
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("flow", new THREE.BufferAttribute(flow, 3));
  geometry.setAttribute("along", new THREE.BufferAttribute(along, 1));
  geometry.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  geometry.setAttribute("side", new THREE.BufferAttribute(side, 1));
  geometry.setIndex(index);
  return geometry;
}

// A moment when the threads are well lit, for the still picture.
const STILL_TIME = 6;
const TIMED_FRAMES = 7;
// Slower than this, even at the lowest resolution, the animation stutters: a still picture looks better.
const SLOW_FRAME_MS = 18;

/** Whether the browser draws WebGL without a graphics card, as it does with hardware acceleration off. */
function drawnByProcessor(renderer: THREE.WebGLRenderer): boolean {
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return !!info && /swiftshader|basic render|llvmpipe|software/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)));
}

/**
 * The shielded pool as a globe, seen as a horizon in the corner or rising
 * behind the form. Threads leave its lit side, gather into one line and land
 * on the element behind `anchor`. `progress` (0 to 1) lights the line up.
 */
export function Scene({ progress, anchor }: { progress: number; anchor: RefObject<HTMLElement | null> }) {
  const mount = useRef<HTMLDivElement>(null);
  const target = useRef(progress);

  useEffect(() => {
    target.current = progress;
  }, [progress]);

  useEffect(() => {
    const el = mount.current;
    const section = el?.parentElement;
    if (!el || !section) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    } catch {
      return; // No WebGL here: the page works without its background.
    }
    const software = drawnByProcessor(renderer);
    const small = window.matchMedia("(max-width: 1023px)").matches;
    let still = software || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ratio = software ? 1 : Math.min(window.devicePixelRatio, small ? 1.5 : 1.75);
    renderer.setPixelRatio(ratio);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = NIGHT;
    const camera = new THREE.PerspectiveCamera(34, 1, 1, 80);
    camera.position.set(0, 0, 10);

    const composer = new EffectComposer(
      renderer,
      new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small || software ? 0 : 4 }),
    );
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.5, 0.2);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    // A grain of noise hides the banding of dark gradients.
    const dither = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform float uTime;
        varying vec2 vUv;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          vec4 c = texture2D(tDiffuse, vUv);
          c.rgb += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0 * 1.6;
          gl_FragColor = c;
        }`,
    });
    composer.addPass(dither);

    const time = { value: still ? STILL_TIME : 0 };
    const lit = { value: 0 };
    const intro = { value: still ? 1 : 0 };
    const emit = { value: new THREE.Vector3(0.6, 0.8, 0) };
    const light = { value: new THREE.Vector3(0.6, 0.8, 0.2) };
    const viewport = { value: new THREE.Vector2(1, 1) };
    const px = { value: 1 };
    const center = new THREE.Vector3();

    const globe = new THREE.Group();
    globe.rotation.z = 0.32;
    scene.add(globe);

    // The body: a dark sphere with a coastline, a faint graticule and rings leaving the source.
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS, 192, 128),
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: time,
          uIntro: intro,
          uLit: lit,
          uEmit: emit,
          uLight: light,
          uNight: { value: NIGHT },
          uCold: { value: IVORY },
          uWarm: { value: AMBER },
        },
        vertexShader: /* glsl */ `
          varying vec3 vNormal;
          varying vec3 vView;
          varying vec3 vWorld;
          varying vec3 vLocal;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalMatrix * normal;
            vView = -mv.xyz;
            vWorld = mat3(modelMatrix) * position;
            vLocal = position;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uIntro;
          uniform float uLit;
          uniform vec3 uEmit;
          uniform vec3 uLight;
          uniform vec3 uNight;
          uniform vec3 uCold;
          uniform vec3 uWarm;
          varying vec3 vNormal;
          varying vec3 vView;
          varying vec3 vWorld;
          varying vec3 vLocal;
          ${FIELD}
          // A soft line where v crosses a whole number; w is how much v changes per pixel.
          float stroke(float v, float w) {
            w = max(w, 1e-5);
            return (1.0 - smoothstep(0.3, 1.4, abs(fract(v - 0.5) - 0.5) / w)) * smoothstep(0.5, 0.2, w);
          }
          void main() {
            vec3 world = normalize(vWorld);
            vec3 p = normalize(vLocal);
            float ndv = clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
            float day = smoothstep(-0.4, 0.8, dot(world, uLight));
            float angle = acos(clamp(dot(world, uEmit), -1.0, 1.0));

            float f = field(p);
            float fw = max(fwidth(f), 1e-5);
            float land = smoothstep(-fw, fw, f);
            float coast = 1.0 - smoothstep(0.3, 1.4, abs(f) / fw);

            float lat = asin(clamp(p.y, -1.0, 1.0)) * 3.8197;
            float turn = atan(p.z, abs(p.x) < 1e-6 ? 1e-6 : p.x) * 0.15915;
            float wTurn = min(fwidth(turn), fwidth(fract(turn + 0.5))) * 24.0;
            float grid = max(
              stroke(lat, fwidth(lat)),
              stroke(turn * 24.0, wTurn) * smoothstep(0.985, 0.9, abs(p.y))
            );

            float rings = angle * 5.0;
            float ring = stroke(rings - uTime * 0.22, fwidth(rings)) * exp(-angle * 2.4) * smoothstep(0.03, 0.2, angle);

            vec3 col = uNight * (1.0 + 1.6 * day);
            col += uWarm * land * (0.004 + 0.022 * day);
            col += mix(uCold, uWarm, 0.35) * coast * (0.01 + 0.085 * day);
            col += uCold * grid * (0.008 + 0.05 * day);
            col += uWarm * ring * (0.22 + 0.3 * uLit);
            col += uWarm * exp(-angle * angle * 9.0) * (0.08 + 0.2 * uLit);
            col += uWarm * pow(1.0 - ndv, 5.0) * (0.02 + 0.34 * day);
            gl_FragColor = vec4(mix(uNight, col, uIntro), 1.0);
          }`,
      }),
    );
    globe.add(body);

    // Lights: gathered on the land, a few at sea.
    const random = rng(7);
    const spots: number[] = [];
    const candidates = small ? 22000 : 36000;
    for (let i = 0; i < candidates; i++) {
      const y = random() * 2 - 1;
      const r = Math.sqrt(1 - y * y);
      const a = random() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const f = field(x, y, z);
      if (random() > (f < 0 ? 0.01 : 0.08 + f * 1.3)) continue;
      spots.push(x * RADIUS * 1.004, y * RADIUS * 1.004, z * RADIUS * 1.004, random(), 0.55 + 1.5 * random() ** 3);
    }
    const dotsGeometry = new THREE.BufferGeometry();
    const spotBuffer = new THREE.InterleavedBuffer(new Float32Array(spots), 5);
    dotsGeometry.setAttribute("position", new THREE.InterleavedBufferAttribute(spotBuffer, 3, 0));
    dotsGeometry.setAttribute("phase", new THREE.InterleavedBufferAttribute(spotBuffer, 1, 3));
    dotsGeometry.setAttribute("size", new THREE.InterleavedBufferAttribute(spotBuffer, 1, 4));
    const dotsMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: time,
        uIntro: intro,
        uLit: lit,
        uEmit: emit,
        uLight: light,
        uScale: { value: 1 },
        uPx: px,
        uCold: { value: IVORY },
        uWarm: { value: AMBER },
      },
      vertexShader: /* glsl */ `
        attribute float phase;
        attribute float size;
        uniform float uTime;
        uniform float uIntro;
        uniform float uLit;
        uniform float uScale;
        uniform float uPx;
        uniform vec3 uEmit;
        uniform vec3 uLight;
        varying float vAlpha;
        varying float vWarm;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vec3 n = normalize(normalMatrix * normalize(position));
          float facing = clamp(dot(n, normalize(-mv.xyz)), 0.0, 1.0);

          vec3 world = normalize(mat3(modelMatrix) * position);
          float day = smoothstep(-0.4, 0.8, dot(world, uLight));
          float angle = acos(clamp(dot(world, uEmit), -1.0, 1.0));
          float source = exp(-angle * angle * 7.0);
          float blink = smoothstep(0.985, 1.0, sin(uTime * 0.45 + phase * 6.2832));

          float wanted = uScale * size * (0.8 + 0.6 * source + blink) / -mv.z;
          float shown = max(wanted, 1.8 * uPx);
          float glow = 0.1 + 0.42 * day + source * (0.3 + 0.4 * uLit) + 0.8 * blink;
          vAlpha = uIntro * smoothstep(0.0, 0.3, facing) * glow * wanted / shown;
          vWarm = clamp(0.35 * phase + blink + source, 0.0, 1.0);
          gl_PointSize = shown;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uCold;
        uniform vec3 uWarm;
        varying float vAlpha;
        varying float vWarm;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(mix(uCold, uWarm, vWarm), vAlpha * smoothstep(0.5, 0.05, d));
        }`,
    });
    globe.add(new THREE.Points(dotsGeometry, dotsMaterial));

    // Air: brightest right on the horizon, thinning out above it, on the lit side.
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 1.2, 128, 96),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: AMBER }, uLight: light, uIntro: intro, uRadius: { value: RADIUS } },
        vertexShader: /* glsl */ `
          varying vec3 vPosition;
          varying vec3 vCenter;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vPosition = mv.xyz;
            vCenter = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform vec3 uLight;
          uniform float uIntro;
          uniform float uRadius;
          varying vec3 vPosition;
          varying vec3 vCenter;
          void main() {
            // How high above the ground the line of sight passes: 0 on the horizon, 1 at the top of the air.
            vec3 ray = normalize(vPosition);
            vec3 off = ray * dot(vCenter, ray) - vCenter;
            float reach = max(length(off), 1e-4);
            float height = max(reach - uRadius, 0.0) / (uRadius * 0.2);
            float glow = (0.34 * exp(-height * 38.0) + 0.06 * exp(-height * 5.0)) * smoothstep(1.0, 0.6, height);
            vec3 sun = normalize((viewMatrix * vec4(uLight, 0.0)).xyz);
            float day = smoothstep(-0.3, 0.8, dot(off / reach, sun));
            gl_FragColor = vec4(uColor, uIntro * glow * (0.04 + day));
          }`,
      }),
    );
    globe.add(sky);

    // A few far points, for depth.
    const STARS = 160;
    const far = new Float32Array(STARS * 3);
    const twinkle = new Float32Array(STARS);
    for (let i = 0; i < STARS; i++) {
      far[i * 3] = (random() - 0.5) * 26;
      far[i * 3 + 1] = (random() - 0.5) * 18;
      far[i * 3 + 2] = -4 - random() * 8;
      twinkle[i] = random();
    }
    const starsGeometry = new THREE.BufferGeometry();
    starsGeometry.setAttribute("position", new THREE.BufferAttribute(far, 3));
    starsGeometry.setAttribute("phase", new THREE.BufferAttribute(twinkle, 1));
    const starsMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: time, uIntro: intro, uScale: { value: 1 }, uColor: { value: IVORY } },
      vertexShader: /* glsl */ `
        attribute float phase;
        uniform float uTime;
        uniform float uScale;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vAlpha = 0.06 + 0.2 * phase * (0.5 + 0.5 * sin(uTime * (0.3 + phase) + phase * 40.0));
          gl_PointSize = uScale * (0.8 + phase) / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uIntro;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(uColor, uIntro * vAlpha * smoothstep(0.5, 0.0, d));
        }`,
    });
    scene.add(new THREE.Points(starsGeometry, starsMaterial));

    // Threads and the line they become. Rebuilt whenever the anchor moves.
    const strandMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: time,
        uLit: lit,
        uIntro: intro,
        uViewport: viewport,
        uPx: px,
        uCold: { value: IVORY },
        uWarm: { value: AMBER },
      },
      vertexShader: /* glsl */ `
        attribute vec3 flow;
        attribute float along;
        attribute float seed;
        attribute float side;
        uniform float uTime;
        uniform float uPx;
        varying float vAlong;
        varying float vSeed;
        varying float vSide;
        ${SWAY}
        ${RIBBON}
        void main() {
          vAlong = along;
          vSeed = seed;
          vSide = side;
          gl_Position = ribbon(position + sway(along, seed, uTime, 1.0), flow, side, 1.25 * uPx);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uLit;
        uniform float uIntro;
        uniform vec3 uCold;
        uniform vec3 uWarm;
        varying float vAlong;
        varying float vSeed;
        varying float vSide;
        void main() {
          float head = fract(uTime * (0.04 + 0.05 * vSeed) + vSeed * 7.0);
          float d = head - vAlong;
          float behind = step(0.0, d);
          float carrier = step(0.55, fract(vSeed * 13.0));
          float spark = exp(-max(d, 0.0) * 110.0) * behind * carrier;
          float tail = smoothstep(0.32, 0.0, d) * behind;
          float reached = smoothstep(uLit + 0.03, uLit - 0.03, vAlong) * step(0.001, uLit);
          float drawn = smoothstep(uIntro * 1.15, uIntro * 1.15 - 0.12, vAlong);
          float rise = smoothstep(0.0, 0.1, vAlong);
          float gather = smoothstep(0.12, 0.85, vAlong);
          float soft = smoothstep(1.0, 0.0, abs(vSide));
          float a = 0.03 + 0.04 * gather + 1.1 * spark + 0.3 * tail * (0.25 + 0.75 * gather) + 0.1 * reached;
          gl_FragColor = vec4(mix(uCold, uWarm, max(gather, spark)), rise * drawn * soft * a);
        }`,
    });
    const strands = new THREE.Mesh(new THREE.BufferGeometry(), strandMaterial);
    strands.frustumCulled = false;
    scene.add(strands);

    const coreMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: time, uLit: lit, uIntro: intro, uViewport: viewport, uPx: px, uColor: { value: AMBER } },
      vertexShader: /* glsl */ `
        attribute vec3 flow;
        attribute float along;
        attribute float side;
        uniform float uTime;
        uniform float uPx;
        varying float vAlong;
        varying float vSide;
        ${SWAY}
        ${RIBBON}
        void main() {
          vAlong = along;
          vSide = side;
          gl_Position = ribbon(position + sway(along, 0.0, uTime, 0.0), flow, side, 2.6 * uPx);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uLit;
        uniform float uIntro;
        uniform vec3 uColor;
        varying float vAlong;
        varying float vSide;
        void main() {
          float d = fract(uTime * 0.1) - vAlong;
          float comet = (exp(-max(d, 0.0) * 60.0) + 0.5 * smoothstep(0.22, 0.0, d)) * step(0.0, d);
          float body = smoothstep(0.05, 0.6, vAlong);
          float drawn = smoothstep(uIntro * 1.15, uIntro * 1.15 - 0.12, vAlong);
          float soft = smoothstep(1.0, 0.0, abs(vSide));
          gl_FragColor = vec4(uColor, drawn * body * soft * soft * (0.16 + 0.55 * comet + 0.3 * uLit));
        }`,
    });
    const core = new THREE.Mesh(new THREE.BufferGeometry(), coreMaterial);
    core.frustumCulled = false;
    scene.add(core);

    const haloMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: time, uLit: lit, uIntro: intro, uColor: { value: AMBER } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uLit;
        uniform float uIntro;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float r = length(vUv) * 2.0;
          float beat = 0.75 + 0.25 * sin(uTime * 1.6);
          float arrived = smoothstep(0.8, 1.0, uIntro);
          gl_FragColor = vec4(uColor, arrived * exp(-r * r * 7.0) * (0.15 * beat + 0.4 * uLit));
        }`,
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), haloMaterial);
    scene.add(halo);

    // Bottom right of the paragraph beside the form, in scene units.
    let corner: { x: number; y: number } | null = null;

    function weave(end: THREE.Vector3, beside: boolean) {
      // Beside the form the threads leave towards it; under the form they leave from higher up, where they show.
      const towards = end.clone().sub(center).normalize();
      if (!beside) towards.lerp(new THREE.Vector3(0, 0.95, 0.3), 0.4).normalize();
      emit.value.copy(towards);
      light.value.copy(towards).add(new THREE.Vector3(0, 0, 0.35)).normalize();

      const leave = center.clone().addScaledVector(towards, RADIUS + 0.35);
      const span = end.clone().sub(leave);
      // The line comes into the form from the side, but never from further out than the gap next to the text.
      const room = beside && corner ? Math.min(1.35, Math.max(0.45, end.x - corner.x - 0.2)) : 1.35;
      const bend = beside
        ? [new THREE.Vector3(0.2, -0.45, 0.5), new THREE.Vector3(0.25, -0.5, 0.15), new THREE.Vector3(-room, -0.62, 0)]
        : [new THREE.Vector3(0, 0.1, 0.3), new THREE.Vector3(0, 0.16, 0.3), new THREE.Vector3(0, 0.22, 0.1)];
      const way = [
        leave.clone().addScaledVector(span, 0.3).add(bend[0]),
        leave.clone().addScaledVector(span, 0.6).add(bend[1]),
      ];
      if (beside && corner) for (const p of way) if (p.x < corner.x + 0.25) p.y = Math.min(p.y, corner.y - 0.3);
      const main = new THREE.CatmullRomCurve3([leave, ...way, end.clone().add(bend[2]), end], false, "centripetal");

      // Roots sit on a sunflower pattern around the source and keep their place in the bundle, so threads never cross.
      const noise = rng(11);
      const u = new THREE.Vector3().crossVectors(towards, new THREE.Vector3(0, 0, 1)).normalize();
      const w = new THREE.Vector3().crossVectors(towards, u);
      const paths: THREE.Vector3[][] = [];
      const seeds: number[] = [];
      for (let s = 0; s < STRANDS; s++) {
        const ring = Math.sqrt((s + 0.5) / STRANDS);
        const a = s * GOLDEN + (noise() - 0.5) * 0.5;
        const off = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
        const cone = (beside ? 0.46 : 0.3) * ring * (0.9 + 0.2 * noise());
        const dir = towards.clone().multiplyScalar(Math.cos(cone)).addScaledVector(off, Math.sin(cone));
        const root = center.clone().addScaledVector(dir, RADIUS);
        const spread = off.multiplyScalar(ring);
        paths.push(
          new THREE.CatmullRomCurve3(
            [
              root,
              root.clone().addScaledVector(dir, 0.55).lerp(leave, 0.35),
              main.getPoint(0.3).addScaledVector(spread, 0.42),
              main.getPoint(0.55).addScaledVector(spread, 0.14),
              main.getPoint(0.8).addScaledVector(spread, 0.035),
              end,
            ],
            false,
            "centripetal",
          ).getSpacedPoints(SAMPLES - 1),
        );
        seeds.push(noise());
      }
      strands.geometry.dispose();
      strands.geometry = ribbon(paths, seeds);
      core.geometry.dispose();
      core.geometry = ribbon([main.getSpacedPoints(220)], [0]);
      halo.position.copy(end);
    }

    const resize = () => {
      const box = section.getBoundingClientRect();
      const w = Math.max(box.width, 1);
      const h = Math.max(box.height, 1);
      const drawn = Math.round(h * (1 + BELOW));
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, drawn, false);
      composer.setPixelRatio(ratio);
      composer.setSize(w, drawn);
      bloom.resolution.set((w * ratio) / 2, (drawn * ratio) / 2);
      viewport.value.set(w * ratio, drawn * ratio);
      px.value = ratio;
      camera.aspect = w / h;
      camera.position.z = camera.aspect < 1 ? 10 / Math.max(camera.aspect, 0.5) : 10;
      camera.setViewOffset(w, h, 0, 0, w, drawn);
      dotsMaterial.uniforms.uScale.value = ratio * h * 0.03;
      starsMaterial.uniforms.uScale.value = ratio * h * 0.03;

      // Where the line must land: the near edge of the anchor.
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      const halfW = halfH * camera.aspect;
      const a = anchor.current?.getBoundingClientRect();
      const beside = !a || a.left - box.left > w * 0.3;
      let x = 0.25;
      let y = 0;
      if (a) {
        x = (((beside ? a.left : a.left + a.width / 2) - box.left) / w) * 2 - 1;
        y = 1 - (((beside ? a.top + a.height / 2 : a.top) - box.top) / h) * 2;
      }
      const end = new THREE.Vector3(x * halfW, y * halfH, 0);
      if (beside) {
        center.set(-halfW + 0.27, -halfH - 2.89, -0.6);
        // On short or narrow windows the paragraph comes down over the globe: lower the globe until it
        // clears it, and remember the paragraph's corner so that the line goes round it too.
        const text = anchor.current?.previousElementSibling?.lastElementChild?.getBoundingClientRect();
        if (text) {
          const across = (px: number) => (((px - box.left) / w) * 2 - 1) * halfW;
          corner = { x: across(text.right), y: (1 - ((text.bottom - box.top) / h) * 2) * halfH };
          const nearest = Math.min(Math.max(center.x, across(text.left)), corner.x);
          const rise = Math.sqrt(Math.max(RADIUS * RADIUS - (nearest - center.x) ** 2, 0));
          center.y = Math.min(center.y, corner.y - 0.3 - rise);
        }
      } else {
        const above = anchor.current?.previousElementSibling?.getBoundingClientRect().bottom;
        const lift = a && above !== undefined ? Math.max(24, (a.top - above) * LIFT) : 72;
        center.set(end.x, end.y + (lift * 2 * halfH) / h - RADIUS, -0.6);
        // The form stands in front of the globe: bring the landing point out of it, along the line of sight.
        const ray = end.clone().sub(camera.position);
        const from = camera.position.clone().sub(center);
        const qa = ray.dot(ray);
        const qb = 2 * from.dot(ray);
        const disc = qb * qb - 4 * qa * (from.dot(from) - (RADIUS + 0.8) ** 2);
        const t = disc > 0 ? (-qb - Math.sqrt(disc)) / (2 * qa) : 1;
        if (t > 0 && t < 1) end.copy(camera.position).addScaledVector(ray, t);
      }
      globe.position.copy(center);
      weave(end, beside);
    };
    resize();

    const pointer = { x: 0, y: 0 };
    const onPointer = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    // Draw only while the tab is visible, and give up resolution before giving up frames.
    const born = performance.now();
    let frame = 0;
    let last = 0;
    let spin = 0;
    let tilt = 0;
    let slow = 0;
    let counted = 0;
    let timed = 0;
    let quickest = Infinity;
    const gl = renderer.getContext();
    const pixel = new Uint8Array(4);
    let seen = true;

    const render = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.25) : 0.016;
      last = now;
      time.value += dt;
      dither.uniforms.uTime.value = time.value;
      intro.value = still ? 1 : Math.min(1, (now - born) / 2600);
      lit.value += (target.current - lit.value) * Math.min(1, dt * 2.5);
      spin += (pointer.x * 0.12 - spin) * 0.03;
      tilt += (pointer.y * 0.08 - tilt) * 0.03;
      globe.rotation.y = time.value * 0.025 + spin;
      globe.rotation.x = tilt;
      if (still || timed > TIMED_FRAMES) composer.render();
      else {
        // Some browsers hide that they have no graphics card: time a few whole frames, past the first ones.
        const start = performance.now();
        composer.render();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        if (++timed > 2) quickest = Math.min(quickest, performance.now() - start);
        if (timed === TIMED_FRAMES && quickest > SLOW_FRAME_MS) {
          still = ratio === 1;
          ratio = 1;
          timed = 0;
          quickest = Infinity;
          resize();
          if (still) return play();
        }
      }

      if (dt > 0.024) slow++;
      if (++counted === 90) {
        if (slow > 45 && ratio > 1) {
          ratio = Math.max(1, ratio - 0.25);
          resize();
        }
        slow = counted = 0;
      }
      if (!still) frame = requestAnimationFrame(render);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (!document.hidden && seen) frame = requestAnimationFrame(render);
    };
    // Scrolled out of view, it costs nothing.
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      play();
    });
    sight.observe(el);
    document.addEventListener("visibilitychange", play);
    // The first frame is drawn at once, so the canvas is never blank.
    render(performance.now());
    play();
    // A new size clears the canvas, which only an animation draws again by itself.
    const observer = new ResizeObserver(() => {
      resize();
      if (still) play();
    });
    observer.observe(section);
    if (anchor.current) observer.observe(anchor.current);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      sight.disconnect();
      document.removeEventListener("visibilitychange", play);
      window.removeEventListener("pointermove", onPointer);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        (mesh.material as THREE.Material | undefined)?.dispose();
      });
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [anchor]);

  return (
    <div
      ref={mount}
      aria-hidden
      className="scene pointer-events-none absolute inset-x-0 top-0 [&>canvas]:h-full [&>canvas]:w-full"
      style={{ height: `${(1 + BELOW) * 100}%` }}
    />
  );
}
