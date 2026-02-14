"use client";

import { useEffect, useRef, useState } from "react";
import { targets, MIND_FILE_PATH } from "@/lib/ar/targetConfig";
import CameraPermissionGuard from "./CameraPermissionGuard";
import type { ParticleSystemHandle, DecorativeFrameHandle } from "@/lib/ar/types";

export default function ARScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scanning, setScanning] = useState(true);
  const [detectedName, setDetectedName] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    let stopped = false;
    let mindarInstance: { stop: () => void } | null = null;

    async function startAR() {
      // Dynamic imports（SSR回避のためにuseEffect内でimport）
      const { MindARThree } = await import("mind-ar/dist/mindar-image-three.prod.js");
      const THREE = await import("three");

      if (stopped || !containerRef.current) return;

      const mindarThree = new MindARThree({
        container: containerRef.current,
        imageTargetSrc: MIND_FILE_PATH,
        maxTrack: 2,
        uiLoading: "no",
        uiScanning: "no",
        uiError: "no",
      });

      mindarInstance = mindarThree;

      const { renderer, scene, camera } = mindarThree;

      // エフェクトのハンドルを保持
      const effects: Array<{
        particle: ParticleSystemHandle;
        frame: DecorativeFrameHandle;
      }> = [];

      // 動的にエフェクトモジュールをインポート
      const { createParticleSystem } = await import("./ParticleEffect");
      const { createDecorativeFrame } = await import("./DecorativeFrame");

      // 各ターゲットにアンカーとエフェクトを追加
      for (const target of targets) {
        const anchor = mindarThree.addAnchor(target.index);

        const particle = createParticleSystem(
          target.particleColor,
          target.particleCount
        );
        const frame = createDecorativeFrame(target.frameColor);

        anchor.group.add(particle.mesh);
        anchor.group.add(frame.mesh);

        effects.push({ particle, frame });

        anchor.onTargetFound = () => {
          particle.setActive(true);
          frame.setActive(true);
          setScanning(false);
          setDetectedName(target.name);
        };

        anchor.onTargetLost = () => {
          particle.setActive(false);
          frame.setActive(false);
          setScanning(true);
          setDetectedName(null);
        };
      }

      // アニメーションループ
      const clock = new THREE.Clock();
      renderer.setAnimationLoop(() => {
        const delta = clock.getDelta();
        for (const { particle, frame } of effects) {
          particle.update(delta);
          frame.update(delta);
        }
        renderer.render(scene, camera);
      });

      await mindarThree.start();
    }

    startAR();

    return () => {
      stopped = true;
      if (mindarInstance) {
        mindarInstance.stop();
      }
    };
  }, []);

  return (
    <CameraPermissionGuard>
      <div className="ar-container" ref={containerRef} />

      {/* スキャンヒント */}
      {scanning && (
        <div className="fixed bottom-8 left-0 right-0 flex justify-center pointer-events-none z-10">
          <div className="bg-black/70 text-white px-6 py-3 rounded-full text-sm backdrop-blur-sm animate-pulse">
            カメラをネームプレートに向けてください
          </div>
        </div>
      )}

      {/* 検出されたゲスト名 */}
      {detectedName && (
        <div className="fixed top-8 left-0 right-0 flex justify-center pointer-events-none z-10">
          <div className="bg-black/70 text-white px-6 py-3 rounded-full text-sm backdrop-blur-sm">
            {detectedName}
          </div>
        </div>
      )}
    </CameraPermissionGuard>
  );
}
