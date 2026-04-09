"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { NormalizedLead } from "@/lib/analytics-types";
import { deriveFilterOptions } from "@/lib/analytics-queries";

const STORAGE_KEY = "ilead-dashboard-leads-v1";

type StoredPayload = { version: 1; leads: NormalizedLead[] };

type UploadedDataState = {
  leads: NormalizedLead[];
  hydrated: boolean;
  setLeads: (next: NormalizedLead[]) => void;
  clearLeads: () => void;
  rowCount: number;
  filterOptions: { salespeople: string[]; sources: string[]; campaigns: string[] };
};

const UploadedDataContext = createContext<UploadedDataState | null>(null);

export function UploadedDataProvider({ children }: { children: React.ReactNode }) {
  const [leads, setLeadsState] = useState<NormalizedLead[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredPayload;
        if (parsed?.version === 1 && Array.isArray(parsed.leads)) {
          setLeadsState(parsed.leads);
        }
      }
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  const setLeads = useCallback((next: NormalizedLead[]) => {
    setLeadsState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, leads: next } satisfies StoredPayload));
    } catch {
      /* quota / private mode */
    }
  }, []);

  const clearLeads = useCallback(() => {
    setLeadsState([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<UploadedDataState>(
    () => ({
      leads,
      hydrated,
      setLeads,
      clearLeads,
      rowCount: leads.length,
      filterOptions: deriveFilterOptions(leads),
    }),
    [leads, hydrated, setLeads, clearLeads],
  );

  return <UploadedDataContext.Provider value={value}>{children}</UploadedDataContext.Provider>;
}

export function useUploadedData() {
  const ctx = useContext(UploadedDataContext);
  if (!ctx) {
    throw new Error("useUploadedData must be used within UploadedDataProvider");
  }
  return ctx;
}
