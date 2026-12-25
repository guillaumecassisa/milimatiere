-- Notifications des formulaires (contact et devis) : statut d'envoi traçable, anti-doublon de soumission. Additif.
do $$ declare t text; begin
  foreach t in array array['tickets', 'partner_requests'] loop
    execute format('alter table %I add column if not exists notify_status text not null default %L', t, 'en_attente');
    execute format('alter table %I add column if not exists notify_error text', t);
    execute format('alter table %I add column if not exists notified_at timestamptz', t);
    execute format('alter table %I add column if not exists notify_attempts int not null default 0', t);
    execute format('alter table %I add column if not exists submission_id uuid', t);
    execute format('create unique index if not exists %I on %I (submission_id) where submission_id is not null', t || '_submission_uq', t);
    execute format('alter table %I drop constraint if exists %I', t, t || '_notify_status_chk');
    execute format('alter table %I add constraint %I check (notify_status in (''en_attente'', ''envoi'', ''envoyee'', ''echec''))', t, t || '_notify_status_chk');
  end loop;
end $$;
-- coordonnées du demandeur sur le ticket (formulaire de contact sans compte)
alter table tickets add column if not exists contact_name text;
alter table tickets add column if not exists contact_email text;
