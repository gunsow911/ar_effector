import * as THREE from "three";
import type { ParticleSystemHandle } from "@/lib/ar/types";

const vertexShader = `
  attribute float aSize;
  attribute float aLife;
  attribute vec3 aVelocity;
  attribute float aDelay;

  uniform float uTime;
  uniform float uActive;

  varying float vAlpha;
  varying float vLife;

  void main() {
    float t = max(0.0, uTime - aDelay);
    float cycle = mod(t, 3.0); // 3秒ループ

    vec3 pos = position + aVelocity * cycle;
    pos.y -= 0.5 * cycle * cycle * 0.3; // 重力

    float fade = 1.0 - cycle / 3.0;
    vAlpha = fade * uActive;
    vLife = aLife;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * (200.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const fragmentShader = `
  uniform vec3 uColor;
  varying float vAlpha;
  varying float vLife;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    float circle = 1.0 - smoothstep(0.3, 0.5, dist);
    // 色にバリエーションを加える
    vec3 color = uColor * (0.7 + 0.3 * vLife);
    gl_FragColor = vec4(color, circle * vAlpha);
  }
`;

export function createParticleSystem(
  color: THREE.ColorRepresentation,
  count: number = 200
): ParticleSystemHandle {
  const geometry = new THREE.BufferGeometry();

  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const lives = new Float32Array(count);
  const velocities = new Float32Array(count * 3);
  const delays = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    // 原点付近にランダム配置
    positions[i * 3] = (Math.random() - 0.5) * 0.3;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 0.3;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 0.1;

    sizes[i] = 3 + Math.random() * 6;
    lives[i] = Math.random();
    delays[i] = Math.random() * 3.0; // 時間差で開始

    // 放射状の速度
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.05 + Math.random() * 0.15;
    velocities[i * 3] = Math.cos(angle) * speed;
    velocities[i * 3 + 1] = 0.05 + Math.random() * 0.15; // 上方向バイアス
    velocities[i * 3 + 2] = (Math.random() - 0.5) * speed * 0.3;
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aLife", new THREE.BufferAttribute(lives, 1));
  geometry.setAttribute("aVelocity", new THREE.BufferAttribute(velocities, 3));
  geometry.setAttribute("aDelay", new THREE.BufferAttribute(delays, 1));

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uActive: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Points(geometry, material);

  let active = false;

  return {
    mesh,
    update(delta: number) {
      material.uniforms.uTime.value += delta;
    },
    setActive(value: boolean) {
      active = value;
      material.uniforms.uActive.value = active ? 1.0 : 0.0;
    },
  };
}
