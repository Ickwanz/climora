"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PanelRightOpen, X } from "lucide-react";
import { useClimora } from "@/components/ClimoraProvider";
import {
  ClimoraMapEngine,
  type MapEngineHandle,
} from "@/components/ClimoraMapEngine";
import { GlobeLandingOverlay } from "@/components/GlobeLandingOverlay";
import { FluidSidebar } from "@/components/FluidSidebar";
import { MapFloatingHud } from "@/components/MapFloatingHud";
import { LocationInspectorCard } from "@/components/LocationInspectorCard";
import { Top5PriorityPanel } from "@/components/panels/Top5PriorityPanel";
import { OverviewPanel } from "@/components/panels/OverviewPanel";
import { SimulationPanel } from "@/components/panels/SimulationPanel";
import { Roadmap2027Panel } from "@/components/panels/Roadmap2027Panel";
import { EvaluationPanel } from "@/components/panels/EvaluationPanel";
import { MethodologyPanel } from "@/components/panels/MethodologyPanel";
import type { NavPanelId } from "@/types/climora";

interface ClimoraAppProps {
  initialMode?: "globe" | "dashboard";
  initialPanel?: NavPanelId;
}

export function ClimoraApp({
  initialMode = "globe",
  initialPanel = "top5",
}: ClimoraAppProps) {
  const {
    error,
    viewMode,
    setViewMode,
    activePanel,
    setActivePanel,
    panelOpen,
    setPanelOpen,
    selectedGrid,
  } = useClimora();

  const mapHandleRef = useRef<MapEngineHandle | null>(null);
  const [transitionLabel, setTransitionLabel] = useState("");
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    if (initialMode === "dashboard") {
      setViewMode("dashboard");
      setActivePanel(initialPanel);
      setPanelOpen(initialPanel !== "heatmap");
    }
  }, [initialMode, initialPanel, setViewMode, setActivePanel, setPanelOpen]);

  const renderPanelContent = () => {
    switch (activePanel) {
      case "overview":
        return <OverviewPanel />;
      case "top5":
        return <Top5PriorityPanel />;
      case "simulation":
        return <SimulationPanel />;
      case "roadmap":
        return <Roadmap2027Panel />;
      case "evaluation":
        return <EvaluationPanel />;
      case "methodology":
        return <MethodologyPanel />;
      default:
        return <Top5PriorityPanel />;
    }
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#101C17] text-[#F4F7F3]">
      {/* Full-viewport persistent 3D Globe + Palembang MapLibre Engine */}
      <ClimoraMapEngine
        mapHandleRef={mapHandleRef}
        initialMode={initialMode}
        onTransitionStage={setTransitionLabel}
      />

      {/* PAGE 01 — Immersive Globe Landing & Flight Status */}
      <GlobeLandingOverlay transitionLabel={transitionLabel} />

      {/* PAGE 02 — Compact Left-Centered Fluid Sidebar */}
      <FluidSidebar />

      {/* PAGE 02 — Floating Top Bar, Controls, 3D Photo Strip & Bottom Legend */}
      <MapFloatingHud mapHandleRef={mapHandleRef} />

      {/* PAGE 02 — Right-Side Location Inspector Card (replaces old bottom-left popup, zero sidebar overlap!) */}
      <LocationInspectorCard />

      {/* PAGE 02 — Right Floating Analysis Panel Drawer (hidden temporarily while Location Inspector is open) */}
      <AnimatePresence>
        {viewMode === "dashboard" && panelOpen && !selectedGrid && (
          <motion.section
            key={`panel-${activePanel}`}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Panel Analisis CLIMORA"
            className="eco-glass fixed right-3.5 top-3.5 bottom-3.5 z-20 flex w-[calc(100vw-72px)] sm:w-[346px] lg:w-[364px] flex-col overflow-hidden rounded-[20px]"
          >
            <div className="flex items-center justify-between border-b border-[#65B87A]/15 px-3.5 py-2">
              <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#8FA699]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#65B87A]" />
                <span>Palembang · Juli–September 2026</span>
              </div>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                title="Sembunyikan panel untuk memperluas peta"
                className="rounded-lg p-1 text-[#8FA699] transition-colors hover:bg-[#123D2B] hover:text-[#F4F7F3] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3.5 py-3 eco-scroll">
              {renderPanelContent()}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Re-open Panel pill positioned cleanly at top-right beside map controls (never hit by Next.js dev badge) */}
      <AnimatePresence>
        {viewMode === "dashboard" && !panelOpen && !selectedGrid && (
          <motion.button
            key="reopen-panel"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            type="button"
            onClick={() => setPanelOpen(true)}
            className="eco-glass-forest fixed top-3.5 right-[54px] z-20 inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-medium text-[#F4F7F3] transition-colors hover:bg-[#198754] cursor-pointer"
          >
            <PanelRightOpen className="h-3.5 w-3.5 text-[#65B87A]" />
            <span>Panel Analisis</span>
          </motion.button>
        )}
      </AnimatePresence>

      {error && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-red-950/90 border border-red-400/40 px-4 py-2.5 text-xs text-red-100">
          Terjadi kendala saat memuat dataset: {error}
        </div>
      )}
    </main>
  );
}
