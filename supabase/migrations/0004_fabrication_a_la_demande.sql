-- =====================================================================
-- MILIMATIERE — module « Fabrication à la demande & expédition en marque blanche »
-- Additif uniquement : aucune table existante n'est modifiée ni vidée.
-- Un partenaire = une entreprise (companies) + une fiche partenaire.
-- Les écritures sensibles passent par le serveur (clé service) ; RLS en lecture
-- garantit qu'un partenaire ne voit que les données de SON entreprise.
-- =====================================================================

create type partner_status as enum ('en_attente', 'actif', 'suspendu');
create type partner_product_status as enum ('brouillon', 'soumis', 'etude', 'devis', 'prototype', 'valide', 'actif', 'archive');
create type fulfillment_status as enum (
  'recue', 'informations_manquantes', 'a_valider', 'acceptee', 'en_production', 'controle_qualite',
  'emballee', 'expediee', 'livree', 'bloquee', 'annulee', 'sav'
);
create type fulfillment_source as enum ('email', 'manuel', 'csv', 'api');
create type inbound_status as enum ('recu', 'commande_creee', 'informations_manquantes', 'etude_sku', 'doublon', 'expediteur_inconnu', 'rejete', 'erreur');
create type partner_request_status as enum ('nouvelle', 'en_etude', 'devis_envoye', 'gagnee', 'perdue');

-- ---------- demandes de devis / qualification (formulaire public) ----------
create sequence partner_request_seq;
create table partner_requests (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('FAD-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('partner_request_seq')::text, 5, '0')),
  status partner_request_status not null default 'nouvelle',
  contact_name text not null, company_name text, shop_name text,
  email text not null, phone text, siret text,
  shop_url text, platform text, ship_country text,
  project_type text not null,               -- renfort / regulier / nouveau
  process text, material text, dimensions text, thickness text,
  quantity int, variants text, personalization text, frequency text, monthly_volume text,
  desired_date date, packaging text, delivery_mode text, prototype boolean not null default false,
  message text, rights_confirmed boolean not null,
  files jsonb not null default '[]',         -- [{path,name,size,type}] dans le bucket privé
  company_id uuid references companies,      -- rattachée si le partenaire a un compte
  notes text,
  created_at timestamptz not null default now(),
  constraint rights_required check (rights_confirmed)
);

-- ---------- fiche partenaire (marque blanche, boîte de réception) ----------
create table fulfillment_partners (
  company_id uuid primary key references companies on delete cascade,
  status partner_status not null default 'en_attente',
  shop_name text, shop_url text, platforms text[] not null default '{}',
  inbound_token text not null unique,        -- identifiant d'adresse : commandes+<token>@domaine
  authorized_senders text[] not null default '{}', -- e-mails autorisés à transmettre des commandes
  brand_name text, logo_path text,
  return_address jsonb,                      -- adresse expéditeur/retour autorisée
  packing_slip text not null default 'neutre' check (packing_slip in ('neutre', 'marque', 'aucun')),
  packing_instructions text,
  auto_validate boolean not null default false, -- mode automatique (phase 2), désactivé par défaut
  auto_max_amount numeric(12,2), auto_max_qty int,
  billing_mode text not null default 'facturation_manuelle',
  notes text,
  created_at timestamptz not null default now(),
  activated_at timestamptz, activated_by uuid references profiles
);

-- ---------- catalogue privé du partenaire ----------
create table partner_products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  sku text not null,
  name text not null,
  status partner_product_status not null default 'brouillon',
  process text, material text, thickness text, dimensions text,
  variants jsonb not null default '[]',          -- [{name, values[]}]
  personalization_fields jsonb not null default '[]', -- [{key,label,required,max}]
  assembly_instructions text, packing_instructions text,
  -- tarifs partenaire (HT), renseignés par l'atelier après validation ; jamais de prix de revient
  price_tiers jsonb not null default '[]',      -- [{min, unit_ht}]
  personalization_ht numeric(10,2) not null default 0,
  preparation_ht numeric(10,2) not null default 0,
  packaging_ht numeric(10,2) not null default 0,
  lead_days_estimate int,
  validated_at timestamptz, validated_by uuid references profiles,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (company_id, sku)
);

create table partner_product_files (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references partner_products on delete cascade,
  company_id uuid not null references companies on delete cascade,
  version int not null,
  kind text not null check (kind in ('production', 'photo_prototype', 'source')),
  path text not null, name text not null, size int, mime text,
  validated boolean not null default false,
  uploaded_by uuid references profiles,
  created_at timestamptz not null default now(),
  unique (product_id, kind, version)
);

-- correspondance SKU boutique -> référence Milimatiere
create table partner_sku_mappings (
  company_id uuid not null references companies on delete cascade,
  shop_sku text not null,
  product_id uuid not null references partner_products on delete cascade,
  platform text,
  primary key (company_id, shop_sku)
);

-- coûts internes : JAMAIS lisibles par le partenaire (staff uniquement)
create table partner_product_costs (
  product_id uuid primary key references partner_products on delete cascade,
  material_cost numeric(10,4), machine_minutes numeric(10,2), labour_minutes numeric(10,2),
  packaging_cost numeric(10,4), loss_pct numeric(5,4), notes text,
  updated_at timestamptz not null default now()
);

-- ---------- e-mails reçus ----------
create table inbound_emails (
  id uuid primary key default gen_random_uuid(),
  message_id text not null unique,             -- anti-doublon technique
  content_hash text not null,                  -- anti-doublon si l'e-mail est retransféré
  company_id uuid references companies,
  from_address text, to_address text, subject text,
  received_at timestamptz not null default now(),
  raw_path text,                               -- message original (bucket privé)
  text_body text,
  attachments jsonb not null default '[]',     -- [{path,name,size,mime,accepted,reason}]
  status inbound_status not null default 'recu',
  parser text,                                 -- modèle reconnu (etsy, shopify, woocommerce, milimatiere, ia)
  extraction jsonb,                            -- champs extraits (éditables)
  confidence numeric(4,3),
  anomalies jsonb not null default '[]',
  order_id uuid,
  attempts int not null default 0, last_error text,
  reviewed_by uuid references profiles, reviewed_at timestamptz
);
create index inbound_emails_hash on inbound_emails (content_hash);

-- ---------- commandes de fabrication ----------
create sequence fulfillment_order_seq;
create table fulfillment_orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('FAB-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('fulfillment_order_seq')::text, 5, '0')),
  company_id uuid not null references companies,
  source fulfillment_source not null,
  external_ref text,                           -- n° de commande de la boutique
  seller_ref text,                             -- référence interne du vendeur
  status fulfillment_status not null default 'recue',
  status_reason text,
  recipient jsonb,                             -- {name, line1, line2, postal_code, city, country, phone, email}
  shipping_method text, desired_date date, instructions text,
  packing_slip text not null default 'neutre',
  parts_ht numeric(12,2) not null default 0, shipping_ht numeric(12,2), vat_rate numeric(5,4) not null default 0.2,
  total_ht numeric(12,2), vat numeric(12,2), total_ttc numeric(12,2),
  pricing_complete boolean not null default false,
  carrier text, tracking_number text, tracking_url text,
  inbound_email_id uuid references inbound_emails,
  created_by uuid references profiles,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- anti-doublon fonctionnel : une commande boutique ne peut exister qu'une fois par partenaire
create unique index fulfillment_orders_external on fulfillment_orders (company_id, external_ref) where external_ref is not null and status <> 'annulee';
alter table inbound_emails add constraint inbound_order_fk foreign key (order_id) references fulfillment_orders;

create table fulfillment_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references fulfillment_orders on delete cascade,
  company_id uuid not null references companies,
  product_id uuid references partner_products,
  sku text not null, name text,
  quantity int not null check (quantity > 0),
  variant text,
  personalization jsonb not null default '{}',
  personalization_files jsonb not null default '[]',
  unit_ht numeric(10,2), line_ht numeric(12,2)
);

create table fulfillment_events (
  id bigserial primary key,
  order_id uuid not null references fulfillment_orders on delete cascade,
  company_id uuid not null references companies,
  status fulfillment_status, note text, visible_to_partner boolean not null default true,
  actor uuid references profiles, created_at timestamptz not null default now()
);

create table fulfillment_quality_checks (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references fulfillment_orders on delete cascade,
  dimensions_ok boolean, aspect_ok boolean, text_ok boolean, quantity_ok boolean,
  photo_path text, note text, checked_by uuid references profiles, created_at timestamptz not null default now()
);

create table fulfillment_sav (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references fulfillment_orders on delete cascade,
  company_id uuid not null references companies,
  kind text not null check (kind in ('defaut_fabrication', 'erreur', 'dommage', 'perte', 'retour', 'autre')),
  description text not null, status text not null default 'ouvert' check (status in ('ouvert', 'en_cours', 'resolu', 'refuse')),
  resolution text, created_by uuid references profiles, created_at timestamptz not null default now()
);

create table csv_imports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies,
  file_name text, rows_total int, rows_created int, rows_rejected int, report jsonb,
  created_by uuid references profiles, created_at timestamptz not null default now()
);

-- =====================================================================
-- RLS
-- =====================================================================
do $$ declare t text; begin
  foreach t in array array['partner_requests','fulfillment_partners','partner_products','partner_product_files','partner_sku_mappings',
    'partner_product_costs','inbound_emails','fulfillment_orders','fulfillment_order_items','fulfillment_events',
    'fulfillment_quality_checks','fulfillment_sav','csv_imports'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy staff_all on %I for all using (is_staff()) with check (is_staff())', t);
  end loop;
end $$;

-- lecture par les membres de l'entreprise uniquement (écritures via le serveur)
create policy member_read on fulfillment_partners for select using (member_of(company_id));
create policy member_read on partner_products for select using (member_of(company_id));
create policy member_read on partner_product_files for select using (member_of(company_id));
create policy member_read on partner_sku_mappings for select using (member_of(company_id));
create policy member_read on fulfillment_orders for select using (member_of(company_id));
create policy member_read on fulfillment_order_items for select using (member_of(company_id));
create policy member_read on fulfillment_events for select using (member_of(company_id) and visible_to_partner);
create policy member_read on fulfillment_sav for select using (member_of(company_id));
create policy member_read on csv_imports for select using (member_of(company_id));
create policy member_read on fulfillment_quality_checks for select using (exists (select 1 from fulfillment_orders o where o.id = order_id and member_of(o.company_id)));
-- partner_requests, partner_product_costs, inbound_emails : personnel uniquement

-- journal automatique des statuts
create or replace function log_fulfillment_status() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into fulfillment_events (order_id, company_id, status, note, actor) values (new.id, new.company_id, new.status, new.status_reason, auth.uid());
  end if;
  return new;
end; $$;
create trigger fulfillment_status_log after insert or update of status on fulfillment_orders for each row execute function log_fulfillment_status();

-- Bucket privé des fichiers partenaires (designs, pièces jointes d'e-mails, photos de contrôle)
insert into storage.buckets (id, name, public, file_size_limit) values ('partner-files', 'partner-files', false, 26214400)
  on conflict (id) do nothing;
