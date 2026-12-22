-- Agent SEO : trace des modifications appliquées automatiquement (additif, aucune donnée effacée).
alter table seo_drafts add column if not exists auto_applied boolean not null default false;
create index if not exists seo_drafts_auto on seo_drafts (auto_applied, published_at desc) where auto_applied;
alter table seo_runs add column if not exists applied int not null default 0;
