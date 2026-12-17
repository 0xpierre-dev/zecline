"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

const AMBER = new THREE.Color("#f0b340");
const IVORY = new THREE.Color("#efe9df");

/**
 * A crowd of indistinct points on the left, one bright thread leaving it for
 * the right. `progress` (0 to 1) lights the thread up as an order advances.
 */
export function Scene({ progress }: { progress: number }) {
  const mount = useRef<HTMLDivElement>(null);
  const target = useRef(progress);

  useEffect(() => {
    target.current = progress;
  }, [progress]);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 0, 10);

    // The pool: denser toward the centre, so no point stands out.
    const count = 3200;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 2.3 * Math.pow(Math.random(), 0.6);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.82;
      positions[i * 3 + 2] = r * Math.cos(phi);
      seeds[i] = Math.random();
    }
    const poolGeometry = new THREE.BufferGeometry();
    poolGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    poolGeometry.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));
    const poolMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uColor: { value: IVORY }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float seed;
        uniform float uTime;
        uniform float uScale;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * 0.4 + seed * 40.0) * 0.05;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uScale * (1.2 + seed * 2.2) / -mv.z;
          vAlpha = 0.18 + 0.5 * seed * (0.6 + 0.4 * sin(uTime * 0.7 + seed * 90.0));
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(uColor, vAlpha * smoothstep(0.5, 0.0, d));
        }`,
    });
    const pool = new THREE.Points(poolGeometry, poolMaterial);
    pool.position.set(-4.7, -2.1, 0);
    scene.add(pool);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.7, -2.1, 0),
      new THREE.Vector3(-2.6, -2.3, 0.9),
      new THREE.Vector3(-0.7, -1.7, 0.3),
      new THREE.Vector3(0.9, -0.5, -0.5),
      new THREE.Vector3(1.75, 0.2, 0),
    ]);
    const threadMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uProgress: { value: 0 }, uColor: { value: AMBER } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uProgress;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float head = fract(uTime * 0.09);
          float d = head - vUv.x;
          float pulse = smoothstep(0.22, 0.0, d) * step(0.0, d);
          float lit = smoothstep(uProgress + 0.02, uProgress - 0.02, vUv.x);
          float fadeIn = smoothstep(0.0, 0.12, vUv.x);
          float a = (0.3 + 0.7 * pulse + 0.5 * lit) * fadeIn;
          gl_FragColor = vec4(uColor, a);
        }`,
    });
    const thread = new THREE.Mesh(new THREE.TubeGeometry(curve, 260, 0.013, 6, false), threadMaterial);
    scene.add(thread);

    const end = curve.getPoint(1);
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 24, 24),
      new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.9 }),
    );
    node.position.copy(end);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.168, 64),
      new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
    );
    ring.position.copy(end);
    scene.add(node, ring);

    const pointer = { x: 0, y: 0 };
    const onPointer = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Keep the whole thread in view on narrow screens.
      camera.position.z = camera.aspect < 1 ? 10 / Math.max(camera.aspect, 0.45) : 10;
      camera.updateProjectionMatrix();
      poolMaterial.uniforms.uScale.value = h * renderer.getPixelRatio() * 0.022;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();

    const clock = new THREE.Clock();
    let frame = 0;
    let shown = target.current;
    const render = () => {
      const t = clock.getElapsedTime();
      shown += (target.current - shown) * 0.04;
      poolMaterial.uniforms.uTime.value = t;
      threadMaterial.uniforms.uTime.value = t;
      threadMaterial.uniforms.uProgress.value = shown;
      pool.rotation.y = t * 0.05;
      pool.rotation.x = Math.sin(t * 0.1) * 0.1;
      const beat = 1 + 0.25 * Math.sin(t * 2) + shown * 0.6;
      ring.scale.setScalar(beat);
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.5 * shown;
      camera.position.x += (pointer.x * 0.35 - camera.position.x) * 0.03;
      camera.position.y += (-pointer.y * 0.25 - camera.position.y) * 0.03;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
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
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={mount} aria-hidden className="pointer-events-none absolute inset-0 max-lg:opacity-50 [&>canvas]:h-full [&>canvas]:w-full" />;
}
