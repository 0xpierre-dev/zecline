"use client";

import { type RefObject, useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

const NIGHT = new THREE.Color("#0c0b0a");
const AMBER = new THREE.Color("#f0b340");
const IVORY = new THREE.Color("#efe9df");

const CENTER = new THREE.Vector3(-5.5, -5.95, -0.6);
const RADIUS = 4.7;
const DOTS = 15000;
const STRANDS = 44;
const SAMPLES = 150;

/** Deterministic noise, so the picture is the same on every load. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/**
 * The shielded pool as a globe of identical points, seen as a horizon in the
 * corner. Threads leave its surface, gather into one line and reach the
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

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = NIGHT;
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    camera.position.set(0, 0, 10);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.48, 0.55, 0.14));
    composer.addPass(new OutputPass());

    const time = { value: 0 };
    const lit = { value: 0 };

    // Globe: an even lattice, every point alike.
    const globe = new THREE.Group();
    globe.position.copy(CENTER);
    globe.rotation.z = 0.32;
    scene.add(globe);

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
      uniforms: { uTime: time, uScale: { value: 1 }, uCold: { value: IVORY }, uWarm: { value: AMBER } },
      vertexShader: /* glsl */ `
        attribute float phase;
        uniform float uTime;
        uniform float uScale;
        varying float vAlpha;
        varying float vWarm;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vec3 n = normalize(normalMatrix * normalize(position));
          float facing = dot(n, normalize(-mv.xyz));
          float front = smoothstep(-0.05, 0.55, facing);
          float limb = pow(1.0 - abs(facing), 4.0);
          float swell = 0.5 + 0.5 * sin(position.x * 0.9 - position.y * 0.6 + uTime * 0.35);
          float blink = smoothstep(0.985, 1.0, sin(uTime * 0.5 + phase * 6.2832));
          vAlpha = (0.05 + 0.4 * front) * (0.45 + 0.55 * swell) + 0.5 * limb * front + 0.7 * blink * front;
          vWarm = blink;
          gl_PointSize = uScale * (0.75 + 0.55 * front + blink) / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uCold;
        uniform vec3 uWarm;
        varying float vAlpha;
        varying float vWarm;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(mix(uCold, uWarm, vWarm), vAlpha * smoothstep(0.5, 0.12, d));
        }`,
    });
    globe.add(new THREE.Points(dotsGeometry, dotsMaterial));

    // A thin rim of light along the horizon.
    const rim = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 1.012, 96, 96),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: AMBER } },
        vertexShader: /* glsl */ `
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vView = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            float f = pow(1.0 - max(dot(vNormal, vView), 0.0), 5.0);
            gl_FragColor = vec4(uColor, f * 0.22);
          }`,
      }),
    );
    globe.add(rim);

    // Threads and the line they become. Rebuilt whenever the anchor moves.
    const strandMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: time, uLit: lit, uCold: { value: IVORY }, uWarm: { value: AMBER } },
      vertexShader: /* glsl */ `
        attribute float along;
        attribute float seed;
        varying float vAlong;
        varying float vSeed;
        void main() {
          vAlong = along;
          vSeed = seed;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uLit;
        uniform vec3 uCold;
        uniform vec3 uWarm;
        varying float vAlong;
        varying float vSeed;
        void main() {
          float head = fract(uTime * (0.05 + 0.05 * vSeed) + vSeed * 7.0);
          float d = head - vAlong;
          float tail = smoothstep(0.3, 0.0, d) * step(0.0, d);
          float reached = smoothstep(uLit + 0.03, uLit - 0.03, vAlong) * step(0.001, uLit);
          float rise = smoothstep(0.0, 0.1, vAlong);
          float gather = smoothstep(0.15, 0.85, vAlong);
          float a = rise * (0.035 + 0.05 * gather + 0.55 * tail * (0.35 + 0.65 * gather) + 0.3 * reached);
          gl_FragColor = vec4(mix(uCold, uWarm, gather), a);
        }`,
    });
    const strands = new THREE.LineSegments(new THREE.BufferGeometry(), strandMaterial);
    scene.add(strands);

    const coreMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: time, uLit: lit, uColor: { value: AMBER } },
      vertexShader: /* glsl */ `
        varying float vAlong;
        void main() {
          vAlong = uv.x;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uLit;
        uniform vec3 uColor;
        varying float vAlong;
        void main() {
          float head = fract(uTime * 0.11);
          float d = head - vAlong;
          float comet = smoothstep(0.2, 0.0, d) * step(0.0, d);
          float body = smoothstep(0.0, 0.5, vAlong);
          gl_FragColor = vec4(uColor, body * (0.16 + 0.5 * comet + 0.4 * uLit));
        }`,
    });
    const core = new THREE.Mesh(new THREE.BufferGeometry(), coreMaterial);
    scene.add(core);

    const haloMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: time, uLit: lit, uColor: { value: AMBER } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv - 0.5;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uLit;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float r = length(vUv) * 2.0;
          float glow = exp(-r * r * 7.0);
          float beat = 0.75 + 0.25 * sin(uTime * 1.6);
          gl_FragColor = vec4(uColor, glow * (0.16 * beat + 0.4 * uLit));
        }`,
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), haloMaterial);
    scene.add(halo);

    function weave(end: THREE.Vector3) {
      const towards = end.clone().sub(CENTER).normalize();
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
        const dir = towards.clone().addScaledVector(jitter(), 0.85).normalize();
        const root = CENTER.clone().addScaledVector(dir, RADIUS);
        const spread = jitter().multiplyScalar(0.9);
        const path = new THREE.CatmullRomCurve3(
          [
            root,
            root.clone().addScaledVector(dir, 0.55).lerp(leave, 0.35),
            main.getPoint(0.3).addScaledVector(spread, 0.42),
            main.getPoint(0.55).addScaledVector(spread, 0.14),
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
      core.geometry = new THREE.TubeGeometry(main, 220, 0.012, 8, false);
      halo.position.copy(end);
    }

    const resize = () => {
      const box = el.getBoundingClientRect();
      const w = Math.max(box.width, 1);
      const h = Math.max(box.height, 1);
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = camera.aspect < 1 ? 10 / Math.max(camera.aspect, 0.5) : 10;
      camera.updateProjectionMatrix();
      dotsMaterial.uniforms.uScale.value = renderer.getPixelRatio() * h * 0.03;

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

    const clock = new THREE.Clock();
    let frame = 0;
    let spin = 0;
    let tilt = 0;
    const render = () => {
      const t = clock.getElapsedTime();
      time.value = t;
      lit.value += (target.current - lit.value) * 0.04;
      spin += (pointer.x * 0.12 - spin) * 0.03;
      tilt += (pointer.y * 0.08 - tilt) * 0.03;
      globe.rotation.y = t * 0.025 + spin;
      globe.rotation.x = tilt;
      composer.render();
      if (!still) frame = requestAnimationFrame(render);
    };
    render();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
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
