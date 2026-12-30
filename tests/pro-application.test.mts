// Demande de compte pro : succès seulement après persistance complète, annulation sinon. Aucune base réelle.
import { submitProApplication, invalidDocs, type ProDeps, type ProInput, type ProFile } from "../src/lib/pro/application.ts";

let fail = 0;
const ok = (n: string, c: boolean, info?: unknown) => { console.log(`${c ? "OK " : "KO "} ${n}`); if (!c) { fail++; if (info !== undefined) console.log(JSON.stringify(info, null, 2)); } };

const input: ProInput = { legal_name: "Société Test", siret: "35600000000048", sector: "Industrie", contact_name: "Test", contact_email: "test@example.test", contact_phone: "0600000000", hq_address: "1 rue du Test", services: [] };
const file = (name: string, size = 10): ProFile => ({ name, type: "application/pdf", bytes: new Uint8Array(size) });

function store(failAt?: "company" | "upload" | "application" | "member" | "throw-upload") {
  const s = { companies: new Set<string>(), files: new Set<string>(), apps: new Set<string>(), members: 0 };
  let n = 0;
  const err = { error: { message: "simulé" } };
  const deps: ProDeps = {
    insertCompany: async () => failAt === "company" ? err : (s.companies.add("c1"), { data: { id: "c1" } }),
    upload: async (p) => { if (failAt === "throw-upload") throw new Error("réseau"); if (failAt === "upload" && s.files.size >= 1) return err; s.files.add(p); return {}; },
    insertApplication: async () => failAt === "application" ? err : (s.apps.add("a1"), { data: { id: "a1" } }),
    insertMember: async () => failAt === "member" ? err : (s.members++, {}),
    removeFiles: async (ps) => { ps.forEach((p) => s.files.delete(p)); return {}; },
    deleteApplication: async (id) => { s.apps.delete(id); return {}; },
    deleteCompany: async (id) => { s.companies.delete(id); return {}; },
    newId: () => `id${++n}`,
  };
  return { s, deps };
}
const empty = (s: ReturnType<typeof store>["s"]) => !s.companies.size && !s.files.size && !s.apps.size;

{ const { s, deps } = store(); const r = await submitProApplication(input, [file("kbis.pdf")], "u1", deps);
  ok("succès : ok après entreprise, fichier, demande et membre", r.ok && s.companies.size === 1 && s.files.size === 1 && s.apps.size === 1 && s.members === 1, r); }
{ const { s, deps } = store(); const r = await submitProApplication(input, [], null, deps);
  ok("succès sans compte connecté : pas de membre créé", r.ok && s.members === 0); }
{ const { s, deps } = store("company"); const r = await submitProApplication(input, [file("k.pdf")], "u1", deps);
  ok("insertion entreprise échouée : erreur 500, rien d'enregistré", !r.ok && r.status === 500 && r.step === "company" && empty(s), r); }
{ const { s, deps } = store("upload"); const r = await submitProApplication(input, [file("a.pdf"), file("b.pdf")], "u1", deps);
  ok("fichier échoué : erreur, fichiers déjà envoyés et entreprise annulés", !r.ok && r.step === "upload" && empty(s), { r, s: [...s.files] }); }
{ const { s, deps } = store("throw-upload"); const r = await submitProApplication(input, [file("a.pdf")], null, deps);
  ok("exception réseau à l'envoi du fichier : annulation", !r.ok && r.step === "upload" && empty(s)); }
{ const { s, deps } = store("application"); const r = await submitProApplication(input, [file("a.pdf")], "u1", deps);
  ok("insertion demande échouée : annulation complète", !r.ok && r.step === "application" && empty(s)); }
{ const { s, deps } = store("member"); const r = await submitProApplication(input, [file("a.pdf")], "u1", deps);
  ok("insertion membre échouée : demande, fichiers et entreprise annulés", !r.ok && r.step === "member" && empty(s) && s.members === 0); }
{ const { deps } = store("application"); deps.deleteCompany = async () => ({ error: { message: "x" } });
  const r = await submitProApplication(input, [], null, deps);
  ok("annulation incomplète : signalée (statut d'échec récupérable)", !r.ok && r.rollbackIncomplete === true); }
ok("fichiers invalides détectés avant enregistrement", invalidDocs([file("a.exe"), file("b.pdf", 11 * 1024 * 1024), file("c.jpg")]).join() === "a.exe,b.pdf");
console.log(fail ? `\n${fail} ÉCHEC(S)` : "\nTous les tests de demande de compte pro passent");
process.exit(fail ? 1 : 0);
