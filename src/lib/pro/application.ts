// Demande d'ouverture de compte professionnel : persistance complète ou annulation.
// La logique est indépendante de Supabase (dépendances injectées) pour être testée sans base réelle.

export type ProInput = {
  legal_name: string; trade_name?: string; siret: string; siren?: string; vat_number?: string; legal_form?: string; sector: string;
  contact_name: string; contact_email: string; contact_phone: string; hq_address: string; billing_address?: string; delivery_address?: string;
  monthly_volume?: string; services: string[];
};
export type ProFile = { name: string; type: string; bytes: Uint8Array };
type R<T = unknown> = { data?: T | null; error?: { message: string } | null };

export type ProDeps = {
  insertCompany: (row: Record<string, unknown>) => Promise<R<{ id: string }>>;
  upload: (path: string, f: ProFile) => Promise<R>;
  insertApplication: (row: Record<string, unknown>) => Promise<R<{ id: string }>>;
  insertMember: (row: Record<string, unknown>) => Promise<R>;
  // annulation (meilleur effort) : on retire ce qui a été créé si une étape suivante échoue
  removeFiles: (paths: string[]) => Promise<R>;
  deleteApplication: (id: string) => Promise<R>;
  deleteCompany: (id: string) => Promise<R>;
  newId: () => string;
};

export type ProResult =
  | { ok: true; companyId: string }
  | { ok: false; status: number; error: string; step?: "company" | "upload" | "application" | "member"; rollbackIncomplete?: boolean };

export const MAX_DOC_BYTES = 10 * 1024 * 1024;
export const DOC_RE = /\.(pdf|png|jpe?g)$/i;

/** Fichiers refusés avant tout enregistrement (format ou taille), pour ne pas les ignorer en silence. */
export function invalidDocs(files: ProFile[]): string[] {
  return files.filter((f) => f.bytes.length > MAX_DOC_BYTES || !DOC_RE.test(f.name)).map((f) => f.name);
}

export async function submitProApplication(input: ProInput, files: ProFile[], userId: string | null, d: ProDeps): Promise<ProResult> {
  const company = await d.insertCompany({
    legal_name: input.legal_name, trade_name: input.trade_name, siret: input.siret, siren: input.siren || input.siret.slice(0, 9),
    vat_number: input.vat_number, legal_form: input.legal_form, sector: input.sector, hq_address: { text: input.hq_address },
    billing_address: input.billing_address ? { text: input.billing_address } : null, monthly_volume: input.monthly_volume, services: input.services,
    status: "demande_envoyee",
  });
  if (company.error || !company.data) return { ok: false, status: 500, step: "company", error: "Enregistrement impossible. Aucune demande n'a été créée ; vous pouvez réessayer." };
  const companyId = company.data.id;

  const uploaded: string[] = [];
  let applicationId: string | null = null;
  const rollback = async () => {
    const results = await Promise.all([
      uploaded.length ? d.removeFiles(uploaded) : Promise.resolve({}),
      applicationId ? d.deleteApplication(applicationId) : Promise.resolve({}),
    ].map((p) => p.catch((e: Error) => ({ error: { message: e.message } }))));
    const c = await d.deleteCompany(companyId).catch((e: Error) => ({ error: { message: e.message } }));
    return [...results, c].some((r) => (r as R).error);
  };
  const fail = async (step: "upload" | "application" | "member", error: string): Promise<ProResult> => {
    const incomplete = await rollback();
    return { ok: false, status: 500, step, error, ...(incomplete ? { rollbackIncomplete: true } : {}) };
  };

  for (const f of files) {
    const path = `pro/${companyId}/${d.newId()}-${f.name.replace(/[^\w.-]/g, "_")}`;
    const up = await d.upload(path, f).catch((e: Error) => ({ error: { message: e.message } }));
    if (up.error) return fail("upload", `Le justificatif « ${f.name} » n'a pas pu être enregistré. Aucune demande n'a été créée ; vous pouvez réessayer.`);
    uploaded.push(path);
  }

  const app = await d.insertApplication({
    company_id: companyId, submitted_by: userId, contact_name: input.contact_name, contact_email: input.contact_email,
    contact_phone: input.contact_phone, delivery_address: input.delivery_address ? { text: input.delivery_address } : null, documents: uploaded,
  }).catch((e: Error) => ({ error: { message: e.message } }) as R<{ id: string }>);
  if (app.error || !app.data) return fail("application", "Enregistrement impossible. Aucune demande n'a été créée ; vous pouvez réessayer.");
  applicationId = app.data.id;

  if (userId) {
    const m = await d.insertMember({ company_id: companyId, user_id: userId, role: "admin_entreprise", can_validate_orders: true, can_pay: true, can_see_invoices: true, can_manage_members: true })
      .catch((e: Error) => ({ error: { message: e.message } }));
    if (m.error) return fail("member", "Enregistrement impossible. Aucune demande n'a été créée ; vous pouvez réessayer.");
  }
  return { ok: true, companyId };
}
