import React from "react";

interface ClimoraLogoProps {
  compact?: boolean;
  size?: "sm" | "md" | "lg";
  subtitle?: string;
  showSubtitle?: boolean;
}

export function ClimoraMark({
  className = "h-7 w-7",
  tone = "dark-surface",
}: {
  className?: string;
  tone?: "dark-surface" | "light-surface";
}) {
  const outerStroke = tone === "dark-surface" ? "#DCEFE1" : "#154734";
  const midStroke = tone === "dark-surface" ? "#65B87A" : "#7A9E8B";
  const innerStroke = tone === "dark-surface" ? "#2E8B5B" : "#C4D9CC";

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Innermost soft contour C-arc */}
      <path
        d="M 41.3 25.3 A 9.6 9.6 0 1 0 41.3 38.7"
        stroke={innerStroke}
        strokeWidth="3.3"
        strokeLinecap="round"
      />
      {/* Middle contour C-arc */}
      <path
        d="M 45.4 21.8 A 14.8 14.8 0 1 0 45.4 42.2"
        stroke={midStroke}
        strokeWidth="3.3"
        strokeLinecap="round"
      />
      {/* Outer continuous looped topographic C-contour */}
      <path
        d="M 52.8 17.6 A 23.6 23.6 0 1 0 52.8 46.4 A 3.4 3.4 0 1 0 47.6 42.1 A 16.9 16.9 0 1 1 47.6 21.9 A 3.4 3.4 0 1 0 52.8 17.6 Z"
        stroke={outerStroke}
        strokeWidth="2.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ClimoraLogo({
  compact = false,
  size = "sm",
  subtitle = "GEOSPATIAL CLIMATE INTELLIGENCE",
  showSubtitle = false,
}: ClimoraLogoProps) {
  const iconSize =
    size === "lg" ? "h-9 w-9" : size === "md" ? "h-7 w-7" : "h-6 w-6";
  const titleClass =
    size === "lg"
      ? "text-[17px] tracking-[0.14em]"
      : size === "md"
        ? "text-[13.5px] tracking-[0.12em]"
        : "text-[12px] tracking-[0.11em]";

  return (
    <div className="flex items-center gap-2 select-none">
      <ClimoraMark className={`${iconSize} shrink-0`} tone="dark-surface" />
      {!compact && (
        <div className="leading-none min-w-0">
          <div className={`font-semibold text-[#F4F7F3] ${titleClass}`}>
            CLIMORA
          </div>
          {showSubtitle && subtitle && (
            <div className="mt-1 text-[8px] font-medium tracking-[0.16em] uppercase text-[#8FA699] truncate">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
