"use client";
/**
 * Mesure d'audience minimale, sans cookie ni identifiant : nom de l'événement + chemin de la page.
 * Respecte Do Not Track et Global Privacy Control (aucun envoi dans ce cas).
 */
export type TrackEvent = "cta_devis_click" | "devis_form_start" | "devis_form_sent";
const sent = new Set<string>();

export function track(name: TrackEvent, opts: { once?: boolean } = {}) {
  if (typeof window === "undefined") return;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.doNotTrack === "1" || nav.globalPrivacyControl) return;
  const key = `${name}:${location.pathname}`;
  if (opts.once && sent.has(key)) return;
  sent.add(key);
  const body = JSON.stringify({ name, path: location.pathname });
  try {
    if (!navigator.sendBeacon?.("/api/evt", new Blob([body], { type: "application/json" }))) fetch("/api/evt", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
  } catch { /* la mesure ne doit jamais gêner la navigation */ }
}
