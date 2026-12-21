"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Box,
  Camera,
  Compass,
  Flame,
  Globe2,
  Grid2x2,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trees,
  X,
} from "lucide-react";
import { ClimoraLogo } from "@/components/ClimoraLogo";
import { useClimora } from "@/components/ClimoraProvider";
import {
  loadDistrictDetails,
  loadDistrictGrids,
  loadSearchIndex,
} from "@/lib/climora-data";
import { PALEMBANG_PHOTO_SPOTS } from "@/lib/palembang-photos";
import type { MapEngineHandle } from "@/components/ClimoraMapEngine";
import type { MapLayerId, SearchItem } from "@/types/climora";

const LAYER_OPTIONS: {
  id: MapLayerId;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "lst", short: "LST", icon: Flame },
  { id: "ndvi", short: "NDVI", icon: Trees },
  { id: "landcover", short: "Lahan", icon: Layers },
  { id: "hpi", short: "Prioritas", icon: Compass },
  { id: "interventions", short: "Intervensi", icon: Sparkles },
];

interface MapFloatingHudProps {
  mapHandleRef: React.MutableRefObject<MapEngineHandle | null>;
}

export function MapFloatingHud({ mapHandleRef }: MapFloatingHudProps) {
  const {
    core,
    viewMode,
    returnToGlobe,
    activeLayer,
    setActiveLayer,
    basemap,
    setBasemap,
    is3DMode,
    setIs3DMode,
    heatmapOpacity,
    setHeatmapOpacity,
    showDistrictBorders,
    setShowDistrictBorders,
    scenario,
    strategy,
    interventionFilter,
    selectedDistrictId,
    setSelectedDistrictId,
    selectedGrid,
    setSelectedGrid,
    requestFlyTo,
    panelOpen,
  } = useClimora();

  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchItems, setSearchItems] = useState<SearchItem[]>([]);
  const [layerExpanded, setLayerExpanded] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!searchFocused || searchItems.length > 0) return;
    loadSearchIndex()
      .then((idx) => setSearchItems(idx.items))
      .catch(() => {});
  }, [searchFocused, searchItems.length]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || searchItems.length === 0) return [];
    const matched: SearchItem[] = [];
    for (const item of searchItems) {
      if (
        item.searchText.includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.districtName.toLowerCase().includes(q)
      ) {
        matched.push(item);
        if (matched.length >= 8) break;
      }
    }
    return matched;
  }, [query, searchItems]);

  const handleSelectSearchItem = async (item: SearchItem) => {
    setQuery(item.name);
    setSearchFocused(false);
    setSelectedDistrictId(item.districtId);

    if (item.bounds) {
      requestFlyTo({ bounds: item.bounds, pitch: is3DMode ? 58 : 30 });
    } else {
      requestFlyTo({
        coordinates: item.coordinates,
        zoom: is3DMode ? 15.65 : item.zoom || 15,
        pitch: is3DMode ? 62 : 34,
        bearing: is3DMode ? -24 : 0,
      });
    }

    if (item.gridId) {
      try {
        const [grids, details] = await Promise.all([
          loadDistrictGrids(item.districtId),
          loadDistrictDetails(item.districtId),
        ]);
        const found = grids.features.find(
          (f) => f.properties.gridId === item.gridId
        );
        if (found) {
          const p = found.properties;
          setSelectedGrid({
            gridId: p.gridId,
            districtId: p.districtId,
            districtName: item.districtName,
            coordinates: item.coordinates,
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
            detail: details.locations[p.gridId] ?? null,
          });
        }
      } catch {
        // ignore
      }
    }
  };

  const sortedDistricts = useMemo(() => {
    if (!core) return [];
    return [...core.districtsData.districts].sort(
      (a, b) => b.priority.meanHPI - a.priority.meanHPI
    );
  }, [core]);

  const activeFocusDistrictId = selectedDistrictId ?? "PLG_06";
  const activeFocusDistrict = useMemo(
    () =>
      sortedDistricts.find((d) => d.districtId === activeFocusDistrictId) ??
      sortedDistricts[0] ??
      null,
    [sortedDistricts, activeFocusDistrictId]
  );

  const handleSelectGridDistrict = (districtId: string) => {
    setSelectedDistrictId(districtId);
    const feat = core?.districtCentersGeo.features.find(
      (f) => f.properties.districtId === districtId
    );
    const coords = feat?.geometry.coordinates as [number, number] | undefined;
    if (coords) {
      requestFlyTo({
        coordinates: coords,
        zoom: 13.8,
        pitch: 0,
        bearing: 0,
      });
    }
  };

  if (viewMode !== "dashboard" || !core) return null;

  const isGridMode = basemap === "grid" && !is3DMode;
  const rightPanelVisible = panelOpen || Boolean(selectedGrid);

  return (
    <>
      {/* TOP-LEFT COMPACT BAR: Brand Logo + Search + Satelit | Peta | 3D */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08 }}
        className="pointer-events-none fixed top-3.5 left-3.5 right-3.5 sm:right-auto z-20 flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          onClick={returnToGlobe}
          title="Kembali ke Globe 3D"
          className="pointer-events-auto eco-glass flex h-9 items-center rounded-full px-3 transition-colors hover:border-[#65B87A]/45 cursor-pointer"
        >
          <ClimoraLogo size="sm" />
        </button>

        {/* Compact Search Pill */}
        <div
          ref={searchBoxRef}
          className="pointer-events-auto relative flex-1 sm:flex-none sm:w-[232px] md:w-[260px]"
        >
          <div className="eco-glass flex h-9 items-center gap-2 rounded-full px-3 transition-colors focus-within:border-[#65B87A]/45">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#65B87A]" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari jalan, fasilitas, kecamatan…"
              className="w-full bg-transparent text-[11.5px] text-[#F4F7F3] placeholder:text-[#8FA699] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-[#8FA699] hover:text-[#F4F7F3] cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <AnimatePresence>
            {searchFocused && query.trim().length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="eco-glass absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-64 overflow-y-auto rounded-2xl p-1 eco-scroll"
              >
                {searchResults.length === 0 ? (
                  <div className="px-3 py-2 text-[11px] text-[#8FA699]">
                    Lokasi tidak ditemukan pada indeks Palembang.
                  </div>
                ) : (
                  searchResults.map((item, idx) => (
                    <button
                      key={`${item.type}-${item.name}-${idx}`}
                      type="button"
                      onClick={() => handleSelectSearchItem(item)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition-colors hover:bg-[#123D2B]/75 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[11.5px] font-medium text-[#F4F7F3]">
                          {item.name}
                        </div>
                        <div className="truncate text-[10px] text-[#8FA699]">
                          Kec. {item.districtName}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-[#123D2B] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#65B87A]">
                        {item.type === "district"
                          ? "Kec"
                          : item.type === "road"
                            ? "Jalan"
                            : "POI"}
                      </span>
                    </button>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Segmented View Pill: Grid | Satelit | Peta | 3D */}
        <div className="pointer-events-auto flex eco-glass h-9 items-center gap-0.5 rounded-full p-1">
          <button
            type="button"
            aria-pressed={isGridMode}
            onClick={() => {
              setBasemap("grid");
              setIs3DMode(false);
              if (!selectedDistrictId) {
                setSelectedDistrictId("PLG_06");
              }
            }}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-colors cursor-pointer ${
              isGridMode
                ? "bg-[#198754] text-[#F4F7F3] shadow-sm"
                : "text-[#DCEFE1]/80 hover:text-[#F4F7F3]"
            }`}
            title="Mode Fokus Grid 100m×100m per Kecamatan"
          >
            <Grid2x2 className="h-3 w-3" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setBasemap("satellite");
              setIs3DMode(false);
            }}
            className={`rounded-full px-2.5 py-1 text-[10.5px] font-medium transition-colors cursor-pointer ${
              !is3DMode && basemap === "satellite"
                ? "bg-[#198754] text-[#F4F7F3]"
                : "text-[#DCEFE1]/75 hover:text-[#F4F7F3]"
            }`}
          >
            Satelit
          </button>
          <button
            type="button"
            onClick={() => {
              setBasemap("street");
              setIs3DMode(false);
            }}
            className={`rounded-full px-2.5 py-1 text-[10.5px] font-medium transition-colors cursor-pointer ${
              !is3DMode && basemap === "street"
                ? "bg-[#198754] text-[#F4F7F3]"
                : "text-[#DCEFE1]/75 hover:text-[#F4F7F3]"
            }`}
          >
            Peta
          </button>
          <button
            type="button"
            aria-pressed={is3DMode}
            onClick={() => {
              if (is3DMode) {
                setIs3DMode(false);
              } else {
                setBasemap("satellite");
                setIs3DMode(true);
              }
            }}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-colors cursor-pointer ${
              is3DMode
                ? "bg-[#65B87A] text-[#101C17] shadow-sm"
                : "text-[#DCEFE1]/80 hover:text-[#F4F7F3]"
            }`}
            title="Mode Bangunan 3D & Foto Lokasi Palembang"
          >
            <Box className="h-3 w-3" />
            <span>3D</span>
          </button>
        </div>
      </motion.div>

      {/* VERTICAL COMPACT MAP CONTROL STACK (cleanly shifted left of right panel/inspector) */}
      <motion.div
        initial={{ opacity: 0, x: 8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.35, delay: 0.12 }}
        className={`fixed top-3.5 z-20 hidden sm:flex flex-col gap-1.5 transition-all duration-300 ${
          rightPanelVisible ? "right-[368px] lg:right-[386px]" : "right-3.5"
        }`}
      >
        <div className="eco-glass flex flex-col overflow-hidden rounded-full p-1">
          <button
            type="button"
            onClick={returnToGlobe}
            title="Kembali ke Globe 3D"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#DCEFE1] transition-colors hover:bg-[#198754]/35 hover:text-white cursor-pointer"
          >
            <Globe2 className="h-3.5 w-3.5" />
          </button>
          <div className="mx-1.5 my-0.5 h-px bg-[#65B87A]/15" />
          <button
            type="button"
            onClick={() => mapHandleRef.current?.zoomIn()}
            title="Perbesar peta"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#DCEFE1] transition-colors hover:bg-[#123D2B]/80 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => mapHandleRef.current?.zoomOut()}
            title="Perkecil peta"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#DCEFE1] transition-colors hover:bg-[#123D2B]/80 cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => mapHandleRef.current?.resetPalembang()}
            title="Reset tampilan seluruh Palembang"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#DCEFE1] transition-colors hover:bg-[#123D2B]/80 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
          <div className="mx-1.5 my-0.5 h-px bg-[#65B87A]/15" />
          <button
            type="button"
            onClick={() => setShowDistrictBorders(!showDistrictBorders)}
            title="Tampilkan/Sembunyikan Batas 18 Kecamatan"
            className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${
              showDistrictBorders
                ? "bg-[#198754]/35 text-[#DCEFE1]"
                : "text-[#8FA699] hover:bg-[#123D2B]/70"
            }`}
          >
            <Layers className="h-3 w-3" />
          </button>
        </div>
      </motion.div>

      {/* BOTTOM-LEFT: Compact Layer Switcher + Dynamic Legend + Optional 3D Photo Spot Strip */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.12 }}
        className="fixed bottom-3.5 left-3.5 z-20 flex flex-col gap-2 max-w-[calc(100vw-28px)] sm:max-w-[432px]"
      >
        {/* Grid 100m Focus District Switcher Strip (active in Grid Mode) */}
        <AnimatePresence>
          {isGridMode && (
            <motion.div
              key="grid-focus-strip"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.2 }}
              className="eco-glass !bg-[#101C17]/92 rounded-2xl p-2"
            >
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#65B87A]">
                  <Grid2x2 className="h-2.5 w-2.5" />
                  Fokus Grid 100m ·{" "}
                  {activeFocusDistrict?.districtName ?? "Ilir Timur I"}
                </span>
                <span className="text-[9px] tabular-nums text-[#8FA699]">
                  {activeFocusDistrict
                    ? `${activeFocusDistrict.totalGrid.toLocaleString("id-ID")} sel`
                    : "18 kec"}
                </span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 eco-scroll">
                {sortedDistricts.map((dist, idx) => {
                  const active = dist.districtId === activeFocusDistrictId;
                  return (
                    <button
                      key={dist.districtId}
                      type="button"
                      onClick={() => handleSelectGridDistrict(dist.districtId)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2 py-1 text-[10px] font-medium transition-all cursor-pointer ${
                        active
                          ? "bg-[#198754]/90 border-[#65B87A] text-white"
                          : "bg-[#101C17]/65 border-[#65B87A]/18 text-[#DCEFE1]/85 hover:bg-[#123D2B]/80"
                      }`}
                    >
                      {idx < 5 && (
                        <span
                          className={`text-[8.5px] font-bold tabular-nums ${
                            active ? "text-[#DCEFE1]" : "text-[#65B87A]"
                          }`}
                        >
                          0{idx + 1}
                        </span>
                      )}
                      <span className="whitespace-nowrap">
                        {dist.districtName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3D Mode Quick Photo-Pinned Landmarks Strip (Google Maps-style spot hopper) */}
        <AnimatePresence>
          {is3DMode && (
            <motion.div
              key="photo-spot-strip"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.2 }}
              className="eco-glass !bg-[#101C17]/92 rounded-2xl p-2"
            >
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#65B87A]">
                  <Camera className="h-2.5 w-2.5" />
                  Jelajah Titik Foto 3D Palembang
                </span>
                <span className="text-[9px] text-[#8FA699]">
                  {PALEMBANG_PHOTO_SPOTS.length} lokasi
                </span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 eco-scroll">
                {PALEMBANG_PHOTO_SPOTS.map((spot) => {
                  const active = selectedGrid?.gridId === spot.gridId;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => mapHandleRef.current?.focusPhotoSpot(spot)}
                      className={`group flex shrink-0 items-center gap-1.5 rounded-xl border px-1.5 py-1 text-left transition-all cursor-pointer ${
                        active
                          ? "bg-[#198754]/90 border-[#65B87A] text-white"
                          : "bg-[#101C17]/65 border-[#65B87A]/18 text-[#DCEFE1]/85 hover:bg-[#123D2B]/80"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={spot.photoUrl}
                        alt={spot.shortLabel}
                        className="h-6 w-8 rounded-md object-cover shrink-0"
                      />
                      <span className="text-[10px] font-medium whitespace-nowrap pr-1">
                        {spot.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Single-Row Layer Pills + Legend */}
        <div className="eco-glass rounded-2xl p-2 sm:w-[404px]">
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1">
            {LAYER_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = activeLayer === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setActiveLayer(opt.id)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium transition-all cursor-pointer ${
                    active
                      ? "bg-[#198754] text-[#F4F7F3]"
                      : "text-[#DCEFE1]/75 hover:bg-[#123D2B]/80 hover:text-[#F4F7F3]"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{opt.short}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setLayerExpanded((p) => !p)}
              className="ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] tabular-nums text-[#8FA699] hover:bg-[#123D2B]/70 hover:text-[#DCEFE1] cursor-pointer"
              title="Atur opasitas layer"
            >
              {Math.round(heatmapOpacity * 100)}%
            </button>
          </div>

          {layerExpanded && (
            <div className="mt-2 flex items-center gap-2.5 border-t border-[#65B87A]/15 pt-1.5 px-1">
              <span className="text-[10px] text-[#8FA699]">Opasitas</span>
              <input
                type="range"
                min={0.15}
                max={1}
                step={0.05}
                value={heatmapOpacity}
                onChange={(e) => setHeatmapOpacity(Number(e.target.value))}
                className="eco-range flex-1"
              />
              <span className="text-[10px] tabular-nums text-[#DCEFE1]">
                {Math.round(heatmapOpacity * 100)}%
              </span>
            </div>
          )}

          {/* Dynamic Scientific Legend */}
          <div className="mt-2 border-t border-[#65B87A]/15 pt-1.5 px-1">
            {activeLayer === "lst" && (
              <div>
                <div className="mb-1 flex items-center justify-between text-[9.5px]">
                  <span className="font-medium text-[#DCEFE1]">
                    Suhu Permukaan (LST 2026) · Landsat 8/9
                  </span>
                  <span className="tabular-nums text-[#8FA699]">
                    28.6°C – 45.0°C
                  </span>
                </div>
                <div
                  className="h-1.5 w-full rounded-full"
                  style={{
                    background:
                      "linear-gradient(90deg, #1E3A8A 0%, #06B6D4 18%, #22C55E 36%, #EAB308 54%, #F97316 72%, #EF4444 88%, #7F1D1D 100%)",
                  }}
                />
                <div className="mt-1 flex justify-between text-[9px] text-[#8FA699]">
                  <span>Sangat Sejuk</span>
                  <span>Sedang</span>
                  <span>Hangat</span>
                  <span>Panas</span>
                  <span>Ekstrem</span>
                </div>
              </div>
            )}

            {activeLayer === "ndvi" && (
              <div>
                <div className="mb-1 flex items-center justify-between text-[9.5px]">
                  <span className="font-medium text-[#DCEFE1]">
                    Indeks Vegetasi (NDVI 2026) · Sentinel-2
                  </span>
                  <span className="tabular-nums text-[#8FA699]">
                    −0.49 – 0.82
                  </span>
                </div>
                <div
                  className="h-1.5 w-full rounded-full"
                  style={{
                    background:
                      "linear-gradient(90deg, #0C4A6E 0%, #92400E 25%, #D97706 45%, #EAB308 62%, #65B87A 82%, #15803D 100%)",
                  }}
                />
                <div className="mt-1 flex justify-between text-[9px] text-[#8FA699]">
                  <span>Air</span>
                  <span>Terbangun</span>
                  <span>Rendah</span>
                  <span>Sedang</span>
                  <span>Vegetasi Rapat</span>
                </div>
              </div>
            )}

            {activeLayer === "landcover" && (
              <div>
                <div className="mb-1 flex items-center justify-between text-[9.5px]">
                  <span className="font-medium text-[#DCEFE1]">
                    Lapisan Permukaan · ESA WorldCover 2021
                  </span>
                  <span className="text-[#8FA699]">100m</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[9.5px] text-[#DCEFE1]/85">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#DC534B]" />
                    Terbangun
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#198754]" />
                    Pepohonan
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D9A441]" />
                    Terbuka
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#1D84B5]" />
                    Air
                  </span>
                </div>
              </div>
            )}

            {activeLayer === "hpi" && (
              <div>
                <div className="mb-1 flex items-center justify-between text-[9.5px]">
                  <span className="font-medium text-[#DCEFE1]">
                    Heat Priority Index (HPI 2026) · 23.902 Grid
                  </span>
                  <span className="tabular-nums text-[#8FA699]">
                    0.00 – 0.64
                  </span>
                </div>
                <div
                  className="h-1.5 w-full rounded-full"
                  style={{
                    background:
                      "linear-gradient(90deg, #1E3A5F 0%, #0D9488 22%, #EAB308 48%, #F97316 70%, #EF4444 86%, #7F1D1D 100%)",
                  }}
                />
                <div className="mt-1 flex justify-between text-[9px] text-[#8FA699]">
                  <span>Rendah</span>
                  <span>Sedang</span>
                  <span>Tinggi</span>
                  <span>Sangat Tinggi</span>
                </div>
              </div>
            )}

            {activeLayer === "interventions" && (
              <div>
                <div className="mb-1 flex items-center justify-between text-[9.5px]">
                  <span className="font-medium text-[#DCEFE1]">
                    Intervensi NSGA-II ({scenario} ·{" "}
                    {strategy === "compromise"
                      ? "Kompromi"
                      : strategy === "coverage"
                        ? "Cakupan"
                        : "Pemerataan"}
                    )
                  </span>
                  <span className="text-[#65B87A]">
                    {interventionFilter === "ALL"
                      ? "Semua"
                      : interventionFilter === "GREENING"
                        ? "Urban Greening"
                        : interventionFilter}
                  </span>
                </div>
                <div
                  className="h-1.5 w-full rounded-full"
                  style={{
                    background:
                      "linear-gradient(90deg, #198754 0%, #65B87A 35%, #EAB308 65%, #F97316 85%, #EF4444 100%)",
                  }}
                />
                <div className="mt-1 flex justify-between text-[9px] text-[#8FA699]">
                  <span>Kepadatan Rendah</span>
                  <span>Klaster Prioritas</span>
                  <span>Zoom ≥12 untuk titik</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </>
  );
}
