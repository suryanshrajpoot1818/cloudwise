"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, MetricCard, PageHeader } from "@/components/ui/Primitives";
import {
  INSTANCE_OPTIONS,
  SYSTEM_PARAMETERS,
  type SimulatorInstanceId,
} from "@/config/cloudRates";
import { TRAFFIC_PRESETS } from "@/config/systemConfig";
import { useCloudWise } from "@/hooks/useCloudWise";
import { runElasticitySimulation } from "@/lib/elasticity/simulator";
import { formatHour, formatINR, cn } from "@/lib/format";

export default function SimulatorPage() {
  const { workload, updateWorkload } = useCloudWise();

  const [instanceId, setInstanceId] = useState<SimulatorInstanceId>("medium");
  const [targetUtilization, setTargetUtilization] = useState<number>(
    SYSTEM_PARAMETERS.targetUtilization
  );
  const [minInstances, setMinInstances] = useState<number>(SYSTEM_PARAMETERS.minInstances);
  const [scaleUpDelayHours, setScaleUpDelayHours] = useState<number>(
    SYSTEM_PARAMETERS.scaleUpDelayHours
  );
  const [activeHour, setActiveHour] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const simulation = useMemo(
    () =>
      runElasticitySimulation(workload.hourlyRps, {
        instanceId,
        targetUtilization,
        minInstances,
        scaleUpDelayHours,
      }),
    [workload.hourlyRps, instanceId, targetUtilization, minInstances, scaleUpDelayHours]
  );

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveHour((prev) => {
        if (prev >= 23) {
          setIsPlaying(false);
          return 23;
        }
        return prev + 1;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const currentPoint = simulation.hours[activeHour] ?? simulation.hours[0];

  const handleRpsChange = (hour: number, value: number) => {
    const safe = Number.isFinite(value) ? Math.max(0, Math.min(50_000, Math.round(value))) : 0;
    const next = [...workload.hourlyRps];
    next[hour] = safe;
    updateWorkload({ hourlyRps: next });
  };

  const applyPreset = (presetId: string) => {
    const preset = TRAFFIC_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    updateWorkload({ hourlyRps: [...preset.hourlyRps] });
  };

  const chartData = simulation.hours.map((pt) => ({
    ...pt,
    breachBar: pt.isSlaBreach ? pt.requiredInstances : 0,
  }));

  return (
    <AppShell>
      <PageHeader
        eyebrow="Elasticity Lab"
        title="24-Hour Elasticity & SLA Breach Simulator"
        description="Compare Fixed Peak provisioning against Elastic autoscaling with an honest 1-hour scale-up delay. Change any parameter or hourly traffic value for immediate recalculation."
      />

      {/* Parameter Control Strip */}
      <div className="cw-panel grid grid-cols-1 gap-4 rounded-sm p-5 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="font-mono text-[10px] uppercase tracking-wider text-[#A6A098]">
            Instance Type
          </label>
          <select
            value={instanceId}
            onChange={(e) => setInstanceId(e.target.value as SimulatorInstanceId)}
            className="mt-1.5 w-full rounded-sm border border-[#F2EEE6]/14 bg-[#121212] px-3 py-2 text-xs text-[#F2EEE6] focus:border-[#FF5722] focus:outline-none"
          >
            {INSTANCE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label} · ₹{opt.hourlyRateINR}/hr · {opt.capacityRps} RPS
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-[#A6A098]">
            <span>Target Utilization</span>
            <span className="text-[#FFB547]">{Math.round(targetUtilization * 100)}%</span>
          </div>
          <input
            type="range"
            min={30}
            max={100}
            step={5}
            value={Math.round(targetUtilization * 100)}
            onChange={(e) => setTargetUtilization(Number(e.target.value) / 100)}
            className="cw-slider mt-3 w-full"
          />
          <p className="mt-1 font-mono text-[10px] text-[#736E68]">
            Eff. cap: {(simulation.capacityRps * targetUtilization).toFixed(0)} RPS/instance
          </p>
        </div>

        <div>
          <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-[#A6A098]">
            <span>Minimum Instances</span>
            <span className="text-[#F2EEE6]">{minInstances}</span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={minInstances}
            onChange={(e) => setMinInstances(Number(e.target.value))}
            className="cw-slider mt-3 w-full"
          />
          <p className="mt-1 font-mono text-[10px] text-[#736E68]">Default floor: 1 instance</p>
        </div>

        <div>
          <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-[#A6A098]">
            <span>Scale-Up Delay</span>
            <span className="text-[#FF5722]">{scaleUpDelayHours} hr</span>
          </div>
          <input
            type="range"
            min={0}
            max={3}
            value={scaleUpDelayHours}
            onChange={(e) => setScaleUpDelayHours(Number(e.target.value))}
            className="cw-slider mt-3 w-full"
          />
          <p className="mt-1 font-mono text-[10px] text-[#736E68]">
            Default: 1 hr boot delay
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-5">
        <MetricCard
          label="Fixed Monthly"
          value={formatINR(simulation.summary.monthlyFixedComputeINR)}
          hint={`${simulation.summary.fixedInstances} instances × 720 hrs`}
        />
        <MetricCard
          label="Elastic Monthly"
          value={formatINR(simulation.summary.monthlyElasticComputeINR)}
          hint={`${simulation.summary.dailyElasticInstanceHours} inst-hrs / day`}
        />
        <MetricCard
          label="Elasticity Savings"
          value={`${simulation.summary.savingsPct}%`}
          hint={`${formatINR(simulation.summary.monthlySavingsINR)} saved/mo`}
          accent
        />
        <MetricCard
          label="Fixed Waste"
          value={`${simulation.summary.fixedWastePct}%`}
          hint={`${simulation.summary.overProvisionedFixedHours} idle inst-hrs/day`}
        />
        <MetricCard
          label="SLA Breach Hours"
          value={String(simulation.summary.slaBreachCount)}
          hint={
            simulation.summary.slaBreachCount > 0
              ? simulation.summary.slaBreachHours.map((h) => formatHour(h)).join(", ")
              : "Zero breaches"
          }
          icon={
            simulation.summary.slaBreachCount > 0 ? (
              <AlertTriangle className="h-4 w-4 text-[#FF5722]" />
            ) : undefined
          }
        />
      </div>

      {/* Playback Controls + Live Hour Inspector */}
      <div className="cw-panel-elevated mt-6 rounded-sm p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2EEE6]/09 pb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#FF5722] px-4 py-2 text-xs font-semibold text-[#101010] hover:bg-[#FF7043]"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? "Pause" : "Play 24h"}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveHour((h) => Math.max(0, h - 1));
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-[#F2EEE6]/14 text-[#F2EEE6] hover:bg-[#222222]"
              aria-label="Previous hour"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveHour((h) => Math.min(23, h + 1));
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-[#F2EEE6]/14 text-[#F2EEE6] hover:bg-[#222222]"
              aria-label="Next hour"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveHour(0);
              }}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#F2EEE6]/14 px-3 py-2 text-xs text-[#A6A098] hover:text-[#F2EEE6]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono text-xs text-[#A6A098]">
              Hour:{" "}
              <strong className="text-base text-[#F2EEE6]">{currentPoint.hourLabel}</strong>
            </span>
            <Badge tone={currentPoint.isSlaBreach ? "danger" : currentPoint.event === "Scale Up Queued" ? "amber" : "neutral"}>
              {currentPoint.event}
            </Badge>
          </div>
        </div>

        {/* Live current hour metrics */}
        <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-6">
          {[
            { label: "Incoming RPS", val: `${currentPoint.rps}` },
            { label: "Required Inst", val: `${currentPoint.requiredInstances}` },
            { label: "Serving Inst", val: `${currentPoint.servingInstances}` },
            { label: "Booting (Delay)", val: `${currentPoint.bootingInstances}` },
            { label: "Fixed Inst", val: `${currentPoint.fixedInstances}` },
            { label: "Hour Cost", val: formatINR(currentPoint.elasticCostINR) },
          ].map((stat) => (
            <div key={stat.label} className="rounded-sm border border-[#F2EEE6]/08 bg-[#131313] p-2.5">
              <p className="font-mono text-[10px] text-[#736E68]">{stat.label}</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-[#F2EEE6] tabular-nums">
                {stat.val}
              </p>
            </div>
          ))}
        </div>

        {/* Main Composed Chart */}
        <div className="mt-5 h-[330px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(242,238,230,0.07)" />
              <XAxis dataKey="hourLabel" stroke="#736E68" tick={{ fontSize: 10 }} />
              <YAxis
                yAxisId="inst"
                stroke="#736E68"
                tick={{ fontSize: 10 }}
                allowDecimals={false}
                label={{
                  value: "Instances",
                  angle: -90,
                  position: "insideLeft",
                  style: { fill: "#736E68", fontSize: 10 },
                }}
              />
              <YAxis
                yAxisId="rps"
                orientation="right"
                stroke="#736E68"
                tick={{ fontSize: 10 }}
                label={{
                  value: "RPS",
                  angle: 90,
                  position: "insideRight",
                  style: { fill: "#736E68", fontSize: 10 },
                }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1A1A1A",
                  border: "1px solid rgba(242,238,230,0.18)",
                  borderRadius: 2,
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine
                x={currentPoint.hourLabel}
                yAxisId="inst"
                stroke="#FFB547"
                strokeWidth={2}
                strokeDasharray="4 4"
              />
              <Bar
                yAxisId="rps"
                dataKey="rps"
                name="Traffic (RPS)"
                fill="rgba(242,238,230,0.12)"
                radius={[2, 2, 0, 0]}
              />
              <Bar
                yAxisId="inst"
                dataKey="breachBar"
                name="SLA Breach Hour"
                fill="rgba(255,87,34,0.45)"
                radius={[2, 2, 0, 0]}
              />
              <Line
                yAxisId="inst"
                type="stepAfter"
                dataKey="fixedInstances"
                name="Fixed Provisioned"
                stroke="#A6A098"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
              />
              <Line
                yAxisId="inst"
                type="stepAfter"
                dataKey="requiredInstances"
                name="Required Instances"
                stroke="#FFB547"
                strokeWidth={2}
                dot={false}
              />
              <Line
                yAxisId="inst"
                type="stepAfter"
                dataKey="servingInstances"
                name="Actual Elastic Serving"
                stroke="#FF5722"
                strokeWidth={2.5}
                dot={(props) => {
                  const payload = props.payload as { isSlaBreach?: boolean };
                  if (!payload?.isSlaBreach) return <g key={`dot-${props.index}`} />;
                  return (
                    <circle
                      key={`breach-${props.index}`}
                      cx={props.cx}
                      cy={props.cy}
                      r={5}
                      fill="#EF4444"
                      stroke="#F2EEE6"
                      strokeWidth={1.5}
                    />
                  );
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Hour scrubber */}
        <div className="mt-3">
          <input
            type="range"
            min={0}
            max={23}
            value={activeHour}
            onChange={(e) => {
              setIsPlaying(false);
              setActiveHour(Number(e.target.value));
            }}
            className="cw-slider w-full"
            aria-label="Scrub simulation hour"
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-[#736E68]">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>23:00</span>
          </div>
        </div>
      </div>

      {/* Live traffic curve editor */}
      <div className="cw-panel mt-6 rounded-sm p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">Edit 24-Hour Traffic Curve</h2>
            <p className="text-xs text-[#A6A098]">
              Adjust any hour below or apply a preset to re-run the entire simulation instantly.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {TRAFFIC_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className="rounded-sm border border-[#F2EEE6]/14 bg-[#141414] px-2.5 py-1 text-[11px] text-[#F2EEE6] hover:border-[#FF5722]/60"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-12">
          {workload.hourlyRps.map((rps, hour) => {
            const pt = simulation.hours[hour];
            return (
              <div
                key={hour}
                onClick={() => setActiveHour(hour)}
                className={cn(
                  "cursor-pointer rounded-sm border p-2 transition-colors",
                  pt.isSlaBreach
                    ? "border-[#FF5722]/70 bg-[#2A1510]"
                    : activeHour === hour
                    ? "border-[#FFB547]/65 bg-[#201D16]"
                    : "border-[#F2EEE6]/09 bg-[#131313]"
                )}
              >
                <p className="font-mono text-[10px] text-[#A6A098]">{formatHour(hour)}</p>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  value={rps}
                  onChange={(e) => handleRpsChange(hour, Number(e.target.value))}
                  className="mt-1 w-full rounded-[2px] border border-[#F2EEE6]/10 bg-[#101010] px-1 py-0.5 font-mono text-[11px] text-[#F2EEE6] focus:border-[#FF5722] focus:outline-none"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Policy notes + 24-hour table */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="cw-panel rounded-sm p-5 lg:col-span-4">
          <h3 className="font-display text-base font-semibold">Simulation Policy & Formula</h3>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#A6A098]">
            {simulation.policyNotes.map((note, idx) => (
              <li key={idx} className="border-l-2 border-[#FF5722]/45 pl-3">
                {note}
              </li>
            ))}
          </ul>
        </div>

        <div className="cw-panel overflow-hidden rounded-sm lg:col-span-8">
          <div className="max-h-[380px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[#141414]">
                <tr className="border-b border-[#F2EEE6]/10 font-mono text-[10px] uppercase text-[#A6A098]">
                  <th className="px-4 py-2.5">Hour</th>
                  <th className="px-3 py-2.5 text-right">RPS</th>
                  <th className="px-3 py-2.5 text-right">Req</th>
                  <th className="px-3 py-2.5 text-right">Serving</th>
                  <th className="px-3 py-2.5 text-right">Boot</th>
                  <th className="px-3 py-2.5 text-right">Fixed</th>
                  <th className="px-3 py-2.5 text-right">Cost</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EEE6]/06 font-mono">
                {simulation.hours.map((pt) => (
                  <tr
                    key={pt.hour}
                    onClick={() => setActiveHour(pt.hour)}
                    className={cn(
                      "cursor-pointer transition-colors hover:bg-[#1E1E1E]",
                      pt.isSlaBreach && "bg-[#2A1410]/80",
                      activeHour === pt.hour && "outline outline-1 outline-[#FFB547]/50"
                    )}
                  >
                    <td className="px-4 py-2 text-[#F2EEE6]">{pt.hourLabel}</td>
                    <td className="px-3 py-2 text-right text-[#F2EEE6]">{pt.rps}</td>
                    <td className="px-3 py-2 text-right text-[#FFB547]">{pt.requiredInstances}</td>
                    <td className="px-3 py-2 text-right text-[#F2EEE6]">{pt.servingInstances}</td>
                    <td className="px-3 py-2 text-right text-[#A6A098]">{pt.bootingInstances}</td>
                    <td className="px-3 py-2 text-right text-[#736E68]">{pt.fixedInstances}</td>
                    <td className="px-3 py-2 text-right text-[#F2EEE6]">
                      {formatINR(pt.elasticCostINR)}
                    </td>
                    <td className="px-4 py-2 font-sans">
                      {pt.isSlaBreach ? (
                        <Badge tone="danger">SLA Breach (-{pt.shortfallInstances})</Badge>
                      ) : (
                        <span className="text-[11px] text-[#A6A098]">{pt.event}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
