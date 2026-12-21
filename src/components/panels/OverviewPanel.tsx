"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  Flame,
  Grid3X3,
  MapPin,
  Scale,
  Trees,
  X,
} from "lucide-react";
import { useClimora } from "@/components/ClimoraProvider";
import {
  classifyTemp,
  loadAllGridLst,
  loadDistrictDetails,
  loadDistrictGrids,
  loadDistributionsData,
} from "@/lib/climora-data";
import type {
  AllGridLstTuple,
  DistributionsData,
  GridProperties,
} from "@/types/climora";

interface EnrichedMatchedGrid {
  lon: number;
  lat: number;
  lst: number;
  ndvi: number | null;
  districtId: string;
  districtName: string;
  gridId: string;
  roadName: string | null;
  facilityName: string | null;
}

export function OverviewPanel() {
  const {
    core,
    selectNavPanel,
    lstRangeFilter,
    setLstRangeFilter,
    setSelectedDistrictId,
    setSelectedGrid,
    requestFlyTo,
  } = useClimora();
  const [dist, setDist] = useState<DistributionsData | null>(null);
  const [allGrids, setAllGrids] = useState<AllGridLstTuple[] | null>(null);
  const [loadingGrids, setLoadingGrids] = useState(false);
  const [roadLookup, setRoadLookup] = useState<
    Record<string, { road: string | null; facility: string | null }>
  >({});

  useEffect(() => {
    loadDistributionsData()
      .then((d) => setDist(d))
      .catch(() => {});
  }, []);

  // Lazy-load all 37,468 real LST grid coordinates when user activates a thermal bar filter
  useEffect(() => {
    if (!lstRangeFilter || allGrids) return;
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (!cancelled) setLoadingGrids(true);
        return loadAllGridLst();
      })
      .then((rows) => {
        if (cancelled) return;
        setAllGrids(rows);
        setLoadingGrids(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingGrids(false);
      });
    return () => {
      cancelled = true;
    };
  }, [lstRangeFilter, allGrids]);

  const districtNameMap = useMemo(() => {
    const map = new Map<string, string>();
    if (core) {
      for (const d of core.districtsData.districts) {
        map.set(d.districtId, d.districtName);
      }
    }
    return map;
  }, [core]);

  const tempHistogram = useMemo(
    () =>
      dist?.temperature.map((b, idx) => {
        const mid = (b.min + b.max) / 2;
        return {
          binIndex: idx,
          min: b.min,
          max: b.max,
          label: `${mid.toFixed(0)}°`,
          range: `${b.min.toFixed(1)}–${b.max.toFixed(1)}°C`,
          count: b.count,
          color: classifyTemp(mid).color,
        };
      }) ?? [],
    [dist]
  );

  // Compute exact real matching grids for the clicked temperature bar
  const matchedData = useMemo(() => {
    if (!lstRangeFilter || !allGrids) return null;
    const isLastBin = lstRangeFilter.binIndex === tempHistogram.length - 1;
    const hits: AllGridLstTuple[] = [];
    const byDistrict = new Map<string, number>();

    for (const row of allGrids) {
      const lst = row[2];
      const inRange = isLastBin
        ? lst >= lstRangeFilter.min && lst <= lstRangeFilter.max + 0.01
        : lst >= lstRangeFilter.min && lst < lstRangeFilter.max;
      if (inRange) {
        hits.push(row);
        byDistrict.set(row[4], (byDistrict.get(row[4]) ?? 0) + 1);
      }
    }

    const topDistricts = Array.from(byDistrict.entries())
      .map(([dId, cnt]) => ({
        districtId: dId,
        districtName: districtNameMap.get(dId) ?? dId,
        count: cnt,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    // Rows in allGrids are already sorted descending by LST (hottest first!)
    const sampleRows = hits.slice(0, 12);

    return {
      totalMatched: hits.length,
      topDistricts,
      sampleRows,
    };
  }, [lstRangeFilter, allGrids, districtNameMap, tempHistogram.length]);

  // Lazy-enrich road & facility names for the displayed top 12 matching locations
  useEffect(() => {
    if (!matchedData || matchedData.sampleRows.length === 0) return;
    let cancelled = false;
    const uniqueDistricts = Array.from(
      new Set(matchedData.sampleRows.map((r) => r[4]))
    );
    Promise.all(
      uniqueDistricts.map(async (dId) => {
        try {
          return await loadDistrictDetails(dId);
        } catch {
          return null;
        }
      })
    ).then((files) => {
      if (cancelled) return;
      const next: Record<
        string,
        { road: string | null; facility: string | null }
      > = {};
      for (const f of files) {
        if (!f) continue;
        for (const r of matchedData.sampleRows) {
          const rec = f.locations[r[5]];
          if (rec) {
            next[r[5]] = {
              road: rec.road.name,
              facility: rec.nearestFacility.name,
            };
          }
        }
      }
      setRoadLookup(next);
    });
    return () => {
      cancelled = true;
    };
  }, [matchedData]);

  if (!core) return null;
  const { overview } = core;

  const toggleBinByIndex = (idx: number) => {
    const bin = tempHistogram[idx];
    if (!bin) return;
    if (lstRangeFilter?.binIndex === idx) {
      setLstRangeFilter(null);
    } else {
      setLstRangeFilter({
        binIndex: idx,
        min: bin.min,
        max: bin.max,
        label: bin.range,
        color: bin.color,
        count: bin.count,
      });
    }
  };

  const handleInspectMatchedGrid = async (item: EnrichedMatchedGrid) => {
    setSelectedDistrictId(item.districtId);
    requestFlyTo({
      coordinates: [item.lon, item.lat],
      zoom: 15.6,
      pitch: 42,
      bearing: 0,
    });
    try {
      const [gridsGeo, detailsFile] = await Promise.all([
        loadDistrictGrids(item.districtId),
        loadDistrictDetails(item.districtId),
      ]);
      const found = gridsGeo.features.find(
        (f) => f.properties.gridId === item.gridId
      );
      if (found) {
        const p = found.properties as GridProperties;
        setSelectedGrid({
          gridId: p.gridId,
          districtId: p.districtId,
          districtName: item.districtName,
          coordinates: [item.lon, item.lat],
          lst: p.lst,
          ndvi: p.ndvi,
          hai: p.hai,
          hpi: p.hpi,
          tree: p.tree,
          built: p.built,
          open: p.open,
          water: p.water,
          populationDensity: p.populationDensity,
          eligible: p.eligible,
          detail: detailsFile.locations[p.gridId] ?? null,
        });
      }
    } catch {
      // ignore transient error
    }
  };

  const hottestBinIdx = tempHistogram.length - 1;
  const hottestBin = hottestBinIdx >= 0 ? tempHistogram[hottestBinIdx] : null;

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

      {/* Interactive Real LST Distribution Bar Chart */}
      <div className="eco-card rounded-2xl p-3">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-semibold text-[#F4F7F3]">
            Distribusi LST (37.468 Grid Valid)
          </span>
          {hottestBin && (
            <button
              type="button"
              onClick={() => toggleBinByIndex(hottestBinIdx)}
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] font-semibold transition-colors cursor-pointer ${
                lstRangeFilter?.binIndex === hottestBinIdx
                  ? "bg-red-600/85 border-red-300 text-white"
                  : "bg-red-950/55 border-red-400/35 text-red-200 hover:bg-red-900/60"
              }`}
              title="Sorot seluruh lokasi ekstrem mendekati 45°C di peta"
            >
              ≥44.2°C ({hottestBin.count})
            </button>
          )}
        </div>
        <div className="mb-2 text-[9.5px] text-[#8FA699]">
          Klik batang suhu mana saja untuk menyorot lokasinya di peta Palembang
        </div>

        <div className="h-36 w-full cursor-pointer">
          {tempHistogram.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={tempHistogram}
                margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
                onClick={(state) => {
                  const idx = Number(state?.activeTooltipIndex);
                  if (!Number.isNaN(idx) && idx >= 0) {
                    toggleBinByIndex(idx);
                  }
                }}
              >
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#8FA699", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval={2}
                />
                <YAxis
                  tick={{ fill: "#8FA699", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(101, 184, 122, 0.14)" }}
                  contentStyle={{
                    backgroundColor: "#101C17",
                    border: "1px solid rgba(101, 184, 122, 0.35)",
                    borderRadius: "10px",
                    fontSize: "11px",
                    color: "#F4F7F3",
                  }}
                  formatter={(value) => [
                    `${Number(value).toLocaleString("id-ID")} grid (klik untuk peta)`,
                    "Jumlah",
                  ]}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.range ?? ""
                  }
                />
                <Bar
                  dataKey="count"
                  radius={[3, 3, 0, 0]}
                  minPointSize={5}
                  onClick={(_data, idx) => {
                    if (typeof idx === "number") toggleBinByIndex(idx);
                  }}
                >
                  {tempHistogram.map((entry, idx) => {
                    const isSelected = lstRangeFilter?.binIndex === idx;
                    const dimmed = lstRangeFilter !== null && !isSelected;
                    return (
                      <Cell
                        key={`lst-bin-${idx}`}
                        fill={entry.color}
                        fillOpacity={dimmed ? 0.3 : 1}
                        stroke={isSelected ? "#F4F7F3" : "none"}
                        strokeWidth={isSelected ? 1.4 : 0}
                        className="cursor-pointer"
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[#8FA699]">
              Memuat grafik distribusi...
            </div>
          )}
        </div>

        {/* Interactive Thermal Filter Location Results */}
        {lstRangeFilter && (
          <div className="mt-2.5 border-t border-[#65B87A]/18 pt-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/70"
                  style={{ backgroundColor: lstRangeFilter.color }}
                />
                <span className="truncate text-[10.5px] font-semibold text-[#F4F7F3]">
                  Lokasi {lstRangeFilter.label}
                </span>
                <span className="shrink-0 text-[9.5px] tabular-nums text-[#8FA699]">
                  (
                  {(
                    matchedData?.totalMatched ?? lstRangeFilter.count
                  ).toLocaleString("id-ID")}{" "}
                  grid)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLstRangeFilter(null)}
                className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#101C17]/80 px-2 py-0.5 text-[9.5px] text-[#DCEFE1]/80 hover:text-white cursor-pointer"
              >
                <X className="h-2.5 w-2.5" />
                Reset
              </button>
            </div>

            {loadingGrids && !matchedData ? (
              <div className="mt-2 text-[10px] text-[#8FA699]">
                Menyorot koordinat grid pada peta Palembang...
              </div>
            ) : matchedData ? (
              <>
                {/* Top Districts Distribution Pills */}
                <div className="mt-2 flex flex-wrap gap-1">
                  {matchedData.topDistricts.map((d) => (
                    <span
                      key={d.districtId}
                      className="rounded-md bg-[#101C17]/75 border border-[#65B87A]/18 px-1.5 py-0.5 text-[9.5px] text-[#DCEFE1]/90"
                    >
                      {d.districtName}{" "}
                      <span className="font-semibold text-[#65B87A]">
                        ({d.count})
                      </span>
                    </span>
                  ))}
                </div>

                {/* Clickable Exact Grid List (sorted hottest first) */}
                <div className="mt-2 max-h-40 space-y-1 overflow-y-auto pr-0.5 eco-scroll">
                  {matchedData.sampleRows.map((row) => {
                    const [lon, lat, lst, ndvi, districtId, gridId] = row;
                    const districtName =
                      districtNameMap.get(districtId) ?? districtId;
                    const meta = roadLookup[gridId];
                    const title =
                      meta?.road ?? meta?.facility ?? `Kec. ${districtName}`;
                    return (
                      <button
                        key={gridId}
                        type="button"
                        onClick={() =>
                          handleInspectMatchedGrid({
                            lon,
                            lat,
                            lst,
                            ndvi,
                            districtId,
                            districtName,
                            gridId,
                            roadName: meta?.road ?? null,
                            facilityName: meta?.facility ?? null,
                          })
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-xl bg-[#101C17]/75 border border-[#65B87A]/12 px-2.5 py-1.5 text-left transition-colors hover:border-[#65B87A]/45 hover:bg-[#123D2B]/70 cursor-pointer"
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <MapPin className="h-3 w-3 shrink-0 text-[#65B87A]" />
                          <div className="min-w-0">
                            <div className="truncate text-[10.5px] font-medium text-[#F4F7F3]">
                              {title}
                            </div>
                            <div className="truncate text-[9px] text-[#8FA699]">
                              {districtName} · {gridId}
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right tabular-nums">
                          <div className="text-[10.5px] font-semibold text-red-300">
                            {lst.toFixed(2)}°C
                          </div>
                          <div className="text-[9px] text-[#8FA699]">
                            NDVI {ndvi != null ? ndvi.toFixed(2) : "-"}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null}
          </div>
        )}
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
