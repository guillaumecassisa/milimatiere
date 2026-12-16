-- Fabrication interne ou sous-traitée (information interne, jamais affichée aux clients)
alter table materials add column if not exists sourcing text not null default 'interne' check (sourcing in ('interne', 'sous-traitance'));
alter table materials add column if not exists suppliers text[] not null default '{}';
alter table machines add column if not exists subcontracted boolean not null default false;

-- Le catalogue n'est lu que par le serveur : aucune lecture directe publique
-- (protège prix d'achat, stocks et noms des sous-traitants).
drop policy if exists public_read on materials;
drop policy if exists public_read on material_thicknesses;
