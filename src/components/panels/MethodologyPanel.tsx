"use client";

import React from "react";
import { BookOpen, Database, ShieldAlert, Workflow } from "lucide-react";
import { useClimora } from "@/components/ClimoraProvider";

const SOURCES = [
  { name: "Landsat 8/9", role: "Suhu Permukaan Tanah (LST) Juli–September 2026" },
  { name: "Sentinel-2", role: "Indeks Vegetasi (NDVI) Juli–September 2026" },
  { name: "ESA WorldCover 2021", role: "Proporsi tutupan pohon, terbangun, terbuka, air" },
  { name: "GHSL Population", role: "Estimasi kepadatan penduduk per grid 100m" },
  { name: "OpenStreetMap contributors", role: "Jaringan jalan, sentralitas, dan POI aktivitas" },
  { name: "BPS melalui OCHA HDX", role: "Batas administrasi 18 kecamatan Kota Palembang" },
];

export function MethodologyPanel() {
  const { core } = useClimora();
  if (!core) return null;

  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#65B87A]">
          <BookOpen className="h-3 w-3" />
          Dokumentasi Ilmiah
        </span>
        <h2 className="mt-1 text-[14.5px] font-semibold tracking-tight text-[#F4F7F3]">
          Metodologi & Sumber Data
        </h2>
        <p className="mt-0.5 text-[10.5px] text-[#8FA699]">
          Alur analisis spasial, indeks prioritas, dan optimasi NSGA-II untuk
          Kota Palembang.
        </p>
      </div>

      {/* Pipeline Steps */}
      <div className="eco-card rounded-2xl p-3 flex flex-col gap-2.5">
        <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#F4F7F3]">
          <Workflow className="h-3.5 w-3.5 text-[#65B87A]" />
          Alur Sistem CLIMORA
        </div>

        <div className="flex flex-col gap-2 text-[11px] leading-relaxed text-[#DCEFE1]/85">
          <div className="rounded-xl bg-[#101C17]/65 p-2.5 border border-[#65B87A]/12">
            <div className="font-semibold text-[#65B87A]">
              1. Integrasi Grid Spasial 100 × 100 m
            </div>
            <p className="mt-0.5 text-[#8FA699]">
              Kota Palembang dibagi menjadi 37.469 grid (367.51 km²), lalu
              disaring menjadi 23.902 grid kandidat (236.49 km²) pada ruang
              aktivitas yang layak intervensi.
            </p>
          </div>

          <div className="rounded-xl bg-[#101C17]/65 p-2.5 border border-[#65B87A]/12">
            <div className="font-semibold text-[#65B87A]">
              2. Human Activity Index (HAI) & Heat Priority Index (HPI)
            </div>
            <p className="mt-0.5 text-[#8FA699]">
              HAI menggabungkan kepadatan penduduk, sentralitas jaringan jalan,
              dan POI aktivitas. HPI mengintegrasikan paparan panas (LST),
              defisit vegetasi (NDVI), dan HAI untuk mengurutkan urgensi lokasi.
            </p>
          </div>

          <div className="rounded-xl bg-[#101C17]/65 p-2.5 border border-[#65B87A]/12">
            <div className="font-semibold text-[#65B87A]">
              3. Optimasi Multi-Objektif NSGA-II
            </div>
            <p className="mt-0.5 text-[#8FA699]">
              Menyeimbangkan dua tujuan sekaligus: memaksimalkan total cakupan
              HPI dan meminimalkan kesenjangan cakupan antarkecamatan (100
              populasi × 200 generasi × 10 seed pada kapasitas S1 10%, S2 20%,
              S3 30%).
            </p>
          </div>

          <div className="rounded-xl bg-[#101C17]/65 p-2.5 border border-[#65B87A]/12">
            <div className="font-semibold text-[#65B87A]">
              4. Skrining Intervensi Multi-Label (I01–I06)
            </div>
            <p className="mt-0.5 text-[#8FA699]">
              Aturan kondisi fisik memetakan setiap grid konsisten (≥80% run) ke
              intervensi yang relevan: Urban Greening (I01, I03, I05), Permukaan
              Reflektif / Cool Surface (I04), Peneduh Buatan (I02), atau
              Penilaian Lanjutan (I06).
            </p>
          </div>
        </div>
      </div>

      {/* Data Sources & Mandatory Attributions */}
      <div className="eco-card rounded-2xl p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold text-[#F4F7F3]">
          <Database className="h-3.5 w-3.5 text-[#65B87A]" />
          Sumber Data & Atribusi Resmi
        </div>
        <div className="flex flex-col gap-1.5 text-[10.5px]">
          {SOURCES.map((s) => (
            <div
              key={s.name}
              className="rounded-lg bg-[#101C17]/60 px-2.5 py-1.5"
            >
              <div className="font-semibold text-[#DCEFE1]">{s.name}</div>
              <div className="text-[#8FA699]">{s.role}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Scientific Limitations */}
      <div className="rounded-2xl bg-[#101C17]/75 border border-amber-400/25 p-3 text-[10.5px] leading-relaxed text-[#DCEFE1]/80">
        <div className="mb-1 flex items-center gap-1.5 font-semibold text-amber-300">
          <ShieldAlert className="h-3.5 w-3.5" />
          Batasan Ilmiah Penting
        </div>
        <ul className="list-disc pl-4 space-y-1 text-[#8FA699]">
          <li>
            LST adalah suhu permukaan tanah dari citra satelit, bukan suhu udara
            ambien.
          </li>
          <li>
            Data merupakan komposit periode Juli–September 2026 (bukan sensor
            realtime).
          </li>
          <li>
            Rekomendasi intervensi bersifat skrining awal berbasis data spasial
            dan wajib diverifikasi di lapangan.
          </li>
          <li>
            Estimasi biaya finansial dan penurunan suhu fisik (°C) belum masuk
            dalam model saat ini.
          </li>
        </ul>
      </div>
    </div>
  );
}
