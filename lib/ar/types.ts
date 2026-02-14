import type * as THREE from "three";

export interface TargetConfig {
  index: number;
  name: string;
  particleColor: THREE.ColorRepresentation;
  frameColor: THREE.ColorRepresentation;
  particleCount: number;
}

export interface ParticleSystemHandle {
  mesh: THREE.Points;
  update: (delta: number) => void;
  setActive: (active: boolean) => void;
}

export interface DecorativeFrameHandle {
  mesh: THREE.Mesh;
  update: (delta: number) => void;
  setActive: (active: boolean) => void;
}
