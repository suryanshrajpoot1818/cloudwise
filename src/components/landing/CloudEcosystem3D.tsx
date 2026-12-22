"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * Interactive abstract 3D Cloud Infrastructure Ecosystem built with
 * lightweight CSS 3D isometric layers, metallic surfaces, translucent
 * glass plates, and travelling electric-orange SVG data pulses.
 */
export function CloudEcosystem3D() {
  const shouldReduceMotion = useReducedMotion();
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [activeLayer, setActiveLayer] = useState<string>("compute");

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: py * -10, y: px * 12 });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  const layerLabels: Record<string, { title: string; metric: string }> = {
    edge: { title: "EDGE INGRESS", metric: "760 RPS PEAK" },
    compute: { title: "ELASTIC COMPUTE", metric: "70% TARGET UTIL" },
    vault: { title: "HYBRID DATA VAULT", metric: "₹2 / GB-MO" },
    cost: { title: "COST LEDGER", metric: "720 HRS / MO" },
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={resetTilt}
      className="relative mx-auto flex aspect-[1/0.94] w-full max-w-[540px] items-center justify-center select-none"
      style={{ perspective: "1300px" }}
      aria-label="Interactive 3D cloud infrastructure ecosystem visualization"
    >
      {/* Subtle architectural reticle & ambient directional light */}
      <div
        className="pointer-events-none absolute inset-4 rounded-sm border border-[#F2EEE6]/06"
        style={{
          background:
            "radial-gradient(circle at 58% 36%, rgba(255, 87, 34, 0.14) 0%, rgba(255, 181, 71, 0.04) 36%, transparent 68%)",
        }}
      />
      <div className="pointer-events-none absolute top-4 left-4 font-mono text-[10px] tracking-[0.2em] text-[#736E68]">
        SYS.TOPOLOGY // 3D
      </div>
      <div className="pointer-events-none absolute top-4 right-4 flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#FFB547]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#FF5722]" />
        LIVE MODEL
      </div>

      {/* Isometric 3D Stage */}
      <motion.div
        animate={{
          rotateX: 54 + tilt.x,
          rotateZ: -38 + tilt.y,
        }}
        transition={{ type: "spring", stiffness: 120, damping: 20 }}
        className="relative h-[300px] w-[300px] sm:h-[340px] sm:w-[340px]"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Base metallic grid foundation */}
        <div
          className="absolute inset-0 rounded-[4px] border border-[#F2EEE6]/16"
          style={{
            transform: "translateZ(-52px)",
            background:
              "linear-gradient(145deg, #1E1E1E 0%, #121212 100%)",
            boxShadow:
              "0 45px 90px -20px rgba(0,0,0,0.95), inset 0 1px 0 rgba(255,255,255,0.12)",
          }}
          onMouseEnter={() => setActiveLayer("cost")}
        >
          <div
            className="h-full w-full opacity-40"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(242,238,230,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(242,238,230,0.12) 1px, transparent 1px)",
              backgroundSize: "34px 34px",
            }}
          />
          {/* Corner chrome fasteners */}
          <span className="absolute top-2.5 left-2.5 h-1.5 w-1.5 rounded-full bg-[#F2EEE6]/40" />
          <span className="absolute top-2.5 right-2.5 h-1.5 w-1.5 rounded-full bg-[#F2EEE6]/40" />
          <span className="absolute bottom-2.5 left-2.5 h-1.5 w-1.5 rounded-full bg-[#F2EEE6]/40" />
          <span className="absolute right-2.5 bottom-2.5 h-1.5 w-1.5 rounded-full bg-[#FF5722]" />
        </div>

        {/* SVG data stream layer hovering between base and core */}
        <svg
          viewBox="0 0 340 340"
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{ transform: "translateZ(-18px)" }}
          fill="none"
        >
          <path d="M40 170 H130 V80 H260" stroke="rgba(242,238,230,0.16)" strokeWidth="1.5" />
          <path
            d="M40 170 H130 V80 H260"
            stroke="#FF5722"
            strokeWidth="2"
            strokeLinecap="round"
            className="animate-cw-flow"
          />
          <path d="M170 300 V210 H270 V110" stroke="rgba(242,238,230,0.14)" strokeWidth="1.5" />
          <path
            d="M170 300 V210 H270 V110"
            stroke="#FFB547"
            strokeWidth="2"
            strokeLinecap="round"
            className="animate-cw-flow-delayed"
          />
          <path d="M80 75 L170 170 L260 265" stroke="rgba(255,87,34,0.28)" strokeWidth="1.2" />
        </svg>

        {/* Layer 1: Hybrid Vault / Private Core (Translucent Amber Glass) */}
        <div
          onMouseEnter={() => setActiveLayer("vault")}
          className="absolute top-[22%] left-[12%] h-[116px] w-[116px] rounded-[3px] border border-[#FFB547]/45 transition-transform duration-300"
          style={{
            transform: "translateZ(6px)",
            background:
              "linear-gradient(135deg, rgba(44,34,20,0.82) 0%, rgba(20,20,20,0.88) 100%)",
            boxShadow:
              "inset 0 1px 0 rgba(255,181,71,0.35), 0 24px 40px -16px rgba(0,0,0,0.9)",
          }}
        >
          <div className="flex h-full flex-col justify-between p-3">
            <span className="font-mono text-[9px] tracking-[0.18em] text-[#FFB547]">VAULT</span>
            <div className="grid grid-cols-3 gap-1.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <span
                  key={i}
                  className="h-3 rounded-[1px] border border-[#FFB547]/35 bg-[#FFB547]/15"
                />
              ))}
            </div>
            <span className="font-mono text-[9px] text-[#A6A098]">RESIDENCY</span>
          </div>
        </div>

        {/* Layer 2: Elastic Compute Cluster (Chrome + Graphite Modular Blocks) */}
        <div
          onMouseEnter={() => setActiveLayer("compute")}
          className="animate-cw-breathe absolute top-[34%] right-[10%] grid h-[138px] w-[138px] grid-cols-2 gap-2.5 rounded-[3px] border border-[#F2EEE6]/22 p-2.5"
          style={{
            transform: "translateZ(42px)",
            background:
              "linear-gradient(145deg, rgba(46,46,46,0.92) 0%, rgba(20,20,20,0.95) 100%)",
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.22), 0 36px 52px -18px rgba(0,0,0,0.95)",
          }}
        >
          {[
            { label: "VM-S", active: false, rate: "₹4" },
            { label: "VM-M", active: true, rate: "₹8" },
            { label: "PAAS", active: true, rate: "₹6" },
            { label: "VM-L", active: false, rate: "₹16" },
          ].map((node) => (
            <div
              key={node.label}
              className="flex flex-col justify-between rounded-[2px] border p-2"
              style={{
                borderColor: node.active ? "rgba(255,87,34,0.65)" : "rgba(242,238,230,0.14)",
                background: node.active
                  ? "linear-gradient(155deg, rgba(255,87,34,0.22) 0%, rgba(28,18,14,0.95) 100%)"
                  : "rgba(25,25,25,0.9)",
              }}
            >
              <span
                className="font-mono text-[8px] font-semibold tracking-widest"
                style={{ color: node.active ? "#FF8A65" : "#A6A098" }}
              >
                {node.label}
              </span>
              <span className="font-mono text-[10px] font-semibold text-[#F2EEE6]">
                {node.rate}/h
              </span>
            </div>
          ))}
        </div>

        {/* Layer 3: Edge Routing & Telemetry Glass Plate */}
        <div
          onMouseEnter={() => setActiveLayer("edge")}
          className="absolute bottom-[10%] left-[24%] h-[92px] w-[164px] rounded-[3px] border border-[#F2EEE6]/26 backdrop-blur-md"
          style={{
            transform: "translateZ(78px)",
            background:
              "linear-gradient(135deg, rgba(242,238,230,0.08) 0%, rgba(25,25,25,0.72) 100%)",
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.25), 0 32px 48px -18px rgba(0,0,0,0.85)",
          }}
        >
          <div className="flex h-full flex-col justify-between p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[9px] tracking-[0.2em] text-[#F2EEE6]">
                INGRESS BUS
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF5722]" />
            </div>
            <div className="flex items-end gap-1">
              {[26, 42, 34, 68, 86, 52, 74, 94, 62, 40].map((h, idx) => (
                <motion.span
                  key={idx}
                  initial={false}
                  animate={
                    shouldReduceMotion
                      ? { height: `${h * 0.32}px` }
                      : { height: [`${h * 0.22}px`, `${h * 0.38}px`, `${h * 0.22}px`] }
                  }
                  transition={{
                    duration: 2.2 + (idx % 4) * 0.35,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="w-2 rounded-[1px]"
                  style={{
                    backgroundColor: idx === 7 ? "#FF5722" : idx >= 4 && idx <= 8 ? "#FFB547" : "#5B5650",
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Floating vertical orange optical beam connector */}
        <div
          className="pointer-events-none absolute top-[45%] left-[48%] h-14 w-[2px] origin-bottom"
          style={{
            transform: "translateZ(18px) rotateX(-90deg)",
            background: "linear-gradient(to top, rgba(255,87,34,0.1), #FF5722, #FFB547)",
          }}
        />

        {/* Orbital thin metallic ring */}
        <div
          className="animate-cw-orbit pointer-events-none absolute inset-[-14px] rounded-full border border-dashed border-[#F2EEE6]/12"
          style={{ transform: "translateZ(-36px)" }}
        >
          <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#FF5722]" />
        </div>
      </motion.div>

      {/* Bottom readout strip */}
      <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between border-t border-[#F2EEE6]/10 pt-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#736E68]">ACTIVE NODE</p>
          <p className="font-mono text-xs font-semibold text-[#F2EEE6]">
            {layerLabels[activeLayer].title}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#736E68]">SIGNAL</p>
          <p className="font-mono text-xs font-semibold text-[#FF5722]">
            {layerLabels[activeLayer].metric}
          </p>
        </div>
      </div>
    </div>
  );
}
