import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { ACCEPTED_EXT, analyzeFile, MAX_FILE_BYTES, type Unit } from "@/lib/geometry";
import { pricingSummary, viewerGeometry } from "@/lib/geometry/simplify";
import { sign } from "@/lib/security/sign";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";
import { rateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const UNITS: Unit[] = ["mm", "cm", "m", "in", "ft"];

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`analyze:${ip}`, 40, 60_000)) return NextResponse.json({ error: "Trop de fichiers analysés en peu de temps. Réessayez dans une minute." }, { status: 429 });

  const form = await req.formData();
  const file = form.get("file");
  const unit = form.get("unit") as Unit | null;
  if (!(file instanceof File)) return NextResponse.json({ error: "Aucun fichier reçu." }, { status: 400 });
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!(ACCEPTED_EXT as readonly string[]).includes(ext)) return NextResponse.json({ error: `Format .${ext} non accepté.` }, { status: 415 });
  if (file.size > MAX_FILE_BYTES) return NextResponse.json({ error: "Fichier trop volumineux (25 Mo maximum)." }, { status: 413 });

  const buf = new Uint8Array(await file.arrayBuffer());
  // contrôle de signature : un DXF/SVG doit être du texte, une image doit avoir un en-tête valide
  if ((ext === "dxf" || ext === "svg") && buf.subarray(0, 4000).some((b) => b === 0))
    return NextResponse.json({ error: "Le fichier n'est pas un DXF/SVG texte valide (les DXF binaires ne sont pas acceptés)." }, { status: 422 });

  const sha256 = createHash("sha256").update(buf).digest("hex");
  let analysis;
  try {
    analysis = analyzeFile(buf, file.name, unit && UNITS.includes(unit) ? unit : undefined);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 422 });
  }

  // stockage privé (jamais public) lorsque la base est configurée
  let fileId: string | null = null;
  if (hasDatabase()) {
    const path = `${randomUUID()}/${sha256}.${ext}`;
    const up = await db().storage.from("cad-files").upload(path, buf, { contentType: file.type || "application/octet-stream" });
    if (!up.error) {
      const { contours, ...meta } = analysis;
      void contours;
      const ins = await db()
        .from("cad_files")
        .insert({
          storage_path: path, file_name: file.name, size_bytes: file.size, sha256, analysis: meta,
          applied_unit: analysis.appliedUnit, delete_after: new Date(Date.now() + 1000 * 3600 * 24 * 365).toISOString(),
        })
        .select("id")
        .single();
      fileId = ins.data?.id ?? null;
    }
  }

  const summary = pricingSummary(analysis);
  const token = sign({ v: 1, sha256, fileId, a: summary, iat: Date.now() });
  const { contours, ...rest } = analysis;
  void contours;
  return NextResponse.json({ token, fileId, analysis: rest, geometry: viewerGeometry(analysis) });
}
