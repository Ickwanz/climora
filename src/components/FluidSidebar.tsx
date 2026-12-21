"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  BarChart3,
  BookOpen,
  ChevronRight,
  Flame,
  LayoutDashboard,
  MapPin,
  SlidersHorizontal,
  Trees,
} from "lucide-react";
import { useClimora } from "@/components/ClimoraProvider";
import type { NavPanelId } from "@/types/climora";

const NAV_ITEMS: {
  id: NavPanelId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "heatmap", label: "Peta Suhu", icon: Flame },
  { id: "top5", label: "Top 5 Prioritas", icon: MapPin },
  { id: "simulation", label: "Simulasi", icon: SlidersHorizontal },
  { id: "roadmap", label: "Roadmap 2027", icon: Trees },
  { id: "evaluation", label: "Evaluasi", icon: BarChart3 },
  { id: "methodology", label: "Metodologi", icon: BookOpen },
];

export function FluidSidebar() {
  const {
    viewMode,
    activePanel,
    panelOpen,
    selectNavPanel,
    setSelectedGrid,
    setSidebarExpanded,
  } = useClimora();

  const [hovered, setHovered] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(false);

  const expanded = hovered || pinnedOpen;

  useEffect(() => {
    setSidebarExpanded(expanded);
  }, [expanded, setSidebarExpanded]);

  if (viewMode !== "dashboard") return null;

  return (
    <motion.aside
      initial={{ opacity: 0, x: -16 }}
      animate={{
        opacity: 1,
        x: 0,
        width: expanded ? 166 : 42,
      }}
      transition={{
        width: { type: "spring", stiffness: 390, damping: 34 },
        opacity: { duration: 0.3 },
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="Navigasi utama CLIMORA"
      className="eco-glass-forest fixed left-3.5 top-[44%] -translate-y-1/2 z-30 flex flex-col overflow-hidden rounded-[22px] p-1"
    >
      <nav className="flex flex-col gap-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.id === "heatmap"
              ? !panelOpen && activePanel === "heatmap"
              : panelOpen && activePanel === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedGrid(null);
                selectNavPanel(item.id);
                if (pinnedOpen) setPinnedOpen(false);
              }}
              title={!expanded ? item.label : undefined}
              className={`group relative flex h-[32px] w-full items-center rounded-full px-[8.5px] text-left transition-colors duration-150 cursor-pointer ${
                isActive
                  ? "bg-[#198754] text-[#F4F7F3] shadow-[0_4px_12px_-4px_rgba(25,135,84,0.8)]"
                  : "text-[#DCEFE1]/78 hover:bg-[#101C17]/50 hover:text-[#F4F7F3]"
              }`}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                <Icon
                  className={`h-[14px] w-[14px] transition-colors ${
                    isActive
                      ? "text-[#F4F7F3]"
                      : "text-[#DCEFE1]/80 group-hover:text-[#65B87A]"
                  }`}
                />
              </span>
              <motion.span
                animate={{
                  opacity: expanded ? 1 : 0,
                  x: expanded ? 0 : -5,
                }}
                transition={{ duration: 0.14 }}
                className="ml-2.5 whitespace-nowrap text-[11px] font-medium tracking-[0.01em]"
              >
                {item.label}
              </motion.span>
            </button>
          );
        })}
      </nav>

      {/* Compact touchscreen pin toggle */}
      <div className="mt-1 border-t border-[#65B87A]/15 pt-1">
        <button
          type="button"
          onClick={() => setPinnedOpen((p) => !p)}
          aria-label={pinnedOpen ? "Tutup menu sidebar" : "Kunci menu terbuka"}
          title={pinnedOpen ? "Tutup menu" : "Kunci terbuka"}
          className="flex h-[26px] w-full items-center rounded-full px-[8.5px] text-[#8FA699] transition-colors hover:bg-[#101C17]/45 hover:text-[#DCEFE1] cursor-pointer"
        >
          <span className="flex h-4 w-4 shrink-0 items-center justify-center">
            <ChevronRight
              className={`h-3 w-3 transition-transform duration-200 ${
                expanded ? "rotate-180" : ""
              }`}
            />
          </span>
          <motion.span
            animate={{ opacity: expanded ? 1 : 0, x: expanded ? 0 : -5 }}
            transition={{ duration: 0.14 }}
            className="ml-2.5 whitespace-nowrap text-[10px]"
          >
            {pinnedOpen ? "Tutup" : "Kunci"}
          </motion.span>
        </button>
      </div>
    </motion.aside>
  );
}
