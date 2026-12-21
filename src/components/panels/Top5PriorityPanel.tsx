"use client";

import React, { useMemo, useState } from "react";
import { ArrowUpRight, Flame, MapPin, Route, Sparkles, Trees } from "lucide-react";
import { useClimora } from "@/components/ClimoraProvider";
import {
  classifyHpi,
  classifyTemp,
  loadDistrictDetails,
  loadDistrictGrids,
} from "@/lib/climora-data";
import type { DistrictSummary, RankedLocation, RankedRoad } from "@/types/climora";

type PriorityTab = "districts" | "roads" | "locations";

function getDistrictPrimaryIntervention(d: DistrictSummary): string {
  if (d.urban.meanBuiltPercent >= 70 && d.vegetation.meanTreePercent < 15) {
    return "Permukaan Reflektif & Peneduh Buatan";
  }
  if (d.vegetation.meanOpenPercent >= 12) {
    return "Urban Greening & Permukaan Reflektif";
  }
  return "Peningkatan Vegetasi & Peneduh Koridor";
}

export function Top5PriorityPanel() {
  const {
    core,
    scenario,
    top5Districts,
    selectedDistrictId,
    setSelectedDistrictId,
    setSelectedGrid,
    setActiveLayer,
    requestFlyTo,
  } = useClimora();

  const [tab, setTab] = useState<PriorityTab>("districts");

  const districtCenterLookup = useMemo(() => {
    const map = new Map<string, [number, number]>();
    if (!core) return map;
    for (const f of core.districtCentersGeo.features) {
      const coords = f.geometry.coordinates as [number, number];
      map.set(f.properties.districtId, coords);
    }
    return map;
  }, [core]);

  const top5Roads: RankedRoad[] = useMemo(() => {
    if (!core) return [];
    return core.rankings[scenario].roads.slice(0, 5);
  }, [core, scenario]);

  const top5Locations: RankedLocation[] = useMemo(() => {
    if (!core) return [];
    return core.rankings[scenario].locations.slice(0, 5);
  }, [core, scenario]);

  if (!core) return null;

  const handleSelectDistrict = (d: DistrictSummary) => {
    setSelectedDistrictId(d.districtId);
    setSelectedGrid(null);
    const coords = districtCenterLookup.get(d.districtId);
    if (coords) {
      requestFlyTo({
        coordinates: coords,
        zoom: 13.6,
        pitch: 38,
      });
    }
  };

  const handleSelectLocation = async (loc: RankedLocation) => {
    setSelectedDistrictId(loc.districtId);
    setActiveLayer("lst");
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
      // Fallback safely if detail fetch fails
    }
  };

  const handleSelectRoad = (road: RankedRoad) => {
    // Find a matching ranked location on this road, else fly to its district center
    const matchingLoc = core.rankings[scenario].locations.find(
      (l) =>
        l.roadName?.toLowerCase() === road.road_name.toLowerCase() &&
        l.districtName.toLowerCase() === road.district.toLowerCase()
    );
    if (matchingLoc) {
      handleSelectLocation(matchingLoc);
      return;
    }
    const dist = core.districtsData.districts.find(
      (d) => d.districtName.toLowerCase() === road.district.toLowerCase()
    );
    if (dist) {
      handleSelectDistrict(dist);
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#65B87A]">
            <Sparkles className="h-3 w-3" />
            Prioritas Utama · 2026
          </span>
          <span className="rounded-full bg-[#123D2B] px-2 py-0.5 text-[9.5px] font-medium text-[#DCEFE1]">
            Skenario {scenario}
          </span>
        </div>
        <h2 className="mt-1 text-[14.5px] font-semibold tracking-tight text-[#F4F7F3]">
          Top 5 Area Prioritas Panas
        </h2>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#8FA699]">
          Pilih wilayah untuk fokus kamera peta dan melihat analisis panas serta
          rekomendasi intervensi aktual.
        </p>
      </div>

      {/* Compact 3-view switcher */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#101C17]/70 p-1 border border-[#65B87A]/15">
        {[
          { id: "districts" as PriorityTab, label: "Kecamatan" },
          { id: "roads" as PriorityTab, label: "Koridor" },
          { id: "locations" as PriorityTab, label: "Titik Grid" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg py-1 text-[10.5px] font-medium transition-colors cursor-pointer ${
              tab === t.id
                ? "bg-[#198754] text-[#F4F7F3]"
                : "text-[#8FA699] hover:text-[#DCEFE1]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: TOP 5 DISTRICTS BY REAL MEAN HPI */}
      {tab === "districts" && (
        <div className="flex flex-col gap-2">
          {top5Districts.map((d, index) => {
            const rankStr = String(index + 1).padStart(2, "0");
            const isSelected = selectedDistrictId === d.districtId;
            const tempInfo = classifyTemp(d.temperature.mean);
            const hpiInfo = classifyHpi(d.priority.meanHPI);
            const optStat = d.optimization[scenario];

            return (
              <button
                key={d.districtId}
                type="button"
                onClick={() => handleSelectDistrict(d)}
                className={`group w-full rounded-2xl p-2.5 text-left transition-all cursor-pointer border ${
                  isSelected
                    ? "bg-[#123D2B]/90 border-[#65B87A]/55 shadow-[0_8px_24px_-12px_rgba(101,184,122,0.5)]"
                    : "eco-card hover:bg-[#123D2B]/60 hover:border-[#65B87A]/35"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold tabular-nums ${
                        index === 0
                          ? "bg-red-500/20 text-red-200 border border-red-400/35"
                          : "bg-[#101C17]/75 text-[#65B87A] border border-[#65B87A]/25"
                      }`}
                    >
                      {rankStr}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-semibold text-[#F4F7F3] group-hover:text-white">
                        {d.districtName}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[#8FA699] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Flame
                            className="h-3 w-3"
                            style={{ color: tempInfo.color }}
                          />
                          <strong style={{ color: tempInfo.color }}>
                            {d.temperature.mean.toFixed(1)}°C
                          </strong>
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Trees className="h-3 w-3 text-[#65B87A]" />
                          NDVI {d.vegetation.meanNDVI.toFixed(2)}
                        </span>
                        <span>·</span>
                        <span>HPI {d.priority.meanHPI.toFixed(3)}</span>
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#8FA699] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#65B87A]" />
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[9.5px] font-medium ${hpiInfo.badgeClass}`}
                  >
                    {hpiInfo.label}
                  </span>
                  <span className="truncate text-[10.5px] text-[#DCEFE1]/80">
                    {getDistrictPrimaryIntervention(d)}
                  </span>
                </div>

                {isSelected && (
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-[#65B87A]/20 pt-2.5 text-[10.5px] tabular-nums">
                    <div>
                      <div className="text-[#8FA699]">Terbangun</div>
                      <div className="font-semibold text-[#F4F7F3]">
                        {d.urban.meanBuiltPercent.toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[#8FA699]">LST Maks</div>
                      <div className="font-semibold text-red-300">
                        {d.temperature.maximum.toFixed(1)}°C
                      </div>
                    </div>
                    <div>
                      <div className="text-[#8FA699]">Cakupan {scenario}</div>
                      <div className="font-semibold text-[#65B87A]">
                        {optStat.climoraCoveragePercent.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 2: TOP 5 PRIORITY CORRIDORS (ROADS) */}
      {tab === "roads" && (
        <div className="flex flex-col gap-2">
          {top5Roads.map((r) => (
            <button
              key={`${r.district}-${r.road_name}`}
              type="button"
              onClick={() => handleSelectRoad(r)}
              className="eco-card group w-full rounded-2xl p-3 text-left transition-all hover:bg-[#123D2B]/65 hover:border-[#65B87A]/35 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#101C17]/75 border border-[#65B87A]/25 text-[11px] font-bold text-[#65B87A] tabular-nums">
                    {String(r.road_rank).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-[#F4F7F3]">
                      {r.road_name}
                    </div>
                    <div className="text-[10.5px] text-[#8FA699]">
                      Kec. {r.district} · {r.priority_grids} grid prioritas
                    </div>
                  </div>
                </div>
                <Route className="h-3.5 w-3.5 shrink-0 text-[#65B87A]" />
              </div>

              <div className="mt-2 grid grid-cols-3 gap-1.5 text-[10.5px] tabular-nums">
                <div>
                  <span className="text-[#8FA699]">LST </span>
                  <strong className="text-orange-300">
                    {r.mean_lst_c.toFixed(1)}°C
                  </strong>
                </div>
                <div>
                  <span className="text-[#8FA699]">NDVI </span>
                  <strong className="text-[#65B87A]">
                    {r.mean_ndvi.toFixed(2)}
                  </strong>
                </div>
                <div>
                  <span className="text-[#8FA699]">HPI </span>
                  <strong className="text-[#F4F7F3]">
                    {r.mean_hpi.toFixed(3)}
                  </strong>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* TAB 3: TOP 5 EXACT 100M GRID LOCATIONS */}
      {tab === "locations" && (
        <div className="flex flex-col gap-2">
          {top5Locations.map((loc) => (
            <button
              key={loc.gridId}
              type="button"
              onClick={() => handleSelectLocation(loc)}
              className="eco-card group w-full rounded-2xl p-3 text-left transition-all hover:bg-[#123D2B]/65 hover:border-[#65B87A]/35 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-red-500/20 border border-red-400/35 text-[11px] font-bold text-red-200 tabular-nums">
                    {String(loc.rank).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-[#F4F7F3]">
                      {loc.roadName ?? loc.gridId}
                    </div>
                    <div className="truncate text-[10.5px] text-[#8FA699]">
                      Kec. {loc.districtName}
                      {loc.facilityName ? ` · ${loc.facilityName}` : ""}
                    </div>
                  </div>
                </div>
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#65B87A]" />
              </div>

              <div className="mt-2 flex items-center justify-between text-[10.5px] tabular-nums">
                <span className="text-red-300 font-semibold">
                  {loc.lst.toFixed(1)}°C
                </span>
                <span className="text-[#65B87A]">
                  NDVI {loc.ndvi.toFixed(2)}
                </span>
                <span className="text-[#F4F7F3]">
                  HPI {loc.hpi.toFixed(3)}
                </span>
                <span className="text-[#8FA699]">
                  {loc.selectionCount}/10 run
                </span>
              </div>

              <div className="mt-2 flex flex-wrap gap-1">
                {loc.interventionCodes.map((code) => (
                  <span
                    key={code}
                    className="rounded-md bg-[#123D2B] border border-[#65B87A]/25 px-1.5 py-0.5 text-[9.5px] text-[#DCEFE1]"
                  >
                    {core.interventionCatalog.catalog[code]?.name ?? code}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="rounded-xl bg-[#101C17]/65 border border-[#65B87A]/15 px-3 py-2 text-[10.5px] text-[#8FA699]">
        Peringkat dihitung dari 23.902 grid kandidat (100m) periode Juli–September
        2026. Klik titik mana saja pada peta untuk inspeksi langsung.
      </div>
    </div>
  );
}
