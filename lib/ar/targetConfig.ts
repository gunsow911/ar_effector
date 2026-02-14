import type { TargetConfig } from "./types";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const MIND_FILE_PATH = `${basePath}/targets/targets.mind`;

export const targets: TargetConfig[] = [
  {
    index: 0,
    name: "Guest A",
    particleColor: 0xff6b9d, // ピンク
    frameColor: 0xff6b9d,
    particleCount: 200,
  },
  {
    index: 1,
    name: "Guest B",
    particleColor: 0x4ecdc4, // ターコイズ
    frameColor: 0x4ecdc4,
    particleCount: 200,
  },
  {
    index: 2,
    name: "Guest C",
    particleColor: 0xffe66d, // ゴールド
    frameColor: 0xffe66d,
    particleCount: 200,
  },
  {
    index: 3,
    name: "Guest D",
    particleColor: 0xa78bfa, // パープル
    frameColor: 0xa78bfa,
    particleCount: 200,
  },
];
