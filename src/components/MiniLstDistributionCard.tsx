"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MapPin, X } from "lucide-react";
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
}

interface MiniLstDistributionCardProps {
  activeZoneLabel?: string;
  activeZoneRange?: string;
  activeZoneColor?: string;
  isZoneFiltered: boolean;
}

export function MiniLstDistributionCard({
  activeZoneLabel,
  activeZoneRange,
  activeZoneColor,
  isZoneFiltered,
}: MiniLstDistributionCardProps) {
  const {
    core,
    lstRangeFilter,
    setLstRangeFilter,
    setSelectedDistrictId,
    setSelectedGrid,
    requestFlyTo,
  } = useClimora();

  const [dist, setDist] = useState<DistributionsData | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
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

  const bins = useMemo(() => {
    const raw = dist?.temperature ?? [];
    const maxCount = Math.max(1, ...raw.map((b) => b.count));
    return raw.map((b, idx) => {
      const mid = (b.min + b.max) / 2;
      return {
        binIndex: idx,
        min: b.min,
        max: b.max,
        range: `${b.min.toFixed(1)}–${b.max.toFixed(1)}°C`,
        count: b.count,
        pctHeight: Math.max(16, Math.round((b.count / maxCount) * 100)),
        color: classifyTemp(mid).color,
      };
    });
  }, [dist]);

  const matchedData = useMemo(() => {
    if (!lstRangeFilter || !allGrids) return null;
    const isLastBin = lstRangeFilter.binIndex === bins.length - 1;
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

    return {
      totalMatched: hits.length,
      topDistricts,
      sampleRows: hits.slice(0, 10),
    };
  }, [lstRangeFilter, allGrids, districtNameMap, bins.length]);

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

  const toggleBin = (idx: number) => {
    const b = bins[idx];
    if (!b) return;
    if (lstRangeFilter?.binIndex === idx) {
      setLstRangeFilter(null);
    } else {
      setLstRangeFilter({
        binIndex: idx,
        min: b.min,
        max: b.max,
        label: b.range,
        color: b.color,
        count: b.count,
      });
    }
  };

  const handleInspectMatched = async (item: EnrichedMatchedGrid) => {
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
      // ignore
    }
  };

  const hottestIdx = bins.length - 1;
  const hottestBin = hottestIdx >= 0 ? bins[hottestIdx] : null;
  const hoveredBin = hoveredIdx !== null ? bins[hoveredIdx] : null;

  return (
    <div className="relative w-full lg:w-[346px] xl:w-[368px]">
      {/* Compact Results Popover directly ABOVE the mini graph when a bar is clicked */}
      <AnimatePresence>
        {lstRangeFilter && (
          <motion.div
            key="mini-lst-results"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18 }}
            className="eco-glass !bg-[#101C17]/95 absolute bottom-[calc(100%+8px)] left-0 right-0 z-40 rounded-2xl p-2.5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/75"
                  style={{ backgroundColor: lstRangeFilter.color }}
                />
                <span className="truncate text-[10.5px] font-semibold text-[#F4F7F3]">
                  Titik {lstRangeFilter.label}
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
                className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#123D2B]/80 px-2 py-0.5 text-[9.5px] text-[#DCEFE1] hover:bg-[#198754] cursor-pointer"
              >
                <X className="h-2.5 w-2.5" />
                Reset
              </button>
            </div>

            {loadingGrids && !matchedData ? (
              <div className="mt-2 text-[10px] text-[#8FA699]">
                Menyorot lokasi di peta Palembang...
              </div>
            ) : matchedData ? (
              <>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {matchedData.topDistricts.map((d) => (
                    <span
                      key={d.districtId}
                      className="rounded-md bg-[#123D2B]/65 border border-[#65B87A]/20 px-1.5 py-0.5 text-[9px] text-[#DCEFE1]"
                    >
                      {d.districtName}{" "}
                      <span className="font-semibold text-[#65B87A]">
                        ({d.count})
                      </span>
                    </span>
                  ))}
                </div>
                <div className="mt-1.5 max-h-36 space-y-1 overflow-y-auto pr-0.5 eco-scroll">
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
                          handleInspectMatched({
                            lon,
                            lat,
                            lst,
                            ndvi,
                            districtId,
                            districtName,
                            gridId,
                          })
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-xl bg-[#123D2B]/45 border border-[#65B87A]/14 px-2 py-1 text-left transition-colors hover:border-[#65B87A]/50 hover:bg-[#123D2B]/85 cursor-pointer"
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <MapPin className="h-3 w-3 shrink-0 text-[#65B87A]" />
                          <div className="min-w-0">
                            <div className="truncate text-[10px] font-medium text-[#F4F7F3]">
                              {title}
                            </div>
                            <div className="truncate text-[8.5px] text-[#8FA699]">
                              {districtName} · {gridId}
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right tabular-nums">
                          <div className="text-[10px] font-semibold text-red-300">
                            {lst.toFixed(2)}°C
                          </div>
                          <div className="text-[8.5px] text-[#8FA699]">
                            NDVI {ndvi != null ? ndvi.toFixed(2) : "-"}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slim Companion Mini-Graph + Degree Scale Card (Sits right beside bottom-left temperature dock!) */}
      <div className="eco-glass !bg-[#101C17]/90 rounded-2xl px-2.5 py-2">
        <div className="mb-1 flex items-center justify-between gap-1.5">
          <span className="truncate text-[9.5px] font-medium text-[#DCEFE1]">
            {hoveredBin ? (
              <span className="tabular-nums text-[#F4F7F3]">
                {hoveredBin.range} ·{" "}
                <strong className="text-[#65B87A]">
                  {hoveredBin.count.toLocaleString("id-ID")} grid
                </strong>
              </span>
            ) : isZoneFiltered && activeZoneLabel ? (
              <span className="tabular-nums">
                Zona{" "}
                <strong style={{ color: activeZoneColor }}>
                  {activeZoneLabel}
                </strong>{" "}
                ({activeZoneRange})
              </span>
            ) : (
              "Distribusi & Skala LST · 28.6°–45.0°C"
            )}
          </span>

          {hottestBin && (
            <button
              type="button"
              onClick={() => toggleBin(hottestIdx)}
              className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[8.5px] font-semibold transition-colors cursor-pointer ${
                lstRangeFilter?.binIndex === hottestIdx
                  ? "bg-red-600 border-red-300 text-white"
                  : "bg-red-950/60 border-red-400/40 text-red-200 hover:bg-red-900/75"
              }`}
              title="Klik untuk menyorot 20 titik suhu ekstrem mendekati 45°C"
            >
              ≥44.2°C ({hottestBin.count})
            </button>
          )}
        </div>

        {/* Crisp 20-bar interactive mini distribution chart (doubles as visual color scale!) */}
        <div
          className="flex h-[26px] w-full items-end gap-[2px]"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {bins.map((b, idx) => {
            const isSelected = lstRangeFilter?.binIndex === idx;
            const dimmed = lstRangeFilter !== null && !isSelected;
            return (
              <button
                key={b.binIndex}
                type="button"
                onClick={() => toggleBin(idx)}
                onMouseEnter={() => setHoveredIdx(idx)}
                title={`${b.range} (${b.count.toLocaleString("id-ID")} grid) — Klik untuk sorot di peta`}
                className="group flex h-full flex-1 items-end focus:outline-none cursor-pointer"
              >
                <span
                  className={`block w-full rounded-t-[2px] transition-all duration-150 group-hover:brightness-125 ${
                    isSelected ? "ring-1 ring-white" : ""
                  }`}
                  style={{
                    height: `${b.pctHeight}%`,
                    backgroundColor: b.color,
                    opacity: dimmed ? 0.28 : 0.96,
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Clean compact degree scale ticks directly below mini bars */}
        <div className="mt-1 flex justify-between text-[8.5px] tabular-nums text-[#8FA699]">
          <span>28.6° Dingin</span>
          <span>34° Sedang</span>
          <span>39° Panas</span>
          <span>45.0° Ekstrem</span>
        </div>
      </div>
    </div>
  );
}
