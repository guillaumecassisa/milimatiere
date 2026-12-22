// Contrôle des fichiers reçus (formulaire, espace pro, pièces jointes d'e-mails).
// Les fichiers ne sont jamais exécutés ni affichés tels quels : stockage privé, téléchargement par URL signée.
import { createHash } from "node:crypto";

export const PARTNER_FILE_EXT = ["svg", "dxf", "pdf", "png", "jpg", "jpeg"] as const;
export const MAX_PARTNER_FILE = 25 * 1024 * 1024;
export const MAX_FILES_PER_REQUEST = 10;

export type FileCheck = { ok: true; ext: string; mime: string } | { ok: false; reason: string };

export function checkFile(name: string, bytes: Uint8Array): FileCheck {
  const ext = (name.split(".").pop() ?? "").toLowerCase();
  if (!(PARTNER_FILE_EXT as readonly string[]).includes(ext)) return { ok: false, reason: `Format .${ext || "?"} non accepté (SVG, DXF, PDF, PNG, JPG).` };
  if (bytes.byteLength === 0) return { ok: false, reason: "Fichier vide." };
  if (bytes.byteLength > MAX_PARTNER_FILE) return { ok: false, reason: "Fichier trop volumineux (25 Mo maximum)." };
  const head = Buffer.from(bytes.slice(0, 2048));
  const ascii = head.toString("latin1");
  // signatures binaires : le contenu doit correspondre à l'extension annoncée
  if (ext === "png" && !(head[0] === 0x89 && ascii.slice(1, 4) === "PNG")) return { ok: false, reason: "Le contenu ne correspond pas à une image PNG." };
  if ((ext === "jpg" || ext === "jpeg") && !(head[0] === 0xff && head[1] === 0xd8)) return { ok: false, reason: "Le contenu ne correspond pas à une image JPG." };
  if (ext === "pdf" && !ascii.startsWith("%PDF-")) return { ok: false, reason: "Le contenu ne correspond pas à un PDF." };
  if (/^(MZ|\x7fELF|PK\x03\x04)/.test(ascii)) return { ok: false, reason: "Fichier exécutable ou archive refusé." };
  if (ext === "svg") {
    const txt = Buffer.from(bytes).toString("utf8");
    if (!/<svg[\s>]/i.test(txt)) return { ok: false, reason: "Le contenu ne correspond pas à un SVG." };
    if (/<script|on[a-z]+\s*=|javascript:|<foreignObject|<!ENTITY/i.test(txt)) return { ok: false, reason: "SVG refusé : il contient du code actif (script, événement ou entité)." };
  }
  if (ext === "dxf") {
    const txt = Buffer.from(bytes.slice(0, 4096)).toString("latin1");
    if (!/SECTION/.test(txt) && !/AutoCAD Binary DXF/.test(txt)) return { ok: false, reason: "Le contenu ne correspond pas à un DXF." };
  }
  const mime = { svg: "image/svg+xml", dxf: "application/dxf", pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg" }[ext]!;
  return { ok: true, ext, mime };
}

export const safeName = (name: string) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9._-]+/g, "_").slice(-80) || "fichier";

export const sha256 = (s: string | Uint8Array) => createHash("sha256").update(s).digest("hex");

/** Empreinte de contenu d'un e-mail pour détecter les retransferts (indépendante des en-têtes de transfert). */
export function contentHash(partnerKey: string, normalizedBody: string): string {
  return sha256(`${partnerKey}\n${normalizedBody.replace(/\s+/g, " ").trim().toLowerCase()}`);
}
