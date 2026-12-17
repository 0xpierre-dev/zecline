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

const CENTER = new THREE.Vector3(-5.5, -5.95, -0.6);
const RADIUS = 4.7;
const STRANDS = 84;
const SAMPLES = 110;

/** Deterministic noise, so the picture is the same on every load. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Shared by the threads and the line, so they move as one bundle.
const SWAY = /* glsl */ `
  vec3 sway(float along, float seed, float t, float own) {
    float envelope = sin(3.14159 * along);
    vec3 shared = vec3(0.0, sin(along * 4.0 - t * 0.45), cos(along * 3.0 + t * 0.35)) * 0.07;
    vec3 mine = vec3(
      sin(along * 9.0 + t * 0.7 + seed * 40.0),
      cos(along * 7.0 - t * 0.6 + seed * 23.0),
      sin(along * 8.0 + t * 0.5 + seed * 11.0)
    ) * 0.06 * (1.0 - along) * own;
    return (shared + mine) * envelope;
  }`;

/**
 * The shielded pool as a globe of identical points, seen as a horizon in the
 * corner. Threads leave its lit side, gather into one line and land on the
 * element behind `anchor`. `progress` (0 to 1) lights the line up.
 */
export function Scene({ progress, anchor }: { progress: number; anchor: RefObject<HTMLElement | null> }) {
  const mount = useRef<HTMLDivElement>(null);
  const target = useRef(progress);

  useEffect(() => {
    target.current = progress;
  }, [progress]);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 1023px)").matches;
    const maxRatio = Math.min(window.devicePixelRatio, small ? 1.5 : 1.75);
    let ratio = maxRatio;

    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(ratio);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = NIGHT;
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    camera.position.set(0, 0, 10);

    const composer = new EffectComposer(
      renderer,
      new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 0 : 4 }),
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

    const time = { value: 0 };
    const lit = { value: 0 };
    const intro = { value: still ? 1 : 0 };
    const emit = { value: new THREE.Vector3(0.6, 0.8, 0) };

    const globe = new THREE.Group();
    globe.position.copy(CENTER);
    globe.rotation.z = 0.32;
    scene.add(globe);

    // Globe: an even lattice, every point alike, lit from where the threads leave.
    const DOTS = small ? 8000 : 15000;
    const lattice = new Float32Array(DOTS * 3);
    const phase = new Float32Array(DOTS);
    const random = rng(7);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < DOTS; i++) {
      const y = 1 - (2 * (i + 0.5)) / DOTS;
      const r = Math.sqrt(1 - y * y);
      lattice[i * 3] = Math.cos(golden * i) * r * RADIUS;
      lattice[i * 3 + 1] = y * RADIUS;
      lattice[i * 3 + 2] = Math.sin(golden * i) * r * RADIUS;
      phase[i] = random();
    }
    const dotsGeometry = new THREE.BufferGeometry();
    dotsGeometry.setAttribute("position", new THREE.BufferAttribute(lattice, 3));
    dotsGeometry.setAttribute("phase", new THREE.BufferAttribute(phase, 1));
    const dotsMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: time,
        uIntro: intro,
        uLit: lit,
        uEmit: emit,
        uScale: { value: 1 },
        uCold: { value: IVORY },
        uWarm: { value: AMBER },
      },
      vertexShader: /* glsl */ `
        attribute float phase;
        uniform float uTime;
        uniform float uIntro;
        uniform float uLit;
        uniform float uScale;
        uniform vec3 uEmit;
        varying float vAlpha;
        varying float vWarm;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vec3 n = normalize(normalMatrix * normalize(position));
          float facing = dot(n, normalize(-mv.xyz));
          float front = smoothstep(-0.05, 0.5, facing);
          float limb = pow(clamp(1.0 - abs(facing), 0.0, 1.0), 4.0);

          vec3 world = normalize(mat3(modelMatrix) * position);
          float toward = dot(world, uEmit);
          float day = smoothstep(-0.45, 0.85, toward);
          float angle = acos(clamp(toward, -1.0, 1.0));
          float source = exp(-angle * angle * 7.0);
          float ripple = 0.5 + 0.5 * sin(angle * 30.0 - uTime * 1.3);
          float ring = exp(-angle * 2.2) * smoothstep(0.75, 1.0, ripple);

          float swell = 0.5 + 0.5 * sin(position.x * 0.9 - position.y * 0.6 + uTime * 0.3);
          float blink = smoothstep(0.988, 1.0, sin(uTime * 0.45 + phase * 6.2832));

          float base = (0.035 + 0.3 * day) * (0.55 + 0.45 * swell);
          vAlpha = uIntro * front * (base + 0.35 * limb * day + source * (0.35 + 0.4 * uLit) + 0.25 * ring + 0.7 * blink);
          vWarm = clamp(blink + source * 1.2 + 0.6 * ring, 0.0, 1.0);
          gl_PointSize = uScale * (0.7 + 0.5 * front + 0.5 * source + blink) / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uCold;
        uniform vec3 uWarm;
        varying float vAlpha;
        varying float vWarm;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(mix(uCold, uWarm, vWarm), vAlpha * smoothstep(0.5, 0.1, d));
        }`,
    });
    globe.add(new THREE.Points(dotsGeometry, dotsMaterial));

    // Dawn: a bright edge on the horizon and a soft sky above it, both on the lit side.
    const airVertex = /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec3 vWorld;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        vWorld = normalize(mat3(modelMatrix) * position);
        gl_Position = projectionMatrix * mv;
      }`;
    const edge = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 1.008, 128, 96),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: AMBER }, uEmit: emit, uIntro: intro },
        vertexShader: airVertex,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform vec3 uEmit;
          uniform float uIntro;
          varying vec3 vNormal;
          varying vec3 vView;
          varying vec3 vWorld;
          void main() {
            float f = pow(clamp(1.0 - dot(vNormal, vView), 0.0, 1.0), 6.0);
            float day = smoothstep(-0.3, 0.9, dot(vWorld, uEmit));
            gl_FragColor = vec4(uColor, uIntro * f * (0.04 + 0.34 * day));
          }`,
      }),
    );
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 1.2, 96, 64),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: AMBER }, uEmit: emit, uIntro: intro },
        vertexShader: airVertex,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform vec3 uEmit;
          uniform float uIntro;
          varying vec3 vNormal;
          varying vec3 vView;
          varying vec3 vWorld;
          void main() {
            // 0 at the sky's own edge, about 0.55 where it meets the globe.
            float depth = clamp(-dot(vNormal, vView), 0.0, 1.0);
            float glow = pow(clamp(depth / 0.55, 0.0, 1.0), 3.5) * smoothstep(0.72, 0.55, depth);
            float day = smoothstep(-0.2, 0.9, dot(vWorld, uEmit));
            gl_FragColor = vec4(uColor, uIntro * glow * (0.012 + 0.075 * day));
          }`,
      }),
    );
    globe.add(edge, sky);

    // One hairline orbit, with a mote going round.
    const orbit = new THREE.Group();
    orbit.position.copy(CENTER);
    orbit.rotation.set(1.15, 0.2, -0.5);
    const turns = 256;
    const circle = new Float32Array((turns + 1) * 3);
    const turn = new Float32Array(turns + 1);
    for (let i = 0; i <= turns; i++) {
      const a = (i / turns) * Math.PI * 2;
      circle[i * 3] = Math.cos(a) * RADIUS * 1.34;
      circle[i * 3 + 2] = Math.sin(a) * RADIUS * 1.34;
      turn[i] = i / turns;
    }
    const orbitGeometry = new THREE.BufferGeometry();
    orbitGeometry.setAttribute("position", new THREE.BufferAttribute(circle, 3));
    orbitGeometry.setAttribute("turn", new THREE.BufferAttribute(turn, 1));
    orbit.add(
      new THREE.Line(
        orbitGeometry,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: { uTime: time, uIntro: intro, uCold: { value: IVORY }, uWarm: { value: AMBER } },
          vertexShader: /* glsl */ `
            attribute float turn;
            varying float vTurn;
            void main() { vTurn = turn; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: /* glsl */ `
            uniform float uTime;
            uniform float uIntro;
            uniform vec3 uCold;
            uniform vec3 uWarm;
            varying float vTurn;
            void main() {
              float d = fract(uTime * 0.012 - vTurn);
              float mote = exp(-d * 260.0) + 0.35 * smoothstep(0.12, 0.0, d);
              gl_FragColor = vec4(mix(uCold, uWarm, mote), uIntro * (0.07 + 0.9 * mote));
            }`,
        }),
      ),
    );
    scene.add(orbit);

    // A few far points, for depth.
    const STARS = 160;
    const far = new Float32Array(STARS * 3);
    const twinkle = new Float32Array(STARS);
    for (let i = 0; i < STARS; i++) {
      far[i * 3] = (random() - 0.5) * 26;
      far[i * 3 + 1] = (random() - 0.5) * 12;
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
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: time, uLit: lit, uIntro: intro, uCold: { value: IVORY }, uWarm: { value: AMBER } },
      vertexShader: /* glsl */ `
        attribute float along;
        attribute float seed;
        uniform float uTime;
        varying float vAlong;
        varying float vSeed;
        ${SWAY}
        void main() {
          vAlong = along;
          vSeed = seed;
          vec3 p = position + sway(along, seed, uTime, 1.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uLit;
        uniform float uIntro;
        uniform vec3 uCold;
        uniform vec3 uWarm;
        varying float vAlong;
        varying float vSeed;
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
          float a = 0.022 + 0.035 * gather + 1.1 * spark + 0.3 * tail * (0.25 + 0.75 * gather) + 0.1 * reached;
          gl_FragColor = vec4(mix(uCold, uWarm, max(gather, spark)), rise * drawn * a);
        }`,
    });
    const strands = new THREE.LineSegments(new THREE.BufferGeometry(), strandMaterial);
    scene.add(strands);

    const coreMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: time, uLit: lit, uIntro: intro, uColor: { value: AMBER } },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying float vAlong;
        ${SWAY}
        void main() {
          vAlong = uv.x;
          vec3 p = position + sway(uv.x, 0.0, uTime, 0.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uLit;
        uniform float uIntro;
        uniform vec3 uColor;
        varying float vAlong;
        void main() {
          float d = fract(uTime * 0.1) - vAlong;
          float comet = (exp(-max(d, 0.0) * 60.0) + 0.5 * smoothstep(0.22, 0.0, d)) * step(0.0, d);
          float body = smoothstep(0.05, 0.6, vAlong);
          float drawn = smoothstep(uIntro * 1.15, uIntro * 1.15 - 0.12, vAlong);
          gl_FragColor = vec4(uColor, drawn * body * (0.14 + 0.5 * comet + 0.26 * uLit));
        }`,
    });
    const core = new THREE.Mesh(new THREE.BufferGeometry(), coreMaterial);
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

    function weave(end: THREE.Vector3) {
      const towards = end.clone().sub(CENTER).normalize();
      emit.value.copy(towards);
      const leave = CENTER.clone().addScaledVector(towards, RADIUS + 0.35);
      const span = end.clone().sub(leave);
      const main = new THREE.CatmullRomCurve3(
        [
          leave,
          leave.clone().addScaledVector(span, 0.3).add(new THREE.Vector3(0.2, -0.45, 0.5)),
          leave.clone().addScaledVector(span, 0.6).add(new THREE.Vector3(0.25, -0.5, 0.15)),
          end.clone().add(new THREE.Vector3(-1.35, -0.62, 0)),
          end,
        ],
        false,
        "centripetal",
      );

      const noise = rng(11);
      const jitter = () => new THREE.Vector3(noise() - 0.5, noise() - 0.5, noise() - 0.5);
      const position = new Float32Array(STRANDS * (SAMPLES - 1) * 6);
      const along = new Float32Array(STRANDS * (SAMPLES - 1) * 2);
      const seed = new Float32Array(STRANDS * (SAMPLES - 1) * 2);
      let v = 0;
      for (let s = 0; s < STRANDS; s++) {
        const dir = towards.clone().addScaledVector(jitter(), 0.8).normalize();
        const root = CENTER.clone().addScaledVector(dir, RADIUS);
        const spread = jitter().multiplyScalar(0.9);
        const path = new THREE.CatmullRomCurve3(
          [
            root,
            root.clone().addScaledVector(dir, 0.55).lerp(leave, 0.35),
            main.getPoint(0.3).addScaledVector(spread, 0.4),
            main.getPoint(0.55).addScaledVector(spread, 0.13),
            main.getPoint(0.8).addScaledVector(spread, 0.03),
            end,
          ],
          false,
          "centripetal",
        ).getSpacedPoints(SAMPLES - 1);
        const id = noise();
        for (let i = 0; i < SAMPLES - 1; i++) {
          path[i].toArray(position, v * 3);
          path[i + 1].toArray(position, v * 3 + 3);
          along[v] = i / (SAMPLES - 1);
          along[v + 1] = (i + 1) / (SAMPLES - 1);
          seed[v] = seed[v + 1] = id;
          v += 2;
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
      geometry.setAttribute("along", new THREE.BufferAttribute(along, 1));
      geometry.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
      strands.geometry.dispose();
      strands.geometry = geometry;

      core.geometry.dispose();
      core.geometry = new THREE.TubeGeometry(main, 200, 0.011, 6, false);
      halo.position.copy(end);
    }

    const resize = () => {
      const box = el.getBoundingClientRect();
      const w = Math.max(box.width, 1);
      const h = Math.max(box.height, 1);
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(ratio);
      composer.setSize(w, h);
      bloom.resolution.set((w * ratio) / 2, (h * ratio) / 2);
      camera.aspect = w / h;
      camera.position.z = camera.aspect < 1 ? 10 / Math.max(camera.aspect, 0.5) : 10;
      camera.updateProjectionMatrix();
      dotsMaterial.uniforms.uScale.value = ratio * h * 0.03;
      starsMaterial.uniforms.uScale.value = ratio * h * 0.03;

      // Where the line must land: the near edge of the anchor.
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      const halfW = halfH * camera.aspect;
      const a = anchor.current?.getBoundingClientRect();
      let x = 0.25;
      let y = 0;
      if (a) {
        const beside = a.left - box.left > w * 0.3;
        x = (((beside ? a.left : a.left + a.width / 2) - box.left) / w) * 2 - 1;
        y = 1 - (((beside ? a.top + a.height / 2 : a.top) - box.top) / h) * 2;
      }
      weave(new THREE.Vector3(x * halfW, y * halfH, 0));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    if (anchor.current) observer.observe(anchor.current);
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

    const render = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.25) : 0.016;
      last = now;
      time.value += dt;
      dither.uniforms.uTime.value = time.value;
      if (!still) intro.value = Math.min(1, (now - born) / 2600);
      lit.value += (target.current - lit.value) * Math.min(1, dt * 2.5);
      spin += (pointer.x * 0.12 - spin) * 0.03;
      tilt += (pointer.y * 0.08 - tilt) * 0.03;
      globe.rotation.y = time.value * 0.025 + spin;
      globe.rotation.x = tilt;
      composer.render();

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
      if (!document.hidden) frame = requestAnimationFrame(render);
    };
    document.addEventListener("visibilitychange", play);
    // The first frame is drawn at once, so the canvas is never blank.
    render(performance.now());
    play();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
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
      className="pointer-events-none absolute inset-0 max-lg:opacity-60 [&>canvas]:h-full [&>canvas]:w-full"
    />
  );
}
