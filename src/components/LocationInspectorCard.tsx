"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Box,
  Camera,
  ChevronDown,
  ChevronRight,
  FileText,
  Loader2,
  MapPin,
  X,
} from "lucide-react";
import { useClimora } from "@/components/ClimoraProvider";
import {
  classifyHpi,
  classifyTemp,
  formatNullable,
} from "@/lib/climora-data";
import { matchPhotoSpotForGrid } from "@/lib/palembang-photos";
import { downloadSingleLocationPdf } from "@/lib/pdf-report";

export function LocationInspectorCard() {
  const {
    core,
    viewMode,
    selectedGrid,
    setSelectedGrid,
    is3DMode,
    setIs3DMode,
    setBasemap,
    requestFlyTo,
  } = useClimora();

  const [expandedCode, setExpandedCode] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  if (viewMode !== "dashboard" || !core || !selectedGrid) return null;

  const tempInfo = classifyTemp(selectedGrid.lst);
  const hpiInfo = classifyHpi(selectedGrid.hpi);
  const photoMatch = matchPhotoSpotForGrid({
    gridId: selectedGrid.gridId,
    districtId: selectedGrid.districtId,
    roadName: selectedGrid.detail?.road.name,
    facilityName: selectedGrid.detail?.nearestFacility.name,
    coordinates: selectedGrid.coordinates,
  });

  const handleOpen3DHere = () => {
    setBasemap("satellite");
    setIs3DMode(true);
    requestFlyTo({
      coordinates: selectedGrid.coordinates,
      zoom: 15.65,
      pitch: 62,
      bearing: -24,
    });
  };

  return (
    <AnimatePresence>
      <motion.aside
        key={selectedGrid.gridId}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Detail Lokasi Terpilih"
        className="eco-glass fixed right-3.5 top-3.5 max-h-[calc(100vh-28px)] z-30 flex w-[calc(100vw-72px)] sm:w-[346px] lg:w-[364px] flex-col overflow-hidden rounded-[20px]"
      >
        {/* Top photo banner (real Palembang photo matching location / corridor) */}
        {photoMatch ? (
          <div className="relative h-36 w-full shrink-0 overflow-hidden bg-[#101C17]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoMatch.spot.photoUrl}
              alt={photoMatch.spot.title}
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(16,28,23,0.42) 0%, rgba(16,28,23,0.12) 40%, rgba(16,28,23,0.72) 72%, rgba(16,28,23,0.97) 100%)",
              }}
            />
            <button
              type="button"
              onClick={() => setSelectedGrid(null)}
              title="Tutup detail lokasi"
              className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#101C17]/75 text-[#DCEFE1] backdrop-blur-md transition-colors hover:bg-[#198754] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <div className="absolute left-3 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#101C17]/75 border border-[#65B87A]/35 px-2 py-0.5 text-[9.5px] font-medium text-[#DCEFE1] backdrop-blur-md">
              <Camera className="h-2.5 w-2.5 text-[#65B87A]" />
              <span>
                {photoMatch.isExactSpot
                  ? "Foto Lokasi Aktual"
                  : `Referensi ${photoMatch.spot.shortLabel}`}
              </span>
            </div>

            <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] text-[#DCEFE1]/80">
                  {selectedGrid.districtName} ·{" "}
                  {selectedGrid.eligible ? "Kandidat" : "Non-Kandidat"}
                </div>
                <h3 className="truncate text-[14.5px] font-semibold tracking-tight text-white">
                  {photoMatch.isExactSpot
                    ? photoMatch.spot.title
                    : (selectedGrid.detail?.road.name ?? photoMatch.spot.title)}
                </h3>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-2 border-b border-[#65B87A]/15 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="text-[10px] text-[#8FA699]">
                {selectedGrid.districtName} ·{" "}
                {selectedGrid.eligible ? "Kandidat" : "Non-Kandidat"}
              </div>
              <h3 className="truncate text-[14px] font-semibold text-[#F4F7F3]">
                {selectedGrid.detail?.road.name ??
                  `Kec. ${selectedGrid.districtName}`}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedGrid(null)}
              title="Tutup detail lokasi"
              className="rounded-lg p-1 text-[#8FA699] hover:bg-[#123D2B] hover:text-[#F4F7F3] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Scrollable scientific metrics body */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3 eco-scroll flex flex-col gap-3">
          {/* Grid ID + Nearest POI + Big LST Hero Readout (like CLIMORA_Dashboard.html) */}
          <div className="flex items-end justify-between gap-2 border-b border-[#65B87A]/12 pb-2.5">
            <div>
              <div className="text-[9.5px] font-mono text-[#8FA699]">
                {selectedGrid.gridId}
              </div>
              <div
                className="mt-0.5 text-[28px] font-semibold leading-none tracking-tight tabular-nums"
                style={{ color: tempInfo.color }}
              >
                {formatNullable(selectedGrid.lst, 2, " °C")}
              </div>
              <div className="mt-1 text-[10px] text-[#8FA699]">
                Suhu permukaan (LST 2026) · {tempInfo.label}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                disabled={pdfLoading}
                onClick={async () => {
                  setPdfLoading(true);
                  try {
                    await downloadSingleLocationPdf({
                      core,
                      grid: selectedGrid,
                    });
                  } finally {
                    setPdfLoading(false);
                  }
                }}
                title="Download laporan PDF lokasi ini beserta peta & alasan"
                className="inline-flex items-center gap-1 rounded-full bg-[#123D2B] border border-[#65B87A]/35 px-2.5 py-1.5 text-[10px] font-semibold text-[#DCEFE1] transition-colors hover:bg-[#198754] hover:text-white disabled:opacity-60 cursor-pointer"
              >
                {pdfLoading ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <FileText className="h-3 w-3 text-[#65B87A]" />
                )}
                <span>PDF</span>
              </button>
              {!is3DMode && (
                <button
                  type="button"
                  onClick={handleOpen3DHere}
                  className="inline-flex items-center gap-1 rounded-full bg-[#198754] px-2.5 py-1.5 text-[10px] font-semibold text-[#F4F7F3] transition-colors hover:bg-[#1E9B60] cursor-pointer"
                >
                  <Box className="h-3 w-3" />
                  <span>3D</span>
                </button>
              )}
            </div>
          </div>

          {selectedGrid.detail?.nearestFacility.name && (
            <div className="flex items-center gap-1.5 rounded-xl bg-[#123D2B]/45 border border-[#65B87A]/18 px-2.5 py-1.5 text-[10.5px] text-[#DCEFE1]">
              <MapPin className="h-3 w-3 shrink-0 text-[#65B87A]" />
              <span className="truncate">
                Dekat{" "}
                <strong className="text-white">
                  {selectedGrid.detail.nearestFacility.name}
                </strong>
                {selectedGrid.detail.nearestFacility.distanceM != null
                  ? ` (${Math.round(selectedGrid.detail.nearestFacility.distanceM)} m)`
                  : ""}
              </span>
            </div>
          )}

          {/* Clean Key-Value Metric Table */}
          <div className="flex flex-col divide-y divide-[#65B87A]/10 text-[11.5px] tabular-nums">
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[#8FA699]">Vegetasi · NDVI</span>
              <span className="font-semibold text-[#65B87A]">
                {formatNullable(selectedGrid.ndvi, 4)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[#8FA699]">Aktivitas · HAI</span>
              <span className="font-semibold text-[#F4F7F3]">
                {formatNullable(selectedGrid.hai, 4)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[#8FA699]">Prioritas · HPI</span>
              <span className="font-semibold text-[#F4F7F3]">
                {formatNullable(selectedGrid.hpi, 4)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[#8FA699]">Kelas prioritas</span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[9.5px] font-medium ${hpiInfo.badgeClass}`}
              >
                {selectedGrid.detail?.priority.hpiClass ?? hpiInfo.label}
              </span>
            </div>
            {selectedGrid.detail?.priority.hpiRank && (
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#8FA699]">Peringkat HPI</span>
                <span className="font-semibold text-[#DCEFE1]">
                  #{selectedGrid.detail.priority.hpiRank.toLocaleString("id-ID")}
                </span>
              </div>
            )}
            {selectedGrid.built !== null && selectedGrid.tree !== null && (
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#8FA699]">Tutupan lahan</span>
                <span className="text-[10.5px] text-[#DCEFE1]">
                  Terbangun{" "}
                  <strong>{Math.round((selectedGrid.built ?? 0) * 100)}%</strong>{" "}
                  · Pohon{" "}
                  <strong className="text-[#65B87A]">
                    {Math.round((selectedGrid.tree ?? 0) * 100)}%
                  </strong>
                </span>
              </div>
            )}
          </div>

          {/* Expandable Rule-Based Interventions (like CLIMORA_Dashboard.html) */}
          {selectedGrid.detail &&
            selectedGrid.detail.interventions.length > 0 && (
              <div className="border-t border-[#65B87A]/15 pt-2.5">
                <div className="mb-1.5 text-[11px] font-semibold text-[#F4F7F3]">
                  Alternatif Intervensi Awal
                </div>
                <div className="flex flex-col gap-1.5">
                  {selectedGrid.detail.interventions.map((iv) => {
                    const cat = core.interventionCatalog.catalog[iv.code];
                    const isOpen = expandedCode === iv.code;
                    return (
                      <div
                        key={iv.code}
                        className="rounded-xl bg-[#101C17]/65 border border-[#65B87A]/15 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCode(isOpen ? null : iv.code)
                          }
                          className="flex w-full items-center justify-between px-2.5 py-2 text-left text-[11px] font-medium text-[#DCEFE1] hover:bg-[#123D2B]/60 cursor-pointer"
                        >
                          <span className="flex items-center gap-1.5">
                            {isOpen ? (
                              <ChevronDown className="h-3 w-3 text-[#65B87A]" />
                            ) : (
                              <ChevronRight className="h-3 w-3 text-[#65B87A]" />
                            )}
                            <span>{cat?.name ?? iv.code}</span>
                          </span>
                          <span className="text-[9.5px] font-semibold text-[#65B87A]">
                            {iv.code}
                          </span>
                        </button>
                        {isOpen && (
                          <div className="border-t border-[#65B87A]/10 px-3 py-2 text-[10px] leading-relaxed text-[#8FA699]">
                            <p>{iv.reason}</p>
                            {cat?.verification && (
                              <p className="mt-1 text-[#DCEFE1]/75">
                                Verifikasi: {cat.verification}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Honest Photo Credit & Field Verification Footer */}
          <div className="text-[9.5px] leading-relaxed text-[#8FA699]">
            <div>Perlu verifikasi lapangan sebelum implementasi fisik.</div>
            {photoMatch && (
              <div className="mt-0.5 text-[#8FA699]/80">
                Foto kawasan: {photoMatch.spot.credit} ({photoMatch.spot.license}
                )
              </div>
            )}
          </div>
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}
