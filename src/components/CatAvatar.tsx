"use client";

import React from "react";

export interface CatStyle {
  coatName: string;
  body: string;
  earInner: string;
  patch?: string;
  accessory: "glasses" | "headphones" | "scarf" | "camera" | "coffee" | "none";
  accessoryLabel: string;
}

const COATS = [
  { coatName: "奶橘猫", body: "#f5b87c", earInner: "#f7d5b5", patch: "#e59855" },
  { coatName: "英短蓝猫", body: "#9aa5b4", earInner: "#cbd5e1", patch: "#7d8898" },
  { coatName: "奶牛猫", body: "#ffffff", earInner: "#f4c2c2", patch: "#272a30" },
  { coatName: "三花猫", body: "#fff7ed", earInner: "#fbcfe8", patch: "#ea9c5d" },
  { coatName: "暹罗猫", body: "#efe5d5", earInner: "#d6c4ae", patch: "#5c4b3c" },
  { coatName: "玄猫", body: "#2c3038", earInner: "#525866", patch: "#1e2127" },
];

function hashSeed(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Deterministically derive a bespoke cat persona from the owner's nickname, tags, or appearance
 * (reflecting how a Personal Agent imagines its human as a cat).
 */
export function deriveCatStyle(seed: string, traitsText = ""): CatStyle {
  const h = hashSeed(seed || "cat");
  const coat = COATS[h % COATS.length];
  const t = `${seed} ${traitsText}`.toLowerCase();

  let accessory: CatStyle["accessory"] = "none";
  let accessoryLabel = "极简原生";

  if (/眼镜|极简|cli|代码|go|工程|架构|agent/.test(t)) {
    accessory = "glasses";
    accessoryLabel = "黑框眼镜";
  } else if (/音乐|后摇|airpods|耳机|听歌/.test(t)) {
    accessory = "headphones";
    accessoryLabel = "挂脖耳机";
  } else if (/胶片|相机|摄影|扫街|拍照/.test(t)) {
    accessory = "camera";
    accessoryLabel = "复古相机";
  } else if (/咖啡|手冲|浓缩|茶|读书/.test(t)) {
    accessory = "coffee";
    accessoryLabel = "手冲咖啡杯";
  } else if (/设计|针织|风衣|卫衣|羽毛球|运动/.test(t)) {
    accessory = "scarf";
    accessoryLabel = "暖色围巾";
  } else {
    const fallback: Array<[CatStyle["accessory"], string]> = [
      ["glasses", "黑框眼镜"],
      ["scarf", "暖色围巾"],
      ["headphones", "挂脖耳机"],
      ["coffee", "手冲咖啡杯"],
    ];
    const picked = fallback[h % fallback.length];
    accessory = picked[0];
    accessoryLabel = picked[1];
  }

  return {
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
}

export function CatAvatar({
  seed,
  traits = "",
  size = 44,
  className = "",
  walking = false,
}: CatAvatarProps) {
  const style = deriveCatStyle(seed, traits);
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
      {/* Soft ground shadow when walking in playground */}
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

      {/* Accessories derived from Personal Agent understanding */}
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
    </svg>
  );
}
