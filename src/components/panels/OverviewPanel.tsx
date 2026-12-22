"use client";

import React from "react";
import {
  AlertCircle,
  BarChart3,
  Flame,
  Grid3X3,
  Scale,
  Trees,
} from "lucide-react";
import { useClimora } from "@/components/ClimoraProvider";

export function OverviewPanel() {
  const { core, selectNavPanel } = useClimora();

  if (!core) return null;
  const { overview } = core;

  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#65B87A]">
            CLIMORA 2026 · Ringkasan Kota
          </span>
          <span className="rounded-full bg-[#123D2B] px-2 py-0.5 text-[9.5px] text-[#DCEFE1]">
            {overview.geography.districtCount} Kecamatan
          </span>
        </div>
        <h2 className="mt-1 text-[14.5px] font-semibold tracking-tight text-[#F4F7F3]">
          Profil Panas Perkotaan Palembang
        </h2>
        <p className="mt-0.5 text-[10.5px] text-[#8FA699]">
          Periode {overview.project.studyPeriod} · Luas{" "}
          {overview.geography.areaKm2.toFixed(1)} km² · Grid{" "}
          {overview.geography.gridResolutionM} m.
        </p>
      </div>

      {/* 4 Crisp Real KPI Cards */}
      <div className="grid grid-cols-2 gap-2 tabular-nums">
        <div className="eco-card rounded-2xl p-3">
          <div className="flex items-center justify-between text-[10.5px] text-[#8FA699]">
            <span>Rata-rata LST 2026</span>
            <Flame className="h-3.5 w-3.5 text-orange-400" />
          </div>
          <div className="mt-1 text-[17px] font-semibold text-[#F4F7F3]">
            {overview.environment.meanGridSurfaceTemperatureC.toFixed(2)}°C
          </div>
          <div className="mt-0.5 text-[10px] text-[#8FA699]">
            Maks{" "}
            <span className="text-red-300 font-medium">
              {overview.environment.maxGridSurfaceTemperatureC.toFixed(1)}°C
            </span>{" "}
            · Min {overview.environment.minGridSurfaceTemperatureC.toFixed(1)}°C
          </div>
        </div>

        <div className="eco-card rounded-2xl p-3">
          <div className="flex items-center justify-between text-[10.5px] text-[#8FA699]">
            <span>Rata-rata NDVI</span>
            <Trees className="h-3.5 w-3.5 text-[#65B87A]" />
          </div>
          <div className="mt-1 text-[17px] font-semibold text-[#65B87A]">
            {overview.environment.meanGridNDVI.toFixed(3)}
          </div>
          <div className="mt-0.5 text-[10px] text-[#8FA699]">
            Sentinel-2 · HPI Maks{" "}
            {overview.environment.maxCandidateHPI.toFixed(2)}
          </div>
        </div>

        <div className="eco-card rounded-2xl p-3">
          <div className="flex items-center justify-between text-[10.5px] text-[#8FA699]">
            <span>Grid Kandidat</span>
            <Grid3X3 className="h-3.5 w-3.5 text-[#DCEFE1]" />
          </div>
          <div className="mt-1 text-[17px] font-semibold text-[#F4F7F3]">
            {overview.geography.candidateGrid.toLocaleString("id-ID")}
          </div>
          <div className="mt-0.5 text-[10px] text-[#8FA699]">
            Dari {overview.geography.totalGrid.toLocaleString("id-ID")} grid (
            {overview.geography.candidateAreaKm2.toFixed(1)} km²)
          </div>
        </div>

        <div className="eco-card rounded-2xl p-3">
          <div className="flex items-center justify-between text-[10.5px] text-[#8FA699]">
            <span>Kesenjangan Turun</span>
            <Scale className="h-3.5 w-3.5 text-[#65B87A]" />
          </div>
          <div className="mt-1 text-[17px] font-semibold text-[#65B87A]">
            −{overview.performance.inequalityReductionPercent.toFixed(1)}%
          </div>
          <div className="mt-0.5 text-[10px] text-[#8FA699]">
            Retensi cakupan{" "}
            {overview.performance.coverageRetentionPercent.toFixed(2)}%
          </div>
        </div>
      </div>

      {/* Scenario summary strip */}
      <div className="eco-card rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-semibold text-[#F4F7F3]">
            Ringkasan Skenario NSGA-II (10 Seed)
          </span>
          <button
            type="button"
            onClick={() => selectNavPanel("simulation")}
            className="shrink-0 text-[10.5px] font-medium text-[#65B87A] hover:underline cursor-pointer"
          >
            Buka Simulasi →
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
          {(["S1", "S2", "S3"] as const).map((code) => {
            const s = overview.optimization.scenarios[code];
            return (
              <div
                key={code}
                className="rounded-xl bg-[#101C17]/70 border border-[#65B87A]/15 px-2 py-2"
              >
                <div className="text-[10px] font-semibold text-[#65B87A]">
                  {code} ({s.capacityPercent}%)
                </div>
                <div className="mt-0.5 text-[13px] font-semibold text-[#F4F7F3]">
                  {s.coveragePercent.toFixed(1)}%
                </div>
                <div className="text-[9.5px] text-[#8FA699]">
                  Gap {s.inequalityPP.toFixed(1)} pp
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick tip pointing to the mini distribution graph right beside the map temperature controls */}
      <div className="flex items-start gap-2 rounded-xl bg-[#123D2B]/40 border border-[#65B87A]/20 p-2.5 text-[10.5px] leading-relaxed text-[#DCEFE1]/85">
        <BarChart3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#65B87A]" />
        <span>
          Grafik mini <strong className="text-[#F4F7F3]">Distribusi & Skala LST</strong>{" "}
          kini berada di sisi bawah peta di samping filter suhu—klik batangnya
          untuk menyorot lokasi panas ekstrem (≥44.2°C) maupun area sejuk.
        </span>
      </div>

      {/* Scientific transparency note */}
      <div className="flex items-start gap-2 rounded-xl bg-[#101C17]/70 border border-[#65B87A]/20 p-2.5 text-[10.5px] leading-relaxed text-[#DCEFE1]/80">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#65B87A]" />
        <span>
          Dataset aktual penelitian Juli–September 2026 (non-realtime). Suhu
          yang ditampilkan adalah{" "}
          <strong className="text-[#F4F7F3]">
            Land Surface Temperature (LST)
          </strong>{" "}
          dari satelit Landsat 8/9, bukan suhu udara stasiun cuaca.
        </span>
      </div>
    </div>
  );
}
