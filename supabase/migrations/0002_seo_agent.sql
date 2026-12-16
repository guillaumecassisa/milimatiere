-- =====================================================================
-- Agent IA SEO : propositions (jamais publiées sans validation), audits, exécutions
-- =====================================================================
create type seo_status as enum ('a_valider', 'publie', 'rejete', 'archive');

create table seo_drafts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('landing', 'article', 'meta', 'plan')),
  slug text not null,
  target_keyword text,
  title text, meta_description text, h1 text,
  body_md text, faq jsonb default '[]'::jsonb, internal_links text[],
  rationale text,
  claims jsonb default '[]'::jsonb,          -- affirmations signalées par les garde-fous
  status seo_status not null default 'a_valider',
  model text,
  reviewed_by uuid references profiles, reviewed_at timestamptz, review_note text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index seo_drafts_slug on seo_drafts (slug, status);
-- une seule version publiée par chemin et par type
create unique index seo_one_published on seo_drafts (kind, slug) where status = 'publie';

create table seo_audits (
  id bigserial primary key,
  run_at timestamptz not null default now(),
  score int, pages int, results jsonb
);

create table seo_runs (
  id bigserial primary key,
  task jsonb not null, trigger text not null, actor uuid references profiles,
  ok boolean not null, summary text, drafts int default 0,
  input_tokens int, output_tokens int, duration_ms int,
  created_at timestamptz not null default now()
);

alter table seo_drafts enable row level security;
alter table seo_audits enable row level security;
alter table seo_runs enable row level security;
create policy staff_all on seo_drafts for all using (is_staff()) with check (is_staff());
create policy staff_all on seo_audits for all using (is_staff()) with check (is_staff());
create policy staff_all on seo_runs for all using (is_staff()) with check (is_staff());
-- le public ne lit que les contenus publiés
create policy public_read on seo_drafts for select using (status = 'publie' and kind <> 'plan');
