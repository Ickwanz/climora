"use client";

import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowDown, ArrowUpRight, MapPin } from "lucide-react";
import { ClimoraLogo } from "@/components/ClimoraLogo";
import { useClimora } from "@/components/ClimoraProvider";

interface GlobeLandingOverlayProps {
  transitionLabel: string;
}

export function GlobeLandingOverlay({
  transitionLabel,
}: GlobeLandingOverlayProps) {
  const { core, viewMode, enterPalembang, loading } = useClimora();
  const env = core?.overview.environment;
  const geo = core?.overview.geography;

  return (
    <>
      {/* PAGE 01 — Ultra-Clean Centered Emerald-Navy Globe Landing (No Boxes, No Center Clutter) */}
      <AnimatePresence>
        {viewMode === "globe" && (
          <motion.div
            key="globe-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-6 py-6 sm:px-10 sm:py-8"
          >
            {/* TOP BAR: Bare CLIMORA Logo Left + Minimal Explore Map Pill Right */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="flex items-center justify-between"
            >
              <div className="pointer-events-auto">
                <ClimoraLogo size="md" />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={enterPalembang}
                className="pointer-events-auto group inline-flex items-center gap-2 rounded-full border border-[#7CE0A6]/30 bg-[#0F2A34]/65 px-5 py-2 text-[11.5px] font-medium tracking-[0.04em] text-[#ECF8F3] backdrop-blur-md transition-all duration-200 hover:border-[#7CE0A6]/70 hover:bg-[#16424A]/80 hover:text-white active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? "Memuat Data..." : "Buka Peta"}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#7CE0A6] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </motion.div>

            {/* LEFT EDITORIAL COPY ONLY (No card box, clean beside centered Earth) */}
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.65, delay: 0.14, ease: "easeOut" }}
              className="pointer-events-none fixed left-7 xl:left-12 top-1/2 hidden -translate-y-1/2 max-w-[270px] xl:max-w-[320px] lg:block"
            >
              <div className="mb-4 flex items-center gap-2.5">
                <span className="h-px w-6 bg-[#7CE0A6]/75" />
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.22em] text-[#8CE6B0]">
                  Urban Climate Intelligence
                </span>
              </div>

              <h1 className="text-[34px] xl:text-[42px] font-semibold leading-[1.03] tracking-[-0.03em] text-[#F4FAF8]">
                See the Heat.
              </h1>
              <div className="font-editorial italic text-[40px] xl:text-[50px] font-normal leading-[0.98] tracking-[-0.01em] text-[#7CE0A6]">
                Shape the City.
              </div>

              <p className="mt-4 max-w-[260px] text-[12px] leading-[1.65] text-[#C6DFDC]/82">
                Mengubah data geospasial menjadi keputusan adaptasi panas
                perkotaan yang lebih tepat dan merata.
              </p>
            </motion.div>

            {/* RIGHT MINIMAL EDITORIAL CAPTION ONLY (Balances left side cleanly without boxes) */}
            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.65, delay: 0.18, ease: "easeOut" }}
              className="pointer-events-none fixed right-7 xl:right-12 top-1/2 hidden -translate-y-1/2 max-w-[210px] xl:max-w-[235px] text-right lg:block"
            >
              <div className="mb-3 flex items-center justify-end gap-2.5">
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#8CE6B0]/90">
                  Studi Kasus · 2026
                </span>
                <span className="h-px w-5 bg-[#7CE0A6]/65" />
              </div>

              <p className="text-[12px] leading-[1.65] text-[#C6DFDC]/80">
                Pemetaan suhu permukaan satelit dan optimasi multi-objektif{" "}
                <span className="text-[#F4FAF8] font-medium">NSGA-II</span>{" "}
                untuk mitigasi panas Kota Palembang.
              </p>

              {env && geo && (
                <div className="mt-4 border-t border-[#7CE0A6]/18 pt-3 text-[10.5px] tabular-nums leading-relaxed text-[#9BBFB9]">
                  <div>
                    Rerata LST{" "}
                    <span className="font-medium text-[#ECF8F3]">
                      {env.meanGridSurfaceTemperatureC.toFixed(2)}°C
                    </span>
                  </div>
                  <div>
                    {geo.districtCount} Kecamatan · Grid {geo.gridResolutionM} m
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={enterPalembang}
                className="pointer-events-auto mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#7CE0A6] transition-colors hover:text-[#B4F4CE] cursor-pointer"
              >
                <span>Jelajahi Peta Palembang</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </motion.div>

            {/* MOBILE / TABLET CLEAN BOTTOM HEADLINE (only shown below lg so globe stays clear) */}
            <div className="mx-auto mt-auto mb-4 text-center lg:hidden">
              <div className="text-[24px] font-semibold leading-tight tracking-tight text-[#F4FAF8]">
                See the Heat.{" "}
                <span className="font-editorial italic font-normal text-[#7CE0A6]">
                  Shape the City.
                </span>
              </div>
              <p className="mx-auto mt-1.5 max-w-xs text-[11.5px] text-[#C6DFDC]/80">
                Analisis geospasial & optimasi NSGA-II mitigasi panas Kota
                Palembang.
              </p>
            </div>

            {/* MINIMALIST BOTTOM FOOTER (Clean 3-point strip, zero overlap over globe) */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.22 }}
              className="relative flex items-center justify-between pb-3 sm:pb-4 text-[11px] text-[#A8CAC5]"
            >
              <div className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#7CE0A6]" />
                <span className="tracking-wide text-[#D7ECE8]">
                  Palembang, Indonesia
                </span>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={enterPalembang}
                className="pointer-events-auto hidden sm:inline-flex items-center gap-1.5 text-[11px] text-[#BBDAD5] transition-colors hover:text-white cursor-pointer"
              >
                <ArrowDown className="h-3.5 w-3.5 text-[#7CE0A6] animate-bounce" />
                <span>Scroll untuk Eksplorasi</span>
              </button>

              <div className="hidden sm:flex items-center gap-2.5 text-[10.5px] tabular-nums tracking-[0.14em] text-[#9BBFB9]">
                <span className="text-[#ECF8F3] font-medium">2026</span>
                <span className="h-px w-8 bg-gradient-to-r from-[#7CE0A6] to-[#7CE0A6]/25" />
                <span>2027</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cinematic flight progress indicator */}
      <AnimatePresence>
        {viewMode === "transitioning" && (
          <motion.div
            key="flight-hud"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.3 }}
            className="pointer-events-none fixed bottom-7 left-1/2 z-30 -translate-x-1/2"
          >
            <div className="eco-glass rounded-full px-4 py-2 flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#7CE0A6] animate-pulse" />
              <span className="text-[11px] font-medium tracking-wide text-[#DCEFE1]">
                {transitionLabel || "Menuju Kota Palembang..."}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
