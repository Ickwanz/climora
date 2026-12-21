import type {
  AllGridLstTuple,
  CandidateCentroidsMap,
  CoreDatasetBundle,
  DistrictDetailsFile,
  DistrictsResponse,
  DistributionsData,
  EnrichedDistrictProps,
  GeoJsonCollection,
  GlobeConfig,
  GridProperties,
  InterventionCatalog,
  InterventionFilterData,
  InterventionStat,
  LayersConfig,
  OptimizationManifest,
  OverviewData,
  ParetoData,
  PerformanceData,
  RankedLocation,
  RankingsData,
  RasterManifest,
  ScenarioCode,
  ScenarioDetail,
  SearchIndexData,
  SensitivityData,
  StabilityData,
  StrategyCode,
} from "@/types/climora";

const fetchCache = new Map<string, Promise<unknown>>();

async function fetchJsonCached<T>(url: string): Promise<T> {
  const existing = fetchCache.get(url);
  if (existing) {
    return existing as Promise<T>;
  }
  const promise = fetch(url).then(async (res) => {
    if (!res.ok) {
      fetchCache.delete(url);
      throw new Error(`Gagal memuat ${url} (${res.status})`);
    }
    return (await res.json()) as T;
  });
  fetchCache.set(url, promise);
  return promise;
}

export async function loadCoreBundle(): Promise<CoreDatasetBundle> {
  const [
    overview,
    globeConfig,
    districtsData,
    layersConfig,
    rasterManifest,
    optimizationManifest,
    interventionCatalog,
    interventionStats,
    rankings,
    districtsGeo,
    districtCentersGeo,
  ] = await Promise.all([
    fetchJsonCached<OverviewData>("/data/overview/overview.json"),
    fetchJsonCached<GlobeConfig>("/data/overview/globe_config.json"),
    fetchJsonCached<DistrictsResponse>("/data/analytics/districts.json"),
    fetchJsonCached<LayersConfig>("/data/spatial/layers.json"),
    fetchJsonCached<RasterManifest>("/data/spatial/rasters/manifest.json"),
    fetchJsonCached<OptimizationManifest>("/data/optimization/manifest.json"),
    fetchJsonCached<InterventionCatalog>("/data/interventions/catalog.json"),
    fetchJsonCached<InterventionStat[]>("/data/analytics/interventions.json"),
    fetchJsonCached<RankingsData>("/data/analytics/rankings.json"),
    fetchJsonCached<GeoJsonCollection<EnrichedDistrictProps>>(
      "/data/boundaries/districts_enriched.geojson"
    ),
    fetchJsonCached<GeoJsonCollection<EnrichedDistrictProps>>(
      "/data/boundaries/district_centers.geojson"
    ),
  ]);

  return {
    overview,
    globeConfig,
    districtsData,
    layersConfig,
    rasterManifest,
    optimizationManifest,
    interventionCatalog,
    interventionStats,
    rankings,
    districtsGeo,
    districtCentersGeo,
  };
}

export function loadCandidateCentroids(): Promise<CandidateCentroidsMap> {
  return fetchJsonCached<CandidateCentroidsMap>(
    "/data/spatial/candidate_centroids.json"
  );
}

export function loadAllGridLst(): Promise<AllGridLstTuple[]> {
  return fetchJsonCached<AllGridLstTuple[]>("/data/spatial/all_grid_lst.json");
}

export function loadScenarioDetail(
  scenario: ScenarioCode,
  strategy: StrategyCode
): Promise<ScenarioDetail> {
  return fetchJsonCached<ScenarioDetail>(
    `/data/optimization/scenarios/${scenario}_${strategy}.json`
  );
}

export function loadParetoData(scenario: ScenarioCode): Promise<ParetoData> {
  return fetchJsonCached<ParetoData>(
    `/data/optimization/pareto/${scenario}.json`
  );
}

export function loadStabilityData(
  scenario: ScenarioCode
): Promise<StabilityData> {
  return fetchJsonCached<StabilityData>(
    `/data/optimization/stability/${scenario}.json`
  );
}

export function loadInterventionFilter(
  scenario: ScenarioCode
): Promise<InterventionFilterData> {
  return fetchJsonCached<InterventionFilterData>(
    `/data/interventions/filters/${scenario}.json`
  );
}

export function loadDistrictGrids(
  districtId: string
): Promise<GeoJsonCollection<GridProperties>> {
  return fetchJsonCached<GeoJsonCollection<GridProperties>>(
    `/data/spatial/grids/${districtId}.geojson`
  );
}

export function loadDistrictDetails(
  districtId: string
): Promise<DistrictDetailsFile> {
  return fetchJsonCached<DistrictDetailsFile>(
    `/data/interventions/details/${districtId}.json`
  );
}

export function loadSearchIndex(): Promise<SearchIndexData> {
  return fetchJsonCached<SearchIndexData>("/data/search/index.json");
}

export function loadPerformanceData(): Promise<PerformanceData> {
  return fetchJsonCached<PerformanceData>("/data/analytics/performance.json");
}

export function loadSensitivityData(): Promise<SensitivityData> {
  return fetchJsonCached<SensitivityData>("/data/analytics/sensitivity.json");
}

export function loadDistributionsData(): Promise<DistributionsData> {
  return fetchJsonCached<DistributionsData>(
    "/data/analytics/distributions.json"
  );
}

export function formatNullable(
  val: number | null | undefined,
  decimals = 2,
  suffix = ""
): string {
  if (val === null || val === undefined || Number.isNaN(val)) {
    return "Data tidak tersedia";
  }
  return `${val.toFixed(decimals)}${suffix}`;
}

export function classifyTemp(lst: number | null): {
  label: string;
  color: string;
} {
  if (lst === null || Number.isNaN(lst)) {
    return { label: "Tidak tersedia", color: "#94A3B8" };
  }
  if (lst >= 43.0) return { label: "Ekstrem", color: "#991B1B" };
  if (lst >= 40.8) return { label: "Sangat Panas", color: "#EF4444" };
  if (lst >= 38.5) return { label: "Panas", color: "#F97316" };
  if (lst >= 36.2) return { label: "Hangat", color: "#EAB308" };
  if (lst >= 34.0) return { label: "Sedang", color: "#22C55E" };
  if (lst >= 31.8) return { label: "Sejuk", color: "#06B6D4" };
  return { label: "Sangat Sejuk", color: "#1E3A8A" };
}

export function classifyHpi(hpi: number | null): {
  label: string;
  badgeClass: string;
} {
  if (hpi === null || Number.isNaN(hpi)) {
    return {
      label: "Non-Kandidat",
      badgeClass: "bg-slate-500/20 text-slate-300 border-slate-500/30",
    };
  }
  if (hpi >= 0.35) {
    return {
      label: "Prioritas Sangat Tinggi",
      badgeClass: "bg-red-500/20 text-red-200 border-red-400/35",
    };
  }
  if (hpi >= 0.24) {
    return {
      label: "Prioritas Tinggi",
      badgeClass: "bg-orange-500/20 text-orange-200 border-orange-400/35",
    };
  }
  if (hpi >= 0.14) {
    return {
      label: "Prioritas Sedang",
      badgeClass: "bg-amber-500/20 text-amber-200 border-amber-400/35",
    };
  }
  return {
    label: "Prioritas Rendah",
    badgeClass: "bg-emerald-500/20 text-emerald-200 border-emerald-400/35",
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function exportLocationsExcel(
  locations: RankedLocation[],
  catalog: InterventionCatalog,
  scenario: ScenarioCode
) {
  const headers = [
    "Peringkat",
    "Grid ID",
    "Kecamatan",
    "Koridor Jalan",
    "Fasilitas Terdekat",
    "LST (°C)",
    "NDVI",
    "HAI",
    "HPI",
    "Konsistensi (/10 Run)",
    "Kode Intervensi",
    "Rekomendasi Intervensi",
    "Koordinat (Lon, Lat)",
  ];

  const rowsHtml = locations
    .map((loc) => {
      const names = loc.interventionCodes
        .map((c) => catalog.catalog[c]?.name ?? c)
        .join("; ");
      const cols = [
        String(loc.rank),
        loc.gridId,
        loc.districtName,
        loc.roadName ?? "Tidak tersedia",
        loc.facilityName ?? "Tidak tersedia",
        loc.lst.toFixed(2),
        loc.ndvi.toFixed(3),
        loc.hai.toFixed(3),
        loc.hpi.toFixed(4),
        `${loc.selectionCount}/10`,
        loc.interventionCodes.join(", "),
        names,
        `${loc.coordinates[0].toFixed(5)}, ${loc.coordinates[1].toFixed(5)}`,
      ];
      return `<tr>${cols.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`;
    })
    .join("");

  const html = `\uFEFF<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
<head><meta charset="utf-8" />
<style>
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
  table { border-collapse: collapse; width: 100%; }
  th { background-color: #123D2B; color: #FFFFFF; font-weight: bold; border: 1px solid #0B251A; padding: 6px 8px; text-align: left; }
  td { border: 1px solid #CBD5E1; padding: 5px 8px; }
  tr:nth-child(even) td { background-color: #F4F7F3; }
</style>
</head>
<body>
  <h3>CLIMORA 2026 — Rekomendasi Lokasi Prioritas Mitigasi Panas Kota Palembang (Skenario ${scenario})</h3>
  <p>Periode Analisis: Juli–September 2026 | Sumber: Landsat 8/9, Sentinel-2, ESA WorldCover 2021, GHSL, OSM, BPS via OCHA HDX | Status: Rekomendasi Awal (Memerlukan Verifikasi Lapangan)</p>
  <table>
    <thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`;

  const blob = new Blob([html], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  triggerDownload(blob, `CLIMORA_Palembang_2026_Prioritas_${scenario}.xls`);
}
