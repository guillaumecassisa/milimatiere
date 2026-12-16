import { adminContext } from "@/lib/admin/guard";
import { getCatalog } from "@/lib/data/repo";
import { FAMILY_LABELS } from "@/lib/catalog/seed";
import { MaterialsAdmin } from "./table";

export default async function AdminMatieres() {
  const ctx = await adminContext();
  const { materials } = await getCatalog();
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Matières</h1>
      <MaterialsAdmin materials={materials} families={FAMILY_LABELS} canEdit={ctx.mode === "live" && ctx.user?.role === "admin"} />
    </div>
  );
}
