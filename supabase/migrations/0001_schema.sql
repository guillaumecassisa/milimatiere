-- =====================================================================
-- MILIMATIERE — schéma de base de données (PostgreSQL / Supabase)
-- Plateforme de fabrication à la demande : découpe et gravure laser.
-- Toutes les tables sensibles sont protégées par RLS.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- types ----------
create type user_role as enum ('client', 'atelier', 'admin');
create type company_role as enum ('admin_entreprise', 'bureau_etudes', 'achats', 'comptabilite', 'utilisateur', 'validateur');
create type pro_status as enum ('demande_envoyee', 'en_validation', 'infos_requises', 'valide', 'refuse', 'suspendu');
create type quote_status as enum ('brouillon', 'emis', 'manuel_en_attente', 'accepte', 'expire', 'annule');
create type order_status as enum (
  'devis_valide', 'attente_paiement', 'paiement_confirme', 'controle_technique', 'matiere',
  'preparation', 'fabrication', 'finitions', 'controle_qualite', 'emballage', 'expedition', 'livree', 'annulee'
);
create type payment_status as enum ('en_attente', 'reussi', 'echoue', 'annule', 'rembourse_partiel', 'rembourse');
create type technology as enum ('co2', 'fiber');
create type data_origin as enum ('demo', 'reel');

-- ---------- utilisateurs et entreprises ----------
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  first_name text, last_name text, phone text,
  role user_role not null default 'client',
  created_at timestamptz not null default now()
);

create table companies (
  id uuid primary key default gen_random_uuid(),
  legal_name text not null, trade_name text,
  siret text, siren text, vat_number text, legal_form text, sector text,
  hq_address jsonb, billing_address jsonb,
  status pro_status not null default 'demande_envoyee',
  status_note text,
  monthly_volume text, services text[],
  payment_terms text,                    -- ex. « 30 jours fin de mois », activé par Milimatiere
  deferred_payment_enabled boolean not null default false,
  credit_limit numeric(12,2) default 0,  -- plafond d'encours
  discount_pct numeric(5,4) default 0,   -- remise globale négociée
  price_grid_id uuid,
  created_at timestamptz not null default now(),
  validated_at timestamptz, validated_by uuid references profiles
);

create table company_members (
  company_id uuid references companies on delete cascade,
  user_id uuid references profiles on delete cascade,
  role company_role not null default 'utilisateur',
  can_quote boolean default true, can_see_prices boolean default true, can_upload boolean default true,
  can_validate_orders boolean default false, can_pay boolean default false,
  can_see_invoices boolean default false, can_manage_members boolean default false,
  primary key (company_id, user_id)
);

create table company_sites (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  name text not null, address jsonb not null, cost_center text
);

create table company_invitations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  email text not null, role company_role not null,
  token_hash text not null, expires_at timestamptz not null, accepted_at timestamptz
);

create table pro_applications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  submitted_by uuid references profiles,
  contact_name text not null, contact_email text not null, contact_phone text,
  delivery_address jsonb, documents text[],   -- chemins Storage (bucket privé)
  created_at timestamptz not null default now()
);

create table addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  kind text check (kind in ('livraison','facturation')),
  label text, line1 text not null, line2 text, postal_code text not null, city text not null, country text not null default 'FR',
  is_default boolean default false
);

-- ---------- matières, machines, tarifs ----------
create table suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null, contact jsonb, lead_days int default 5, notes text
);

create table materials (
  id text primary key,
  sku text unique not null,
  supplier_id uuid references suppliers, supplier_ref text,
  name text not null, family text not null, subfamily text, grade text, color text, finish text,
  density numeric(8,2) not null,                  -- kg/m³
  description text, photo_path text, datasheet_path text,
  technologies technology[] not null,
  operations text[] not null,
  grain_direction boolean default false, protective_film boolean default false,
  active boolean not null default false,          -- activée à la commande
  validated_at timestamptz, validated_by uuid references profiles,
  origin data_origin not null default 'demo',
  updated_at timestamptz default now(),
  constraint no_chlorinated check (name !~* '(pvc|chlor|vinyl|ptfe|t[ée]flon)')
);

create table material_thicknesses (
  id text primary key,
  material_id text not null references materials on delete cascade,
  thickness numeric(6,2) not null,
  sheet_w numeric(8,1) not null, sheet_h numeric(8,1) not null,
  purchase_price_m2 numeric(10,2), sale_price_m2 numeric(10,2) not null, price_kg numeric(10,2),
  loss_coef numeric(5,4) default 0.08,
  cut_speed numeric(10,1) not null, pierce_time_s numeric(6,2), pierce_cost numeric(8,3),
  engrave_vector_speed numeric(10,1), engrave_raster_rate numeric(10,1),
  tolerance numeric(5,2), min_hole_factor numeric(5,2), min_hole_abs numeric(5,2),
  stock_sheets int default 0, min_stock_sheets int default 0, lead_days int default 5,
  active boolean default true,
  unique (material_id, thickness)
);

create table machines (
  id text primary key,
  name text not null, technology technology not null, power_w int,
  bed_w numeric(8,1) not null, bed_h numeric(8,1) not null,
  hourly_rate numeric(8,2) not null, gas_cost_h numeric(8,2) default 0, consumables_h numeric(8,2) default 0,
  setup_min numeric(6,1) default 5, tolerance numeric(5,2),
  max_thickness jsonb default '{}'::jsonb,
  available boolean default true, maintenance_note text, next_maintenance date,
  origin data_origin not null default 'demo'
);

-- paramètres de vitesse spécifiques machine × épaisseur (prioritaires sur material_thicknesses)
create table machine_params (
  machine_id text references machines on delete cascade,
  thickness_id text references material_thicknesses on delete cascade,
  cut_speed numeric(10,1), pierce_time_s numeric(6,2), gas text,
  primary key (machine_id, thickness_id)
);

-- paramètres tarifaires versionnés : chaque devis garde la version utilisée
create table pricing_settings (
  version text primary key,
  settings jsonb not null,
  active boolean not null default false,
  created_at timestamptz default now(), created_by uuid references profiles
);
create unique index one_active_pricing on pricing_settings (active) where active;

create table price_grids (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  global_discount numeric(5,4) default 0,
  material_discounts jsonb default '{}'::jsonb   -- { material_id: remise }
);
alter table companies add constraint fk_grid foreign key (price_grid_id) references price_grids;

create table carrier_rates (
  id uuid primary key default gen_random_uuid(),
  carrier text not null, service text not null, label text not null, zone text not null,
  max_kg numeric(8,2) not null, max_length_mm numeric(8,0) not null, price_ht numeric(8,2) not null,
  transit_days int, active boolean default true
);

create table promotions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null, pct numeric(5,4), amount numeric(10,2), starts_at timestamptz, ends_at timestamptz,
  min_order numeric(10,2), active boolean default true
);

-- ---------- fichiers clients (bucket privé « cad-files ») ----------
create table cad_files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles on delete set null,
  company_id uuid references companies on delete set null,
  storage_path text not null,           -- jamais public : liens signés temporaires
  file_name text not null, size_bytes int not null, sha256 text not null,
  analysis jsonb,                        -- résultat du moteur d'analyse (sans les points)
  applied_unit text,
  created_at timestamptz default now(),
  delete_after timestamptz               -- politique de conservation
);

-- ---------- devis ----------
create sequence quote_seq;
create table quotes (
  id uuid primary key default gen_random_uuid(),
  number text unique not null default ('DV-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('quote_seq')::text, 6, '0')),
  version int not null default 1,
  parent_id uuid references quotes,
  owner_id uuid references profiles, company_id uuid references companies,
  status quote_status not null default 'brouillon',
  pricing_version text references pricing_settings,
  customer_snapshot jsonb, shipping jsonb,
  parts_ht numeric(12,2), minimum_surcharge numeric(12,2), shipping_ht numeric(12,2),
  total_ht numeric(12,2), vat numeric(12,2), total_ttc numeric(12,2), vat_rate numeric(5,4),
  lead_days int, valid_until date,
  internal_ref text, cost_center text, purchase_order text,
  origin data_origin not null default 'reel',
  created_at timestamptz default now()
);

create table quote_lines (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references quotes on delete cascade,
  file_id uuid references cad_files,
  material_id text references materials, thickness_id text references material_thicknesses,
  options jsonb, quantity int not null check (quantity > 0),
  width_mm numeric(10,2), height_mm numeric(10,2),
  unit_ht numeric(12,4), total_ht numeric(12,2), unit_weight_kg numeric(10,3),
  breakdown jsonb,                       -- détail interne du calcul (non visible client)
  manual boolean default false, manual_reason text
);

-- ---------- commandes ----------
create sequence order_seq;
create table orders (
  id uuid primary key default gen_random_uuid(),
  number text unique not null default ('CMD-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('order_seq')::text, 6, '0')),
  quote_id uuid not null references quotes,
  owner_id uuid references profiles, company_id uuid references companies,
  status order_status not null default 'attente_paiement',
  priority int default 0,
  shipping_address jsonb, billing_address jsonb,
  total_ht numeric(12,2), total_ttc numeric(12,2),
  estimated_ship_date date, tracking_number text, carrier text,
  created_at timestamptz default now()
);

create table order_events (
  id bigserial primary key,
  order_id uuid not null references orders on delete cascade,
  status order_status not null, note text,
  actor uuid references profiles, created_at timestamptz default now()
);

-- ---------- paiements (Stripe) ----------
create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders, quote_id uuid references quotes,
  provider text not null default 'stripe', method text,
  stripe_session_id text unique, stripe_payment_intent text unique,
  amount numeric(12,2) not null, currency text default 'eur',
  status payment_status not null default 'en_attente',
  raw jsonb, created_at timestamptz default now()
);
create table stripe_events (id text primary key, type text, received_at timestamptz default now()); -- idempotence webhooks

create table refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references payments, amount numeric(12,2) not null, reason text,
  stripe_refund_id text, created_at timestamptz default now(), created_by uuid references profiles
);

-- ---------- documents commerciaux ----------
create table document_sequences (kind text primary key, year int not null, last int not null default 0);
create table documents (
  id uuid primary key default gen_random_uuid(),
  kind text check (kind in ('devis','bon_commande','bon_livraison','facture','avoir')),
  number text unique not null, order_id uuid references orders, quote_id uuid references quotes,
  amount_ht numeric(12,2), vat numeric(12,2), amount_ttc numeric(12,2),
  due_date date, paid_at timestamptz, storage_path text,
  e_invoice_format text,                -- prévu pour Factur-X / facturation électronique
  created_at timestamptz default now()
);
create table reminders (id uuid primary key default gen_random_uuid(), document_id uuid references documents, sent_at timestamptz, level int);

-- ---------- production et stocks ----------
create table production_jobs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders, machine_id text references machines,
  thickness_id text references material_thicknesses,
  batch_ref text, planned_start timestamptz, actual_minutes numeric(8,1),
  status text default 'a_planifier', operator_id uuid references profiles, notes text
);
create table quality_checks (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references production_jobs, ok boolean not null, nonconformity text, rework boolean default false,
  operator_id uuid references profiles, created_at timestamptz default now()
);
create table stock_movements (
  id bigserial primary key,
  thickness_id text references material_thicknesses,
  kind text check (kind in ('entree','sortie','reservation','liberation','chute','inventaire')),
  sheets numeric(8,2) not null, order_id uuid references orders, note text,
  created_at timestamptz default now(), actor uuid references profiles
);
create table remnants (
  id uuid primary key default gen_random_uuid(),
  thickness_id text references material_thicknesses, w numeric(8,1), h numeric(8,1), location text, used boolean default false
);
create table purchase_orders (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid references suppliers, lines jsonb, status text default 'brouillon', expected_at date
);

-- ---------- service client ----------
create table tickets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles, company_id uuid references companies, order_id uuid references orders,
  category text check (category in ('fichier','technique','devis','modification','livraison','facturation','reclamation')),
  subject text not null, status text default 'ouvert', created_at timestamptz default now()
);
create table ticket_messages (
  id bigserial primary key, ticket_id uuid references tickets on delete cascade,
  author_id uuid references profiles, body text not null, attachments text[], created_at timestamptz default now()
);

-- ---------- boutique, contenus, légal ----------
create table shop_products (
  id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, category text not null,
  description text, base_price_ht numeric(10,2), options jsonb, photos text[], active boolean default false
);
create table content_blocks (key text primary key, value jsonb, updated_at timestamptz default now());
create table legal_pages (
  slug text primary key, title text not null, body text,
  status text not null default 'brouillon' check (status in ('brouillon','a_valider','publie')),
  validated_by uuid references profiles, published_at timestamptz
);
create table consents (id bigserial primary key, user_id uuid references profiles, email text, purpose text, granted boolean, created_at timestamptz default now());
create table admin_audit_log (
  id bigserial primary key, actor uuid references profiles, action text not null, entity text, entity_id text,
  diff jsonb, created_at timestamptz default now()
);

-- =====================================================================
-- Sécurité : RLS
-- =====================================================================
create or replace function is_staff() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('atelier','admin'));
$$;
create or replace function member_of(c uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from company_members where company_id = c and user_id = auth.uid());
$$;

do $$ declare t text; begin
  foreach t in array array['profiles','companies','company_members','company_sites','company_invitations','pro_applications','addresses',
    'suppliers','materials','material_thicknesses','machines','machine_params','pricing_settings','price_grids','carrier_rates','promotions',
    'cad_files','quotes','quote_lines','orders','order_events','payments','stripe_events','refunds','document_sequences','documents','reminders',
    'production_jobs','quality_checks','stock_movements','remnants','purchase_orders','tickets','ticket_messages','shop_products',
    'content_blocks','legal_pages','consents','admin_audit_log'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy staff_all on %I for all using (is_staff()) with check (is_staff())', t);
  end loop;
end $$;

-- lecture publique du catalogue actif uniquement (jamais les prix d'achat : voir vue)
create policy public_read on materials for select using (active);
create policy public_read on material_thicknesses for select using (active and exists (select 1 from materials m where m.id = material_id and m.active));
create policy public_read on shop_products for select using (active);
create policy public_read on legal_pages for select using (status = 'publie');
create policy public_read on content_blocks for select using (true);

-- données personnelles : propriétaire ou membre de l'entreprise
create policy own on profiles for select using (id = auth.uid());
create policy own_upd on profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = 'client');
create policy own on addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy member on companies for select using (member_of(id));
create policy member on company_members for select using (member_of(company_id));
create policy member on company_sites for select using (member_of(company_id));
create policy own_or_member on cad_files for select using (owner_id = auth.uid() or (company_id is not null and member_of(company_id)));
create policy own_or_member on quotes for select using (owner_id = auth.uid() or (company_id is not null and member_of(company_id)));
create policy via_quote on quote_lines for select using (exists (select 1 from quotes q where q.id = quote_id and (q.owner_id = auth.uid() or (q.company_id is not null and member_of(q.company_id)))));
create policy own_or_member on orders for select using (owner_id = auth.uid() or (company_id is not null and member_of(company_id)));
create policy via_order on order_events for select using (exists (select 1 from orders o where o.id = order_id and (o.owner_id = auth.uid() or (o.company_id is not null and member_of(o.company_id)))));
create policy via_order on documents for select using (exists (select 1 from orders o where o.id = order_id and (o.owner_id = auth.uid() or (o.company_id is not null and member_of(o.company_id)))));
create policy own on tickets for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy via_ticket on ticket_messages for all using (exists (select 1 from tickets t where t.id = ticket_id and t.owner_id = auth.uid())) with check (author_id = auth.uid());
-- Les écritures de devis, commandes, paiements et documents passent EXCLUSIVEMENT par le serveur (clé service).

-- vue publique sans prix d'achat ni stock exact
create view public_catalog as
  select m.id, m.sku, m.name, m.family, m.subfamily, m.grade, m.color, m.finish, m.density, m.description, m.photo_path,
         m.technologies, m.operations, m.grain_direction, m.protective_film, m.origin,
         t.id as thickness_id, t.thickness, t.tolerance, (t.stock_sheets > 0) as in_stock, t.lead_days
  from materials m join material_thicknesses t on t.material_id = m.id
  where m.active and t.active;

-- profil créé automatiquement à l'inscription
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into profiles (id, email) values (new.id, new.email); return new; end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- journal automatique des changements de statut de commande
create or replace function log_order_status() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into order_events (order_id, status, actor) values (new.id, new.status, auth.uid());
  end if;
  return new;
end; $$;
create trigger order_status_log after insert or update of status on orders for each row execute function log_order_status();

-- Storage : bucket privé pour les fichiers techniques
insert into storage.buckets (id, name, public, file_size_limit) values ('cad-files', 'cad-files', false, 26214400)
  on conflict (id) do nothing;
