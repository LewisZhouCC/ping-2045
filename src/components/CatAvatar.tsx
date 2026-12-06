"use client";

import React from "react";

export type CatAccessory = "glasses" | "headphones" | "scarf" | "camera" | "coffee" | "none";
export type SceneProp = "none" | "laptop" | "racket" | "book" | "street_camera";

export interface CatStyle {
  coatIndex: number;
  coatName: string;
  body: string;
  earInner: string;
  patch?: string;
  accessory: CatAccessory;
  accessoryLabel: string;
}

export const CAT_COATS = [
  { coatName: "奶橘猫", body: "#f5b87c", earInner: "#f7d5b5", patch: "#e59855" },
  { coatName: "英短蓝猫", body: "#9aa5b4", earInner: "#cbd5e1", patch: "#7d8898" },
  { coatName: "奶牛猫", body: "#ffffff", earInner: "#f4c2c2", patch: "#272a30" },
  { coatName: "三花猫", body: "#fff7ed", earInner: "#fbcfe8", patch: "#ea9c5d" },
  { coatName: "暹罗猫", body: "#efe5d5", earInner: "#d6c4ae", patch: "#5c4b3c" },
  { coatName: "玄猫", body: "#2c3038", earInner: "#525866", patch: "#1e2127" },
] as const;

export const CAT_ACCESSORIES: Array<{ id: CatAccessory; label: string }> = [
  { id: "glasses", label: "黑框眼镜" },
  { id: "headphones", label: "挂脖耳机" },
  { id: "scarf", label: "暖色围巾" },
  { id: "camera", label: "复古相机" },
  { id: "coffee", label: "手冲咖啡" },
  { id: "none", label: "原生裸猫" },
];

function hashSeed(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function deriveCatStyle(
  seed: string,
  traitsText = "",
  override?: { coatIndex?: number; accessory?: CatAccessory }
): CatStyle {
  const h = hashSeed(seed || "cat");
  const coatIndex =
    override?.coatIndex !== undefined && CAT_COATS[override.coatIndex]
      ? override.coatIndex
      : h % CAT_COATS.length;
  const coat = CAT_COATS[coatIndex];
  const t = `${seed} ${traitsText}`.toLowerCase();

  let accessory: CatAccessory = "none";
  if (override?.accessory) {
    accessory = override.accessory;
  } else if (/眼镜|极简|cli|代码|go|工程|架构|agent|typescript/.test(t)) {
    accessory = "glasses";
  } else if (/音乐|后摇|airpods|耳机|听歌/.test(t)) {
    accessory = "headphones";
  } else if (/胶片|相机|摄影|扫街|拍照/.test(t)) {
    accessory = "camera";
  } else if (/咖啡|手冲|浓缩|茶|读书/.test(t)) {
    accessory = "coffee";
  } else if (/设计|针织|风衣|卫衣|羽毛球|运动/.test(t)) {
    accessory = "scarf";
  } else {
    const fallback: CatAccessory[] = ["glasses", "scarf", "headphones", "coffee"];
    accessory = fallback[h % fallback.length];
  }

  const accessoryLabel =
    CAT_ACCESSORIES.find((a) => a.id === accessory)?.label || "原生裸猫";

  return {
    coatIndex,
    coatName: coat.coatName,
    body: coat.body,
    earInner: coat.earInner,
    patch: coat.patch,
    accessory,
    accessoryLabel,
  };
}

interface CatAvatarProps {
  seed: string;
  traits?: string;
  size?: number;
  className?: string;
  walking?: boolean;
  sceneProp?: SceneProp;
  override?: { coatIndex?: number; accessory?: CatAccessory };
}

export function CatAvatar({
  seed,
  traits = "",
  size = 44,
  className = "",
  walking = false,
  sceneProp = "none",
  override,
}: CatAvatarProps) {
  const style = deriveCatStyle(seed, traits, override);
  const isDarkCoat = style.body === "#2c3038";
  const eyeColor = isDarkCoat ? "#fde68a" : "#181a1f";
  const strokeColor = isDarkCoat ? "#181a1f" : "#22252a";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${walking ? "cat-bob" : ""} ${className}`}
      aria-label={`${seed} 的猫猫形象（${style.coatName} · ${style.accessoryLabel}）`}
    >
      {/* Soft ground shadow */}
      {walking && <ellipse cx="32" cy="58" rx="16" ry="3.5" fill="rgba(19,21,23,0.12)" />}

      {/* Curled tail */}
      <path
        d="M47 46 C56 44, 57 32, 51 29"
        stroke={style.patch || style.body}
        strokeWidth="4.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* Sitting round cat body */}
      <ellipse
        cx="32"
        cy="45"
        rx="14"
        ry="11"
        fill={style.body}
        stroke={strokeColor}
        strokeWidth="2"
      />

      {/* Ears */}
      <path
        d="M18 25 L16 11 L27 18 Z"
        fill={style.body}
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M19 22 L18 14.5 L24.5 18.5 Z" fill={style.earInner} />

      <path
        d="M46 25 L48 11 L37 18 Z"
        fill={style.body}
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M45 22 L46 14.5 L39.5 18.5 Z" fill={style.earInner} />

      {/* Head */}
      <ellipse
        cx="32"
        cy="28"
        rx="16"
        ry="13.5"
        fill={style.body}
        stroke={strokeColor}
        strokeWidth="2"
      />

      {/* Forehead coat patch */}
      {style.patch && (
        <path
          d="M27 15.2 C29.5 14.5, 34.5 14.5, 37 15.2 L35 20.5 L32 18.8 L29 20.5 Z"
          fill={style.patch}
          opacity={isDarkCoat ? 0.6 : 0.85}
        />
      )}

      {/* Eyes */}
      <circle cx="25.5" cy="27.5" r="2.2" fill={eyeColor} />
      <circle cx="38.5" cy="27.5" r="2.2" fill={eyeColor} />
      {!isDarkCoat && (
        <>
          <circle cx="26.2" cy="26.8" r="0.7" fill="#ffffff" />
          <circle cx="39.2" cy="26.8" r="0.7" fill="#ffffff" />
        </>
      )}

      {/* Nose & tiny mouth */}
      <polygon points="32,31.8 30.2,29.8 33.8,29.8" fill="#f48fb1" />
      <path
        d="M29.5 33.2 Q32 35.2 34.5 33.2"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* Whiskers */}
      <path d="M13 28 L19 29 M13 32 L19 31.5" stroke={strokeColor} strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
      <path d="M51 28 L45 29 M51 32 L45 31.5" stroke={strokeColor} strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />

      {/* Accessories */}
      {style.accessory === "glasses" && (
        <g stroke="#181a1f" strokeWidth="1.7" fill="rgba(255,255,255,0.22)">
          <rect x="20.5" y="23.5" width="9.5" height="7.2" rx="2.5" />
          <rect x="34" y="23.5" width="9.5" height="7.2" rx="2.5" />
          <line x1="30" y1="27" x2="34" y2="27" />
        </g>
      )}

      {style.accessory === "headphones" && (
        <g>
          <path d="M16.5 27 C16.5 14, 47.5 14, 47.5 27" stroke="#2563eb" strokeWidth="2.5" fill="none" />
          <rect x="13" y="24" width="4.5" height="9" rx="2" fill="#2563eb" />
          <rect x="46.5" y="24" width="4.5" height="9" rx="2" fill="#2563eb" />
        </g>
      )}

      {style.accessory === "scarf" && (
        <g>
          <rect x="20" y="38.5" width="24" height="5" rx="2.5" fill="#e05a47" />
          <rect x="35" y="42" width="5" height="8" rx="2" fill="#c94938" />
        </g>
      )}

      {style.accessory === "camera" && (
        <g>
          <path d="M23 39 L32 45 L41 39" stroke="#374151" strokeWidth="1.5" fill="none" />
          <rect x="26.5" y="43" width="11" height="8" rx="2" fill="#1f2937" />
          <circle cx="32" cy="47" r="2.3" fill="#9ca3af" stroke="#f9fafb" strokeWidth="1" />
        </g>
      )}

      {style.accessory === "coffee" && (
        <g>
          <rect x="39" y="42" width="8" height="9" rx="1.8" fill="#ffffff" stroke="#181a1f" strokeWidth="1.4" />
          <rect x="39" y="45" width="8" height="3.2" fill="#d97706" />
          <line x1="38" y1="42" x2="48" y2="42" stroke="#181a1f" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {/* Scene-specific activity props */}
      {sceneProp === "laptop" && (
        <g>
          {/* Silver MacBook in front of cat */}
          <rect x="20" y="46" width="24" height="12" rx="2" fill="#e2e8f0" stroke="#334155" strokeWidth="1.5" />
          <rect x="22" y="48" width="20" height="8" rx="1" fill="#1e293b" />
          <line x1="25" y1="51" x2="34" y2="51" stroke="#38bdf8" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="25" y1="53.5" x2="38" y2="53.5" stroke="#fbbf24" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="16" y1="58" x2="48" y2="58" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {sceneProp === "racket" && (
        <g>
          {/* Badminton racket held beside cat */}
          <line x1="48" y1="47" x2="54" y2="33" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="56" cy="27" rx="5.5" ry="7.5" transform="rotate(20 56 27)" fill="rgba(255,255,255,0.65)" stroke="#0f766e" strokeWidth="1.8" />
          <line x1="53" y1="24" x2="59" y2="30" stroke="#0f766e" strokeWidth="0.7" opacity="0.5" />
          <line x1="59" y1="24" x2="53" y2="30" stroke="#0f766e" strokeWidth="0.7" opacity="0.5" />
        </g>
      )}

      {sceneProp === "book" && (
        <g>
          {/* Open paper book in front of cat */}
          <path d="M19 48 Q26 45 32 48 Q38 45 45 48 L45 57 Q38 54 32 57 Q26 54 19 57 Z" fill="#fffbeb" stroke="#78350f" strokeWidth="1.4" strokeLinejoin="round" />
          <line x1="32" y1="48" x2="32" y2="57" stroke="#78350f" strokeWidth="1.2" />
        </g>
      )}

      {sceneProp === "street_camera" && (
        <g>
          {/* Vintage silver-black rangefinder held at chest */}
          <rect x="24" y="45" width="16" height="10" rx="2" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.2" />
          <rect x="24" y="45" width="16" height="3" rx="1" fill="#cbd5e1" />
          <circle cx="32" cy="51" r="3" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}
