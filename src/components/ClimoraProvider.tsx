"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { loadCoreBundle } from "@/lib/climora-data";
import type {
  BasemapMode,
  CoreDatasetBundle,
  DistrictSummary,
  FlyToRequest,
  InterventionCode,
  LstRangeFilter,
  LstZoneId,
  MapLayerId,
  NavPanelId,
  ScenarioCode,
  SelectedGridInspector,
  StrategyCode,
  ViewMode,
} from "@/types/climora";

interface ClimoraContextValue {
  core: CoreDatasetBundle | null;
  loading: boolean;
  error: string | null;

  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  enterPalembang: () => void;
  returnToGlobe: () => void;

  activePanel: NavPanelId;
  setActivePanel: (panel: NavPanelId) => void;
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  selectNavPanel: (panel: NavPanelId) => void;
  sidebarExpanded: boolean;
  setSidebarExpanded: (expanded: boolean) => void;

  activeLayer: MapLayerId;
  setActiveLayer: (layer: MapLayerId) => void;
  lstZone: LstZoneId;
  setLstZone: (zone: LstZoneId) => void;
  basemap: BasemapMode;
  setBasemap: (basemap: BasemapMode) => void;
  is3DMode: boolean;
  setIs3DMode: (enabled: boolean) => void;
  heatmapOpacity: number;
  setHeatmapOpacity: (opacity: number) => void;
  showDistrictBorders: boolean;
  setShowDistrictBorders: (show: boolean) => void;
  showPriorityOverlay: boolean;
  setShowPriorityOverlay: (show: boolean) => void;

  scenario: ScenarioCode;
  setScenario: (s: ScenarioCode) => void;
  strategy: StrategyCode;
  setStrategy: (st: StrategyCode) => void;
  interventionFilter: InterventionCode | "ALL" | "GREENING";
  setInterventionFilter: (f: InterventionCode | "ALL" | "GREENING") => void;

  selectedDistrictId: string | null;
  setSelectedDistrictId: (id: string | null) => void;
  selectedDistrict: DistrictSummary | null;
  selectedGrid: SelectedGridInspector | null;
  setSelectedGrid: (grid: SelectedGridInspector | null) => void;
  lstRangeFilter: LstRangeFilter | null;
  setLstRangeFilter: (filter: LstRangeFilter | null) => void;

  flyToRequest: FlyToRequest | null;
  requestFlyTo: (
    opts: Omit<FlyToRequest, "seq">
  ) => void;
  top5Districts: DistrictSummary[];
}

const ClimoraContext = createContext<ClimoraContextValue | null>(null);

export function ClimoraProvider({ children }: { children: React.ReactNode }) {
  const [core, setCore] = useState<CoreDatasetBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>("globe");
  const [activePanel, setActivePanel] = useState<NavPanelId>("top5");
  const [panelOpen, setPanelOpen] = useState<boolean>(true);
  const [sidebarExpanded, setSidebarExpanded] = useState<boolean>(false);

  const [activeLayer, setActiveLayer] = useState<MapLayerId>("lst");
  const [lstZone, setLstZone] = useState<LstZoneId>("all");
  const [basemap, setBasemap] = useState<BasemapMode>("satellite");
  const [is3DMode, setIs3DMode] = useState<boolean>(false);
  const [heatmapOpacity, setHeatmapOpacity] = useState<number>(0.78);
  const [showDistrictBorders, setShowDistrictBorders] = useState<boolean>(true);
  const [showPriorityOverlay, setShowPriorityOverlay] = useState<boolean>(false);

  const [scenario, setScenario] = useState<ScenarioCode>("S2");
  const [strategy, setStrategy] = useState<StrategyCode>("compromise");
  const [interventionFilter, setInterventionFilter] = useState<
    InterventionCode | "ALL" | "GREENING"
  >("ALL");

  const [selectedDistrictId, setSelectedDistrictId] = useState<string | null>(
    null
  );
  const [selectedGrid, setSelectedGrid] =
    useState<SelectedGridInspector | null>(null);
  const [lstRangeFilter, setLstRangeFilter] = useState<LstRangeFilter | null>(
    null
  );
  const [flyToRequest, setFlyToRequest] = useState<FlyToRequest | null>(null);

  useEffect(() => {
    let active = true;
    loadCoreBundle()
      .then((bundle) => {
        if (!active) return;
        setCore(bundle);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat dataset");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const requestFlyTo = useCallback((opts: Omit<FlyToRequest, "seq">) => {
    setFlyToRequest((prev) => ({
      ...opts,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const enterPalembang = useCallback(() => {
    setViewMode("transitioning");
  }, []);

  const returnToGlobe = useCallback(() => {
    setIs3DMode(false);
    setBasemap("satellite");
    setLstZone("all");
    setLstRangeFilter(null);
    setSelectedGrid(null);
    setSelectedDistrictId(null);
    setViewMode("globe");
  }, []);

  const selectNavPanel = useCallback(
    (panel: NavPanelId) => {
      setActivePanel(panel);
      if (panel === "heatmap") {
        setActiveLayer("lst");
        setPanelOpen(false);
      } else {
        setPanelOpen(true);
        if (panel === "top5") {
          setActiveLayer("lst");
        } else if (panel === "simulation" || panel === "roadmap") {
          setActiveLayer("interventions");
        }
      }
    },
    []
  );

  const selectedDistrict = useMemo(() => {
    if (!core || !selectedDistrictId) return null;
    return (
      core.districtsData.districts.find(
        (d) => d.districtId === selectedDistrictId
      ) ?? null
    );
  }, [core, selectedDistrictId]);

  const top5Districts = useMemo(() => {
    if (!core) return [];
    return [...core.districtsData.districts]
      .sort((a, b) => b.priority.meanHPI - a.priority.meanHPI)
      .slice(0, 5);
  }, [core]);

  const value = useMemo<ClimoraContextValue>(
    () => ({
      core,
      loading,
      error,
      viewMode,
      setViewMode,
      enterPalembang,
      returnToGlobe,
      activePanel,
      setActivePanel,
      panelOpen,
      setPanelOpen,
      selectNavPanel,
      sidebarExpanded,
      setSidebarExpanded,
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
      showPriorityOverlay,
      setShowPriorityOverlay,
      scenario,
      setScenario,
      strategy,
      setStrategy,
      interventionFilter,
      setInterventionFilter,
      selectedDistrictId,
      setSelectedDistrictId,
      selectedDistrict,
      selectedGrid,
      setSelectedGrid,
      lstRangeFilter,
      setLstRangeFilter,
      flyToRequest,
      requestFlyTo,
      top5Districts,
    }),
    [
      core,
      loading,
      error,
      viewMode,
      enterPalembang,
      returnToGlobe,
      activePanel,
      panelOpen,
      selectNavPanel,
      sidebarExpanded,
      activeLayer,
      lstZone,
      basemap,
      is3DMode,
      heatmapOpacity,
      showDistrictBorders,
      showPriorityOverlay,
      scenario,
      strategy,
      interventionFilter,
      selectedDistrictId,
      selectedDistrict,
      selectedGrid,
      lstRangeFilter,
      flyToRequest,
      requestFlyTo,
      top5Districts,
    ]
  );

  return (
    <ClimoraContext.Provider value={value}>{children}</ClimoraContext.Provider>
  );
}

export function useClimora(): ClimoraContextValue {
  const ctx = useContext(ClimoraContext);
  if (!ctx) {
    throw new Error("useClimora harus digunakan di dalam ClimoraProvider");
  }
  return ctx;
}
