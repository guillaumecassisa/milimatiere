"use client";
import { useSyncExternalStore } from "react";
import type { ViewerContour, ViewerIssue } from "@/components/configurator/viewer";

export type LineOptions = {
  operation: "cut" | "cut+engrave" | "engrave";
  deburr: boolean;
  film: boolean;
  grain: "libre" | "horizontal" | "vertical";
  rasterSize?: { w: number; h: number };
};

export type AnalysisLite = {
  format: string;
  fileName: string;
  detectedUnit: string;
  appliedUnit: string;
  unitConfidence: string;
  suggestedUnit?: string;
  width: number;
  height: number;
  netArea: number;
  outerPerimeter: number;
  cutLength: number;
  engraveLength: number;
  contourCount: number;
  closedContours: number;
  openContours: number;
  holes: number;
  pierces: number;
  smallestHole: number | null;
  duplicates: number;
  intersections: number;
  counts: Record<string, number>;
  issues: ViewerIssue[];
  autoQuotable: boolean;
  raster?: { widthPx: number; heightPx: number; dpi: number | null };
};

export type CartLine = {
  key: string;
  fileName: string;
  token: string;
  analysis: AnalysisLite;
  geometry: ViewerContour[];
  materialId: string;
  thicknessId: string;
  quantity: number;
  options: LineOptions;
  /** Pièce dessinée à partir d'une forme simple (pas de fichier). */
  shape?: { shape: "rond" | "rectangle" | "triangle" | "hexagone"; [k: string]: number | string | undefined };
  shapeError?: string;
};

const KEY = "milimatiere.cart.v1";
let lines: CartLine[] = [];
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    lines = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    lines = [];
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // stockage plein : on garde en mémoire
  }
  subs.forEach((f) => f());
}

export const cart = {
  get: () => {
    load();
    return lines;
  },
  set: (next: CartLine[]) => {
    lines = next;
    save();
  },
  clear: () => {
    lines = [];
    save();
  },
  subscribe: (f: () => void) => {
    subs.add(f);
    return () => subs.delete(f);
  },
};

const EMPTY: CartLine[] = [];
export function useCart() {
  return useSyncExternalStore(cart.subscribe, cart.get, () => EMPTY);
}
