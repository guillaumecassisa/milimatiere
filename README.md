# MILIMATIERE — plateforme de fabrication à la demande (découpe & gravure laser)

Next.js 15 · React 19 · TypeScript · Tailwind 4 · Supabase (PostgreSQL + Auth + Storage) · Stripe · pdf-lib

## Démarrer
```bash
npm install
cp .env.example .env.local   # laisser vide = mode démonstration
npm run dev
npx tsx tests/geometry.test.ts && npx tsx tests/pricing.test.ts
```

## Ce qui fonctionne réellement
- **Analyse géométrique serveur** (`src/lib/geometry`) : DXF (lignes, arcs, cercles, polylignes à renflements, splines B, ellipses, blocs INSERT) et SVG (chemins complets, transformations). Unités ($INSUNITS ou heuristique + correction client), dimensions, surface nette évidements déduits, périmètre extérieur, longueur de découpe, contours ouverts/fermés, amorçages, trous, doublons, intersections, géométries invalides, détails trop fins, dépassement machine. Testé (`tests/`).
- **Moteur tarifaire serveur** (`src/lib/pricing`) : nesting sur plaque, matière consommée + perte, temps machine (vitesse × épaisseur), amorçages, gaz/consommables, préparation, manutention, finitions, marge, remises pro, tarifs négociés par matière, dégressivité, minimum de facturation, poids, colis, délai. Le résultat d'analyse est **signé (HMAC)** : le navigateur ne peut pas faire baisser un prix.
- Configurateur multi-fichiers avec visualiseur 2D (zoom, déplacement, rotation, grille, cotes, couleurs par opération, erreurs localisées), devis PDF, panier, paiement Stripe Checkout + webhooks signés et idempotents, espace client, comptes pros (SIRET contrôlé), tickets, boutique avec personnaliseur, back-office (KPI, matières CSV import/export, machines, tarification versionnée, Kanban production, validation des comptes pros, journal d'audit).
- Schéma complet avec RLS : `supabase/migrations/0001_schema.sql` ; données de démo : `supabase/seed.sql` (aucune matière active).

## Données de démonstration
Sans base, le site utilise `src/lib/catalog/seed.ts` : 91 références / 583 épaisseurs, **paramètres fictifs** signalés partout. Aucun avis, chiffre, certification, tarif transporteur ou paiement n'est simulé. En production, une matière n'est commandable que si elle est active **et** validée (`validated_at`).

## Mise en production
1. Créer un projet Supabase, exécuter la migration puis `seed.sql`.
2. Renseigner `.env` (voir `.env.example`), passer un profil en `role = 'admin'`.
3. Valider matières/machines/tarifs dans `/admin`, saisir les grilles transporteurs, publier les pages légales.
4. Stripe : webhook `/api/webhooks/stripe` (événements checkout.session.*, charge.refunded).

## Reste à faire (phase 2)
Nesting à formes vraies (no-fit polygon) pour les grandes séries · conversion DWG/AI/PDF côté atelier (service Python/ezdxf + ODA) · génération des factures/avoirs Factur-X · invitations collaborateurs par e-mail · file de tâches pour les fichiers très lourds · limiteur de débit partagé (Redis).
