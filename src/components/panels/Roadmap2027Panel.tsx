"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  Loader2,
  MapPin,
  Sun,
  Trees,
  Umbrella,
} from "lucide-react";
import { useClimora } from "@/components/ClimoraProvider";
import {
  exportLocationsExcel,
  loadDistrictDetails,
  loadDistrictGrids,
} from "@/lib/climora-data";
import { downloadScenarioPdfReport } from "@/lib/pdf-report";
import type {
  InterventionCode,
  InterventionStat,
  RankedLocation,
  ScenarioCode,
} from "@/types/climora";

export function Roadmap2027Panel() {
  const {
    core,
    scenario,
    setScenario,
    interventionFilter,
    setInterventionFilter,
    setActiveLayer,
    setSelectedDistrictId,
    setSelectedGrid,
    requestFlyTo,
  } = useClimora();

  const [pdfBusy, setPdfBusy] = useState(false);

  const statsForScenario = useMemo(() => {
    if (!core) return new Map<InterventionCode, InterventionStat>();
    return new Map<InterventionCode, InterventionStat>(
      core.interventionStats
        .filter((s) => s.scenario === scenario)
        .map((s) => [s.code, s])
    );
  }, [core, scenario]);

  const rankedLocations = useMemo(() => {
    if (!core) return [];
    const list = core.rankings[scenario].locations;
    if (interventionFilter === "ALL") return list;
    if (interventionFilter === "GREENING") {
      return list.filter((l) =>
        l.interventionCodes.some((c) => c === "I01" || c === "I03" || c === "I05")
      );
    }
    return list.filter((l) => l.interventionCodes.includes(interventionFilter));
  }, [core, scenario, interventionFilter]);

  if (!core) return null;

  const sI01 = statsForScenario.get("I01");
  const sI03 = statsForScenario.get("I03");
  const sI05 = statsForScenario.get("I05");
  const sI04 = statsForScenario.get("I04");
  const sI02 = statsForScenario.get("I02");
  const sI06 = statsForScenario.get("I06");

  const greeningGrids =
    (sI01?.total_grid ?? 0) + (sI03?.total_grid ?? 0) + (sI05?.total_grid ?? 0);

  const pillars: {
    id: InterventionCode | "GREENING";
    title: string;
    subtitle: string;
    codes: string;
    grids: number;
    areaKm2: number;
    meanLst: number;
    accentHex: string;
    borderClass: string;
    icon: React.ComponentType<{ className?: string }>;
    details: string[];
  }[] = [
    {
      id: "GREENING",
      title: "Urban Greening",
      subtitle: "Pohon peneduh, ruang hijau mikro, peningkatan vegetasi",
      codes: "I01 · I03 · I05",
      grids: greeningGrids,
      areaKm2: greeningGrids * 0.01,
      meanLst: sI05?.mean_lst_c ?? sI01?.mean_lst_c ?? 40.6,
      accentHex: "#65B87A",
      borderClass: "border-[#198754]/55",
      icon: Trees,
      details: [
        `I01 Pohon Peneduh: ${sI01?.total_grid ?? 0} grid`,
        `I03 Ruang Hijau Mikro: ${sI03?.total_grid ?? 0} grid`,
        `I05 Peningkatan Vegetasi: ${sI05?.total_grid ?? 0} grid`,
      ],
    },
    {
      id: "I04",
      title: "Cool Roof & Cool Pavement",
      subtitle: "Permukaan reflektif (Cool Surface) kawasan terbangun padat",
      codes: "I04 · Cool Surface",
      grids: sI04?.total_grid ?? 0,
      areaKm2: (sI04?.total_grid ?? 0) * 0.01,
      meanLst: sI04?.mean_lst_c ?? 41.1,
      accentHex: "#F97316",
      borderClass: "border-orange-500/45",
      icon: Sun,
      details: [
        `Mencakup ${(sI04?.percentage ?? 0).toFixed(1)}% grid konsisten ${scenario}`,
        "Prioritas atap & perkerasan jalan berkepadatan tinggi",
      ],
    },
    {
      id: "I02",
      title: "Shading Canopy / Peneduh Buatan",
      subtitle: "Struktur peneduh pada koridor pedestrian & pusat aktivitas",
      codes: "I02 · Artificial Shading",
      grids: sI02?.total_grid ?? 0,
      areaKm2: (sI02?.total_grid ?? 0) * 0.01,
      meanLst: sI02?.mean_lst_c ?? 40.9,
      accentHex: "#38BDF8",
      borderClass: "border-sky-400/45",
      icon: Umbrella,
      details: [
        `Mencakup ${(sI02?.percentage ?? 0).toFixed(1)}% grid konsisten ${scenario}`,
        `Rata-rata HPI tertinggi: ${(sI02?.mean_hpi ?? 0).toFixed(3)}`,
      ],
    },
    {
      id: "I06",
      title: "Penilaian Lokasi Lanjutan",
      subtitle: "Grid perlu survei teknis tambahan sebelum konstruksi",
      codes: "I06 · Site Assessment",
      grids: sI06?.total_grid ?? 0,
      areaKm2: (sI06?.total_grid ?? 0) * 0.01,
      meanLst: sI06?.mean_lst_c ?? 39.3,
      accentHex: "#C084FC",
      borderClass: "border-purple-400/40",
      icon: ClipboardCheck,
      details: [
        `${sI06?.total_grid ?? 0} grid (${(sI06?.percentage ?? 0).toFixed(2)}%) perlu pemeriksaan lokal`,
      ],
    },
  ];

  const handleSelectLoc = async (loc: RankedLocation) => {
    setSelectedDistrictId(loc.districtId);
    requestFlyTo({
      coordinates: loc.coordinates,
      zoom: 15.6,
      pitch: 42,
    });
    try {
      const [grids, details] = await Promise.all([
        loadDistrictGrids(loc.districtId),
        loadDistrictDetails(loc.districtId),
      ]);
      const matched = grids.features.find(
        (f) => f.properties.gridId === loc.gridId
      );
      const p = matched?.properties;
      setSelectedGrid({
        gridId: loc.gridId,
        districtId: loc.districtId,
        districtName: loc.districtName,
        coordinates: loc.coordinates,
        lst: p?.lst ?? loc.lst,
        ndvi: p?.ndvi ?? loc.ndvi,
        hai: p?.hai ?? loc.hai,
        hpi: p?.hpi ?? loc.hpi,
        tree: p?.tree ?? null,
        built: p?.built ?? null,
        open: p?.open ?? null,
        water: p?.water ?? null,
        populationDensity: p?.populationDensity ?? null,
        eligible: true,
        detail: details.locations[loc.gridId] ?? null,
      });
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#65B87A]">
            2027 — Climate Roadmap
          </span>
          <div className="flex gap-1">
            {(["S1", "S2", "S3"] as ScenarioCode[]).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => {
                  setScenario(sc);
                  setActiveLayer("interventions");
                }}
                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                  scenario === sc
                    ? "bg-[#198754] text-[#F4F7F3]"
                    : "bg-[#101C17]/70 text-[#8FA699] hover:text-[#DCEFE1]"
                }`}
              >
                {sc}
              </button>
            ))}
          </div>
        </div>
        <h2 className="mt-1 text-[14.5px] font-semibold tracking-tight text-[#F4F7F3]">
          Rencana Intervensi Palembang 2027
        </h2>
        <p className="mt-0.5 text-[10.5px] text-[#8FA699]">
          Rekomendasi multi-label pada grid konsisten ≥80% dari 10 run NSGA-II.
          Klik pilar untuk filter peta.
        </p>
      </div>

      {/* Filter reset chip */}
      {interventionFilter !== "ALL" && (
        <button
          type="button"
          onClick={() => {
            setInterventionFilter("ALL");
            setActiveLayer("interventions");
          }}
          className="self-start rounded-full bg-[#123D2B] border border-[#65B87A]/35 px-3 py-1 text-[10.5px] font-medium text-[#DCEFE1] hover:bg-[#198754] cursor-pointer"
        >
          Filter aktif: {interventionFilter} · Tampilkan Semua ×
        </button>
      )}

      {/* Roadmap Pillars */}
      <div className="flex flex-col gap-2">
        {pillars.map((p) => {
          const Icon = p.icon;
          const active = interventionFilter === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setInterventionFilter(active ? "ALL" : p.id);
                setActiveLayer("interventions");
              }}
              className={`w-full rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                active
                  ? `bg-[#123D2B]/90 ${p.borderClass}`
                  : "eco-card hover:bg-[#123D2B]/55"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#101C17]/80 border border-white/10"
                    style={{ color: p.accentHex }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-[13px] font-semibold text-[#F4F7F3]">
                      {p.title}
                    </div>
                    <div className="text-[10.5px] text-[#8FA699]">
                      {p.subtitle}
                    </div>
                  </div>
                </div>
                <div className="text-right tabular-nums shrink-0">
                  <div
                    className="text-[13px] font-semibold"
                    style={{ color: p.accentHex }}
                  >
                    {p.grids.toLocaleString("id-ID")} grid
                  </div>
                  <div className="text-[10px] text-[#8FA699]">
                    ≈ {p.areaKm2.toFixed(2)} km²
                  </div>
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-white/5 pt-2 text-[10px] text-[#DCEFE1]/75 tabular-nums">
                <span>{p.codes}</span>
                <span>Rata-rata LST {p.meanLst.toFixed(1)}°C</span>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[10px] text-[#8FA699]">
                {p.details.map((d) => (
                  <span key={d}>• {d}</span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Export Controls (Laporan PDF Lengkap dengan Peta & Alasan + Excel .xls) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pdfBusy}
          onClick={async () => {
            setPdfBusy(true);
            try {
              const filterLabel =
                interventionFilter === "ALL"
                  ? "Semua Intervensi"
                  : interventionFilter === "GREENING"
                    ? "Urban Greening"
                    : core.interventionCatalog.catalog[interventionFilter]?.name ??
                      interventionFilter;
              await downloadScenarioPdfReport({
                core,
                scenario,
                filterLabel,
                locations: rankedLocations,
              });
            } finally {
              setPdfBusy(false);
            }
          }}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#198754] px-3 py-2 text-[11.5px] font-semibold text-[#F4F7F3] transition-colors hover:bg-[#1E9B60] disabled:opacity-60 cursor-pointer"
        >
          {pdfBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <FileText className="h-3.5 w-3.5" />
          )}
          <span>{pdfBusy ? "Menyusun PDF..." : "Download Laporan PDF"}</span>
        </button>
        <button
          type="button"
          onClick={() =>
            exportLocationsExcel(
              core.rankings[scenario].locations,
              core.interventionCatalog,
              scenario
            )
          }
          title="Unduh tabel data Excel (.xls)"
          className="flex items-center justify-center gap-1.5 rounded-xl bg-[#123D2B] border border-[#65B87A]/30 px-3 py-2 text-[11px] font-medium text-[#DCEFE1] transition-colors hover:bg-[#123D2B]/80 cursor-pointer"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span>Excel</span>
        </button>
      </div>

      {/* Top Priority Targets List */}
      <div className="eco-card rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11.5px] font-semibold text-[#F4F7F3]">
            Lokasi Sasaran Prioritas ({rankedLocations.length} teratas)
          </span>
          <span className="text-[10px] text-[#8FA699]">Klik → Zoom</span>
        </div>
        <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-1 eco-scroll">
          {rankedLocations.slice(0, 15).map((loc) => (
            <button
              key={loc.gridId}
              type="button"
              onClick={() => handleSelectLoc(loc)}
              className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[#123D2B]/70 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-[#65B87A] tabular-nums">
                    #{loc.rank}
                  </span>
                  <span className="truncate text-[11.5px] font-medium text-[#F4F7F3]">
                    {loc.roadName ?? loc.gridId}
                  </span>
                </div>
                <div className="truncate text-[10px] text-[#8FA699]">
                  {loc.districtName}
                  {loc.facilityName ? ` · ${loc.facilityName}` : ""}
                </div>
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <div className="text-[11px] font-semibold text-orange-300">
                  {loc.lst.toFixed(1)}°C
                </div>
                <div className="text-[9.5px] text-[#65B87A] inline-flex items-center gap-0.5">
                  <MapPin className="h-2.5 w-2.5" />
                  {loc.interventionCodes.join("+")}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Scientific Honesty Banner */}
      <div className="flex items-start gap-2 rounded-xl bg-[#101C17]/75 border border-amber-400/25 p-2.5 text-[10.5px] leading-relaxed text-[#DCEFE1]/80">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
        <span>
          <strong className="text-[#F4F7F3]">Catatan Ilmiah:</strong> Estimasi
          anggaran biaya (Rp) dan prediksi penurunan suhu fisik (°C) tidak
          dihitung dalam dataset penelitian ini dan tidak dikarang. Seluruh
          rekomendasi bersifat skrining awal yang memerlukan verifikasi lapangan.
        </span>
      </div>
    </div>
  );
}
