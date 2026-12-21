"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { Info, SlidersHorizontal } from "lucide-react";
import { useClimora } from "@/components/ClimoraProvider";
import { loadParetoData, loadScenarioDetail } from "@/lib/climora-data";
import type {
  ParetoData,
  ScenarioCode,
  ScenarioDetail,
  StrategyCode,
} from "@/types/climora";

export function SimulationPanel() {
  const {
    core,
    scenario,
    setScenario,
    strategy,
    setStrategy,
    setActiveLayer,
    setInterventionFilter,
    setSelectedDistrictId,
    requestFlyTo,
  } = useClimora();

  const [detail, setDetail] = useState<ScenarioDetail | null>(null);
  const [pareto, setPareto] = useState<ParetoData | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadScenarioDetail(scenario, strategy),
      loadParetoData(scenario),
    ])
      .then(([sc, pa]) => {
        if (!active) return;
        setDetail(sc);
        setPareto(pa);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [scenario, strategy]);

  const districtCenterMap = useMemo(() => {
    const m = new Map<string, [number, number]>();
    if (!core) return m;
    for (const f of core.districtCentersGeo.features) {
      m.set(
        f.properties.districtId,
        f.geometry.coordinates as [number, number]
      );
    }
    return m;
  }, [core]);

  if (!core) return null;

  const { optimizationManifest, overview } = core;
  const multiSeed = overview.optimization.scenarios[scenario];

  const regularPoints =
    pareto?.points.filter((p) => !p.isRepresentative) ?? [];
  const repPoints = pareto?.points.filter((p) => p.isRepresentative) ?? [];

  const sortedDistricts = detail
    ? [...detail.districts].sort((a, b) => b.coveragePercent - a.coveragePercent)
    : [];

  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#65B87A]">
            <SlidersHorizontal className="h-3 w-3" />
            Multi-Objective · NSGA-II
          </span>
          <span className="rounded-full bg-[#123D2B] px-2 py-0.5 text-[9.5px] text-[#DCEFE1]">
            Seed #{optimizationManifest.displaySeed}
          </span>
        </div>
        <h2 className="mt-1 text-[14.5px] font-semibold tracking-tight text-[#F4F7F3]">
          Simulasi Skenario Kebijakan
        </h2>
        <p className="mt-0.5 text-[10.5px] text-[#8FA699]">
          Kapasitas cakupan & trade-off NSGA-II (
          {optimizationManifest.populationSize} pop ×{" "}
          {optimizationManifest.generations} gen).
        </p>
      </div>

      {/* Capacity Scenario Selector S1 / S2 / S3 */}
      <div>
        <div className="mb-1.5 text-[10.5px] font-medium text-[#DCEFE1]/85">
          Kapasitas Target Area (Dari 23.902 Grid Kandidat)
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(["S1", "S2", "S3"] as ScenarioCode[]).map((code) => {
            const s = overview.optimization.scenarios[code];
            const active = scenario === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setScenario(code);
                  setInterventionFilter("ALL");
                  setActiveLayer("interventions");
                }}
                className={`rounded-xl border px-2 py-2 text-center transition-all cursor-pointer tabular-nums ${
                  active
                    ? "bg-[#198754] border-[#65B87A] text-[#F4F7F3]"
                    : "eco-card text-[#DCEFE1]/80 hover:bg-[#123D2B]/70"
                }`}
              >
                <div className="text-[12px] font-semibold">
                  {code} · {s.capacityPercent}%
                </div>
                <div className="text-[10px] opacity-80">
                  {s.selectedGrid.toLocaleString("id-ID")} grid
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Strategy Selector */}
      <div>
        <div className="mb-1.5 text-[10.5px] font-medium text-[#DCEFE1]/85">
          Strategi Kebijakan pada Pareto Front
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#101C17]/75 p-1 border border-[#65B87A]/15">
          {(
            [
              { id: "coverage", label: "Maks Cakupan" },
              { id: "compromise", label: "Kompromi" },
              { id: "equity", label: "Pemerataan" },
            ] as { id: StrategyCode; label: string }[]
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                setStrategy(st.id);
                setInterventionFilter("ALL");
                setActiveLayer("interventions");
              }}
              className={`rounded-lg py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                strategy === st.id
                  ? "bg-[#198754] text-[#F4F7F3]"
                  : "text-[#8FA699] hover:text-[#DCEFE1]"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Selected Solution Metrics */}
      {detail && (
        <div className="grid grid-cols-2 gap-2 tabular-nums">
          <div className="eco-card rounded-2xl p-3">
            <div className="text-[10px] text-[#8FA699]">Cakupan Prioritas HPI</div>
            <div className="mt-0.5 text-lg font-semibold text-[#65B87A]">
              {detail.performance.coveragePercent.toFixed(2)}%
            </div>
            <div className="text-[10px] text-[#8FA699]">
              Luas ≈ {(detail.selectedGridCount * 0.01).toFixed(1)} km²
            </div>
          </div>
          <div className="eco-card rounded-2xl p-3">
            <div className="text-[10px] text-[#8FA699]">
              Kesenjangan Antarkecamatan
            </div>
            <div className="mt-0.5 text-lg font-semibold text-[#F4F7F3]">
              {detail.performance.inequalityPP.toFixed(2)} pp
            </div>
            <div className="text-[10px] text-[#8FA699]">
              Rentang {detail.performance.minDistrictCoveragePercent.toFixed(1)}%–
              {detail.performance.maxDistrictCoveragePercent.toFixed(1)}%
            </div>
          </div>
        </div>
      )}

      {/* Real Pareto Front Scatter Chart */}
      <div className="eco-card rounded-2xl p-3">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[11.5px] font-semibold text-[#F4F7F3]">
            Pareto Front NSGA-II ({pareto?.totalSolutions ?? 0} Solusi)
          </span>
          <span className="text-[10px] text-[#65B87A]">
            Jaccard {multiSeed.jaccardIndex.toFixed(3)}
          </span>
        </div>
        <div className="mb-2 text-[10px] text-[#8FA699]">
          Sumbu X: Kesenjangan (lebih rendah lebih merata) · Sumbu Y: Cakupan HPI
        </div>
        <div className="h-44 w-full">
          {pareto ? (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 10, bottom: 4, left: -18 }}>
                <CartesianGrid
                  stroke="rgba(101, 184, 122, 0.12)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  type="number"
                  dataKey="inequalityPP"
                  name="Kesenjangan"
                  unit=" pp"
                  tick={{ fill: "#8FA699", fontSize: 10 }}
                  axisLine={{ stroke: "rgba(101, 184, 122, 0.2)" }}
                  tickLine={false}
                />
                <YAxis
                  type="number"
                  dataKey="coveragePercent"
                  name="Cakupan"
                  unit="%"
                  domain={["auto", "auto"]}
                  tick={{ fill: "#8FA699", fontSize: 10 }}
                  axisLine={{ stroke: "rgba(101, 184, 122, 0.2)" }}
                  tickLine={false}
                />
                <ZAxis range={[22, 80]} />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3", stroke: "#65B87A" }}
                  contentStyle={{
                    backgroundColor: "#101C17",
                    border: "1px solid rgba(101, 184, 122, 0.35)",
                    borderRadius: "10px",
                    fontSize: "11px",
                    color: "#F4F7F3",
                  }}
                  formatter={(value, name) => [
                    `${Number(value).toFixed(2)}${name === "Cakupan" ? "%" : " pp"}`,
                    String(name),
                  ]}
                />
                <Scatter
                  name="Solusi Non-Dominasi"
                  data={regularPoints}
                  fill="#65B87A"
                  fillOpacity={0.55}
                />
                <Scatter
                  name="Solusi Representatif"
                  data={repPoints}
                  fill="#F97316"
                  stroke="#F4F7F3"
                  strokeWidth={1.5}
                />
              </ScatterChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[#8FA699]">
              Memuat kurva Pareto...
            </div>
          )}
        </div>
      </div>

      {/* District Coverage Breakdown */}
      <div className="eco-card rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11.5px] font-semibold text-[#F4F7F3]">
            Alokasi Cakupan per Kecamatan ({detail?.strategyName ?? ""})
          </span>
          <span className="text-[10px] text-[#8FA699]">Klik untuk zoom</span>
        </div>
        <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-1 eco-scroll">
          {sortedDistricts.map((d) => (
            <button
              key={d.districtId}
              type="button"
              onClick={() => {
                setSelectedDistrictId(d.districtId);
                const c = districtCenterMap.get(d.districtId);
                if (c) requestFlyTo({ coordinates: c, zoom: 13.4, pitch: 36 });
              }}
              className="group flex flex-col gap-1 rounded-xl px-2 py-1.5 text-left hover:bg-[#123D2B]/65 cursor-pointer"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#DCEFE1] group-hover:text-white">
                  {d.districtName}
                </span>
                <span className="font-semibold tabular-nums text-[#65B87A]">
                  {d.coveragePercent.toFixed(1)}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#101C17]/80">
                <div
                  className="h-full rounded-full bg-[#198754]"
                  style={{ width: `${Math.min(100, d.coveragePercent)}%` }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Honest Scope Notice (Precomputed NSGA-II & No Fake Budget) */}
      <div className="flex items-start gap-2 rounded-xl bg-[#101C17]/70 border border-[#65B87A]/20 p-2.5 text-[10.5px] leading-relaxed text-[#8FA699]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#65B87A]" />
        <span>
          Hasil optimasi berasal dari output precomputed NSGA-II aktual (30
          eksekusi, 10 seed). Batas anggaran finansial (Rp) belum dimodelkan
          dalam dataset — kapasitas direpresentasikan lewat target cakupan{" "}
          <strong className="text-[#DCEFE1]">10% / 20% / 30%</strong> grid
          kandidat.
        </span>
      </div>
    </div>
  );
}
