"use client";

import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, CheckCircle2 } from "lucide-react";
import { useClimora } from "@/components/ClimoraProvider";
import { loadPerformanceData, loadSensitivityData } from "@/lib/climora-data";
import type {
  PerformanceData,
  ScenarioCode,
  SensitivityData,
} from "@/types/climora";

type EvalTab = "benchmark" | "stability" | "sensitivity";

export function EvaluationPanel() {
  const { scenario, setScenario } = useClimora();
  const [tab, setTab] = useState<EvalTab>("benchmark");
  const [perf, setPerf] = useState<PerformanceData | null>(null);
  const [sens, setSens] = useState<SensitivityData | null>(null);

  useEffect(() => {
    Promise.all([loadPerformanceData(), loadSensitivityData()])
      .then(([p, s]) => {
        setPerf(p);
        setSens(s);
      })
      .catch(() => {});
  }, []);

  const benchmarkRows =
    perf?.baselineComparison
      .filter((r) => r.scenario === scenario)
      .map((r) => ({
        method: r.method
          .replace("CLIMORA Compromise", "CLIMORA")
          .replace("Equity Initialization", "Equity Init")
          .replace("Random Selection", "Random")
          .replace("NSGA-II ", "NSGA "),
        coverage: Number(r.coverage_pct.toFixed(2)),
        inequality: Number(r.inequality_pp.toFixed(2)),
      })) ?? [];

  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#65B87A]">
            <BarChart3 className="h-3 w-3" />
            Evaluasi Ilmiah · 30 Run
          </span>
          <div className="flex gap-1">
            {(["S1", "S2", "S3"] as ScenarioCode[]).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScenario(sc)}
                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                  scenario === sc
                    ? "bg-[#198754] text-[#F4F7F3]"
                    : "bg-[#101C17]/70 text-[#8FA699] hover:text-[#DCEFE1]"
                }`}
              >
                {sc}
              </button>
            ))}
          </div>
        </div>
        <h2 className="mt-1 text-[14.5px] font-semibold tracking-tight text-[#F4F7F3]">
          Evaluasi Model & Validasi
        </h2>
        <p className="mt-0.5 text-[10.5px] text-[#8FA699]">
          Benchmark metode, stabilitas 10 seed, dan uji sensitivitas bobot &
          resolusi.
        </p>
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#101C17]/75 p-1 border border-[#65B87A]/15">
        {[
          { id: "benchmark" as EvalTab, label: "Benchmark" },
          { id: "stability" as EvalTab, label: "Stabilitas" },
          { id: "sensitivity" as EvalTab, label: "Sensitivitas" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
              tab === t.id
                ? "bg-[#198754] text-[#F4F7F3]"
                : "text-[#8FA699] hover:text-[#DCEFE1]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: BENCHMARK COMPARISON */}
      {tab === "benchmark" && (
        <div className="flex flex-col gap-3">
          <div className="eco-card rounded-2xl p-3">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11.5px] font-semibold text-[#F4F7F3]">
                Cakupan HPI (%) vs Kesenjangan (pp) — {scenario}
              </span>
            </div>
            <div className="mb-2 flex items-center gap-3 text-[10px] text-[#8FA699]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#65B87A]" />
                Cakupan HPI (%)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#F97316]" />
                Kesenjangan (pp)
              </span>
            </div>
            <div className="h-52 w-full">
              {benchmarkRows.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={benchmarkRows}
                    margin={{ top: 4, right: 6, left: -22, bottom: 26 }}
                  >
                    <CartesianGrid
                      stroke="rgba(101, 184, 122, 0.1)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="method"
                      tick={{ fill: "#8FA699", fontSize: 9.5 }}
                      angle={-32}
                      textAnchor="end"
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                    />
                    <YAxis
                      tick={{ fill: "#8FA699", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#101C17",
                        border: "1px solid rgba(101, 184, 122, 0.35)",
                        borderRadius: "10px",
                        fontSize: "11px",
                        color: "#F4F7F3",
                      }}
                    />
                    <Bar
                      dataKey="coverage"
                      name="Cakupan (%)"
                      fill="#65B87A"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="inequality"
                      name="Kesenjangan (pp)"
                      fill="#F97316"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-[#8FA699]">
                  Memuat data evaluasi...
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[#101C17]/70 border border-[#65B87A]/20 p-2.5 text-[11px] leading-relaxed text-[#DCEFE1]/85">
            Solusi kompromi CLIMORA mempertahankan{" "}
            <strong className="text-[#65B87A]">~97.9%</strong> cakupan HPI
            dibanding seleksi murni HPI, sekaligus menurunkan kesenjangan
            antarkecamatan hampir{" "}
            <strong className="text-[#65B87A]">60%</strong>.
          </div>
        </div>
      )}

      {/* TAB 2: MULTI-SEED STABILITY & CONVERGENCE */}
      {tab === "stability" && perf && (
        <div className="flex flex-col gap-2">
          {perf.multiSeedSummary.map((row) => (
            <div
              key={row.scenario}
              className="eco-card rounded-2xl p-3 tabular-nums"
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#F4F7F3]">
                  Skenario {row.scenario} ({row.capacity_pct}% ·{" "}
                  {row.selected_grid.toLocaleString("id-ID")} grid)
                </span>
                <span className="rounded-full bg-[#123D2B] px-2 py-0.5 text-[10px] font-semibold text-[#65B87A]">
                  Jaccard {row.jaccard_mean.toFixed(3)}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-[10.5px]">
                <div>
                  <div className="text-[#8FA699]">Retensi Cakupan</div>
                  <div className="font-semibold text-[#F4F7F3]">
                    {row.retention_mean.toFixed(2)}%
                  </div>
                </div>
                <div>
                  <div className="text-[#8FA699]">Turun Gap</div>
                  <div className="font-semibold text-[#65B87A]">
                    −{row.inequality_reduction_pct.toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-[#8FA699]">HV CV (10 seed)</div>
                  <div className="font-semibold text-[#DCEFE1]">
                    {row.hv_cv_pct.toFixed(2)}%
                  </div>
                </div>
              </div>
              <div className="mt-1.5 text-[10px] text-[#8FA699]">
                Konsisten terpilih di 10/10 seed:{" "}
                <strong className="text-[#DCEFE1]">
                  {row.always_selected.toLocaleString("id-ID")} grid (
                  {row.consistency_pct.toFixed(1)}%)
                </strong>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: SENSITIVITY ANALYSIS */}
      {tab === "sensitivity" && sens && (
        <div className="flex flex-col gap-2.5 tabular-nums">
          <div className="eco-card rounded-2xl p-3">
            <div className="mb-2 text-[11.5px] font-semibold text-[#F4F7F3]">
              Uji Sensitivitas Bobot HAI (W0–W6)
            </div>
            <div className="flex flex-col gap-1.5 text-[10.5px]">
              {sens.weights.map((w) => (
                <div
                  key={w.scenario}
                  className="flex items-center justify-between rounded-lg bg-[#101C17]/60 px-2.5 py-1.5"
                >
                  <span className="text-[#DCEFE1]">
                    {w.scenario.replace(/_/g, " ")}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="text-[#65B87A] font-semibold">
                      ρ {w.spearman_rho.toFixed(4)}
                    </span>
                    <span className="text-[#8FA699]">
                      Ret20 {w.retained_20pct_pct.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="eco-card rounded-2xl p-3">
            <div className="mb-2 text-[11.5px] font-semibold text-[#F4F7F3]">
              Uji Sensitivitas Resolusi (100m vs 200m)
            </div>
            <div className="flex flex-col gap-1.5 text-[10.5px]">
              {sens.resolution.map((r) => (
                <div
                  key={r.capacity}
                  className="flex items-center justify-between rounded-lg bg-[#101C17]/60 px-2.5 py-1.5"
                >
                  <span className="text-[#DCEFE1]">Kapasitas {r.capacity}</span>
                  <span className="text-[#65B87A] font-semibold">
                    Retensi 100m: {r.retention_100m_pct.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-[#123D2B]/45 border border-[#65B87A]/25 px-3 py-2 text-[10.5px] text-[#DCEFE1]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#65B87A]" />
            <span>
              Korelasi peringkat Spearman tetap sangat tinggi (ρ &gt; 0.992) di
              seluruh variasi bobot dan formula.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
