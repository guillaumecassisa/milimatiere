// Transport : aucune tarification simulée.
// Les prix proviennent soit des grilles tarifaires saisies par Milimatiere dans le back-office
// (table carrier_rates, issues des contrats transporteurs), soit de l'API Sendcloud si elle est configurée.

export type Zone = "FR" | "FR-CORSE" | "DOM" | "EU" | "MONDE";
export type ServiceKind = "standard" | "express" | "relais" | "palette" | "retrait" | "sur-devis";

export type CarrierRate = {
  id: string;
  carrier: string; // Colissimo, Chronopost, DHL, UPS, DPD…
  service: ServiceKind;
  label: string;
  zone: Zone;
  maxKg: number;
  maxLengthMm: number;
  priceHT: number;
  transitDays: number;
  active: boolean;
};

export type ShippingOption = {
  id: string;
  carrier: string;
  service: ServiceKind;
  label: string;
  priceHT: number | null; // null = sur devis
  transitDays: number | null;
  requiresValidation: boolean;
  source: "grille" | "sendcloud" | "atelier";
};

const EU = new Set(["BE", "DE", "ES", "IT", "LU", "NL", "PT", "AT", "IE", "DK", "SE", "FI", "PL", "CZ", "SK", "SI", "HR", "HU", "RO", "BG", "GR", "CY", "MT", "EE", "LV", "LT"]);

export function zoneOf(country: string, postalCode: string): Zone {
  const c = country.toUpperCase();
  if (c === "FR") {
    if (/^20|^2[AB]/i.test(postalCode)) return "FR-CORSE";
    if (/^97|^98/.test(postalCode)) return "DOM";
    return "FR";
  }
  return EU.has(c) ? "EU" : "MONDE";
}

export type Parcel = { lengthMm: number; widthMm: number; heightMm: number; totalKg: number; volumetricKg: number; oversize: boolean };

export function shippingOptions(parcel: Parcel, dest: { country: string; postalCode: string }, rates: CarrierRate[]): ShippingOption[] {
  const zone = zoneOf(dest.country, dest.postalCode);
  const billKg = Math.max(parcel.totalKg, parcel.volumetricKg);
  const out: ShippingOption[] = [
    { id: "retrait", carrier: "Milimatiere", service: "retrait", label: "Retrait à l'atelier", priceHT: 0, transitDays: 0, requiresValidation: false, source: "atelier" },
  ];
  if (!parcel.oversize) {
    // pour chaque transporteur et service : la tranche de poids la moins chère qui convient
    const best = new Map<string, CarrierRate>();
    for (const r of rates) {
      if (!r.active || r.zone !== zone || r.maxKg < billKg || r.maxLengthMm < parcel.lengthMm) continue;
      const k = `${r.carrier}|${r.service}`;
      const cur = best.get(k);
      if (!cur || r.maxKg < cur.maxKg) best.set(k, r);
    }
    for (const r of best.values())
      out.push({ id: r.id, carrier: r.carrier, service: r.service, label: r.label, priceHT: r.priceHT, transitDays: r.transitDays, requiresValidation: false, source: "grille" });
  }
  out.push({
    id: "sur-devis",
    carrier: "Milimatiere",
    service: parcel.oversize ? "palette" : "sur-devis",
    label: parcel.oversize ? "Transport hors format ou sur palette — validé par l'atelier avant paiement" : "Transport sur devis",
    priceHT: null,
    transitDays: null,
    requiresValidation: true,
    source: "atelier",
  });
  return out;
}

/** Interroge Sendcloud (si configuré) pour obtenir des prix réels de méthodes d'expédition. */
export async function sendcloudOptions(parcel: Parcel, dest: { country: string; postalCode: string }): Promise<ShippingOption[]> {
  const key = process.env.SENDCLOUD_PUBLIC_KEY, secret = process.env.SENDCLOUD_SECRET_KEY;
  const from = process.env.SENDCLOUD_FROM_POSTAL_CODE;
  if (!key || !secret || !from) return [];
  const auth = Buffer.from(`${key}:${secret}`).toString("base64");
  const res = await fetch(
    `https://panel.sendcloud.sc/api/v2/shipping_methods?to_country=${dest.country}&from_postal_code=${from}&to_postal_code=${encodeURIComponent(dest.postalCode)}`,
    { headers: { Authorization: `Basic ${auth}` }, cache: "no-store" },
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { shipping_methods?: { id: number; name: string; carrier: string; min_weight: string; max_weight: string; countries: { iso_2: string; price: number; lead_time_hours: number | null }[] }[] };
  const kg = Math.max(parcel.totalKg, parcel.volumetricKg);
  return (data.shipping_methods ?? [])
    .filter((m) => kg >= parseFloat(m.min_weight) && kg <= parseFloat(m.max_weight))
    .map((m) => {
      const c = m.countries.find((x) => x.iso_2 === dest.country);
      return {
        id: `sc-${m.id}`,
        carrier: m.carrier,
        service: /express|24|13/i.test(m.name) ? "express" : /point|relais|pickup/i.test(m.name) ? "relais" : "standard",
        label: m.name,
        priceHT: c ? c.price : null,
        transitDays: c?.lead_time_hours ? Math.ceil(c.lead_time_hours / 24) : null,
        requiresValidation: !c,
        source: "sendcloud" as const,
      } satisfies ShippingOption;
    });
}
