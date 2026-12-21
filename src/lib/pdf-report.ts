import { jsPDF } from "jspdf";
import { loadDistrictDetails } from "@/lib/climora-data";
import { matchPhotoSpotForGrid } from "@/lib/palembang-photos";
import type {
  CoreDatasetBundle,
  DistrictDetailsFile,
  InterventionCode,
  RankedLocation,
  ScenarioCode,
  SelectedGridInspector,
} from "@/types/climora";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Render the exact CLIMORA Concentric Contour-C logo onto a crisp high-DPI PNG data URL.
 */
async function renderClimoraLogoDataUrl(
  tone: "dark-header" | "light-bg" = "light-bg"
): Promise<string> {
  const outerStroke = tone === "dark-header" ? "#DCEFE1" : "#154734";
  const midStroke = tone === "dark-header" ? "#65B87A" : "#6D9780";
  const innerStroke = tone === "dark-header" ? "#2E8B5B" : "#BBD3C4";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 64 64" fill="none">
    <path d="M 41.3 25.3 A 9.6 9.6 0 1 0 41.3 38.7" stroke="${innerStroke}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M 45.4 21.8 A 14.8 14.8 0 1 0 45.4 42.2" stroke="${midStroke}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M 52.8 17.6 A 23.6 23.6 0 1 0 52.8 46.4 A 3.4 3.4 0 1 0 47.6 42.1 A 16.9 16.9 0 1 1 47.6 21.9 A 3.4 3.4 0 1 0 52.8 17.6 Z" stroke="${outerStroke}" stroke-width="3.1" stroke-linejoin="round"/>
  </svg>`;

  const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const img = await loadImage(dataUri);
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.drawImage(img, 0, 0, 256, 256);
  }
  return canvas.toDataURL("image/png");
}

interface MapPin {
  lon: number;
  lat: number;
  label: string;
  emphasis?: boolean;
}

/**
 * Render a formal, publication-grade light cartographic GIS map plate:
 * - Clean alabaster cartographic canvas (#F4F6F5) with neat coordinate grid
 * - Real 2026 smooth LST raster of Kota Palembang
 * - Crisp administrative boundaries of all 18 Palembang districts
 * - Radially de-overlapped numbered pins with clean leader lines to exact coordinates
 * - Minimal North arrow + scientific LST scale bar (28.6°C–45.0°C)
 */
async function renderPalembangMapDataUrl(
  core: CoreDatasetBundle,
  pins: MapPin[],
  titleCaption: string
): Promise<string> {
  const W = 1400;
  const H = 820;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Clean formal light cartographic paper canvas
  ctx.fillStyle = "#F4F6F5";
  ctx.fillRect(0, 0, W, H);

  // Subtle cartographic graticule lines
  ctx.strokeStyle = "rgba(18, 61, 43, 0.07)";
  ctx.lineWidth = 1;
  for (let x = 100; x < W; x += 140) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 80; y < H; y += 120) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  const [west, south, east, north] = core.rasterManifest.bounds;
  const padX = 76;
  const padTop = 50;
  const padBottom = 86;
  const mapW = W - padX * 2;
  const mapH = H - padTop - padBottom;

  const geoW = east - west;
  const geoH = north - south;
  const scale = Math.min(mapW / geoW, mapH / geoH);
  const drawW = geoW * scale;
  const drawH = geoH * scale;
  const offsetX = padX + (mapW - drawW) / 2;
  const offsetY = padTop + (mapH - drawH) / 2;

  const project = (lon: number, lat: number): [number, number] => [
    offsetX + (lon - west) * scale,
    offsetY + (north - lat) * scale,
  ];

  // 1. Draw real 2026 smooth LST raster
  try {
    const lstImg = await loadImage(core.rasterManifest.files.lst);
    ctx.save();
    ctx.globalAlpha = 0.96;
    ctx.drawImage(lstImg, offsetX, offsetY, drawW, drawH);
    ctx.restore();
  } catch {
    // Fallback cleanly to vector boundaries
  }

  // 2. Draw crisp 18 Palembang district boundaries
  for (const feat of core.districtsGeo.features) {
    const geom = feat.geometry;
    const isTop5 = feat.properties.isTop5;
    ctx.strokeStyle = isTop5
      ? "rgba(255, 255, 255, 0.92)"
      : "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = isTop5 ? 1.8 : 1.05;

    const drawPolygon = (rings: number[][][]) => {
      for (const ring of rings) {
        ctx.beginPath();
        ring.forEach(([lon, lat], i) => {
          const [px, py] = project(lon, lat);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.stroke();
      }
    };

    if (geom.type === "Polygon") {
      drawPolygon(geom.coordinates as number[][][]);
    } else if (geom.type === "MultiPolygon") {
      for (const poly of geom.coordinates as number[][][][]) {
        drawPolygon(poly);
      }
    }
  }

  // 3. Plot exact numbered selected location pins with radial de-overlap & clean leader lines
  const placed: [number, number][] = [];
  const offsets: [number, number][] = [
    [0, 0],
    [34, -26],
    [-34, -26],
    [38, 22],
    [-38, 22],
    [0, -40],
    [0, 40],
    [58, -8],
    [-58, -8],
    [48, -48],
    [-48, -48],
    [52, 42],
  ];

  for (const pin of pins) {
    const [rawX, rawY] = project(pin.lon, pin.lat);
    let drawX = rawX;
    let drawY = rawY;
    for (const [ox, oy] of offsets) {
      const candX = rawX + ox;
      const candY = rawY + oy;
      const collides = placed.some(
        ([px, py]) => Math.hypot(candX - px, candY - py) < 35
      );
      if (!collides) {
        drawX = candX;
        drawY = candY;
        break;
      }
    }
    placed.push([drawX, drawY]);

    // Clean cartographic leader line to exact anchor coordinate
    if (Math.hypot(drawX - rawX, drawY - rawY) > 4) {
      ctx.strokeStyle = "#101C17";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rawX, rawY);
      ctx.lineTo(drawX, drawY);
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#101C17";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(rawX, rawY, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Crisp drop shadow + formal badge
    ctx.save();
    ctx.shadowColor = "rgba(16, 28, 23, 0.35)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = pin.emphasis ? "#991B1B" : "#123D2B";
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(drawX, drawY, pin.emphasis ? 15 : 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = pin.emphasis ? "bold 13px sans-serif" : "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(pin.label, drawX, drawY + 0.5);
  }

  // 4. Clean subtle top-left cartographic header label
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  ctx.fillRect(24, 18, 540, 32);
  ctx.strokeStyle = "rgba(18, 61, 43, 0.22)";
  ctx.lineWidth = 1;
  ctx.strokeRect(24, 18, 540, 32);
  ctx.fillStyle = "#123D2B";
  ctx.font = "600 13.5px sans-serif";
  ctx.fillText(titleCaption, 38, 39);

  // 5. Minimal formal North arrow top-right
  const nx = W - 52;
  const ny = 48;
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  ctx.beginPath();
  ctx.arc(nx, ny, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(18, 61, 43, 0.32)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "#123D2B";
  ctx.beginPath();
  ctx.moveTo(nx, ny - 13);
  ctx.lineTo(nx + 5.5, ny + 3);
  ctx.lineTo(nx, ny - 1);
  ctx.lineTo(nx - 5.5, ny + 3);
  ctx.closePath();
  ctx.fill();
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("U", nx, ny + 16);

  // 6. Formal Bottom Legend Bar (white cartographic strip)
  const legY = H - 56;
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.fillRect(24, legY, W - 48, 38);
  ctx.strokeStyle = "rgba(18, 61, 43, 0.22)";
  ctx.strokeRect(24, legY, W - 48, 38);

  ctx.textAlign = "left";
  ctx.fillStyle = "#123D2B";
  ctx.font = "600 12px sans-serif";
  ctx.fillText("Suhu Permukaan LST 2026 (Landsat 8/9):", 40, legY + 23);

  const gradX = 316;
  const gradW = 320;
  const grad = ctx.createLinearGradient(gradX, 0, gradX + gradW, 0);
  grad.addColorStop(0.0, "#1E3A8A");
  grad.addColorStop(0.18, "#06B6D4");
  grad.addColorStop(0.36, "#22C55E");
  grad.addColorStop(0.54, "#EAB308");
  grad.addColorStop(0.72, "#F97316");
  grad.addColorStop(0.88, "#EF4444");
  grad.addColorStop(1.0, "#7F1D1D");
  ctx.fillStyle = grad;
  ctx.fillRect(gradX, legY + 13, gradW, 11);
  ctx.strokeStyle = "rgba(18, 61, 43, 0.25)";
  ctx.strokeRect(gradX, legY + 13, gradW, 11);

  ctx.fillStyle = "#3E5349";
  ctx.font = "11.5px sans-serif";
  ctx.fillText("28.6°C (Sejuk)", gradX + gradW + 14, legY + 23);
  ctx.fillText("s.d. 45.0°C (Ekstrem)", gradX + gradW + 105, legY + 23);

  ctx.textAlign = "right";
  ctx.fillStyle = "#4A6156";
  ctx.fillText(
    "CRS: EPSG:4326 · Grid 100 m · Kota Palembang",
    W - 40,
    legY + 23
  );

  // Clean outer neatline border
  ctx.strokeStyle = "#123D2B";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  return canvas.toDataURL("image/jpeg", 0.93);
}

/**
 * Compose concise, varied, human-analyst-grade selection justification grounded in real metrics.
 */
function buildSpecificReasonText(
  loc: RankedLocation,
  detailRecord: DistrictDetailsFile["locations"][string] | undefined
): string {
  const heatClass =
    loc.lst >= 43.5
      ? "Paparan termal ekstrem"
      : loc.lst >= 42.5
        ? "Intensitas panas sangat tinggi"
        : "Akumulasi panas permukaan tinggi";

  const vegPhrase =
    loc.ndvi < 0.08
      ? "vegetasi sangat minim"
      : loc.ndvi < 0.14
        ? "tutupan hijau rendah"
        : "tutupan vegetasi terbatas";

  const actPhrase =
    loc.hai >= 0.85
      ? "pusat aktivitas padat"
      : loc.hai >= 0.75
        ? "aktivitas perkotaan tinggi"
        : "koridor aktivitas aktif";

  const base = `${heatClass} (${loc.lst.toFixed(1)}°C) dengan ${vegPhrase} (NDVI ${loc.ndvi.toFixed(2)}) pada ${actPhrase} (HAI ${loc.hai.toFixed(2)}).`;

  if (detailRecord?.interventions && detailRecord.interventions.length > 0) {
    const uniqueReasons = Array.from(
      new Set(detailRecord.interventions.map((iv) => iv.reason))
    );
    return `${base} Dasar teknis: ${uniqueReasons.join("; ")}.`;
  }
  return base;
}

/**
 * Draw formal institutional running header on Page 2+ (white paper, crisp hairline).
 */
function drawContinuationHeader(
  doc: jsPDF,
  logoPng: string,
  pageW: number,
  margin: number,
  scenario: ScenarioCode
) {
  doc.addImage(logoPng, "PNG", margin, 8, 9, 9);
  doc.setTextColor(18, 61, 43);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("CLIMORA", margin + 11.5, 13);

  doc.setTextColor(82, 102, 93);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    `Laporan Teknis Prioritas Mitigasi Panas Kota Palembang — Skenario ${scenario} (2026)`,
    pageW - margin,
    13,
    { align: "right" }
  );

  doc.setDrawColor(18, 61, 43);
  doc.setLineWidth(0.5);
  doc.line(margin, 19.5, pageW - margin, 19.5);
}

/**
 * Draw formal running footer with exact total page numbering ("Halaman X dari Y").
 */
function applyDocumentFooters(doc: jsPDF, margin: number) {
  const totalPages = doc.getNumberOfPages();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(195, 209, 201);
    doc.setLineWidth(0.3);
    doc.line(margin, pageH - 13, pageW - margin, pageH - 13);

    doc.setTextColor(102, 118, 110);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.text(
      "CLIMORA 2026 · Sumber: Landsat 8/9, Sentinel-2, ESA WorldCover 2021, GHSL, OSM, BPS via OCHA HDX.",
      margin,
      pageH - 8.5
    );
    doc.setFont("helvetica", "bold");
    doc.setTextColor(45, 68, 58);
    doc.text(`Halaman ${p} dari ${totalPages}`, pageW - margin, pageH - 8.5, {
      align: "right",
    });
  }
}

/**
 * Generate and download a formal institutional 3-page PDF Technical Report:
 * - Clean white executive letterhead with Forest Green concentric CLIMORA logo
 * - Ruled executive summary metrics strip (no rounded AI dashboard boxes)
 * - Publication-grade light cartographic GIS Map Plate (Gambar 1)
 * - Formal academic Roadmap 2027 Table (Tabel 1)
 * - Structured 15-location Engineering Priority Table with specific spatial reasons (Tabel 2)
 */
export async function downloadScenarioPdfReport(params: {
  core: CoreDatasetBundle;
  scenario: ScenarioCode;
  filterLabel: string;
  locations: RankedLocation[];
}) {
  const { core, scenario, filterLabel, locations } = params;
  const topLocations = locations.slice(0, 15);
  const mapLocations = topLocations.slice(0, 10);

  const uniqueDistricts = Array.from(
    new Set(topLocations.map((l) => l.districtId))
  );
  const detailsEntries = await Promise.all(
    uniqueDistricts.map(async (dId) => {
      try {
        const d = await loadDistrictDetails(dId);
        return [dId, d] as const;
      } catch {
        return [dId, null] as const;
      }
    })
  );
  const detailsByDistrict = new Map(detailsEntries);

  const [logoPng, mapJpg] = await Promise.all([
    renderClimoraLogoDataUrl("light-bg"),
    renderPalembangMapDataUrl(
      core,
      mapLocations.map((l, idx) => ({
        lon: l.coordinates[0],
        lat: l.coordinates[1],
        label: String(idx + 1),
        emphasis: idx < 3,
      })),
      `Sebaran 10 Lokasi Prioritas Tertinggi — Skenario ${scenario} (${filterLabel})`
    ),
  ]);

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth(); // 210
  const pageH = doc.internal.pageSize.getHeight(); // 297
  const margin = 15;
  const contentW = pageW - margin * 2; // 180
  const scSummary = core.overview.optimization.scenarios[scenario];

  // =========================================================================
  // PAGE 1 — OFFICIAL WHITE LETTERHEAD & EXECUTIVE SPATIAL SUMMARY
  // =========================================================================
  doc.addImage(logoPng, "PNG", margin, 11, 16, 16);

  doc.setTextColor(18, 61, 43);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("CLIMORA", margin + 19.5, 17.8);

  doc.setTextColor(76, 106, 92);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.text("GEOSPATIAL CLIMATE INTELLIGENCE · KOTA PALEMBANG", margin + 19.5, 22.5);

  doc.setTextColor(18, 61, 43);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.8);
  doc.text("LAPORAN TEKNIS PRIORITAS INTERVENSI", pageW - margin, 15.5, {
    align: "right",
  });
  doc.setTextColor(70, 92, 82);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.text(
    `Skenario ${scenario} (Kapasitas ${scSummary.capacityPercent}%) · Periode Juli–September 2026`,
    pageW - margin,
    20.2,
    { align: "right" }
  );
  doc.text(
    `Filter: ${filterLabel} · Optimasi NSGA-II (Grid 100 m)`,
    pageW - margin,
    24.4,
    { align: "right" }
  );

  // Authoritative institutional double rule
  doc.setDrawColor(18, 61, 43);
  doc.setLineWidth(0.9);
  doc.line(margin, 30.2, pageW - margin, 30.2);
  doc.setDrawColor(156, 181, 168);
  doc.setLineWidth(0.3);
  doc.line(margin, 31.6, pageW - margin, 31.6);

  // Formal Ruled 4-Column Summary Strip (NO rounded boxes)
  let y = 36.5;
  const colW = contentW / 4;
  const kpis = [
    {
      label: "RATA-RATA LST 2026",
      val: `${core.overview.environment.meanGridSurfaceTemperatureC.toFixed(2)} °C`,
      sub: `Rentang ${core.overview.environment.minGridSurfaceTemperatureC.toFixed(1)}–${core.overview.environment.maxGridSurfaceTemperatureC.toFixed(1)} °C`,
    },
    {
      label: `TARGET SKENARIO ${scenario}`,
      val: `${scSummary.selectedGrid.toLocaleString("id-ID")} grid`,
      sub: `Luas efektif ~${(scSummary.selectedGrid * 0.01).toFixed(1)} km²`,
    },
    {
      label: "CAKUPAN PRIORITAS HPI",
      val: `${scSummary.coveragePercent.toFixed(2)}%`,
      sub: `Retensi cakupan ${scSummary.coverageRetention.toFixed(1)}%`,
    },
    {
      label: "REDUKSI KESENJANGAN",
      val: `-${scSummary.inequalityReductionPercent.toFixed(1)}%`,
      sub: `Stabilitas Jaccard ${scSummary.jaccardIndex.toFixed(3)}`,
    },
  ];

  doc.setDrawColor(200, 214, 206);
  doc.setLineWidth(0.35);
  doc.line(margin, y, pageW - margin, y);
  doc.line(margin, y + 18.5, pageW - margin, y + 18.5);

  kpis.forEach((k, idx) => {
    const cx = margin + idx * colW;
    if (idx > 0) {
      doc.setDrawColor(218, 228, 222);
      doc.setLineWidth(0.25);
      doc.line(cx, y + 2.5, cx, y + 16);
    }
    doc.setTextColor(90, 110, 100);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.6);
    doc.text(k.label, cx + 2.5, y + 5);

    doc.setTextColor(18, 61, 43);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(k.val, cx + 2.5, y + 11.4);

    doc.setTextColor(102, 118, 110);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.text(k.sub, cx + 2.5, y + 16);
  });

  // --- SECTION 1: FORMAL CARTOGRAPHIC FIGURE ---
  y += 24;
  doc.setTextColor(18, 61, 43);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("1. Peta Sebaran Lokasi Prioritas Kota Palembang", margin, y);
  y += 3;

  const mapH = 104;
  if (mapJpg) {
    doc.addImage(mapJpg, "JPEG", margin, y, contentW, mapH);
  }
  y += mapH + 4.2;

  doc.setTextColor(78, 96, 88);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(7.2);
  doc.text(
    `Gambar 1. Distribusi Land Surface Temperature (LST, Landsat 8/9) dan posisi 10 titik prioritas tertinggi Skenario ${scenario} pada 18 kecamatan Kota Palembang.`,
    margin,
    y
  );

  // --- SECTION 2: FORMAL ACADEMIC TABLE 1 (ROADMAP 2027) ---
  y += 8.5;
  doc.setTextColor(18, 61, 43);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("2. Komposisi Alternatif Intervensi Awal (Roadmap 2027)", margin, y);
  y += 3.5;

  const stats = core.interventionStats.filter((s) => s.scenario === scenario);
  const byCode = new Map(stats.map((s) => [s.code, s]));
  const greeningGrids =
    (byCode.get("I01")?.total_grid ?? 0) +
    (byCode.get("I03")?.total_grid ?? 0) +
    (byCode.get("I05")?.total_grid ?? 0);
  const coolSurfaceGrids = byCode.get("I04")?.total_grid ?? 0;
  const shadingGrids = byCode.get("I02")?.total_grid ?? 0;
  const assessGrids = byCode.get("I06")?.total_grid ?? 0;

  const table1Rows = [
    [
      "I01, I03, I05",
      "Urban Greening",
      `${greeningGrids.toLocaleString("id-ID")} grid (~${(greeningGrids * 0.01).toFixed(2)} km²)`,
      "Pohon peneduh, ruang hijau mikro, dan peningkatan tutupan vegetasi.",
    ],
    [
      "I04",
      "Cool Roof & Cool Pavement",
      `${coolSurfaceGrids.toLocaleString("id-ID")} grid (~${(coolSurfaceGrids * 0.01).toFixed(2)} km²)`,
      "Material atap & permukaan jalan reflektif pada kawasan terbangun.",
    ],
    [
      "I02",
      "Peneduh Buatan (Shading)",
      `${shadingGrids.toLocaleString("id-ID")} grid (~${(shadingGrids * 0.01).toFixed(2)} km²)`,
      "Struktur kanopi peneduh di koridor pejalan kaki & pusat aktivitas.",
    ],
    [
      "I06",
      "Penilaian Lokasi Lanjutan",
      `${assessGrids.toLocaleString("id-ID")} grid`,
      "Perlu survei lapangan tambahan sebelum jenis intervensi ditetapkan.",
    ],
  ];

  // Table 1 Header (column widths sum strictly to contentW = 180mm)
  const t1Cols = [20, 41, 34, 85];
  doc.setFillColor(18, 61, 43);
  doc.rect(margin, y, contentW, 6.8, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.4);
  const t1Headers = ["Kode", "Kategori Intervensi", "Cakupan", "Keterangan Teknis"];
  let hx = margin;
  t1Headers.forEach((h, i) => {
    doc.text(h, hx + 2.2, y + 4.6);
    hx += t1Cols[i];
  });
  y += 6.8;

  table1Rows.forEach((row, rIdx) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.0);
    const descWrapped = doc.splitTextToSize(row[3], t1Cols[3] - 4.2);
    const rowH = Math.max(7.2, descWrapped.length * 3.3 + 3.4);
    if (rIdx % 2 === 1) {
      doc.setFillColor(246, 249, 247);
      doc.rect(margin, y, contentW, rowH, "F");
    }
    doc.setDrawColor(218, 228, 222);
    doc.setLineWidth(0.22);
    doc.line(margin, y + rowH, pageW - margin, y + rowH);

    let rx = margin;
    row.forEach((cell, cIdx) => {
      doc.setTextColor(cIdx <= 1 ? 18 : 56, cIdx <= 1 ? 61 : 74, cIdx <= 1 ? 43 : 65);
      doc.setFont("helvetica", cIdx === 1 ? "bold" : "normal");
      doc.setFontSize(7.0);
      if (cIdx === 3) {
        doc.text(descWrapped, rx + 2.2, y + 4.6);
      } else {
        doc.text(cell, rx + 2.2, y + 4.6);
      }
      rx += t1Cols[cIdx];
    });
    y += rowH;
  });

  // Understated institutional methodological footnote (left accent rule, neutral tint)
  y += 5.5;
  doc.setFillColor(246, 248, 247);
  doc.rect(margin, y, contentW, 15.5, "F");
  doc.setFillColor(18, 61, 43);
  doc.rect(margin, y, 1.3, 15.5, "F");

  doc.setTextColor(18, 61, 43);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.text("Catatan Metodologis:", margin + 3.8, y + 4.8);

  doc.setTextColor(64, 80, 72);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.9);
  const noteLines = doc.splitTextToSize(
    "Seluruh nilai berasal dari pengolahan data aktual periode Juli–September 2026 (non-realtime). Suhu merepresentasikan Land Surface Temperature (LST), bukan suhu udara. Estimasi anggaran biaya (Rp) dan proyeksi penurunan suhu fisik (°C) tidak dimodelkan dalam dataset ini; seluruh rekomendasi awal memerlukan verifikasi lapangan.",
    contentW - 7
  );
  doc.text(noteLines, margin + 3.8, y + 8.8);

  // =========================================================================
  // PAGES 2+: FORMAL ENGINEERING TABLE 2 (15 SELECTED PRIORITY LOCATIONS)
  // =========================================================================
  doc.addPage();
  drawContinuationHeader(doc, logoPng, pageW, margin, scenario);

  let curY = 26;
  doc.setTextColor(18, 61, 43);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(
    `3. Daftar ${topLocations.length} Lokasi Prioritas Terpilih & Alasan Pemilihan`,
    margin,
    curY
  );
  curY += 3.2;
  doc.setTextColor(84, 102, 93);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(7.2);
  doc.text(
    `Tabel 2. Rincian titik grid 100 m berprioritas tertinggi hasil optimasi NSGA-II (Skenario ${scenario}) beserta alasan teknis pemilihannya.`,
    margin,
    curY + 1.2
  );
  curY += 4.5;

  // Table 2 Column layout (sum = 180mm)
  // No (9) | Lokasi & Kecamatan (54) | Indikator (28) | Intervensi & Alasan Spesifik (89)
  const t2Cols = [9, 54, 28, 89];
  const drawTable2Header = (topY: number) => {
    doc.setFillColor(18, 61, 43);
    doc.rect(margin, topY, contentW, 7, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.3);
    const hdrs = [
      "No",
      "Lokasi, Kecamatan & Grid",
      "Indikator 2026",
      "Intervensi & Alasan Spesifik Pemilihan",
    ];
    let x = margin;
    hdrs.forEach((h, i) => {
      doc.text(h, i === 0 ? x + 4.5 : x + 2.2, topY + 4.7, {
        align: i === 0 ? "center" : "left",
      });
      x += t2Cols[i];
    });
    return topY + 7;
  };

  curY = drawTable2Header(curY);

  topLocations.forEach((loc, idx) => {
    const dFile = detailsByDistrict.get(loc.districtId);
    const dRec = dFile?.locations?.[loc.gridId];
    const reasonText = buildSpecificReasonText(loc, dRec);
    const intervLabels = loc.interventionCodes
      .map((c: InterventionCode) => `${c} ${core.interventionCatalog.catalog[c]?.name ?? c}`)
      .join(" + ");

    const locTitle = loc.roadName
      ? `${loc.roadName}${loc.facilityName ? ` (Dekat ${loc.facilityName})` : ""}`
      : loc.facilityName ?? loc.gridId;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.6);
    const titleLines = doc.splitTextToSize(locTitle, t2Cols[1] - 4.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.0);
    const reasonLines = doc.splitTextToSize(reasonText, t2Cols[3] - 4.5);
    const intervLines = doc.splitTextToSize(intervLabels, t2Cols[3] - 4.5);

    const leftH = titleLines.length * 3.4 + 9.5;
    const rightH = intervLines.length * 3.2 + reasonLines.length * 3.25 + 5.5;
    const rowH = Math.max(19.5, leftH, rightH);

    if (curY + rowH > pageH - 18) {
      doc.addPage();
      drawContinuationHeader(doc, logoPng, pageW, margin, scenario);
      curY = drawTable2Header(25);
    }

    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 249);
      doc.rect(margin, curY, contentW, rowH, "F");
    }

    // Crisp horizontal bottom divider
    doc.setDrawColor(214, 224, 218);
    doc.setLineWidth(0.25);
    doc.line(margin, curY + rowH, pageW - margin, curY + rowH);

    // Col 1: Rank number (clean bold typography, no bright web pill)
    doc.setTextColor(idx < 3 ? 153 : 18, idx < 3 ? 27 : 61, idx < 3 ? 27 : 43);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.text(String(idx + 1), margin + 4.5, curY + 5.5, { align: "center" });

    // Col 2: Location name, district, grid ID, coordinates
    const col2X = margin + t2Cols[0] + 2.2;
    doc.setTextColor(18, 42, 32);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.6);
    doc.text(titleLines, col2X, curY + 4.8);

    const subY = curY + 4.8 + titleLines.length * 3.4;
    doc.setTextColor(86, 104, 95);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.7);
    doc.text(`Kec. ${loc.districtName} · ${loc.gridId}`, col2X, subY + 0.6);
    doc.text(
      `${loc.coordinates[1].toFixed(5)}, ${loc.coordinates[0].toFixed(5)}`,
      col2X,
      subY + 3.9
    );

    // Col 3: Crisp tabular metrics
    const col3X = margin + t2Cols[0] + t2Cols[1] + 2.2;
    doc.setTextColor(153, 27, 27);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.text(`LST ${loc.lst.toFixed(1)} °C`, col3X, curY + 4.8);

    doc.setTextColor(48, 68, 58);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.9);
    doc.text(`NDVI  ${loc.ndvi.toFixed(2)}`, col3X, curY + 8.6);
    doc.text(`HPI   ${loc.hpi.toFixed(3)}`, col3X, curY + 12.1);
    doc.setTextColor(25, 115, 72);
    doc.text(`Kons. ${loc.selectionCount}/10 run`, col3X, curY + 15.6);

    // Col 4: Recommended Interventions + Specific Engineering Reason
    const col4X = margin + t2Cols[0] + t2Cols[1] + t2Cols[2] + 2.2;
    doc.setTextColor(18, 92, 58);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.1);
    doc.text(intervLines, col4X, curY + 4.8);

    doc.setTextColor(48, 62, 55);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.0);
    doc.text(reasonLines, col4X, curY + 4.8 + intervLines.length * 3.2 + 0.8);

    curY += rowH;
  });

  applyDocumentFooters(doc, margin);
  doc.save(`CLIMORA_Palembang_2026_Laporan_${scenario}.pdf`);
}

/**
 * Generate and download a formal 1-page Institutional Location Dossier PDF
 * for any single clicked/selected 100m grid cell.
 */
export async function downloadSingleLocationPdf(params: {
  core: CoreDatasetBundle;
  grid: SelectedGridInspector;
}) {
  const { core, grid } = params;
  const photoMatch = matchPhotoSpotForGrid({
    gridId: grid.gridId,
    districtId: grid.districtId,
    roadName: grid.detail?.road.name,
    facilityName: grid.detail?.nearestFacility.name,
    coordinates: grid.coordinates,
  });

  const title = photoMatch?.isExactSpot
    ? photoMatch.spot.title
    : (grid.detail?.road.name ?? `Kecamatan ${grid.districtName}`);

  const [logoPng, mapJpg] = await Promise.all([
    renderClimoraLogoDataUrl("light-bg"),
    renderPalembangMapDataUrl(
      core,
      [
        {
          lon: grid.coordinates[0],
          lat: grid.coordinates[1],
          label: "1",
          emphasis: true,
        },
      ],
      `Posisi Titik Terpilih: ${title} (${grid.gridId})`
    ),
  ]);

  let photoDataUrl: string | null = null;
  if (photoMatch) {
    try {
      const pImg = await loadImage(photoMatch.spot.photoUrl);
      const pc = document.createElement("canvas");
      const targetW = 640;
      const targetH = 460;
      pc.width = targetW;
      pc.height = targetH;
      const pctx = pc.getContext("2d");
      if (pctx) {
        const srcRatio = pImg.naturalWidth / Math.max(1, pImg.naturalHeight);
        const dstRatio = targetW / targetH;
        let sx = 0;
        let sy = 0;
        let sw = pImg.naturalWidth;
        let sh = pImg.naturalHeight;
        if (srcRatio > dstRatio) {
          sw = pImg.naturalHeight * dstRatio;
          sx = (pImg.naturalWidth - sw) / 2;
        } else {
          sh = pImg.naturalWidth / dstRatio;
          sy = (pImg.naturalHeight - sh) / 2;
        }
        pctx.drawImage(pImg, sx, sy, sw, sh, 0, 0, targetW, targetH);
        photoDataUrl = pc.toDataURL("image/jpeg", 0.92);
      }
    } catch {
      photoDataUrl = null;
    }
  }

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentW = pageW - margin * 2;

  // Clean White Institutional Letterhead
  doc.addImage(logoPng, "PNG", margin, 11, 15, 15);

  doc.setTextColor(18, 61, 43);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("CLIMORA", margin + 18.5, 17.2);
  doc.setTextColor(76, 106, 92);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.text("GEOSPATIAL CLIMATE INTELLIGENCE · PROFIL TITIK LOKASI", margin + 18.5, 21.8);

  doc.setTextColor(18, 61, 43);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(title.slice(0, 42), pageW - margin, 16, { align: "right" });
  doc.setTextColor(74, 94, 84);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.text(`Kec. ${grid.districtName}, Kota Palembang · ${grid.gridId}`, pageW - margin, 21, {
    align: "right",
  });

  doc.setDrawColor(18, 61, 43);
  doc.setLineWidth(0.9);
  doc.line(margin, 29, pageW - margin, 29);
  doc.setDrawColor(156, 181, 168);
  doc.setLineWidth(0.3);
  doc.line(margin, 30.3, pageW - margin, 30.3);

  let y = 36;

  // Visual Figure(s): Map Plate (+ Location Photo side-by-side when matched)
  if (photoDataUrl) {
    const mapW = contentW * 0.58;
    const photoW = contentW - mapW - 4;
    const boxH = 65;
    doc.addImage(mapJpg, "JPEG", margin, y, mapW, boxH);
    doc.addImage(photoDataUrl, "JPEG", margin + mapW + 4, y, photoW, boxH);
    doc.setDrawColor(18, 61, 43);
    doc.setLineWidth(0.3);
    doc.rect(margin + mapW + 4, y, photoW, boxH);
    y += boxH + 4;

    doc.setTextColor(78, 96, 88);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7);
    doc.text("Gambar 1. Posisi grid pada peta LST 2026.", margin, y);
    doc.text(
      `Gambar 2. Referensi visual kawasan (${photoMatch?.spot.shortLabel ?? title}).`,
      margin + mapW + 4,
      y
    );
    y += 7;
  } else {
    const boxH = 92;
    doc.addImage(mapJpg, "JPEG", margin, y, contentW, boxH);
    y += boxH + 4;
    doc.setTextColor(78, 96, 88);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7);
    doc.text("Gambar 1. Posisi titik grid terpilih pada peta LST Kota Palembang (2026).", margin, y);
    y += 7;
  }

  // Formal Table 1: Spatial Indicator Profile
  doc.setTextColor(18, 61, 43);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("1. Profil Indikator Spasial Lokasi (Juli–September 2026)", margin, y);
  y += 3.5;

  const metrics = [
    ["Grid ID (Resolusi 100 m)", grid.gridId],
    ["Koordinat Geografis (Lat, Lon)", `${grid.coordinates[1].toFixed(5)}, ${grid.coordinates[0].toFixed(5)}`],
    ["Suhu Permukaan (LST · Landsat 8/9)", grid.lst != null ? `${grid.lst.toFixed(2)} °C` : "Data tidak tersedia"],
    ["Indeks Vegetasi (NDVI · Sentinel-2)", grid.ndvi != null ? grid.ndvi.toFixed(4) : "Data tidak tersedia"],
    ["Aktivitas Manusia (HAI)", grid.hai != null ? grid.hai.toFixed(4) : "Data tidak tersedia"],
    ["Heat Priority Index (HPI)", grid.hpi != null ? grid.hpi.toFixed(4) : "Non-kandidat"],
    [
      "Komposisi Tutupan Lahan (WorldCover)",
      grid.built != null && grid.tree != null
        ? `Terbangun ${Math.round(grid.built * 100)}% · Pohon ${Math.round(grid.tree * 100)}% · Terbuka ${Math.round((grid.open ?? 0) * 100)}%`
        : "Data tidak tersedia",
    ],
    [
      "Fasilitas Terdekat (OSM)",
      grid.detail?.nearestFacility.name
        ? `${grid.detail.nearestFacility.name} (${Math.round(grid.detail.nearestFacility.distanceM ?? 0)} m)`
        : "Tidak terdata dalam radius 100 m",
    ],
  ];

  doc.setFillColor(18, 61, 43);
  doc.rect(margin, y, contentW, 6.5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.4);
  doc.text("Parameter", margin + 2.5, y + 4.4);
  doc.text("Nilai Observasi / Analisis", margin + 68, y + 4.4);
  y += 6.5;

  metrics.forEach(([k, v], i) => {
    const rowH = 6.8;
    if (i % 2 === 1) {
      doc.setFillColor(246, 249, 247);
      doc.rect(margin, y, contentW, rowH, "F");
    }
    doc.setDrawColor(216, 226, 220);
    doc.setLineWidth(0.22);
    doc.line(margin, y + rowH, pageW - margin, y + rowH);

    doc.setTextColor(68, 86, 77);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
    doc.text(k, margin + 2.5, y + 4.6);

    doc.setTextColor(18, 42, 32);
    doc.setFont("helvetica", "bold");
    doc.text(v, margin + 68, y + 4.6);
    y += rowH;
  });

  y += 8;

  // Section 2: Formal Selection Reason & Intervention Table
  doc.setTextColor(18, 61, 43);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("2. Alasan Pemilihan & Rekomendasi Intervensi Awal", margin, y);
  y += 4.5;

  const summaryReason = `Grid ${grid.gridId} di Kecamatan ${grid.districtName} mencatatkan suhu permukaan ${grid.lst != null ? `${grid.lst.toFixed(2)} °C` : "N/A"} dengan indeks vegetasi NDVI ${grid.ndvi != null ? grid.ndvi.toFixed(3) : "N/A"} dan skor prioritas HPI ${grid.hpi != null ? grid.hpi.toFixed(4) : "non-kandidat"}${grid.detail?.priority.hpiRank ? ` (Peringkat #${grid.detail.priority.hpiRank.toLocaleString("id-ID")} dari 23.902 grid kandidat Kota Palembang)` : ""}.`;
  doc.setTextColor(48, 64, 56);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  const sumLines = doc.splitTextToSize(summaryReason, contentW);
  doc.text(sumLines, margin, y);
  y += sumLines.length * 4.2 + 3.5;

  if (grid.detail?.interventions && grid.detail.interventions.length > 0) {
    doc.setFillColor(18, 61, 43);
    doc.rect(margin, y, contentW, 6.5, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.4);
    doc.text("Kode & Intervensi", margin + 2.5, y + 4.4);
    doc.text("Dasar Teknis & Verifikasi Lapangan", margin + 54, y + 4.4);
    y += 6.5;

    grid.detail.interventions.forEach((iv, idx) => {
      const cat = core.interventionCatalog.catalog[iv.code];
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.3);
      const detailLines = doc.splitTextToSize(
        `Alasan: ${iv.reason}. Verifikasi: ${cat?.verification ?? "Periksa kondisi eksisting di lapangan."}`,
        contentW - 57
      );
      const rowH = Math.max(10, detailLines.length * 3.5 + 4.5);
      if (y + rowH > pageH - 18) {
        doc.addPage();
        y = 18;
      }
      if (idx % 2 === 1) {
        doc.setFillColor(246, 249, 247);
        doc.rect(margin, y, contentW, rowH, "F");
      }
      doc.setDrawColor(216, 226, 220);
      doc.setLineWidth(0.22);
      doc.line(margin, y + rowH, pageW - margin, y + rowH);

      doc.setTextColor(18, 61, 43);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.6);
      doc.text(`${iv.code} · ${cat?.name ?? iv.code}`, margin + 2.5, y + 4.8);

      doc.setTextColor(52, 68, 60);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.3);
      doc.text(detailLines, margin + 54, y + 4.8);
      y += rowH;
    });
  }

  applyDocumentFooters(doc, margin);
  doc.save(`CLIMORA_Lokasi_${grid.gridId}.pdf`);
}
