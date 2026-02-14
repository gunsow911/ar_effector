"use client";

import dynamic from "next/dynamic";

const ARScene = dynamic(() => import("@/components/ar/ARScene"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 flex items-center justify-center bg-black text-white">
      <p className="animate-pulse">AR を読み込み中...</p>
    </div>
  ),
});

export default function Home() {
  return <ARScene />;
}
