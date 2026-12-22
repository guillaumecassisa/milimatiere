// Teste les migrations et l'isolation RLS du module « Fabrication à la demande »
// sur un vrai moteur PostgreSQL local (PGlite), avec des stubs des schémas Supabase auth/storage.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";

let fail = 0;
const ok = (name: string, cond: boolean) => { console.log(`${cond ? "OK " : "KO "} ${name}`); if (!cond) fail++; };

const db = new PGlite();
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
`);
for (const f of readdirSync("supabase/migrations").sort()) {
  await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8").replace(/create extension[^;]*;/g, ""));
}
ok("migrations 0001 → 0004 appliquées", true);
await db.exec(`grant usage on schema public, auth to authenticated; grant select on all tables in schema public to authenticated; grant execute on all functions in schema public to authenticated;`);

const A = "00000000-0000-0000-0000-00000000000a", B = "00000000-0000-0000-0000-00000000000b", S = "00000000-0000-0000-0000-00000000000s".replace("s", "5");
const CA = "10000000-0000-0000-0000-00000000000a", CB = "10000000-0000-0000-0000-00000000000b";
await db.exec(`
  insert into auth.users values ('${A}','a@ex.fr'),('${B}','b@ex.fr'),('${S}','atelier@ex.fr');
  update profiles set role = 'admin' where id = '${S}';
  insert into companies (id, legal_name) values ('${CA}','Atelier A'),('${CB}','Boutique B');
  insert into company_members (company_id, user_id) values ('${CA}','${A}'),('${CB}','${B}');
  insert into fulfillment_partners (company_id, inbound_token) values ('${CA}','tokA'),('${CB}','tokB');
  insert into partner_products (company_id, sku, name, status) values ('${CA}','PLQ-001','Plaque A','actif'),('${CB}','PLQ-001','Plaque B','actif');
  insert into partner_product_costs (product_id, material_cost) select id, 1.23 from partner_products;
  insert into fulfillment_orders (company_id, source, external_ref, recipient) values
    ('${CA}','email','1001','{"name":"Client A"}'),('${CB}','manuel','2001','{"name":"Client B"}');
  insert into inbound_emails (message_id, content_hash, company_id, text_body) values ('<m1>','h1','${CA}','adresse privée');
  insert into partner_requests (contact_name, email, project_type, rights_confirmed) values ('X','x@ex.fr','renfort',true);
`);
ok("numérotation des commandes FAB-AAAA-xxxxx", /^FAB-\d{4}-\d{5}$/.test((await db.query<{ number: string }>("select number from fulfillment_orders limit 1")).rows[0].number));
ok("journal de statut créé à l'insertion", (await db.query<{ n: number }>("select count(*)::int n from fulfillment_events")).rows[0].n === 2);

async function as<T>(uid: string, sql: string) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);`);
  try { return (await db.query<T>(sql)).rows; } finally { await db.exec("reset role;"); }
}

const ordersA = await as<{ company_id: string }>(A, "select company_id from fulfillment_orders");
ok("partenaire A ne voit que ses commandes", ordersA.length === 1 && ordersA[0].company_id === CA);
const prodB = await as<{ name: string }>(B, "select name from partner_products");
ok("partenaire B ne voit que son catalogue", prodB.length === 1 && prodB[0].name === "Plaque B");
ok("prix de revient invisibles au partenaire", (await as(A, "select * from partner_product_costs")).length === 0);
ok("e-mails bruts invisibles au partenaire", (await as(A, "select * from inbound_emails")).length === 0);
ok("demandes de devis invisibles au partenaire", (await as(A, "select * from partner_requests")).length === 0);
ok("fiche partenaire B invisible pour A", (await as<{ inbound_token: string }>(A, "select inbound_token from fulfillment_partners")).every((r) => r.inbound_token === "tokA"));
ok("anonyme : aucune commande", (await as("", "select * from fulfillment_orders")).length === 0);
ok("atelier : voit tout", (await as(S, "select * from fulfillment_orders")).length === 2 && (await as(S, "select * from partner_product_costs")).length === 2);

// écriture directe refusée au partenaire (pas de policy d'écriture)
let blocked = false;
try {
  await db.exec(`grant insert, update on fulfillment_orders to authenticated; set role authenticated; select set_config('request.jwt.claim.sub', '${A}', false);`);
  await db.query(`update fulfillment_orders set status = 'expediee' where company_id = '${CB}'`);
  const r = (await db.query<{ status: string }>(`select status from fulfillment_orders where company_id = '${CB}'`)).rows;
  blocked = r.length === 0; // ligne invisible donc non modifiable
} catch { blocked = true; } finally { await db.exec("reset role;"); }
ok("A ne peut pas modifier une commande de B", blocked && (await db.query<{ status: string }>(`select status from fulfillment_orders where company_id = '${CB}'`)).rows[0].status === "recue");

// anti-doublon fonctionnel
let dup = false;
try { await db.exec(`insert into fulfillment_orders (company_id, source, external_ref) values ('${CA}','email','1001')`); } catch { dup = true; }
ok("doublon partenaire + référence externe refusé", dup);
let dupMsg = false;
try { await db.exec(`insert into inbound_emails (message_id, content_hash) values ('<m1>','h2')`); } catch { dupMsg = true; }
ok("doublon d'identifiant de message refusé", dupMsg);
ok("cases de droits obligatoires", await db.exec(`insert into partner_requests (contact_name, email, project_type, rights_confirmed) values ('Y','y@ex.fr','renfort',false)`).then(() => false, () => true));

console.log(fail ? `\n${fail} ÉCHEC(S)` : "\nTous les tests RLS passent");
process.exit(fail ? 1 : 0);
