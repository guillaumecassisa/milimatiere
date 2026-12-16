import { analyzePrimitives } from "./core";
import { parseDxf } from "./dxf";
import { parseSvg } from "./svg";
import type { Analysis, EntityCounts, Unit } from "./types";

export * from "./types";
export { materialChecks } from "./core";

export const ACCEPTED_EXT = ["dxf", "svg", "dwg", "pdf", "ai", "png", "jpg", "jpeg"] as const;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

const zeroCounts = (): EntityCounts => ({ lines: 0, arcs: 0, circles: 0, polylines: 0, splines: 0, ellipses: 0, curves: 0, ignored: 0 });

/** Lit largeur/hauteur/dpi d'un PNG ou d'un JPEG sans dépendance externe. */
export function rasterInfo(buf: Uint8Array): { widthPx: number; heightPx: number; dpi: number | null } | null {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf[0] === 0x89 && buf[1] === 0x50) {
    const widthPx = dv.getUint32(16), heightPx = dv.getUint32(20);
    let dpi: number | null = null;
    let off = 8;
    while (off + 8 < buf.length) {
      const len = dv.getUint32(off);
      const type = String.fromCharCode(buf[off + 4], buf[off + 5], buf[off + 6], buf[off + 7]);
      if (type === "pHYs" && buf[off + 16] === 1) dpi = Math.round(dv.getUint32(off + 8) * 0.0254);
      if (type === "IDAT" || type === "IEND") break;
      off += 12 + len;
    }
    return { widthPx, heightPx, dpi };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let off = 2, dpi: number | null = null;
    while (off + 9 < buf.length) {
      if (buf[off] !== 0xff) {
        off++;
        continue;
      }
      const marker = buf[off + 1];
      const len = dv.getUint16(off + 2);
      if (marker === 0xe0 && String.fromCharCode(...buf.slice(off + 4, off + 8)) === "JFIF") {
        const unit = buf[off + 11];
        const xd = dv.getUint16(off + 12);
        if (unit === 1) dpi = xd;
        else if (unit === 2) dpi = Math.round(xd * 2.54);
      }
      if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) {
        return { heightPx: dv.getUint16(off + 5), widthPx: dv.getUint16(off + 7), dpi };
      }
      off += 2 + len;
    }
  }
  return null;
}

export function analyzeFile(buf: Uint8Array, fileName: string, unitOverride?: Unit): Analysis {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "dxf") {
    const text = new TextDecoder("utf-8").decode(buf);
    const r = parseDxf(text);
    return analyzePrimitives({
      fileName,
      format: "dxf",
      primitives: r.primitives,
      counts: r.counts,
      detectedUnit: r.detectedUnit,
      unitConfidence: r.unitConfidence,
      unitOverride,
      extraIssues: r.issues,
    });
  }
  if (ext === "svg") {
    const text = new TextDecoder("utf-8").decode(buf);
    const r = parseSvg(text);
    return analyzePrimitives({
      fileName,
      format: "svg",
      primitives: r.primitives,
      counts: r.counts,
      detectedUnit: "mm",
      unitConfidence: r.unitConfidence === "header" ? "header" : "heuristic",
      unitOverride,
      extraIssues: r.issues,
    });
  }
  if (ext === "png" || ext === "jpg" || ext === "jpeg") {
    const info = rasterInfo(buf);
    const base = analyzePrimitives({ fileName, format: "raster", primitives: [], counts: zeroCounts(), detectedUnit: "mm", unitConfidence: "none" });
    if (!info) return { ...base, issues: [{ code: "INVALID_GEOMETRY", severity: "error", message: "Image illisible." }] };
    const dpi = info.dpi ?? 254; // 10 px/mm par défaut, à ajuster par le client
    const w = (info.widthPx / dpi) * 25.4, h = (info.heightPx / dpi) * 25.4;
    return {
      ...base,
      raster: info,
      bbox: { minX: 0, minY: 0, maxX: w, maxY: h },
      width: w,
      height: h,
      engraveArea: w * h,
      issues: [
        {
          code: "MANUAL_REVIEW",
          severity: "info",
          message: info.dpi
            ? `Image ${info.widthPx} × ${info.heightPx} px à ${info.dpi} dpi : utilisable pour la gravure uniquement. Ajustez la taille souhaitée.`
            : `Image ${info.widthPx} × ${info.heightPx} px sans résolution enregistrée : indiquez la taille de gravure souhaitée.`,
        },
      ],
      autoQuotable: true,
    };
  }
  // DWG, PDF, AI : conversion vectorielle contrôlée par l'atelier
  const base = analyzePrimitives({ fileName, format: "other", primitives: [], counts: zeroCounts(), detectedUnit: "unitless", unitConfidence: "none" });
  return {
    ...base,
    issues: [
      {
        code: "MANUAL_REVIEW",
        severity: "warning",
        message: `Les fichiers .${ext.toUpperCase()} sont convertis et contrôlés par l'atelier : votre pièce fera l'objet d'un devis manuel. Pour un prix instantané, exportez-la en DXF.`,
      },
    ],
    autoQuotable: false,
  };
}
