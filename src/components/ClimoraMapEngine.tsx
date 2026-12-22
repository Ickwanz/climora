"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import gsap from "gsap";
import { useClimora } from "@/components/ClimoraProvider";
import {
  loadAllGridLst,
  loadCandidateCentroids,
  loadDistrictDetails,
  loadDistrictGrids,
  loadInterventionFilter,
  loadScenarioDetail,
} from "@/lib/climora-data";
import {
  PALEMBANG_PHOTO_SPOTS,
  type PalembangPhotoSpot,
} from "@/lib/palembang-photos";
import type {
  AllGridLstTuple,
  BasemapMode,
  CandidateCentroidsMap,
  GeoJsonCollection,
  GridProperties,
  InterventionCode,
  LstZoneId,
  MapLayerId,
} from "@/types/climora";

const PALEMBANG_CENTER: [number, number] = [104.732816, -2.973353];
const GLOBE_START_CENTER: [number, number] = [108.5, -1.8];

function pointInRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function getRingCenter(ring: number[][]): [number, number] {
  let sx = 0;
  let sy = 0;
  const n = Math.max(1, ring.length - 1);
  for (let i = 0; i < n; i++) {
    sx += ring[i][0];
    sy += ring[i][1];
  }
  return [sx / n, sy / n];
}

const DYNAMIC_RASTER_LAYERS = new Set<MapLayerId>([
  "hai",
  "populationDensity",
  "centrality",
  "tree",
  "built",
  "open",
  "water",
]);

function getLstZoneCondition(zone: LstZoneId): maplibregl.ExpressionSpecification | null {
  if (zone === "cold") return ["<", ["to-number", ["get", "lst"]], 32.0];
  if (zone === "cool") {
    return [
      "all",
      [">=", ["to-number", ["get", "lst"]], 32.0],
      ["<", ["to-number", ["get", "lst"]], 34.2],
    ];
  }
  if (zone === "moderate") {
    return [
      "all",
      [">=", ["to-number", ["get", "lst"]], 34.2],
      ["<", ["to-number", ["get", "lst"]], 36.4],
    ];
  }
  if (zone === "warm") {
    return [
      "all",
      [">=", ["to-number", ["get", "lst"]], 36.4],
      ["<", ["to-number", ["get", "lst"]], 38.6],
    ];
  }
  if (zone === "hot") {
    return [
      "all",
      [">=", ["to-number", ["get", "lst"]], 38.6],
      ["<", ["to-number", ["get", "lst"]], 40.8],
    ];
  }
  if (zone === "extreme") return [">=", ["to-number", ["get", "lst"]], 40.8];
  return null;
}

function getFocusGridColorExpression(
  layer: MapLayerId,
  lstZone: LstZoneId = "all"
): maplibregl.ExpressionSpecification {
  if (layer === "ndvi") {
    return [
      "case",
      ["==", ["typeof", ["get", "ndvi"]], "number"],
      [
        "interpolate",
        ["linear"],
        ["to-number", ["get", "ndvi"]],
        -0.1,
        "#0C4A6E",
        0.05,
        "#92400E",
        0.18,
        "#D97706",
        0.32,
        "#EAB308",
        0.5,
        "#65B87A",
        0.72,
        "#15803D",
      ],
      "#162921",
    ];
  }
  if (layer === "hai") {
    return [
      "case",
      ["==", ["typeof", ["get", "hai"]], "number"],
      [
        "interpolate",
        ["linear"],
        ["to-number", ["get", "hai"]],
        0.15,
        "#93C5FD",
        0.4,
        "#3B82F6",
        0.62,
        "#1D4ED8",
        0.84,
        "#1E1B4B",
      ],
      "rgba(0,0,0,0)",
    ];
  }
  if (layer === "populationDensity") {
    return [
      "case",
      [
        "all",
        ["==", ["typeof", ["get", "populationDensity"]], "number"],
        [">", ["to-number", ["get", "populationDensity"]], 200],
      ],
      [
        "interpolate",
        ["linear"],
        ["to-number", ["get", "populationDensity"]],
        300,
        "#D8B4FE",
        3500,
        "#C084FC",
        11000,
        "#9333EA",
        28000,
        "#581C87",
      ],
      "rgba(0,0,0,0)",
    ];
  }
  if (layer === "centrality") {
    return [
      "case",
      [
        "all",
        ["==", ["typeof", ["get", "centrality"]], "number"],
        [">", ["to-number", ["get", "centrality"]], 50],
      ],
      [
        "interpolate",
        ["linear"],
        ["to-number", ["get", "centrality"]],
        100,
        "#A5F3FC",
        1200,
        "#22D3EE",
        4500,
        "#0891B2",
        14000,
        "#164E63",
      ],
      "rgba(0,0,0,0)",
    ];
  }
  if (layer === "tree") {
    return [
      "case",
      [
        "all",
        ["==", ["typeof", ["get", "tree"]], "number"],
        [">", ["to-number", ["get", "tree"]], 0.08],
      ],
      [
        "interpolate",
        ["linear"],
        ["to-number", ["get", "tree"]],
        0.1,
        "#86EFAC",
        0.35,
        "#22C55E",
        0.65,
        "#16A34A",
        0.95,
        "#14532D",
      ],
      "rgba(0,0,0,0)",
    ];
  }
  if (layer === "built") {
    return [
      "case",
      [
        "all",
        ["==", ["typeof", ["get", "built"]], "number"],
        [">", ["to-number", ["get", "built"]], 0.1],
      ],
      [
        "interpolate",
        ["linear"],
        ["to-number", ["get", "built"]],
        0.12,
        "#CBD5E1",
        0.4,
        "#94A3B8",
        0.7,
        "#475569",
        0.95,
        "#1E293B",
      ],
      "rgba(0,0,0,0)",
    ];
  }
  if (layer === "open") {
    return [
      "case",
      [
        "all",
        ["==", ["typeof", ["get", "open"]], "number"],
        [">", ["to-number", ["get", "open"]], 0.08],
      ],
      [
        "interpolate",
        ["linear"],
        ["to-number", ["get", "open"]],
        0.1,
        "#FDE68A",
        0.35,
        "#FBBF24",
        0.65,
        "#D97706",
        0.92,
        "#92400E",
      ],
      "rgba(0,0,0,0)",
    ];
  }
  if (layer === "water") {
    return [
      "case",
      [
        "all",
        ["==", ["typeof", ["get", "water"]], "number"],
        [">", ["to-number", ["get", "water"]], 0.06],
      ],
      [
        "interpolate",
        ["linear"],
        ["to-number", ["get", "water"]],
        0.08,
        "#7DD3FC",
        0.35,
        "#38BDF8",
        0.7,
        "#0284C7",
        0.95,
        "#0C4A6E",
      ],
      "rgba(0,0,0,0)",
    ];
  }
  if (layer === "hpi") {
    return [
      "case",
      [
        "all",
        ["==", ["get", "eligible"], true],
        ["==", ["typeof", ["get", "hpi"]], "number"],
      ],
      [
        "interpolate",
        ["linear"],
        ["to-number", ["get", "hpi"]],
        0.0,
        "#1E3A5F",
        0.12,
        "#0D9488",
        0.24,
        "#EAB308",
        0.34,
        "#F97316",
        0.45,
        "#EF4444",
        0.58,
        "#7F1D1D",
      ],
      "#14251E",
    ];
  }
  if (layer === "landcover") {
    return [
      "case",
      ["!=", ["typeof", ["get", "built"]], "number"],
      "#162921",
      [">", ["to-number", ["get", "water"], 0], 0.35],
      "#1D84B5",
      [
        "all",
        [">=", ["to-number", ["get", "built"], 0], ["to-number", ["get", "tree"], 0]],
        [">=", ["to-number", ["get", "built"], 0], ["to-number", ["get", "open"], 0]],
      ],
      "#DC534B",
      [">=", ["to-number", ["get", "tree"], 0], ["to-number", ["get", "open"], 0]],
      "#198754",
      "#D9A441",
    ];
  }
  if (layer === "interventions") {
    return [
      "case",
      [
        "all",
        ["==", ["get", "eligible"], true],
        ["==", ["typeof", ["get", "hpi"]], "number"],
      ],
      [
        "interpolate",
        ["linear"],
        ["to-number", ["get", "hpi"]],
        0.05,
        "#198754",
        0.2,
        "#65B87A",
        0.34,
        "#EAB308",
        0.45,
        "#F97316",
        0.56,
        "#EF4444",
      ],
      "#14251E",
    ];
  }
  // Default: LST 2026 7-stop scientific ramp (with optional per-temperature-zone isolation!)
  const lstRamp: maplibregl.ExpressionSpecification = [
    "interpolate",
    ["linear"],
    ["to-number", ["get", "lst"]],
    28.6,
    "#1E3A8A",
    31.8,
    "#06B6D4",
    34.0,
    "#22C55E",
    36.2,
    "#EAB308",
    38.5,
    "#F97316",
    40.8,
    "#EF4444",
    43.2,
    "#7F1D1D",
  ];
  const zoneCond = getLstZoneCondition(lstZone);
  if (zoneCond) {
    return [
      "case",
      ["all", ["==", ["typeof", ["get", "lst"]], "number"], zoneCond],
      lstRamp,
      "rgba(0,0,0,0)",
    ];
  }
  return [
    "case",
    ["==", ["typeof", ["get", "lst"]], "number"],
    lstRamp,
    "#162921",
  ];
}

export interface MapEngineHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetPalembang: () => void;
  focusPhotoSpot: (spot: PalembangPhotoSpot) => void;
}

interface ClimoraMapEngineProps {
  mapHandleRef: React.MutableRefObject<MapEngineHandle | null>;
  initialMode?: "globe" | "dashboard";
  onTransitionStage?: (label: string) => void;
}

export function ClimoraMapEngine({
  mapHandleRef,
  initialMode = "globe",
  onTransitionStage,
}: ClimoraMapEngineProps) {
  const {
    core,
    viewMode,
    setViewMode,
    enterPalembang,
    activeLayer,
    lstZone,
    basemap,
    is3DMode,
    setIs3DMode,
    heatmapOpacity,
    showDistrictBorders,
    scenario,
    strategy,
    interventionFilter,
    selectedDistrictId,
    setSelectedDistrictId,
    selectedGrid,
    setSelectedGrid,
    lstRangeFilter,
    flyToRequest,
  } = useClimora();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const beaconMarkerRef = useRef<maplibregl.Marker | null>(null);
  const activeCalloutMarkerRef = useRef<maplibregl.Marker | null>(null);
  const photoMarkersRef = useRef<maplibregl.Marker[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const viewModeRef = useRef(viewMode);
  const enterPalembangRef = useRef(enterPalembang);
  const is3DModeRef = useRef(is3DMode);
  const basemapRef = useRef<BasemapMode>(basemap);
  const selectedGridRef = useRef(selectedGrid);
  const userInteractingRef = useRef(false);
  const animTweenRef = useRef<gsap.core.Tween | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const prevViewModeRef = useRef(viewMode);
  const prev3DModeRef = useRef(is3DMode);
  const prevBasemapRef = useRef<BasemapMode>(basemap);
  const centroidsRef = useRef<CandidateCentroidsMap | null>(null);
  const allLstRef = useRef<AllGridLstTuple[] | null>(null);
  const lastLstUrlRef = useRef<string>("");
  const lastDynUrlRef = useRef<string>("");
  const [interventionPointsGeo, setInterventionPointsGeo] = useState<
    GeoJsonCollection<{ hpi: number; lst: number; gridId: string; districtId: string }>
  >({ type: "FeatureCollection", features: [] });

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    enterPalembangRef.current = enterPalembang;
  }, [enterPalembang]);

  useEffect(() => {
    is3DModeRef.current = is3DMode;
  }, [is3DMode]);

  useEffect(() => {
    basemapRef.current = basemap;
  }, [basemap]);

  useEffect(() => {
    selectedGridRef.current = selectedGrid;
  }, [selectedGrid]);

  // Helper to load, highlight, and inspect an exact gridId (used by 3D auto-focus & photo pins)
  const selectGridBySpot = useCallback(
    async (spot: PalembangPhotoSpot, flyIn3D: boolean) => {
      setSelectedDistrictId(spot.districtId);
      const map = mapRef.current;

      if (map && flyIn3D) {
        map.flyTo({
          center: spot.coordinates,
          zoom: 16.05,
          pitch: 60,
          bearing: -20,
          duration: 1150,
          essential: true,
        });
      }

      try {
        const [gridsGeo, detailsFile] = await Promise.all([
          loadDistrictGrids(spot.districtId),
          loadDistrictDetails(spot.districtId),
        ]);
        let matched = gridsGeo.features.find(
          (f) => f.properties.gridId === spot.gridId
        );
        if (!matched && gridsGeo.features.length > 0) {
          let bestDist = Infinity;
          for (const f of gridsGeo.features) {
            const rings = f.geometry.coordinates as number[][][];
            const [cx, cy] = getRingCenter(rings[0]);
            const d2 =
              (cx - spot.coordinates[0]) ** 2 +
              (cy - spot.coordinates[1]) ** 2;
            if (d2 < bestDist) {
              bestDist = d2;
              matched = f;
            }
          }
        }
        if (matched) {
          const p = matched.properties as GridProperties;
          setSelectedGrid({
            gridId: p.gridId,
            districtId: p.districtId,
            districtName: spot.districtName,
            coordinates: spot.coordinates,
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
          const src = map?.getSource("selected-grid-source") as
            | maplibregl.GeoJSONSource
            | undefined;
          src?.setData({
            type: "FeatureCollection",
            features: [matched as unknown as GeoJSON.Feature],
          });
        }
      } catch {
        // Ignore transient cancellation
      }
    },
    [setSelectedDistrictId, setSelectedGrid]
  );

  const selectGridBySpotRef = useRef(selectGridBySpot);
  useEffect(() => {
    selectGridBySpotRef.current = selectGridBySpot;
  }, [selectGridBySpot]);

  // Initialize single persistent MapLibre GL JS instance
  useEffect(() => {
    if (!containerRef.current || !core || mapRef.current) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

    const isMobile = window.innerWidth < 768;
    const globeZoom = isMobile ? 1.3 : 1.72;
    const startAsDashboard = initialMode === "dashboard";
    const rasterCoords = core.rasterManifest.coordinates;

    const styleSpec: maplibregl.StyleSpecification = {
      version: 8,
      projection: {
        type: "globe",
      },
      sources: {
        "esri-satellite": {
          type: "raster",
          tiles: [
            "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
          ],
          tileSize: 256,
          maxzoom: 18,
          attribution:
            "© Esri, Maxar · OpenFreeMap © OpenMapTiles © OpenStreetMap",
        },
        "osm-street": {
          type: "raster",
          tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
          tileSize: 256,
          maxzoom: 19,
          attribution: "© OpenStreetMap contributors",
        },
        openfreemap: {
          type: "vector",
          url: "https://tiles.openfreemap.org/planet",
        },
        "raster-lst": {
          type: "image",
          url: core.rasterManifest.files.lst,
          coordinates: rasterCoords,
        },
        "raster-ndvi": {
          type: "image",
          url: core.rasterManifest.files.ndvi,
          coordinates: rasterCoords,
        },
        "raster-landcover": {
          type: "image",
          url: core.rasterManifest.files.landcover,
          coordinates: rasterCoords,
        },
        "raster-hpi": {
          type: "image",
          url: core.rasterManifest.files.hpi,
          coordinates: rasterCoords,
        },
        "raster-dynamic": {
          type: "image",
          url: core.rasterManifest.files.water ?? core.rasterManifest.files.lst,
          coordinates: rasterCoords,
        },
        districts: {
          type: "geojson",
          data: core.districtsGeo as unknown as GeoJSON.FeatureCollection,
        },
        "district-centers": {
          type: "geojson",
          data: core.districtCentersGeo as unknown as GeoJSON.FeatureCollection,
        },
        "interventions-source": {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        },
        "focus-grid-source": {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        },
        "lst-filter-source": {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        },
        "selected-grid-source": {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        },
      },
      layers: [
        {
          id: "bg-space",
          type: "background",
          paint: {
            "background-color": "#101C17",
            "background-opacity": startAsDashboard ? 1 : 0,
          },
        },
        {
          id: "basemap-satellite",
          type: "raster",
          source: "esri-satellite",
          layout: { visibility: "visible" },
          paint: startAsDashboard
            ? {
                "raster-brightness-max": 0.9,
                "raster-saturation": -0.08,
                "raster-contrast": 0.08,
                "raster-hue-rotate": 0,
              }
            : {
                "raster-brightness-min": 0.05,
                "raster-brightness-max": 0.96,
                "raster-saturation": 0.14,
                "raster-contrast": 0.16,
                "raster-hue-rotate": 22,
              },
        },
        {
          id: "basemap-street",
          type: "raster",
          source: "osm-street",
          layout: { visibility: "none" },
          paint: {
            "raster-brightness-max": 0.88,
            "raster-saturation": -0.25,
          },
        },
        {
          id: "layer-lst",
          type: "raster",
          source: "raster-lst",
          layout: { visibility: startAsDashboard ? "visible" : "none" },
          paint: {
            "raster-opacity": startAsDashboard ? heatmapOpacity : 0,
            "raster-resampling": "linear",
            "raster-fade-duration": 200,
          },
        },
        {
          id: "layer-ndvi",
          type: "raster",
          source: "raster-ndvi",
          layout: { visibility: "none" },
          paint: {
            "raster-opacity": heatmapOpacity,
            "raster-resampling": "linear",
            "raster-fade-duration": 200,
          },
        },
        {
          id: "layer-landcover",
          type: "raster",
          source: "raster-landcover",
          layout: { visibility: "none" },
          paint: {
            "raster-opacity": heatmapOpacity,
            "raster-resampling": "linear",
            "raster-fade-duration": 200,
          },
        },
        {
          id: "layer-hpi",
          type: "raster",
          source: "raster-hpi",
          layout: { visibility: "none" },
          paint: {
            "raster-opacity": heatmapOpacity,
            "raster-resampling": "linear",
            "raster-fade-duration": 200,
          },
        },
        // DYNAMIC SELECTIVE THEMATIC LAYER (HAI, Kepadatan Penduduk, Sentralitas Jalan, Pohon, Terbangun, Terbuka, Air)
        {
          id: "layer-dynamic",
          type: "raster",
          source: "raster-dynamic",
          layout: { visibility: "none" },
          paint: {
            "raster-opacity": heatmapOpacity,
            "raster-resampling": "linear",
            "raster-fade-duration": 180,
          },
        },
        // FOKUS GRID 100m VECTOR CELLS LAYER (Active in Grid Mode)
        {
          id: "focus-grid-fill",
          type: "fill",
          source: "focus-grid-source",
          layout: { visibility: "none" },
          paint: {
            "fill-color": getFocusGridColorExpression("lst"),
            "fill-opacity": 0.88,
          },
        },
        {
          id: "focus-grid-line",
          type: "line",
          source: "focus-grid-source",
          layout: { visibility: "none" },
          paint: {
            "line-color": "rgba(244, 247, 243, 0.22)",
            "line-width": 0.75,
          },
        },
        {
          id: "layer-interventions-heat",
          type: "heatmap",
          source: "interventions-source",
          layout: { visibility: "none" },
          paint: {
            "heatmap-weight": [
              "interpolate",
              ["linear"],
              ["coalesce", ["get", "hpi"], 0.15],
              0,
              0.25,
              0.65,
              1,
            ],
            "heatmap-intensity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              0.7,
              14,
              1.3,
            ],
            "heatmap-color": [
              "interpolate",
              ["linear"],
              ["heatmap-density"],
              0,
              "rgba(18, 61, 43, 0)",
              0.18,
              "rgba(25, 135, 84, 0.55)",
              0.42,
              "rgba(101, 184, 122, 0.78)",
              0.68,
              "rgba(234, 179, 8, 0.85)",
              0.86,
              "rgba(249, 115, 22, 0.9)",
              1,
              "rgba(239, 68, 68, 0.95)",
            ],
            "heatmap-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              8,
              13,
              16,
              16,
              26,
            ],
            "heatmap-opacity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              0.85,
              14.5,
              0.35,
            ],
          },
        },
        {
          id: "layer-interventions-points",
          type: "circle",
          source: "interventions-source",
          minzoom: 12.2,
          layout: { visibility: "none" },
          paint: {
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              12.2,
              2.5,
              15,
              5.5,
            ],
            "circle-color": [
              "interpolate",
              ["linear"],
              ["coalesce", ["get", "hpi"], 0.2],
              0.08,
              "#65B87A",
              0.22,
              "#EAB308",
              0.35,
              "#F97316",
              0.48,
              "#EF4444",
            ],
            "circle-stroke-color": "#101C17",
            "circle-stroke-width": 1,
            "circle-opacity": 0.88,
          },
        },
        {
          id: "districts-fill",
          type: "fill",
          source: "districts",
          layout: { visibility: startAsDashboard ? "visible" : "none" },
          paint: {
            "fill-color": [
              "case",
              ["boolean", ["feature-state", "selected"], false],
              "rgba(101, 184, 122, 0.12)",
              "rgba(0, 0, 0, 0)",
            ],
          },
        },
        {
          id: "districts-outline",
          type: "line",
          source: "districts",
          layout: { visibility: startAsDashboard ? "visible" : "none" },
          paint: {
            "line-color": [
              "case",
              ["==", ["get", "isTop5"], true],
              "rgba(220, 239, 225, 0.62)",
              "rgba(220, 239, 225, 0.28)",
            ],
            "line-width": [
              "case",
              ["==", ["get", "isTop5"], true],
              1.3,
              0.85,
            ],
          },
        },
        {
          id: "districts-selected-outline",
          type: "line",
          source: "districts",
          filter: ["==", ["get", "districtId"], ""],
          layout: { visibility: startAsDashboard ? "visible" : "none" },
          paint: {
            "line-color": "#65B87A",
            "line-width": 2.2,
          },
        },
        {
          id: "selected-grid-fill",
          type: "fill",
          source: "selected-grid-source",
          paint: {
            "fill-color": "rgba(101, 184, 122, 0.26)",
          },
        },
        // REAL 3D BUILDINGS LAYER (OpenFreeMap / OpenMapTiles vector tiles)
        {
          id: "buildings-3d",
          type: "fill-extrusion",
          source: "openfreemap",
          "source-layer": "building",
          minzoom: 13,
          filter: ["!=", ["get", "hide_3d"], true],
          layout: { visibility: "none" },
          paint: {
            "fill-extrusion-color": [
              "interpolate",
              ["linear"],
              ["coalesce", ["get", "render_height"], 5],
              0,
              "#c4d4c0",
              16,
              "#d8e7d3",
              45,
              "#eaf4e6",
            ],
            "fill-extrusion-height": ["coalesce", ["get", "render_height"], 5],
            "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
            "fill-extrusion-opacity": 0.85,
            "fill-extrusion-vertical-gradient": true,
          },
        },
        // INTERACTIVE THERMAL BAR FILTER HIGHLIGHT LAYERS (e.g. 44.2–45.0°C hotspots)
        {
          id: "lst-filter-halo",
          type: "circle",
          source: "lst-filter-source",
          layout: { visibility: "none" },
          paint: {
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              11,
              13,
              15,
              16,
              20,
            ],
            "circle-color": "#EF4444",
            "circle-opacity": 0.32,
            "circle-blur": 0.65,
          },
        },
        {
          id: "lst-filter-points",
          type: "circle",
          source: "lst-filter-source",
          layout: { visibility: "none" },
          paint: {
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              5,
              13,
              6.5,
              16,
              8.5,
            ],
            "circle-color": "#EF4444",
            "circle-stroke-color": "#FFFFFF",
            "circle-stroke-width": 1.8,
            "circle-opacity": 0.96,
          },
        },
        {
          id: "selected-grid-line",
          type: "line",
          source: "selected-grid-source",
          paint: {
            "line-color": "#65B87A",
            "line-width": 2.8,
          },
        },
      ],
    };

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: styleSpec,
        center: startAsDashboard ? PALEMBANG_CENTER : GLOBE_START_CENTER,
        zoom: startAsDashboard ? 11.45 : globeZoom,
        pitch: startAsDashboard ? 24 : 0,
        bearing: 0,
        minZoom: 1.2,
        maxZoom: 17.8,
        canvasContextAttributes: {
          alpha: true,
          antialias: false,
          failIfMajorPerformanceCaveat: false,
        },
        attributionControl: { compact: true },
      });
    } catch {
      queueMicrotask(() => {
        setWebglError(
          "WebGL2 sementara tidak tersedia (GPU browser sedang penuh atau akselerasi grafis nonaktif)."
        );
      });
      return;
    }

    mapRef.current = map;

    if (!startAsDashboard) {
      map.scrollZoom.disable();
      map.doubleClickZoom.disable();
      map.touchZoomRotate.disable();
    }

    // Sleek editorial Palembang beacon marker on the 3D Globe (glowing dot + crisp leader line)
    const beaconEl = document.createElement("button");
    beaconEl.type = "button";
    beaconEl.className =
      "relative flex items-center justify-center cursor-pointer bg-transparent border-0 p-0 focus:outline-none group";
    beaconEl.title = "Fokus ke Kota Palembang";
    beaconEl.innerHTML = `
      <span class="eco-beacon-ring absolute h-8 w-8 rounded-full border border-[#7CE0A6]/80 bg-[#7CE0A6]/22"></span>
      <span class="relative h-2.5 w-2.5 rounded-full bg-[#B4F4CE] border-2 border-[#0B202A] shadow-[0_0_16px_rgba(124,224,166,0.95)]"></span>
      <svg class="pointer-events-none absolute left-1 -top-7 h-7 w-7 overflow-visible" viewBox="0 0 28 28" fill="none">
        <path d="M 1 27 L 20 8 L 28 8" stroke="rgba(124, 224, 166, 0.72)" stroke-width="1.2" />
      </svg>
      <span class="absolute left-8 -top-[34px] whitespace-nowrap rounded-full bg-[#0C222C]/88 border border-[#7CE0A6]/40 px-3 py-1 text-[10.5px] font-medium tracking-[0.04em] text-[#ECF8F3] backdrop-blur-md transition-colors group-hover:bg-[#198754] group-hover:border-[#B4F4CE]">
        Palembang
      </span>
    `;
    beaconEl.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (viewModeRef.current === "globe") {
        enterPalembangRef.current();
      }
    });

    const beaconMarker = new maplibregl.Marker({
      element: beaconEl,
      anchor: "center",
    })
      .setLngLat(PALEMBANG_CENTER)
      .addTo(map);
    beaconMarkerRef.current = beaconMarker;

    if (startAsDashboard) {
      beaconEl.style.display = "none";
    }

    // Google Maps-style Photo Pins for all 7 verified Palembang priority locations (visible in 3D mode)
    const createdPhotoMarkers: maplibregl.Marker[] = [];
    for (const spot of PALEMBANG_PHOTO_SPOTS) {
      const el = document.createElement("button");
      el.type = "button";
      el.className =
        "group relative flex flex-col items-center cursor-pointer bg-transparent border-0 p-0 focus:outline-none";
      el.style.display = "none";
      el.title = `${spot.title} (${spot.districtName})`;
      el.innerHTML = `
        <div class="relative h-10 w-10 rounded-full overflow-hidden border-2 border-[#65B87A] bg-[#101C17] shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition-transform duration-200 group-hover:scale-110">
          <img src="${spot.photoUrl}" alt="${spot.title}" class="h-full w-full object-cover" />
        </div>
        <div class="mt-1 whitespace-nowrap rounded-full bg-[#101C17]/90 border border-[#65B87A]/45 px-2 py-0.5 text-[9.5px] font-semibold text-[#F4F7F3] shadow-md backdrop-blur-md">
          ${spot.shortLabel}
        </div>
        <span class="mt-0.5 h-2 w-2 rounded-full bg-[#65B87A] border border-[#101C17]"></span>
      `;
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setIs3DMode(true);
        selectGridBySpotRef.current(spot, true);
      });
      const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
        .setLngLat(spot.coordinates)
        .addTo(map);
      createdPhotoMarkers.push(marker);
    }
    photoMarkersRef.current = createdPhotoMarkers;

    // Intercept scroll-in / double-click / pinch-out on Globe -> identical smooth Palembang zoom!
    const containerEl = containerRef.current;
    let pinchStartDist: number | null = null;

    const handleGlobeWheel = (ev: WheelEvent) => {
      if (viewModeRef.current !== "globe") return;
      if (ev.deltaY < -4) {
        ev.preventDefault();
        enterPalembangRef.current();
      }
    };

    const handleGlobeDblClick = (ev: MouseEvent) => {
      if (viewModeRef.current !== "globe") return;
      ev.preventDefault();
      enterPalembangRef.current();
    };

    const handleTouchStart = (ev: TouchEvent) => {
      userInteractingRef.current = true;
      if (viewModeRef.current === "globe" && ev.touches.length === 2) {
        const dx = ev.touches[0].clientX - ev.touches[1].clientX;
        const dy = ev.touches[0].clientY - ev.touches[1].clientY;
        pinchStartDist = Math.hypot(dx, dy);
      }
    };

    const handleTouchMove = (ev: TouchEvent) => {
      if (
        viewModeRef.current === "globe" &&
        ev.touches.length === 2 &&
        pinchStartDist !== null
      ) {
        const dx = ev.touches[0].clientX - ev.touches[1].clientX;
        const dy = ev.touches[0].clientY - ev.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (dist - pinchStartDist > 18) {
          ev.preventDefault();
          pinchStartDist = null;
          enterPalembangRef.current();
        }
      }
    };

    const handleTouchEnd = () => {
      pinchStartDist = null;
      window.setTimeout(() => {
        userInteractingRef.current = false;
      }, 1800);
    };

    containerEl.addEventListener("wheel", handleGlobeWheel, { passive: false });
    containerEl.addEventListener("dblclick", handleGlobeDblClick);
    containerEl.addEventListener("touchstart", handleTouchStart, {
      passive: true,
    });
    containerEl.addEventListener("touchmove", handleTouchMove, {
      passive: false,
    });
    containerEl.addEventListener("touchend", handleTouchEnd, { passive: true });

    map.on("mousedown", () => {
      userInteractingRef.current = true;
    });
    map.on("mouseup", () => {
      window.setTimeout(() => {
        userInteractingRef.current = false;
      }, 2200);
    });

    mapHandleRef.current = {
      zoomIn: () => map.zoomIn({ duration: 300 }),
      zoomOut: () => map.zoomOut({ duration: 300 }),
      resetPalembang: () => {
        setIs3DMode(false);
        map.flyTo({
          center: PALEMBANG_CENTER,
          zoom: 11.45,
          pitch: basemapRef.current === "grid" ? 0 : 24,
          bearing: 0,
          duration: 900,
          essential: true,
        });
      },
      focusPhotoSpot: (spot: PalembangPhotoSpot) => {
        setIs3DMode(true);
        selectGridBySpotRef.current(spot, true);
      },
    };

    // Click handler for exact 100m grid inspection + district selection
    map.on("click", "districts-fill", async (e) => {
      if (viewModeRef.current !== "dashboard") return;
      const feat = e.features?.[0];
      if (!feat) return;
      const districtId = String(feat.properties?.districtId ?? "");
      const districtName = String(feat.properties?.districtName ?? "");
      if (!districtId) return;

      setSelectedDistrictId(districtId);
      const { lng, lat } = e.lngLat;

      try {
        const [gridsGeo, detailsFile] = await Promise.all([
          loadDistrictGrids(districtId),
          loadDistrictDetails(districtId),
        ]);

        let matched = gridsGeo.features.find((f) => {
          const geom = f.geometry;
          if (geom.type === "Polygon") {
            const rings = geom.coordinates as number[][][];
            return pointInRing(lng, lat, rings[0]);
          }
          return false;
        });

        if (!matched && gridsGeo.features.length > 0) {
          let bestDist = Infinity;
          for (const f of gridsGeo.features) {
            const rings = f.geometry.coordinates as number[][][];
            const [cx, cy] = getRingCenter(rings[0]);
            const d2 = (cx - lng) ** 2 + (cy - lat) ** 2;
            if (d2 < bestDist) {
              bestDist = d2;
              matched = f;
            }
          }
          if (bestDist > 0.0025 ** 2) matched = undefined;
        }

        if (matched) {
          const p = matched.properties as GridProperties;
          const rings = matched.geometry.coordinates as number[][][];
          const center = getRingCenter(rings[0]);
          const detail = detailsFile.locations[p.gridId] ?? null;

          setSelectedGrid({
            gridId: p.gridId,
            districtId: p.districtId,
            districtName,
            coordinates: center,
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
            detail,
          });

          const src = map.getSource("selected-grid-source") as
            | maplibregl.GeoJSONSource
            | undefined;
          if (src) {
            src.setData({
              type: "FeatureCollection",
              features: [matched as unknown as GeoJSON.Feature],
            });
          }

          if (is3DModeRef.current) {
            map.flyTo({
              center,
              zoom: Math.max(map.getZoom(), 15.5),
              pitch: 62,
              bearing: -24,
              duration: 850,
              essential: true,
            });
          }
        }
      } catch {
        // Ignore transient cancellation
      }
    });

    map.on("mouseenter", "districts-fill", () => {
      if (viewModeRef.current === "dashboard") {
        map.getCanvas().style.cursor = "pointer";
      }
    });
    map.on("mouseleave", "districts-fill", () => {
      map.getCanvas().style.cursor = "";
    });

    map.on("load", () => {
      setMapReady(true);
    });

    let rafId = 0;
    let phase = 0;
    const animateGlobe = () => {
      if (
        viewModeRef.current === "globe" &&
        !userInteractingRef.current &&
        mapRef.current &&
        !mapRef.current.isMoving()
      ) {
        phase += 0.0034;
        const targetLon = 107.6 + Math.sin(phase) * 6.5;
        const targetLat = -1.9 + Math.cos(phase * 0.72) * 1.9;
        mapRef.current.jumpTo({
          center: [targetLon, targetLat],
        });
      }
      rafId = window.requestAnimationFrame(animateGlobe);
    };
    rafId = window.requestAnimationFrame(animateGlobe);

    return () => {
      window.cancelAnimationFrame(rafId);
      containerEl.removeEventListener("wheel", handleGlobeWheel);
      containerEl.removeEventListener("dblclick", handleGlobeDblClick);
      containerEl.removeEventListener("touchstart", handleTouchStart);
      containerEl.removeEventListener("touchmove", handleTouchMove);
      containerEl.removeEventListener("touchend", handleTouchEnd);
      timelineRef.current?.kill();
      animTweenRef.current?.kill();
      beaconMarker.remove();
      activeCalloutMarkerRef.current?.remove();
      for (const m of createdPhotoMarkers) m.remove();
      photoMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
      mapHandleRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [core]);

  // Orchestrate continuous GSAP 60fps Globe -> Palembang flight & reverse
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const prev = prevViewModeRef.current;
    prevViewModeRef.current = viewMode;

    if (viewMode === "transitioning") {
      timelineRef.current?.kill();
      animTweenRef.current?.kill();
      map.stop();
      map.scrollZoom.disable();
      map.doubleClickZoom.disable();
      map.touchZoomRotate.disable();

      const startCenter = map.getCenter();
      const cam = {
        lng: startCenter.lng,
        lat: startCenter.lat,
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        bearing: map.getBearing(),
        heatOpacity: 0,
      };

      let heatmapRevealed = false;
      const tl = gsap.timeline({
        onUpdate: () => {
          if (!mapRef.current) return;
          mapRef.current.jumpTo({
            center: [cam.lng, cam.lat],
            zoom: cam.zoom,
            pitch: cam.pitch,
            bearing: cam.bearing,
          });
          if (heatmapRevealed && mapRef.current.getLayer("layer-lst")) {
            mapRef.current.setPaintProperty(
              "layer-lst",
              "raster-opacity",
              cam.heatOpacity
            );
          }
        },
        onComplete: () => {
          if (!mapRef.current) return;
          mapRef.current.scrollZoom.enable();
          mapRef.current.doubleClickZoom.enable();
          mapRef.current.touchZoomRotate.enable();
          setViewMode("dashboard");
        },
      });
      timelineRef.current = tl;

      tl.call(
        () => onTransitionStage?.("Memfokuskan kamera ke Indonesia & Sumatera..."),
        undefined,
        0
      );

      tl.to(
        cam,
        {
          lng: 105.6,
          lat: -2.4,
          zoom: 5.1,
          pitch: 10,
          bearing: 0,
          duration: 1.1,
          ease: "power2.in",
        },
        0
      );

      tl.call(
        () => onTransitionStage?.("Menuju Kota Palembang · Data LST 2026..."),
        undefined,
        1.1
      );

      tl.to(
        cam,
        {
          lng: PALEMBANG_CENTER[0],
          lat: PALEMBANG_CENTER[1],
          zoom: 11.45,
          pitch: 24,
          bearing: 0,
          duration: 1.6,
          ease: "power3.out",
        },
        1.1
      );

      tl.call(
        () => {
          heatmapRevealed = true;
          if (beaconMarkerRef.current) {
            beaconMarkerRef.current.getElement().style.display = "none";
          }
          map.setLayoutProperty("districts-fill", "visibility", "visible");
          map.setLayoutProperty("districts-outline", "visibility", "visible");
          map.setLayoutProperty(
            "districts-selected-outline",
            "visibility",
            "visible"
          );
          map.setLayoutProperty("layer-lst", "visibility", "visible");
          map.setPaintProperty("layer-lst", "raster-opacity", 0);
        },
        undefined,
        2.05
      );

      tl.to(
        cam,
        {
          heatOpacity: heatmapOpacity,
          duration: 0.8,
          ease: "power2.out",
        },
        2.1
      );
    } else if (viewMode === "globe" && prev === "dashboard") {
      timelineRef.current?.kill();
      animTweenRef.current?.kill();
      map.scrollZoom.disable();
      map.doubleClickZoom.disable();
      map.touchZoomRotate.disable();

      for (const id of [
        "layer-lst",
        "layer-ndvi",
        "layer-landcover",
        "layer-hpi",
        "layer-dynamic",
        "focus-grid-fill",
        "focus-grid-line",
        "lst-filter-halo",
        "lst-filter-points",
        "layer-interventions-heat",
        "layer-interventions-points",
        "districts-fill",
        "districts-outline",
        "districts-selected-outline",
        "buildings-3d",
      ]) {
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, "visibility", "none");
        }
      }
      if (map.getLayer("bg-space")) {
        map.setPaintProperty("bg-space", "background-opacity", 0);
      }
      if (map.getLayer("basemap-satellite")) {
        map.setLayoutProperty("basemap-satellite", "visibility", "visible");
        map.setPaintProperty("basemap-satellite", "raster-hue-rotate", 22);
        map.setPaintProperty("basemap-satellite", "raster-saturation", 0.14);
        map.setPaintProperty("basemap-satellite", "raster-contrast", 0.16);
        map.setPaintProperty("basemap-satellite", "raster-brightness-min", 0.05);
        map.setPaintProperty("basemap-satellite", "raster-brightness-max", 0.96);
      }
      if (map.getLayer("basemap-street")) {
        map.setLayoutProperty("basemap-street", "visibility", "none");
      }
      const focusSrc = map.getSource("focus-grid-source") as
        | maplibregl.GeoJSONSource
        | undefined;
      focusSrc?.setData({ type: "FeatureCollection", features: [] });
      const lstFltSrc = map.getSource("lst-filter-source") as
        | maplibregl.GeoJSONSource
        | undefined;
      lstFltSrc?.setData({ type: "FeatureCollection", features: [] });
      for (const m of photoMarkersRef.current) {
        m.getElement().style.display = "none";
      }
      activeCalloutMarkerRef.current?.remove();
      activeCalloutMarkerRef.current = null;

      const selSrc = map.getSource("selected-grid-source") as
        | maplibregl.GeoJSONSource
        | undefined;
      selSrc?.setData({ type: "FeatureCollection", features: [] });

      if (beaconMarkerRef.current) {
        beaconMarkerRef.current.getElement().style.display = "flex";
      }

      const isMobile = window.innerWidth < 768;
      const startCenter = map.getCenter();
      const cam = {
        lng: startCenter.lng,
        lat: startCenter.lat,
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        bearing: map.getBearing(),
      };
      animTweenRef.current = gsap.to(cam, {
        lng: GLOBE_START_CENTER[0],
        lat: GLOBE_START_CENTER[1],
        zoom: isMobile ? 1.3 : 1.72,
        pitch: 0,
        bearing: 0,
        duration: 1.75,
        ease: "power3.inOut",
        onUpdate: () => {
          mapRef.current?.jumpTo({
            center: [cam.lng, cam.lat],
            zoom: cam.zoom,
            pitch: cam.pitch,
            bearing: cam.bearing,
          });
        },
      });
    } else if (viewMode === "dashboard" && prev === "globe") {
      map.scrollZoom.enable();
      map.doubleClickZoom.enable();
      map.touchZoomRotate.enable();
      if (beaconMarkerRef.current) {
        beaconMarkerRef.current.getElement().style.display = "none";
      }
      map.setLayoutProperty("districts-fill", "visibility", "visible");
      map.setLayoutProperty("districts-outline", "visibility", "visible");
      map.setLayoutProperty("districts-selected-outline", "visibility", "visible");
      map.jumpTo({
        center: PALEMBANG_CENTER,
        zoom: 11.45,
        pitch: 24,
        bearing: 0,
      });
    }
  }, [viewMode, mapReady, heatmapOpacity, setViewMode, onTransitionStage]);

  // Orchestrate TRUE 3D Mode (3D Buildings + Tilted Street Camera + Google Maps-style Photo Pins)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || viewMode !== "dashboard") return;
    const prev3D = prev3DModeRef.current;
    prev3DModeRef.current = is3DMode;

    if (map.getLayer("buildings-3d")) {
      map.setLayoutProperty(
        "buildings-3d",
        "visibility",
        is3DMode ? "visible" : "none"
      );
    }

    for (const m of photoMarkersRef.current) {
      m.getElement().style.display = is3DMode ? "flex" : "none";
    }

    if (is3DMode && !prev3D) {
      const currentGrid = selectedGridRef.current;
      if (currentGrid) {
        map.flyTo({
          center: currentGrid.coordinates,
          zoom: 15.65,
          pitch: 62,
          bearing: -24,
          duration: 1200,
          essential: true,
        });
      } else {
        // Auto-focus Rank #1 Jalan Jenderal Sudirman so 3D buildings + street photo appear immediately!
        selectGridBySpotRef.current(PALEMBANG_PHOTO_SPOTS[0], true);
      }
    } else if (!is3DMode && prev3D) {
      if (basemapRef.current !== "grid") {
        map.flyTo({
          center: PALEMBANG_CENTER,
          zoom: 11.45,
          pitch: 24,
          bearing: 0,
          duration: 1050,
          essential: true,
        });
      }
    }
  }, [is3DMode, mapReady, viewMode]);

  // Show sleek glowing label callout above active selected 100m grid in 3D mode (like CLIMORA_Dashboard.html)
  useEffect(() => {
    const map = mapRef.current;
    activeCalloutMarkerRef.current?.remove();
    activeCalloutMarkerRef.current = null;

    if (!map || !mapReady || viewMode !== "dashboard" || !is3DMode || !selectedGrid) {
      return;
    }

    // Skip duplicate callout if an exact photo pin is already at this exact gridId
    const hasExactPhotoPin = PALEMBANG_PHOTO_SPOTS.some(
      (s) => s.gridId === selectedGrid.gridId
    );
    if (hasExactPhotoPin) return;

    const labelText =
      selectedGrid.detail?.road.name ?? `Kec. ${selectedGrid.districtName}`;
    const el = document.createElement("div");
    el.className = "pointer-events-none flex flex-col items-center";
    el.innerHTML = `
      <span class="whitespace-nowrap rounded-full bg-[#65B87A] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#101C17] shadow-[0_6px_18px_rgba(0,0,0,0.45)]">
        ${labelText}
      </span>
      <span class="mt-1 h-2.5 w-2.5 rounded-full bg-[#65B87A] border-2 border-[#101C17]"></span>
    `;
    activeCalloutMarkerRef.current = new maplibregl.Marker({
      element: el,
      anchor: "bottom",
    })
      .setLngLat(selectedGrid.coordinates)
      .addTo(map);
  }, [selectedGrid, is3DMode, viewMode, mapReady]);

  // Sync Basemap toggle (always keep Earth satellite visible on Globe/Transitioning)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const isGridView = viewMode === "dashboard" && basemap === "grid" && !is3DMode;

    map.setLayoutProperty(
      "basemap-satellite",
      "visibility",
      viewMode !== "dashboard" || (!isGridView && basemap === "satellite")
        ? "visible"
        : "none"
    );
    map.setLayoutProperty(
      "basemap-street",
      "visibility",
      viewMode === "dashboard" && !isGridView && basemap === "street"
        ? "visible"
        : "none"
    );
  }, [basemap, is3DMode, viewMode, mapReady]);

  // Orchestrate FOKUS GRID 100m Mode (Crisp 100m×100m vector polygon cells per district)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !core) return;
    const prevBase = prevBasemapRef.current;
    prevBasemapRef.current = basemap;

    const isGridView = viewMode === "dashboard" && basemap === "grid" && !is3DMode;

    if (!isGridView) {
      if (map.getLayer("focus-grid-fill")) {
        map.setLayoutProperty("focus-grid-fill", "visibility", "none");
      }
      if (map.getLayer("focus-grid-line")) {
        map.setLayoutProperty("focus-grid-line", "visibility", "none");
      }
      return;
    }

    const focusId = selectedDistrictId ?? "PLG_06";

    if (map.getLayer("focus-grid-fill")) {
      map.setLayoutProperty("focus-grid-fill", "visibility", "visible");
      map.setPaintProperty(
        "focus-grid-fill",
        "fill-color",
        getFocusGridColorExpression(activeLayer, lstZone)
      );
      map.setPaintProperty(
        "focus-grid-fill",
        "fill-opacity",
        Math.max(0.72, heatmapOpacity)
      );
    }
    if (map.getLayer("focus-grid-line")) {
      map.setLayoutProperty("focus-grid-line", "visibility", "visible");
    }

    // Fly cleanly top-down into focused district when entering Grid mode
    if (prevBase !== "grid") {
      const centerFeat = core.districtCentersGeo.features.find(
        (f) => f.properties.districtId === focusId
      );
      const targetCoords =
        (centerFeat?.geometry.coordinates as [number, number] | undefined) ??
        PALEMBANG_CENTER;
      map.flyTo({
        center: targetCoords,
        zoom: 13.75,
        pitch: 0,
        bearing: 0,
        duration: 950,
        essential: true,
      });
    }

    let cancelled = false;
    loadDistrictGrids(focusId)
      .then((gridsGeo) => {
        if (cancelled || !mapRef.current) return;
        const src = mapRef.current.getSource("focus-grid-source") as
          | maplibregl.GeoJSONSource
          | undefined;
        src?.setData(gridsGeo as unknown as GeoJSON.FeatureCollection);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [
    basemap,
    is3DMode,
    viewMode,
    selectedDistrictId,
    activeLayer,
    lstZone,
    heatmapOpacity,
    core,
    mapReady,
    setSelectedDistrictId,
  ]);

  // Sync Active Map Layer, Per-Temperature Zone Mask & Opacity
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !core || viewMode !== "dashboard") return;

    const isGridView = basemap === "grid" && !is3DMode;
    const effectiveOpacity = isGridView
      ? Math.min(heatmapOpacity, 0.28)
      : is3DMode
        ? Math.min(heatmapOpacity, 0.52)
        : heatmapOpacity;

    // Swap LST source image cleanly between full spectrum and isolated temperature zone!
    const targetLstUrl =
      lstZone === "all"
        ? core.rasterManifest.files.lst
        : (core.rasterManifest.lstZones?.[lstZone] ??
          core.rasterManifest.files.lst);

    if (activeLayer === "lst" && targetLstUrl !== lastLstUrlRef.current) {
      const lstSrc = map.getSource("raster-lst") as
        | maplibregl.ImageSource
        | undefined;
      if (lstSrc) {
        lstSrc.updateImage({
          url: targetLstUrl,
          coordinates: core.rasterManifest.coordinates,
        });
        lastLstUrlRef.current = targetLstUrl;
      }
    }

    const rasterMap: Record<string, string> = {
      lst: "layer-lst",
      ndvi: "layer-ndvi",
      landcover: "layer-landcover",
      hpi: "layer-hpi",
    };

    for (const [key, layerId] of Object.entries(rasterMap)) {
      if (!map.getLayer(layerId)) continue;
      const visible = activeLayer === key;
      map.setLayoutProperty(layerId, "visibility", visible ? "visible" : "none");
      if (visible) {
        map.setPaintProperty(layerId, "raster-opacity", effectiveOpacity);
      }
    }

    // Dynamic selective thematic layers (HAI, Kepadatan, Sentralitas, Pohon, Terbangun, Terbuka, Air)
    const isDynamic = DYNAMIC_RASTER_LAYERS.has(activeLayer);
    if (map.getLayer("layer-dynamic")) {
      if (isDynamic) {
        const dynUrl =
          core.rasterManifest.files[
            activeLayer as keyof typeof core.rasterManifest.files
          ];
        if (dynUrl && dynUrl !== lastDynUrlRef.current) {
          const dynSrc = map.getSource("raster-dynamic") as
            | maplibregl.ImageSource
            | undefined;
          dynSrc?.updateImage({
            url: dynUrl,
            coordinates: core.rasterManifest.coordinates,
          });
          lastDynUrlRef.current = dynUrl;
        }
        map.setLayoutProperty("layer-dynamic", "visibility", "visible");
        map.setPaintProperty("layer-dynamic", "raster-opacity", effectiveOpacity);
      } else {
        map.setLayoutProperty("layer-dynamic", "visibility", "none");
      }
    }

    const showInterv = activeLayer === "interventions";
    if (map.getLayer("layer-interventions-heat")) {
      map.setLayoutProperty(
        "layer-interventions-heat",
        "visibility",
        showInterv ? "visible" : "none"
      );
      map.setPaintProperty("layer-interventions-heat", "heatmap-opacity", [
        "interpolate",
        ["linear"],
        ["zoom"],
        10,
        Math.min(0.95, effectiveOpacity + 0.1),
        14.8,
        Math.max(0.25, effectiveOpacity * 0.45),
      ]);
    }
    if (map.getLayer("layer-interventions-points")) {
      map.setLayoutProperty(
        "layer-interventions-points",
        "visibility",
        showInterv ? "visible" : "none"
      );
    }
  }, [activeLayer, lstZone, heatmapOpacity, is3DMode, basemap, core, mapReady, viewMode]);

  // Sync District Borders toggle
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || viewMode !== "dashboard") return;
    if (map.getLayer("districts-outline")) {
      map.setLayoutProperty(
        "districts-outline",
        "visibility",
        showDistrictBorders ? "visible" : "none"
      );
    }
  }, [showDistrictBorders, mapReady, viewMode]);

  // Sync Selected District Outline highlight
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer("districts-selected-outline")) {
      map.setFilter("districts-selected-outline", [
        "==",
        ["get", "districtId"],
        selectedDistrictId ?? "",
      ]);
    }
  }, [selectedDistrictId, mapReady]);

  // Clear selected grid highlight when inspector closed
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || selectedGrid) return;
    const src = map.getSource("selected-grid-source") as
      | maplibregl.GeoJSONSource
      | undefined;
    src?.setData({ type: "FeatureCollection", features: [] });
  }, [selectedGrid, mapReady]);

  // Lazy-load real NSGA-II selected grids for Interventions Map Layer
  useEffect(() => {
    if (viewMode !== "dashboard" || activeLayer !== "interventions") return;
    let cancelled = false;

    async function buildInterventionLayer() {
      const centroids =
        centroidsRef.current ?? (await loadCandidateCentroids());
      centroidsRef.current = centroids;

      let gridIds: string[] = [];
      if (interventionFilter === "ALL") {
        const sc = await loadScenarioDetail(scenario, strategy);
        gridIds = sc.selectedGridIds;
      } else {
        const flt = await loadInterventionFilter(scenario);
        if (interventionFilter === "GREENING") {
          const merged = new Set<string>([
            ...(flt.interventions.I01?.gridIds ?? []),
            ...(flt.interventions.I03?.gridIds ?? []),
            ...(flt.interventions.I05?.gridIds ?? []),
          ]);
          gridIds = Array.from(merged);
        } else {
          gridIds =
            flt.interventions[interventionFilter as InterventionCode]
              ?.gridIds ?? [];
        }
      }

      if (cancelled) return;

      const features = [];
      for (const id of gridIds) {
        const c = centroids[id];
        if (!c) continue;
        features.push({
          type: "Feature" as const,
          geometry: {
            type: "Point" as const,
            coordinates: [c[0], c[1]],
          },
          properties: {
            gridId: id,
            lst: c[2] ?? 36.5,
            hpi: c[4] ?? 0.2,
            districtId: c[5],
          },
        });
      }

      setInterventionPointsGeo({
        type: "FeatureCollection",
        features,
      });
    }

    buildInterventionLayer().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [viewMode, activeLayer, scenario, strategy, interventionFilter]);

  const interventionFeatureCount = useMemo(
    () => interventionPointsGeo.features.length,
    [interventionPointsGeo]
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource("interventions-source") as
      | maplibregl.GeoJSONSource
      | undefined;
    if (src) {
      src.setData(interventionPointsGeo as unknown as GeoJSON.FeatureCollection);
    }
  }, [interventionPointsGeo, interventionFeatureCount, mapReady]);

  // Sync satellite color tone between Globe (Emerald-Navy Earth) and Palembang Dashboard (Natural True Color)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (viewMode === "dashboard") {
      if (map.getLayer("bg-space")) {
        map.setPaintProperty("bg-space", "background-color", "#101C17");
        map.setPaintProperty("bg-space", "background-opacity", 1);
      }
      if (map.getLayer("basemap-satellite")) {
        map.setPaintProperty("basemap-satellite", "raster-hue-rotate", 0);
        map.setPaintProperty("basemap-satellite", "raster-saturation", -0.08);
        map.setPaintProperty("basemap-satellite", "raster-contrast", 0.08);
        map.setPaintProperty("basemap-satellite", "raster-brightness-min", 0);
        map.setPaintProperty("basemap-satellite", "raster-brightness-max", 0.9);
      }
    }
  }, [viewMode, mapReady]);

  // Sync Interactive LST Bar Chart Filter (highlight every real Palembang grid in clicked temperature range!)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const src = map.getSource("lst-filter-source") as
      | maplibregl.GeoJSONSource
      | undefined;

    if (viewMode !== "dashboard" || !lstRangeFilter) {
      if (map.getLayer("lst-filter-halo")) {
        map.setLayoutProperty("lst-filter-halo", "visibility", "none");
      }
      if (map.getLayer("lst-filter-points")) {
        map.setLayoutProperty("lst-filter-points", "visibility", "none");
      }
      src?.setData({ type: "FeatureCollection", features: [] });
      return;
    }

    let cancelled = false;
    const activeFilter = lstRangeFilter;

    (allLstRef.current ? Promise.resolve(allLstRef.current) : loadAllGridLst())
      .then((rows) => {
        if (cancelled || !mapRef.current) return;
        allLstRef.current = rows;
        const features: GeoJSON.Feature[] = [];
        let minLon = Infinity;
        let maxLon = -Infinity;
        let minLat = Infinity;
        let maxLat = -Infinity;

        for (const r of rows) {
          const lst = r[2];
          const isLastBin = activeFilter.binIndex === 19;
          const inRange = isLastBin
            ? lst >= activeFilter.min && lst <= activeFilter.max + 0.01
            : lst >= activeFilter.min && lst < activeFilter.max;
          if (inRange) {
            const lon = r[0];
            const lat = r[1];
            if (lon < minLon) minLon = lon;
            if (lon > maxLon) maxLon = lon;
            if (lat < minLat) minLat = lat;
            if (lat > maxLat) maxLat = lat;
            features.push({
              type: "Feature",
              geometry: { type: "Point", coordinates: [lon, lat] },
              properties: {
                gridId: r[5],
                districtId: r[4],
                lst,
                ndvi: r[3],
              },
            });
          }
        }

        const currentMap = mapRef.current;
        const liveSrc = currentMap.getSource("lst-filter-source") as
          | maplibregl.GeoJSONSource
          | undefined;
        liveSrc?.setData({ type: "FeatureCollection", features });

        const isSparse = features.length <= 180;
        if (currentMap.getLayer("lst-filter-halo")) {
          currentMap.setLayoutProperty(
            "lst-filter-halo",
            "visibility",
            isSparse ? "visible" : "none"
          );
          currentMap.setPaintProperty(
            "lst-filter-halo",
            "circle-color",
            activeFilter.color
          );
        }
        if (currentMap.getLayer("lst-filter-points")) {
          currentMap.setLayoutProperty(
            "lst-filter-points",
            "visibility",
            "visible"
          );
          currentMap.setPaintProperty(
            "lst-filter-points",
            "circle-color",
            activeFilter.color
          );
          currentMap.setPaintProperty(
            "lst-filter-points",
            "circle-radius",
            isSparse
              ? ["interpolate", ["linear"], ["zoom"], 10, 5.5, 13, 7, 16, 9]
              : ["interpolate", ["linear"], ["zoom"], 10, 2.2, 13, 3.8, 16, 6]
          );
          currentMap.setPaintProperty(
            "lst-filter-points",
            "circle-stroke-width",
            isSparse ? 1.8 : 0.7
          );
        }

        // Frame sparse extreme hotspots cleanly on the Palembang map!
        if (isSparse && features.length > 0 && Number.isFinite(minLon)) {
          if (features.length === 1 || (maxLon - minLon < 0.004 && maxLat - minLat < 0.004)) {
            currentMap.flyTo({
              center: [(minLon + maxLon) / 2, (minLat + maxLat) / 2],
              zoom: 14.5,
              pitch: 24,
              duration: 950,
              essential: true,
            });
          } else {
            currentMap.fitBounds(
              [
                [minLon, minLat],
                [maxLon, maxLat],
              ],
              {
                padding: { top: 82, bottom: 100, left: 82, right: 390 },
                maxZoom: 13.8,
                pitch: 20,
                duration: 1000,
                essential: true,
              }
            );
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [lstRangeFilter, viewMode, mapReady]);

  // Handle external flyTo requests
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !flyToRequest) return;

    if (flyToRequest.bounds) {
      const [w, s, e, n] = flyToRequest.bounds;
      map.fitBounds(
        [
          [w, s],
          [e, n],
        ],
        {
          padding: { top: 72, bottom: 80, left: 76, right: 375 },
          pitch: flyToRequest.pitch ?? (is3DModeRef.current ? 58 : 28),
          duration: 1000,
          essential: true,
        }
      );
    } else if (flyToRequest.coordinates) {
      map.flyTo({
        center: flyToRequest.coordinates,
        zoom: flyToRequest.zoom ?? (is3DModeRef.current ? 15.6 : 14.2),
        pitch: flyToRequest.pitch ?? (is3DModeRef.current ? 62 : 34),
        bearing: flyToRequest.bearing ?? (is3DModeRef.current ? -24 : 0),
        duration: 1000,
        essential: true,
      });
    }
  }, [flyToRequest, mapReady]);

  return (
    <div
      className={`fixed inset-0 z-0 overflow-hidden transition-colors duration-700 ${
        viewMode !== "dashboard" ? "bg-[#06131C]" : "bg-[#101C17]"
      }`}
    >
      {/* DEEP-SPACE GALAXY BACKDROP (sits cleanly BEHIND the transparent WebGL 3D Earth canvas!) */}
      <div
        className={`pointer-events-none fixed inset-0 z-0 transition-opacity duration-1000 ${
          viewMode !== "dashboard" ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/space-galaxy-bg.jpg"
          alt=""
          className="galaxy-drift h-full w-full object-cover object-center select-none"
        />
        {/* Luminous Emerald-Cyan Atmospheric Limb Halo behind centered 3D Earth + subtle edge readability vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(74, 212, 168, 0.36) 0%, rgba(45, 174, 150, 0.24) 22%, rgba(16, 78, 96, 0.12) 33%, rgba(6, 19, 28, 0.14) 55%, rgba(4, 13, 20, 0.52) 100%)",
          }}
        />
      </div>

      {/* TRANSPARENT MAPLIBRE 3D GLOBE & PALEMBANG MAP CANVAS */}
      <div
        ref={containerRef}
        className="relative z-[2] h-full w-full"
        aria-label="Peta Interaktif dan Globe 3D CLIMORA Kota Palembang"
      />

      {/* Graceful WebGL2 Recovery Overlay (prevents red crash screen if GPU resets) */}
      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B202A]/90 px-6 backdrop-blur-md">
          <div className="eco-glass max-w-md rounded-2xl p-5 text-center">
            <div className="text-[14px] font-semibold text-[#F4F7F3]">
              Peta 3D WebGL2 Perlu Dimuat Ulang
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-[#C6DFDC]/85">
              {webglError} Tutup tab peta ganda yang tidak dipakai, lalu muat
              ulang halaman ini.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex items-center justify-center rounded-full bg-[#198754] px-5 py-2 text-[11.5px] font-semibold text-[#F4F7F3] hover:bg-[#1E9B60] cursor-pointer"
            >
              Muat Ulang Peta
            </button>
          </div>
        </div>
      )}

      {/* Subtle cinematic edge vignette ONLY in Palembang Dashboard mode */}
      {viewMode === "dashboard" && (
        <div
          className="pointer-events-none fixed inset-0 z-[3]"
          style={{
            background:
              "linear-gradient(180deg, rgba(8, 20, 15, 0.48) 0%, transparent 16%, transparent 76%, rgba(8, 20, 15, 0.56) 100%), linear-gradient(90deg, rgba(8, 20, 15, 0.30) 0%, transparent 16%, transparent 74%, rgba(8, 20, 15, 0.42) 100%)",
          }}
        />
      )}
    </div>
  );
}
