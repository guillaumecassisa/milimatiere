-- Événements de conversion anonymes (aucune donnée personnelle) : clic CTA devis, formulaire commencé, devis envoyé.
create table if not exists conversion_events (
  id bigint generated always as identity primary key,
  name text not null check (name in ('cta_devis_click', 'devis_form_start', 'devis_form_sent')),
  path text not null,
  created_at timestamptz not null default now()
);
create index if not exists conversion_events_day on conversion_events (created_at desc, name);
alter table conversion_events enable row level security;
create policy conversion_events_staff on conversion_events for select using (is_staff());
