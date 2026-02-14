"use client";

import { useEffect, useRef, useState } from "react";
import { targets, MIND_FILE_PATH } from "@/lib/ar/targetConfig";
import type { ParticleSystemHandle, DecorativeFrameHandle } from "@/lib/ar/types";

function useIsPortrait() {
  const [isPortrait, setIsPortrait] = useState(false);

  useEffect(() => {
    const check = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  return isPortrait;
}

async function tryLockLandscape() {
  try {
    // フルスクリーンに入る（orientation.lockに必要）
    if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    // iOS Safari等は非対応
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (screen.orientation as any).lock("landscape");
  } catch {
    // 非対応ブラウザ（iOS Safari等）は無視
  }
}

function ARView() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scanning, setScanning] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isPortrait = useIsPortrait();

  useEffect(() => {
    if (!containerRef.current) return;

    let stopped = false;
    let mindarInstance: { stop: () => void } | null = null;

    async function startAR() {
      try {
        const { MindARThree } = await import("mind-ar/dist/mindar-image-three.prod.js");
        const THREE = await import("three");

        if (stopped || !containerRef.current) return;

        const mindarThree = new MindARThree({
          container: containerRef.current,
          imageTargetSrc: MIND_FILE_PATH,
          maxTrack: 1,
          uiLoading: "no",
          uiScanning: "no",
          uiError: "no",
        });

        mindarInstance = mindarThree;

        const { renderer, scene, camera } = mindarThree;

        const effects: Array<{
          particle: ParticleSystemHandle;
          frame: DecorativeFrameHandle;
        }> = [];

        const { createParticleSystem } = await import("./ParticleEffect");
        const { createDecorativeFrame } = await import("./DecorativeFrame");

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
          };

          anchor.onTargetLost = () => {
            particle.setActive(false);
            frame.setActive(false);
            setScanning(true);
          };
        }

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
      } catch (e) {
        console.error("AR start failed:", e);
        setError(e instanceof Error ? e.message : "ARの起動に失敗しました");
      }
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
    <>
      <div className="ar-container" ref={containerRef} />

      {scanning && !error && (
        <div className="fixed bottom-8 left-0 right-0 flex justify-center pointer-events-none z-10">
          <div className="bg-black/70 text-white px-6 py-3 rounded-full text-sm backdrop-blur-sm animate-pulse">
            カメラをネームプレートに向けてください
          </div>
        </div>
      )}

      {error && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/80 z-20">
          <div className="bg-red-900/80 text-white px-6 py-4 rounded-lg max-w-sm text-center text-sm">
            <p className="font-bold mb-2">エラー</p>
            <p>{error}</p>
          </div>
        </div>
      )}

      {isPortrait && (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-black/90 z-30 text-white">
          <div className="text-6xl mb-4 animate-[spin_2s_ease-in-out_infinite]">📱</div>
          <p className="text-lg font-bold">スマホを横向きにしてください</p>
        </div>
      )}
    </>
  );
}

export default function ARScene() {
  const [granted, setGranted] = useState(false);
  const [permError, setPermError] = useState<string | null>(null);

  const requestCamera = async () => {
    try {
      await tryLockLandscape();
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((track) => track.stop());
      setGranted(true);
    } catch {
      setPermError("カメラへのアクセスが拒否されました。設定からカメラの使用を許可してください。");
    }
  };

  if (granted) {
    return <ARView />;
  }

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-black text-white p-8">
      <div className="max-w-sm text-center space-y-6">
        <div className="text-6xl">📷</div>
        <h2 className="text-xl font-bold">カメラの使用許可が必要です</h2>
        <p className="text-gray-300 text-sm">
          ARエフェクトを表示するには、カメラへのアクセスを許可してください。
        </p>
        {permError && (
          <p className="text-red-400 text-sm">{permError}</p>
        )}
        <button
          onClick={requestCamera}
          className="px-8 py-3 bg-white text-black rounded-full font-bold text-lg active:scale-95 transition-transform"
        >
          カメラを起動
        </button>
      </div>
    </div>
  );
}
