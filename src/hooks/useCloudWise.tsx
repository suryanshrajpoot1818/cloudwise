"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { WORKLOAD_TEMPLATES } from "@/config/systemConfig";
import { buildFullEstimate } from "@/lib/calculations/estimatePipeline";
import type { EstimateResponse, WorkloadInput } from "@/types/cloudwise";

const STORAGE_KEY = "cloudwise_active_workload_v1";

interface CloudWiseContextValue {
  workload: WorkloadInput;
  estimate: EstimateResponse;
  setWorkload: (next: WorkloadInput) => void;
  updateWorkload: (patch: Partial<WorkloadInput>) => void;
  resetToTemplate: (templateId: string) => void;
  hydrated: boolean;
}

const DEFAULT_WORKLOAD = WORKLOAD_TEMPLATES[0].defaultInput;

const CloudWiseContext = createContext<CloudWiseContextValue | null>(null);

export function CloudWiseProvider({ children }: { children: React.ReactNode }) {
  const [workload, setWorkloadState] = useState<WorkloadInput>(DEFAULT_WORKLOAD);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<WorkloadInput>;
        if (parsed && Array.isArray(parsed.hourlyRps) && parsed.hourlyRps.length === 24) {
          setWorkloadState({ ...DEFAULT_WORKLOAD, ...parsed });
        }
      }
    } catch {
      // Ignore storage access errors
    } finally {
      setHydrated(true);
    }
  }, []);

  const setWorkload = useCallback((next: WorkloadInput) => {
    setWorkloadState(next);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }, []);

  const updateWorkload = useCallback((patch: Partial<WorkloadInput>) => {
    setWorkloadState((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }, []);

  const resetToTemplate = useCallback(
    (templateId: string) => {
      const tpl = WORKLOAD_TEMPLATES.find((t) => t.id === templateId) ?? WORKLOAD_TEMPLATES[0];
      setWorkload({
        ...tpl.defaultInput,
        hourlyRps: [...tpl.defaultInput.hourlyRps],
      });
    },
    [setWorkload]
  );

  const estimate = useMemo(() => buildFullEstimate(workload), [workload]);

  const value = useMemo<CloudWiseContextValue>(
    () => ({ workload, estimate, setWorkload, updateWorkload, resetToTemplate, hydrated }),
    [workload, estimate, setWorkload, updateWorkload, resetToTemplate, hydrated]
  );

  return <CloudWiseContext.Provider value={value}>{children}</CloudWiseContext.Provider>;
}

export function useCloudWise() {
  const ctx = useContext(CloudWiseContext);
  if (!ctx) {
    throw new Error("useCloudWise must be used inside CloudWiseProvider");
  }
  return ctx;
}
