"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type Orb = {
  mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  velocity: THREE.Vector3;
  target: THREE.Vector3;
  radius: number;
  phase: number;
  drift: number;
};

const vertexShader = `
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const fragmentShader = `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uOpacity;

  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.25);
    float highlight = pow(max(dot(reflect(-viewDir, normal), normalize(vec3(-0.35, 0.7, 1.0))), 0.0), 18.0);
    float pulse = 0.88 + 0.12 * sin(uTime * 1.15);

    vec3 color = uColor * (0.18 + fresnel * 1.85 + highlight * 1.6) * pulse;
    float alpha = (0.12 + fresnel * 0.58 + highlight * 0.25) * uOpacity;

    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const palette = [
  new THREE.Color("#00eaff"),
  new THREE.Color("#397bff"),
  new THREE.Color("#a855f7"),
  new THREE.Color("#ff3cac"),
  new THREE.Color("#7df9ff"),
];

export function NeonOrbBackground() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.z = 18;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const geometry = new THREE.SphereGeometry(1, 32, 24);
    const orbs: Orb[] = [];
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    const bounds = {
      x: Math.max(5, (camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect) * 0.92),
      y: Math.max(3, camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.92),
    };

    for (let i = 0; i < 19; i += 1) {
      const radius = THREE.MathUtils.randFloat(0.22, 0.72);
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: palette[i % palette.length] },
          uTime: { value: Math.random() * Math.PI * 2 },
          uOpacity: { value: THREE.MathUtils.randFloat(0.48, 0.82) },
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.scale.setScalar(radius);
      mesh.position.set(
        THREE.MathUtils.randFloatSpread(bounds.x * 1.8),
        THREE.MathUtils.randFloatSpread(bounds.y * 1.8),
        THREE.MathUtils.randFloat(-3.5, 2.5),
      );
      scene.add(mesh);

      orbs.push({
        mesh,
        radius,
        velocity: new THREE.Vector3(
          THREE.MathUtils.randFloat(-0.16, 0.16),
          THREE.MathUtils.randFloat(-0.13, 0.13),
          THREE.MathUtils.randFloat(-0.035, 0.035),
        ),
        target: new THREE.Vector3(),
        phase: Math.random() * Math.PI * 2,
        drift: THREE.MathUtils.randFloat(0.12, 0.32),
      });
    }

    const clock = new THREE.Clock();
    const pointer = new THREE.Vector2(10, 10);
    const onPointerMove = (event: PointerEvent) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    };
    const onPointerLeave = () => pointer.set(10, 10);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("blur", onPointerLeave);

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      bounds.x = Math.max(5, camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * 0.92);
      bounds.y = Math.max(3, camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.92);
    };

    let frame = 0;
    let disposed = false;
    const animate = () => {
      if (disposed) return;
      frame = window.requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.04);
      const elapsed = clock.elapsedTime;

      for (const orb of orbs) {
        const { mesh, velocity, phase, drift } = orb;
        const t = elapsed * drift + phase;

        // Slowly changing destinations create independent, organic motion.
        orb.target.set(
          Math.sin(t * 0.73) * 0.11,
          Math.cos(t * 0.61) * 0.09,
          Math.sin(t * 0.47) * 0.035,
        );
        velocity.add(orb.target.clone().sub(velocity).multiplyScalar(delta * 0.16));
        mesh.position.addScaledVector(velocity, delta);

        if (mesh.position.x > bounds.x + 1) mesh.position.x = -bounds.x - 1;
        if (mesh.position.x < -bounds.x - 1) mesh.position.x = bounds.x + 1;
        if (mesh.position.y > bounds.y + 1) mesh.position.y = -bounds.y - 1;
        if (mesh.position.y < -bounds.y - 1) mesh.position.y = bounds.y + 1;

        const pointerWorldX = pointer.x * bounds.x;
        const pointerWorldY = pointer.y * bounds.y;
        const pointerDistance = Math.hypot(mesh.position.x - pointerWorldX, mesh.position.y - pointerWorldY);
        if (pointerDistance < 3.2) {
          const repel = (3.2 - pointerDistance) * delta * 0.08;
          mesh.position.x += (mesh.position.x - pointerWorldX) * repel;
          mesh.position.y += (mesh.position.y - pointerWorldY) * repel;
        }

        const material = mesh.material;
        material.uniforms.uTime.value = elapsed + phase;
        const pulse = 1 + Math.sin(elapsed * 0.7 + phase) * 0.045;
        mesh.scale.setScalar(orb.radius * pulse);
        mesh.rotation.y += delta * 0.08;
        mesh.rotation.x += delta * 0.045;
      }

      renderer.render(scene, camera);
    };

    window.addEventListener("resize", resize, { passive: true });
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("blur", onPointerLeave);
      geometry.dispose();
      for (const orb of orbs) orb.mesh.material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="neon-orb-background" />;
}
