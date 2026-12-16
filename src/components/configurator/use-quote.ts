"use client";
import { useEffect, useRef, useState } from "react";
import type { CartLine } from "@/lib/client/cart";

export type QuoteLineResult = {
  key: string;
  ok: boolean;
  manualReason?: string;
  materialLabel: string;
  thickness: number;
  tolerance?: number;
  width: number;
  height: number;
  quantity: number;
  issues: { code: string; severity: string; message: string; at?: { x: number; y: number } }[];
  price?: { unitHT: number; totalHT: number; unitWeightKg: number; totalWeightKg: number; leadDays: number; stockOk: boolean; discount: number; sheetsUsed: number };
  tiers?: { qty: number; unitHT: number }[];
};
export type ShippingOption = { id: string; carrier: string; service: string; label: string; priceHT: number | null; transitDays: number | null; requiresValidation: boolean; source: string };
export type QuoteResult = {
  source: string;
  isPro: boolean;
  pricingVersion: string;
  demoPricing: boolean;
  validityDays: number;
  lines: QuoteLineResult[];
  parcel: { lengthMm: number; widthMm: number; heightMm: number; partsKg: number; packagingKg: number; totalKg: number; oversize: boolean; packagingCost: number } | null;
  shipping: ShippingOption[];
  chosenShipping: ShippingOption | null;
  totals: { partsHT: number; minimumSurcharge: number; shippingHT: number; totalHT: number; vat: number; totalTTC: number };
  leadDays: number | null;
  manual: boolean;
  vatRate: number;
};

export function quotePayload(lines: CartLine[], destination?: { country: string; postalCode: string }, shippingId?: string) {
  return {
    lines: lines.filter((l) => l.materialId && l.thicknessId).map((l) => ({ key: l.key, token: l.token, materialId: l.materialId, thicknessId: l.thicknessId, quantity: l.quantity, options: l.options })),
    destination,
    shippingId,
  };
}

export function useQuote(lines: CartLine[], destination?: { country: string; postalCode: string }, shippingId?: string) {
  const [data, setData] = useState<QuoteResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);
  const body = JSON.stringify(quotePayload(lines, destination, shippingId));
  useEffect(() => {
    const payload = JSON.parse(body);
    if (!payload.lines.length) {
      setData(null);
      return;
    }
    const id = ++seq.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body });
        const j = await r.json();
        if (id !== seq.current) return;
        if (!r.ok) throw new Error(j.error ?? "Erreur de calcul");
        setData(j);
        setError(null);
      } catch (e) {
        if (id === seq.current) setError((e as Error).message);
      } finally {
        if (id === seq.current) setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [body]);
  return { data, loading, error };
}
