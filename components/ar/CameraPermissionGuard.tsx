"use client";

import { useState, useCallback } from "react";

interface Props {
  children: React.ReactNode;
}

export default function CameraPermissionGuard({ children }: Props) {
  const [granted, setGranted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      // カメラアクセス確認後、ストリームを停止（MindARが再度取得する）
      stream.getTracks().forEach((track) => track.stop());
      setGranted(true);
    } catch {
      setError("カメラへのアクセスが拒否されました。設定からカメラの使用を許可してください。");
    }
  }, []);

  if (granted) {
    return <>{children}</>;
  }

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-black text-white p-8">
      <div className="max-w-sm text-center space-y-6">
        <div className="text-6xl">📷</div>
        <h2 className="text-xl font-bold">カメラの使用許可が必要です</h2>
        <p className="text-gray-300 text-sm">
          ARエフェクトを表示するには、カメラへのアクセスを許可してください。
        </p>
        {error && (
          <p className="text-red-400 text-sm">{error}</p>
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
