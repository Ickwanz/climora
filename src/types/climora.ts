export type ScenarioCode = "S1" | "S2" | "S3";
export type StrategyCode = "coverage" | "compromise" | "equity";
export type InterventionCode = "I01" | "I02" | "I03" | "I04" | "I05" | "I06";
export type MapLayerId =
  | "lst"
  | "ndvi"
  | "hai"
  | "hpi"
  | "populationDensity"
  | "centrality"
  | "tree"
  | "built"
  | "open"
  | "water"
  | "landcover"
  | "interventions";
export type LstZoneId =
  | "all"
  | "cold"
  | "cool"
  | "moderate"
  | "warm"
  | "hot"
  | "extreme";
export type BasemapMode = "grid" | "satellite" | "street";
export type ViewMode = "globe" | "transitioning" | "dashboard";
export type NavPanelId =
  | "overview"
  | "heatmap"
  | "top5"
  | "simulation"
  | "roadmap"
  | "evaluation"
  | "methodology";

export interface OverviewScenarioSummary {
  capacityPercent: number;
  selectedGrid: number;
  coveragePercent: number;
  coverageStd: number;
  coverageRetention: number;
  inequalityPP: number;
  inequalityReductionPercent: number;
  jaccardIndex: number;
  alwaysSelected: number;
}

export interface OverviewData {
  project: {
    name: string;
    city: string;
    province: string;
    country: string;
    version: string;
    studyPeriod: string;
    generatedAt: string;
  };
  geography: {
    areaKm2: number;
    districtCount: number;
    latitude: number;
    longitude: number;
    bounds: [number, number, number, number];
    gridResolutionM: number;
    totalGrid: number;
    candidateGrid: number;
    candidateAreaKm2: number;
  };
  environment: {
    meanGridSurfaceTemperatureC: number;
    maxGridSurfaceTemperatureC: number;
    minGridSurfaceTemperatureC: number;
    meanGridNDVI: number;
    meanCandidateHAI: number;
    meanCandidateHPI: number;
    maxCandidateHPI: number;
  };
  performance: {
    optimizationRuns: number;
    coverageRetentionPercent: number;
    inequalityReductionPercent: number;
    coverageLossPP: number;
    spatialStability: number;
    maxHypervolumeCV: number;
  };
  optimization: {
    algorithm: string;
    populationSize: number;
    generations: number;
    randomSeeds: number;
    defaultScenario: ScenarioCode;
    scenarios: Record<ScenarioCode, OverviewScenarioSummary>;
  };
  metadata: {
    temperatureType: string;
    activityType: string;
    interventionStatus: string;
    fieldVerificationRequired: boolean;
    liveData: boolean;
  };
}

export interface GlobeConfig {
  destination: string;
  center: [number, number];
  bounds: [[number, number], [number, number]];
  camera: {
    initialZoom: number;
    countryZoom: number;
    cityZoom: number;
    detailZoom: number;
    pitch: number;
    bearing: number;
  };
}

export interface DistrictOptStat {
  baselineCoveragePercent: number;
  climoraCoveragePercent: number;
  coverageStd: number;
  coverageChangePP: number;
}

export interface DistrictSummary {
  districtId: string;
  districtName: string;
  totalGrid: number;
  candidateGrid: number;
  candidatePercent: number;
  temperature: {
    mean: number;
    minimum: number;
    maximum: number;
    median: number;
  };
  vegetation: {
    meanNDVI: number;
    meanTreePercent: number;
    meanOpenPercent: number;
  };
  urban: {
    meanBuiltPercent: number;
    meanPopulationDensity: number;
    poiCount: number;
    roadLengthKm: number;
  };
  priority: {
    meanHAI: number;
    meanHPI: number;
    maxHPI: number;
    highPriorityGrid: number;
  };
  optimization: Record<ScenarioCode, DistrictOptStat>;
}

export interface DistrictsResponse {
  totalDistricts: number;
  metadata: {
    descriptiveStatistics: string;
    optimizationStatistics: string;
    optimizationRunsPerScenario: number;
  };
  districts: DistrictSummary[];
}

export interface LayerMeta {
  name: string;
  englishName: string;
  unit: string;
  colors: string[];
  description: string;
  property: string;
  minimum: number;
  maximum: number;
  mean: number;
  breaks: number[];
  classification: string;
  displayMultiplier: number;
  noDataColor: string;
  availableGrid: number;
}

export interface LayersConfig {
  defaultLayer: string;
  defaultScenario: ScenarioCode;
  defaultOpacity: number;
  layers: Record<string, LayerMeta>;
}

export interface RasterManifest {
  width: number;
  height: number;
  bounds: [number, number, number, number];
  coordinates: [
    [number, number],
    [number, number],
    [number, number],
    [number, number],
  ];
  sourceNote: string;
  files: {
    lst: string;
    ndvi: string;
    hpi: string;
    landcover: string;
    hai?: string;
    populationDensity?: string;
    centrality?: string;
    tree?: string;
    built?: string;
    open?: string;
    water?: string;
  };
  lstZones?: Record<Exclude<LstZoneId, "all">, string>;
}

export interface OptimizationManifest {
  algorithm: string;
  version: string;
  defaultScenario: ScenarioCode;
  defaultStrategy: StrategyCode;
  displaySeed: number;
  evaluationSeeds: number;
  populationSize: number;
  generations: number;
  availableCapacities: number[];
  strategies: {
    id: StrategyCode;
    name: string;
    color: string;
    description: string;
  }[];
  solutions: {
    scenario: ScenarioCode;
    capacityPercent: number;
    strategy: StrategyCode;
    strategyName: string;
    solutionId: string;
    selectedGridCount: number;
    coveragePercent: number;
    inequalityPP: number;
    file: string;
  }[];
  paretoFiles: Record<ScenarioCode, string>;
  stabilityFiles: Record<ScenarioCode, string>;
  metadata: {
    selectionType: string;
    gridJoinKey: string;
    solutionStatistics: string;
    researchStatistics: string;
    stabilityScope: string;
  };
}

export interface ScenarioDetail {
  scenario: ScenarioCode;
  capacityPercent: number;
  strategy: StrategyCode;
  strategyName: string;
  solutionId: string;
  seed: number;
  selectedGridCount: number;
  performance: {
    coveragePercent: number;
    inequalityPP: number;
    minDistrictCoveragePercent: number;
    maxDistrictCoveragePercent: number;
  };
  districts: {
    districtId: string;
    districtName: string;
    coveragePercent: number;
  }[];
  selectedGridIds: string[];
}

export interface ParetoPoint {
  id: string;
  coveragePercent: number;
  inequalityPP: number;
  selectedGridCount: number;
  minDistrictCoveragePercent: number;
  maxDistrictCoveragePercent: number;
  strategy: StrategyCode | null;
  isRepresentative: boolean;
}

export interface ParetoData {
  scenario: ScenarioCode;
  capacityPercent: number;
  seed: number;
  totalSolutions: number;
  xAxis: { property: string; label: string; unit: string; direction: string };
  yAxis: { property: string; label: string; unit: string; direction: string };
  points: ParetoPoint[];
}

export interface StabilityData {
  scenario: ScenarioCode;
  totalRuns: number;
  strategy: StrategyCode;
  defaultSelectionCount: number;
  alwaysSelected: number;
  highConsistency: number;
  selectionCountByGrid: Record<string, number>;
}

export interface InterventionCatalogItem {
  name: string;
  englishName: string;
  color: string;
  icon: string;
  description: string;
  verification: string;
}

export interface InterventionCatalog {
  method: string;
  fieldVerificationRequired: boolean;
  allowMultipleInterventions: boolean;
  consistencyThreshold: number;
  catalog: Record<InterventionCode, InterventionCatalogItem>;
  rules: {
    thresholds: Record<string, number>;
    poi_categories: string[];
    interventions: Record<InterventionCode, string>;
    status: string;
  };
}

export interface InterventionStat {
  scenario: ScenarioCode;
  code: InterventionCode;
  intervention: string;
  total_grid: number;
  percentage: number;
  mean_lst_c: number;
  mean_ndvi: number;
  mean_hpi: number;
}

export interface InterventionFilterData {
  scenario: ScenarioCode;
  capacityPercent: number;
  strategy: StrategyCode;
  selectionThreshold: number;
  totalRuns: number;
  totalConsistentGrid: number;
  multiLabel: boolean;
  interventions: Record<
    InterventionCode,
    {
      name: string;
      color: string;
      totalGrid: number;
      percentage: number;
      gridIds: string[];
    }
  >;
}

export interface GridDetailRecord {
  coordinates: [number, number];
  road: { name: string | null; distanceM: number | null };
  nearestFacility: {
    name: string | null;
    category: string | null;
    distanceM: number | null;
  };
  surroundings: {
    poiCount100m: number;
    poiDiversity100m: number;
    categories: string[];
  };
  priority: {
    haiClass: string;
    hpiClass: string;
    hpiRank: number;
  };
  interventions: { code: InterventionCode; reason: string }[];
  alternativeCount: number;
  verificationRequired: boolean;
}

export interface DistrictDetailsFile {
  districtId: string;
  districtName: string;
  totalLocations: number;
  locations: Record<string, GridDetailRecord>;
}

export interface RankedLocation {
  rank: number;
  gridId: string;
  districtId: string;
  districtName: string;
  roadName: string | null;
  facilityName: string | null;
  coordinates: [number, number];
  lst: number;
  ndvi: number;
  hai: number;
  hpi: number;
  selectionCount: number;
  interventionCodes: InterventionCode[];
}

export interface RankedRoad {
  district: string;
  road_name: string;
  priority_grids: number;
  mean_lst_c: number;
  mean_ndvi: number;
  mean_hai: number;
  mean_hpi: number;
  total_hpi: number;
  mean_consistency: number;
  scenario: ScenarioCode;
  road_rank: number;
}

export type RankingsData = Record<
  ScenarioCode,
  {
    locations: RankedLocation[];
    roads: RankedRoad[];
  }
>;

export interface PerformanceData {
  multiSeedSummary: {
    scenario: ScenarioCode;
    selected_grid: number;
    total_runs: number;
    coverage_mean: number;
    coverage_std: number;
    inequality_mean: number;
    inequality_std: number;
    retention_mean: number;
    baseline_coverage: number;
    baseline_inequality: number;
    jaccard_mean: number;
    jaccard_std: number;
    final_hv_mean: number;
    hv_cv_pct: number;
    coverage_loss_pp: number;
    inequality_reduction_pp: number;
    inequality_reduction_pct: number;
    always_selected: number;
    consistency_pct: number;
    capacity_pct: number;
  }[];
  baselineComparison: {
    scenario: ScenarioCode;
    method: string;
    selected_grid: number;
    coverage_pct: number;
    inequality_pp: number;
    min_district_coverage_pct: number;
    max_district_coverage_pct: number;
    coverage_retention_pct: number;
  }[];
  convergence: {
    scenario: ScenarioCode;
    initial_hv_mean: number;
    final_hv_mean: number;
    final_hv_std: number;
    hv_gain_mean_pct: number;
    last_25_gain_mean_pct: number;
    last_25_gain_max_pct: number;
    initial_gap_mean_pp: number;
    final_gap_mean_pp: number;
    hv_cv_pct: number;
  }[];
  spatialStability: {
    scenario: ScenarioCode;
    total_pairs: number;
    jaccard_mean: number;
    jaccard_std: number;
    jaccard_min: number;
    jaccard_median: number;
    jaccard_max: number;
  }[];
  metadata: {
    baselineComparisonNSGASeed: number;
    multiSeedRunsPerScenario: number;
    mainResearchResults: string;
  };
}

export interface SensitivityData {
  weights: {
    scenario: string;
    poi_weight: number;
    centrality_weight: number;
    population_weight: number;
    mean_hpi: number;
    max_hpi: number;
    spearman_rho: number;
    mean_rank_displacement: number;
    jaccard_20pct: number;
    retained_20pct_pct: number;
  }[];
  formulas: {
    scenario: string;
    mean_score: number;
    std_score: number;
    max_score: number;
    spearman_rho: number;
    jaccard_20pct: number;
    retained_20pct_pct: number;
  }[];
  resolution: {
    capacity: string;
    selected_grid_100m: number;
    selected_grid_200m: number;
    area_100m_km2: number;
    area_200m_km2: number;
    intersection_km2: number;
    spatial_jaccard: number;
    retention_100m_pct: number;
    retention_200m_pct: number;
  }[];
}

export interface HistogramBin {
  min: number;
  max: number;
  count: number;
}

export interface DistributionsData {
  temperature: HistogramBin[];
  vegetation: HistogramBin[];
  humanActivity: HistogramBin[];
  heatPriority: HistogramBin[];
  haiClassification: { category: string; count: number; percentage: number }[];
  hpiClassification: { category: string; count: number; percentage: number }[];
}

export interface SearchItem {
  type: "district" | "road" | "facility";
  name: string;
  districtId: string;
  districtName: string;
  searchText: string;
  coordinates: [number, number];
  bounds?: [number, number, number, number];
  zoom: number;
  gridId?: string;
}

export interface SearchIndexData {
  totalItems: number;
  coordinateOrder: string;
  locationScope: string;
  coordinateType: string;
  items: SearchItem[];
}

export type CandidateCentroidTuple = [
  number, // lon
  number, // lat
  number | null, // lst
  number | null, // ndvi
  number | null, // hpi
  string, // districtId
];

export type CandidateCentroidsMap = Record<string, CandidateCentroidTuple>;

export type AllGridLstTuple = [
  number, // lon
  number, // lat
  number, // lst
  number | null, // ndvi
  string, // districtId
  string, // gridId
  number, // eligible (1 | 0)
];

export interface LstRangeFilter {
  binIndex: number;
  min: number;
  max: number;
  label: string;
  color: string;
  count: number;
}

export interface GridProperties {
  gridId: string;
  districtId: string;
  lst: number | null;
  ndvi: number | null;
  hai: number | null;
  hpi: number | null;
  populationDensity: number | null;
  centrality: number | null;
  poiCount: number | null;
  roadLength: number | null;
  tree: number | null;
  built: number | null;
  open: number | null;
  water: number | null;
  eligible: boolean;
}

export interface GeoJsonFeature<P = Record<string, unknown>> {
  type: "Feature";
  geometry: {
    type: string;
    coordinates: unknown;
  };
  properties: P;
}

export interface GeoJsonCollection<P = Record<string, unknown>> {
  type: "FeatureCollection";
  features: GeoJsonFeature<P>[];
}

export interface EnrichedDistrictProps {
  districtId: string;
  districtName: string;
  areaKm2: number;
  priorityRank: number;
  isTop5: boolean;
  meanLST: number;
  maxLST: number;
  meanNDVI: number;
  meanTreePercent: number;
  meanBuiltPercent: number;
  meanOpenPercent: number;
  meanPopDensity: number;
  meanHAI: number;
  meanHPI: number;
  maxHPI: number;
  highPriorityGrid: number;
  candidateGrid: number;
  totalGrid: number;
  centerLon: number;
  centerLat: number;
}

export interface SelectedGridInspector {
  gridId: string;
  districtId: string;
  districtName: string;
  coordinates: [number, number];
  lst: number | null;
  ndvi: number | null;
  hai: number | null;
  hpi: number | null;
  tree: number | null;
  built: number | null;
  open: number | null;
  water: number | null;
  populationDensity: number | null;
  eligible: boolean;
  detail: GridDetailRecord | null;
}

export interface FlyToRequest {
  coordinates?: [number, number];
  bounds?: [number, number, number, number];
  zoom?: number;
  pitch?: number;
  bearing?: number;
  seq: number;
}

export interface CoreDatasetBundle {
  overview: OverviewData;
  globeConfig: GlobeConfig;
  districtsData: DistrictsResponse;
  layersConfig: LayersConfig;
  rasterManifest: RasterManifest;
  optimizationManifest: OptimizationManifest;
  interventionCatalog: InterventionCatalog;
  interventionStats: InterventionStat[];
  rankings: RankingsData;
  districtsGeo: GeoJsonCollection<EnrichedDistrictProps>;
  districtCentersGeo: GeoJsonCollection<EnrichedDistrictProps>;
}
