import * as THREE from "three";
import type { DecorativeFrameHandle } from "@/lib/ar/types";

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uActive;

  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;

    // 枠の距離計算（中心からの距離ベースのフレーム）
    vec2 border = abs(uv - 0.5) * 2.0; // 0~1 に正規化
    float maxBorder = max(border.x, border.y);

    // 枠の太さ（0.85~1.0 の範囲で描画）
    float frame = smoothstep(0.75, 0.85, maxBorder) * (1.0 - smoothstep(0.95, 1.0, maxBorder));

    // コーナーの丸み
    float corner = length(max(border - vec2(0.8), 0.0));
    float cornerGlow = exp(-corner * 20.0) * 0.5;

    // パルスアニメーション
    float pulse = 0.7 + 0.3 * sin(uTime * 3.0);

    // 走る光エフェクト
    float angle = atan(uv.y - 0.5, uv.x - 0.5);
    float sweep = sin(angle * 2.0 - uTime * 4.0) * 0.5 + 0.5;

    float intensity = (frame + cornerGlow) * pulse * (0.7 + 0.3 * sweep);

    vec3 color = uColor * intensity;
    float alpha = intensity * uActive;

    gl_FragColor = vec4(color, alpha);
  }
`;

export function createDecorativeFrame(
  color: THREE.ColorRepresentation
): DecorativeFrameHandle {
  // ネームプレートのアスペクト比に合わせた平面
  const geometry = new THREE.PlaneGeometry(1.2, 0.8);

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
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = 0.01; // パーティクルの少し前に配置

  let active = false;

  return {
    mesh,
    update(delta: number) {
      material.uniforms.uTime.value += delta;
    },
    setActive(value: boolean) {
      active = value;
      // フェードイン/アウト
      material.uniforms.uActive.value = active ? 1.0 : 0.0;
    },
  };
}
