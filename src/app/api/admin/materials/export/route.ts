import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/data/repo";
import { materialsToCsv } from "@/lib/admin/csv";
import { hasDatabase } from "@/lib/data/mode";
import { currentUser } from "@/lib/auth/server";

export const runtime = "nodejs";

export async function GET() {
  if (hasDatabase()) {
    const u = await currentUser();
    if (!u || u.role === "client") return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const { materials, source } = await getCatalog();
  return new NextResponse(materialsToCsv(materials), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="matieres-${source}-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}
