"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Box,
  Building2,
  Camera,
  Check,
  ChevronDown,
  CloudSun,
  Compass,
  Flame,
  Globe2,
  Grid2x2,
  Layers,
  Minus,
  Mountain,
  Plus,
  RotateCcw,
  Route,
  Search,
  Snowflake,
  Sparkles,
  Sun,
  ThermometerSun,
  TreePine,
  Trees,
  UserCheck,
  Users,
  Waves,
  Wind,
  X,
} from "lucide-react";
import { ClimoraLogo } from "@/components/ClimoraLogo";
import { MiniLstDistributionCard } from "@/components/MiniLstDistributionCard";
import { useClimora } from "@/components/ClimoraProvider";
import {
  loadDistrictDetails,
  loadDistrictGrids,
  loadSearchIndex,
} from "@/lib/climora-data";
import { PALEMBANG_PHOTO_SPOTS } from "@/lib/palembang-photos";
import type { MapEngineHandle } from "@/components/ClimoraMapEngine";
import type { LstZoneId, MapLayerId, SearchItem } from "@/types/climora";

interface LayerItemDef {
  id: MapLayerId;
  name: string;
  short: string;
  dotColor: string;
  icon: React.ComponentType<{ className?: string }>;
  sourceLabel: string;
  rangeLabel: string;
  gradient: string;
  ticks: string[];
}

const ALL_MAP_LAYERS: LayerItemDef[] = [
  {
    id: "lst",
    name: "Suhu Permukaan",
    short: "Suhu",
    dotColor: "#F97316",
    icon: Flame,
    sourceLabel: "Suhu Permukaan (LST 2026) · Landsat 8/9",
    rangeLabel: "28.6°C – 45.0°C",
    gradient:
      "linear-gradient(90deg, #1E3A8A 0%, #06B6D4 18%, #22C55E 36%, #EAB308 54%, #F97316 72%, #EF4444 88%, #7F1D1D 100%)",
    ticks: ["Dingin", "Sejuk", "Sedang", "Panas", "Ekstrem"],
  },
  {
    id: "ndvi",
    name: "Indeks Vegetasi",
    short: "Vegetasi",
    dotColor: "#2DD4BF",
    icon: Trees,
    sourceLabel: "Indeks Vegetasi (NDVI 2026) · Sentinel-2",
    rangeLabel: "−0.49 – 0.82",
    gradient:
      "linear-gradient(90deg, #0C4A6E 0%, #92400E 25%, #D97706 45%, #EAB308 62%, #65B87A 82%, #15803D 100%)",
    ticks: ["Air", "Terbangun", "Rendah", "Sedang", "Rapat"],
  },
  {
    id: "hai",
    name: "Potensi Aktivitas Manusia",
    short: "Aktivitas",
    dotColor: "#3B82F6",
    icon: Users,
    sourceLabel: "Potensi Aktivitas Manusia (HAI 2026)",
    rangeLabel: "0.00 – 0.92",
    gradient:
      "linear-gradient(90deg, #93C5FD 0%, #3B82F6 38%, #1D4ED8 72%, #1E1B4B 100%)",
    ticks: ["Rendah", "Sedang", "Tinggi", "Sangat Padat"],
  },
  {
    id: "hpi",
    name: "Prioritas Intervensi",
    short: "Prioritas",
    dotColor: "#EF4444",
    icon: Compass,
    sourceLabel: "Heat Priority Index (HPI 2026) · 23.902 Grid",
    rangeLabel: "0.00 – 0.64",
    gradient:
      "linear-gradient(90deg, #1E3A5F 0%, #0D9488 22%, #EAB308 48%, #F97316 70%, #EF4444 86%, #7F1D1D 100%)",
    ticks: ["Rendah", "Sedang", "Tinggi", "Sangat Tinggi"],
  },
  {
    id: "populationDensity",
    name: "Kepadatan Penduduk",
    short: "Penduduk",
    dotColor: "#A855F7",
    icon: UserCheck,
    sourceLabel: "Kepadatan Penduduk · GHSL",
    rangeLabel: "0 – 76.841 jiwa/km²",
    gradient:
      "linear-gradient(90deg, #D8B4FE 0%, #C084FC 35%, #9333EA 70%, #581C87 100%)",
    ticks: ["Jarang", "Sedang", "Padat", "Sangat Padat"],
  },
  {
    id: "centrality",
    name: "Sentralitas Jalan",
    short: "Jalan",
    dotColor: "#06B6D4",
    icon: Route,
    sourceLabel: "Sentralitas Jaringan Jalan · OpenStreetMap",
    rangeLabel: "0 – 65.575",
    gradient:
      "linear-gradient(90deg, #A5F3FC 0%, #22D3EE 35%, #0891B2 70%, #164E63 100%)",
    ticks: ["Lokal", "Kolektor", "Arteri", "Koridor Utama"],
  },
  {
    id: "tree",
    name: "Tutupan Pepohonan",
    short: "Pepohonan",
    dotColor: "#22C55E",
    icon: TreePine,
    sourceLabel: "Tutupan Pepohonan · ESA WorldCover",
    rangeLabel: "8% – 100%",
    gradient:
      "linear-gradient(90deg, #86EFAC 0%, #22C55E 38%, #16A34A 72%, #14532D 100%)",
    ticks: ["Jarang", "Sedang", "Lebat", "Kanopi Penuh"],
  },
  {
    id: "built",
    name: "Kawasan Terbangun",
    short: "Terbangun",
    dotColor: "#64748B",
    icon: Building2,
    sourceLabel: "Kawasan Terbangun · ESA WorldCover",
    rangeLabel: "10% – 100%",
    gradient:
      "linear-gradient(90deg, #CBD5E1 0%, #94A3B8 38%, #475569 72%, #1E293B 100%)",
    ticks: ["Rendah", "Sedang", "Padat", "Masif"],
  },
  {
    id: "open",
    name: "Lahan Terbuka",
    short: "Terbuka",
    dotColor: "#D97706",
    icon: Mountain,
    sourceLabel: "Lahan Terbuka & Semak · ESA WorldCover",
    rangeLabel: "8% – 100%",
    gradient:
      "linear-gradient(90deg, #FDE68A 0%, #FBBF24 38%, #D97706 72%, #92400E 100%)",
    ticks: ["Sedikit", "Sedang", "Luas", "Dominan"],
  },
  {
    id: "water",
    name: "Badan Air",
    short: "Air",
    dotColor: "#0EA5E9",
    icon: Waves,
    sourceLabel: "Badan Air & Sungai Musi · ESA WorldCover",
    rangeLabel: "6% – 100%",
    gradient:
      "linear-gradient(90deg, #7DD3FC 0%, #38BDF8 38%, #0284C7 72%, #0C4A6E 100%)",
    ticks: ["Tepian", "Perairan", "Sungai", "Perairan Penuh"],
  },
  {
    id: "interventions",
    name: "Intervensi NSGA-II",
    short: "Intervensi",
    dotColor: "#65B87A",
    icon: Sparkles,
    sourceLabel: "Intervensi Optimasi NSGA-II (2026)",
    rangeLabel: "Klaster Prioritas",
    gradient:
      "linear-gradient(90deg, #198754 0%, #65B87A 35%, #EAB308 65%, #F97316 85%, #EF4444 100%)",
    ticks: ["Rendah", "Klaster Prioritas", "Zoom ≥12 untuk titik"],
  },
];

const LST_ZONE_BUTTONS: {
  id: LstZoneId;
  label: string;
  range: string;
  color: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "all", label: "Semua", range: "28.6–45.0°C", color: "#65B87A", icon: Layers },
  { id: "cold", label: "Dingin", range: "<32.0°C", color: "#3B82F6", icon: Snowflake },
  { id: "cool", label: "Sejuk", range: "32.0–34.2°C", color: "#06B6D4", icon: Wind },
  { id: "moderate", label: "Sedang", range: "34.2–36.4°C", color: "#22C55E", icon: CloudSun },
  { id: "warm", label: "Hangat", range: "36.4–38.6°C", color: "#EAB308", icon: Sun },
  { id: "hot", label: "Panas", range: "38.6–40.8°C", color: "#F97316", icon: ThermometerSun },
  { id: "extreme", label: "Ekstrem", range: "≥40.8°C", color: "#EF4444", icon: Flame },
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
    lstZone,
    setLstZone,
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
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const [opacityExpanded, setOpacityExpanded] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const layerMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!searchFocused || searchItems.length > 0) return;
    loadSearchIndex()
      .then((idx) => setSearchItems(idx.items))
      .catch(() => {});
  }, [searchFocused, searchItems.length]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (layerMenuRef.current && !layerMenuRef.current.contains(target)) {
        setLayerMenuOpen(false);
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

  const activeLayerMeta = useMemo(
    () =>
      ALL_MAP_LAYERS.find((l) => l.id === activeLayer) ?? ALL_MAP_LAYERS[0],
    [activeLayer]
  );

  const activeZoneMeta = useMemo(
    () => LST_ZONE_BUTTONS.find((z) => z.id === lstZone) ?? LST_ZONE_BUTTONS[0],
    [lstZone]
  );

  if (viewMode !== "dashboard" || !core) return null;

  const isGridMode = basemap === "grid" && !is3DMode;
  const rightPanelVisible = panelOpen || Boolean(selectedGrid);
  const ActiveLayerIcon = activeLayerMeta.icon;

  return (
    <>
      {/* TOP-LEFT COMPACT BAR: Brand Logo + Search + Grid | Satelit | Peta | 3D */}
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

      {/* TOP-SECOND-ROW CONTEXT STRIP: 3D Photo Spots / Grid 100m District Picker (Cleanly ABOVE left sidebar rail, ZERO overlap!) */}
      <AnimatePresence>
        {(is3DMode || isGridMode) && (
          <motion.div
            key={is3DMode ? "top-photo-strip" : "top-grid-strip"}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="fixed top-[58px] left-3.5 z-20 max-w-[calc(100vw-28px)] sm:max-w-[552px]"
          >
            {is3DMode ? (
              <div className="eco-glass !bg-[#101C17]/92 rounded-2xl px-2.5 py-1.5">
                <div className="mb-1 flex items-center justify-between px-0.5">
                  <span className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#65B87A]">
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
                        className={`group flex shrink-0 items-center gap-1.5 rounded-xl border px-1.5 py-0.5 text-left transition-all cursor-pointer ${
                          active
                            ? "bg-[#198754]/90 border-[#65B87A] text-white"
                            : "bg-[#101C17]/65 border-[#65B87A]/18 text-[#DCEFE1]/85 hover:bg-[#123D2B]/80"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={spot.photoUrl}
                          alt={spot.shortLabel}
                          className="h-5 w-7 rounded object-cover shrink-0"
                        />
                        <span className="text-[10px] font-medium whitespace-nowrap pr-1">
                          {spot.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="eco-glass !bg-[#101C17]/92 rounded-2xl px-2.5 py-1.5">
                <div className="mb-1 flex items-center justify-between px-0.5">
                  <span className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#65B87A]">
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
                        className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2 py-0.5 text-[10px] font-medium transition-all cursor-pointer ${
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
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* VERTICAL COMPACT MAP CONTROL STACK */}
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

      {/* BOTTOM DOCK: Slim Layer/Temp Filter Card LEFT + Mini Interactive Distribution & Legend Card RIGHT BESIDE IT */}
      <motion.div
        ref={layerMenuRef}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.12 }}
        className="pointer-events-none fixed bottom-3.5 left-3.5 z-40 flex flex-col items-start gap-2 max-w-[calc(100vw-28px)] lg:max-w-[850px]"
      >
        {/* Expandable 10-Layer "Lapisan Peta" Popover Menu (offset cleanly right of left icon rail!) */}
        <AnimatePresence>
          {layerMenuOpen && (
            <motion.div
              key="all-layers-popover"
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto eco-glass !bg-[#101C17]/96 sm:ml-[58px] w-[276px] sm:w-[292px] rounded-2xl p-2.5 shadow-2xl"
            >
              <div className="mb-2 flex items-center justify-between px-1.5">
                <span className="text-[11.5px] font-semibold tracking-tight text-[#F4F7F3]">
                  Lapisan Peta
                </span>
                <button
                  type="button"
                  onClick={() => setLayerMenuOpen(false)}
                  className="rounded-full p-1 text-[#8FA699] hover:bg-[#123D2B] hover:text-white cursor-pointer"
                  aria-label="Tutup daftar lapisan peta"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <div className="max-h-[340px] space-y-0.5 overflow-y-auto pr-0.5 eco-scroll">
                {ALL_MAP_LAYERS.map((layer) => {
                  const Icon = layer.icon;
                  const active = activeLayer === layer.id;
                  return (
                    <button
                      key={layer.id}
                      type="button"
                      onClick={() => {
                        setActiveLayer(layer.id);
                        setLayerMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-all cursor-pointer ${
                        active
                          ? "bg-[#65B87A] text-[#101C17] font-semibold shadow-sm"
                          : "text-[#ECF4EF] hover:bg-[#123D2B]/80"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/20"
                          style={{ backgroundColor: layer.dotColor }}
                        />
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            active ? "text-[#101C17]" : "text-[#8FA699]"
                          }`}
                        />
                        <span className="truncate text-[11.5px]">
                          {layer.name}
                        </span>
                      </div>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* HORIZONTAL SLIM BOTTOM ROW: [ Layer + Per-Temperature Filter ] + [ Mini Interactive Distribution / Legend ] */}
        <div className="pointer-events-auto flex flex-col lg:flex-row items-start lg:items-end gap-2.5">
          {/* Card 1: Ultra-Slim Layer Trigger + Temperature Zone Filter Icons (NO overflow ever!) */}
          <div className="eco-glass !bg-[#101C17]/90 rounded-2xl px-2.5 py-2 w-full sm:w-[464px] overflow-hidden">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => setLayerMenuOpen((prev) => !prev)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition-all cursor-pointer ${
                  layerMenuOpen
                    ? "bg-[#65B87A] border-[#65B87A] text-[#101C17]"
                    : "bg-[#198754]/90 border-[#65B87A]/45 text-[#F4F7F3] hover:bg-[#198754]"
                }`}
                title="Pilih dari 10 Lapisan Peta CLIMORA"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full ring-1 ring-white/40"
                  style={{ backgroundColor: activeLayerMeta.dotColor }}
                />
                <ActiveLayerIcon className="h-3 w-3 shrink-0" />
                <span className="max-w-[116px] truncate">
                  {activeLayerMeta.name}
                </span>
                <ChevronDown
                  className={`h-3 w-3 shrink-0 transition-transform ${
                    layerMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {(["lst", "ndvi", "hpi", "water"] as const)
                .filter((quickId) => quickId !== activeLayer)
                .slice(0, 3)
                .map((quickId) => {
                  const item = ALL_MAP_LAYERS.find((l) => l.id === quickId)!;
                  const QIcon = item.icon;
                  return (
                    <button
                      key={quickId}
                      type="button"
                      onClick={() => setActiveLayer(quickId)}
                      className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium text-[#DCEFE1]/78 transition-colors hover:bg-[#123D2B]/80 hover:text-[#F4F7F3] cursor-pointer"
                      title={item.name}
                    >
                      <QIcon className="h-2.5 w-2.5 text-[#65B87A]" />
                      <span>{item.short}</span>
                    </button>
                  );
                })}

              <button
                type="button"
                onClick={() => setOpacityExpanded((p) => !p)}
                className="ml-auto shrink-0 rounded-full bg-[#123D2B]/60 px-2 py-0.5 text-[9.5px] font-medium tabular-nums text-[#DCEFE1]/85 hover:bg-[#198754]/60 hover:text-white cursor-pointer"
                title="Atur opasitas layer"
              >
                {Math.round(heatmapOpacity * 100)}%
              </button>
            </div>

            {opacityExpanded && (
              <div className="mt-1.5 flex items-center gap-2.5 border-t border-[#65B87A]/15 pt-1.5 px-1">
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

            {/* Single-Row Per-Temperature Zone Icon Pills (Only when LST active) */}
            {activeLayer === "lst" && (
              <div className="mt-1.5 flex flex-wrap sm:flex-nowrap items-center gap-1 border-t border-[#65B87A]/15 pt-1.5">
                {LST_ZONE_BUTTONS.map((z) => {
                  const ZIcon = z.icon;
                  const active = lstZone === z.id;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() =>
                        setLstZone(active && z.id !== "all" ? "all" : z.id)
                      }
                      title={`${z.label} (${z.range})`}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9.5px] font-medium transition-all cursor-pointer ${
                        active
                          ? "text-white shadow-sm"
                          : "bg-[#123D2B]/45 border-[#65B87A]/18 text-[#DCEFE1]/82 hover:bg-[#123D2B]/85 hover:text-white"
                      }`}
                      style={
                        active
                          ? {
                              backgroundColor: z.color,
                              borderColor: z.color,
                              color: z.id === "warm" ? "#101C17" : "#FFFFFF",
                            }
                          : undefined
                      }
                    >
                      <ZIcon className="h-2.5 w-2.5 shrink-0" />
                      <span>{z.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 2 (Right beside temperature controls!): Compact Interactive Mini LST Graph OR Clean Active-Layer Legend */}
          {activeLayer === "lst" ? (
            <MiniLstDistributionCard
              activeZoneLabel={activeZoneMeta.label}
              activeZoneRange={activeZoneMeta.range}
              activeZoneColor={activeZoneMeta.color}
              isZoneFiltered={lstZone !== "all"}
            />
          ) : (
            <div className="eco-glass !bg-[#101C17]/90 rounded-2xl px-3 py-2 w-full lg:w-[324px]">
              <div className="mb-1 flex items-center justify-between gap-2 text-[9.5px]">
                <span className="truncate font-medium text-[#DCEFE1]">
                  {activeLayer === "interventions"
                    ? `Intervensi NSGA-II (${scenario} · ${
                        strategy === "compromise"
                          ? "Kompromi"
                          : strategy === "coverage"
                            ? "Cakupan"
                            : "Pemerataan"
                      })`
                    : activeLayerMeta.sourceLabel}
                </span>
                <span className="shrink-0 tabular-nums text-[#8FA699]">
                  {activeLayer === "interventions"
                    ? interventionFilter === "ALL"
                      ? "Semua"
                      : interventionFilter === "GREENING"
                        ? "Urban Greening"
                        : interventionFilter
                    : activeLayerMeta.rangeLabel}
                </span>
              </div>
              <div
                className="h-1.5 w-full rounded-full"
                style={{ background: activeLayerMeta.gradient }}
              />
              <div className="mt-1 flex justify-between text-[8.5px] text-[#8FA699]">
                {activeLayerMeta.ticks.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}
